import { body } from "express-validator";
import { latitude, longitude, phone, strongPassword } from "./common.js";
import { BLOOD_GROUPS, ageInYears } from "../utils/blood.js";

const isDonor = (value, { req }) => req.body.role === "donor";

export const registerRules = [
  body("full_name").trim().isLength({ min: 3, max: 100 }).withMessage("full_name must be 3-100 characters"),
  body("email").trim().isEmail().withMessage("email must be a valid email address").normalizeEmail({ gmail_remove_dots: false }).isLength({ max: 120 }),
  phone("phone"),
  strongPassword("password"),
  body("role").isIn(["donor", "requester"]).withMessage("role must be donor or requester"),
  body("gender").optional({ values: "null" }).isIn(["male", "female"]).withMessage("gender must be male or female"),
  body("date_of_birth").optional({ values: "null" }).isISO8601({ strict: true }).withMessage("date_of_birth must be YYYY-MM-DD"),
  body("district").optional({ values: "null" }).trim().isLength({ min: 2, max: 50 }).withMessage("district must be 2-50 characters"),

  // donor-only fields
  body("gender").if(isDonor).notEmpty().withMessage("gender is required for donors (used for donation cooldown)"),
  body("date_of_birth").if(isDonor).notEmpty().withMessage("date_of_birth is required for donors")
    .bail().isISO8601({ strict: true }).withMessage("date_of_birth must be YYYY-MM-DD")
    .bail().custom((v) => {
      const age = ageInYears(v);
      if (age < 18 || age > 65) throw new Error("Donors must be between 18 and 65 years old");
      return true;
    }),
  body("blood_group").if(isDonor).isIn(BLOOD_GROUPS).withMessage(`blood_group must be one of ${BLOOD_GROUPS.join(", ")}`),
  body("area").optional({ values: "null" }).trim().isLength({ max: 100 }),
  latitude(),
  longitude(),
  body("last_donation_date").optional({ values: "null" }).isISO8601({ strict: true }).withMessage("last_donation_date must be YYYY-MM-DD")
    .bail().custom((v) => {
      if (new Date(v) > new Date()) throw new Error("last_donation_date cannot be in the future");
      return true;
    }),
];

export const loginRules = [
  body("email").trim().isEmail().withMessage("email must be a valid email address").normalizeEmail({ gmail_remove_dots: false }),
  body("password").isString().notEmpty().withMessage("password is required"),
];

export const forgotPasswordRules = [
  body("email").trim().isEmail().withMessage("email must be a valid email address").normalizeEmail({ gmail_remove_dots: false }),
];

export const resetPasswordRules = [
  body("token").isString().isLength({ min: 32, max: 128 }).withMessage("token is invalid"),
  strongPassword("new_password"),
];

export const changePasswordRules = [
  body("current_password").isString().notEmpty().withMessage("current_password is required"),
  strongPassword("new_password"),
  body("new_password").custom((v, { req }) => {
    if (v === req.body.current_password) throw new Error("new_password must be different from current_password");
    return true;
  }),
];
