import { GoogleGenAI } from "@google/genai";
import { aiConfig } from "./config.js";
import { cleanJsonText } from "./outputValidation.js";

export class AIError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "AIError";
    this.code = code;
  }
}

let client;
let clientKey;
function getClient() {
  if (!aiConfig.apiKey) throw new AIError("AI_NOT_CONFIGURED", "GEMINI_API_KEY is not set");
  if (clientKey !== aiConfig.apiKey) {
    client = new GoogleGenAI({ apiKey: aiConfig.apiKey });
    clientKey = aiConfig.apiKey;
  }
  return client;
}

// Sends one prompt and returns the parsed JSON answer. Throws on any problem:
// the services decide what the fallback is, so nothing here can stop the app.
export async function generateJson({ system, user, schema, temperature = 0 }) {
  const signal = AbortSignal.timeout(aiConfig.timeoutMs); // really cancels the HTTP call
  let response;
  try {
    response = await getClient().models.generateContent({
      model: aiConfig.model,
      contents: user,
      config: {
        systemInstruction: system,
        responseMimeType: "application/json",
        responseJsonSchema: schema,
        temperature,
        abortSignal: signal,
        // "Model is overloaded" errors usually pass quickly: retry after 0.5 s and 1 s. 429 is not retried, to save quota.
        httpOptions: { retryOptions: { attempts: 3, initialDelay: 0.5, jitter: 0, httpStatusCodes: [500, 502, 503, 504] } },
      },
    });
  } catch (err) {
    // The SDK may wrap the abort in another error, so ask the signal whether it was a timeout
    if (signal.aborted) throw new AIError("ETIMEDOUT", `Gemini did not answer within ${aiConfig.timeoutMs} ms`);
    throw err;
  }

  const finish = response.candidates?.[0]?.finishReason;
  const text = cleanJsonText(response.text);
  if (!text) throw new AIError("EMPTY_RESPONSE", `Gemini returned no text (${finish || response.promptFeedback?.blockReason || "unknown reason"})`);
  try {
    return JSON.parse(text);
  } catch {
    throw new AIError("INVALID_RESPONSE", `Gemini did not return valid JSON (${finish || "unknown reason"})`);
  }
}
