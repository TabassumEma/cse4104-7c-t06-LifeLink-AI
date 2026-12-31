import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Droplets,
  Building2,
  Phone,
  Clock,
  User,
  Plus,
  Loader2,
  Info,
} from "lucide-react";
import AppShell from "../../components/layout/AppShell.jsx";
import Card from "../../components/common/Card.jsx";
import Button from "../../components/common/Button.jsx";
import { Input, Select } from "../../components/common/Input.jsx";
import Modal from "../../components/common/Modal.jsx";
import { BLOOD_GROUPS, BANGLADESH_DISTRICTS } from "../../utils/blood.js";
import { validateBloodRequestForm } from "../../utils/validators.js";
import { parseBloodRequestText } from "../../services/aiService.js";
import { listHospitals, createHospital } from "../../services/hospitalService.js";
import { createBloodRequest } from "../../services/requestService.js";
import { useToast } from "../../context/ToastContext.jsx";

const DRAFT_KEY = "lifelink_request_draft";
const MAX_AI_CHARS = 500;

const INITIAL_FORM = {
  patient_name: "",
  blood_group: "",
  units_needed: "1",
  urgency: "normal",
  hospital_id: "",
  needed_by: "",
  contact_phone: "",
  notes: "",
};

function toDateTimeLocal(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function matchHospitalId(hospitalText, hospitals) {
  if (!hospitalText || !Array.isArray(hospitals) || hospitals.length === 0) return "";
  const q = hospitalText.toLowerCase().trim();
  const exact = hospitals.find((h) => h.name?.toLowerCase() === q);
  if (exact) return String(exact.hospital_id);
  const partial = hospitals.find(
    (h) => h.name?.toLowerCase().includes(q) || q.includes(h.name?.toLowerCase() || "")
  );
  return partial ? String(partial.hospital_id) : "";
}

export default function RequestFormPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  // AI Assistant state (kept strictly separate from form submission)
  const [rawText, setRawText] = useState("");
  const [aiStatus, setAiStatus] = useState("idle"); // "idle" | "loading" | "success" | "error"
  const [aiError, setAiError] = useState("");
  const [aiMeta, setAiMeta] = useState(null); // { elapsedSec, filledFields[], missingFields[], hospitalHint, neededByHint }
  const [aiFilledMap, setAiFilledMap] = useState({});
  const [missingMap, setMissingMap] = useState({});

  // Form state
  const [form, setForm] = useState(() => {
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      return saved ? { ...INITIAL_FORM, ...JSON.parse(saved) } : INITIAL_FORM;
    } catch {
      return INITIAL_FORM;
    }
  });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Hospitals
  const [hospitals, setHospitals] = useState([]);
  const [loadingHospitals, setLoadingHospitals] = useState(true);
  const [hospitalModalOpen, setHospitalModalOpen] = useState(false);
  const [newHospital, setNewHospital] = useState({
    name: "",
    address: "",
    district: "Khulna",
    phone: "",
  });
  const [savingHospital, setSavingHospital] = useState(false);

  useEffect(() => {
    let active = true;
    listHospitals({ limit: 100 })
      .then((items) => {
        if (active) setHospitals(items);
      })
      .catch(() => {
        if (active) setHospitals([]);
      })
      .finally(() => {
        if (active) setLoadingHospitals(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const updateField = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
    setMissingMap((prev) => ({ ...prev, [name]: undefined }));
    setSubmitError("");
  };

  const handleParseWithAI = async () => {
    const trimmed = rawText.trim();
    if (!trimmed) {
      setAiStatus("error");
      setAiError("অনুগ্রহ করে রক্তের প্রয়োজনীয় তথ্য লিখুন (Please enter a request description first).");
      return;
    }

    setAiStatus("loading");
    setAiError("");
    setAiMeta(null);

    try {
      const { parsed, elapsedSec } = await parseBloodRequestText(trimmed);

      const filled = {};
      const missing = {};
      const filledLabels = [];
      const missingLabels = [];

      const nextForm = { ...form };

      if (parsed.patient_name) {
        nextForm.patient_name = parsed.patient_name;
        filled.patient_name = true;
        filledLabels.push({ label: "Patient", value: parsed.patient_name });
      }

      if (parsed.blood_group) {
        nextForm.blood_group = parsed.blood_group;
        filled.blood_group = true;
        filledLabels.push({ label: "Blood group", value: parsed.blood_group });
      } else {
        missing.blood_group = "Missing – please select blood group";
        missingLabels.push("Blood group");
      }

      if (parsed.units) {
        nextForm.units_needed = parsed.units;
        filled.units_needed = true;
        filledLabels.push({ label: "Units", value: `${parsed.units} bag(s)` });
      } else {
        missing.units_needed = "Missing – please confirm units needed";
        missingLabels.push("Units needed");
      }

      if (parsed.urgency) {
        nextForm.urgency = parsed.urgency;
        filled.urgency = true;
        filledLabels.push({
          label: "Urgency",
          value: parsed.urgency.charAt(0).toUpperCase() + parsed.urgency.slice(1),
        });
      }

      const matchedHospitalId = matchHospitalId(parsed.hospital, hospitals);
      if (matchedHospitalId) {
        nextForm.hospital_id = matchedHospitalId;
        filled.hospital_id = true;
        const found = hospitals.find((h) => String(h.hospital_id) === matchedHospitalId);
        filledLabels.push({ label: "Hospital", value: found?.name || parsed.hospital });
      } else if (parsed.hospital) {
        missing.hospital_id = `AI detected "${parsed.hospital}" — select from list or add it`;
        missingLabels.push(`Hospital (${parsed.hospital})`);
      } else {
        missing.hospital_id = "Missing – please select a hospital";
        missingLabels.push("Hospital");
      }

      const localDateTime = toDateTimeLocal(parsed.needed_by);
      if (localDateTime) {
        nextForm.needed_by = localDateTime;
        filled.needed_by = true;
        filledLabels.push({ label: "Needed by", value: parsed.needed_by });
      } else if (parsed.needed_by) {
        missing.needed_by = `AI detected "${parsed.needed_by}" — please set exact date & time`;
        missingLabels.push(`Needed by (${parsed.needed_by})`);
      } else {
        missing.needed_by = "Missing – please set needed-by date & time";
        missingLabels.push("Needed by");
      }

      if (parsed.contact_phone) {
        nextForm.contact_phone = parsed.contact_phone;
        filled.contact_phone = true;
        filledLabels.push({ label: "Contact phone", value: parsed.contact_phone });
      } else {
        missing.contact_phone = "AI could not find a phone number – please add one";
        missingLabels.push("Contact phone");
      }

      if (!nextForm.patient_name) {
        missing.patient_name = "Missing – please enter patient name";
        missingLabels.push("Patient name");
      }

      if (parsed.notes) {
        nextForm.notes = parsed.notes;
        filled.notes = true;
      }

      setForm(nextForm);
      setErrors({});
      setAiFilledMap(filled);
      setMissingMap(missing);
      setAiMeta({
        elapsedSec,
        filledFields: filledLabels,
        missingFields: missingLabels,
      });
      setAiStatus("success");
      showToast("AI filled available fields. Please review before posting.", "success");
    } catch (err) {
      setAiStatus("error");
      setAiError(
        err.message || "AI could not process your text right now. Please fill the form manually."
      );
    }
  };

  const handleSaveDraft = () => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(form));
      showToast("Draft saved locally.", "info");
    } catch {
      showToast("Could not save draft in browser storage.", "warning");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validation = validateBloodRequestForm(form);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    setSubmitting(true);
    setSubmitError("");
    try {
      const payload = {
        hospital_id: Number(form.hospital_id),
        patient_name: form.patient_name.trim(),
        blood_group: form.blood_group,
        units_needed: Number(form.units_needed),
        urgency: form.urgency,
        needed_by: new Date(form.needed_by).toISOString(),
        contact_phone: form.contact_phone.trim(),
        notes: form.notes.trim() || null,
      };

      const data = await createBloodRequest(payload);
      localStorage.removeItem(DRAFT_KEY);

      if (data?.duplicate_warning) {
        showToast(data.duplicate_warning, "warning", 6000);
      } else {
        showToast(
          `Request posted! ${data?.matched_donors ?? 0} compatible donor(s) matched.`,
          "success"
        );
      }

      const createdId = data?.request?.request_id;
      navigate(createdId ? `/requester/requests/${createdId}` : "/requester/dashboard");
    } catch (err) {
      setErrors(err.fieldErrors || {});
      setSubmitError(err.message || "Could not submit blood request. Please check the fields.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddHospital = async (e) => {
    e.preventDefault();
    if (!newHospital.name.trim() || newHospital.name.trim().length < 3) {
      showToast("Hospital name must be at least 3 characters.", "warning");
      return;
    }
    setSavingHospital(true);
    try {
      const created = await createHospital({
        name: newHospital.name.trim(),
        address: newHospital.address.trim() || null,
        district: newHospital.district.trim(),
        phone: newHospital.phone.trim() || null,
      });
      setHospitalModalOpen(false);
      setNewHospital({ name: "", address: "", district: "Khulna", phone: "" });
      if (created?.status === "approved") {
        setHospitals((prev) => [...prev, created]);
        updateField("hospital_id", String(created.hospital_id));
        showToast("Hospital added and selected.", "success");
      } else {
        showToast(
          "Hospital submitted for admin approval. Please select an approved hospital for immediate requests.",
          "info",
          6000
        );
      }
    } catch (err) {
      showToast(err.message || "Could not add hospital", "error");
    } finally {
      setSavingHospital(false);
    }
  };

  return (
    <AppShell
      title="New Blood Request"
      subtitle="Step 1 · Describe the need with AI or fill the form manually"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: AI Request Assistant */}
        <div className="lg:col-span-5 space-y-4">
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

            <div className="mt-4">
              <label
                htmlFor="ai-free-text"
                className="block text-xs font-semibold text-ink mb-1.5"
              >
                নিজের ভাষায় লিখুন
              </label>
              <textarea
                id="ai-free-text"
                rows={4}
                maxLength={MAX_AI_CHARS}
                value={rawText}
                onChange={(e) => {
                  setRawText(e.target.value);
                  if (aiStatus === "error") {
                    setAiStatus("idle");
                    setAiError("");
                  }
                }}
                placeholder='যেমন: "আজ রাতে খুলনা মেডিকেল কলেজে জরুরি ২ ব্যাগ B+ রক্ত লাগবে। রোগী: আব্দুল মালেক, ফোন 01712345678"'
                className="w-full rounded-lg border border-violet-200 bg-violet-50/30 p-3 text-sm text-ink placeholder:text-slate-400 focus:outline-none focus:border-ai focus:ring-2 focus:ring-violet-200"
              />
              <div className="mt-2 flex items-center justify-between gap-3">
                <span className="text-xs text-slate-500">
                  {rawText.length} / {MAX_AI_CHARS} characters
                </span>
                <Button
                  type="button"
                  variant="ai"
                  size="sm"
                  loading={aiStatus === "loading"}
                  onClick={handleParseWithAI}
                  leftIcon={<Sparkles size={15} />}
                >
                  AI দিয়ে পূরণ করুন
                </Button>
              </div>
            </div>

            {/* Loading State */}
            {aiStatus === "loading" && (
              <div className="mt-4 rounded-lg border border-violet-200 bg-violet-50 px-3.5 py-3 flex items-center gap-2.5 text-xs font-semibold text-ai">
                <Loader2 size={16} className="animate-spin shrink-0" />
                <span>AI বিশ্লেষণ করছে...</span>
              </div>
            )}

            {/* Error / Fallback State */}
            {aiStatus === "error" && aiError && (
              <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-3 flex items-start gap-2.5 text-xs text-amber-900">
                <AlertTriangle size={16} className="text-warning shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">AI unavailable — manual mode active</p>
                  <p className="mt-0.5 text-amber-800">{aiError}</p>
                </div>
              </div>
            )}

            {/* Success Extraction Summary */}
            {aiStatus === "success" && aiMeta && (
              <div className="mt-4 rounded-xl border border-green-200 bg-green-50/70 p-3.5 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-success">
                  <CheckCircle2 size={15} />
                  <span>
                    AI filled {aiMeta.filledFields.length} field
                    {aiMeta.filledFields.length === 1 ? "" : "s"} in {aiMeta.elapsedSec} s
                  </span>
                </div>

                <ul className="space-y-1.5 text-xs">
                  {aiMeta.filledFields.map((item) => (
                    <li key={item.label} className="flex items-center justify-between gap-2">
                      <span className="text-slate-600 inline-flex items-center gap-1.5">
                        <CheckCircle2 size={12} className="text-success" />
                        {item.label}
                      </span>
                      <span className="font-semibold text-ink text-right">{item.value}</span>
                    </li>
                  ))}
                  {aiMeta.missingFields.map((field) => (
                    <li key={field} className="flex items-center justify-between gap-2">
                      <span className="text-warning inline-flex items-center gap-1.5">
                        <AlertTriangle size={12} />
                        {field}
                      </span>
                      <span className="font-semibold text-warning">Missing – please add</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Card>

          <p className="flex items-start gap-2 text-xs text-slate-500 px-1">
            <Info size={14} className="shrink-0 mt-0.5 text-slate-400" />
            <span>
              Only the text you paste is sent to the AI. AI never posts a request by itself — you
              review and edit every field before submitting.
            </span>
          </p>
        </div>

        {/* Right: Request Details Form */}
        <div className="lg:col-span-7">
          <form onSubmit={handleSubmit} noValidate>
            <Card>
              <div className="flex items-start justify-between gap-3 mb-5">
                <div>
                  <h2 className="text-[15px] font-bold text-ink">Request details</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Fields marked with an AI badge were filled automatically — review or edit freely.
                  </p>
                </div>
                <span className="rounded-full bg-slate-100 text-slate-600 px-2.5 py-0.5 text-[11px] font-semibold">
                  Review &amp; Confirm
                </span>
              </div>

              {submitError && (
                <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 flex items-start gap-2 text-xs font-medium text-brand">
                  <AlertCircle size={15} className="shrink-0 mt-0.5" />
                  <span>{submitError}</span>
                </div>
              )}

              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Patient name"
                    name="patient_name"
                    placeholder="Abdul Malek"
                    value={form.patient_name}
                    onChange={(e) => updateField("patient_name", e.target.value)}
                    error={errors.patient_name}
                    warning={missingMap.patient_name}
                    aiFilled={Boolean(aiFilledMap.patient_name)}
                    leftIcon={<User size={15} />}
                    required
                  />

                  <Input
                    label="Units needed (bags)"
                    name="units_needed"
                    type="number"
                    min={1}
                    max={10}
                    value={form.units_needed}
                    onChange={(e) => updateField("units_needed", e.target.value)}
                    error={errors.units_needed}
                    warning={missingMap.units_needed}
                    aiFilled={Boolean(aiFilledMap.units_needed)}
                    leftIcon={<Droplets size={15} />}
                    required
                  />
                </div>

                {/* Blood Group Pill Selector */}
                <div>
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="text-xs font-semibold text-ink">
                      Blood group <span className="text-brand">*</span>
                    </span>
                    {aiFilledMap.blood_group && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 text-ai px-2 py-0.5 text-[10px] font-semibold">
                        <Sparkles size={10} /> AI
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                    {BLOOD_GROUPS.map((bg) => {
                      const selected = form.blood_group === bg;
                      return (
                        <button
                          key={bg}
                          type="button"
                          onClick={() => updateField("blood_group", bg)}
                          className={`min-h-[38px] rounded-lg border text-xs font-bold transition-colors cursor-pointer ${
                            selected
                              ? "bg-brand border-brand text-white"
                              : "bg-white border-slate-200 text-ink hover:border-brand/50"
                          }`}
                        >
                          {bg}
                        </button>
                      );
                    })}
                  </div>
                  {errors.blood_group ? (
                    <p className="mt-1 text-xs font-medium text-brand">{errors.blood_group}</p>
                  ) : missingMap.blood_group ? (
                    <p className="mt-1 text-xs font-medium text-warning">{missingMap.blood_group}</p>
                  ) : null}
                </div>

                {/* Urgency Segmented Selector */}
                <div>
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="text-xs font-semibold text-ink">
                      Urgency <span className="text-brand">*</span>
                    </span>
                    {aiFilledMap.urgency && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 text-ai px-2 py-0.5 text-[10px] font-semibold">
                        <Sparkles size={10} /> AI
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { value: "normal", label: "Normal", activeClass: "bg-slate-800 text-white border-slate-800" },
                      { value: "urgent", label: "Urgent", activeClass: "bg-warning text-white border-warning" },
                      { value: "critical", label: "Critical", activeClass: "bg-brand text-white border-brand" },
                    ].map((opt) => {
                      const active = form.urgency === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => updateField("urgency", opt.value)}
                          className={`min-h-[40px] rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                            active
                              ? opt.activeClass
                              : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                  {errors.urgency && (
                    <p className="mt-1 text-xs font-medium text-brand">{errors.urgency}</p>
                  )}
                </div>

                {/* Hospital + Needed By */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Select
                      label="Hospital"
                      name="hospital_id"
                      value={form.hospital_id}
                      onChange={(e) => updateField("hospital_id", e.target.value)}
                      error={errors.hospital_id}
                      helperText={
                        missingMap.hospital_id
                          ? missingMap.hospital_id
                          : loadingHospitals
                            ? "Loading hospitals..."
                            : "Select an approved hospital"
                      }
                      required
                    >
                      <option value="">Select hospital</option>
                      {hospitals.map((h) => (
                        <option key={h.hospital_id} value={h.hospital_id}>
                          {h.name} ({h.district})
                        </option>
                      ))}
                    </Select>
                    <button
                      type="button"
                      onClick={() => setHospitalModalOpen(true)}
                      className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline cursor-pointer"
                    >
                      <Plus size={12} /> Hospital not listed? Add it
                    </button>
                  </div>

                  <Input
                    label="Needed by"
                    name="needed_by"
                    type="datetime-local"
                    value={form.needed_by}
                    onChange={(e) => updateField("needed_by", e.target.value)}
                    error={errors.needed_by}
                    warning={missingMap.needed_by}
                    aiFilled={Boolean(aiFilledMap.needed_by)}
                    leftIcon={<Clock size={15} />}
                    required
                  />
                </div>

                {/* Contact Phone + Notes */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Contact phone"
                    name="contact_phone"
                    type="tel"
                    placeholder="01712345678"
                    value={form.contact_phone}
                    onChange={(e) => updateField("contact_phone", e.target.value)}
                    error={errors.contact_phone}
                    warning={missingMap.contact_phone}
                    aiFilled={Boolean(aiFilledMap.contact_phone)}
                    leftIcon={<Phone size={15} />}
                    required
                  />

                  <Input
                    label="Notes (optional)"
                    name="notes"
                    placeholder="Patient in ICU, ward 4"
                    value={form.notes}
                    onChange={(e) => updateField("notes", e.target.value)}
                    error={errors.notes}
                    aiFilled={Boolean(aiFilledMap.notes)}
                  />
                </div>

                <div className="rounded-lg bg-slate-50 border border-slate-200 px-3.5 py-2.5 flex items-start gap-2 text-xs text-slate-600">
                  <Building2 size={15} className="text-slate-400 shrink-0 mt-0.5" />
                  <span>
                    After posting, LifeLink AI finds compatible, available donors near the hospital
                    and ranks them for you.
                  </span>
                </div>

                <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-3 pt-2">
                  <Button type="button" variant="secondary" onClick={handleSaveDraft}>
                    Save draft
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    loading={submitting}
                    leftIcon={<Droplets size={16} />}
                  >
                    Post request &amp; find donors
                  </Button>
                </div>
              </div>
            </Card>
          </form>
        </div>
      </div>

      {/* Add Unlisted Hospital Modal */}
      <Modal
        open={hospitalModalOpen}
        onClose={() => setHospitalModalOpen(false)}
        title="Add unlisted hospital"
        subtitle="Submitted hospitals are reviewed by an admin before appearing in the public list"
      >
        <form onSubmit={handleAddHospital} className="space-y-4">
          <Input
            label="Hospital name"
            value={newHospital.name}
            onChange={(e) => setNewHospital((p) => ({ ...p, name: e.target.value }))}
            placeholder="e.g. Khulna City Medical College"
            required
          />
          <Input
            label="Address"
            value={newHospital.address}
            onChange={(e) => setNewHospital((p) => ({ ...p, address: e.target.value }))}
            placeholder="Mojid Sarani, Khulna"
          />
          <Select
            label="District"
            value={newHospital.district}
            onChange={(e) => setNewHospital((p) => ({ ...p, district: e.target.value }))}
          >
            {BANGLADESH_DISTRICTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </Select>
          <Input
            label="Phone (optional)"
            value={newHospital.phone}
            onChange={(e) => setNewHospital((p) => ({ ...p, phone: e.target.value }))}
            placeholder="01712345678"
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setHospitalModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={savingHospital}>
              Submit hospital
            </Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
