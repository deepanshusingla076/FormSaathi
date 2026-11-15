function requireSameOrigin(request, response, next) {
  if (!["POST", "PUT", "PATCH", "DELETE"].includes(request.method)) {
    return next();
  }

  const origin = request.get("origin");
  const expectedOrigin = process.env.WEB_ORIGIN || "http://localhost:3000";

  if (origin && origin !== expectedOrigin) {
    return response.status(403).json({
      success: false,
      message: "Request origin is not allowed",
      errorCode: "ORIGIN_NOT_ALLOWED",
    });
  }

  return next();
}

module.exports = { requireSameOrigin };
