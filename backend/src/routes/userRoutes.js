import { Router } from "express";
import * as c from "../controllers/userController.js";
import { authenticate, authorize } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import * as v from "../validators/resourceValidators.js";

// /users – profile of the logged-in user (all roles)
export const userRouter = Router();
userRouter.use(authenticate);
userRouter.get("/profile", c.getProfile);
userRouter.put("/profile", v.updateProfileRules, validate, c.updateProfile);

// /donors – donor profile, availability, matched requests and directory search
export const donorRouter = Router();
donorRouter.use(authenticate);
donorRouter.get("/me", authorize("donor"), c.getDonorProfile);
donorRouter.put("/me", authorize("donor"), v.updateDonorRules, validate, c.updateDonorProfile);
donorRouter.patch("/me/availability", authorize("donor"), v.availabilityRules, validate, c.setAvailability);
donorRouter.get("/me/requests", authorize("donor"), c.myMatchedRequests);
donorRouter.get("/me/responses", authorize("donor"), c.myResponses);
donorRouter.get("/search", authorize("requester", "admin"), v.searchDonorRules, validate, c.searchDonors);
