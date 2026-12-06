import { body, param, query } from "express-validator";
import { BLOOD_GROUPS } from "../utils/blood.js";

export const BD_PHONE = /^(\+?880)?01[3-9]\d{8}$/;
export const DISTRICTS_HINT = "e.g. Khulna";

export const idParam = (name = "id") =>
  param(name).isInt({ min: 1 }).withMessage(`${name} must be a positive integer`).toInt();

export const pagination = [
  query("page").optional().isInt({ min: 1 }).withMessage("page must be >= 1").toInt(),
  query("limit").optional().isInt({ min: 1, max: 100 }).withMessage("limit must be 1-100").toInt(),
];

// In a URL query "+" means a space, so "?blood_group=A+" arrives as "A " – turn it back into "A+"
export const bloodGroup = (field, location = body) =>
  location(field)
    .customSanitizer((v) => (typeof v === "string" && /^(A|B|AB|O) $/.test(v) ? `${v.trim()}+` : v))
    .isIn(BLOOD_GROUPS).withMessage(`${field} must be one of ${BLOOD_GROUPS.join(", ")}`);

export const latitude = (field = "latitude") =>
  body(field).optional({ values: "null" }).isFloat({ min: -90, max: 90 }).withMessage("latitude must be between -90 and 90").toFloat();

export const longitude = (field = "longitude") =>
  body(field).optional({ values: "null" }).isFloat({ min: -180, max: 180 }).withMessage("longitude must be between -180 and 180").toFloat();

export const phone = (field = "phone") =>
  body(field).trim().matches(BD_PHONE).withMessage(`${field} must be a valid Bangladeshi mobile number (e.g. 01712345678)`);

export const strongPassword = (field = "password") =>
  body(field)
    .isString().withMessage(`${field} is required`)
    .isLength({ min: 8, max: 72 }).withMessage(`${field} must be 8-72 characters`)
    .matches(/[A-Za-z]/).withMessage(`${field} must contain a letter`)
    .matches(/\d/).withMessage(`${field} must contain a number`);
