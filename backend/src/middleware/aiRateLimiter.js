import { rateLimit } from "express-rate-limit";

// Protects the free Gemini quota. Runs after authenticate, so the limit is per user, not per network.
export const aiRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: Number(process.env.AI_RATE_LIMIT) || 10,
  keyGenerator: (req) => String(req.user.user_id),
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: "AI_RATE_LIMITED",
      message: "অনেক বেশি AI রিকোয়েস্ট পাঠানো হয়েছে। অনুগ্রহ করে ১ মিনিট পর আবার চেষ্টা করুন।",
    },
  },
});
