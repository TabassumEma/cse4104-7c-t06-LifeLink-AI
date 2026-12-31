// Every way Gemini can fail, simulated at the network level (no real calls, no quota used)
import { afterEach, describe, expect, test } from "@jest/globals";

process.env.GEMINI_API_KEY = "test-key";
process.env.AI_TIMEOUT_MS = "2500";
process.env.DATABASE_URL ||= "postgresql://test:test@localhost:5432/test";
process.env.JWT_SECRET ||= "x".repeat(40);

const { parseRequestText } = await import("../src/ai/parseRequest.js");
const { rankDonorsWithAI } = await import("../src/ai/rankDonors.js");
const { classifyAIError, withTimeout } = await import("../src/utils/aiHelpers.js");
const { mergeRanking } = await import("../src/services/matchingService.js");

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

const reply = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const gemini = (text) => async () => reply({ candidates: [{ content: { role: "model", parts: [{ text }] }, finishReason: "STOP" }] });
const failure = (promise) => promise.then(() => "NO ERROR", (err) => classifyAIError(err).type);

const request = { blood_group: "O+", units_needed: 1, urgency: "urgent", needed_by: new Date(Date.now() + 36e5).toISOString() };
const donors = [
  { donor_id: 11, user_id: 1, full_name: "Secret Name", phone: "01712345678", latitude: 22.8, longitude: 89.5, area: "Boyra", blood_group: "O+", distance_km: 2, response_rate: 80, total_donations: 4, score: 80, reason: "rule" },
  { donor_id: 12, user_id: 2, full_name: "Other Name", blood_group: "O-", distance_km: 5, response_rate: 50, total_donations: 1, score: 60, reason: "rule" },
];

describe("AI failures are recognised", () => {
  test.each([
    ["rate limit (429)", async () => reply({ error: { code: 429, message: "quota" } }, 429), "RATE_LIMIT"],
    ["server error (503)", async () => reply({ error: { code: 503, message: "overloaded" } }, 503), "AI_ERROR"],
    ["wrong API key (400)", async () => reply({ error: { code: 400, message: "API key not valid" } }, 400), "AI_ERROR"],
    ["network failure", async () => { throw Object.assign(new TypeError("fetch failed"), { cause: { code: "ENOTFOUND" } }); }, "NETWORK_ERROR"],
    ["empty response", gemini(""), "EMPTY_RESPONSE"],
    ["text instead of JSON", gemini("Sorry, I cannot do that."), "EMPTY_RESPONSE"],
    ["broken JSON", gemini('{"blood_group": "O+", '), "INVALID_RESPONSE"],
    ["nothing useful found", gemini('{"blood_group": null, "units": null}'), "NOTHING_FOUND"],
  ])("%s", async (_name, fakeFetch, type) => {
    globalThis.fetch = fakeFetch;
    expect(await failure(parseRequestText("2 bag O+ lagbe"))).toBe(type);
  });

  test("an overloaded model (503) is retried, a rate limit (429) is not", async () => {
    let calls = 0;
    globalThis.fetch = async () => (++calls === 1 ? reply({ error: { code: 503 } }, 503) : gemini('{"blood_group":"O+","units":2}')());
    expect((await parseRequestText("2 bag O+ lagbe")).blood_group).toBe("O+");
    expect(calls).toBe(2);
    calls = 0;
    globalThis.fetch = async () => { calls++; return reply({ error: { code: 429 } }, 429); };
    expect(await failure(parseRequestText("2 bag O+ lagbe"))).toBe("RATE_LIMIT");
    expect(calls).toBe(1);
  });

  test("a slow answer is cancelled at the time limit", async () => {
    let cancelled = false;
    globalThis.fetch = (_url, { signal }) => new Promise((_, reject) => {
      signal.addEventListener("abort", () => { cancelled = true; reject(signal.reason); });
    });
    const started = Date.now();
    expect(await failure(parseRequestText("2 bag O+ lagbe"))).toBe("TIMEOUT");
    expect(cancelled).toBe(true);
    expect(Date.now() - started).toBeLessThan(4000);
  });

  test("withTimeout stops waiting for a promise that never ends", async () => {
    expect(await failure(withTimeout(new Promise(() => {}), 50))).toBe("TIMEOUT");
  });

  test("a missing API key", async () => {
    process.env.GEMINI_API_KEY = "";
    expect(await failure(parseRequestText("2 bag O+ lagbe"))).toBe("AI_NOT_CONFIGURED");
    process.env.GEMINI_API_KEY = "test-key";
  });
});

describe("AI donor ranking", () => {
  test("sends no name, phone, area, coordinates or database id", async () => {
    let sent = "";
    globalThis.fetch = async (_url, init) => { sent = init.body; return gemini('{"ranking":[{"donor":"D1","score":90,"reason":"Near"}]}')(); };
    await rankDonorsWithAI(request, donors);
    expect(sent).toContain("D2");
    for (const secret of ["Secret Name", "01712345678", "22.8", "89.5", "Boyra", "donor_id", "user_id"]) expect(sent).not.toContain(secret);
  });

  test("an answer with only unknown donors is rejected", async () => {
    globalThis.fetch = gemini('{"ranking":[{"donor":"D99","score":90,"reason":"Near"}]}');
    expect(await failure(rankDonorsWithAI(request, donors))).toBe("INVALID_RESPONSE");
  });

  test("AI order replaces the rule order", async () => {
    globalThis.fetch = gemini('```json\n{"ranking":[{"donor":"D2","score":90,"reason":"Better"},{"donor":"D1","score":70,"reason":"Good"}]}\n```');
    const merged = mergeRanking(donors, await rankDonorsWithAI(request, donors));
    expect(merged.map((d) => [d.donor_id, d.rank, d.score, d.match_method])).toEqual([[12, 1, 90, "ai"], [11, 2, 70, "ai"]]);
  });

  test("a donor the AI left out stays at the end", () => {
    const merged = mergeRanking(donors, [{ ...donors[1], score: 40, reason: "Good" }]);
    expect(merged.map((d) => [d.donor_id, d.rank, d.score, d.match_method])).toEqual([[12, 1, 40, "ai"], [11, 2, 40, "fallback"]]);
  });

  test("without AI the rule-based order is used", () => {
    expect(mergeRanking(donors, null).map((d) => [d.donor_id, d.rank, d.score, d.match_method])).toEqual([[11, 1, 80, "fallback"], [12, 2, 60, "fallback"]]);
  });
});
