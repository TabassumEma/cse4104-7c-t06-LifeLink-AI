import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Droplet, UserCheck, Sparkles, CheckCircle2, FileText } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import EmptyState from "../../components/ui/EmptyState";
import { PageLoader } from "../../components/ui/Spinner";
import { getMyRequests } from "../../utils/myRequestStore";

const tones = {
  red: "bg-red-50 text-brand",
  green: "bg-green-50 text-success",
  violet: "bg-violet-50 text-ai",
  blue: "bg-blue-50 text-info",
};

const urgencyColor = {
  Critical: "bg-red-100 text-red-700",
  Urgent: "bg-amber-100 text-amber-800",
  Normal: "bg-slate-100 text-slate-700",
};

const statusColor = {
  Open: "bg-amber-100 text-amber-800",
  "In Progress": "bg-blue-100 text-blue-800",
  Fulfilled: "bg-green-100 text-green-800",
  Closed: "bg-slate-200 text-slate-700",
};

const statuses = ["All", "Open", "In Progress", "Fulfilled", "Closed"];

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

export default function RequesterDashboard() {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("All");

  // TODO: backend তৈরি হলে এখানে axios দিয়ে GET /requests/mine call হবে
  useEffect(() => {
    const timer = setTimeout(() => {
      setRequests(getMyRequests());
      setLoading(false);
    }, 500);
    return () => clearTimeout(timer);
  }, []);

  const firstName = user.name.split(" ")[0];

  const active = requests.filter((r) => r.status === "Open" || r.status === "In Progress");
  const critical = active.filter((r) => r.urgency === "Critical").length;
  const committedTotal = active.reduce((sum, r) => sum + r.committed, 0);
  const withDonors = active.find((r) => r.committed > 0);
  const notifiedTotal = active.reduce((sum, r) => sum + r.notified, 0);
  const fulfilled = requests.filter((r) => r.status === "Fulfilled").length;

  const shown = status === "All" ? requests : requests.filter((r) => r.status === status);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Hello, {firstName}</h1>
          <p className="text-sm text-muted">Track your blood requests and see who is coming.</p>
        </div>
        <Link
          to="/requester/new"
          className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark"
        >
          <Plus size={18} /> New Blood Request
        </Link>
      </div>

      {loading ? (
        <PageLoader label="Loading your requests..." />
      ) : (
        <>
          {/* summary cards */}
          <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard
              label="Active requests"
              value={active.length}
              sub={`${critical} critical`}
              icon={Droplet}
              tone="red"
            />
            <StatCard
              label="Donors committed"
              value={committedTotal}
              sub={withDonors ? `for request #${withDonors.id}` : "no donors yet"}
              icon={UserCheck}
              tone="green"
            />
            <StatCard
              label="Donors notified"
              value={notifiedTotal}
              sub="ranked by AI"
              icon={Sparkles}
              tone="violet"
            />
            <StatCard
              label="Fulfilled"
              value={fulfilled}
              sub="all time"
              icon={CheckCircle2}
              tone="blue"
            />
          </div>

          {/* AI assistant banner */}
          <div className="mt-6 flex flex-col gap-4 rounded-xl border border-violet-200 bg-violet-50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="rounded-lg bg-white p-2 text-ai">
                <Sparkles size={20} />
              </span>
              <div>
                <p className="font-semibold text-ai">Need blood fast? Just paste your message.</p>
                <p className="text-sm text-ai/80">
                  The AI Request Assistant reads text like “2 bag B+ lagbe KMCH e ajke raat e” and
                  fills the form for you.
                </p>
              </div>
            </div>
            <Link
              to="/requester/new"
              className="shrink-0 rounded-lg bg-ai px-4 py-2 text-center text-sm font-semibold text-white hover:opacity-90"
            >
              Try AI Assistant
            </Link>
          </div>

          {/* my requests */}
          <div className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-semibold">My Requests</h2>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                aria-label="Filter by status"
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand focus:outline-none"
              >
                {statuses.map((s) => (
                  <option key={s} value={s}>{s === "All" ? "All status" : s}</option>
                ))}
              </select>
            </div>

            {requests.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  icon={FileText}
                  title="No requests yet"
                  message="Post your first blood request and we will find donors for you."
                  action={
                    <Link
                      to="/requester/new"
                      className="inline-block rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark"
                    >
                      New Blood Request
                    </Link>
                  }
                />
              </div>
            ) : shown.length === 0 ? (
              <p className="mt-6 text-center text-sm text-muted">
                No requests with status “{status}”.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead>
                    <tr className="border-b bg-slate-50 text-muted">
                      <th className="px-3 py-3">ID</th>
                      <th className="px-3 py-3">Group</th>
                      <th className="px-3 py-3">Hospital</th>
                      <th className="px-3 py-3">Urgency</th>
                      <th className="px-3 py-3">Donors committed</th>
                      <th className="px-3 py-3">Status</th>
                      <th className="px-3 py-3"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {shown.map((r) => (
                      <tr key={r.id} className="border-b last:border-0">
                        <td className="px-3 py-3 font-semibold">#{r.id}</td>
                        <td className="px-3 py-3">
                          <span className="rounded bg-brand px-2 py-0.5 text-xs font-bold text-white">
                            {r.bloodGroup}
                          </span>
                        </td>
                        <td className="px-3 py-3">{r.hospital}</td>
                        <td className="px-3 py-3">
                          <span
                            className={`rounded-full px-2 py-1 text-xs font-semibold ${urgencyColor[r.urgency]}`}
                          >
                            {r.urgency}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-2">
                            <div className="h-2 w-24 rounded-full bg-slate-100">
                              <div
                                className="h-2 rounded-full bg-brand"
                                style={{
                                  width: `${Math.min(100, (r.committed / r.needed) * 100)}%`,
                                }}
                              />
                            </div>
                            <span className="text-xs text-muted">
                              {r.committed}/{r.needed}
                            </span>
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className={`rounded-full px-2 py-1 text-xs font-semibold ${statusColor[r.status]}`}
                          >
                            {r.status}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          <Link
                            to={`/requester/requests/${r.id}`}
                            className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-semibold hover:bg-slate-50"
                          >
                            Open
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}