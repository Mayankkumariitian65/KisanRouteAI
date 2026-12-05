const { env } = require("../config/env");

function errorMiddleware(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal server error";
  let errors = Array.isArray(err.errors) ? err.errors : [];

  if (err.name === "ValidationError") {
    statusCode = 400;
    message = "Validation failed";
    errors = Object.values(err.errors).map((item) => ({
      field: item.path,
      message: item.message,
    }));
  } else if (err.name === "CastError") {
    statusCode = 400;
    message = `Invalid identifier for ${err.path}`;
  } else if (err.code === 11000) {
    statusCode = 409;
    const fields = Object.keys(err.keyPattern || {});
    message = fields.length
      ? `Duplicate value for ${fields.join(", ")}`
      : "Duplicate record exists";
  } else if (err.name === "JsonWebTokenError") {
    statusCode = 401;
    message = "Invalid authentication token";
  } else if (err.name === "TokenExpiredError") {
    statusCode = 401;
    message = "Authentication token expired";
  }

  if (statusCode >= 500) {
    console.error(`[API Error ${statusCode}]`, message);
  }

  const payload = {
    success: false,
    message,
  };

  if (errors.length > 0) {
    payload.errors = errors;
  }

  if (env.nodeEnv !== "production" && err.stack && statusCode >= 500) {
    payload.stack = err.stack;
  }

  res.status(statusCode).json(payload);
}

module.exports = errorMiddleware;
