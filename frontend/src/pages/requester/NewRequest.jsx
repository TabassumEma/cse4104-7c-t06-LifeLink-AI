import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Sparkles,
  User,
  Droplet,
  Building2,
  Clock,
  Phone,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
} from "lucide-react";
import Spinner from "../../components/ui/Spinner";
import { useToast } from "../../components/ui/Toast";
import { hospitals } from "../../data/hospitals";
import { now } from "../../utils/clock";
import { parseRequestText, toLocalInput } from "../../utils/aiRequestParser";
import { addMyRequest, getDraft, saveDraft, clearDraft } from "../../utils/myRequestStore";
import { addRequesterNotification } from "../../utils/requesterNotificationStore";

const bloodGroups = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"];
const urgencies = [
  { value: "Normal", color: "text-slate-800" },
  { value: "Urgent", color: "text-warning" },
  { value: "Critical", color: "text-brand" },
];

const emptyForm = {
  patientName: "",
  bloodGroup: "",
  units: 1,
  urgency: "",
  hospitalId: "",
  neededBy: "",
  phone: "",
  notes: "",
};

// rows of the "AI filled N fields" summary
const summaryRows = [
  ["patientName", "Patient name"],
  ["bloodGroup", "Blood group"],
  ["units", "Units"],
  ["hospitalId", "Hospital"],
  ["urgency", "Urgency"],
  ["neededBy", "Needed by"],
  ["phone", "Contact phone"],
];

function describeTime(value) {
  const d = new Date(value);
  const base = now();
  const tomorrow = new Date(base.getTime() + 86400000);
  const time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  if (d.toDateString() === base.toDateString()) return `Today, ${time}`;
  if (d.toDateString() === tomorrow.toDateString()) return `Tomorrow, ${time}`;
  return `${d.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}, ${time}`;
}

function AiTag() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-semibold text-ai">
      <Sparkles size={10} /> AI
    </span>
  );
}

function Field({ label, error, ai, extra, children }) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <label className="text-sm font-medium">{label}</label>
        {ai && <AiTag />}
        {extra}
      </div>
      {children}
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  );
}

export default function NewRequest() {
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState(() => getDraft() || emptyForm);
  const [errors, setErrors] = useState({});
  const [posting, setPosting] = useState(false);

  const [aiText, setAiText] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  const [aiResult, setAiResult] = useState(null); // { found, values, seconds }
  const [aiFields, setAiFields] = useState([]); // fields still marked "AI"

  const update = (name, value) => {
    setForm({ ...form, [name]: value });
    setAiFields(aiFields.filter((k) => k !== name)); // the user checked/changed it
    if (errors[name]) setErrors({ ...errors, [name]: undefined });
  };

  const handleFill = () => {
    setAiError("");
    setAiResult(null);
    if (aiText.trim().length < 10) {
      setAiError("Please write a little more about the request (at least 10 characters).");
      return;
    }
    setAiLoading(true);
    const started = Date.now();
    // TODO: backend তৈরি হলে এখানে axios দিয়ে POST /ai/parse-request call হবে (Gemini)
    setTimeout(() => {
      const { values, found } = parseRequestText(aiText);
      if (found.length === 0) {
        setAiError(
          "The AI could not find any request details in this message. Please fill the form by hand."
        );
      } else {
        setForm((f) => ({ ...f, ...values }));
        setAiFields(found);
        setAiResult({ found, values, seconds: ((Date.now() - started) / 1000).toFixed(1) });
        setErrors({});
      }
      setAiLoading(false);
    }, 1200);
  };

  const validate = () => {
    const err = {};
    const units = Number(form.units);
    if (form.patientName.trim().length < 3) err.patientName = "Enter the patient's name.";
    if (!form.bloodGroup) err.bloodGroup = "Select the required blood group.";
    if (!Number.isInteger(units) || units < 1 || units > 10)
      err.units = "Units must be a whole number from 1 to 10.";
    if (!form.urgency) err.urgency = "Select the urgency.";
    if (!form.hospitalId) err.hospitalId = "Select the hospital.";
    if (!form.neededBy) err.neededBy = "Select when the blood is needed.";
    else if (new Date(form.neededBy) < now()) err.neededBy = "The time cannot be in the past.";
    if (!/^01[3-9]\d{8}$/.test(form.phone))
      err.phone = "Enter a valid Bangladeshi number, e.g. 01712345678.";
    if (form.notes.length > 200) err.notes = "Notes can be at most 200 characters.";
    return err;
  };

  const handleSaveDraft = () => {
    saveDraft(form);
    toast.success("Draft saved.");
  };

  const handlePost = (e) => {
    e.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) {
      toast.error("Please fix the highlighted fields.");
      return;
    }
    setPosting(true);
    const hospital = hospitals.find((h) => h.id === form.hospitalId);
    // TODO: backend তৈরি হলে এখানে axios দিয়ে POST /requests call হবে
    setTimeout(() => {
      const request = addMyRequest({
        patientName: form.patientName.trim(),
        bloodGroup: form.bloodGroup,
        hospital: hospital.name,
        district: hospital.district,
        urgency: form.urgency,
        needed: Number(form.units),
        neededBy: form.neededBy,
        phone: form.phone,
        notes: form.notes.trim(),
      });
      clearDraft();
            addRequesterNotification({
        type: "request_posted",
        title: `Request #${request.id} posted`,
        message: "LifeLink AI is finding and ranking matching donors.",
        link: `/requester/requests/${request.id}`,
      });
      toast.success(`Request #${request.id} posted. Finding donors...`);
      navigate(`/requester/requests/${request.id}`);
    }, 900);
  };

  // field look: violet when filled by AI, amber when the AI could not find the phone
  const phoneMissing = aiResult && !aiResult.found.includes("phone") && !form.phone;
  const inputClass = (name, hasError) =>
    `w-full rounded-lg border px-3 py-2 text-sm focus:outline-none ${
      hasError
        ? "border-red-400 bg-red-50"
        : aiFields.includes(name)
        ? "border-violet-300 bg-violet-50 focus:border-ai"
        : name === "phone" && phoneMissing
        ? "border-amber-400 bg-amber-50 focus:border-warning"
        : "border-slate-300 bg-white focus:border-brand"
    }`;

  const hospital = hospitals.find((h) => h.id === form.hospitalId);

  const summaryValue = (key) => {
    const v = aiResult.values[key];
    if (key === "hospitalId") return hospitals.find((h) => h.id === v)?.name;
    if (key === "units") return `${v} bag${v > 1 ? "s" : ""}`;
    if (key === "neededBy") return describeTime(v);
    return v;
  };
  const filledCount = summaryRows.filter(([key]) => aiResult?.found.includes(key)).length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-bold">New Blood Request</h1>
      <p className="text-sm text-muted">Step 1 · Describe the need</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[360px_1fr]">
        {/* ---------- left: AI Request Assistant ---------- */}
        <div className="space-y-4">
          <div className="rounded-xl border border-violet-200 bg-violet-50 p-4">
            <div className="flex items-center gap-3">
              <span className="rounded-lg bg-ai p-2 text-white">
                <Sparkles size={18} />
              </span>
              <div>
                <p className="font-semibold text-ai">AI Request Assistant</p>
                <p className="text-xs text-ai/80">Gemini AI (simulated in this prototype)</p>
              </div>
            </div>
            <p className="mt-3 text-sm text-ai/90">
              Paste or type the request in English or Banglish. AI will fill the form, and you
              check it before posting.
            </p>
            <textarea
              value={aiText}
              onChange={(e) => setAiText(e.target.value)}
              maxLength={500}
              rows={5}
              placeholder="e.g. Urgent 2 bags B+ needed at Khulna Medical College tonight. Patient: Abdul Malek"
              className="mt-3 w-full rounded-lg border border-violet-200 bg-white px-3 py-2 text-sm focus:border-ai focus:outline-none"
            />
            <div className="mt-2 flex items-center justify-between">
              <span className="text-xs text-ai">{aiText.length} / 500 characters</span>
              <button
                type="button"
                onClick={handleFill}
                disabled={aiLoading || aiText.trim().length === 0}
                className="inline-flex items-center gap-2 rounded-lg bg-ai px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60"
              >
                {aiLoading ? (
                  <Spinner size={16} label="Reading..." />
                ) : (
                  <>
                    <Sparkles size={16} /> Fill with AI
                  </>
                )}
              </button>
            </div>
            {aiError && (
              <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{aiError}</p>
            )}
          </div>

          {aiResult && (
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="flex items-center gap-2 font-semibold text-success">
                <CheckCircle2 size={18} />
                AI filled {filledCount} fields in {aiResult.seconds} s
              </p>
              <ul className="mt-3 space-y-2 text-sm">
                {summaryRows.map(([key, label]) => {
                  const ok = aiResult.found.includes(key);
                  return (
                    <li key={key} className="flex items-start justify-between gap-3">
                      <span className="flex items-center gap-2">
                        {ok ? (
                          <CheckCircle2 size={14} className="text-success" />
                        ) : (
                          <AlertTriangle size={14} className="text-warning" />
                        )}
                        {label}
                      </span>
                      <span className={`text-right font-medium ${ok ? "" : "text-warning"}`}>
                        {ok ? summaryValue(key) : "Missing – please add"}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          <p className="flex items-start gap-2 text-xs text-muted">
            <ShieldCheck size={14} className="mt-0.5 shrink-0" />
            Only the text you paste is sent to the AI. The AI never posts a request by itself.
          </p>
        </div>

        {/* ---------- right: request form ---------- */}
        <form
          onSubmit={handlePost}
          noValidate
          className="rounded-xl border border-slate-200 bg-white p-5"
        >
          <div className="flex items-start justify-between">
            <div>
              <h2 className="font-semibold">Request details</h2>
              <p className="text-xs text-muted">
                Fields marked <AiTag /> were filled by AI – please check them.
              </p>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-muted">
              Draft
            </span>
          </div>

          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <Field label="Patient name" error={errors.patientName} ai={aiFields.includes("patientName")}>
              <div className="relative">
                <User size={16} className="absolute left-3 top-2.5 text-slate-400" />
                <input
                  value={form.patientName}
                  onChange={(e) => update("patientName", e.target.value)}
                  className={`${inputClass("patientName", errors.patientName)} pl-9`}
                />
              </div>
            </Field>

            <div className="sm:col-span-2 sm:order-none">
              <Field label="Blood group" error={errors.bloodGroup} ai={aiFields.includes("bloodGroup")}>
                <div className="flex flex-wrap gap-2">
                  {bloodGroups.map((g) => (
                    <button
                      key={g}
                      type="button"
                      aria-pressed={form.bloodGroup === g}
                      onClick={() => update("bloodGroup", g)}
                      className={`h-9 min-w-12 rounded-lg border px-3 text-sm font-bold ${
                        form.bloodGroup === g
                          ? "border-brand bg-brand text-white"
                          : "border-slate-300 bg-white hover:bg-slate-50"
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </Field>
            </div>

            <Field label="Units needed (bags)" error={errors.units} ai={aiFields.includes("units")}>
              <div className="relative">
                <Droplet size={16} className="absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={form.units}
                  onChange={(e) => update("units", e.target.value)}
                  className={`${inputClass("units", errors.units)} pl-9`}
                />
              </div>
            </Field>

            <Field label="Urgency" error={errors.urgency} ai={aiFields.includes("urgency")}>
              <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1">
                {urgencies.map((u) => (
                  <button
                    key={u.value}
                    type="button"
                    aria-pressed={form.urgency === u.value}
                    onClick={() => update("urgency", u.value)}
                    className={`rounded-md py-1.5 text-sm font-semibold ${
                      form.urgency === u.value
                        ? `bg-white shadow ${u.color}`
                        : "text-muted hover:text-slate-800"
                    }`}
                  >
                    {u.value}
                  </button>
                ))}
              </div>
            </Field>

            <Field label="Hospital" error={errors.hospitalId} ai={aiFields.includes("hospitalId")}>
              <div className="relative">
                <Building2 size={16} className="absolute left-3 top-2.5 text-slate-400" />
                <select
                  value={form.hospitalId}
                  onChange={(e) => update("hospitalId", e.target.value)}
                  className={`${inputClass("hospitalId", errors.hospitalId)} pl-9`}
                >
                  <option value="">Select hospital</option>
                  {hospitals.map((h) => (
                    <option key={h.id} value={h.id}>{h.name}</option>
                  ))}
                </select>
              </div>
              {hospital && aiFields.includes("hospitalId") && (
                <p className="mt-1 text-xs text-muted">
                  Matched with hospital list · {hospital.district}
                </p>
              )}
            </Field>

            <Field label="Needed by" error={errors.neededBy} ai={aiFields.includes("neededBy")}>
              <div className="relative">
                <Clock size={16} className="absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="datetime-local"
                  min={toLocalInput(now())}
                  value={form.neededBy}
                  onChange={(e) => update("neededBy", e.target.value)}
                  className={`${inputClass("neededBy", errors.neededBy)} pl-9`}
                />
              </div>
            </Field>

            <Field
              label="Contact phone"
              error={errors.phone}
              ai={aiFields.includes("phone")}
              extra={
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                  Required
                </span>
              }
            >
              <div className="relative">
                <Phone size={16} className="absolute left-3 top-2.5 text-slate-400" />
                <input
                  value={form.phone}
                  onChange={(e) => update("phone", e.target.value)}
                  inputMode="numeric"
                  maxLength={11}
                  placeholder="01XXXXXXXXX"
                  className={`${inputClass("phone", errors.phone)} pl-9`}
                />
              </div>
              {phoneMissing && !errors.phone && (
                <p className="mt-1 text-xs text-warning">
                  AI could not find a phone number – please add one.
                </p>
              )}
            </Field>

            <Field label="Notes (optional)" error={errors.notes} ai={aiFields.includes("notes")}>
              <input
                value={form.notes}
                onChange={(e) => update("notes", e.target.value)}
                maxLength={200}
                placeholder="e.g. Patient in ICU, ward 4"
                className={inputClass("notes", errors.notes)}
              />
            </Field>
          </div>

          <p className="mt-5 flex items-start gap-2 rounded-lg bg-slate-50 p-3 text-sm text-muted">
            <MapPin size={16} className="mt-0.5 shrink-0" />
            After posting, LifeLink AI finds compatible, available donors within 25 km and ranks
            them with AI.
          </p>

          <div className="mt-5 flex flex-wrap justify-end gap-3">
            <button
              type="button"
              onClick={handleSaveDraft}
              className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold hover:bg-slate-50"
            >
              Save draft
            </button>
            <button
              type="submit"
              disabled={posting}
              className="inline-flex items-center gap-2 rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
            >
              {posting ? (
                <Spinner size={16} label="Posting..." />
              ) : (
                <>
                  <Droplet size={16} /> Post request &amp; find donors
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}