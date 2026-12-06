import { matchedData } from "express-validator";
import * as Users from "../models/userModel.js";
import * as Donors from "../models/donorModel.js";
import * as Responses from "../models/responseModel.js";
import * as Requests from "../models/requestModel.js";
import ApiError from "../utils/ApiError.js";
import { ageInYears, nextEligibleDate } from "../utils/blood.js";
import { parsePagination, sendSuccess, withPage } from "../utils/response.js";

// ---------- profile (all roles) ----------
export async function getProfile(req, res) {
  const user = await Users.findById(req.user.user_id);
  const donor_profile = user.role === "donor" ? await Donors.findByUserId(user.user_id) : undefined;
  sendSuccess(res, { ...user, donor_profile });
}

export async function updateProfile(req, res) {
  const data = matchedData(req, { locations: ["body"] });
  if (req.user.role === "donor") {
    if (data.gender === null) throw ApiError.badRequest("Donors must keep a gender (used for the donation cooldown)");
    if (data.date_of_birth) {
      const age = ageInYears(data.date_of_birth);
      if (age < 18 || age > 65) throw ApiError.badRequest("Donors must be between 18 and 65 years old");
    }
  }
  await Users.updateProfile(req.user.user_id, data);

  // gender changes the cooldown length, so recalculate next_eligible_date
  if (req.user.role === "donor" && data.gender) {
    const donor = await Donors.findByUserId(req.user.user_id);
    await Donors.updateByUserId(req.user.user_id, { next_eligible_date: nextEligibleDate(donor.last_donation_date, data.gender) });
  }
  const user = await Users.findById(req.user.user_id);
  sendSuccess(res, user, "Profile updated");
}

// ---------- donor profile ----------
async function requireDonor(userId) {
  const donor = await Donors.findByUserId(userId);
  if (!donor) throw ApiError.notFound("Donor profile not found");
  return donor;
}

export async function getDonorProfile(req, res) {
  sendSuccess(res, await requireDonor(req.user.user_id));
}

export async function updateDonorProfile(req, res) {
  const data = matchedData(req, { locations: ["body"] });
  if ((data.latitude === undefined) !== (data.longitude === undefined)) {
    throw ApiError.badRequest("latitude and longitude must be sent together");
  }
  if (data.last_donation_date !== undefined) {
    const user = await Users.findById(req.user.user_id);
    data.next_eligible_date = nextEligibleDate(data.last_donation_date, user.gender);
  }
  await requireDonor(req.user.user_id);
  const donor = await Donors.updateByUserId(req.user.user_id, data);
  sendSuccess(res, donor, "Donor profile updated");
}

export async function setAvailability(req, res) {
  await requireDonor(req.user.user_id);
  const donor = await Donors.updateByUserId(req.user.user_id, { is_available: matchedData(req).is_available });
  sendSuccess(res, donor, donor.is_available ? "You are now available to donate" : "You are now hidden from new requests");
}

export async function myResponses(req, res) {
  const donor = await requireDonor(req.user.user_id);
  sendSuccess(res, await Responses.listForDonor(donor.donor_id));
}

export async function myMatchedRequests(req, res) {
  const donor = await requireDonor(req.user.user_id);
  sendSuccess(res, await Requests.listForDonor(donor.donor_id));
}

export async function searchDonors(req, res) {
  const q = matchedData(req, { locations: ["query"] });
  const { page, limit, offset } = parsePagination(q);
  const rows = await Donors.search({ ...q, limit, offset });
  sendSuccess(res, withPage(rows, page, limit));
}
