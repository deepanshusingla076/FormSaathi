/**
 * FormSaathi — Intelligent Document & Application Preparation Platform
 * Copyright (c) 2024-2026 FormSaathi Technologies Pvt. Ltd.
 * All rights reserved.
 */
const jwt = require("jsonwebtoken");

function requireAuth(request, response, next) {
  const token = request.cookies.formsaathi_session;

  if (!token) {
    return response.status(401).json({
      success: false,
      message: "Authentication is required",
      errorCode: "AUTH_REQUIRED",
    });
  }

  try {
    request.user = jwt.verify(token, process.env.JWT_SECRET);
    return next();
  } catch (error) {
    console.error("Invalid session token", error);
    return response.status(401).json({
      success: false,
      message: "Your session has expired",
      errorCode: "AUTH_INVALID",
    });
  }
}

module.exports = { requireAuth };
