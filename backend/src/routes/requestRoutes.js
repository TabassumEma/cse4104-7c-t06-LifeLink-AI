import { Router } from "express";
import * as c from "../controllers/requestController.js";
import { authenticate, authorize } from "../middleware/auth.js";
import { aiRateLimiter } from "../middleware/aiRateLimiter.js";
import { validate } from "../middleware/validate.js";
import { idParam } from "../validators/common.js";
import * as v from "../validators/resourceValidators.js";

const router = Router();
router.use(authenticate);

router.post("/", authorize("requester", "admin"), v.createRequestRules, validate, c.create);
router.get("/", v.listRequestRules, validate, c.list);
router.get("/mine", authorize("requester", "admin"), v.listRequestRules, validate, c.listMine);
router.get("/:id", idParam(), validate, c.getOne);
router.put("/:id", authorize("requester", "admin"), v.updateRequestRules, validate, c.update);
router.patch("/:id/cancel", authorize("requester", "admin"), idParam(), validate, c.cancel);

// donor matching (rule-based shortlist, ranked by Gemini AI)
router.get("/:id/matches", authorize("requester", "admin"), idParam(), validate, c.getMatches);
router.post("/:id/match", authorize("requester", "admin"), idParam(), validate, aiRateLimiter, c.rematch);

// "I'm Going" responses
router.post("/:id/respond", authorize("donor"), idParam(), validate, c.respond);
router.patch("/:id/respond/cancel", authorize("donor"), v.cancelResponseRules, validate, c.cancelResponse);
router.get("/:id/responses", authorize("requester", "admin"), idParam(), validate, c.listResponses);

export default router;
