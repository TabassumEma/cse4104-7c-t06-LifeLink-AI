import { Router } from "express";
import * as c from "../controllers/hospitalController.js";
import { authenticate, authorize, optionalAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { idParam } from "../validators/common.js";
import * as v from "../validators/resourceValidators.js";

const router = Router();

router.get("/", optionalAuth, v.listHospitalRules, validate, c.list);
router.get("/:id", optionalAuth, idParam(), validate, c.getOne);
router.post("/", authenticate, authorize("requester", "admin"), v.createHospitalRules, validate, c.create);
router.patch("/:id/approve", authenticate, authorize("admin"), idParam(), validate, c.approve);

export default router;
