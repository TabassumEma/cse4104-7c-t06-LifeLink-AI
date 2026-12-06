import { withTransaction } from "../config/db.js";
import * as Requests from "../models/requestModel.js";
import * as Responses from "../models/responseModel.js";
import * as Notifications from "../models/notificationModel.js";
import ApiError from "../utils/ApiError.js";

// "I'm Going" – runs in one transaction with a row lock on the request, so two donors
// cannot both take the last unit. When units_committed reaches units_needed the
// request becomes 'fulfilled' (auto-close); a cancellation reopens it.
export async function imGoing(requestId, donor) {
  if (!donor.is_available) throw ApiError.badRequest("Turn on your availability before accepting a request");
  if (!donor.is_eligible) throw ApiError.badRequest(`You are in the donation cooldown period until ${donor.next_eligible_date}`);

  return withTransaction(async (client) => {
    const request = await Requests.lockForUpdate(client, requestId);
    if (!request) throw ApiError.notFound("Blood request not found");
    if (request.requester_id === donor.user_id) throw ApiError.badRequest("You cannot respond to your own request");
    if (!["open", "in_progress"].includes(request.status)) {
      throw ApiError.conflict(request.status === "fulfilled" ? "This request already has enough donors" : `This request is ${request.status}`);
    }

    const existing = await Responses.findForUpdate(client, requestId, donor.donor_id);
    if (existing?.status === "going") throw ApiError.conflict("You have already accepted this request");

    const response = await Responses.upsertGoing(client, requestId, donor.donor_id);
    const committed = request.units_committed + 1;
    const status = committed >= request.units_needed ? "fulfilled" : "in_progress";
    await Requests.setCommitted(client, requestId, committed, status);

    await Notifications.createMany(client, [{
      user_id: request.requester_id,
      request_id: requestId,
      type: "request_update",
      title: "A donor is coming",
      message: `${donor.full_name} (${donor.blood_group}) accepted your request for ${request.patient_name}. ` +
        `${committed}/${request.units_needed} unit(s) committed.` + (status === "fulfilled" ? " Your request is now fulfilled." : ""),
    }]);

    return {
      response,
      request: { request_id: requestId, units_needed: request.units_needed, units_committed: committed, status },
      contact_phone: request.contact_phone, // shared with the donor after accepting
    };
  });
}

export async function cancelGoing(requestId, donor, reason) {
  return withTransaction(async (client) => {
    const request = await Requests.lockForUpdate(client, requestId);
    if (!request) throw ApiError.notFound("Blood request not found");

    const existing = await Responses.findForUpdate(client, requestId, donor.donor_id);
    if (!existing || existing.status !== "going") throw ApiError.badRequest("You have not accepted this request");

    const response = await Responses.cancel(client, existing.response_id, reason);
    const committed = Math.max(0, request.units_committed - 1);
    // A fulfilled / in-progress request reopens when a donor cancels
    let status = request.status;
    if (["in_progress", "fulfilled"].includes(request.status)) status = committed === 0 ? "open" : "in_progress";
    await Requests.setCommitted(client, requestId, committed, status);

    await Notifications.createMany(client, [{
      user_id: request.requester_id,
      request_id: requestId,
      type: "request_update",
      title: "A donor cancelled",
      message: `${donor.full_name} can no longer come for ${request.patient_name}. ` +
        `${committed}/${request.units_needed} unit(s) committed. We are still looking for donors.`,
    }]);

    return { response, request: { request_id: requestId, units_needed: request.units_needed, units_committed: committed, status } };
  });
}
