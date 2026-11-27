const bcrypt = require("bcryptjs");
const express = require("express");
const { z } = require("zod");
const { getPool } = require("../config/db");
const { requireAuth } = require("../middleware/auth");
const { setSession } = require("../utils/session");
const { logAudit } = require("../utils/audit");

const router = express.Router();
const registrationSchema = z
  .object({
    username: z
      .string()
      .trim()
      .min(3)
      .max(40)
      .regex(/^[A-Za-z0-9_]+$/, "Username can contain only letters, numbers, and underscores"),
    email: z.string().email().transform((value) => value.toLowerCase().trim()),
    password: z
      .string()
      .min(12)
      .max(128)
      .regex(/[a-z]/, "Password must contain a lowercase letter")
      .regex(/[A-Z]/, "Password must contain an uppercase letter")
      .regex(/[0-9]/, "Password must contain a number")
      .regex(/[^A-Za-z0-9]/, "Password must contain a special character"),
    confirmPassword: z.string(),
  })
  .refine((value) => value.password === value.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

const loginSchema = z.object({
  identifier: z.string().trim().min(3).max(255),
  password: z.string().min(1).max(128),
});

router.post("/register", async (request, response, next) => {
  try {
    const credentials = registrationSchema.parse(request.body);
    const pool = getPool();
    const [existing] = await pool.execute(
      "SELECT id FROM users WHERE email = ? OR username = ? LIMIT 1",
      [credentials.email, credentials.username],
    );

    if (existing.length > 0) {
      return response.status(409).json({
        success: false,
        message: "That email or username is already registered",
        errorCode: "ACCOUNT_EXISTS",
      });
    }

    const passwordHash = await bcrypt.hash(credentials.password, 12);
    const [result] = await pool.execute(
      "INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)",
      [credentials.username, credentials.email, passwordHash],
    );

    const user = {
      id: result.insertId,
      username: credentials.username,
      email: credentials.email,
    };
    setSession(response, user);
    void logAudit({ userId: user.id, action: "USER_REGISTER", resourceType: "user", resourceId: user.id, request });
    return response.status(201).json({ success: true, data: { user } });
  } catch (error) {
    return next(error);
  }
});

router.post("/login", async (request, response, next) => {
  try {
    const credentials = loginSchema.parse(request.body);
    const pool = getPool();
    const [rows] = await pool.execute(
      `SELECT id, username, email, password_hash
       FROM users WHERE email = ? OR username = ? LIMIT 1`,
      [credentials.identifier.toLowerCase(), credentials.identifier],
    );
    const userRecord = rows[0];
    const passwordMatches =
      userRecord &&
      (await bcrypt.compare(credentials.password, userRecord.password_hash));

    if (!passwordMatches) {
      return response.status(401).json({
        success: false,
        message: "Email/username or password is incorrect",
        errorCode: "INVALID_CREDENTIALS",
      });
    }

    const user = {
      id: userRecord.id,
      username: userRecord.username,
      email: userRecord.email,
    };
    setSession(response, user);
    void logAudit({ userId: user.id, action: "USER_LOGIN", resourceType: "user", resourceId: user.id, request });
    return response.json({ success: true, data: { user } });
  } catch (error) {
    return next(error);
  }
});

router.get("/me", requireAuth, async (request, response, next) => {
  try {
    const [rows] = await getPool().execute(
      "SELECT id, username, email FROM users WHERE id = ? LIMIT 1",
      [request.user.id],
    );
    if (!rows[0]) {
      return response.status(401).json({
        success: false,
        message: "Authentication is required",
        errorCode: "AUTH_REQUIRED",
      });
    }
    response.json({ success: true, data: { user: rows[0] } });
  } catch (error) {
    next(error);
  }
});

router.post("/logout", (_request, response) => {
  response.clearCookie("formsaathi_session");
  response.json({ success: true });
});

module.exports = router;
