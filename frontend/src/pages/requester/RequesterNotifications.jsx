import { useState } from "react";
import { Link } from "react-router-dom";
import { Bell } from "lucide-react";
import EmptyState from "../../components/ui/EmptyState";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import { useToast } from "../../components/ui/Toast";
import {
  useRequesterNotifications,
  markRequesterRead,
  markAllRequesterRead,
  removeRequesterNotification,
  clearAllRequester,
} from "../../utils/requesterNotificationStore";
import { now } from "../../utils/clock";
import { formatDate } from "../../utils/cooldown";

const typeInfo = {
  donor_going: { label: "Donor going", color: "bg-green-100 text-green-800" },
  donor_cancelled: { label: "Donor cancelled", color: "bg-amber-100 text-amber-800" },
  request_fulfilled: { label: "Fulfilled", color: "bg-blue-100 text-blue-800" },
  request_posted: { label: "Request posted", color: "bg-red-100 text-red-700" },
  ai_ranked: { label: "AI", color: "bg-violet-100 text-ai" },
  account: { label: "Account", color: "bg-slate-200 text-slate-700" },
};

function timeAgo(iso) {
  const minutes = Math.floor((now() - new Date(iso)) / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours > 1 ? "s" : ""} ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} day${days > 1 ? "s" : ""} ago`;
  return formatDate(new Date(iso));
}

export default function RequesterNotifications() {
  const items = useRequesterNotifications();
  const toast = useToast();
  const [filter, setFilter] = useState("all");
  const [clearOpen, setClearOpen] = useState(false);

  const unread = items.filter((n) => !n.read).length;
  const shown = filter === "unread" ? items.filter((n) => !n.read) : items;

  const handleMarkAll = () => {
    markAllRequesterRead();
    toast.success("All notifications marked as read.");
  };

  const handleClear = () => {
    clearAllRequester();
    setClearOpen(false);
    toast.success("All notifications deleted.");
  };

  const filterButton = (value, label) => (
    <button
      onClick={() => setFilter(value)}
      className={`rounded-full px-4 py-1 text-sm font-medium ${
        filter === value ? "bg-brand text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Notifications</h1>
          <p className="text-sm text-muted">
            {unread > 0 ? `${unread} unread` : "You are all caught up"}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleMarkAll}
            disabled={unread === 0}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50 disabled:opacity-50"
          >
            Mark all as read
          </button>
          <button
            onClick={() => setClearOpen(true)}
            disabled={items.length === 0}
            className="rounded-lg border border-brand px-3 py-2 text-sm font-medium text-brand hover:bg-brand/10 disabled:opacity-50"
          >
            Clear all
          </button>
        </div>
      </div>

      <div className="mt-4 flex gap-2">
        {filterButton("all", `All (${items.length})`)}
        {filterButton("unread", `Unread (${unread})`)}
      </div>

      {shown.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            icon={Bell}
            title={filter === "unread" ? "No unread notifications" : "No notifications yet"}
            message="You will be notified when donors respond to your requests."
          />
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {shown.map((n) => {
            const info = typeInfo[n.type] || typeInfo.account;
            return (
              <div
                key={n.id}
                className={`rounded-xl border border-slate-200 bg-white p-4 ${
                  n.read ? "" : "border-l-4 border-l-brand"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className={`rounded-full px-2 py-1 text-xs font-semibold ${info.color}`}>
                    {info.label}
                  </span>
                  <span className="text-xs text-muted">{timeAgo(n.createdAt)}</span>
                </div>
                <h2 className={`mt-2 ${n.read ? "font-medium" : "font-bold"}`}>{n.title}</h2>
                <p className="mt-1 text-sm text-muted">{n.message}</p>
                <div className="mt-3 flex flex-wrap gap-4 text-sm">
                  {n.link && (
                    <Link
                      to={n.link}
                      onClick={() => markRequesterRead(n.id)}
                      className="font-medium text-brand"
                    >
                      View
                    </Link>
                  )}
                  {!n.read && (
                    <button
                      onClick={() => markRequesterRead(n.id)}
                      className="text-muted hover:underline"
                    >
                      Mark as read
                    </button>
                  )}
                  <button
                    onClick={() => removeRequesterNotification(n.id)}
                    className="text-muted hover:underline"
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={clearOpen}
        title="Delete all notifications?"
        message="This removes every notification from your list."
        confirmText="Delete all"
        danger
        onConfirm={handleClear}
        onCancel={() => setClearOpen(false)}
      />
    </div>
  );
}