import { matchedData } from "express-validator";
import { withTransaction } from "../config/db.js";
import * as Requests from "../models/requestModel.js";
import * as Hospitals from "../models/hospitalModel.js";
import * as Donors from "../models/donorModel.js";
import * as Responses from "../models/responseModel.js";
import * as Notifications from "../models/notificationModel.js";
import { matchDonors } from "../services/matchingService.js";
import * as ResponseService from "../services/responseService.js";
import ApiError from "../utils/ApiError.js";
import { parsePagination, sendSuccess, withPage } from "../utils/response.js";

const ACTIVE = ["open", "in_progress"];

async function loadRequest(id) {
  const request = await Requests.findById(id);
  if (!request) throw ApiError.notFound("Blood request not found");
  return request;
}

// "ai" when Gemini ranked the list, "fallback" when the rules did, null when nobody is ranked
function matchMethod(matches) {
  const ranked = matches.filter((m) => m.rank !== null);
  if (!ranked.length) return null;
  return ranked.some((m) => m.match_method === "ai") ? "ai" : "fallback";
}

const isOwnerOrAdmin = (user, request) => user.role === "admin" || request.requester_id === user.user_id;

// Contact phone is private: visible to the owner, admins, and donors who accepted
function present(request, user, { showPhone = false } = {}) {
  const { hospital_latitude, hospital_longitude, ...rest } = request;
  if (!showPhone && !isOwnerOrAdmin(user, request)) delete rest.contact_phone;
  return rest;
}

async function requireApprovedHospital(hospitalId) {
  const hospital = await Hospitals.findById(hospitalId);
  if (!hospital) throw new ApiError(422, "Validation failed", [{ field: "hospital_id", message: "Hospital does not exist" }], "VALIDATION_ERROR");
  if (hospital.status !== "approved") throw new ApiError(422, "Validation failed", [{ field: "hospital_id", message: "Hospital is waiting for admin approval" }], "VALIDATION_ERROR");
  return hospital;
}

export async function create(req, res) {
  const data = matchedData(req, { locations: ["body"] });
  await requireApprovedHospital(data.hospital_id);
  const requestId = await withTransaction((client) => Requests.create(client, { ...data, requester_id: req.user.user_id }));
  const request = await Requests.findById(requestId);

  // Find and notify compatible donors right away (ranked by Gemini, or by rules if AI fails)
  const matches = await matchDonors(request, req.user.user_id);
  sendSuccess(res, { request: present(request, req.user), matched_donors: matches.length, match_method: matchMethod(matches) }, "Blood request created", 201);
}

// Feed: donors and others see active requests; ?status works for admins
export async function list(req, res) {
  const q = matchedData(req, { locations: ["query"] });
  const { page, limit, offset } = parsePagination(q);
  const filters = { ...q, limit, offset };
  if (req.user.role !== "admin") {
    if (q.status && !ACTIVE.includes(q.status)) throw ApiError.forbidden("Only admins can list closed requests");
    if (!q.status) filters.statuses = ACTIVE;
  }
  const rows = await Requests.list(filters);
  const page_ = withPage(rows, page, limit);
  page_.items = page_.items.map((r) => present(r, req.user));
  sendSuccess(res, page_);
}

export async function listMine(req, res) {
  const q = matchedData(req, { locations: ["query"] });
  const { page, limit, offset } = parsePagination(q);
  const rows = await Requests.list({ ...q, requesterId: req.user.user_id, limit, offset });
  sendSuccess(res, withPage(rows, page, limit));
}

export async function getOne(req, res) {
  const request = await loadRequest(matchedData(req).id);
  let showPhone = false;
  let my_response = null;
  if (req.user.role === "donor") {
    const donor = await Donors.findByUserId(req.user.user_id);
    const responses = await Responses.listForRequest(request.request_id);
    my_response = responses.find((r) => r.donor_id === donor?.donor_id)?.status ?? null;
    showPhone = my_response === "going";
  }
  if (!isOwnerOrAdmin(req.user, request) && !ACTIVE.includes(request.status) && !my_response) {
    throw ApiError.notFound("Blood request not found");
  }
  sendSuccess(res, { ...present(request, req.user, { showPhone }), my_response });
}

export async function update(req, res) {
  const { id, ...data } = matchedData(req);
  const request = await loadRequest(id);
  if (request.requester_id !== req.user.user_id) throw ApiError.forbidden("Only the requester can edit this request");
  if (!ACTIVE.includes(request.status)) throw ApiError.conflict(`A ${request.status} request cannot be edited`);
  if (data.units_needed !== undefined && data.units_needed < request.units_committed) {
    throw ApiError.badRequest(`units_needed cannot be less than the ${request.units_committed} unit(s) already committed`);
  }
  if (data.hospital_id) await requireApprovedHospital(data.hospital_id);

  await Requests.update(id, data);
  // keep status consistent with the new units_needed
  if (data.units_needed !== undefined && request.units_committed > 0) {
    await Requests.setStatus(id, request.units_committed >= data.units_needed ? "fulfilled" : "in_progress");
  }
  sendSuccess(res, present(await Requests.findById(id), req.user), "Blood request updated");
}

export async function cancel(req, res) {
  const { id } = matchedData(req);
  const request = await loadRequest(id);
  if (request.requester_id !== req.user.user_id) throw ApiError.forbidden("Only the requester can cancel this request");
  if (!["open", "in_progress", "fulfilled"].includes(request.status)) throw ApiError.conflict(`Request is already ${request.status}`);

  await withTransaction(async (client) => {
    await Requests.setStatus(id, "cancelled", client);
    const going = (await Responses.listForRequest(id)).filter((r) => r.status === "going");
    const donorUsers = await client.query(
      `SELECT d.user_id FROM donor_profiles d WHERE d.donor_id = ANY($1::int[])`,
      [going.map((r) => r.donor_id)]
    );
    await Notifications.createMany(client, donorUsers.rows.map((d) => ({
      user_id: d.user_id, request_id: id, type: "no_longer_needed",
      title: "Request cancelled", message: `The request for ${request.patient_name} was cancelled. You do not need to go.`,
    })));
  });
  sendSuccess(res, { request_id: id, status: "cancelled" }, "Blood request cancelled");
}

// ---------- matching ----------
export async function getMatches(req, res) {
  const request = await loadRequest(matchedData(req).id);
  if (!isOwnerOrAdmin(req.user, request)) throw ApiError.forbidden("Only the requester or an admin can see matched donors");
  sendSuccess(res, await Requests.listMatches(request.request_id));
}

export async function rematch(req, res) {
  const request = await loadRequest(matchedData(req).id);
  if (!isOwnerOrAdmin(req.user, request)) throw ApiError.forbidden("Only the requester or an admin can run matching");
  if (!ACTIVE.includes(request.status)) throw ApiError.conflict(`Matching is only for open requests (this one is ${request.status})`);
  const matches = await matchDonors(request, req.user.user_id);
  sendSuccess(res, matches, `${matches.length} donor(s) matched`);
}

// ---------- responses ("I'm Going") ----------
async function currentDonor(user) {
  const donor = await Donors.findByUserId(user.user_id);
  if (!donor) throw ApiError.notFound("Donor profile not found");
  return { ...donor, full_name: user.full_name };
}

export async function respond(req, res) {
  const donor = await currentDonor(req.user);
  const result = await ResponseService.imGoing(matchedData(req).id, donor);
  sendSuccess(res, result, "Thank you! The requester has been notified.", 201);
}

export async function cancelResponse(req, res) {
  const { id, reason } = matchedData(req);
  const donor = await currentDonor(req.user);
  const result = await ResponseService.cancelGoing(id, donor, reason);
  sendSuccess(res, result, "Your response has been cancelled");
}

export async function listResponses(req, res) {
  const request = await loadRequest(matchedData(req).id);
  if (!isOwnerOrAdmin(req.user, request)) throw ApiError.forbidden("Only the requester or an admin can see responses");
  sendSuccess(res, await Responses.listForRequest(request.request_id));
}
