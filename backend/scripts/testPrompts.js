// Compares the prompt variations in ai/prompts on the cases in ai/tests/cases.json (real Gemini calls).
// The free Gemini tier allows few calls per minute, so run it in parts; each part updates results.json:
//   npm run ai:test -- parse v1   (10 calls, then v2 and v3)
//   npm run ai:test -- rank       (9 calls, all versions)
import "dotenv/config";
import fs from "node:fs";
import { aiConfig } from "../src/ai/config.js";
import { parseRequestText } from "../src/ai/parseRequest.js";
import { rankDonorsWithAI } from "../src/ai/rankDonors.js";

const dir = new URL("../../ai/tests/", import.meta.url);
const cases = JSON.parse(fs.readFileSync(new URL("cases.json", dir), "utf8"));
const now = new Date(cases.now);
const args = process.argv.slice(2);
const features = ["parse", "rank"].filter((f) => !args.some((a) => ["parse", "rank"].includes(a)) || args.includes(f));
const versions = ["v1", "v2", "v3"].filter((v) => !args.some((a) => /^v\d$/.test(a)) || args.includes(v));

const same = (key, got, want) =>
  Array.isArray(want) ? want.includes(got)
    : key === "needed_by" && want ? got !== null && new Date(got).getTime() === new Date(want).getTime()
      : got === want;

async function runParse(c, version) {
  let out = null;
  try {
    out = await parseRequestText(c.text, { hospitals: cases.hospitals, now, version });
  } catch (err) {
    if (err.code !== "NOTHING_FOUND") throw err;
  }
  if (c.expect === null) return { passed: out === null ? 1 : 0, total: 1, wrong: out ? ["should find nothing"] : [], output: out };
  const keys = Object.keys(c.expect);
  const wrong = keys.filter((k) => !same(k, out?.[k] ?? null, c.expect[k])).map((k) => `${k}: ${JSON.stringify(out?.[k] ?? null)}`);
  return { passed: keys.length - wrong.length, total: keys.length, wrong, output: out };
}

async function runRank(c, version) {
  const out = await rankDonorsWithAI(c.request, c.candidates, { now, version });
  const facts = new Set(JSON.stringify([c.request, c.candidates]).match(/\d+(\.\d+)?/g).map(Number));
  facts.add(Math.round((new Date(c.request.needed_by) - now) / 3600e3));
  const checks = {
    "every donor returned": out.length === c.candidates.length,
    "right donor first": out[0].id === c.best,
    "different scores": new Set(out.map((d) => d.score)).size === out.length,
    "reasons at most 20 words": out.every((d) => d.reason.split(/\s+/).length <= 20),
    "reasons use only real numbers": out.every((d) => (d.reason.match(/\d+(\.\d+)?/g) || []).every((n) => facts.has(Number(n)))),
    "reasons give a number": out.every((d) => /\d/.test(d.reason) || (d.distance_km === null || d.total_donations === 0)),
    "no internal donor code": out.every((d) => !/\bD\d+\b/.test(d.reason)),
  };
  const wrong = Object.keys(checks).filter((k) => !checks[k]);
  return { passed: Object.keys(checks).length - wrong.length, total: Object.keys(checks).length, wrong, output: out.map(({ id, score, reason }) => ({ id, score, reason })) };
}

const jobs = features.flatMap((f) => versions.flatMap((version) => cases[f].map((c) => ({ feature: f, version, c }))));
const results = [];
async function worker() {
  for (let job = jobs.shift(); job; job = jobs.shift()) {
    const run = job.feature === "parse" ? runParse : runRank;
    for (let attempt = 1; ; attempt++) {
      const started = Date.now();
      try {
        const r = await run(job.c, job.version);
        results.push({ feature: job.feature, version: job.version, case: job.c.name, ms: Date.now() - started, ...r });
        break;
      } catch (err) {
        if ([429, 503].includes(err.status) && attempt < 4) { await new Promise((ok) => setTimeout(ok, 15000)); continue; }
        results.push({ feature: job.feature, version: job.version, case: job.c.name, ms: 0, passed: 0, total: 0, wrong: [], error: `${err.code ?? err.status ?? err.name}: ${err.message.slice(0, 120)}` });
        break;
      }
    }
  }
}
await Promise.all(Array.from({ length: 4 }, worker));

// Keep the saved results of the parts that were not run now
const file = new URL("results.json", dir);
const saved = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")).results : [];
const all = [...saved.filter((r) => !(features.includes(r.feature) && versions.includes(r.version))), ...results]
  .sort((a, b) => `${a.feature}${a.version}`.localeCompare(`${b.feature}${b.version}`));

const summary = [...new Set(all.map((r) => `${r.feature} ${r.version}`))].map((key) => {
  const rows = all.filter((r) => `${r.feature} ${r.version}` === key);
  const sum = (k) => rows.reduce((n, r) => n + r[k], 0);
  const [feature, version] = key.split(" ");
  return {
    feature, version, checks: `${sum("passed")}/${sum("total")}`,
    accuracy: `${Math.round((100 * sum("passed")) / (sum("total") || 1))}%`,
    fully_correct_cases: `${rows.filter((r) => !r.error && !r.wrong.length).length}/${rows.length}`,
    avg_ms: Math.round(sum("ms") / rows.length), call_errors: rows.filter((r) => r.error).length,
  };
});
console.table(summary);
for (const r of results.filter((x) => x.wrong.length || x.error)) console.log(`${r.feature} ${r.version} | ${r.case} | ${r.error || r.wrong.join("; ")}`);
fs.writeFileSync(file, `${JSON.stringify({ run_at: new Date().toISOString(), model: aiConfig.model, summary, results: all }, null, 2)}\n`);
