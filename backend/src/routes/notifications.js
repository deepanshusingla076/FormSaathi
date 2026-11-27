const express = require("express");
const { getPool } = require("../config/db");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth);

async function syncDeadlineNotifications(pool, userId) {
  const [apps] = await pool.execute(
    `SELECT id, name, deadline, status
     FROM applications
     WHERE user_id = ?
       AND deadline IS NOT NULL
       AND status NOT IN ('SUBMITTED', 'COMPLETED', 'CLOSED')`,
    [userId],
  );

  const now = new Date();
  now.setHours(0, 0, 0, 0);

  for (const app of apps) {
    const deadlineDate = new Date(app.deadline);
    deadlineDate.setHours(0, 0, 0, 0);
    const daysLeft = Math.ceil((deadlineDate.getTime() - now.getTime()) / 86400000);

    if (daysLeft > 7) continue;

    const dueStr = deadlineDate.toISOString().slice(0, 10);
    const title =
      daysLeft < 0
        ? `Deadline Passed: ${app.name}`
        : daysLeft === 0
          ? `Due Today: ${app.name}`
          : `Deadline in ${daysLeft} day(s): ${app.name}`;
    const message =
      daysLeft < 0
        ? `The recorded deadline (${dueStr}) has passed. Update application status or verify if extended.`
        : `Complete pending checklist items and submit before ${dueStr}.`;

    const [existing] = await pool.execute(
      `SELECT id FROM notifications
       WHERE user_id = ? AND application_id = ? AND type = 'DEADLINE_REMINDER' AND due_date = ?
       LIMIT 1`,
      [userId, app.id, dueStr],
    );

    if (existing.length === 0) {
      await pool.execute(
        `INSERT INTO notifications (user_id, application_id, type, title, message, due_date)
         VALUES (?, ?, 'DEADLINE_REMINDER', ?, ?, ?)`,
        [userId, app.id, title, message, dueStr],
      );
    } else {
      await pool.execute(
        `UPDATE notifications SET title = ?, message = ? WHERE id = ? AND is_read = FALSE`,
        [title, message, existing[0].id],
      );
    }
  }
}

router.get("/", async (request, response, next) => {
  try {
    const pool = getPool();
    await syncDeadlineNotifications(pool, request.user.id);

    const [rows] = await pool.execute(
      `SELECT id, application_id AS applicationId, type, title, message,
              due_date AS dueDate, is_read AS isRead, created_at AS createdAt
       FROM notifications
       WHERE user_id = ?
       ORDER BY is_read ASC, created_at DESC
       LIMIT 30`,
      [request.user.id],
    );

    const notifications = rows.map((r) => ({
      ...r,
      isRead: Boolean(r.isRead),
    }));
    const unreadCount = notifications.filter((n) => !n.isRead).length;

    response.json({
      success: true,
      data: { notifications, unreadCount },
    });
  } catch (error) {
    next(error);
  }
});

router.patch("/:id/read", async (request, response, next) => {
  try {
    const [result] = await getPool().execute(
      `UPDATE notifications SET is_read = TRUE WHERE id = ? AND user_id = ?`,
      [request.params.id, request.user.id],
    );
    if (result.affectedRows === 0) {
      return response.status(404).json({
        success: false,
        message: "Notification not found",
        errorCode: "NOTIFICATION_NOT_FOUND",
      });
    }
    response.json({ success: true });
  } catch (error) {
    next(error);
  }
});

router.post("/read-all", async (request, response, next) => {
  try {
    await getPool().execute(
      `UPDATE notifications SET is_read = TRUE WHERE user_id = ? AND is_read = FALSE`,
      [request.user.id],
    );
    response.json({ success: true });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
