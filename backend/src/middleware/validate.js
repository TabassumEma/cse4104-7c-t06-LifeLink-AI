import { validationResult } from "express-validator";
import ApiError from "../utils/ApiError.js";

// Runs after express-validator chains; returns 422 with a list of field errors.
export function validate(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  const details = result.array({ onlyFirstError: true }).map((e) => ({ field: e.path, message: e.msg }));
  const err = new ApiError(422, "Validation failed", details, "VALIDATION_ERROR");
  next(err);
}
