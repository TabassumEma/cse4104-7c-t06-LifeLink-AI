// AI settings, all from .env. The model can be changed without touching the code.
export const aiConfig = {
  get apiKey() { return process.env.GEMINI_API_KEY?.trim() || ""; },
  get model() { return process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite"; },
  get timeoutMs() { return Number(process.env.AI_TIMEOUT_MS) || 10000; },
};
export const PROMPT_VERSION = { "parse-request": "v3", "rank-donors": "v3" };
