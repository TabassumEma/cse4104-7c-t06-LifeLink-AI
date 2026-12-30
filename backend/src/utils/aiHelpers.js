/**
 * নির্দিষ্ট সময়ের মধ্যে (default 10s) promise শেষ না হলে timeout error ছুঁড়বে।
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

/**
 * Gemini/AI এরর ক্লাসিফাই করে নিরাপদ মেসেজ ও স্ট্যাটাস কোড দেয়।
 */
export const classifyAIError = (error) => {
    const status = error?.status || error?.response?.status;
    const code = error?.code;

    if (code === "ETIMEDOUT" || code === "ECONNABORTED") {
        return { type: "TIMEOUT", status: 504, message: "AI সার্ভিস রেসপন্স করতে বেশি সময় নিয়েছে (timeout)।" };
    }
    if (status === 429 || error?.message?.includes("429") || error?.message?.toLowerCase().includes("quota")) {
        return { type: "RATE_LIMIT", status: 429, message: "AI কোটা/রেট লিমিট শেষ হয়েছে। একটু পর আবার চেষ্টা করুন।" };
    }
    if (code === "ENOTFOUND" || code === "ECONNREFUSED" || code === "ERR_NETWORK") {
        return { type: "NETWORK_ERROR", status: 503, message: "AI সার্ভিসের সাথে নেটওয়ার্ক সংযোগ পাওয়া যায়নি।" };
    }
    return { type: "AI_ERROR", status: 502, message: "AI সার্ভিস সাময়িকভাবে অনুপলব্ধ।" };
};