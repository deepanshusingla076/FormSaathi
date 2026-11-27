const cors = require("cors");
const cookieParser = require("cookie-parser");
const dotenv = require("dotenv");
const rateLimit = require("express-rate-limit");
const express = require("express");
const helmet = require("helmet");
const morgan = require("morgan");
const { ensureMigrations } = require("./config/migrate");

dotenv.config();

const app = express();
const port = Number(process.env.PORT || 5000);
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many authentication attempts. Try again later.",
    errorCode: "RATE_LIMITED",
  },
});

app.use(helmet());
app.use(
  cors({
    origin: process.env.WEB_ORIGIN || "http://localhost:3000",
    credentials: true,
  }),
);
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
app.use(morgan("dev"));
app.use(require("./middleware/origin").requireSameOrigin);

app.get("/api/health", (_request, response) => {
  response.json({
    service: "formsaathi-backend",
    status: "running",
  });
});

app.use("/api/auth", authLimiter, require("./routes/auth"));
app.use("/api/documents", require("./routes/documents"));
app.use("/api/applications", require("./routes/applications"));
app.use("/api/eligibility", require("./routes/eligibility"));
app.use("/api/recommendations", require("./routes/recommendations"));
app.use("/api/terminology", require("./routes/terminology"));
app.use("/api/notifications", require("./routes/notifications"));

app.use((_request, response) => {
  response.status(404).json({
    success: false,
    message: "Route not found",
    errorCode: "ROUTE_NOT_FOUND",
  });
});

app.use((error, _request, response, _next) => {
  console.error(error);
  if (error.name === "ZodError") {
    return response.status(400).json({
      success: false,
      message: "Request validation failed",
      errorCode: "VALIDATION_ERROR",
      details: error.issues,
    });
  }

  const statusCode = Number.isInteger(error.statusCode) ? error.statusCode : 500;
  const message =
    error.message && statusCode !== 500
      ? error.message
      : statusCode === 400
      ? "The request body is invalid"
      : "An unexpected server error occurred";
  response.status(statusCode).json({
    success: false,
    message,
    errorCode: statusCode === 400 ? "INVALID_REQUEST" : "INTERNAL_SERVER_ERROR",
  });
});

ensureMigrations()
  .then(() => {
    console.log("FormSaathi database schema verified.");
  })
  .catch((err) => {
    console.error("Database migration warning:", err.message);
  })
  .finally(() => {
    app.listen(port, () => {
      console.log(`FormSaathi backend running on http://localhost:${port}`);
    });
  });
