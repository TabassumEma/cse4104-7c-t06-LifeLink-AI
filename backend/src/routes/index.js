import { Router } from "express";
import { checkConnection } from "../config/db.js";
import authRoutes from "./authRoutes.js";
import { userRouter, donorRouter } from "./userRoutes.js";
import hospitalRoutes from "./hospitalRoutes.js";
import requestRoutes from "./requestRoutes.js";
import aiRoutes from "./aiRoutes.js";
import { notificationRouter, adminRouter, publicRouter } from "./miscRoutes.js";

const router = Router();

// Health check – also confirms the Supabase PostgreSQL connection
router.get("/health", async (req, res) => {
  try {
    const db = await checkConnection();
    res.json({ success: true, data: { service: "LifeLink AI API", status: "ok", database: "connected", db_time: db.server_time } });
  } catch (err) {
    res.status(503).json({ success: false, error: { code: "DATABASE_UNAVAILABLE", message: "API is running but the database is not reachable" } });
  }
});

router.use("/auth", authRoutes);
router.use("/users", userRouter);
router.use("/donors", donorRouter);
router.use("/hospitals", hospitalRoutes);
router.use("/requests", requestRoutes);
router.use("/ai", aiRoutes);
router.use("/notifications", notificationRouter);
router.use("/admin", adminRouter);
router.use("/public", publicRouter);

export default router;
