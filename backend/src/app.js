import express from "express";
import cors from "cors";
import helmet from "helmet";

const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.use(express.json());

// Health check – used to confirm the setup works
app.get("/api/v1/health", (req, res) => {
  res.json({ success: true, data: { service: "LifeLink AI API", status: "ok" } });
});

// Routes are added in Week 06: auth, users, donors, hospitals, requests,
// responses, donations, notifications, ai, admin, public

export default app;
