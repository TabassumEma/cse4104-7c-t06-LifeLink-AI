import bcrypt from "bcrypt";
import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import env from "../config/env.js";
import { withTransaction } from "../config/db.js";
import * as Users from "../models/userModel.js";
import * as Donors from "../models/donorModel.js";
import * as Notifications from "../models/notificationModel.js";
import ApiError from "../utils/ApiError.js";
import { nextEligibleDate } from "../utils/blood.js";

const RESET_TOKEN_MINUTES = 30;

// A fixed bcrypt hash, compared against when the email does not exist so that
// login takes the same time either way (prevents user enumeration by timing).
const DUMMY_HASH = bcrypt.hashSync(crypto.randomBytes(16).toString("hex"), env.bcryptRounds);

export function signToken(user) {
  return jwt.sign({ sub: user.user_id, role: user.role, tv: user.token_version }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

const sha256 = (value) => crypto.createHash("sha256").update(value).digest("hex");

export async function register(data) {
  const taken = await Users.emailOrPhoneTaken(data.email, data.phone);
  if (taken.email || taken.phone) {
    const details = [];
    if (taken.email) details.push({ field: "email", message: "This email is already registered" });
    if (taken.phone) details.push({ field: "phone", message: "This phone number is already registered" });
    throw new ApiError(409, "Account already exists", details, "CONFLICT");
  }

  const password_hash = await bcrypt.hash(data.password, env.bcryptRounds);

  // users + donor_profiles are created together or not at all
  const { user, donor } = await withTransaction(async (client) => {
    const user = await Users.createUser(client, { ...data, password_hash });
    let donor = null;
    if (user.role === "donor") {
      donor = await Donors.createDonorProfile(client, {
        user_id: user.user_id,
        blood_group: data.blood_group,
        latitude: data.latitude,
        longitude: data.longitude,
        area: data.area,
        last_donation_date: data.last_donation_date,
        next_eligible_date: nextEligibleDate(data.last_donation_date, data.gender),
      });
    }
    await Notifications.createMany(client, [{
      user_id: user.user_id,
      type: "account",
      title: "Welcome to LifeLink AI",
      message: user.role === "donor"
        ? "Your donor account is ready. Keep your availability up to date so we can match you with patients."
        : "Your account is ready. You can now post blood requests.",
    }]);
    return { user, donor };
  });

  const token = signToken(user);
  const { token_version, ...safeUser } = user;
  return { token, user: safeUser, donor_profile: donor };
}

export async function login(email, password) {
  const user = await Users.findByEmailWithSecret(email);
  const ok = await bcrypt.compare(password, user ? user.password_hash : DUMMY_HASH);
  if (!user || !ok) throw ApiError.unauthorized("Invalid email or password");
  if (user.account_status === "blocked") throw ApiError.forbidden("Your account has been blocked. Contact the admin.");

  await Users.touchLogin(user.user_id);
  const token = signToken(user);
  const { password_hash, token_version, ...safeUser } = user;
  return { token, user: safeUser };
}

export async function logout(userId) {
  await Users.bumpTokenVersion(userId);
}

// Always responds the same way so attackers cannot discover registered emails.
// Email delivery is added in Week 09 (Nodemailer); until then the token is returned
// in development mode only so the flow can be tested in Postman.
export async function forgotPassword(email) {
  const user = await Users.findByEmailWithSecret(email);
  if (!user || user.account_status === "blocked") return null;

  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + RESET_TOKEN_MINUTES * 60 * 1000);
  await Users.createPasswordReset(user.user_id, sha256(token), expiresAt);
  return env.isProduction ? null : { reset_token: token, expires_at: expiresAt };
}

export async function resetPassword(token, newPassword) {
  const password_hash = await bcrypt.hash(newPassword, env.bcryptRounds);
  await withTransaction(async (client) => {
    const reset = await Users.findValidReset(client, sha256(token));
    if (!reset) throw ApiError.badRequest("Reset token is invalid or has expired");
    await Users.updatePassword(client, reset.user_id, password_hash);
    await Users.markResetUsed(client, reset.reset_id);
  });
}

export async function changePassword(userId, currentPassword, newPassword) {
  const user = await Users.findSecretById(userId);
  if (!user || !(await bcrypt.compare(currentPassword, user.password_hash))) {
    throw new ApiError(400, "Current password is incorrect", [{ field: "current_password", message: "Incorrect password" }], "BAD_REQUEST");
  }
  const password_hash = await bcrypt.hash(newPassword, env.bcryptRounds);
  await withTransaction((client) => Users.updatePassword(client, userId, password_hash));
  // password change revokes old tokens; give the user a fresh one
  return signToken({ user_id: userId, role: (await Users.findById(userId)).role, token_version: user.token_version + 1 });
}
