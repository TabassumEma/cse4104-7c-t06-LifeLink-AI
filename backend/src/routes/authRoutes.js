import { Router } from "express";
import * as c from "../controllers/authController.js";
import { authenticate } from "../middleware/auth.js";
import { authLimiter } from "../middleware/rateLimiter.js";
import { validate } from "../middleware/validate.js";
import * as v from "../validators/authValidators.js";

const router = Router();

router.post("/register", authLimiter, v.registerRules, validate, c.register);
router.post("/login", authLimiter, v.loginRules, validate, c.login);
router.post("/logout", authenticate, c.logout);
router.get("/me", authenticate, c.me);
router.post("/forgot-password", authLimiter, v.forgotPasswordRules, validate, c.forgotPassword);
router.post("/reset-password", authLimiter, v.resetPasswordRules, validate, c.resetPassword);
router.put("/change-password", authenticate, v.changePasswordRules, validate, c.changePassword);

export default router;
