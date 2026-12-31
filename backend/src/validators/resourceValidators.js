import { body, query } from "express-validator";
import { bloodGroup, idParam, latitude, longitude, pagination, phone } from "./common.js";

// ---------- users / donors ----------
export const updateProfileRules = [
  body("full_name").optional().trim().isLength({ min: 3, max: 100 }).withMessage("full_name must be 3-100 characters"),
  phone("phone").optional(),
  body("gender").optional({ values: "null" }).isIn(["male", "female"]).withMessage("gender must be male or female"),
  body("date_of_birth").optional({ values: "null" }).isISO8601({ strict: true }).withMessage("date_of_birth must be YYYY-MM-DD"),
  body("district").optional({ values: "null" }).trim().isLength({ min: 2, max: 50 }).withMessage("district must be 2-50 characters"),
  body("email_notifications").optional().isBoolean().withMessage("email_notifications must be true or false").toBoolean(),
  body(["email", "role", "password", "password_hash", "account_status", "is_verified"]).not().exists()
    .withMessage("This field cannot be changed through this endpoint"),
];

export const updateDonorRules = [
  bloodGroup("blood_group").optional(),
  body("area").optional({ values: "null" }).trim().isLength({ max: 100 }),
  latitude(),
  longitude(),
  body("is_available").optional().isBoolean().withMessage("is_available must be true or false").toBoolean(),
  body("last_donation_date").optional({ values: "null" }).isISO8601({ strict: true }).withMessage("last_donation_date must be YYYY-MM-DD")
    .bail().custom((v) => {
      if (new Date(v) > new Date()) throw new Error("last_donation_date cannot be in the future");
      return true;
    }),
];

export const availabilityRules = [
  body("is_available").exists().withMessage("is_available is required").bail().isBoolean().withMessage("is_available must be true or false").toBoolean(),
];

export const searchDonorRules = [
  ...pagination,
  bloodGroup("blood_group", query).optional(),
  query("district").optional().trim().isLength({ max: 50 }),
  query("eligible_only").optional().isBoolean().toBoolean(),
];

// ---------- hospitals ----------
export const listHospitalRules = [
  ...pagination,
  query("district").optional().trim().isLength({ max: 50 }),
  query("q").optional().trim().isLength({ max: 100 }),
];

export const createHospitalRules = [
  body("name").trim().isLength({ min: 3, max: 150 }).withMessage("name must be 3-150 characters"),
  body("address").optional({ values: "null" }).trim().isLength({ max: 255 }),
  body("district").trim().isLength({ min: 2, max: 50 }).withMessage("district is required"),
  latitude(),
  longitude(),
  phone("phone").optional({ values: "null" }),
];

// ---------- blood requests ----------
const neededByRule = (optional) => {
  const chain = body("needed_by");
  return (optional ? chain.optional() : chain)
    .isISO8601().withMessage("needed_by must be an ISO date-time, e.g. 2026-12-10T14:00:00+06:00")
    .bail().custom((v) => {
      if (new Date(v) <= new Date()) throw new Error("needed_by must be in the future");
      return true;
    });
};

export const createRequestRules = [
  body("hospital_id").isInt({ min: 1 }).withMessage("hospital_id must be a positive integer").toInt(),
  body("patient_name").trim().isLength({ min: 2, max: 100 }).withMessage("patient_name must be 2-100 characters"),
  bloodGroup("blood_group"),
  body("units_needed").isInt({ min: 1, max: 10 }).withMessage("units_needed must be between 1 and 10").toInt(),
  body("urgency").isIn(["normal", "urgent", "critical"]).withMessage("urgency must be normal, urgent or critical"),
  neededByRule(false),
  phone("contact_phone"),
  body("notes").optional({ values: "null" }).trim().isLength({ max: 1000 }).withMessage("notes can be at most 1000 characters"),
  // set when the AI assistant filled the form: the original message is kept with the request
  body("ai_parsed").optional().isBoolean().withMessage("ai_parsed must be true or false").toBoolean(),
  body("raw_text").optional({ values: "null" }).trim().isLength({ max: 1000 }).withMessage("raw_text can be at most 1000 characters"),
];

export const updateRequestRules = [
  idParam(),
  body("hospital_id").optional().isInt({ min: 1 }).withMessage("hospital_id must be a positive integer").toInt(),
  body("patient_name").optional().trim().isLength({ min: 2, max: 100 }).withMessage("patient_name must be 2-100 characters"),
  body("units_needed").optional().isInt({ min: 1, max: 10 }).withMessage("units_needed must be between 1 and 10").toInt(),
  body("urgency").optional().isIn(["normal", "urgent", "critical"]).withMessage("urgency must be normal, urgent or critical"),
  neededByRule(true),
  phone("contact_phone").optional(),
  body("notes").optional({ values: "null" }).trim().isLength({ max: 1000 }),
  body(["blood_group", "status", "requester_id", "units_committed"]).not().exists()
    .withMessage("This field cannot be changed through this endpoint"),
];

export const listRequestRules = [
  ...pagination,
  query("status").optional().isIn(["open", "in_progress", "fulfilled", "closed", "cancelled", "removed"]).withMessage("invalid status"),
  bloodGroup("blood_group", query).optional(),
  query("urgency").optional().isIn(["normal", "urgent", "critical"]).withMessage("invalid urgency"),
  query("district").optional().trim().isLength({ max: 50 }),
];

export const cancelResponseRules = [
  idParam(),
  body("reason").optional({ values: "null" }).trim().isLength({ max: 255 }).withMessage("reason can be at most 255 characters"),
];

// ---------- admin ----------
export const listUserRules = [
  ...pagination,
  query("role").optional().isIn(["donor", "requester", "admin"]).withMessage("invalid role"),
  query("status").optional().isIn(["pending", "active", "blocked"]).withMessage("invalid status"),
  query("q").optional().trim().isLength({ max: 100 }),
];

export const userActionRules = [
  idParam(),
  body("action").isIn(["verify", "block", "unblock"]).withMessage("action must be verify, block or unblock"),
  body("reason").optional({ values: "null" }).trim().isLength({ max: 255 }),
];

export const removeRequestRules = [
  idParam(),
  body("reason").trim().isLength({ min: 3, max: 255 }).withMessage("reason is required (3-255 characters)"),
];
