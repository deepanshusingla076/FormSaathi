/**
 * FormSaathi — Intelligent Document & Application Preparation Platform
 * Copyright (c) 2024-2026 FormSaathi Technologies Pvt. Ltd.
 * All rights reserved.
 */
const express = require("express");
const { z } = require("zod");
const { getPool } = require("../config/db");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth);

const createSchema = z.object({
  name: z.string().trim().min(3).max(255),
  deadline: z
    .union([z.string().regex(/^\d{4}-\d{2}-\d{2}$/), z.literal(""), z.null()])
    .optional(),
});

const updateSchema = z.object({
  name: z.string().trim().min(3).max(255).optional(),
  deadline: z
    .union([z.string().regex(/^\d{4}-\d{2}-\d{2}$/), z.literal(""), z.null()])
    .optional(),
  status: z.enum(["DRAFT", "IN_PROGRESS", "SUBMITTED", "CLOSED"]).optional(),
});

const checklistSchema = z.object({
  title: z.string().trim().min(1).max(255),
});

const checklistUpdateSchema = z.object({
  title: z.string().trim().min(1).max(255).optional(),
  completed: z.boolean().optional(),
});

function normalizeDeadline(value) {
  if (!value) return null;
  return value;
}

async function getOwnedApplication(userId, applicationId) {
  const [rows] = await getPool().execute(
    `SELECT id, name, deadline, status, created_at AS createdAt
     FROM applications
     WHERE id = ? AND user_id = ?
     LIMIT 1`,
    [applicationId, userId],
  );
  return rows[0] || null;
}

router.get("/", async (request, response, next) => {
  try {
    const [applications] = await getPool().execute(
      `SELECT
         a.id,
         a.name,
         a.deadline,
         a.status,
         a.created_at AS createdAt,
         COUNT(c.id) AS checklistCount,
         SUM(CASE WHEN c.completed = 1 THEN 1 ELSE 0 END) AS checklistCompleted
       FROM applications a
       LEFT JOIN checklist_items c ON c.application_id = a.id
       WHERE a.user_id = ?
       GROUP BY a.id
       ORDER BY a.created_at DESC`,
      [request.user.id],
    );
    const formattedApplications = applications.map((app) => ({
      ...app,
      checklistCount: Number(app.checklistCount || 0),
      checklistCompleted: Number(app.checklistCompleted || 0),
    }));
    response.json({ success: true, data: { applications: formattedApplications } });
  } catch (error) {
    next(error);
  }
});

router.post("/", async (request, response, next) => {
  try {
    const payload = createSchema.parse(request.body);
    const [result] = await getPool().execute(
      `INSERT INTO applications (user_id, name, deadline, status)
       VALUES (?, ?, ?, 'DRAFT')`,
      [request.user.id, payload.name, normalizeDeadline(payload.deadline)],
    );
    const application = await getOwnedApplication(
      request.user.id,
      result.insertId,
    );
    response.status(201).json({ success: true, data: { application } });
  } catch (error) {
    next(error);
  }
});

router.get("/:id", async (request, response, next) => {
  try {
    const application = await getOwnedApplication(
      request.user.id,
      request.params.id,
    );
    if (!application) {
      return response.status(404).json({
        success: false,
        message: "Application not found",
        errorCode: "APPLICATION_NOT_FOUND",
      });
    }

    const [checklist] = await getPool().execute(
      `SELECT id, title, completed, created_at AS createdAt
       FROM checklist_items
       WHERE application_id = ?
       ORDER BY created_at ASC`,
      [application.id],
    );

    const formattedChecklist = checklist.map((item) => ({
      ...item,
      completed: Boolean(item.completed),
    }));

    response.json({
      success: true,
      data: { application: { ...application, checklist: formattedChecklist } },
    });
  } catch (error) {
    next(error);
  }
});

router.patch("/:id", async (request, response, next) => {
  try {
    const payload = updateSchema.parse(request.body);
    const application = await getOwnedApplication(
      request.user.id,
      request.params.id,
    );
    if (!application) {
      return response.status(404).json({
        success: false,
        message: "Application not found",
        errorCode: "APPLICATION_NOT_FOUND",
      });
    }

    const name = payload.name ?? application.name;
    const status = payload.status ?? application.status;
    const deadline =
      payload.deadline === undefined
        ? application.deadline
        : normalizeDeadline(payload.deadline);

    await getPool().execute(
      `UPDATE applications
       SET name = ?, deadline = ?, status = ?
       WHERE id = ? AND user_id = ?`,
      [name, deadline, status, application.id, request.user.id],
    );

    const updated = await getOwnedApplication(request.user.id, application.id);
    response.json({ success: true, data: { application: updated } });
  } catch (error) {
    next(error);
  }
});

router.post("/:id/checklist", async (request, response, next) => {
  try {
    const payload = checklistSchema.parse(request.body);
    const application = await getOwnedApplication(
      request.user.id,
      request.params.id,
    );
    if (!application) {
      return response.status(404).json({
        success: false,
        message: "Application not found",
        errorCode: "APPLICATION_NOT_FOUND",
      });
    }

    const [result] = await getPool().execute(
      `INSERT INTO checklist_items (application_id, title, completed)
       VALUES (?, ?, FALSE)`,
      [application.id, payload.title],
    );

    response.status(201).json({
      success: true,
      data: {
        item: {
          id: result.insertId,
          title: payload.title,
          completed: false,
        },
      },
    });
  } catch (error) {
    next(error);
  }
});

router.patch("/:id/checklist/:itemId", async (request, response, next) => {
  try {
    const payload = checklistUpdateSchema.parse(request.body);
    const application = await getOwnedApplication(
      request.user.id,
      request.params.id,
    );
    if (!application) {
      return response.status(404).json({
        success: false,
        message: "Application not found",
        errorCode: "APPLICATION_NOT_FOUND",
      });
    }

    const [rows] = await getPool().execute(
      `SELECT id, title, completed, created_at AS createdAt
       FROM checklist_items
       WHERE id = ? AND application_id = ?
       LIMIT 1`,
      [request.params.itemId, application.id],
    );
    const item = rows[0];
    if (!item) {
      return response.status(404).json({
        success: false,
        message: "Checklist item not found",
        errorCode: "CHECKLIST_NOT_FOUND",
      });
    }

    const title = payload.title ?? item.title;
    const completed =
      payload.completed === undefined
        ? Boolean(item.completed)
        : Boolean(payload.completed);

    await getPool().execute(
      `UPDATE checklist_items
       SET title = ?, completed = ?
       WHERE id = ? AND application_id = ?`,
      [title, completed, item.id, application.id],
    );

    response.json({
      success: true,
      data: {
        item: { ...item, title, completed: Boolean(completed) },
      },
    });
  } catch (error) {
    next(error);
  }
});

router.delete("/:id/checklist/:itemId", async (request, response, next) => {
  try {
    const application = await getOwnedApplication(
      request.user.id,
      request.params.id,
    );
    if (!application) {
      return response.status(404).json({
        success: false,
        message: "Application not found",
        errorCode: "APPLICATION_NOT_FOUND",
      });
    }

    const [result] = await getPool().execute(
      "DELETE FROM checklist_items WHERE id = ? AND application_id = ?",
      [request.params.itemId, application.id],
    );

    if (result.affectedRows === 0) {
      return response.status(404).json({
        success: false,
        message: "Checklist item not found",
        errorCode: "CHECKLIST_NOT_FOUND",
      });
    }

    response.json({
      success: true,
      message: "Checklist item removed",
    });
  } catch (error) {
    next(error);
  }
});

async function generateSmartChecklistForApplication(
  userId,
  applicationId,
  documentId = null,
) {
  const pool = getPool();
  const application = await getOwnedApplication(userId, applicationId);
  if (!application) {
    const error = new Error("Application not found");
    error.statusCode = 404;
    throw error;
  }

  // 1. Fetch student's profile for personalization
  const [profiles] = await pool.execute(
    "SELECT * FROM applicant_profiles WHERE user_id = ? LIMIT 1",
    [userId],
  );
  const profile = profiles[0] || null;

  // 2. Fetch AI-extracted requirements from uploaded scholarship PDFs
  let reqQuery = `
    SELECT er.*, d.original_name AS documentName
    FROM extracted_requirements er
    JOIN documents d ON d.id = er.document_id
    WHERE d.user_id = ?
  `;
  const queryParams = [userId];
  if (documentId) {
    reqQuery += " AND er.document_id = ?";
    queryParams.push(documentId);
  }
  reqQuery += " ORDER BY er.nlp_confidence DESC, er.created_at DESC";

  const [extractedRequirements] = await pool.execute(reqQuery, queryParams);

  // 3. Existing checklist items to avoid duplicates
  const [existingRows] = await pool.execute(
    `SELECT id, title, completed, created_at AS createdAt
     FROM checklist_items
     WHERE application_id = ?
     ORDER BY created_at ASC`,
    [application.id],
  );

  const existingTitles = existingRows.map((r) => r.title.toLowerCase().trim());

  function isDuplicate(candidate) {
    const lower = candidate.toLowerCase().trim();
    if (existingTitles.includes(lower)) return true;
    const keywords = [
      "aadhaar",
      "income",
      "caste",
      "category",
      "marksheet",
      "transcript",
      "bonafide",
      "passbook",
      "bank",
      "fee receipt",
      "domicile",
      "disability",
      "photograph",
      "ration",
      "voter",
    ];
    for (const kw of keywords) {
      if (lower.includes(kw) && existingTitles.some((e) => e.includes(kw))) {
        return true;
      }
    }
    return false;
  }

  const newDocumentTitles = [];

  function addCandidate(title) {
    if (!title) return;
    const clean = title.trim();
    if (!clean) return;
    if (isDuplicate(clean)) return;
    if (newDocumentTitles.some((t) => t.toLowerCase() === clean.toLowerCase())) {
      return;
    }
    newDocumentTitles.push(clean);
  }

  // A. Process NLP-extracted requirements from scholarship notices
  const documentKeywordsMap = [
    { pattern: /aadhaar/i, title: "Aadhaar Card (UIDAI Identity Proof)" },
    { pattern: /income/i, title: "Income Certificate (Current FY - Issued by Tehsildar/SDM)" },
    {
      pattern: /caste|category|sc|st|obc|ews/i,
      title:
        profile?.caste_category && profile.caste_category !== "GENERAL"
          ? `Caste Certificate (${profile.caste_category} Category)`
          : "Caste / Category Certificate",
    },
    {
      pattern: /mark\s*sheet|transcript|grade/i,
      title: "Marksheet of Qualifying Examination (Class 10th / 12th / Degree)",
    },
    {
      pattern: /bonafide|bona\s*fide|enrollment/i,
      title: "Bonafide Student Certificate (From Current School/College)",
    },
    {
      pattern: /passbook|bank/i,
      title: "Bank Account Passbook (Student Account with IFSC & Name)",
    },
    { pattern: /fee\s*receipt/i, title: "Fee Payment Receipt (Current Academic Session)" },
    {
      pattern: /domicile|resident/i,
      title: profile?.state_of_domicile
        ? `Domicile Certificate (${profile.state_of_domicile})`
        : "Domicile / Resident Certificate",
    },
    { pattern: /disability|pwd/i, title: "Disability / PwD Certificate (Medical Board Issued)" },
    { pattern: /ration/i, title: "Ration Card / BPL Proof" },
    { pattern: /photo/i, title: "Recent Passport-size Photographs" },
    { pattern: /affidavit|declaration/i, title: "Self-Declaration / Non-Availment Affidavit" },
    { pattern: /admit/i, title: "Admit Card / Entrance Exam Scorecard" },
    { pattern: /birth/i, title: "Birth Certificate / Age Proof" },
  ];

  for (const req of extractedRequirements) {
    if (req.requirement_type === "document_required") {
      let matched = false;
      const combined = `${req.description} ${req.source_text || ""}`;
      for (const item of documentKeywordsMap) {
        if (item.pattern.test(combined)) {
          addCandidate(item.title);
          matched = true;
          break;
        }
      }
      if (!matched && req.description) {
        const raw = req.description.replace(/^Document required:\s*/i, "").trim();
        if (raw.length > 2) {
          addCandidate(`${raw.charAt(0).toUpperCase() + raw.slice(1)} (Mandatory Submission)`);
        }
      }
    } else if (req.requirement_type === "income_limit") {
      addCandidate("Income Certificate (Current FY - Family Income Verification)");
    } else if (req.requirement_type === "caste_category") {
      if (profile?.caste_category && profile.caste_category !== "GENERAL") {
        addCandidate(`Caste Certificate (${profile.caste_category} Category Verification)`);
      } else {
        addCandidate("Caste / Category Certificate (SC/ST/OBC/EWS)");
      }
    } else if (
      req.requirement_type === "percentage_threshold" ||
      req.requirement_type === "cgpa_threshold"
    ) {
      addCandidate("Qualifying Examination Marksheet (Academic Eligibility Proof)");
    } else if (req.requirement_type === "domicile_requirement") {
      addCandidate(
        profile?.state_of_domicile
          ? `Domicile Certificate (${profile.state_of_domicile})`
          : "State Domicile / Resident Certificate",
      );
    }
  }

  // B. Personalize with student's profile attributes
  if (profile) {
    if (profile.caste_category && profile.caste_category !== "GENERAL") {
      addCandidate(`Caste Certificate (${profile.caste_category} Category)`);
    }
    if (profile.annual_income !== null && profile.annual_income !== undefined) {
      addCandidate("Income Certificate (Current FY - Issued by Tehsildar/Revenue Authority)");
    }
    if (profile.disability_status) {
      addCandidate("Disability Certificate (Medical Board Issued PwD Certificate)");
    }
    if (profile.state_of_domicile) {
      addCandidate(`State Domicile Certificate (${profile.state_of_domicile})`);
    }
    if (profile.tenth_percentage !== null) {
      addCandidate("Class 10th Passing Certificate & Marksheet");
    }
    if (profile.twelfth_percentage !== null) {
      addCandidate("Class 12th Passing Certificate & Marksheet");
    }
  }

  // C. Baseline mandatory documents for student scholarship compliance
  addCandidate("Aadhaar Card (UIDAI Identity Proof)");
  addCandidate("Bank Account Passbook (Showing Account Number & IFSC)");
  addCandidate("College / Institute Bonafide Certificate");
  addCandidate("Current Year Academic Fee Receipt");
  addCandidate("Recent Passport-size Photograph");

  // D. Insert newly identified items into checklist_items table
  for (const title of newDocumentTitles) {
    await pool.execute(
      "INSERT INTO checklist_items (application_id, title, completed) VALUES (?, ?, FALSE)",
      [application.id, title],
    );
  }

  // E. Retrieve all updated checklist items
  const [updatedRows] = await pool.execute(
    `SELECT id, title, completed, created_at AS createdAt
     FROM checklist_items
     WHERE application_id = ?
     ORDER BY completed ASC, created_at ASC`,
    [application.id],
  );

  const formattedItems = updatedRows.map((r) => ({
    ...r,
    completed: Boolean(r.completed),
  }));

  const completedCount = formattedItems.filter((r) => r.completed).length;

  return {
    applicationId: application.id,
    applicationName: application.name,
    generatedCount: newDocumentTitles.length,
    totalCount: formattedItems.length,
    completedCount,
    checklist: formattedItems,
  };
}

router.post("/:id/generate-checklist", async (request, response, next) => {
  try {
    const documentId = request.body?.document_id
      ? Number(request.body.document_id)
      : null;
    const result = await generateSmartChecklistForApplication(
      request.user.id,
      request.params.id,
      documentId,
    );
    response.status(201).json({
      success: true,
      message: `Generated ${result.generatedCount} document checklist items`,
      data: result,
    });
  } catch (error) {
    next(error);
  }
});

router.post("/smart-checklist/generate", async (request, response, next) => {
  try {
    const pool = getPool();
    let applicationId = request.body?.application_id
      ? Number(request.body.application_id)
      : null;
    const documentId = request.body?.document_id
      ? Number(request.body.document_id)
      : null;

    if (!applicationId) {
      const [apps] = await pool.execute(
        "SELECT id FROM applications WHERE user_id = ? ORDER BY created_at DESC LIMIT 1",
        [request.user.id],
      );
      if (apps.length > 0) {
        applicationId = apps[0].id;
      } else {
        const [createResult] = await pool.execute(
          "INSERT INTO applications (user_id, name, status) VALUES (?, 'Scholarship Application', 'DRAFT')",
          [request.user.id],
        );
        applicationId = createResult.insertId;
      }
    }

    const result = await generateSmartChecklistForApplication(
      request.user.id,
      applicationId,
      documentId,
    );
    response.status(201).json({
      success: true,
      message: `Generated ${result.generatedCount} document checklist items`,
      data: result,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
