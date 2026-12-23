import { useEffect, useState } from "react";
import { ClipboardList } from "lucide-react";
import AppShell from "../../components/layout/AppShell.jsx";
import Card, { CardHeader } from "../../components/common/Card.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import Loader from "../../components/common/Loader.jsx";
import { Badge } from "../../components/common/Badge.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import * as adminService from "../../services/adminService.js";
import { formatDateTimeBD } from "../../utils/formatters.js";

const VARIANT = { verify: "success", unblock: "info", block: "brandSoft", remove_request: "warning" };

export default function AdminAuditLogPage() {
  const { showToast } = useToast();
  const [actions, setActions] = useState(null);

  useEffect(() => {
    adminService
      .getActionLog()
      .then((a) => setActions(a || []))
      .catch((err) => {
        setActions([]);
        showToast(err.message || "Could not load audit log", "error");
      });
  }, [showToast]);

  return (
    <AppShell title="Audit Log" subtitle="Every moderation action taken by admins">
      <Card>
        <CardHeader title="Recent actions" subtitle="Latest 50 entries" />
        {!actions ? (
          <Loader />
        ) : actions.length === 0 ? (
          <EmptyState icon={ClipboardList} title="No admin actions yet" />
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm min-w-[600px]">
              <thead>
                <tr className="text-left text-xs text-slate-500 border-b border-slate-100">
                  <th className="py-2 pr-3 font-semibold">When</th>
                  <th className="py-2 pr-3 font-semibold">Admin</th>
                  <th className="py-2 pr-3 font-semibold">Action</th>
                  <th className="py-2 pr-3 font-semibold">Target</th>
                  <th className="py-2 font-semibold">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {actions.map((a) => (
                  <tr key={a.action_id}>
                    <td className="py-2.5 pr-3 text-slate-600 whitespace-nowrap">{formatDateTimeBD(a.created_at)}</td>
                    <td className="py-2.5 pr-3 text-ink font-medium">{a.admin_name}</td>
                    <td className="py-2.5 pr-3">
                      <Badge variant={VARIANT[a.action_type] || "neutral"}>{a.action_type.replace("_", " ")}</Badge>
                    </td>
                    <td className="py-2.5 pr-3 text-slate-600 capitalize">
                      {a.target_type} #{a.target_id}
                    </td>
                    <td className="py-2.5 text-slate-600">{a.reason || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </AppShell>
  );
}
