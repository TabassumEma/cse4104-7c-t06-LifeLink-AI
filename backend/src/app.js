import express from "express";
import cors from "cors";
import helmet from "helmet";
import aiRoutes from "./routes/aiRoutes.js";

const app = express();
app.use(helmet());
const allowedOrigins = [
  process.env.CLIENT_URL,
  "http://localhost:5173",
  "http://localhost:3000",
].filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
app.use(express.json());

// Health check – used to confirm the setup works
app.get("/api/v1/health", (req, res) => {
  res.json({ success: true, data: { service: "LifeLink AI API", status: "ok" } });
});

// Routes
app.use("/api/v1/ai", aiRoutes);


// Routes are added in Week 06: auth, users, donors, hospitals, requests,
// responses, donations, notifications, ai, admin, public

export default app;
