import { useState } from "react";
import { AlertTriangle, CheckCircle2, Info, Loader2, Sparkles } from "lucide-react";
import Card from "../common/Card.jsx";
import Button from "../common/Button.jsx";
import { parseBloodRequestText } from "../../services/aiService.js";

const MAX_AI_CHARS = 500;

/**
 * "নিজের ভাষায় লিখুন" box. onParsed(parsed, text) puts the values in the form and returns
 * { filled: [{ label, value }], missing: [label] } for the summary. It never submits anything.
 */
export default function AiRequestAssistant({ onParsed }) {
  const [text, setText] = useState("");
  const [status, setStatus] = useState("idle"); // idle | loading | success | error
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const handleParse = async () => {
    const trimmed = text.trim();
    if (trimmed.length < 5) {
      setStatus("error");
      setError("অনুগ্রহ করে রক্তের প্রয়োজনীয় তথ্য লিখুন (Please describe the request first).");
      return;
    }
    setStatus("loading");
    setError("");
    try {
      const { parsed, elapsedSec } = await parseBloodRequestText(trimmed);
      setResult({ elapsedSec, ...onParsed(parsed, trimmed) });
      setStatus("success");
    } catch (err) {
      setStatus("error");
      setError(err.message || "AI এখন পাওয়া যাচ্ছে না। অনুগ্রহ করে নিজে ফর্ম পূরণ করুন।");
    }
  };

  return (
    <Card className="border-violet-200">
      <div className="flex items-center gap-2.5">
        <span className="w-9 h-9 rounded-lg bg-ai text-white flex items-center justify-center shrink-0">
          <Sparkles size={18} />
        </span>
        <div>
          <h2 className="text-[15px] font-bold text-ink">AI Request Assistant</h2>
          <p className="text-xs text-ai font-medium">Powered by Google Gemini</p>
        </div>
      </div>

      <label htmlFor="ai-free-text" className="block mt-4 mb-1.5 text-xs font-semibold text-ink">
        নিজের ভাষায় লিখুন
      </label>
      <textarea
        id="ai-free-text"
        rows={5}
        maxLength={MAX_AI_CHARS}
        value={text}
        disabled={status === "loading"}
        onChange={(e) => {
          setText(e.target.value);
          if (status === "error") setStatus("idle");
        }}
        placeholder="যেমন: আজ রাতে খুলনা মেডিকেল কলেজে জরুরি ২ ব্যাগ B+ রক্ত লাগবে। রোগী: আব্দুল মালেক, ফোন 01712345678"
        className="w-full rounded-lg border border-violet-200 bg-violet-50/30 p-3 text-sm text-ink placeholder:text-slate-400 focus:outline-none focus:border-ai focus:ring-2 focus:ring-violet-200"
      />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-slate-500">
          {text.length} / {MAX_AI_CHARS}
        </span>
        <Button variant="ai" size="sm" loading={status === "loading"} onClick={handleParse} leftIcon={<Sparkles size={15} />}>
          AI দিয়ে পূরণ করুন
        </Button>
      </div>

      <div aria-live="polite">
        {status === "loading" && (
          <div className="mt-4 rounded-lg border border-violet-200 bg-violet-50 px-3.5 py-3 flex items-center gap-2.5 text-xs font-semibold text-ai">
            <Loader2 size={16} className="animate-spin shrink-0" /> AI বিশ্লেষণ করছে...
          </div>
        )}

        {status === "error" && (
          <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-3 flex items-start gap-2.5 text-xs text-amber-900">
            <AlertTriangle size={16} className="text-warning shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">You can still fill the form manually</p>
              <p className="mt-0.5">{error}</p>
            </div>
          </div>
        )}

        {status === "success" && result && (
          <div className="mt-4 rounded-xl border border-green-200 bg-green-50/70 p-3.5">
            <p className="flex items-center gap-2 text-xs font-bold text-success">
              <CheckCircle2 size={15} /> AI filled {result.filled.length} field{result.filled.length === 1 ? "" : "s"} in{" "}
              {result.elapsedSec} s
            </p>
            <ul className="mt-2.5 space-y-1.5 text-xs">
              {result.filled.map((f) => (
                <li key={f.label} className="flex justify-between gap-3">
                  <span className="text-slate-600 shrink-0">{f.label}</span>
                  <span className="font-semibold text-ink text-right break-words min-w-0">{f.value}</span>
                </li>
              ))}
              {result.missing.map((label) => (
                <li key={label} className="flex justify-between gap-3 text-warning">
                  <span className="inline-flex items-center gap-1.5">
                    <AlertTriangle size={12} /> {label}
                  </span>
                  <span className="font-semibold">Please add</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <p className="mt-4 flex items-start gap-2 text-xs text-slate-500">
        <Info size={14} className="shrink-0 mt-0.5 text-slate-400" />
        Your text is sent to Google Gemini. AI never posts a request by itself: check every field before you submit.
      </p>
    </Card>
  );
}
