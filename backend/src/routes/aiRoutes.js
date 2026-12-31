import { Router } from "express";
import { parseRequestController } from "../controllers/aiController.js";
import { aiRateLimiter } from "../middleware/aiRateLimiter.js";
import { authenticate, authorize } from "../middleware/auth.js";

const router = Router();
router.use(authenticate);

// POST /api/v1/ai/parse-request
router.post("/parse-request", authorize("requester", "admin"), aiRateLimiter, parseRequestController);

export default router;
