const crypto = require("crypto");
const fs = require("fs/promises");
const path = require("path");
const express = require("express");
const multer = require("multer");
const { getPool } = require("../config/db");
const { requireAuth } = require("../middleware/auth");
const { logAudit } = require("../utils/audit");
const { z } = require("zod");

const router = express.Router();
const storageDirectory = path.resolve(__dirname, "../../storage");

const ALLOWED_MIME_TYPES = {
  "application/pdf": ".pdf",
  "image/jpeg": ".jpg",
  "image/png": ".png",
};

function detectFileSignature(buffer) {
  if (!buffer || buffer.length < 4) return null;
  if (buffer.subarray(0, 4).toString("ascii") === "%PDF") {
    return { mime: "application/pdf", ext: ".pdf" };
  }
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
    return { mime: "image/png", ext: ".png" };
  }
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mime: "image/jpeg", ext: ".jpg" };
  }
  return null;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_request, file, callback) => {
    callback(null, Boolean(ALLOWED_MIME_TYPES[file.mimetype]));
  },
});

const metadataSchema = z.object({
  document_type: z.string().trim().min(1).max(120).nullable().optional(),
  issue_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  expiry_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  verification_status: z.enum(["UNVERIFIED", "REVIEWED", "REJECTED"]).optional(),
});

async function extractPages(fileBuffer, originalName, mimeType = "application/pdf") {
  const form = new FormData();
  form.append(
    "file",
    new Blob([fileBuffer], { type: mimeType }),
    originalName,
  );

  const response = await fetch(
    `${process.env.AI_SERVICE_URL || "http://localhost:8000"}/extract/text`,
    { method: "POST", body: form },
  );

  if (!response.ok) {
    const error = new Error(
      `AI extraction failed with status ${response.status}`,
    );
    error.statusCode = response.status >= 500 ? 503 : 400;
    try {
      const details = await response.json();
      if (typeof details.detail === "string") {
        error.message = details.detail;
      }
    } catch {
      // Preserve the status-based message when the AI service did not return JSON.
    }
    throw error;
  }

  return response.json();
}

router.get("/", requireAuth, async (request, response, next) => {
  try {
    const [documents] = await getPool().execute(
      `SELECT
         d.id,
         d.original_name AS originalName,
         d.document_type AS documentType,
         d.issue_date AS issueDate,
         d.expiry_date AS expiryDate,
         d.verification_status AS verificationStatus,
         d.status,
         d.created_at AS createdAt,
         COUNT(p.id) AS pageCount
       FROM documents d
       LEFT JOIN document_pages p ON p.document_id = d.id
       WHERE d.user_id = ?
       GROUP BY d.id
       ORDER BY d.created_at DESC`,
      [request.user.id],
    );
    response.json({ success: true, data: { documents } });
  } catch (error) {
    next(error);
  }
});

// ---- Document Consistency Checker (must be BEFORE /:id) ----
router.get("/consistency-check", requireAuth, async (request, response, next) => {
  try {
    const pool = getPool();
    const [docs] = await pool.execute(
      `SELECT d.id, d.original_name AS originalName, d.document_type AS documentType,
              d.issue_date AS issueDate, d.expiry_date AS expiryDate
       FROM documents d
       WHERE d.user_id = ? AND d.status = 'COMPLETED'
       ORDER BY d.created_at DESC`,
      [request.user.id],
    );

    if (docs.length === 0) {
      return response.json({
        success: true,
        data: {
          consistent: true,
          checkedDocuments: 0,
          issues: [],
          extractedSummary: [],
          disclaimer: "Upload completed documents to run cross-document consistency checks.",
        },
      });
    }

    const docIds = docs.map((d) => d.id);
    const [pages] = await pool.execute(
      `SELECT document_id AS documentId, page_number AS pageNumber,
              extracted_text AS extractedText, extraction_method AS extractionMethod,
              ocr_confidence AS ocrConfidence
       FROM document_pages
       WHERE document_id IN (${docIds.map(() => "?").join(",")})
       ORDER BY document_id, page_number`,
      docIds,
    );

    const textByDoc = new Map();
    const lowConfByDoc = new Map();
    for (const p of pages) {
      const prev = textByDoc.get(p.documentId) || "";
      textByDoc.set(p.documentId, `${prev}\n${p.extractedText || ""}`);
      if (p.extractionMethod === "OCR" && p.ocrConfidence !== null && Number(p.ocrConfidence) < 0.65) {
        const list = lowConfByDoc.get(p.documentId) || [];
        list.push(p.pageNumber);
        lowConfByDoc.set(p.documentId, list);
      }
    }

    const extractedSummary = [];
    const namesFound = [];
    const dobsFound = [];
    const issues = [];
    const now = new Date();

    for (const doc of docs) {
      const fullText = textByDoc.get(doc.id) || "";
      const nameMatch = fullText.match(/(?:Applicant\s*Name|Student\s*Name|Candidate\s*Name|Name)\s*[:\-]\s*([A-Za-z][A-Za-z\s.]{2,45})/i);
      const dobMatch = fullText.match(/(?:Date\s*of\s*Birth|D\.?O\.?B\.?|Birth\s*Date)\s*[:\-]\s*(\d{2}[\/\-]\d{2}[\/\-]\d{4}|\d{4}[\/\-]\d{2}[\/\-]\d{2})/i);

      const extractedName = nameMatch ? nameMatch[1].trim().replace(/\s+/g, " ") : null;
      const extractedDob = dobMatch ? dobMatch[1].trim() : null;

      if (extractedName) {
        namesFound.push({ docId: doc.id, docName: doc.originalName, value: extractedName, normalized: extractedName.toLowerCase() });
      }
      if (extractedDob) {
        dobsFound.push({ docId: doc.id, docName: doc.originalName, value: extractedDob, normalized: extractedDob.replace(/-/g, "/") });
      }

      if (doc.expiryDate && new Date(doc.expiryDate) < now) {
        issues.push({
          type: "EXPIRED_DOCUMENT",
          severity: "HIGH",
          documentIds: [doc.id],
          documentNames: [doc.originalName],
          message: `"${doc.originalName}" expired on ${doc.expiryDate}. Renew before submission.`,
        });
      }

      const lowPages = lowConfByDoc.get(doc.id);
      if (lowPages && lowPages.length > 0) {
        issues.push({
          type: "LOW_OCR_QUALITY",
          severity: "MEDIUM",
          documentIds: [doc.id],
          documentNames: [doc.originalName],
          message: `"${doc.originalName}" has low OCR confidence (<65%) on page(s) ${lowPages.join(", ")}.`,
        });
      }

      extractedSummary.push({
        documentId: doc.id,
        originalName: doc.originalName,
        documentType: doc.documentType,
        extractedName,
        extractedDob,
        expiryDate: doc.expiryDate,
      });
    }

    const uniqueNames = [...new Set(namesFound.map((n) => n.normalized))];
    if (uniqueNames.length > 1) {
      issues.push({
        type: "NAME_MISMATCH",
        severity: "HIGH",
        documentIds: namesFound.map((n) => n.docId),
        documentNames: namesFound.map((n) => `${n.docName} ("${n.value}")`),
        message: `Possible name mismatch detected across documents: ${namesFound.map((n) => `${n.docName}: "${n.value}"`).join(" vs ")}`,
      });
    }

    const uniqueDobs = [...new Set(dobsFound.map((d) => d.normalized))];
    if (uniqueDobs.length > 1) {
      issues.push({
        type: "DOB_MISMATCH",
        severity: "HIGH",
        documentIds: dobsFound.map((d) => d.docId),
        documentNames: dobsFound.map((d) => `${d.docName} (${d.value})`),
        message: `Possible Date of Birth mismatch across documents: ${dobsFound.map((d) => `${d.docName}: ${d.value}`).join(" vs ")}`,
      });
    }

    response.json({
      success: true,
      data: {
        consistent: issues.filter((i) => i.severity === "HIGH").length === 0,
        checkedDocuments: docs.length,
        issues,
        extractedSummary,
        disclaimer:
          "Automated consistency checks use pattern matching on extracted text and may require manual verification for scanned documents.",
      },
    });
  } catch (error) {
    next(error);
  }
});

// ---- Smart Notice Comparison (must be BEFORE /:id) ----
router.get("/compare", requireAuth, async (request, response, next) => {
  try {
    const doc1Id = Number(request.query.doc1);
    const doc2Id = Number(request.query.doc2);
    if (!Number.isInteger(doc1Id) || !Number.isInteger(doc2Id) || doc1Id <= 0 || doc2Id <= 0) {
      return response.status(400).json({
        success: false,
        message: "Valid doc1 and doc2 query parameters are required",
        errorCode: "INVALID_COMPARISON_PARAMS",
      });
    }
    if (doc1Id === doc2Id) {
      return response.status(400).json({
        success: false,
        message: "Select two different documents to compare",
        errorCode: "SAME_DOCUMENT_COMPARISON",
      });
    }

    const pool = getPool();
    const [docs] = await pool.execute(
      `SELECT id, original_name AS originalName, document_type AS documentType, created_at AS createdAt
       FROM documents
       WHERE id IN (?, ?) AND user_id = ? AND status = 'COMPLETED'`,
      [doc1Id, doc2Id, request.user.id],
    );
    const doc1 = docs.find((d) => d.id === doc1Id);
    const doc2 = docs.find((d) => d.id === doc2Id);
    if (!doc1 || !doc2) {
      return response.status(404).json({
        success: false,
        message: "One or both completed documents were not found",
        errorCode: "DOCUMENT_NOT_FOUND",
      });
    }

    const [reqs] = await pool.execute(
      `SELECT document_id AS documentId, requirement_type AS requirementType,
              description, operator, required_value AS requiredValue, unit,
              page_number AS pageNumber, source_text AS sourceText
       FROM extracted_requirements
       WHERE document_id IN (?, ?) AND review_status != 'REJECTED'
       ORDER BY page_number ASC, id ASC`,
      [doc1Id, doc2Id],
    );

    const reqs1 = reqs.filter((r) => r.documentId === doc1Id);
    const reqs2 = reqs.filter((r) => r.documentId === doc2Id);

    const keyFor = (r) => `${r.requirementType}::${String(r.description || "").toLowerCase().trim()}`;
    const map1 = new Map(reqs1.map((r) => [keyFor(r), r]));
    const map2 = new Map(reqs2.map((r) => [keyFor(r), r]));

    const addedInDoc2 = [];
    const removedFromDoc1 = [];
    const unchanged = [];
    const changed = [];

    for (const [key, r2] of map2.entries()) {
      if (!map1.has(key)) {
        addedInDoc2.push(r2);
      } else {
        const r1 = map1.get(key);
        if (String(r1.requiredValue) !== String(r2.requiredValue) || r1.operator !== r2.operator || r1.unit !== r2.unit) {
          changed.push({ base: r1, updated: r2 });
        } else {
          unchanged.push(r2);
        }
      }
    }

    for (const [key, r1] of map1.entries()) {
      if (!map2.has(key)) {
        removedFromDoc1.push(r1);
      }
    }

    response.json({
      success: true,
      data: {
        baseDocument: doc1,
        comparedDocument: doc2,
        summary: {
          added: addedInDoc2.length,
          removed: removedFromDoc1.length,
          changed: changed.length,
          unchanged: unchanged.length,
        },
        differences: {
          addedInSecondNotice: addedInDoc2,
          removedFromFirstNotice: removedFromDoc1,
          modifiedThresholds: changed,
          unchanged,
        },
      },
    });
  } catch (error) {
    next(error);
  }
});

router.get("/:id", requireAuth, async (request, response, next) => {
  try {
    const [documents] = await getPool().execute(
      `SELECT
         d.id,
         d.original_name AS originalName,
         d.document_type AS documentType,
         d.issue_date AS issueDate,
         d.expiry_date AS expiryDate,
         d.verification_status AS verificationStatus,
         d.status,
         d.created_at AS createdAt,
         COUNT(p.id) AS pageCount
       FROM documents d
       LEFT JOIN document_pages p ON p.document_id = d.id
       WHERE d.id = ? AND d.user_id = ?
       GROUP BY d.id
       LIMIT 1`,
      [request.params.id, request.user.id],
    );
    const document = documents[0];
    if (!document) {
      return response.status(404).json({
        success: false,
        message: "Document not found",
        errorCode: "DOCUMENT_NOT_FOUND",
      });
    }

    const [pages] = await getPool().execute(
      `SELECT
         page_number AS pageNumber,
         extracted_text AS extractedText,
         extraction_method AS extractionMethod,
         ocr_confidence AS ocrConfidence
       FROM document_pages
       WHERE document_id = ?
       ORDER BY page_number ASC`,
      [document.id],
    );

    response.json({
      success: true,
      data: { document: { ...document, pages } },
    });
  } catch (error) {
    next(error);
  }
});

router.patch("/:id", requireAuth, async (request, response, next) => {
  try {
    const payload = metadataSchema.parse(request.body);
    const [owned] = await getPool().execute(
      `SELECT id, document_type, issue_date, expiry_date, verification_status
       FROM documents WHERE id = ? AND user_id = ? LIMIT 1`,
      [request.params.id, request.user.id],
    );
    const existing = owned[0];
    if (!existing) {
      return response.status(404).json({
        success: false,
        message: "Document not found",
        errorCode: "DOCUMENT_NOT_FOUND",
      });
    }

    await getPool().execute(
      `UPDATE documents
       SET document_type = ?, issue_date = ?, expiry_date = ?, verification_status = ?
       WHERE id = ? AND user_id = ?`,
      [
        payload.document_type !== undefined ? payload.document_type : existing.document_type,
        payload.issue_date !== undefined ? payload.issue_date : existing.issue_date,
        payload.expiry_date !== undefined ? payload.expiry_date : existing.expiry_date,
        payload.verification_status !== undefined
          ? payload.verification_status
          : existing.verification_status,
        request.params.id,
        request.user.id,
      ],
    );

    const [documents] = await getPool().execute(
      `SELECT id, original_name AS originalName, document_type AS documentType,
              issue_date AS issueDate, expiry_date AS expiryDate,
              verification_status AS verificationStatus, status, created_at AS createdAt
       FROM documents
       WHERE id = ? AND user_id = ? LIMIT 1`,
      [request.params.id, request.user.id],
    );
    response.json({ success: true, data: { document: documents[0] } });
  } catch (error) {
    next(error);
  }
});

router.get("/:id/notice-analysis", requireAuth, async (request, response, next) => {
  try {
    const pool = getPool();
    const [documents] = await pool.execute(
      `SELECT id, original_name AS originalName, document_type AS documentType,
              status, created_at AS createdAt
       FROM documents
       WHERE id = ? AND user_id = ?
       LIMIT 1`,
      [request.params.id, request.user.id],
    );
    const document = documents[0];
    if (!document) {
      return response.status(404).json({
        success: false,
        message: "Document not found",
        errorCode: "DOCUMENT_NOT_FOUND",
      });
    }

    const [pages] = await pool.execute(
      `SELECT page_number AS pageNumber, extracted_text AS extractedText,
              extraction_method AS extractionMethod, ocr_confidence AS ocrConfidence
       FROM document_pages
       WHERE document_id = ?
       ORDER BY page_number ASC`,
      [document.id],
    );

    const [requirements] = await pool.execute(
      `SELECT id, page_number AS pageNumber, requirement_type AS requirementType,
              description, operator, required_value AS requiredValue, unit,
              source_text AS sourceText, nlp_confidence AS nlpConfidence,
              review_status AS reviewStatus
       FROM extracted_requirements
       WHERE document_id = ? AND review_status != 'REJECTED'
       ORDER BY page_number ASC, id ASC`,
      [document.id],
    );

    const lowConfidencePages = pages
      .filter((p) => p.extractionMethod === "OCR" && p.ocrConfidence !== null && Number(p.ocrConfidence) < 0.65)
      .map((p) => ({ pageNumber: p.pageNumber, ocrConfidence: Number(p.ocrConfidence) }));

    const firstPageText = pages[0]?.extractedText || "";
    const firstLines = firstPageText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 8)
      .slice(0, 3);
    const purpose = firstLines.length > 0
      ? { summary: firstLines.join(" — "), sourcePage: 1, available: true }
      : { summary: "Unavailable in extracted text", sourcePage: null, available: false };

    const eligibilityTypes = new Set([
      "income_limit", "percentage_threshold", "cgpa_threshold",
      "caste_category", "age_limit", "domicile_requirement",
      "poverty_line_status", "occupation_requirement",
    ]);

    const eligibilityCriteria = requirements.filter((r) => eligibilityTypes.has(r.requirementType));
    const requiredDocuments = requirements.filter((r) => r.requirementType === "document_required");
    const importantDates = requirements.filter((r) =>
      r.requirementType === "deadline" || r.requirementType === "opening_date",
    );

    const feesAndBenefits = [];
    const instructions = [];
    for (const r of requirements) {
      if (r.requirementType === "exception_or_relaxation" && instructions.length < 10) {
        instructions.push({ text: r.sourceText || r.description, sourcePage: r.pageNumber });
      }
    }
    for (const page of pages) {
      const text = page.extractedText || "";
      const sentences = text.split(/(?<=[.!?])\s+|\r?\n/).map((s) => s.trim()).filter((s) => s.length > 12);
      for (const sentence of sentences) {
        if (/(?:fee|fees|rs\.?|inr|₹|stipend|scholarship\s+amount|per\s+month|per\s+annum)/i.test(sentence)) {
          if (feesAndBenefits.length < 8) {
            feesAndBenefits.push({ text: sentence, sourcePage: page.pageNumber });
          }
        }
        if (/(?:note:|important|must|mandatory|shall\s+not|incomplete\s+application|disqualified|attach|submit\s+online)/i.test(sentence)) {
          if (instructions.length < 10) {
            instructions.push({ text: sentence, sourcePage: page.pageNumber });
          }
        }
      }
    }

    response.json({
      success: true,
      data: {
        document: {
          id: document.id,
          originalName: document.originalName,
          documentType: document.documentType,
          pageCount: pages.length,
        },
        analysis: {
          purpose,
          eligibilityCriteria,
          requiredDocuments,
          importantDates,
          feesAndBenefits,
          importantInstructions: instructions,
          qualityCheck: {
            hasWarnings: lowConfidencePages.length > 0,
            lowConfidencePages,
            message: lowConfidencePages.length > 0
              ? "Some scanned pages had low OCR confidence (<65%). Consider uploading a clearer scan."
              : "All extracted pages met standard readability checks.",
          },
          disclaimer:
            "All extracted sections cite their source page and verbatim text from your uploaded document. Unavailable fields are marked explicitly and never invented.",
        },
      },
    });
  } catch (error) {
    next(error);
  }
});

router.post(
  "/",
  requireAuth,
  upload.single("file"),
  async (request, response, next) => {
    if (!request.file) {
      return response.status(400).json({
        success: false,
        message: "A PDF, JPG, JPEG, or PNG file is required",
        errorCode: "INVALID_FILE",
      });
    }

    const detected = detectFileSignature(request.file.buffer);
    if (!detected) {
      return response.status(400).json({
        success: false,
        message: "The uploaded file is not a valid PDF, JPG, or PNG document",
        errorCode: "INVALID_FILE_SIGNATURE",
      });
    }

    // Duplicate detection via SHA-256 hash
    const fileHash = crypto.createHash("sha256").update(request.file.buffer).digest("hex");
    const [existingDocs] = await getPool().execute(
      `SELECT id, original_name AS originalName, created_at AS createdAt
       FROM documents WHERE user_id = ? AND file_hash = ?`,
      [request.user.id, fileHash],
    );
    if (existingDocs.length > 0) {
      return response.status(409).json({
        success: false,
        message: `This file appears to be a duplicate of "${existingDocs[0].originalName}" uploaded on ${existingDocs[0].createdAt}`,
        errorCode: "DUPLICATE_DOCUMENT",
        data: { existingDocumentId: existingDocs[0].id },
      });
    }

    const storedName = `${crypto.randomUUID()}${detected.ext}`;
    const storedPath = path.join(storageDirectory, storedName);
    const pool = getPool();
    let documentId;

    try {
      await fs.mkdir(storageDirectory, { recursive: true });
      await fs.writeFile(storedPath, request.file.buffer);

      const [result] = await pool.execute(
        `INSERT INTO documents
         (user_id, original_name, stored_name, file_hash, status)
         VALUES (?, ?, ?, ?, 'PROCESSING')`,
        [request.user.id, request.file.originalname, storedName, fileHash],
      );
      documentId = result.insertId;

      const extraction = await extractPages(
        request.file.buffer,
        request.file.originalname,
        detected.mime,
      );

      for (const page of extraction.pages) {
        await pool.execute(
          `INSERT INTO document_pages
           (document_id, page_number, extracted_text, extraction_method, ocr_confidence)
           VALUES (?, ?, ?, ?, ?)`,
          [
            documentId,
            page.page,
            page.text,
            page.extractionMethod === "OCR" ? "OCR" : "TEXT",
            page.confidence ?? null,
          ],
        );
      }

      // After page insertion loop, extract NLP requirements (best-effort, non-blocking)
      const { extractRequirements } = require("../services/nlpClient");
      for (const page of extraction.pages) {
        if (page.text && page.text.trim().length > 20) {
          const nlpReqs = await extractRequirements(page.text, page.page).catch(() => []);
          for (const req of nlpReqs) {
            await pool.execute(
              `INSERT INTO extracted_requirements
                (document_id, page_number, requirement_type, description, operator,
                 required_value, unit, source_text, nlp_confidence, review_status)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'NEEDS_REVIEW')`,
              [
                documentId, page.page, req.requirement_type, req.description,
                req.operator || null, req.required_value || null, req.unit || null,
                req.source_text || "", req.nlp_confidence || 0,
              ],
            ).catch(() => { }); // Never fail document upload due to NLP
          }
        }
      }

      await pool.execute(
        "UPDATE documents SET status = 'COMPLETED' WHERE id = ?",
        [documentId],
      );

      void logAudit({
        userId: request.user.id,
        action: "DOCUMENT_UPLOAD",
        resourceType: "document",
        resourceId: documentId,
        request,
        metadata: { originalName: request.file.originalname, pageCount: extraction.pageCount },
      });

      response.status(201).json({
        success: true,
        data: {
          id: documentId,
          originalName: request.file.originalname,
          status: "COMPLETED",
          pageCount: extraction.pageCount,
        },
      });
    } catch (error) {
      if (documentId) {
        await pool
          .execute("UPDATE documents SET status = 'FAILED' WHERE id = ?", [
            documentId,
          ])
          .catch((updateError) => console.error(updateError));
      }
      await fs.unlink(storedPath).catch(() => undefined);
      next(error);
    }
  },
);

const explainSchema = z.object({
  question: z.string().trim().max(500).optional(),
  language: z.enum(["en", "hi"]).optional(),
});

router.post("/:id/explain", requireAuth, async (request, response, next) => {
  try {
    const payload = explainSchema.parse(request.body || {});
    const pool = getPool();
    const [documents] = await pool.execute(
      `SELECT id, original_name AS originalName, status
       FROM documents
       WHERE id = ? AND user_id = ?
       LIMIT 1`,
      [request.params.id, request.user.id],
    );
    const document = documents[0];
    if (!document) {
      return response.status(404).json({
        success: false,
        message: "Document not found",
        errorCode: "DOCUMENT_NOT_FOUND",
      });
    }

    const [pages] = await pool.execute(
      `SELECT page_number AS page, extracted_text AS text
       FROM document_pages
       WHERE document_id = ?
       ORDER BY page_number ASC`,
      [document.id],
    );

    const aiResponse = await fetch(
      `${process.env.AI_SERVICE_URL || "http://localhost:8000"}/nlp/explain`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          document_name: document.originalName,
          pages,
          question: payload.question || null,
          language: payload.language || "en",
        }),
      },
    );

    if (!aiResponse.ok) {
      const error = new Error("AI explanation service unavailable");
      error.statusCode = 503;
      throw error;
    }

    const explanation = await aiResponse.json();
    response.json({ success: true, data: { explanation } });
  } catch (error) {
    next(error);
  }
});

router.get("/:id/file", requireAuth, async (request, response, next) => {
  try {
    const [documents] = await getPool().execute(
      `SELECT id, original_name AS originalName, stored_name AS storedName
       FROM documents
       WHERE id = ? AND user_id = ?
       LIMIT 1`,
      [request.params.id, request.user.id],
    );
    const document = documents[0];
    if (!document) {
      return response.status(404).json({
        success: false,
        message: "Document not found",
        errorCode: "DOCUMENT_NOT_FOUND",
      });
    }

    const filePath = path.join(storageDirectory, path.basename(document.storedName));
    try {
      await fs.access(filePath);
    } catch {
      return response.status(404).json({
        success: false,
        message: "Stored document file is no longer available",
        errorCode: "FILE_MISSING",
      });
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType =
      ext === ".pdf"
        ? "application/pdf"
        : ext === ".png"
          ? "image/png"
          : "image/jpeg";

    response.setHeader("Content-Type", contentType);
    response.setHeader(
      "Content-Disposition",
      `inline; filename="${encodeURIComponent(document.originalName)}"`,
    );
    return response.sendFile(filePath);
  } catch (error) {
    next(error);
  }
});

router.delete("/:id", requireAuth, async (request, response, next) => {
  try {
    const pool = getPool();
    const [documents] = await pool.execute(
      `SELECT id, stored_name AS storedName, original_name AS originalName
       FROM documents
       WHERE id = ? AND user_id = ?
       LIMIT 1`,
      [request.params.id, request.user.id],
    );
    const document = documents[0];
    if (!document) {
      return response.status(404).json({
        success: false,
        message: "Document not found",
        errorCode: "DOCUMENT_NOT_FOUND",
      });
    }

    await pool.execute("DELETE FROM document_pages WHERE document_id = ?", [
      document.id,
    ]);
    await pool.execute("DELETE FROM documents WHERE id = ? AND user_id = ?", [
      document.id,
      request.user.id,
    ]);

    const filePath = path.join(storageDirectory, path.basename(document.storedName));
    await fs.unlink(filePath).catch(() => undefined);

    void logAudit({
      userId: request.user.id,
      action: "DOCUMENT_DELETE",
      resourceType: "document",
      resourceId: document.id,
      request,
      metadata: { originalName: document.originalName },
    });

    response.json({ success: true, message: "Document deleted" });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
