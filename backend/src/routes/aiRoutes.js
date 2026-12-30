import express from "express";
import { parseRequestController } from "../controllers/aiController.js";
import { aiRateLimiter } from "../middleware/aiRateLimiter.js";

const router = express.Router();

// POST /api/v1/ai/parse-request
router.post("/parse-request", aiRateLimiter, parseRequestController);

export default router;