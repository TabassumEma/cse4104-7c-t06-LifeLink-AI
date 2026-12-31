// Starts the API on port 5001 without a Gemini key, to test the fallback. Usage: npm run start:ai-off
process.env.GEMINI_API_KEY = "";
process.env.PORT = process.env.AI_OFF_PORT || "5001";
await import("../src/server.js");
