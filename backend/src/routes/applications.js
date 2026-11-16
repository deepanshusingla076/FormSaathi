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
    response.json({ success: true, data: { applications } });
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

    response.json({
      success: true,
      data: { application: { ...application, checklist } },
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
      payload.completed === undefined ? item.completed : payload.completed;

    await getPool().execute(
      `UPDATE checklist_items
       SET title = ?, completed = ?
       WHERE id = ? AND application_id = ?`,
      [title, completed, item.id, application.id],
    );

    response.json({
      success: true,
      data: {
        item: { ...item, title, completed },
      },
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
