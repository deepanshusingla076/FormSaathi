/**
 * FormSaathi — Comprehensive End-to-End Recommendation Engine Live Tests
 * Copyright (c) 2024-2026 FormSaathi Technologies Pvt. Ltd.
 * All rights reserved.
 *
 * Validates recommendation engine against live MySQL database with multiple
 * diverse student demographic and academic profiles.
 *
 * Run: node --test tests/recommendations-e2e.test.js
 */
const assert = require("node:assert/strict");
const test = require("node:test");
require("dotenv").config();
const bcrypt = require("bcryptjs");
const { getPool } = require("../src/config/db");
const { evaluateScholarship } = require("../src/routes/recommendations");

let testUserId = null;
let allActiveScholarships = [];
let criteriaMap = new Map();

test.before(async () => {
  const pool = getPool();

  // Create or retrieve test user
  const [users] = await pool.execute(
    "SELECT id FROM users WHERE email = ? LIMIT 1",
    ["rec_e2e_student@formsaathi.local"],
  );

  if (users.length > 0) {
    testUserId = users[0].id;
  } else {
    const hash = await bcrypt.hash("Password123!", 10);
    const [result] = await pool.execute(
      "INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)",
      ["rec_e2e_student", "rec_e2e_student@formsaathi.local", hash],
    );
    testUserId = result.insertId;
  }

  // Load active scholarships
  const [schs] = await pool.execute(
    "SELECT * FROM scholarships WHERE is_active = 1 ORDER BY id ASC",
  );
  allActiveScholarships = schs;

  // Load criteria
  const [crit] = await pool.execute(
    "SELECT * FROM scholarship_criteria ORDER BY scholarship_id ASC, is_mandatory DESC, weight DESC",
  );
  for (const c of crit) {
    if (!criteriaMap.has(c.scholarship_id)) {
      criteriaMap.set(c.scholarship_id, []);
    }
    criteriaMap.get(c.scholarship_id).push(c);
  }
});

test("E2E — High-achieving Haryana female science student matches POSE, CSSS, and Pragati", async () => {
  const profile = {
    annual_income: 320000,
    caste_category: "GENERAL",
    twelfth_percentage: 88.5,
    state_of_domicile: "Haryana",
    course: "B.Sc. Basic Natural Sciences",
    gender: "FEMALE",
    disability_status: false,
    date_of_birth: "2004-05-15",
  };

  const recs = allActiveScholarships.map((s) =>
    evaluateScholarship(s, criteriaMap.get(s.id) || [], profile),
  );

  // POSE check (Haryana, 80%+ marks, Science)
  const pose = recs.find((r) => r.code === "FS-POSE-2026");
  assert.ok(pose, "POSE scholarship should exist");
  assert.ok(pose.match_score >= 80, `POSE score was ${pose.match_score}`);
  assert.ok(
    pose.overall_status === "LIKELY_ELIGIBLE" || pose.overall_status === "NEEDS_REVIEW",
  );
  assert.equal(pose.failed_conditions.length, 0);

  // CSSS check (All-India, income <= 4.5L, 80%+ marks)
  const csss = recs.find((r) => r.code === "FS-CSSS-2026");
  assert.ok(csss, "CSSS scholarship should exist");
  assert.ok(csss.match_score >= 80, `CSSS score was ${csss.match_score}`);
  assert.equal(csss.failed_conditions.length, 0);

  // Pragati check (Female, income <= 8L, marks >= 60%)
  const pragati = recs.find((r) => r.code === "FS-PRAGATI-2026");
  assert.ok(pragati, "Pragati scholarship should exist");
  assert.equal(pragati.failed_conditions.length, 0);
  assert.ok(pragati.reasons.some((r) => r.includes("FEMALE")));
});

test("E2E — High-income student fails income ceiling across income-tested scholarships", async () => {
  const profile = {
    annual_income: 1200000, // 12 Lakhs annual income
    caste_category: "GENERAL",
    twelfth_percentage: 95.0,
    state_of_domicile: "Haryana",
    course: "B.Tech Computer Science",
    gender: "FEMALE",
    disability_status: false,
  };

  const recs = allActiveScholarships.map((s) =>
    evaluateScholarship(s, criteriaMap.get(s.id) || [], profile),
  );

  // CSSS ceiling is 4.5L -> must fail
  const csss = recs.find((r) => r.code === "FS-CSSS-2026");
  assert.equal(csss.overall_status, "LIKELY_INELIGIBLE");
  assert.ok(csss.match_score <= 25);
  assert.ok(csss.failed_conditions.some((f) => f.includes("Income ₹12,00,000 vs limit ₹4,50,000")));

  // Pragati ceiling is 8L -> must fail
  const pragati = recs.find((r) => r.code === "FS-PRAGATI-2026");
  assert.equal(pragati.overall_status, "LIKELY_INELIGIBLE");
  assert.ok(pragati.failed_conditions.some((f) => f.includes("Income ₹12,00,000 vs limit ₹8,00,000")));
});

test("E2E — Low-percentage student fails merit cutoffs but remains eligible for minimum-pass schemes", async () => {
  const profile = {
    annual_income: 180000,
    caste_category: "SC",
    twelfth_percentage: 52.0, // 52% marks
    state_of_domicile: "Uttar Pradesh",
    course: "B.A. Political Science",
    gender: "MALE",
    disability_status: false,
  };

  const recs = allActiveScholarships.map((s) =>
    evaluateScholarship(s, criteriaMap.get(s.id) || [], profile),
  );

  // POSE requires 80% -> fails
  const pose = recs.find((r) => r.code === "FS-POSE-2026");
  assert.equal(pose.overall_status, "LIKELY_INELIGIBLE");
  assert.ok(pose.failed_conditions.some((f) => f.includes("marks 52% vs required minimum 80%")));

  // CSSS requires 80% -> fails
  const csss = recs.find((r) => r.code === "FS-CSSS-2026");
  assert.equal(csss.overall_status, "LIKELY_INELIGIBLE");

  // Post-Matric SC requires 50% -> passes academic & category condition
  const scPostMatric = recs.find((r) => r.code === "FS-SC-POSTMATRIC");
  assert.ok(scPostMatric);
  assert.equal(scPostMatric.failed_conditions.length, 0);
  assert.ok(scPostMatric.match_score >= 70);
});

test("E2E — Empty/Unfilled profile produces INCOMPLETE_DATA with missing info prompts", async () => {
  const emptyProfile = {};

  const recs = allActiveScholarships.map((s) =>
    evaluateScholarship(s, criteriaMap.get(s.id) || [], emptyProfile),
  );

  for (const rec of recs) {
    assert.equal(rec.overall_status, "INCOMPLETE_DATA");
    assert.ok(rec.match_score <= 25);
    assert.ok(rec.missing_info.length > 0);
  }
});

test("E2E — Domicile restrictions: Non-Haryana student disqualified from state-specific schemes", async () => {
  const delhiStudent = {
    annual_income: 200000,
    caste_category: "OBC",
    twelfth_percentage: 85.0,
    state_of_domicile: "Delhi",
    course: "B.Sc.",
    gender: "MALE",
  };

  const recs = allActiveScholarships.map((s) =>
    evaluateScholarship(s, criteriaMap.get(s.id) || [], delhiStudent),
  );

  // Haryana POSE requires Haryana domicile -> fails
  const pose = recs.find((r) => r.code === "FS-POSE-2026");
  assert.equal(pose.overall_status, "LIKELY_INELIGIBLE");
  assert.ok(pose.failed_conditions.some((f) => f.includes("Domicile 'Delhi' does not match scheme state 'Haryana'")));

  // Haryana BC/OBC Post-Matric requires Haryana -> fails
  const harPms = recs.find((r) => r.code === "FS-HAR-PMS-2026");
  assert.equal(harPms.overall_status, "LIKELY_INELIGIBLE");
  assert.ok(harPms.failed_conditions.some((f) => f.includes("Domicile 'Delhi' does not match scheme state 'Haryana'")));
});

test("E2E — Benchmark Disability Student qualifies for DEPwD Disability scheme", async () => {
  const disabledStudent = {
    annual_income: 220000,
    caste_category: "GENERAL",
    twelfth_percentage: 60.0,
    state_of_domicile: "Rajasthan",
    gender: "MALE",
    disability_status: true,
  };

  const nonDisabledStudent = {
    ...disabledStudent,
    disability_status: false,
  };

  const disabledRec = evaluateScholarship(
    allActiveScholarships.find((s) => s.code === "FS-DEPWD-2026"),
    criteriaMap.get(allActiveScholarships.find((s) => s.code === "FS-DEPWD-2026").id) || [],
    disabledStudent,
  );
  assert.equal(disabledRec.failed_conditions.length, 0);
  assert.ok(disabledRec.reasons.some((r) => r.includes("Benchmark disability requirement satisfied")));

  const nonDisabledRec = evaluateScholarship(
    allActiveScholarships.find((s) => s.code === "FS-DEPWD-2026"),
    criteriaMap.get(allActiveScholarships.find((s) => s.code === "FS-DEPWD-2026").id) || [],
    nonDisabledStudent,
  );
  assert.equal(nonDisabledRec.overall_status, "LIKELY_INELIGIBLE");
  assert.ok(nonDisabledRec.failed_conditions.some((f) => f.includes("exclusively requires benchmark disability status")));
});

test("E2E — Gender restriction: Male student disqualified from AICTE Pragati Girls Scheme", async () => {
  const maleStudent = {
    annual_income: 300000,
    twelfth_percentage: 85.0,
    gender: "MALE",
  };

  const pragatiRec = evaluateScholarship(
    allActiveScholarships.find((s) => s.code === "FS-PRAGATI-2026"),
    criteriaMap.get(allActiveScholarships.find((s) => s.code === "FS-PRAGATI-2026").id) || [],
    maleStudent,
  );
  assert.equal(pragatiRec.overall_status, "LIKELY_INELIGIBLE");
  assert.ok(pragatiRec.failed_conditions.some((f) => f.includes("exclusively for FEMALE applicants")));
});

test.after(async () => {
  await getPool().end();
});
