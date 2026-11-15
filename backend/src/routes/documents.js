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
    `${process.env.AI_SERVICE_URL || "http://localhost:8000"}/extract-text`,
    { method: "POST", body: form },
  );

  if (!response.ok) {
    throw new Error(`AI extraction failed with status ${response.status}`);
  }

  return response.json();
}

router.get("/", requireAuth, async (request, response, next) => {
  try {
    const [documents] = await getPool().execute(
      `SELECT id, original_name AS originalName, status, created_at AS createdAt
       FROM documents WHERE user_id = ? ORDER BY created_at DESC`,
      [request.user.id],
    );
    response.json({ success: true, data: { documents } });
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
           (document_id, page_number, extracted_text)
           VALUES (?, ?, ?)`,
          [documentId, page.page, page.text],
        );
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
