import { useState } from "react";
import { ScrollText } from "lucide-react";
import EmptyState from "../../components/ui/EmptyState";
import { getAuditLog } from "../../utils/auditStore";
import { formatDate } from "../../utils/cooldown";

const selectClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 focus:border-brand focus:outline-none";

function timeText(iso) {
  const d = new Date(iso);
  const time = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  return `${formatDate(d)}, ${time}`;
}

export default function AuditLog() {
  const log = getAuditLog();
  const [action, setAction] = useState("All");

  const actions = ["All", ...new Set(log.map((a) => a.action))];
  const shown = action === "All" ? log : log.filter((a) => a.action === action);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-bold">Audit Log</h1>
      <p className="mt-1 text-sm text-muted">
        Every admin action with who did it, on what, and why. Entries cannot be edited or deleted.
      </p>

      <div className="mt-6 max-w-xs">
        <select value={action} onChange={(e) => setAction(e.target.value)} className={selectClass}>
          {actions.map((a) => (
            <option key={a} value={a}>{a === "All" ? "All actions" : a}</option>
          ))}
        </select>
      </div>

      <p className="mt-4 text-sm text-muted">
        Showing {shown.length} of {log.length} entries
      </p>

      {shown.length === 0 ? (
        <div className="mt-3">
          <EmptyState
            icon={ScrollText}
            title="No audit entries yet"
            message="Actions like verify, block or delete will appear here."
          />
        </div>
      ) : (
        <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b bg-slate-50 text-muted">
                <th className="px-4 py-3">Time</th>
                <th className="px-4 py-3">Admin</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Target</th>
                <th className="px-4 py-3">Reason</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((a) => (
                <tr key={a.id} className="border-b last:border-0">
                  <td className="px-4 py-3 whitespace-nowrap">{timeText(a.createdAt)}</td>
                  <td className="px-4 py-3">{a.by}</td>
                  <td className="px-4 py-3 font-medium">{a.action}</td>
                  <td className="px-4 py-3">{a.target}</td>
                  <td className="px-4 py-3">{a.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}