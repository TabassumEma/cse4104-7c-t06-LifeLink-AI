import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FileText, Plus } from "lucide-react";
import AppShell from "../../components/layout/AppShell.jsx";
import Card from "../../components/common/Card.jsx";
import Button from "../../components/common/Button.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import Loader from "../../components/common/Loader.jsx";
import Pagination from "../../components/common/Pagination.jsx";
import RequestCard from "../../components/requests/RequestCard.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import * as requestService from "../../services/requestService.js";

const TABS = [
  { value: "", label: "All" },
  { value: "open", label: "Open" },
  { value: "in_progress", label: "In Progress" },
  { value: "fulfilled", label: "Fulfilled" },
  { value: "cancelled", label: "Cancelled" },
];

export default function MyRequestsPage() {
  const { showToast } = useToast();
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ items: [], pagination: null });
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await requestService.listMyRequests({ page, limit: 10, ...(status && { status }) });
      setData(res);
    } catch (err) {
      showToast(err.message || "Could not load requests", "error");
    } finally {
      setLoading(false);
    }
  }, [page, status, showToast]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <AppShell title="My Requests" subtitle="All blood requests you have posted">
      <Card>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex gap-1.5 overflow-x-auto pb-1" role="tablist">
            {TABS.map((t) => (
              <button
                key={t.value}
                role="tab"
                aria-selected={status === t.value}
                onClick={() => {
                  setStatus(t.value);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer ${
                  status === t.value ? "bg-brand text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <Link to="/requester/requests/new">
            <Button size="sm" leftIcon={<Plus size={14} />}>
              New Request
            </Button>
          </Link>
        </div>

        {loading ? (
          <Loader />
        ) : data.items.length === 0 ? (
          <EmptyState icon={FileText} title="No requests found" message="Requests matching this filter will appear here." />
        ) : (
          <div className="space-y-3">
            {data.items.map((r) => (
              <RequestCard key={r.request_id} request={r} to={`/requester/requests/${r.request_id}`} />
            ))}
          </div>
        )}
        <Pagination pagination={data.pagination} onPageChange={setPage} />
      </Card>
    </AppShell>
  );
}
