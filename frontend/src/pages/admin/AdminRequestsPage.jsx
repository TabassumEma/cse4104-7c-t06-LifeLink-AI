import { useCallback, useEffect, useState } from "react";
import { FileText, Trash2 } from "lucide-react";
import AppShell from "../../components/layout/AppShell.jsx";
import Card from "../../components/common/Card.jsx";
import Button from "../../components/common/Button.jsx";
import ConfirmDialog from "../../components/common/ConfirmDialog.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import Loader from "../../components/common/Loader.jsx";
import Pagination from "../../components/common/Pagination.jsx";
import { Select } from "../../components/common/Input.jsx";
import { BloodGroupBadge, StatusBadge, UrgencyBadge } from "../../components/common/Badge.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import * as requestService from "../../services/requestService.js";
import * as adminService from "../../services/adminService.js";
import { BLOOD_GROUPS } from "../../utils/blood.js";
import { formatDateTimeBD } from "../../utils/formatters.js";

export default function AdminRequestsPage() {
  const { showToast } = useToast();
  const [filters, setFilters] = useState({ status: "", blood_group: "", urgency: "" });
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ items: [], pagination: null });
  const [loading, setLoading] = useState(true);
  const [target, setTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 15 };
      Object.entries(filters).forEach(([k, v]) => v && (params[k] = v));
      setData(await requestService.listRequests(params));
    } catch (err) {
      showToast(err.message || "Could not load requests", "error");
    } finally {
      setLoading(false);
    }
  }, [page, filters, showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const setFilter = (k, v) => {
    setFilters((p) => ({ ...p, [k]: v }));
    setPage(1);
  };

  const handleRemove = async (reason) => {
    setBusy(true);
    try {
      const res = await adminService.removeRequest(target.request_id, reason);
      showToast(res.message || "Request removed", "success");
      setTarget(null);
      await load();
    } catch (err) {
      showToast(err.message || "Could not remove request", "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell title="Blood Requests" subtitle="Review all requests and remove fake or duplicate posts">
      <Card>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
          <Select aria-label="Status" value={filters.status} onChange={(e) => setFilter("status", e.target.value)}>
            <option value="">All statuses</option>
            {["open", "in_progress", "fulfilled", "closed", "cancelled", "removed"].map((s) => (
              <option key={s} value={s}>
                {s.replace("_", " ")}
              </option>
            ))}
          </Select>
          <Select aria-label="Blood group" value={filters.blood_group} onChange={(e) => setFilter("blood_group", e.target.value)}>
            <option value="">All blood groups</option>
            {BLOOD_GROUPS.map((g) => (
              <option key={g}>{g}</option>
            ))}
          </Select>
          <Select aria-label="Urgency" value={filters.urgency} onChange={(e) => setFilter("urgency", e.target.value)}>
            <option value="">All urgencies</option>
            <option value="critical">Critical</option>
            <option value="urgent">Urgent</option>
            <option value="normal">Normal</option>
          </Select>
        </div>

        {loading ? (
          <Loader />
        ) : data.items.length === 0 ? (
          <EmptyState icon={FileText} title="No requests found" message="Try another filter." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[760px]">
              <thead>
                <tr className="text-left text-xs text-slate-500 border-b border-slate-100">
                  <th className="py-2 pr-3 font-semibold">#</th>
                  <th className="py-2 pr-3 font-semibold">Patient</th>
                  <th className="py-2 pr-3 font-semibold">Hospital</th>
                  <th className="py-2 pr-3 font-semibold">Requester</th>
                  <th className="py-2 pr-3 font-semibold">Needed by</th>
                  <th className="py-2 pr-3 font-semibold">Units</th>
                  <th className="py-2 pr-3 font-semibold">Status</th>
                  <th className="py-2 font-semibold" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.items.map((r) => (
                  <tr key={r.request_id}>
                    <td className="py-2.5 pr-3 text-slate-500">{r.request_id}</td>
                    <td className="py-2.5 pr-3">
                      <div className="flex items-center gap-2">
                        <BloodGroupBadge group={r.blood_group} size="sm" />
                        <span className="font-semibold text-ink">{r.patient_name}</span>
                        <UrgencyBadge urgency={r.urgency} />
                      </div>
                    </td>
                    <td className="py-2.5 pr-3 text-slate-600">{r.hospital_name}</td>
                    <td className="py-2.5 pr-3 text-slate-600">{r.requester_name}</td>
                    <td className="py-2.5 pr-3 text-slate-600 whitespace-nowrap">{formatDateTimeBD(r.needed_by)}</td>
                    <td className="py-2.5 pr-3 text-slate-600">
                      {r.units_committed}/{r.units_needed}
                    </td>
                    <td className="py-2.5 pr-3">
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="py-2.5 text-right">
                      {r.status !== "removed" && (
                        <Button size="sm" variant="danger" leftIcon={<Trash2 size={13} />} onClick={() => setTarget(r)}>
                          Remove
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination pagination={data.pagination} onPageChange={setPage} />
      </Card>

      <ConfirmDialog
        open={Boolean(target)}
        onClose={() => setTarget(null)}
        onConfirm={handleRemove}
        loading={busy}
        title="Remove this request?"
        message={target ? `Request #${target.request_id} for ${target.patient_name} will be hidden and the requester notified.` : ""}
        reasonLabel="Reason"
        reasonRequired
        confirmLabel="Remove request"
      />
    </AppShell>
  );
}
