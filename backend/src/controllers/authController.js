import { matchedData } from "express-validator";
import * as Auth from "../services/authService.js";
import { sendSuccess } from "../utils/response.js";

export async function register(req, res) {
  const result = await Auth.register(matchedData(req));
  sendSuccess(res, result, "Registration successful", 201);
}

export async function login(req, res) {
  const { email, password } = matchedData(req);
  const result = await Auth.login(email, password);
  sendSuccess(res, result, "Login successful");
}

export async function logout(req, res) {
  await Auth.logout(req.user.user_id);
  sendSuccess(res, null, "Logged out. The token is no longer valid.");
}

export async function me(req, res) {
  const { token_version, ...user } = req.user;
  sendSuccess(res, user);
}

export async function forgotPassword(req, res) {
  const devInfo = await Auth.forgotPassword(matchedData(req).email);
  sendSuccess(res, devInfo, "If this email is registered, a password reset link has been sent");
}

export async function resetPassword(req, res) {
  const { token, new_password } = matchedData(req);
  await Auth.resetPassword(token, new_password);
  sendSuccess(res, null, "Password has been reset. Please log in with your new password.");
}

export async function changePassword(req, res) {
  const { current_password, new_password } = matchedData(req);
  const token = await Auth.changePassword(req.user.user_id, current_password, new_password);
  sendSuccess(res, { token }, "Password changed. Other sessions have been logged out.");
}
