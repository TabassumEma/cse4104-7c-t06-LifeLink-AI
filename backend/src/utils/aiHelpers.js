/**
 * নির্দিষ্ট সময়ের মধ্যে (default 10s) promise শেষ না হলে timeout error ছুঁড়বে।
 */
export const withTimeout = (promise, ms = 10000) => {
  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const err = new Error(`AI request timed out after ${ms}ms`);
      err.code = "ETIMEDOUT";
      reject(err);
    }, ms);
  });

  return Promise.race([promise, timeoutPromise]).finally(() => clearTimeout(timer));
};

const NETWORK_CODES = ["ENOTFOUND", "ECONNREFUSED", "ECONNRESET", "EAI_AGAIN", "ENETUNREACH", "ERR_NETWORK", "UND_ERR_SOCKET"];
const TIMEOUT_CODES = ["ETIMEDOUT", "ECONNABORTED", "UND_ERR_CONNECT_TIMEOUT"];

/**
 * Gemini/AI এরর ক্লাসিফাই করে নিরাপদ মেসেজ দেয়। মূল error শুধু server log আর ai_logs-এ থাকে।
 */
export const classifyAIError = (error) => {
  const status = error?.status || error?.response?.status;
  const code = error?.code || error?.cause?.code; // fetch() hides the network code in error.cause

  if (TIMEOUT_CODES.includes(code) || ["TimeoutError", "AbortError"].includes(error?.name)) {
    return { type: "TIMEOUT", message: "AI সার্ভিস রেসপন্স করতে বেশি সময় নিয়েছে।" };
  }
  if (status === 429) {
    return { type: "RATE_LIMIT", message: "AI কোটা/রেট লিমিট শেষ হয়েছে। একটু পর আবার চেষ্টা করুন।" };
  }
  if (NETWORK_CODES.includes(code) || error?.message?.includes("fetch failed")) {
    return { type: "NETWORK_ERROR", message: "AI সার্ভিসের সাথে নেটওয়ার্ক সংযোগ পাওয়া যায়নি।" };
  }
  if (code === "NOTHING_FOUND") {
    return { type: "NOTHING_FOUND", message: "এই লেখায় রক্তের প্রয়োজনের কোনো তথ্য পাওয়া যায়নি। আরেকটু বিস্তারিত লিখুন।" };
  }
  if (code === "EMPTY_RESPONSE" || code === "INVALID_RESPONSE") {
    return { type: code, message: "AI থেকে সঠিক তথ্য পাওয়া যায়নি।" };
  }
  return { type: code === "AI_NOT_CONFIGURED" ? code : "AI_ERROR", message: "AI সার্ভিস এখন পাওয়া যাচ্ছে না।" };
};
