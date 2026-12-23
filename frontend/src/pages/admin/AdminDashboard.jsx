import { useState } from "react";
import { Link } from "react-router-dom";
import { Users, HeartPulse, Droplet, CheckCircle2, Sparkles } from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  LabelList,
} from "recharts";
import { useAuth } from "../../context/AuthContext";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import { useToast } from "../../components/ui/Toast";
import { getDonors, setDonorStatus } from "../../utils/donorStore";
import { getAdminRequests } from "../../utils/adminRequestStore";
import { getAuditLog, addAuditLog } from "../../utils/auditStore";
import { isInCooldown, formatDate } from "../../utils/cooldown";

const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

// Prototype values. The real numbers will come from the ai_logs table (backend).
const aiStats = {
  successRate: "97.4%",
  fallbackNote: "2.6% fallback used",
  rankingCalls: 412,
  parsingCalls: 138,
  avgResponse: "2.4 s",
  fallbackUsed: 11,
  invalidOutput: 4,
};

const tones = {
  red: "bg-red-50 text-brand",
  green: "bg-green-50 text-success",
  amber: "bg-amber-50 text-warning",
  blue: "bg-blue-50 text-info",
  violet: "bg-violet-50 text-ai",
};

// how each audit action is shown in "Recent admin actions"
const resultInfo = {
  "Verify donor": { label: "Verified", color: "bg-green-100 text-green-800" },
  "Unblock donor": { label: "Unblocked", color: "bg-green-100 text-green-800" },
  "Block donor": { label: "Blocked", color: "bg-red-100 text-red-700" },
  "Delete request": { label: "Removed", color: "bg-red-100 text-red-700" },
    "Verify requester": { label: "Verified", color: "bg-green-100 text-green-800" },
  "Unblock requester": { label: "Unblocked", color: "bg-green-100 text-green-800" },
  "Block requester": { label: "Blocked", color: "bg-red-100 text-red-700" },
  "Close request": { label: "Closed", color: "bg-slate-200 text-slate-700" },
};

function timeLabel(iso) {
  const d = new Date(iso);
  if (d.toDateString() === new Date().toDateString()) {
    return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  }
  return formatDate(d);
}

function StatCard({ label, value, sub, icon: Icon, tone }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex items-start justify-between">
        <p className="text-sm text-muted">{label}</p>
        <span className={`rounded-lg p-2 ${tones[tone]}`}>
          <Icon size={18} />
        </span>
      </div>
      <p className="mt-2 text-3xl font-bold">{value}</p>
      <p className="mt-1 text-xs text-muted">{sub}</p>
    </div>
  );
}

export default function AdminDashboard() {
  const { user } = useAuth();
  const toast = useToast();
  const [donors, setDonors] = useState(getDonors());
  const [log, setLog] = useState(getAuditLog());
  const [toVerify, setToVerify] = useState(null);
  const requests = getAdminRequests();

  // ---- donor numbers ----
  const inCooldown = (d) => d.lastDonation && isInCooldown(d.lastDonation, d.gender);
  const availableDonors = donors.filter(
    (d) => d.status === "Verified" && d.available && !inCooldown(d)
  );
  const cooldownCount = donors.filter((d) => d.status !== "Blocked" && inCooldown(d)).length;
  const pendingDonors = donors.filter((d) => d.status === "Pending");

  const chartData = bloodGroups.map((g) => ({
    group: g,
    count: availableDonors.filter((d) => d.bloodGroup === g).length,
  }));

  // ---- request numbers ----
  const countStatus = (s) => requests.filter((r) => r.status === s).length;
  const openRequests = requests.filter((r) => r.status === "Open" || r.status === "In Progress");
  const criticalCount = openRequests.filter((r) => r.urgency === "Critical").length;
  const removedCount = log.filter((a) => a.action === "Delete request").length;

  const statusRows = [
    { label: "Open", count: countStatus("Open"), bar: "bg-amber-500", dot: "bg-amber-500" },
    { label: "In progress", count: countStatus("In Progress"), bar: "bg-info", dot: "bg-info" },
    { label: "Fulfilled", count: countStatus("Fulfilled"), bar: "bg-success", dot: "bg-success" },
    { label: "Closed", count: countStatus("Closed"), bar: "bg-slate-500", dot: "bg-slate-500" },
    { label: "Removed", count: removedCount, bar: "bg-brand", dot: "bg-brand" },
  ];
  const maxStatus = Math.max(...statusRows.map((r) => r.count), 1);

  const handleVerify = (reason) => {
    // TODO: backend তৈরি হলে এখানে axios দিয়ে PATCH /admin/users/:id call হবে
    setDonors(setDonorStatus(toVerify.id, "Verified"));
    addAuditLog({ action: "Verify donor", target: toVerify.name, reason, by: user.name });
    setLog(getAuditLog());
    toast.success(`${toVerify.name} is now Verified.`);
    setToVerify(null);
  };

  const initials = (name) =>
    name
      .split(" ")
      .map((p) => p[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-bold">Admin Dashboard</h1>
      <p className="text-sm text-muted">Platform overview</p>

      {/* KPI cards */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatCard
          label="Total donors"
          value={donors.length}
          sub={`${pendingDonors.length} waiting for verification`}
          icon={Users}
          tone="red"
        />
        <StatCard
          label="Available now"
          value={availableDonors.length}
          sub={`${cooldownCount} in cooldown`}
          icon={HeartPulse}
          tone="green"
        />
        <StatCard
          label="Open requests"
          value={openRequests.length}
          sub={`${criticalCount} critical`}
          icon={Droplet}
          tone="amber"
        />
        <StatCard
          label="Fulfilled"
          value={countStatus("Fulfilled")}
          sub="all time (prototype data)"
          icon={CheckCircle2}
          tone="blue"
        />
        <StatCard
          label="AI success rate"
          value={aiStats.successRate}
          sub={aiStats.fallbackNote}
          icon={Sparkles}
          tone="violet"
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {/* donors by blood group */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="font-semibold">Donors by blood group</h2>
          <p className="text-xs text-muted">Available donors only</p>
          <div className="mt-4 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 20, right: 8, left: -24, bottom: 0 }}>
                <XAxis dataKey="group" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: "#f1f5f9" }} />
                <Bar dataKey="count" name="Donors" fill="#b91c1c" radius={[4, 4, 0, 0]}>
                  <LabelList dataKey="count" position="top" fontSize={12} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* requests by status */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="font-semibold">Requests by status</h2>
          <div className="mt-4 space-y-4">
            {statusRows.map((r) => (
              <div key={r.label}>
                <div className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2">
                    <span className={`h-2 w-2 rounded-full ${r.dot}`} />
                    {r.label}
                  </span>
                  <span className="font-semibold">{r.count}</span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-slate-100">
                  <div
                    className={`h-2 rounded-full ${r.bar}`}
                    style={{ width: `${(r.count / maxStatus) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* pending verification */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Pending verification</h2>
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">
              {pendingDonors.length}
            </span>
          </div>
          {pendingDonors.length === 0 ? (
            <p className="mt-6 text-center text-sm text-muted">
              No accounts are waiting for verification.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {pendingDonors.slice(0, 4).map((d) => (
                <li key={d.id} className="flex items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold">
                    {initials(d.name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{d.name}</p>
                    <p className="truncate text-xs text-muted">
                      Donor · {d.bloodGroup} · {d.location}
                    </p>
                  </div>
                  <button
                    onClick={() => setToVerify(d)}
                    className="rounded-lg border border-success px-3 py-1 text-xs font-semibold text-success hover:bg-green-50"
                  >
                    Verify
                  </button>
                </li>
              ))}
            </ul>
          )}
          {pendingDonors.length > 4 && (
            <Link to="/admin/donors" className="mt-4 block text-sm font-medium text-brand">
              View all
            </Link>
          )}
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {/* recent admin actions */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Recent admin actions</h2>
            <Link to="/admin/audit" className="text-sm font-medium text-brand">
              Audit log
            </Link>
          </div>
          {log.length === 0 ? (
            <p className="mt-6 text-center text-sm text-muted">
              No admin actions yet. Verify, block or remove something to see it here.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[480px] text-left text-sm">
                <thead>
                  <tr className="border-b text-muted">
                    <th className="py-2 pr-3">Time</th>
                    <th className="py-2 pr-3">Action</th>
                    <th className="py-2 pr-3">Reason</th>
                    <th className="py-2">Result</th>
                  </tr>
                </thead>
                <tbody>
                  {log.slice(0, 4).map((a) => {
                    const info = resultInfo[a.action] || {
                      label: "Done",
                      color: "bg-slate-100 text-slate-700",
                    };
                    return (
                      <tr key={a.id} className="border-b last:border-0">
                        <td className="py-2 pr-3 whitespace-nowrap">{timeLabel(a.createdAt)}</td>
                        <td className="py-2 pr-3">
                          {a.action}: {a.target}
                        </td>
                        <td className="py-2 pr-3">{a.reason}</td>
                        <td className="py-2">
                          <span
                            className={`rounded-full px-2 py-1 text-xs font-semibold ${info.color}`}
                          >
                            {info.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* AI performance */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">AI performance</h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-2 py-0.5 text-xs font-semibold text-ai">
              <Sparkles size={12} /> Gemini
            </span>
          </div>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Donor ranking calls (7 days)</dt>
              <dd className="font-semibold">{aiStats.rankingCalls}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Free-text parsing calls</dt>
              <dd className="font-semibold">{aiStats.parsingCalls}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Average response time</dt>
              <dd className="font-semibold">{aiStats.avgResponse}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Fallback used</dt>
              <dd className="font-semibold">{aiStats.fallbackUsed} times</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Invalid AI output</dt>
              <dd className="font-semibold">{aiStats.invalidOutput} times</dd>
            </div>
          </dl>
          <p className="mt-4 text-xs text-slate-400">
            Prototype values until the AI logs are connected.
          </p>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(toVerify)}
        title={toVerify ? `Verify ${toVerify.name}?` : ""}
        message="This donor will appear in donor matching."
        confirmText="Verify"
        askReason
        onConfirm={handleVerify}
        onCancel={() => setToVerify(null)}
      />
    </div>
  );
}