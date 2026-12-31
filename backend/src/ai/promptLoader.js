import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PROMPT_VERSION } from "./config.js";

// Prompts live in <repo>/ai/prompts/<feature>/ so they can be read and improved without touching code.
// A missing file only makes the AI call fail, and the caller then uses its fallback.
const PROMPT_DIR = process.env.AI_PROMPTS_DIR
  || path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../ai/prompts");

const cache = new Map();
function read(feature, file) {
  const key = `${feature}/${file}`;
  if (!cache.has(key)) cache.set(key, fs.readFileSync(path.join(PROMPT_DIR, feature, file), "utf8").trim());
  return cache.get(key);
}

// Fills {{name}} placeholders in one pass, so text typed by a user is never treated as a placeholder.
export const fillTemplate = (template, values) =>
  template.replace(/\{\{(\w+)\}\}/g, (match, name) => (name in values ? String(values[name]) : match));

export function loadPrompt(feature, values, version = PROMPT_VERSION[feature]) {
  return { system: read(feature, `system.${version}.md`), user: fillTemplate(read(feature, "user.md"), values) };
}
