// এমার তৈরি করা parser ফাংশনটি import করুন (পাথ/নাম প্রয়োজনমতো বদলে নিন)
import { parseBloodRequestText } from "../services/aiService.js";
import { withTimeout, classifyAIError } from "../utils/aiHelpers.js";

export const parseRequestController = async (req, res) => {
  const startedAt = Date.now();
  const { text } = req.body;

  // ১. Empty / Invalid input ভ্যালিডেশন
  if (!text || typeof text !== "string" || text.trim().length < 5) {
    return res.status(400).json({
      success: false,
      error: "INVALID_INPUT",
      message: "অনুগ্রহ করে রক্তের চাহিদার বিবরণসহ কমপক্ষে ৫ অক্ষরের টেক্সট দিন।",
    });
  }

  try {
    // ২. ১০ সেকেন্ডের timeout সহ এমার parsing function কল
    const aiResult = await withTimeout(parseBloodRequestText(text.trim()), 10000);

    // ৩. AI আউটপুট ভ্যালিডেশন (empty বা invalid object হলে fallback)
    if (!aiResult || typeof aiResult !== "object" || Object.keys(aiResult).length === 0) {
      return res.status(200).json({
        success: true,
        match_method: "fallback",
        ai_parsed: false,
        latency_ms: Date.now() - startedAt,
        message: "AI থেকে সঠিক ডেটা পাওয়া যায়নি। অনুগ্রহ করে ম্যানুয়ালি ফর্মটি পূরণ করুন।",
        data: { raw_text: text.trim() },
      });
    }

    // ৪. সফল রেসপন্স
    return res.status(200).json({
      success: true,
      match_method: "ai",
      ai_parsed: true,
      latency_ms: Date.now() - startedAt,
      data: {
        ...aiResult,
        raw_text: text.trim(),
      },
    });
  } catch (error) {
    const info = classifyAIError(error);
    console.error(`[AI parse-request] ${info.type}:`, error.message);

    // ৫. যেকোনো এররেও অ্যাপ বন্ধ না হয়ে graceful fallback রেসপন্স দেবে
    return res.status(200).json({
      success: true,
      match_method: "fallback",
      ai_parsed: false,
      error_type: info.type,
      latency_ms: Date.now() - startedAt,
      message: `${info.message} আপনি চাইলে ম্যানুয়ালি ফর্ম পূরণ করে চালিয়ে যেতে পারেন।`,
      data: { raw_text: text.trim() },
    });
  }
};