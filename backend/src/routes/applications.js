const express = require("express");
const { z } = require("zod");
const { getPool } = require("../config/db");
const { requireAuth } = require("../middleware/auth");
const { logAudit } = require("../utils/audit");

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
  status: z.enum([
    "NOT_STARTED", "DRAFT", "IN_PROGRESS",
    "DOCUMENTS_PENDING", "READY_TO_APPLY",
    "SUBMITTED", "COMPLETED", "CLOSED",
  ]).optional(),
  notes: z.string().max(5000).nullable().optional(),
});

const checklistSchema = z.object({
  title: z.string().trim().min(1).max(255),
});

const checklistUpdateSchema = z.object({
  title: z.string().trim().min(1).max(255).optional(),
  completed: z.boolean().optional(),
});

const sourceDocumentSchema = z.object({
  document_id: z.number().int().positive(),
});

function normalizeDeadline(value) {
  if (!value) return null;
  return value;
}

function normalizeDocumentType(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/certificate|document|proof|card|copy/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function documentMatchesRequirement(documentType, requirementTitle) {
  const documentTokens = new Set(normalizeDocumentType(documentType).split(/\s+/).filter(Boolean));
  const requirementTokens = normalizeDocumentType(requirementTitle)
    .split(/\s+/)
    .filter((token) => token.length > 2);
  return requirementTokens.length > 0 &&
    requirementTokens.some((token) => documentTokens.has(token));
}

async function getOwnedApplication(userId, applicationId) {
  const [rows] = await getPool().execute(
    `SELECT id, name, deadline, status, notes, created_at AS createdAt
     FROM applications
     WHERE id = ? AND user_id = ?
     LIMIT 1`,
    [applicationId, userId],
  );
  return rows[0] || null;
}

// ---- Deadline Risk Detection (must be BEFORE /:id routes) ----
router.get("/deadline-risks", async (request, response, next) => {
  try {
    const [applications] = await getPool().execute(
      `SELECT a.id, a.name, a.deadline, a.status,
              COUNT(c.id) AS checklistTotal,
              SUM(CASE WHEN c.completed = 1 THEN 1 ELSE 0 END) AS checklistDone
       FROM applications a
       LEFT JOIN checklist_items c ON c.application_id = a.id
       WHERE a.user_id = ? AND a.deadline IS NOT NULL
         AND a.status NOT IN ('SUBMITTED', 'COMPLETED', 'CLOSED')
       GROUP BY a.id
       ORDER BY a.deadline ASC`,
      [request.user.id],
    );

    const risks = [];
    const now = Date.now();
    for (const app of applications) {
      const daysLeft = Math.ceil(
        (new Date(app.deadline).getTime() - now) / 86400000,
      );
      const total = Number(app.checklistTotal || 0);
      const done = Number(app.checklistDone || 0);
      const pending = total - done;

      let riskLevel;
      if (daysLeft < 0) riskLevel = "PAST_DUE";
      else if (daysLeft <= 3) riskLevel = "CRITICAL";
      else if (daysLeft <= 7) riskLevel = "HIGH";
      else if (daysLeft <= 14) riskLevel = "MODERATE";
      else riskLevel = "LOW";

      // Only include HIGH/CRITICAL/PAST_DUE, or MODERATE with pending tasks
      if (riskLevel === "LOW" && pending === 0) continue;

      risks.push({
        applicationId: app.id,
        applicationName: app.name,
        deadline: app.deadline,
        daysRemaining: daysLeft,
        riskLevel,
        status: app.status,
        pendingTasks: pending,
        totalTasks: total,
        message: daysLeft < 0
          ? `Deadline passed ${Math.abs(daysLeft)} day(s) ago with ${pending} unfinished task(s)`
          : daysLeft <= 3
            ? `Only ${daysLeft} day(s) left and ${pending} task(s) pending`
            : `${daysLeft} day(s) until deadline, ${pending} task(s) remaining`,
      });
    }

    response.json({
      success: true,
      data: {
        risks,
        summary: {
          total: risks.length,
          critical: risks.filter((r) => r.riskLevel === "CRITICAL" || r.riskLevel === "PAST_DUE").length,
          high: risks.filter((r) => r.riskLevel === "HIGH").length,
          moderate: risks.filter((r) => r.riskLevel === "MODERATE").length,
        },
      },
    });
  } catch (error) {
    next(error);
  }
});

// ---- Smart-checklist fallback route (must be BEFORE /:id routes) ----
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
    const notes = payload.notes !== undefined ? payload.notes : application.notes;
    const deadline =
      payload.deadline === undefined
        ? application.deadline
        : normalizeDeadline(payload.deadline);

    await getPool().execute(
      `UPDATE applications
       SET name = ?, deadline = ?, status = ?, notes = ?
       WHERE id = ? AND user_id = ?`,
      [name, deadline, status, notes, application.id, request.user.id],
    );

    const updated = await getOwnedApplication(request.user.id, application.id);
    response.json({ success: true, data: { application: updated } });
  } catch (error) {
    next(error);
  }
});

router.delete("/:id", async (request, response, next) => {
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

    await getPool().execute(
      "DELETE FROM applications WHERE id = ? AND user_id = ?",
      [application.id, request.user.id],
    );

    void logAudit({
      userId: request.user.id,
      action: "APPLICATION_DELETE",
      resourceType: "application",
      resourceId: application.id,
      request,
      metadata: { name: application.name },
    });

    response.json({ success: true, message: "Application deleted" });
  } catch (error) {
    next(error);
  }
});

router.get("/:id/documents", async (request, response, next) => {
  try {
    const application = await getOwnedApplication(request.user.id, request.params.id);
    if (!application) {
      return response.status(404).json({
        success: false,
        message: "Application not found",
        errorCode: "APPLICATION_NOT_FOUND",
      });
    }

    const [linked] = await getPool().execute(
      `SELECT ad.document_role AS documentRole, d.id, d.original_name AS originalName,
              d.document_type AS documentType, d.status
       FROM application_documents ad
       JOIN documents d ON d.id = ad.document_id
       WHERE ad.application_id = ? AND d.user_id = ?
       ORDER BY ad.created_at DESC`,
      [application.id, request.user.id],
    );

    response.json({ success: true, data: { documents: linked } });
  } catch (error) {
    next(error);
  }
});

router.post("/:id/source-document", async (request, response, next) => {
  try {
    const payload = sourceDocumentSchema.parse(request.body);
    const application = await getOwnedApplication(request.user.id, request.params.id);
    if (!application) {
      return response.status(404).json({
        success: false,
        message: "Application not found",
        errorCode: "APPLICATION_NOT_FOUND",
      });
    }

    const [documents] = await getPool().execute(
      "SELECT id FROM documents WHERE id = ? AND user_id = ? AND status = 'COMPLETED' LIMIT 1",
      [payload.document_id, request.user.id],
    );
    if (!documents[0]) {
      return response.status(404).json({
        success: false,
        message: "Completed source document not found",
        errorCode: "DOCUMENT_NOT_FOUND",
      });
    }

    await getPool().execute(
      `INSERT INTO application_documents (application_id, document_id, document_role)
       VALUES (?, ?, 'SOURCE_NOTICE')
       ON DUPLICATE KEY UPDATE document_role = VALUES(document_role)`,
      [application.id, payload.document_id],
    );
    response.status(201).json({ success: true });
  } catch (error) {
    next(error);
  }
});

router.post("/:id/analyze-gaps", async (request, response, next) => {
  try {
    const application = await getOwnedApplication(request.user.id, request.params.id);
    if (!application) {
      return response.status(404).json({
        success: false,
        message: "Application not found",
        errorCode: "APPLICATION_NOT_FOUND",
      });
    }

    const [sourceDocuments] = await getPool().execute(
      `SELECT d.id, d.original_name AS originalName
       FROM application_documents ad
       JOIN documents d ON d.id = ad.document_id
       WHERE ad.application_id = ? AND ad.document_role = 'SOURCE_NOTICE'
         AND d.user_id = ? AND d.status = 'COMPLETED'`,
      [application.id, request.user.id],
    );
    if (sourceDocuments.length === 0) {
      return response.status(400).json({
        success: false,
        message: "Select a completed source notice before analyzing document gaps",
        errorCode: "SOURCE_DOCUMENT_REQUIRED",
      });
    }

    const sourceIds = sourceDocuments.map((document) => document.id);
    const [requirements] = await getPool().execute(
      `SELECT er.id, er.requirement_type, er.description, er.page_number,
              er.source_text
       FROM extracted_requirements er
       JOIN documents d ON d.id = er.document_id
       WHERE er.document_id IN (${sourceIds.map(() => "?").join(",")})
         AND d.user_id = ? AND er.review_status != 'REJECTED'
         AND er.requirement_type = 'document_required'
       ORDER BY er.id`,
      [...sourceIds, request.user.id],
    );

    const [supportingDocuments] = await getPool().execute(
      `SELECT d.id, d.document_type AS documentType, d.original_name AS originalName,
              d.expiry_date AS expiryDate, d.verification_status AS verificationStatus
       FROM application_documents ad
       JOIN documents d ON d.id = ad.document_id
       WHERE ad.application_id = ? AND ad.document_role = 'SUPPORTING'
         AND d.user_id = ? AND d.status = 'COMPLETED'`,
      [application.id, request.user.id],
    );

    await getPool().execute(
      "DELETE FROM application_requirements WHERE application_id = ?",
      [application.id],
    );

    for (const requirement of requirements) {
      const match = supportingDocuments.find((document) =>
        documentMatchesRequirement(document.documentType, requirement.description),
      );
      const expired = match?.expiryDate && new Date(match.expiryDate) < new Date();
      const status = match
        ? expired
          ? "EXPIRED"
          : "AVAILABLE"
        : "MISSING";
      await getPool().execute(
        `INSERT INTO application_requirements
         (application_id, extracted_requirement_id, title, requirement_type,
          status, matched_document_id, source_page, source_text)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          application.id,
          requirement.id,
          requirement.description,
          requirement.requirement_type,
          status,
          match?.id || null,
          requirement.page_number,
          requirement.source_text,
        ],
      );
    }

    const [gaps] = await getPool().execute(
      `SELECT ar.*, d.original_name AS matchedDocumentName
       FROM application_requirements ar
       LEFT JOIN documents d ON d.id = ar.matched_document_id
       WHERE ar.application_id = ?
       ORDER BY FIELD(ar.status, 'MISSING', 'EXPIRED', 'NEEDS_REVIEW', 'AVAILABLE'), ar.id`,
      [application.id],
    );
    response.json({
      success: true,
      data: {
        gaps,
        summary: {
          total: gaps.length,
          missing: gaps.filter((gap) => gap.status === "MISSING").length,
          expired: gaps.filter((gap) => gap.status === "EXPIRED").length,
          available: gaps.filter((gap) => gap.status === "AVAILABLE").length,
        },
      },
    });
  } catch (error) {
    next(error);
  }
});

router.get("/:id/gaps", async (request, response, next) => {
  try {
    const application = await getOwnedApplication(request.user.id, request.params.id);
    if (!application) {
      return response.status(404).json({
        success: false,
        message: "Application not found",
        errorCode: "APPLICATION_NOT_FOUND",
      });
    }
    const [gaps] = await getPool().execute(
      `SELECT ar.*, d.original_name AS matchedDocumentName
       FROM application_requirements ar
       LEFT JOIN documents d ON d.id = ar.matched_document_id
       WHERE ar.application_id = ?
       ORDER BY FIELD(ar.status, 'MISSING', 'EXPIRED', 'NEEDS_REVIEW', 'AVAILABLE'), ar.id`,
      [application.id],
    );
    response.json({ success: true, data: { gaps } });
  } catch (error) {
    next(error);
  }
});

router.post("/:id/supporting-document", async (request, response, next) => {
  try {
    const payload = sourceDocumentSchema.parse(request.body);
    const application = await getOwnedApplication(request.user.id, request.params.id);
    if (!application) {
      return response.status(404).json({
        success: false,
        message: "Application not found",
        errorCode: "APPLICATION_NOT_FOUND",
      });
    }
    const [documents] = await getPool().execute(
      "SELECT id FROM documents WHERE id = ? AND user_id = ? AND status = 'COMPLETED' LIMIT 1",
      [payload.document_id, request.user.id],
    );
    if (!documents[0]) {
      return response.status(404).json({
        success: false,
        message: "Completed supporting document not found",
        errorCode: "DOCUMENT_NOT_FOUND",
      });
    }
    await getPool().execute(
      `INSERT INTO application_documents (application_id, document_id, document_role)
       VALUES (?, ?, 'SUPPORTING')
       ON DUPLICATE KEY UPDATE document_role = VALUES(document_role)`,
      [application.id, payload.document_id],
    );
    response.status(201).json({ success: true });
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

// ---- Application Readiness Score ----
router.get("/:id/readiness", async (request, response, next) => {
  try {
    const pool = getPool();
    const application = await getOwnedApplication(request.user.id, request.params.id);
    if (!application) {
      return response.status(404).json({
        success: false,
        message: "Application not found",
        errorCode: "APPLICATION_NOT_FOUND",
      });
    }

    // 1. Checklist completion (weight: 40%)
    const [checklistRows] = await pool.execute(
      `SELECT COUNT(*) AS total,
              SUM(CASE WHEN completed = 1 THEN 1 ELSE 0 END) AS done
       FROM checklist_items WHERE application_id = ?`,
      [application.id],
    );
    const checklistTotal = Number(checklistRows[0].total || 0);
    const checklistDone = Number(checklistRows[0].done || 0);
    const checklistScore = checklistTotal > 0
      ? (checklistDone / checklistTotal) * 100
      : 0;

    // 2. Gap analysis (weight: 35%)
    const [gapRows] = await pool.execute(
      `SELECT status, COUNT(*) AS cnt
       FROM application_requirements
       WHERE application_id = ?
       GROUP BY status`,
      [application.id],
    );
    const gapCounts = { total: 0, available: 0, missing: 0, expired: 0 };
    for (const row of gapRows) {
      gapCounts.total += Number(row.cnt);
      if (row.status === "AVAILABLE") gapCounts.available += Number(row.cnt);
      else if (row.status === "MISSING") gapCounts.missing += Number(row.cnt);
      else if (row.status === "EXPIRED") gapCounts.expired += Number(row.cnt);
    }
    const gapScore = gapCounts.total > 0
      ? (gapCounts.available / gapCounts.total) * 100
      : 0;

    // 3. Eligibility (weight: 25%)
    const [eligRows] = await pool.execute(
      `SELECT overall_status FROM eligibility_results
       WHERE application_id = ? AND user_id = ?
       ORDER BY evaluated_at DESC LIMIT 1`,
      [application.id, request.user.id],
    );
    let eligibilityScore = 0;
    let eligibilityStatus = "NOT_EVALUATED";
    if (eligRows[0]) {
      eligibilityStatus = eligRows[0].overall_status;
      if (eligibilityStatus === "LIKELY_ELIGIBLE") eligibilityScore = 100;
      else if (eligibilityStatus === "NEEDS_REVIEW") eligibilityScore = 50;
      else if (eligibilityStatus === "INCOMPLETE_DATA") eligibilityScore = 25;
      else eligibilityScore = 0;
    }

    // 4. Deadline proximity factor
    let deadlineFactor = null;
    let deadlineUrgency = "NONE";
    if (application.deadline) {
      const daysLeft = Math.ceil(
        (new Date(application.deadline).getTime() - Date.now()) / (86400000),
      );
      deadlineFactor = daysLeft;
      if (daysLeft < 0) deadlineUrgency = "PAST_DUE";
      else if (daysLeft <= 3) deadlineUrgency = "CRITICAL";
      else if (daysLeft <= 7) deadlineUrgency = "HIGH";
      else if (daysLeft <= 14) deadlineUrgency = "MODERATE";
      else deadlineUrgency = "LOW";
    }

    const overallScore = Math.round(
      checklistScore * 0.40 +
      gapScore * 0.35 +
      eligibilityScore * 0.25,
    );

    const breakdown = [
      {
        label: "Checklist completion",
        weight: "40%",
        score: Math.round(checklistScore),
        detail: `${checklistDone} of ${checklistTotal} items completed`,
      },
      {
        label: "Document readiness",
        weight: "35%",
        score: Math.round(gapScore),
        detail: gapCounts.total > 0
          ? `${gapCounts.available} available, ${gapCounts.missing} missing, ${gapCounts.expired} expired`
          : "No gap analysis run yet",
      },
      {
        label: "Eligibility status",
        weight: "25%",
        score: Math.round(eligibilityScore),
        detail: eligibilityStatus.replace(/_/g, " "),
      },
    ];

    response.json({
      success: true,
      data: {
        applicationId: application.id,
        overallScore,
        status: overallScore >= 80 ? "READY" : overallScore >= 50 ? "PARTIAL" : "NOT_READY",
        breakdown,
        deadline: {
          date: application.deadline,
          daysRemaining: deadlineFactor,
          urgency: deadlineUrgency,
        },
        disclaimer: "This readiness score is a FormSaathi estimate based on checklist, document gaps, and eligibility evaluation. It is not an official approval probability.",
      },
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
