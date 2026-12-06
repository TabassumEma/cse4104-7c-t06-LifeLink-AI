import rateLimit from "express-rate-limit";

const json = (message) => ({ success: false, error: { code: "TOO_MANY_REQUESTS", message } });

// Slows down password guessing on login / register / reset
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.AUTH_RATE_LIMIT) || 50,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: json("Too many attempts, please try again in 15 minutes"),
});

export const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 300,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: json("Too many requests, please slow down"),
});
