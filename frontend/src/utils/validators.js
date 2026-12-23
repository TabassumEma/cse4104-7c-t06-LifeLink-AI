import { BLOOD_GROUPS } from "./blood.js";

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const BD_PHONE_REGEX = /^(\+?880)?01[3-9]\d{8}$/;

export function isValidEmail(value) {
  return EMAIL_REGEX.test(String(value || "").trim());
}

export function isValidBDPhone(value) {
  return BD_PHONE_REGEX.test(String(value || "").trim());
}

export function isStrongPassword(value) {
  const str = String(value || "");
  return str.length >= 8 && str.length <= 72 && /[A-Za-z]/.test(str) && /\d/.test(str);
}

export function getAgeInYears(dateOfBirth) {
  if (!dateOfBirth) return null;
  const dob = new Date(`${dateOfBirth}T00:00:00Z`);
  if (Number.isNaN(dob.getTime())) return null;
  const now = new Date();
  let age = now.getUTCFullYear() - dob.getUTCFullYear();
  const m = now.getUTCMonth() - dob.getUTCMonth();
  if (m < 0 || (m === 0 && now.getUTCDate() < dob.getUTCDate())) age--;
  return age;
}

export function validateLoginForm(values) {
  const errors = {};
  const identifier = String(values.email || "").trim();
  if (!identifier) {
    errors.email = "Email or phone number is required";
  } else if (!isValidEmail(identifier) && !isValidBDPhone(identifier)) {
    errors.email = "Enter a valid email address or Bangladeshi phone number (01XXXXXXXXX)";
  }
  if (!values.password) {
    errors.password = "Password is required";
  }
  return errors;
}

export function validateRegisterForm(values) {
  const errors = {};
  const name = String(values.full_name || "").trim();
  if (!name) errors.full_name = "Full name is required";
  else if (name.length < 3 || name.length > 100) errors.full_name = "Full name must be 3–100 characters";

  const phone = String(values.phone || "").trim();
  if (!phone) errors.phone = "Phone number is required";
  else if (!isValidBDPhone(phone)) errors.phone = "Enter a valid Bangladeshi number (e.g. 01712345678)";

  const email = String(values.email || "").trim();
  if (!email) errors.email = "Email is required";
  else if (!isValidEmail(email)) errors.email = "Enter a valid email address";

  if (!values.password) errors.password = "Password is required";
  else if (!isStrongPassword(values.password)) {
    errors.password = "Password must be 8–72 characters with at least 1 letter and 1 number";
  }

  if (!values.gender) errors.gender = "Please select your gender";

  if (!values.date_of_birth) {
    errors.date_of_birth = "Date of birth is required";
  } else {
    const age = getAgeInYears(values.date_of_birth);
    if (age === null) errors.date_of_birth = "Enter a valid date of birth";
    else if (values.role === "donor" && (age < 18 || age > 65)) {
      errors.date_of_birth = "Donors must be between 18 and 65 years old";
    } else if (age < 13) {
      errors.date_of_birth = "You must be at least 13 years old";
    }
  }

  if (!String(values.district || "").trim()) errors.district = "District is required";

  if (values.role === "donor") {
    if (!BLOOD_GROUPS.includes(values.blood_group)) {
      errors.blood_group = "Please select your blood group";
    }
    if (!String(values.area || "").trim()) {
      errors.area = "Area / location is required for donors";
    }
    if (values.last_donation_date) {
      const d = new Date(`${values.last_donation_date}T00:00:00Z`);
      if (d > new Date()) errors.last_donation_date = "Last donation date cannot be in the future";
    }
  }

  if (!values.agreed) {
    errors.agreed =
      values.role === "donor"
        ? "Please confirm you are 18 or older and your information is correct"
        : "Please agree to use LifeLink AI only for real blood needs";
  }

  return errors;
}

export function validateProfileForm(values, role) {
  const errors = {};
  const name = String(values.full_name || "").trim();
  if (!name) errors.full_name = "Full name is required";
  else if (name.length < 3 || name.length > 100) errors.full_name = "Full name must be 3–100 characters";

  const phone = String(values.phone || "").trim();
  if (!phone) errors.phone = "Phone number is required";
  else if (!isValidBDPhone(phone)) errors.phone = "Enter a valid Bangladeshi number (e.g. 01712345678)";

  if (values.date_of_birth) {
    const age = getAgeInYears(values.date_of_birth);
    if (age === null) errors.date_of_birth = "Invalid date of birth";
    else if (role === "donor" && (age < 18 || age > 65)) {
      errors.date_of_birth = "Donors must be between 18 and 65 years old";
    }
  }

  if (values.district && String(values.district).trim().length < 2) {
    errors.district = "District must be at least 2 characters";
  }

  return errors;
}

export function validateChangePasswordForm(values) {
  const errors = {};
  if (!values.current_password) errors.current_password = "Current password is required";
  if (!values.new_password) errors.new_password = "New password is required";
  else if (!isStrongPassword(values.new_password)) {
    errors.new_password = "Must be 8–72 characters with at least 1 letter and 1 number";
  } else if (values.new_password === values.current_password) {
    errors.new_password = "New password must be different from current password";
  }
  if (values.confirm_password !== values.new_password) {
    errors.confirm_password = "Passwords do not match";
  }
  return errors;
}
