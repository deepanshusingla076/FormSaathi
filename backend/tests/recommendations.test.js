/**
 * FormSaathi — AI Scholarship Recommendation Engine Tests
 * Copyright (c) 2024-2026 FormSaathi Technologies Pvt. Ltd.
 * All rights reserved.
 *
 * Run: node --test tests/recommendations.test.js
 */
const assert = require("node:assert/strict");
const test = require("node:test");
const { evaluateScholarship, evaluateCriterion } = require("../src/routes/recommendations");

const sampleScholarship = {
  id: 1,
  code: "FS-CSSS-2026",
  name: "Central Sector Scheme of Scholarships for College and University Students",
  authority: "Department of Higher Education, Ministry of Education",
  description: "Central scholarship awarded to meritorious students from low-income families.",
  benefits: "₹12,000 per annum for graduation; ₹20,000 per annum at postgraduate stage.",
  eligible_courses: "Regular Degree, B.A., B.Sc., B.Com., B.Tech., M.A., M.Sc.",
  target_categories: "GENERAL,OBC,SC,ST,EWS",
  target_gender: "ALL",
  target_state: null,
  min_percentage: 80.0,
  max_income: 450000.0,
  deadline: "2026-10-31",
  official_portal_url: "https://scholarships.gov.in/",
  guidelines_url: "https://scholarships.gov.in/public/schemeGuidelines/CSSS_GUIDLINES.pdf",
};

const sampleCriteria = [
  {
    id: 101,
    scholarship_id: 1,
    criterion_type: "income_limit",
    operator: "<=",
    required_value: 450000.0,
    required_text: null,
    is_mandatory: true,
    weight: 35,
    description: "Annual family income must not exceed ₹4,50,000 from all sources",
  },
  {
    id: 102,
    scholarship_id: 1,
    criterion_type: "percentage_threshold",
    operator: ">=",
    required_value: 80.0,
    required_text: null,
    is_mandatory: true,
    weight: 35,
    description: "Minimum 80% marks in Class 12th board examination",
  },
  {
    id: 103,
    scholarship_id: 1,
    criterion_type: "document_required",
    operator: "PRESENT",
    required_value: null,
    required_text: "Income Certificate",
    is_mandatory: true,
    weight: 15,
    description: "Valid Income Certificate issued by Revenue Authority",
  },
  {
    id: 104,
    scholarship_id: 1,
    criterion_type: "document_required",
    operator: "PRESENT",
    required_value: null,
    required_text: "Aadhaar Card",
    is_mandatory: true,
    weight: 15,
    description: "Aadhaar Card linked to active student bank account",
  },
];

test("recommendations — student meeting all conditions gets high match score and LIKELY_ELIGIBLE / NEEDS_REVIEW", () => {
  const profile = {
    annual_income: 250000,
    twelfth_percentage: 86.5,
    state_of_domicile: "Haryana",
    caste_category: "GENERAL",
    course: "B.Tech Computer Science",
  };

  const res = evaluateScholarship(sampleScholarship, sampleCriteria, profile);
  assert.ok(res.match_score >= 80, `Expected match score >= 80, got ${res.match_score}`);
  assert.ok(
    res.overall_status === "LIKELY_ELIGIBLE" || res.overall_status === "NEEDS_REVIEW",
    `Expected eligible/review status, got ${res.overall_status}`,
  );
  assert.equal(res.failed_conditions.length, 0);
  assert.ok(res.reasons.length >= 2);
  assert.ok(res.required_documents.includes("Income Certificate"));
  assert.ok(res.required_documents.includes("Aadhaar Card"));
  assert.equal(res.official_portal_url, "https://scholarships.gov.in/");
});

test("recommendations — student failing income requirement gets LIKELY_INELIGIBLE and low match score", () => {
  const profile = {
    annual_income: 750000, // Exceeds 4.5L limit
    twelfth_percentage: 88.0,
    caste_category: "GENERAL",
  };

  const res = evaluateScholarship(sampleScholarship, sampleCriteria, profile);
  assert.equal(res.overall_status, "LIKELY_INELIGIBLE");
  assert.ok(res.match_score <= 25, `Expected capped score <= 25, got ${res.match_score}`);
  assert.ok(res.failed_conditions.some((c) => c.includes("Income ₹7,50,000 vs limit ₹4,50,000")));
});

test("recommendations — student failing academic marks gets LIKELY_INELIGIBLE", () => {
  const profile = {
    annual_income: 200000,
    twelfth_percentage: 65.0, // Below 80%
    caste_category: "GENERAL",
  };

  const res = evaluateScholarship(sampleScholarship, sampleCriteria, profile);
  assert.equal(res.overall_status, "LIKELY_INELIGIBLE");
  assert.ok(res.match_score <= 25);
  assert.ok(res.failed_conditions.some((c) => c.includes("marks 65% vs required minimum 80%")));
});

test("recommendations — student with missing profile information gets INCOMPLETE_DATA", () => {
  const emptyProfile = {};

  const res = evaluateScholarship(sampleScholarship, sampleCriteria, emptyProfile);
  assert.equal(res.overall_status, "INCOMPLETE_DATA");
  assert.ok(res.match_score <= 25);
  assert.ok(res.missing_info.length > 0);
  assert.ok(res.missing_info.some((info) => info.includes("Annual family income")));
});

test("recommendations — SC Post-Matric reservation category matching", () => {
  const scScholarship = {
    id: 3,
    code: "FS-SC-POSTMATRIC",
    name: "Post-Matric Scholarship for SC Students",
    deadline: "2026-08-31",
  };
  const scCriteria = [
    {
      id: 301,
      scholarship_id: 3,
      criterion_type: "caste_category",
      operator: "=",
      required_text: "SC",
      is_mandatory: true,
      weight: 40,
      description: "Applicant must belong to Scheduled Caste (SC) category",
    },
    {
      id: 302,
      scholarship_id: 3,
      criterion_type: "income_limit",
      operator: "<=",
      required_value: 250000.0,
      is_mandatory: true,
      weight: 35,
      description: "Income <= ₹2,50,000",
    },
  ];

  // 1. SC student with eligible income
  const scStudent = { caste_category: "SC", annual_income: 180000 };
  const resSC = evaluateScholarship(scScholarship, scCriteria, scStudent);
  assert.equal(resSC.failed_conditions.length, 0);
  assert.ok(resSC.reasons.some((r) => r.includes("matches required (SC)")));

  // 2. GENERAL student applying for SC scholarship
  const genStudent = { caste_category: "GENERAL", annual_income: 180000 };
  const resGen = evaluateScholarship(scScholarship, scCriteria, genStudent);
  assert.equal(resGen.overall_status, "LIKELY_INELIGIBLE");
  assert.ok(resGen.failed_conditions.some((f) => f.includes("Category 'GENERAL' does not match required (SC)")));
});

test("recommendations — AICTE Pragati female-only gender requirement", () => {
  const pragatiCriteria = [
    {
      id: 501,
      criterion_type: "gender_requirement",
      operator: "=",
      required_text: "FEMALE",
      is_mandatory: true,
      weight: 40,
      description: "Scheme is exclusively for female students",
    },
    {
      id: 502,
      criterion_type: "income_limit",
      operator: "<=",
      required_value: 800000.0,
      is_mandatory: true,
      weight: 40,
      description: "Income <= 8L",
    },
  ];
  const pragati = { id: 5, code: "FS-PRAGATI-2026", name: "AICTE Pragati" };

  // Female student -> passes gender check
  const femaleRes = evaluateScholarship(pragati, pragatiCriteria, {
    gender: "FEMALE",
    annual_income: 400000,
  });
  assert.equal(femaleRes.failed_conditions.length, 0);
  assert.ok(femaleRes.reasons.some((r) => r.includes("Gender 'FEMALE' meets eligibility")));

  // Male student -> fails gender check
  const maleRes = evaluateScholarship(pragati, pragatiCriteria, {
    gender: "MALE",
    annual_income: 400000,
  });
  assert.equal(maleRes.overall_status, "LIKELY_INELIGIBLE");
  assert.ok(maleRes.failed_conditions.some((f) => f.includes("exclusively for FEMALE applicants")));
});

test("recommendations — state domicile requirement evaluation", () => {
  const haryanaOnlyCriterion = {
    id: 601,
    criterion_type: "domicile_requirement",
    operator: "=",
    required_text: "Haryana",
    is_mandatory: true,
    weight: 40,
    description: "Applicant must be a permanent resident of Haryana",
  };

  const haryanaStudent = evaluateCriterion(haryanaOnlyCriterion, { state_of_domicile: "Haryana" });
  assert.equal(haryanaStudent.status, "MEETS");

  const punjabStudent = evaluateCriterion(haryanaOnlyCriterion, { state_of_domicile: "Punjab" });
  assert.equal(punjabStudent.status, "FAILS");
  assert.ok(punjabStudent.notes.includes("does not match scheme state 'Haryana'"));
});

test("recommendations — disability requirement evaluation", () => {
  const disabilityCriterion = {
    id: 701,
    criterion_type: "disability_requirement",
    operator: "=",
    required_value: 1.0,
    is_mandatory: true,
    weight: 45,
    description: "Benchmark disability 40%+",
  };

  const disabledStudent = evaluateCriterion(disabilityCriterion, { disability_status: true });
  assert.equal(disabledStudent.status, "MEETS");

  const nonDisabledStudent = evaluateCriterion(disabilityCriterion, { disability_status: false });
  assert.equal(nonDisabledStudent.status, "FAILS");
});
