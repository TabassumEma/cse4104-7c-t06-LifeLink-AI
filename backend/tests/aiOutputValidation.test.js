import { cleanJsonText, validateParsedRequest, validateRanking } from "../src/ai/outputValidation.js";
import { fillTemplate, loadPrompt } from "../src/ai/promptLoader.js";

const now = new Date("2026-12-31T14:00:00+06:00");
const hospitals = [{ hospital_id: 7, name: "Khulna Medical College Hospital" }];
const good = { patient_name: "Abdul Malek", blood_group: "B+", units: 2, hospital_id: 7, hospital: "KMCH", urgency: "urgent", needed_by: "2026-12-31T21:00:00+06:00", contact_phone: "01712345678", notes: null };
const parse = (change) => validateParsedRequest({ ...good, ...change }, { hospitals, now });

describe("cleanJsonText", () => {
  test("removes ```json fences and extra text", () => {
    expect(JSON.parse(cleanJsonText('Here it is:\n```json\n{"a":1}\n```\nDone'))).toEqual({ a: 1 });
    expect(JSON.parse(cleanJsonText("```\n[1,2]\n```"))).toEqual([1, 2]);
  });
  test("empty or non-JSON text gives an empty string", () => {
    for (const v of ["", null, undefined, "sorry, I cannot help"]) expect(cleanJsonText(v)).toBe("");
  });
});

describe("validateParsedRequest", () => {
  test("a complete answer has nothing missing and uses the listed hospital name", () => {
    const r = parse({});
    expect(r.missing).toEqual([]);
    expect(r.hospital).toBe("Khulna Medical College Hospital");
    expect(r.needed_by).toBe("2026-12-31T15:00:00.000Z");
  });
  test("wrong values become null and are listed as missing", () => {
    const r = parse({ blood_group: "C+", units: 50, urgency: "asap", needed_by: "2020-01-01T10:00:00+06:00", contact_phone: "12345", hospital_id: 999 });
    expect(r).toMatchObject({ blood_group: null, units: null, urgency: null, needed_by: null, contact_phone: null, hospital_id: null, hospital: "KMCH" });
    expect(r.missing).toEqual(["blood_group", "units", "hospital", "urgency", "needed_by", "contact_phone"]);
  });
  test("units must be a whole number from 1 to 10", () => {
    for (const units of [0, -1, 2.5, 11, null, true, "two", []]) expect(parse({ units }).units).toBeNull();
  });
  test("normalises Bangla digits, +880 and time without an offset", () => {
    expect(parse({ contact_phone: "০১৭১২-৩৪৫৬৭৮" }).contact_phone).toBe("01712345678");
    expect(parse({ contact_phone: "+880 1712 345678" }).contact_phone).toBe("01712345678");
    expect(parse({ needed_by: "2026-12-31T21:00:00" }).needed_by).toBe("2026-12-31T15:00:00.000Z");
  });
  test("removes markdown and the word null from text", () => {
    expect(parse({ patient_name: "**Abdul  Malek**", notes: "null" })).toMatchObject({ patient_name: "Abdul Malek", notes: null });
  });
  test("empty or malformed answers return null", () => {
    for (const v of [null, undefined, [], "text", {}, { urgency: "urgent" }]) expect(validateParsedRequest(v, { hospitals, now })).toBeNull();
  });
});

describe("validateRanking", () => {
  const item = (donor, score, reason = "Close to the hospital") => ({ donor, score, reason });
  test("drops unknown and duplicate donors, bad scores and empty reasons", () => {
    const r = validateRanking({ ranking: [
      item("D1", 60), item("D1", 99), item("D9", 90), item("D2", 120), item("D3", 80, " "), item("D4", 85), item("D5", "70"), null,
    ] }, ["D1", "D2", "D3", "D4", "D5"]);
    expect(r.map((d) => d.donor)).toEqual(["D4", "D1"]);
  });
  test("a malformed answer gives an empty list", () => {
    for (const v of [null, {}, { ranking: "x" }, "text"]) expect(validateRanking(v, ["D1"])).toEqual([]);
  });
});

describe("prompts", () => {
  test("user text is never treated as a placeholder", () => {
    expect(fillTemplate("{{a}} {{b}}", { a: "{{b}} $&", b: "x" })).toBe("{{b}} $& x");
  });
  test("both features load with every placeholder filled", () => {
    const p = loadPrompt("parse-request", { current_time: "T", hospitals: "H", message: "M" });
    const r = loadPrompt("rank-donors", { request: "R", donors: "D" });
    for (const x of [p, r]) { expect(x.system.length).toBeGreaterThan(200); expect(x.user).not.toMatch(/\{\{/); }
  });
});
