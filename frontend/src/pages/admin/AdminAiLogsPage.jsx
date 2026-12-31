import { useEffect, useState } from "react";
import { Bot } from "lucide-react";
import AppShell from "../../components/layout/AppShell.jsx";
import Card, { CardHeader } from "../../components/common/Card.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import Loader from "../../components/common/Loader.jsx";
import { Badge } from "../../components/common/Badge.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import * as adminService from "../../services/adminService.js";
import { formatDateTimeBD } from "../../utils/formatters.js";

const VARIANT = { success: "success", fallback: "warning", failed: "brandSoft" };
const TASK = { parse_request: "Form filling", rank_donors: "Donor ranking" };

export default function AdminAiLogsPage() {
  const { showToast } = useToast();
  const [data, setData] = useState(null);

  useEffect(() => {
    adminService
      .getAiLogs()
      .then(setData)
      .catch((err) => {
        setData({ summary: {}, items: [] });
        showToast(err.message || "Could not load AI logs", "error");
      });
  }, [showToast]);

  const s = data?.summary || {};
  const stats = [
    ["AI calls", s.total ?? 0],
    ["Successful", s.success ?? 0],
    ["Fallback / failed", (s.fallback ?? 0) + (s.failed ?? 0)],
    ["Average time", s.avg_latency_ms ? `${(s.avg_latency_ms / 1000).toFixed(1)} s` : "—"],
  ];

  return (
    <AppShell title="AI Logs" subtitle="Every Gemini call, with its result and time">
      {!data ? (
        <Loader />
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {stats.map(([label, value]) => (
              <Card key={label}>
                <p className="text-xs text-slate-500">{label}</p>
                <p className="mt-1 text-2xl font-bold text-ink">{value}</p>
              </Card>
            ))}
          </div>
          <Card>
            <CardHeader title="Recent AI calls" subtitle="Latest 50 entries" />
            {data.items.length === 0 ? (
              <EmptyState icon={Bot} title="No AI calls yet" />
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-sm min-w-[720px]">
                  <thead>
                    <tr className="text-left text-xs text-slate-500 border-b border-slate-100">
                      {["When", "User", "Task", "Request", "Result", "Time", "Error"].map((h) => (
                        <th key={h} className="py-2 pr-3 font-semibold">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.items.map((l) => (
                      <tr key={l.log_id}>
                        <td className="py-2.5 pr-3 text-slate-600 whitespace-nowrap">{formatDateTimeBD(l.created_at)}</td>
                        <td className="py-2.5 pr-3 text-ink font-medium">{l.user_name}</td>
                        <td className="py-2.5 pr-3 text-slate-600 whitespace-nowrap">{TASK[l.task] || l.task}</td>
                        <td className="py-2.5 pr-3 text-slate-600">{l.request_id ? `#${l.request_id}` : "—"}</td>
                        <td className="py-2.5 pr-3"><Badge variant={VARIANT[l.status]}>{l.status}</Badge></td>
                        <td className="py-2.5 pr-3 text-slate-600 whitespace-nowrap">{(l.latency_ms / 1000).toFixed(1)} s</td>
                        <td className="py-2.5 text-xs text-slate-500 break-words max-w-xs">{l.error_message || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}
    </AppShell>
  );
}
