import jwt from "jsonwebtoken";
import env from "../config/env.js";
import { query } from "../config/db.js";
import ApiError from "../utils/ApiError.js";

// Verifies "Authorization: Bearer <token>" and loads the user into req.user.
// The token carries token_version (tv); logout / password change increments the
// version in the database, so older tokens stop working immediately.
export async function authenticate(req, res, next) {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) throw ApiError.unauthorized("Missing or malformed Authorization header");

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch (err) {
    throw ApiError.unauthorized(err.name === "TokenExpiredError" ? "Token has expired, please log in again" : "Invalid token");
  }

  const { rows } = await query(
    `SELECT user_id, full_name, email, role, account_status, is_verified, token_version
       FROM users WHERE user_id = $1`,
    [payload.sub]
  );
  const user = rows[0];
  if (!user || user.token_version !== payload.tv) throw ApiError.unauthorized("Session is no longer valid, please log in again");
  if (user.account_status === "blocked") throw ApiError.forbidden("Your account has been blocked");

  req.user = user;
  next();
}

// Role guard: authorize("admin") or authorize("requester", "admin")
export const authorize = (...roles) => (req, res, next) => {
  if (!req.user) throw ApiError.unauthorized();
  if (!roles.includes(req.user.role)) throw ApiError.forbidden(`This action is only for: ${roles.join(", ")}`);
  next();
};

// For public routes that show extra data to logged-in users (e.g. admins see pending hospitals)
export async function optionalAuth(req, res, next) {
  if (!req.headers.authorization) return next();
  return authenticate(req, res, next);
}
