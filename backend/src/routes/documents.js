/**
 * FormSaathi — Intelligent Document & Application Preparation Platform
 * Copyright (c) 2024-2026 FormSaathi Technologies Pvt. Ltd.
 * All rights reserved.
 */
const crypto = require("crypto");
const fs = require("fs/promises");
const path = require("path");
const express = require("express");
const multer = require("multer");
const { getPool } = require("../config/db");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();
const storageDirectory = path.resolve(__dirname, "../../storage");
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_request, file, callback) => {
    callback(null, file.mimetype === "application/pdf");
  },
});

async function extractPages(fileBuffer, originalName) {
  const form = new FormData();
  form.append(
    "file",
    new Blob([fileBuffer], { type: "application/pdf" }),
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

router.get("/:id", requireAuth, async (request, response, next) => {
  try {
    const [documents] = await getPool().execute(
      `SELECT
         d.id,
         d.original_name AS originalName,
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

router.post(
  "/",
  requireAuth,
  upload.single("file"),
  async (request, response, next) => {
    if (!request.file) {
      return response.status(400).json({
        success: false,
        message: "A PDF file is required",
        errorCode: "INVALID_FILE",
      });
    }

    if (
      request.file.buffer.length < 4 ||
      request.file.buffer.subarray(0, 4).toString() !== "%PDF"
    ) {
      return response.status(400).json({
        success: false,
        message: "The uploaded file is not a valid PDF",
        errorCode: "INVALID_PDF",
      });
    }

    const storedName = `${crypto.randomUUID()}.pdf`;
    const storedPath = path.join(storageDirectory, storedName);
    const pool = getPool();
    let documentId;

    try {
      await fs.mkdir(storageDirectory, { recursive: true });
      await fs.writeFile(storedPath, request.file.buffer);

      const [result] = await pool.execute(
        `INSERT INTO documents
         (user_id, original_name, stored_name, status)
         VALUES (?, ?, ?, 'PROCESSING')`,
        [request.user.id, request.file.originalname, storedName],
      );
      documentId = result.insertId;

      const extraction = await extractPages(
        request.file.buffer,
        request.file.originalname,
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
            ).catch(() => {}); // Never fail document upload due to NLP
          }
        }
      }

      await pool.execute(
        "UPDATE documents SET status = 'COMPLETED' WHERE id = ?",
        [documentId],
      );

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

module.exports = router;
