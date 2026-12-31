import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Building2, Save, Send } from "lucide-react";
import AppShell from "../../components/layout/AppShell.jsx";
import Card, { CardHeader } from "../../components/common/Card.jsx";
import Button from "../../components/common/Button.jsx";
import Modal from "../../components/common/Modal.jsx";
import Loader from "../../components/common/Loader.jsx";
import { Input, Select } from "../../components/common/Input.jsx";
import AiRequestAssistant from "../../components/requests/AiRequestAssistant.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import * as requestService from "../../services/requestService.js";
import * as hospitalService from "../../services/hospitalService.js";
import { BANGLADESH_DISTRICTS, BLOOD_GROUPS } from "../../utils/blood.js";
import { formatDateTimeBD, fromDateTimeLocalBD, toDateTimeLocalBD } from "../../utils/formatters.js";
import { validateHospitalForm, validateRequestForm } from "../../utils/validators.js";

const draftKey = (userId) => `lifelink_request_draft_${userId}`;

function loadDraft(userId) {
  try {
    return JSON.parse(localStorage.getItem(draftKey(userId))) || {};
  } catch {
    return {};
  }
}

const EMPTY = {
  hospital_id: "",
  patient_name: "",
  blood_group: "",
  units_needed: 1,
  urgency: "urgent",
  needed_by: "",
  contact_phone: "",
  notes: "",
};

export default function RequestFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [form, setForm] = useState(() => ({
    ...EMPTY,
    contact_phone: user?.phone || "",
    ...(isEdit ? {} : loadDraft(user?.user_id)),
  }));
  const [ai, setAi] = useState({ text: "", filled: {}, warnings: {} }); // what the AI assistant filled in
  const [errors, setErrors] = useState({});
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [hospitalOpen, setHospitalOpen] = useState(false);
  const [hospitalForm, setHospitalForm] = useState({ name: "", district: user?.district || "Khulna", address: "", phone: "" });
  const [hospitalErrors, setHospitalErrors] = useState({});
  const [hospitalSaving, setHospitalSaving] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [hospitalData, existing] = await Promise.all([
          hospitalService.listHospitals(),
          isEdit ? requestService.getRequest(id) : Promise.resolve(null),
        ]);
        if (!active) return;
        setHospitals((hospitalData.items || []).filter((h) => h.status === "approved" || !h.status));
        if (existing) {
          setForm({
            hospital_id: String(existing.hospital_id),
            patient_name: existing.patient_name,
            blood_group: existing.blood_group,
            units_needed: existing.units_needed,
            urgency: existing.urgency,
            needed_by: toDateTimeLocalBD(existing.needed_by),
            contact_phone: existing.contact_phone || "",
            notes: existing.notes || "",
          });
        }
      } catch (err) {
        showToast(err.message || "Could not load form data", "error");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id, isEdit, showToast]);

  const setField = (name, value) => {
    setForm((p) => ({ ...p, [name]: value }));
    setErrors((p) => ({ ...p, [name]: undefined }));
    setAi((p) => ({ ...p, filled: { ...p.filled, [name]: false }, warnings: { ...p.warnings, [name]: undefined } }));
  };

  // Puts the AI result into the form. The requester still reviews and submits it.
  const applyParsed = (parsed, text) => {
    const base = { ...EMPTY, contact_phone: user?.phone || "" };
    const next = { ...form };
    Object.keys(ai.filled).forEach((k) => ai.filled[k] && (next[k] = base[k])); // forget an earlier AI result
    const fields = [
      ["patient_name", "Patient name", parsed.patient_name],
      ["blood_group", "Blood group", parsed.blood_group],
      ["units_needed", "Units", parsed.units],
      ["hospital_id", "Hospital", parsed.hospital_id && String(parsed.hospital_id), parsed.hospital],
      ["urgency", "Urgency", parsed.urgency],
      ["needed_by", "Needed by", toDateTimeLocalBD(parsed.needed_by), formatDateTimeBD(parsed.needed_by)],
      ["contact_phone", "Contact phone", parsed.contact_phone],
      ["notes", "Notes", parsed.notes],
    ];
    const filled = [];
    const missing = [];
    const flags = {};
    const warnings = {};
    for (const [name, label, value, shown] of fields) {
      if (value) {
        next[name] = value;
        flags[name] = true;
        filled.push({ label, value: String(shown ?? value) });
      } else if (name === "units_needed" || name === "urgency") {
        warnings[name] = "Not in your text – please check";
      } else if (!next[name] && name !== "notes") {
        warnings[name] = name === "hospital_id" && parsed.hospital
          ? `“${parsed.hospital}” is not in the list – select a hospital or add it`
          : "Not found in your text – please add it";
        missing.push(label);
      }
    }
    setForm(next);
    setErrors({});
    setAi({ text, filled: flags, warnings });
    return { filled, missing };
  };

  const handleSaveDraft = () => {
    try {
      localStorage.setItem(draftKey(user?.user_id), JSON.stringify(form));
      showToast("Draft saved on this device.", "info");
    } catch {
      showToast("Could not save the draft in this browser.", "warning");
    }
  };

  const aiProps = (name) => ({ aiFilled: Boolean(ai.filled[name]), warning: ai.warnings[name] });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = validateRequestForm(form, { isEdit });
    setErrors(found);
    if (Object.keys(found).length) {
      showToast("Please fix the highlighted fields.", "warning");
      return;
    }
    const payload = {
      hospital_id: Number(form.hospital_id),
      patient_name: form.patient_name.trim(),
      units_needed: Number(form.units_needed),
      urgency: form.urgency,
      needed_by: fromDateTimeLocalBD(form.needed_by),
      contact_phone: form.contact_phone.trim(),
      notes: form.notes.trim() || null,
    };
    setSaving(true);
    try {
      if (isEdit) {
        await requestService.updateRequest(id, payload);
        showToast("Request updated.", "success");
        navigate(`/requester/requests/${id}`);
      } else {
        const res = await requestService.createRequest({
          ...payload,
          blood_group: form.blood_group,
          ...(ai.text ? { ai_parsed: true, raw_text: ai.text } : {}),
        });
        localStorage.removeItem(draftKey(user?.user_id));
        showToast(
          `Request posted. ${res.matched_donors} compatible donor${res.matched_donors === 1 ? "" : "s"} notified${res.match_method === "ai" ? " and ranked by AI" : ""}.`,
          "success",
          6000
        );
        navigate(`/requester/requests/${res.request.request_id}`);
      }
    } catch (err) {
      setErrors(err.fieldErrors || {});
      showToast(err.message || "Could not save the request", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleAddHospital = async (e) => {
    e.preventDefault();
    const found = validateHospitalForm(hospitalForm);
    setHospitalErrors(found);
    if (Object.keys(found).length) return;
    setHospitalSaving(true);
    try {
      const res = await hospitalService.createHospital({
        name: hospitalForm.name.trim(),
        district: hospitalForm.district,
        address: hospitalForm.address.trim() || null,
        phone: hospitalForm.phone.trim() || null,
      });
      const h = res.data;
      if (h.status === "approved") {
        setHospitals((p) => [...p, h]);
        setField("hospital_id", String(h.hospital_id));
      }
      showToast(res.message || "Hospital submitted", h.status === "approved" ? "success" : "info", 6000);
      setHospitalOpen(false);
    } catch (err) {
      setHospitalErrors(err.fieldErrors || {});
      showToast(err.message || "Could not add hospital", "error");
    } finally {
      setHospitalSaving(false);
    }
  };

  const minDateTime = toDateTimeLocalBD(new Date().toISOString());

  return (
    <AppShell
      title={isEdit ? "Edit Blood Request" : "New Blood Request"}
      subtitle={isEdit ? "Update the details of your request" : "Compatible donors are notified as soon as you submit"}
    >
      <Link
        to={isEdit ? `/requester/requests/${id}` : "/requester/dashboard"}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-ink mb-4"
      >
        <ArrowLeft size={16} /> Back
      </Link>

      {loading ? (
        <Loader />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <div className="space-y-4">
            {!isEdit && <AiRequestAssistant onParsed={applyParsed} />}
            <Card>
              <p className="text-sm font-bold text-ink">What happens next?</p>
              <ol className="mt-2 space-y-2 text-xs text-slate-600 list-decimal pl-4">
                <li>Eligible donors with compatible blood near the hospital are matched and notified.</li>
                <li>Donors press “I'm Going” – you see their name and phone on the request page.</li>
                <li>The request closes automatically when enough units are committed.</li>
              </ol>
            </Card>
          </div>

          <Card className={`lg:col-span-2 ${isEdit ? "order-first" : "lg:order-first"}`}>
            <CardHeader title="Request details" subtitle="Fields marked * are required" />
            <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
              <div>
                <Select
                  label="Hospital"
                  name="hospital_id"
                  required
                  value={form.hospital_id}
                  onChange={(e) => setField("hospital_id", e.target.value)}
                  error={errors.hospital_id}
                  {...aiProps("hospital_id")}
                >
                  <option value="">Select hospital</option>
                  {hospitals.map((h) => (
                    <option key={h.hospital_id} value={h.hospital_id}>
                      {h.name} – {h.district}
                    </option>
                  ))}
                </Select>
                <button
                  type="button"
                  onClick={() => setHospitalOpen(true)}
                  className="mt-1.5 text-xs font-semibold text-brand hover:underline cursor-pointer"
                >
                  Hospital not listed? Add it
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Patient name"
                  name="patient_name"
                  required
                  value={form.patient_name}
                  onChange={(e) => setField("patient_name", e.target.value)}
                  error={errors.patient_name}
                  {...aiProps("patient_name")}
                  placeholder="e.g. Karim Hossain"
                />
                <Select
                  label="Blood group"
                  name="blood_group"
                  required={!isEdit}
                  disabled={isEdit}
                  value={form.blood_group}
                  onChange={(e) => setField("blood_group", e.target.value)}
                  error={errors.blood_group}
                  {...aiProps("blood_group")}
                  helperText={isEdit ? "Blood group cannot be changed after posting" : undefined}
                >
                  <option value="">Select</option>
                  {BLOOD_GROUPS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Input
                  label="Units needed"
                  name="units_needed"
                  type="number"
                  min={1}
                  max={10}
                  required
                  value={form.units_needed}
                  onChange={(e) => setField("units_needed", e.target.value)}
                  error={errors.units_needed}
                  {...aiProps("units_needed")}
                />
                <Select
                  label="Urgency"
                  name="urgency"
                  required
                  value={form.urgency}
                  onChange={(e) => setField("urgency", e.target.value)}
                  error={errors.urgency}
                  {...aiProps("urgency")}
                >
                  <option value="normal">Normal</option>
                  <option value="urgent">Urgent</option>
                  <option value="critical">Critical</option>
                </Select>
                <Input
                  label="Needed by"
                  name="needed_by"
                  type="datetime-local"
                  min={minDateTime}
                  required
                  value={form.needed_by}
                  onChange={(e) => setField("needed_by", e.target.value)}
                  error={errors.needed_by}
                  {...aiProps("needed_by")}
                />
              </div>

              <Input
                label="Contact phone"
                name="contact_phone"
                required
                value={form.contact_phone}
                onChange={(e) => setField("contact_phone", e.target.value)}
                error={errors.contact_phone}
                  {...aiProps("contact_phone")}
                helperText="Shared only with donors who press “I'm Going”"
                placeholder="01XXXXXXXXX"
              />

              <div>
                <label htmlFor="notes" className="block text-xs font-semibold text-ink mb-1.5">
                  Notes
                </label>
                <textarea
                  id="notes"
                  rows={3}
                  maxLength={1000}
                  value={form.notes}
                  onChange={(e) => setField("notes", e.target.value)}
                  placeholder="Ward / bed number, surgery details, etc."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:border-brand focus:ring-brand/20"
                />
                <p className={`mt-1 text-xs ${errors.notes ? "text-brand font-medium" : "text-slate-400"}`}>
                  {errors.notes || `${form.notes.length}/1000`}
                </p>
              </div>

              <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-2">
                <Button variant="secondary" onClick={() => navigate(-1)} disabled={saving}>
                  Cancel
                </Button>
                {!isEdit && (
                  <Button variant="secondary" onClick={handleSaveDraft} disabled={saving} leftIcon={<Save size={15} />}>
                    Save draft
                  </Button>
                )}
                <Button type="submit" loading={saving} leftIcon={<Send size={15} />}>
                  {isEdit ? "Save changes" : saving ? "Finding donors..." : "Submit request"}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      <Modal open={hospitalOpen} onClose={() => setHospitalOpen(false)} title="Add a hospital" subtitle="New hospitals are reviewed by an admin before they can be used">
        <form onSubmit={handleAddHospital} noValidate className="space-y-4">
          <Input
            label="Hospital name"
            required
            leftIcon={<Building2 size={15} />}
            value={hospitalForm.name}
            onChange={(e) => setHospitalForm((p) => ({ ...p, name: e.target.value }))}
            error={hospitalErrors.name}
          />
          <Select
            label="District"
            required
            value={hospitalForm.district}
            onChange={(e) => setHospitalForm((p) => ({ ...p, district: e.target.value }))}
            error={hospitalErrors.district}
          >
            {BANGLADESH_DISTRICTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </Select>
          <Input
            label="Address"
            value={hospitalForm.address}
            onChange={(e) => setHospitalForm((p) => ({ ...p, address: e.target.value }))}
          />
          <Input
            label="Phone"
            value={hospitalForm.phone}
            onChange={(e) => setHospitalForm((p) => ({ ...p, phone: e.target.value }))}
            error={hospitalErrors.phone}
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setHospitalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={hospitalSaving}>
              Submit hospital
            </Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
