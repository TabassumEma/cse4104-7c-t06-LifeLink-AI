import { parseBloodRequestText } from "../services/aiService.js";
import ApiError from "../utils/ApiError.js";

const MAX_TEXT = 1000;

export const parseRequestController = async (req, res) => {
  const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";

  // ১. Empty / Invalid input ভ্যালিডেশন
  if (text.length < 5 || text.length > MAX_TEXT) {
    const message = text.length > MAX_TEXT
      ? `লেখাটি সর্বোচ্চ ${MAX_TEXT} অক্ষরের হতে পারবে।`
      : "অনুগ্রহ করে রক্তের চাহিদার বিবরণসহ কমপক্ষে ৫ অক্ষরের টেক্সট দিন।";
    throw new ApiError(400, message, [{ field: "text", message }], "INVALID_INPUT");
  }

  // ২. Ema-র parsing function (timeout, validation আর ai_logs সহ)
  const { data, error, latency_ms } = await parseBloodRequestText(text, req.user.user_id);

  // ৩. যেকোনো এররেও অ্যাপ বন্ধ না হয়ে graceful fallback রেসপন্স দেবে
  if (error) {
    return res.json({
      success: true,
      match_method: "fallback",
      ai_parsed: false,
      error_type: error.type,
      latency_ms,
      message: `${error.message} আপনি চাইলে ম্যানুয়ালি ফর্ম পূরণ করে চালিয়ে যেতে পারেন।`,
      data: { raw_text: text },
    });
  }

  // ৪. সফল রেসপন্স
  res.json({ success: true, match_method: "ai", ai_parsed: true, latency_ms, data: { ...data, raw_text: text } });
};
