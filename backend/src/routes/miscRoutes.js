import { Router } from "express";
import { query } from "express-validator";
import * as admin from "../controllers/adminController.js";
import * as notif from "../controllers/notificationController.js";
import { authenticate, authorize } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { idParam, pagination } from "../validators/common.js";
import * as v from "../validators/resourceValidators.js";

// /notifications – in-app notifications of the logged-in user
export const notificationRouter = Router();
notificationRouter.use(authenticate);
notificationRouter.get("/", pagination, query("unread_only").optional().isBoolean().toBoolean(), validate, notif.list);
notificationRouter.patch("/read-all", notif.markAllRead);
notificationRouter.patch("/:id/read", idParam(), validate, notif.markRead);

// /admin – admin only
export const adminRouter = Router();
adminRouter.use(authenticate, authorize("admin"));
adminRouter.get("/stats", admin.stats);
adminRouter.get("/users", v.listUserRules, validate, admin.listUsers);
adminRouter.patch("/users/:id/status", v.userActionRules, validate, admin.userAction);
adminRouter.patch("/requests/:id/remove", v.removeRequestRules, validate, admin.removeRequest);
adminRouter.get("/actions", admin.actionLog);
adminRouter.get("/ai-logs", admin.aiLogs);

// /public – no login needed
export const publicRouter = Router();
publicRouter.get("/stats", admin.publicStats);
