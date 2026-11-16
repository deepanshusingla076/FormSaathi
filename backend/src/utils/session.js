/**
 * FormSaathi — Intelligent Document & Application Preparation Platform
 * Copyright (c) 2024-2026 FormSaathi Technologies Pvt. Ltd.
 * All rights reserved.
 */
const jwt = require("jsonwebtoken");

function setSession(response, user) {
  const token = jwt.sign(
    { id: user.id, email: user.email, username: user.username },
    process.env.JWT_SECRET,
    { expiresIn: "7d" },
  );

  response.cookie("formsaathi_session", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.COOKIE_SECURE === "true",
    path: "/",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

module.exports = { setSession };
