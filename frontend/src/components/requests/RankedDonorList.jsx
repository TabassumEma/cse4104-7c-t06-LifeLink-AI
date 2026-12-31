import { AlertTriangle, MapPin, Sparkles, Users } from "lucide-react";
import Card, { CardHeader } from "../common/Card.jsx";
import EmptyState from "../common/EmptyState.jsx";
import { AiBadge, Badge, BloodGroupBadge, StatusBadge } from "../common/Badge.jsx";
import { maskName } from "../../utils/formatters.js";

function DonorRow({ donor, bloodGroup }) {
  const byAi = donor.match_method === "ai";
  const score = donor.score == null ? null : Math.round(donor.score);
  return (
    <li className={`rounded-xl border p-4 ${donor.response_status === "going" ? "border-green-400" : "border-slate-200"}`}>
      <div className="flex items-start gap-3">
        <span
          className={`w-9 h-9 shrink-0 rounded-full text-sm font-bold flex items-center justify-center ${
            donor.rank === 1 ? "bg-brand text-white" : "bg-slate-100 text-slate-700"
          }`}
        >
          {donor.rank ? `#${donor.rank}` : "–"}
        </span>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold text-ink">{maskName(donor.full_name)}</p>
            <BloodGroupBadge group={donor.blood_group} size="sm" />
            <Badge variant={donor.blood_group === bloodGroup ? "success" : "neutral"}>
              {donor.blood_group === bloodGroup ? "Exact match" : "Compatible"}
            </Badge>
            {donor.response_status && <StatusBadge status={donor.response_status} />}
          </div>
          <p className="mt-1 text-xs text-slate-500 inline-flex items-center gap-1">
            <MapPin size={12} className="shrink-0" />
            {[
              [donor.area, donor.district].filter(Boolean).join(", "),
              donor.distance_km != null && `${Number(donor.distance_km).toFixed(1)} km`,
              `${donor.total_donations ?? 0} donation${donor.total_donations === 1 ? "" : "s"}`,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        {score != null && (
          <div className="w-16 shrink-0 text-center">
            <p className={`text-xl font-bold ${byAi ? "text-ai" : "text-slate-700"}`}>{score}</p>
            <div className={`mt-1 h-1.5 rounded-full ${byAi ? "bg-violet-100" : "bg-slate-200"}`}>
              <div className={`h-1.5 rounded-full ${byAi ? "bg-ai" : "bg-slate-500"}`} style={{ width: `${score}%` }} />
            </div>
            <p className="mt-1 text-[11px] text-slate-500">{byAi ? "AI score" : "Rule score"}</p>
          </div>
        )}
      </div>
      {donor.reason && (
        <p className={`mt-3 flex items-start gap-2 rounded-lg px-3 py-2 text-xs ${byAi ? "bg-violet-50 text-ai" : "bg-slate-50 text-slate-600"}`}>
          {byAi && <Sparkles size={14} className="mt-0.5 shrink-0" />}
          <span>
            <b>{byAi ? "Why recommended:" : "Matching reason:"}</b> {donor.reason}
          </span>
        </p>
      )}
    </li>
  );
}

// Matched donors of one request. The badge and banner follow the match_method saved by the backend.
export default function RankedDonorList({ matches, bloodGroup, isActive }) {
  const ranked = matches.filter((m) => m.rank != null);
  const isFallback = ranked.length > 0 && ranked.every((m) => m.match_method === "fallback");

  return (
    <Card>
      <CardHeader
        title="Recommended donors"
        subtitle={`${ranked.length} eligible donor${ranked.length === 1 ? "" : "s"} with compatible blood`}
        action={
          ranked.length > 0 &&
          (isFallback ? (
            <Badge variant="warning">
              <AlertTriangle size={12} /> Rule-based
            </Badge>
          ) : (
            <AiBadge label="Ranked by Gemini AI" />
          ))
        }
      />
      {isFallback && (
        <div role="status" className="mt-4 flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900">
          <AlertTriangle size={18} className="shrink-0 mt-0.5 text-warning" />
          <span>AI এখন পাওয়া যাচ্ছে না, নিয়ম অনুযায়ী তালিকা দেখানো হচ্ছে</span>
        </div>
      )}
      {matches.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No eligible donors found yet"
          message={`No available donor can give ${bloodGroup} blood right now.${isActive ? " Try “Find more donors” again later." : ""}`}
        />
      ) : (
        <ul className="mt-4 space-y-3">
          {matches.map((m) => (
            <DonorRow key={m.match_id} donor={m} bloodGroup={bloodGroup} />
          ))}
        </ul>
      )}
      <p className="mt-4 text-xs text-slate-500">
        AI helps rank donors only. Blood compatibility and donor fitness are confirmed by hospital staff.
      </p>
    </Card>
  );
}
