import { useEffect, useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import api from "../../services/api";
import Spinner from "../../components/ui/Spinner";

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function fetchNotifications() {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/notifications");
      const list = Array.isArray(res.data)
        ? res.data
        : res.data?.notifications || [];
      setNotifications(list);
    } catch (err) {
      setError(err.message || "Failed to load notifications.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchNotifications();
  }, []);

  async function handleMarkAsRead(id) {
    setError("");
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
    } catch (err) {
      setError(err.message || "Failed to update notification.");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
        <p className="mt-1 text-sm text-slate-600">
          Stay updated on blood requests, matches, and donation reminders.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Spinner size={22} label="Loading notifications..." />
          </div>
        ) : notifications.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            No notifications yet.
          </div>
        ) : (
          notifications.map((n) => (
            <div
              key={n.id}
              className={`flex items-start justify-between gap-4 px-5 py-4 ${
                n.is_read ? "bg-white" : "bg-red-50/40"
              }`}
            >
              <div className="flex items-start gap-3">
                <Bell
                  className={`mt-0.5 h-5 w-5 shrink-0 ${
                    n.is_read ? "text-slate-400" : "text-red-700"
                  }`}
                />
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    {n.title || "Notification"}
                  </p>
                  <p className="mt-0.5 text-sm text-slate-600">{n.message}</p>
                </div>
              </div>

              {!n.is_read && (
                <button
                  onClick={() => handleMarkAsRead(n.id)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  Mark read
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}