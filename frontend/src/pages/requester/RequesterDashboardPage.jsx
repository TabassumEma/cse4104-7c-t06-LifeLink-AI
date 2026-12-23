import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Activity, CheckCircle2, FileText, Plus, Sparkles } from "lucide-react";
import AppShell from "../../components/layout/AppShell.jsx";
import Card, { CardHeader } from "../../components/common/Card.jsx";
import Button from "../../components/common/Button.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import Loader from "../../components/common/Loader.jsx";
import RequestCard from "../../components/requests/RequestCard.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import * as requestService from "../../services/requestService.js";
import * as notificationService from "../../services/notificationService.js";
import { getGreetingBD, timeAgo } from "../../utils/formatters.js";

function StatCard({ icon: Icon, label, value, tone }) {
  return (
    <Card padding="p-4">
      <div className="flex items-center gap-3">
        <span className={`w-10 h-10 rounded-lg flex items-center justify-center ${tone}`}>
          <Icon size={18} />
        </span>
        <div>
          <p className="text-2xl font-bold text-ink leading-none">{value}</p>
          <p className="text-xs text-slate-500 mt-1">{label}</p>
        </div>
      </div>
    </Card>
  );
}

export default function RequesterDashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [requests, setRequests] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [mine, notif] = await Promise.all([
        requestService.listMyRequests({ limit: 100 }),
        notificationService.listNotifications({ limit: 5 }),
      ]);
      setRequests(mine.items || []);
      setNotifications(notif.items || []);
    } catch (err) {
      showToast(err.message || "Could not load your dashboard", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const active = requests.filter((r) => ["open", "in_progress"].includes(r.status));
  const fulfilled = requests.filter((r) => r.status === "fulfilled");
  const firstName = (user?.full_name || "there").split(" ")[0];

  return (
    <AppShell title="Dashboard" subtitle="Track your blood requests and donor responses">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-ink">
            {getGreetingBD()}, {firstName}
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            {active.length
              ? `You have ${active.length} active request${active.length === 1 ? "" : "s"}. Matched donors are notified automatically.`
              : "Need blood? Post a request and we will notify compatible donors nearby."}
          </p>
        </div>
        <Link to="/requester/requests/new">
          <Button leftIcon={<Plus size={16} />}>New Blood Request</Button>
        </Link>
      </div>

      <div className="rounded-xl border border-violet-200 bg-violet-50 p-4 mb-6 flex items-start gap-3">
        <Sparkles size={18} className="text-ai shrink-0 mt-0.5" />
        <p className="text-sm text-violet-900">
          <span className="font-semibold">Smart donor matching is on.</span> Each new request is matched with eligible donors by
          blood compatibility, distance and availability. Gemini AI ranking and free-text form filling arrive in Week 08.
        </p>
      </div>

      {loading ? (
        <Loader label="Loading your requests..." />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            <StatCard icon={FileText} label="Total requests" value={requests.length} tone="bg-slate-100 text-slate-700" />
            <StatCard icon={Activity} label="Active requests" value={active.length} tone="bg-amber-50 text-warning" />
            <StatCard icon={CheckCircle2} label="Fulfilled" value={fulfilled.length} tone="bg-green-50 text-success" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-2">
              <CardHeader
                title="Active requests"
                subtitle="Progress updates as donors press “I'm Going”"
                action={
                  <Link to="/requester/requests" className="text-xs font-semibold text-brand hover:underline">
                    View all
                  </Link>
                }
              />
              <div className="mt-4 space-y-3">
                {active.length === 0 ? (
                  <EmptyState
                    title="No active requests"
                    message="When you post a blood request it will appear here with live donor progress."
                    action={
                      <Link to="/requester/requests/new">
                        <Button size="sm" leftIcon={<Plus size={14} />}>
                          Create request
                        </Button>
                      </Link>
                    }
                  />
                ) : (
                  active.map((r) => <RequestCard key={r.request_id} request={r} to={`/requester/requests/${r.request_id}`} />)
                )}
              </div>
            </Card>

            <Card>
              <CardHeader
                title="Recent updates"
                action={
                  <Link to="/notifications" className="text-xs font-semibold text-brand hover:underline">
                    All
                  </Link>
                }
              />
              <ul className="mt-4 space-y-3">
                {notifications.length === 0 ? (
                  <li className="text-xs text-slate-500">No notifications yet.</li>
                ) : (
                  notifications.map((n) => (
                    <li key={n.notification_id} className="flex gap-2.5">
                      <span className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${n.is_read ? "bg-slate-300" : "bg-brand"}`} />
                      <div>
                        <p className="text-sm font-semibold text-ink">{n.title}</p>
                        <p className="text-xs text-slate-600">{n.message}</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">{timeAgo(n.sent_at)}</p>
                      </div>
                    </li>
                  ))
                )}
              </ul>
            </Card>
          </div>
        </>
      )}
    </AppShell>
  );
}
