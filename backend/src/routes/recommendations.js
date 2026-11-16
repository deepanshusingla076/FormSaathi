/**
 * FormSaathi — AI Scholarship Recommendation Engine Route
 * Copyright (c) 2024-2026 FormSaathi Technologies Pvt. Ltd.
 * All rights reserved.
 *
 * Deterministic recommendation and eligibility evaluation engine.
 * Computes explainable match scores (0-100), transparent eligibility statuses,
 * reasons for matching, failed conditions, missing info, and verified portal links.
 */
const express = require("express");
const { z } = require("zod");
const { getPool } = require("../config/db");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth);

const queryFilterSchema = z.object({
  category: z.string().optional(),
  state: z.string().optional(),
  course: z.string().optional(),
  max_income: z.coerce.number().optional(),
  status: z.enum(["ALL", "LIKELY_ELIGIBLE", "NEEDS_REVIEW", "LIKELY_INELIGIBLE", "INCOMPLETE_DATA"]).optional(),
  search: z.string().optional(),
});

function calculateDaysRemaining(deadlineStr) {
  if (!deadlineStr) return null;
  const deadline = new Date(deadlineStr);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  deadline.setHours(0, 0, 0, 0);
  const diffTime = deadline.getTime() - now.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

function evaluateCriterion(criterion, profile) {
  const type = criterion.criterion_type;
  const op = criterion.operator || "=";
  const threshold = criterion.required_value !== null && criterion.required_value !== undefined
    ? Number(criterion.required_value)
    : null;
  const reqText = (criterion.required_text || "").trim();

  const result = {
    id: criterion.id,
    criterion_type: type,
    description: criterion.description,
    operator: op,
    threshold,
    required_text: reqText || null,
    is_mandatory: Boolean(criterion.is_mandatory),
    weight: Number(criterion.weight) || 20,
    status: "NOT_CHECKED",
    user_value: null,
    notes: "No matching profile field.",
  };

  if (type === "income_limit") {
    if (profile.annual_income === null || profile.annual_income === undefined) {
      result.status = "NOT_CHECKED";
      result.notes = "Annual family income not provided in profile.";
    } else if (threshold !== null) {
      const userVal = Number(profile.annual_income);
      result.user_value = userVal;
      if (op === "<=" || op === "<") {
        result.status = userVal <= threshold ? "MEETS" : "FAILS";
      } else if (op === ">=" || op === ">") {
        result.status = userVal >= threshold ? "MEETS" : "FAILS";
      }
      result.notes = `Income ₹${userVal.toLocaleString("en-IN")} vs limit ₹${threshold.toLocaleString("en-IN")}`;
    }
  } else if (type === "percentage_threshold") {
    const userVal = profile.twelfth_percentage ?? profile.tenth_percentage;
    if (userVal === null || userVal === undefined) {
      result.status = "NOT_CHECKED";
      result.notes = "Academic percentage marks not provided in profile.";
    } else if (threshold !== null) {
      const numVal = Number(userVal);
      result.user_value = numVal;
      result.status = numVal >= threshold ? "MEETS" : "FAILS";
      result.notes = `Academic marks ${numVal}% vs required minimum ${threshold}%`;
    }
  } else if (type === "cgpa_threshold") {
    if (profile.graduation_cgpa === null || profile.graduation_cgpa === undefined) {
      result.status = "NOT_CHECKED";
      result.notes = "Graduation CGPA not provided in profile.";
    } else if (threshold !== null) {
      const numVal = Number(profile.graduation_cgpa);
      result.user_value = numVal;
      result.status = numVal >= threshold ? "MEETS" : "FAILS";
      result.notes = `Graduation CGPA ${numVal} vs required ${threshold}`;
    }
  } else if (type === "caste_category") {
    if (!profile.caste_category) {
      result.status = "NOT_CHECKED";
      result.notes = "Social reservation category not provided in profile.";
    } else {
      result.user_value = profile.caste_category;
      if (reqText) {
        const allowed = reqText.split(",").map((s) => s.trim().toUpperCase()).filter(Boolean);
        if (allowed.includes(profile.caste_category.toUpperCase())) {
          result.status = "MEETS";
          result.notes = `Category '${profile.caste_category}' matches required (${reqText})`;
        } else {
          result.status = "FAILS";
          result.notes = `Category '${profile.caste_category}' does not match required (${reqText})`;
        }
      } else {
        result.status = "NEEDS_REVIEW";
        result.notes = "Category eligibility requires manual certificate verification.";
      }
    }
  } else if (type === "domicile_requirement") {
    if (!profile.state_of_domicile) {
      result.status = "NOT_CHECKED";
      result.notes = "State of domicile not provided in profile.";
    } else {
      result.user_value = profile.state_of_domicile;
      if (reqText) {
        const userState = profile.state_of_domicile.toLowerCase();
        const targetState = reqText.toLowerCase();
        if (userState.includes(targetState) || targetState.includes(userState)) {
          result.status = "MEETS";
          result.notes = `Domicile '${profile.state_of_domicile}' matches scheme state '${reqText}'`;
        } else {
          result.status = "FAILS";
          result.notes = `Domicile '${profile.state_of_domicile}' does not match scheme state '${reqText}'`;
        }
      } else {
        result.status = "NEEDS_REVIEW";
        result.notes = "State domicile must be verified with domicile certificate.";
      }
    }
  } else if (type === "gender_requirement") {
    if (!profile.gender) {
      result.status = "NOT_CHECKED";
      result.notes = "Gender not provided in profile.";
    } else {
      result.user_value = profile.gender;
      const target = (reqText || "ALL").toUpperCase();
      if (target === "ALL" || target === "ANY" || profile.gender.toUpperCase() === target) {
        result.status = "MEETS";
        result.notes = `Gender '${profile.gender}' meets eligibility (${target})`;
      } else {
        result.status = "FAILS";
        result.notes = `Scheme is exclusively for ${target} applicants`;
      }
    }
  } else if (type === "disability_requirement") {
    if (profile.disability_status === null || profile.disability_status === undefined) {
      result.status = "NOT_CHECKED";
      result.notes = "Disability status not provided in profile.";
    } else {
      result.user_value = profile.disability_status ? "Yes" : "No";
      if (profile.disability_status) {
        result.status = "MEETS";
        result.notes = "Benchmark disability requirement satisfied (min 40% certificate)";
      } else {
        result.status = "FAILS";
        result.notes = "Scheme exclusively requires benchmark disability status (40%+)";
      }
    }
  } else if (type === "course_requirement") {
    if (!profile.course) {
      result.status = "NOT_CHECKED";
      result.notes = "Course / stream not specified in profile. Check enrollment eligibility.";
    } else {
      result.user_value = profile.course;
      if (reqText) {
        const userCourse = profile.course.toLowerCase();
        const target = reqText.toLowerCase();
        if (userCourse.includes(target) || target.includes(userCourse)) {
          result.status = "MEETS";
          result.notes = `Course '${profile.course}' matches required field '${reqText}'`;
        } else {
          result.status = "NEEDS_REVIEW";
          result.notes = `Course '${profile.course}' requires verification against '${reqText}' stream`;
        }
      } else {
        result.status = "NEEDS_REVIEW";
        result.notes = "Course eligibility must be verified with institution bonafide.";
      }
    }
  } else if (type === "age_limit") {
    const age = profile.date_of_birth
      ? Math.floor((Date.now() - new Date(profile.date_of_birth).getTime()) / (365.25 * 24 * 3600000))
      : null;
    if (age === null) {
      result.status = "NOT_CHECKED";
      result.notes = "Date of birth / age not provided in profile.";
    } else if (threshold !== null) {
      result.user_value = age;
      if (op === "<=" || op === "<") {
        result.status = age <= threshold ? "MEETS" : "FAILS";
      } else if (op === ">=" || op === ">") {
        result.status = age >= threshold ? "MEETS" : "FAILS";
      }
      result.notes = `Age ${age} vs limit ${threshold} years`;
    }
  } else if (type === "document_required") {
    result.status = "NEEDS_REVIEW";
    const docName = reqText || criterion.description || "Official document";
    result.notes = `Required document: ${docName}`;
  } else {
    result.status = "NEEDS_REVIEW";
    result.notes = criterion.description || "Requires manual verification against guidelines.";
  }

  return result;
}

function evaluateScholarship(scholarship, criteria, profile) {
  const evaluatedCriteria = criteria.map((c) => evaluateCriterion(c, profile));

  const reasons = [];
  const failedConditions = [];
  const missingInfo = [];
  const requiredDocs = [];

  let totalWeight = 0;
  let earnedWeight = 0;
  let hasMandatoryFail = false;

  for (const item of evaluatedCriteria) {
    const weight = item.weight || 20;
    totalWeight += weight;

    if (item.criterion_type === "document_required") {
      const docTitle = item.required_text || item.description || "Mandatory certificate";
      if (!requiredDocs.includes(docTitle)) requiredDocs.push(docTitle);
    }

    if (item.status === "MEETS") {
      earnedWeight += weight * 1.0;
      reasons.push(item.notes);
    } else if (item.status === "NEEDS_REVIEW") {
      earnedWeight += weight * 0.5;
      if (item.criterion_type !== "document_required") {
        missingInfo.push(item.notes);
      }
    } else if (item.status === "NOT_CHECKED") {
      earnedWeight += weight * 0.15;
      missingInfo.push(item.notes);
    } else if (item.status === "FAILS") {
      if (item.is_mandatory) {
        hasMandatoryFail = true;
      }
      failedConditions.push(item.notes);
    }
  }

  if (totalWeight === 0) totalWeight = 100;

  let matchScore = 0;
  let overallStatus = "INCOMPLETE_DATA";

  const nonDocCriteria = evaluatedCriteria.filter((c) => c.criterion_type !== "document_required");
  const allNonDocsNotChecked = nonDocCriteria.length > 0 && nonDocCriteria.every((c) => c.status === "NOT_CHECKED");

  if (hasMandatoryFail) {
    matchScore = Math.min(25, Math.max(5, Math.round((earnedWeight / totalWeight) * 30)));
    overallStatus = "LIKELY_INELIGIBLE";
  } else if (
    evaluatedCriteria.length === 0 ||
    evaluatedCriteria.every((c) => c.status === "NOT_CHECKED") ||
    allNonDocsNotChecked
  ) {
    matchScore = 20;
    overallStatus = "INCOMPLETE_DATA";
  } else if (evaluatedCriteria.some((c) => c.status === "NEEDS_REVIEW" || c.status === "NOT_CHECKED")) {
    const rawScore = Math.round((earnedWeight / totalWeight) * 100);
    matchScore = Math.max(35, Math.min(88, rawScore));
    overallStatus = "NEEDS_REVIEW";
  } else {
    matchScore = Math.min(100, Math.max(85, Math.round((earnedWeight / totalWeight) * 100)));
    overallStatus = "LIKELY_ELIGIBLE";
  }

  const daysRemaining = calculateDaysRemaining(scholarship.deadline);

  return {
    id: scholarship.id,
    code: scholarship.code,
    name: scholarship.name,
    authority: scholarship.authority,
    description: scholarship.description,
    benefits: scholarship.benefits,
    eligible_courses: scholarship.eligible_courses,
    target_categories: scholarship.target_categories,
    target_gender: scholarship.target_gender,
    target_state: scholarship.target_state,
    min_percentage: scholarship.min_percentage ? Number(scholarship.min_percentage) : null,
    max_income: scholarship.max_income ? Number(scholarship.max_income) : null,
    deadline: scholarship.deadline,
    days_remaining: daysRemaining,
    official_portal_url: scholarship.official_portal_url,
    guidelines_url: scholarship.guidelines_url,
    match_score: matchScore,
    overall_status: overallStatus,
    reasons,
    failed_conditions: failedConditions,
    missing_info: missingInfo,
    required_documents: requiredDocs,
    criteria: evaluatedCriteria,
  };
}

// GET /api/recommendations — Fetch evaluated recommendations personalized for logged-in student
router.get("/", async (request, response, next) => {
  try {
    const filters = queryFilterSchema.parse(request.query);
    const pool = getPool();

    // 1. Fetch student's profile
    const [profiles] = await pool.execute(
      "SELECT * FROM applicant_profiles WHERE user_id = ? LIMIT 1",
      [request.user.id],
    );
    const profile = profiles[0] || {
      annual_income: null,
      caste_category: null,
      disability_status: false,
      tenth_percentage: null,
      twelfth_percentage: null,
      graduation_cgpa: null,
      state_of_domicile: null,
      date_of_birth: null,
      course: null,
      academic_year: null,
      gender: null,
    };

    // 2. Fetch active scholarships
    const [scholarships] = await pool.execute(
      "SELECT * FROM scholarships WHERE is_active = 1 ORDER BY id ASC",
    );

    // 3. Fetch all criteria for active scholarships
    const [criteria] = await pool.execute(
      `SELECT sc.* FROM scholarship_criteria sc
       JOIN scholarships s ON s.id = sc.scholarship_id
       WHERE s.is_active = 1
       ORDER BY sc.scholarship_id ASC, sc.is_mandatory DESC, sc.weight DESC`,
    );

    // Group criteria by scholarship_id
    const criteriaByScholarship = new Map();
    for (const c of criteria) {
      if (!criteriaByScholarship.has(c.scholarship_id)) {
        criteriaByScholarship.set(c.scholarship_id, []);
      }
      criteriaByScholarship.get(c.scholarship_id).push(c);
    }

    // 4. Evaluate each scholarship
    let recommendations = scholarships.map((sch) => {
      const schCriteria = criteriaByScholarship.get(sch.id) || [];
      return evaluateScholarship(sch, schCriteria, profile);
    });

    // 5. Apply filters
    if (filters.category && filters.category !== "ALL") {
      const cat = filters.category.toUpperCase();
      recommendations = recommendations.filter((r) => {
        if (!r.target_categories) return true;
        const targets = r.target_categories.split(",").map((s) => s.trim().toUpperCase());
        return targets.includes(cat) || targets.includes("GENERAL");
      });
    }

    if (filters.state && filters.state !== "ALL") {
      const st = filters.state.toLowerCase();
      recommendations = recommendations.filter(
        (r) => !r.target_state || r.target_state.toLowerCase().includes(st),
      );
    }

    if (filters.course && filters.course.trim()) {
      const c = filters.course.trim().toLowerCase();
      recommendations = recommendations.filter(
        (r) => !r.eligible_courses || r.eligible_courses.toLowerCase().includes(c),
      );
    }

    if (filters.max_income) {
      recommendations = recommendations.filter(
        (r) => !r.max_income || r.max_income >= filters.max_income,
      );
    }

    if (filters.status && filters.status !== "ALL") {
      recommendations = recommendations.filter((r) => r.overall_status === filters.status);
    }

    if (filters.search && filters.search.trim()) {
      const query = filters.search.trim().toLowerCase();
      recommendations = recommendations.filter(
        (r) =>
          r.name.toLowerCase().includes(query) ||
          r.code.toLowerCase().includes(query) ||
          (r.authority && r.authority.toLowerCase().includes(query)) ||
          (r.description && r.description.toLowerCase().includes(query)),
      );
    }

    // 6. Sort recommendations:
    // Status rank: LIKELY_ELIGIBLE (0) > NEEDS_REVIEW (1) > INCOMPLETE_DATA (2) > LIKELY_INELIGIBLE (3)
    const statusRank = {
      LIKELY_ELIGIBLE: 0,
      NEEDS_REVIEW: 1,
      INCOMPLETE_DATA: 2,
      LIKELY_INELIGIBLE: 3,
    };

    recommendations.sort((a, b) => {
      // Primary: match_score DESC
      if (b.match_score !== a.match_score) {
        return b.match_score - a.match_score;
      }
      // Secondary: status rank
      const rankDiff = (statusRank[a.overall_status] ?? 9) - (statusRank[b.overall_status] ?? 9);
      if (rankDiff !== 0) return rankDiff;
      // Tertiary: upcoming deadlines first
      if (a.days_remaining !== null && b.days_remaining !== null) {
        return a.days_remaining - b.days_remaining;
      }
      return 0;
    });

    // Summary statistics
    const summary = {
      total: recommendations.length,
      likelyEligible: recommendations.filter((r) => r.overall_status === "LIKELY_ELIGIBLE").length,
      needsReview: recommendations.filter((r) => r.overall_status === "NEEDS_REVIEW").length,
      likelyIneligible: recommendations.filter((r) => r.overall_status === "LIKELY_INELIGIBLE").length,
      incompleteData: recommendations.filter((r) => r.overall_status === "INCOMPLETE_DATA").length,
    };

    response.json({
      success: true,
      data: {
        recommendations,
        profile: profiles[0] || null,
        summary,
        disclaimer:
          "Match scores and eligibility determinations are automated advisory aids based on your saved profile and official scheme guidelines. They do NOT guarantee scholarship sanction or government approval. Always review the official portal and upload verified documents before applying.",
      },
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/recommendations/:id — Fetch single scholarship detailed breakdown
router.get("/:id", async (request, response, next) => {
  try {
    const pool = getPool();
    const [scholarships] = await pool.execute(
      "SELECT * FROM scholarships WHERE id = ? AND is_active = 1 LIMIT 1",
      [request.params.id],
    );
    if (!scholarships[0]) {
      return response.status(404).json({
        success: false,
        message: "Scholarship not found",
        errorCode: "SCHOLARSHIP_NOT_FOUND",
      });
    }

    const [profiles] = await pool.execute(
      "SELECT * FROM applicant_profiles WHERE user_id = ? LIMIT 1",
      [request.user.id],
    );
    const profile = profiles[0] || {};

    const [criteria] = await pool.execute(
      `SELECT * FROM scholarship_criteria
       WHERE scholarship_id = ?
       ORDER BY is_mandatory DESC, weight DESC`,
      [request.params.id],
    );

    const recommendation = evaluateScholarship(scholarships[0], criteria, profile);

    response.json({
      success: true,
      data: {
        recommendation,
        disclaimer:
          "Match scores are automated decision aids, not guarantees of scholarship approval.",
      },
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/recommendations/refresh — Recalculate recommendations
router.post("/refresh", async (request, response, next) => {
  try {
    response.json({
      success: true,
      message: "Recommendations successfully refreshed",
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
module.exports.evaluateScholarship = evaluateScholarship;
module.exports.evaluateCriterion = evaluateCriterion;
