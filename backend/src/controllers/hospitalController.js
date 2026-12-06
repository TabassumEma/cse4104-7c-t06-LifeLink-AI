import { matchedData } from "express-validator";
import * as Hospitals from "../models/hospitalModel.js";
import ApiError from "../utils/ApiError.js";
import { parsePagination, sendSuccess, withPage } from "../utils/response.js";

export async function list(req, res) {
  const q = matchedData(req, { locations: ["query"] });
  const { page, limit, offset } = parsePagination(q);
  const rows = await Hospitals.list({ ...q, includePending: req.user?.role === "admin", limit, offset });
  sendSuccess(res, withPage(rows, page, limit));
}

export async function getOne(req, res) {
  const hospital = await Hospitals.findById(matchedData(req).id);
  if (!hospital || (hospital.status !== "approved" && req.user?.role !== "admin")) throw ApiError.notFound("Hospital not found");
  sendSuccess(res, hospital);
}

// Admin-added hospitals are approved immediately; others wait for admin approval
export async function create(req, res) {
  const data = matchedData(req, { locations: ["body"] });
  const status = req.user.role === "admin" ? "approved" : "pending";
  const hospital = await Hospitals.create({ ...data, status, added_by: req.user.user_id });
  sendSuccess(res, hospital, status === "approved" ? "Hospital added" : "Hospital submitted for admin approval", 201);
}

export async function approve(req, res) {
  const hospital = await Hospitals.approve(matchedData(req).id);
  if (!hospital) throw ApiError.notFound("Hospital not found");
  sendSuccess(res, hospital, "Hospital approved");
}
