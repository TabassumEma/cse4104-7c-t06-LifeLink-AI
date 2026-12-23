import { useCallback, useEffect, useState } from "react";
import { HeartHandshake, Search, Sparkles } from "lucide-react";
import AppShell from "../../components/layout/AppShell.jsx";
import Card from "../../components/common/Card.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import Loader from "../../components/common/Loader.jsx";
import { AiBadge, StatusBadge } from "../../components/common/Badge.jsx";
import RequestCard from "../../components/requests/RequestCard.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import * as donorService from "../../services/donorService.js";
import * as requestService from "../../services/requestService.js";
import { canDonateTo } from "../../utils/blood.js";

export default function DonorRequestsPage() {
  const { donorProfile } = useAuth();
  const { showToast } = useToast();
  const [tab, setTab] = useState("matched");
  const [matched, setMatched] = useState([]);
  const [openRequests, setOpenRequests] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [m, all] = await Promise.all([donorService.getMatchedRequests(), requestService.listRequests({ limit: 100 })]);
      setMatched(Array.isArray(m) ? m : []);
      setOpenRequests(all.items || []);
    } catch (err) {
      showToast(err.message || "Could not load requests", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const myGroup = donorProfile?.blood_group;
  const matchedIds = new Set(matched.map((r) => r.request_id));
  const compatible = openRequests.filter((r) => !matchedIds.has(r.request_id) && (!myGroup || canDonateTo(myGroup, r.blood_group)));
  const list = (tab === "matched" ? matched : compatible).filter((r) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return [r.hospital_name, r.hospital_district, r.blood_group, r.patient_name].some((v) => v?.toLowerCase().includes(q));
  });

  return (
    <AppShell title="Requests for Me" subtitle="Blood requests you can help with" matchCount={matched.length}>
      <Card>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
          <div className="flex gap-1.5" role="tablist">
            {[
              { key: "matched", label: `Matched for me (${matched.length})` },
              { key: "open", label: `Other compatible (${compatible.length})` },
            ].map((t) => (
              <button
                key={t.key}
                role="tab"
                aria-selected={tab === t.key}
                onClick={() => setTab(t.key)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer ${
                  tab === t.key ? "bg-brand text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="relative w-full md:w-64">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search hospital, district..."
              aria-label="Search requests"
              className="w-full min-h-[38px] rounded-lg border border-slate-300 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:border-brand focus:ring-brand/20"
            />
          </div>
        </div>

        {tab === "matched" && (
          <p className="mb-4 text-xs text-violet-800 bg-violet-50 border border-violet-200 rounded-lg px-3 py-2 inline-flex items-center gap-1.5">
            <Sparkles size={13} /> These requests were matched to you based on your blood group, location and availability.
          </p>
        )}

        {loading ? (
          <Loader />
        ) : list.length === 0 ? (
          <EmptyState
            icon={HeartHandshake}
            title={tab === "matched" ? "No matched requests right now" : "No other compatible requests"}
            message="Keep your availability on – we will notify you as soon as someone near you needs your blood group."
          />
        ) : (
          <div className="space-y-3">
            {list.map((r) => (
              <RequestCard
                key={r.request_id}
                request={r}
                to={`/donor/requests/${r.request_id}`}
                footer={
                  <div className="flex flex-wrap items-center gap-2">
                    {tab === "matched" && <AiBadge label={r.rank ? `Rank #${r.rank}` : "Matched"} />}
                    {r.distance_km != null && (
                      <span className="text-xs text-slate-500">{Number(r.distance_km).toFixed(1)} km away</span>
                    )}
                    {r.my_response && <StatusBadge status={r.my_response} />}
                  </div>
                }
              />
            ))}
          </div>
        )}
      </Card>
    </AppShell>
  );
}
