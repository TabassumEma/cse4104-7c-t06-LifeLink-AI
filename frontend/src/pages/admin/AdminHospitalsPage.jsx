import { useCallback, useEffect, useState } from "react";
import { Building2, CheckCircle2, Plus } from "lucide-react";
import AppShell from "../../components/layout/AppShell.jsx";
import Card from "../../components/common/Card.jsx";
import Button from "../../components/common/Button.jsx";
import Modal from "../../components/common/Modal.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import Loader from "../../components/common/Loader.jsx";
import { Input, Select } from "../../components/common/Input.jsx";
import { StatusBadge } from "../../components/common/Badge.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import * as hospitalService from "../../services/hospitalService.js";
import { BANGLADESH_DISTRICTS } from "../../utils/blood.js";
import { validateHospitalForm } from "../../utils/validators.js";

const EMPTY = { name: "", district: "Khulna", address: "", phone: "" };

export default function AdminHospitalsPage() {
  const { showToast } = useToast();
  const [hospitals, setHospitals] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [approvingId, setApprovingId] = useState(null);
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await hospitalService.listHospitals();
      setHospitals(res.items || []);
    } catch (err) {
      showToast(err.message || "Could not load hospitals", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const approve = async (h) => {
    setApprovingId(h.hospital_id);
    try {
      await hospitalService.approveHospital(h.hospital_id);
      showToast(`${h.name} approved`, "success");
      setHospitals((p) => p.map((x) => (x.hospital_id === h.hospital_id ? { ...x, status: "approved" } : x)));
    } catch (err) {
      showToast(err.message || "Could not approve hospital", "error");
    } finally {
      setApprovingId(null);
    }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    const found = validateHospitalForm(form);
    setErrors(found);
    if (Object.keys(found).length) return;
    setSaving(true);
    try {
      const res = await hospitalService.createHospital({
        name: form.name.trim(),
        district: form.district,
        address: form.address.trim() || null,
        phone: form.phone.trim() || null,
      });
      showToast(res.message || "Hospital added", "success");
      setAddOpen(false);
      setForm(EMPTY);
      await load();
    } catch (err) {
      setErrors(err.fieldErrors || {});
      showToast(err.message || "Could not add hospital", "error");
    } finally {
      setSaving(false);
    }
  };

  const pendingCount = hospitals.filter((h) => h.status === "pending").length;
  const list = hospitals.filter((h) => filter === "all" || h.status === filter);

  return (
    <AppShell title="Hospitals" subtitle="Approve hospitals submitted by requesters">
      <Card>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex gap-1.5" role="tablist">
            {[
              { v: "all", label: `All (${hospitals.length})` },
              { v: "pending", label: `Pending (${pendingCount})` },
              { v: "approved", label: "Approved" },
            ].map((t) => (
              <button
                key={t.v}
                role="tab"
                aria-selected={filter === t.v}
                onClick={() => setFilter(t.v)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                  filter === t.v ? "bg-brand text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <Button size="sm" leftIcon={<Plus size={14} />} onClick={() => setAddOpen(true)}>
            Add hospital
          </Button>
        </div>

        {loading ? (
          <Loader />
        ) : list.length === 0 ? (
          <EmptyState icon={Building2} title={filter === "pending" ? "No hospitals waiting for approval" : "No hospitals"} />
        ) : (
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {list.map((h) => (
              <li key={h.hospital_id} className="border border-slate-200 rounded-xl p-4 flex items-start justify-between gap-3">
                <div className="flex gap-3">
                  <span className="w-10 h-10 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                    <Building2 size={18} />
                  </span>
                  <div>
                    <p className="font-semibold text-ink">{h.name}</p>
                    <p className="text-xs text-slate-500">{[h.address, h.district].filter(Boolean).join(", ")}</p>
                    {h.phone && <p className="text-xs text-slate-500">{h.phone}</p>}
                    <div className="mt-1.5">
                      <StatusBadge status={h.status} />
                    </div>
                  </div>
                </div>
                {h.status === "pending" && (
                  <Button size="sm" variant="success" leftIcon={<CheckCircle2 size={14} />} loading={approvingId === h.hospital_id} onClick={() => approve(h)}>
                    Approve
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add hospital" subtitle="Hospitals added by an admin are approved immediately">
        <form onSubmit={handleAdd} noValidate className="space-y-4">
          <Input label="Hospital name" required value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} error={errors.name} />
          <Select label="District" required value={form.district} onChange={(e) => setForm((p) => ({ ...p, district: e.target.value }))} error={errors.district}>
            {BANGLADESH_DISTRICTS.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </Select>
          <Input label="Address" value={form.address} onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))} />
          <Input label="Phone" value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} error={errors.phone} />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Add hospital
            </Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
