import env from "../config/env.js";
import ApiError from "../utils/ApiError.js";

export function notFound(req, res, next) {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
}

// PostgreSQL error codes → friendly HTTP errors
const PG_ERRORS = {
  "23505": [409, "CONFLICT", "A record with this value already exists"],
  "23503": [400, "INVALID_REFERENCE", "Referenced record does not exist"],
  "23514": [400, "CHECK_VIOLATION", "Value breaks a database rule"],
  "23502": [400, "MISSING_FIELD", "A required field is missing"],
  "22P02": [400, "INVALID_VALUE", "Invalid value format"],
  "22007": [400, "INVALID_VALUE", "Invalid date/time value"],
  "22008": [400, "INVALID_VALUE", "Date/time value out of range"],
  "22001": [400, "VALUE_TOO_LONG", "A value is too long"],
};

const UNIQUE_FIELDS = { users_email_key: "email", users_phone_key: "phone", uk_response: "response", uk_match: "match" };

// Central error handler – the server never crashes on a bad request.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  let status = 500;
  let code = "INTERNAL_ERROR";
  let message = "Something went wrong on the server";
  let details;

  if (err instanceof ApiError) {
    status = err.statusCode;
    code = err.code || code;
    message = err.message;
    details = err.details;
  } else if (err.type === "entity.parse.failed") {
    status = 400; code = "INVALID_JSON"; message = "Request body is not valid JSON";
  } else if (err.type === "entity.too.large") {
    status = 413; code = "PAYLOAD_TOO_LARGE"; message = "Request body is too large";
  } else if (err.code && PG_ERRORS[err.code]) {
    [status, code, message] = PG_ERRORS[err.code];
    if (err.code === "23505" && UNIQUE_FIELDS[err.constraint]) {
      const field = UNIQUE_FIELDS[err.constraint];
      message = `This ${field} is already in use`;
      details = [{ field, message }];
    }
  } else if (["ECONNREFUSED", "ENOTFOUND", "ETIMEDOUT", "57P01", "53300"].includes(err.code) || /timeout/i.test(err.message || "")) {
    status = 503; code = "DATABASE_UNAVAILABLE"; message = "Database is not reachable, please try again later";
  }

  if (status >= 500) console.error(`[${req.method} ${req.originalUrl}]`, err);

  const body = { success: false, error: { code, message } };
  if (details) body.error.details = details;
  if (!env.isProduction && status >= 500) body.error.debug = err.message;
  res.status(status).json(body);
}
