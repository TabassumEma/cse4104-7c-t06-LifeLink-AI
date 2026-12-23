import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bell, CheckCheck } from "lucide-react";
import AppShell from "../../components/layout/AppShell.jsx";
import Card from "../../components/common/Card.jsx";
import Button from "../../components/common/Button.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import Loader from "../../components/common/Loader.jsx";
import Pagination from "../../components/common/Pagination.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import * as notificationService from "../../services/notificationService.js";
import { formatDateTimeBD, timeAgo } from "../../utils/formatters.js";

function requestLink(role, requestId) {
  if (!requestId) return null;
  if (role === "donor") return `/donor/requests/${requestId}`;
  if (role === "admin") return null;
  return `/requester/requests/${requestId}`;
}

export default function NotificationsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ items: [], unread_count: 0, pagination: null });
  const [loading, setLoading] = useState(true);
  const [marking, setMarking] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await notificationService.listNotifications({ page, limit: 15, ...(unreadOnly && { unread_only: true }) }));
    } catch (err) {
      showToast(err.message || "Could not load notifications", "error");
    } finally {
      setLoading(false);
    }
  }, [page, unreadOnly, showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const markOne = async (n) => {
    if (n.is_read) return;
    try {
      await notificationService.markRead(n.notification_id);
      setData((p) => ({
        ...p,
        unread_count: Math.max(0, p.unread_count - 1),
        items: p.items.map((x) => (x.notification_id === n.notification_id ? { ...x, is_read: true } : x)),
      }));
    } catch (err) {
      showToast(err.message || "Could not update notification", "error");
    }
  };

  const markAll = async () => {
    setMarking(true);
    try {
      const res = await notificationService.markAllRead();
      showToast(`${res.updated} notification(s) marked as read`, "success");
      await load();
    } catch (err) {
      showToast(err.message || "Could not update notifications", "error");
    } finally {
      setMarking(false);
    }
  };

  return (
    <AppShell title="Notifications" subtitle={`${data.unread_count} unread`}>
      <Card>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex gap-1.5" role="tablist">
            {[
              { v: false, label: "All" },
              { v: true, label: `Unread (${data.unread_count})` },
            ].map((t) => (
              <button
                key={t.label}
                role="tab"
                aria-selected={unreadOnly === t.v}
                onClick={() => {
                  setUnreadOnly(t.v);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                  unreadOnly === t.v ? "bg-brand text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <Button variant="secondary" size="sm" leftIcon={<CheckCheck size={14} />} onClick={markAll} loading={marking} disabled={!data.unread_count}>
            Mark all as read
          </Button>
        </div>

        {loading ? (
          <Loader />
        ) : data.items.length === 0 ? (
          <EmptyState icon={Bell} title={unreadOnly ? "You're all caught up" : "No notifications yet"} message="Updates about requests and your account appear here." />
        ) : (
          <ul className="divide-y divide-slate-100">
            {data.items.map((n) => {
              const link = requestLink(user?.role, n.request_id);
              return (
                <li key={n.notification_id} className={`py-3 px-2 -mx-2 rounded-lg flex gap-3 ${n.is_read ? "" : "bg-red-50/40"}`}>
                  <span className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${n.is_read ? "bg-slate-300" : "bg-brand"}`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="text-sm font-semibold text-ink">{n.title}</p>
                      <span className="text-[11px] text-slate-400" title={formatDateTimeBD(n.sent_at)}>
                        {timeAgo(n.sent_at)}
                      </span>
                    </div>
                    <p className="text-sm text-slate-600 mt-0.5">{n.message}</p>
                    <div className="mt-1.5 flex gap-3 text-xs">
                      {link && (
                        <Link to={link} onClick={() => markOne(n)} className="font-semibold text-brand hover:underline">
                          View request
                        </Link>
                      )}
                      {!n.is_read && (
                        <button onClick={() => markOne(n)} className="font-semibold text-slate-500 hover:text-ink cursor-pointer">
                          Mark as read
                        </button>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <Pagination pagination={data.pagination} onPageChange={setPage} />
      </Card>
    </AppShell>
  );
}
