import { useState } from "react";
import { ClipboardList } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import EmptyState from "../../components/ui/EmptyState";
import { useToast } from "../../components/ui/Toast";
import { getAdminRequests, closeRequest, removeRequest } from "../../utils/adminRequestStore";
import { addAuditLog } from "../../utils/auditStore";

const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const statuses = ["All", "Open", "In Progress", "Fulfilled", "Closed"];

const statusColor = {
  Open: "bg-blue-100 text-blue-800",
  "In Progress": "bg-blue-100 text-blue-800",
  Fulfilled: "bg-green-100 text-green-800",
  Closed: "bg-slate-200 text-slate-700",
};

const urgencyColor = {
  Normal: "bg-slate-100 text-slate-700",
  Urgent: "bg-amber-100 text-amber-800",
  High: "bg-amber-100 text-amber-800",
  Critical: "bg-red-100 text-red-700",
};

const selectClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 focus:border-brand focus:outline-none";

export default function ManageRequests() {
  const { user } = useAuth();
  const toast = useToast();
  const [requests, setRequests] = useState(getAdminRequests());
  const [search, setSearch] = useState("");
  const [group, setGroup] = useState("All");
  const [status, setStatus] = useState("All");
  const [pending, setPending] = useState(null); // { request, type: "Close" | "Delete" }

  const handleConfirm = (reason) => {
    const { request, type } = pending;
    // TODO: backend তৈরি হলে এখানে axios দিয়ে API call হবে
    if (type === "Close") {
      setRequests(closeRequest(request.code));
      toast.success(`${request.code} has been closed.`);
    } else {
      setRequests(removeRequest(request.code));
      toast.success(`${request.code} has been deleted.`);
    }
    addAuditLog({
      action: `${type} request`,
      target: request.code,
      reason,
      by: user.name,
    });
    setPending(null);
  };

  // same patient + blood group + hospital in another request = possible duplicate
  const isDuplicate = (r) =>
    requests.some(
      (o) =>
        o.code !== r.code &&
        o.patientName.toLowerCase() === r.patientName.toLowerCase() &&
        o.bloodGroup === r.bloodGroup &&
        o.hospital === r.hospital
    );

  const filtered = requests.filter((r) => {
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q || r.code.toLowerCase().includes(q) || r.patientName.toLowerCase().includes(q);
    const matchGroup = group === "All" || r.bloodGroup === group;
    const matchStatus = status === "All" || r.status === status;
    return matchSearch && matchGroup && matchStatus;
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-bold">Blood Requests</h1>
      <p className="mt-1 text-sm text-muted">
        Review all blood requests. Close finished requests and remove fake or duplicate ones.
        Every action needs a reason and is saved in the audit log.
      </p>

      {/* filters */}
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by code or patient name"
          className={selectClass}
        />
        <select value={group} onChange={(e) => setGroup(e.target.value)} className={selectClass}>
          <option value="All">All blood groups</option>
          {bloodGroups.map((g) => (
            <option key={g} value={g}>{g}</option>
          ))}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className={selectClass}>
          {statuses.map((s) => (
            <option key={s} value={s}>{s === "All" ? "All statuses" : s}</option>
          ))}
        </select>
      </div>

      <p className="mt-4 text-sm text-muted">
        Showing {filtered.length} of {requests.length} requests
      </p>

      {filtered.length === 0 ? (
        <div className="mt-3">
          <EmptyState
            icon={ClipboardList}
            title="No requests found"
            message="Try a different code, patient name, blood group or status."
          />
        </div>
      ) : (
        <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead>
              <tr className="border-b bg-slate-50 text-muted">
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Patient</th>
                <th className="px-4 py-3">Group</th>
                <th className="px-4 py-3">Hospital</th>
                <th className="px-4 py-3">Units</th>
                <th className="px-4 py-3">Urgency</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.code} className="border-b last:border-0">
                  <td className="px-4 py-3 whitespace-nowrap font-medium">
                    {r.code}
                    {isDuplicate(r) && (
                      <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                        Possible duplicate
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">{r.patientName}</td>
                  <td className="px-4 py-3">
                    <span className="rounded bg-brand px-2 py-0.5 text-xs font-bold text-white">
                      {r.bloodGroup}
                    </span>
                  </td>
                  <td className="px-4 py-3">{r.hospital}</td>
                  <td className="px-4 py-3">{r.units}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-1 text-xs font-semibold ${urgencyColor[r.urgency]}`}
                    >
                      {r.urgency}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-1 text-xs font-semibold ${statusColor[r.status]}`}
                    >
                      {r.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      {(r.status === "Open" || r.status === "In Progress") && (
                        <button
                          onClick={() => setPending({ request: r, type: "Close" })}
                          className="rounded-lg border border-slate-400 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          Close
                        </button>
                      )}
                      <button
                        onClick={() => setPending({ request: r, type: "Delete" })}
                        className="rounded-lg border border-brand px-3 py-1 text-xs font-semibold text-brand hover:bg-brand/10"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pending)}
        title={pending ? `${pending.type} request ${pending.request.code}?` : ""}
        message={
          pending?.type === "Delete"
            ? "The request will be removed permanently. Use this only for fake or duplicate requests."
            : "Donors will no longer be asked to respond to this request."
        }
        confirmText={pending ? pending.type : "Confirm"}
        danger={pending?.type === "Delete"}
        askReason
        onConfirm={handleConfirm}
        onCancel={() => setPending(null)}
      />
    </div>
  );
}