import { matchedData } from "express-validator";
import { withTransaction } from "../config/db.js";
import * as Admin from "../models/adminModel.js";
import * as AiLogs from "../models/aiLogModel.js";
import * as Users from "../models/userModel.js";
import * as Requests from "../models/requestModel.js";
import * as Notifications from "../models/notificationModel.js";
import ApiError from "../utils/ApiError.js";
import { parsePagination, sendSuccess, withPage } from "../utils/response.js";

export async function stats(req, res) {
  const [totals, blood_groups] = await Promise.all([Admin.dashboardStats(), Admin.bloodGroupStats()]);
  sendSuccess(res, { totals, blood_groups });
}

export async function listUsers(req, res) {
  const q = matchedData(req, { locations: ["query"] });
  const { page, limit, offset } = parsePagination(q);
  sendSuccess(res, withPage(await Admin.listUsers({ ...q, limit, offset }), page, limit));
}

export async function userAction(req, res) {
  const { id, action, reason } = matchedData(req);
  const user = await Users.findById(id);
  if (!user) throw ApiError.notFound("User not found");
  if (user.role === "admin") throw ApiError.forbidden("Admin accounts cannot be changed here");
  if (action === "block" && user.account_status === "blocked") throw ApiError.conflict("User is already blocked");
  if (action === "unblock" && user.account_status !== "blocked") throw ApiError.conflict("User is not blocked");

  await withTransaction(async (client) => {
    await Admin.setUserStatus(client, id, action);
    await Admin.logAction(client, { admin_id: req.user.user_id, action_type: action, target_type: "user", target_id: id, reason });
    if (action !== "block") {
      await Notifications.createMany(client, [{
        user_id: id, type: "account",
        title: action === "verify" ? "Account verified" : "Account unblocked",
        message: action === "verify" ? "Your account has been verified by the admin." : "Your account is active again.",
      }]);
    }
  });
  sendSuccess(res, await Users.findById(id), `User ${action === "verify" ? "verified" : `${action}ed`}`);
}

export async function removeRequest(req, res) {
  const { id, reason } = matchedData(req);
  const request = await Requests.findById(id);
  if (!request) throw ApiError.notFound("Blood request not found");
  if (request.status === "removed") throw ApiError.conflict("Request is already removed");

  await withTransaction(async (client) => {
    await Requests.setStatus(id, "removed", client);
    await Admin.logAction(client, { admin_id: req.user.user_id, action_type: "remove_request", target_type: "request", target_id: id, reason });
    await Notifications.createMany(client, [{
      user_id: request.requester_id, request_id: id, type: "request_update",
      title: "Request removed", message: `Your request for ${request.patient_name} was removed by the admin. Reason: ${reason}`,
    }]);
  });
  sendSuccess(res, { request_id: id, status: "removed" }, "Blood request removed");
}

export async function actionLog(req, res) {
  sendSuccess(res, await Admin.listActions());
}

// Gemini calls: totals and the latest 50
export async function aiLogs(req, res) {
  const [summary, items] = await Promise.all([AiLogs.summary(), AiLogs.list()]);
  sendSuccess(res, { summary, items });
}

// Public landing-page numbers (no login needed)
export async function publicStats(req, res) {
  const [totals, blood_groups] = await Promise.all([Admin.dashboardStats(), Admin.bloodGroupStats()]);
  sendSuccess(res, {
    donors: totals.total_donors,
    active_requests: totals.active_requests,
    fulfilled_requests: totals.fulfilled_requests,
    blood_groups: blood_groups.map(({ blood_group, eligible_donors }) => ({ blood_group, eligible_donors })),
  });
}
