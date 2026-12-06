import { matchedData } from "express-validator";
import * as Notifications from "../models/notificationModel.js";
import ApiError from "../utils/ApiError.js";
import { parsePagination, sendSuccess } from "../utils/response.js";

export async function list(req, res) {
  const q = matchedData(req, { locations: ["query"] });
  const { page, limit, offset } = parsePagination(q);
  const rows = await Notifications.listForUser(req.user.user_id, { unreadOnly: q.unread_only, limit, offset });
  const total = rows[0]?.total_count ?? 0;
  const unread = rows[0]?.unread_count ?? 0;
  sendSuccess(res, {
    items: rows.map(({ total_count, unread_count, ...n }) => n),
    unread_count: unread,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
}

export async function markRead(req, res) {
  const updated = await Notifications.markRead(req.user.user_id, matchedData(req).id);
  if (!updated) throw ApiError.notFound("Notification not found");
  sendSuccess(res, updated, "Notification marked as read");
}

export async function markAllRead(req, res) {
  const count = await Notifications.markAllRead(req.user.user_id);
  sendSuccess(res, { updated: count }, "All notifications marked as read");
}
