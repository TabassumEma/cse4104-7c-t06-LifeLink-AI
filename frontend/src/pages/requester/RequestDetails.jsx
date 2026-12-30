import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  Building2,
  Clock,
  Bell,
  MapPin,
  Phone,
  Lock,
  Sparkles,
  RefreshCw,
  X,
  ShieldCheck,
  BadgeCheck,
  CheckCircle2,
  FileText,
  AlertTriangle,
} from "lucide-react";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import EmptyState from "../../components/ui/EmptyState";
import { PageLoader } from "../../components/ui/Spinner";
import Spinner from "../../components/ui/Spinner";
import { useToast } from "../../components/ui/Toast";
import { hospitals } from "../../data/hospitals";
import { rankDonors } from "../../utils/donorRanking";
import { getMyRequestById, updateMyRequest } from "../../utils/myRequestStore";
import { now } from "../../utils/clock";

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

function describeTime(value) {
  if (!value) return "Not specified";
  const d = new Date(value);
  const base = now();
  const tomorrow = new Date(base.getTime() + 86400000);
  const time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  if (d.toDateString() === base.toDateString()) return `Today, ${time}`;
  if (d.toDateString() === tomorrow.toDateString()) return `Tomorrow, ${time}`;
  return `${d.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}, ${time}`;
}

export default function RequestDetails() {
  const { id } = useParams();
  const toast = useToast();

  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [radius, setRadius] = useState(25);
  const [finding, setFinding] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [matchMethod, setMatchMethod] = useState("ai");

  useEffect(() => {
    const timer = setTimeout(() => {
      const data = getMyRequestById(id);
      setRequest(data);
      if (data?.match_method) {
        setMatchMethod(data.match_method);
      }
      setLoading(false);
    }, 500);
    return () => clearTimeout(timer);
  }, [id]);

  const district =
    request?.district || hospitals.find((h) => h.name === request?.hospital)?.district;

  const ranked = request ? rankDonors(request.bloodGroup, district, radius) : [];
  const isFallback = matchMethod === "fallback";

  useEffect(() => {
    if (!request) return;
    if (request.status === "Open" && request.notified === 0 && ranked.length > 0) {
      setRequest(updateMyRequest(request.id, { notified: Math.min(10, ranked.length) }));
    }
  }, [request, ranked.length]);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8">
        <PageLoader label="Loading request..." />
      </div>
    );
  }

  if (!request) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8">
        <EmptyState
          icon={FileText}
          title="Request not found"
          message="This request does not exist or was removed."
          action={
            <Link
              to="/requester/dashboard"
              className="inline-block rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark"
            >
              Back to dashboard
            </Link>
          }
        />
      </div>
    );
  }

  const finished = request.status === "Fulfilled" || request.status === "Closed";
  const percent = Math.min(100, (request.committed / request.needed) * 100);
  const stillNeeded = Math.max(0, request.needed - request.committed);

  const handleCancel = () => {
    setRequest(updateMyRequest(request.id, { status: "Closed" }));
    setCancelOpen(false);
    toast.success(`Request #${request.id} has been cancelled.`);
  };

  const handleFindMore = () => {
    setFinding(true);
    setTimeout(() => {
      const before = ranked.length;
      const after = rankDonors(request.bloodGroup, district, 50);
      setRadius(50);
      setRequest(updateMyRequest(request.id, { notified: Math.min(12, after.length) }));
      const extra = after.length - before;
      toast.success(
        extra > 0
          ? `Search widened to 50 km. ${extra} more donor${extra > 1 ? "s" : ""} found.`
          : "Search widened to 50 km. No new donors found."
      );
      setFinding(false);
    }, 1000);
  };

  const simulateGoing = () => {
    if (request.committed >= request.needed) return;
    const committed = request.committed + 1;
    setRequest(
      updateMyRequest(request.id, {
        committed,
        status: committed >= request.needed ? "Fulfilled" : "In Progress",
      })
    );
    toast.success(
      committed >= request.needed
        ? "Enough donors committed. The request is now fulfilled."
        : "A donor tapped I'm Going."
    );
  };

  const simulateCancel = () => {
    if (request.committed === 0) return;
    const committed = request.committed - 1;
    setRequest(
      updateMyRequest(request.id, {
        committed,
        status: committed === 0 ? "Open" : "In Progress",
      })
    );
    toast.success("A donor cancelled. The request is open again.");
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <Link to="/requester/dashboard" className="text-sm font-medium text-brand">
        ← Back to dashboard
      </Link>

      <div className="mt-4 rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-brand text-xl font-bold text-white">
              {request.bloodGroup}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-bold">
                  Request #{request.id} · {request.needed} bag{request.needed > 1 ? "s" : ""} for{" "}
                  {request.patientName}
                </h1>
                <span
                  className={`rounded-full px-2 py-1 text-xs font-semibold ${urgencyColor[request.urgency]}`}
                >
                  {request.urgency}
                </span>
                <span
                  className={`rounded-full px-2 py-1 text-xs font-semibold ${statusColor[request.status]}`}
                >
                  {request.status}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
                <span className="inline-flex items-center gap-1">
                  <Building2 size={14} /> {request.hospital}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock size={14} /> Needed by {describeTime(request.neededBy)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Bell size={14} /> {request.notified} donors notified
                </span>
              </div>
            </div>
          </div>

          <div className="lg:w-64">
            <div className="flex justify-between text-sm font-semibold">
              <span>Donors committed</span>
              <span>
                {request.committed} / {request.needed}
              </span>
            </div>
            <div className="mt-2 h-2 rounded-full bg-slate-100">
              <div className="h-2 rounded-full bg-brand" style={{ width: `${percent}%` }} />
            </div>
            <p className="mt-2 text-xs text-muted">
              {request.status === "Fulfilled"
                ? "Enough donors have committed. This request is complete."
                : request.status === "Closed"
                ? "This request is closed."
                : `Request closes automatically when ${stillNeeded} more donor${
                    stillNeeded > 1 ? "s" : ""
                  } commit.`}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold">Recommended donors</h2>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${
                isFallback ? "bg-amber-100 text-amber-800" : "bg-violet-100 text-ai"
              }`}
            >
              {isFallback ? <AlertTriangle size={12} /> : <Sparkles size={12} />}
              {isFallback ? "Rule-based Fallback" : "Ranked by Gemini AI"}
            </span>
          </div>
          <p className="mt-1 text-xs text-muted">
            {ranked.length} eligible donor{ranked.length === 1 ? "" : "s"} within {radius} km ·
            updated just now
          </p>
        </div>

        {!finished && (
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setCancelOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold hover:bg-slate-50"
            >
              <X size={16} /> Cancel request
            </button>
            <button
              onClick={handleFindMore}
              disabled={finding || radius >= 50}
              className="inline-flex items-center gap-2 rounded-lg bg-ai px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60"
            >
              {finding ? (
                <Spinner size={16} label="Searching..." />
              ) : (
                <>
                  <RefreshCw size={16} /> {radius >= 50 ? "Searched within 50 km" : "Find more donors"}
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {isFallback && (
        <div className="mt-4 flex items-center gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900">
          <AlertTriangle size={18} className="shrink-0 text-amber-600" />
          <span>AI এখন পাওয়া যাচ্ছে না, নিয়ম অনুযায়ী তালিকা দেখানো হচ্ছে</span>
        </div>
      )}

      {ranked.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            icon={Sparkles}
            title="No eligible donors found yet"
            message={
              district !== "Khulna"
                ? "In this prototype, sample donors exist only around Khulna hospitals."
                : "No verified, available donors match this blood group within the search area."
            }
          />
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {ranked.map((d, index) => {
            const going = index < request.committed;
            const notified = index < Math.max(request.notified, request.committed);

            return (
              <div
                key={d.id}
                className={`rounded-xl border bg-white p-4 ${
                  going ? "border-green-400" : "border-slate-200"
                }`}
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
                  <div className="flex flex-1 items-start gap-3">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                        index === 0 ? "bg-brand text-white" : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      #{index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold">{d.name}</span>
                        <span className="rounded bg-brand px-2 py-0.5 text-xs font-bold text-white">
                          {d.bloodGroup}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                            d.exact ? "bg-green-100 text-green-800" : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {d.exact ? "Exact match" : "Compatible match"}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-xs font-semibold text-info">
                          <BadgeCheck size={12} /> Verified
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs text-muted">
                          <MapPin size={12} /> {d.distanceKm.toFixed(1)} km
                        </span>
                      </div>
                      <p className="mt-2 flex items-start gap-2 rounded-lg bg-violet-50 px-3 py-2 text-sm text-ai">
                        <Sparkles size={14} className="mt-0.5 shrink-0" />
                        <span>
                          <b>{isFallback ? "Matching reason:" : "Why recommended:"}</b> {d.reason}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-6 lg:justify-end">
                    <div className="text-center">
                      <p className="text-2xl font-bold text-ai">{d.score}</p>
                      <div className="mt-1 h-1.5 w-16 rounded-full bg-violet-100">
                        <div
                          className="h-1.5 rounded-full bg-ai"
                          style={{ width: `${d.score}%` }}
                        />
                      </div>
                      <p className="mt-1 text-[11px] text-muted">
                        {isFallback ? "Rule score" : "AI score"}
                      </p>
                    </div>

                    <div className="w-36 text-right text-sm">
                      {going ? (
                        <>
                          <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-success">
                            <CheckCircle2 size={12} /> Going
                          </span>
                          <p className="mt-1 inline-flex items-center gap-1 font-semibold">
                            <Phone size={14} /> {d.phone}
                          </p>
                          <p className="text-[11px] text-muted">Phone shared after commit</p>
                        </>
                      ) : request.status === "Fulfilled" ? (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-muted">
                          No longer needed
                        </span>
                      ) : request.status === "Closed" ? (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-muted">
                          Request closed
                        </span>
                      ) : (
                        <>
                          <span
                            className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                              notified ? "bg-blue-50 text-info" : "bg-slate-100 text-muted"
                            }`}
                          >
                            {notified ? "Notified" : "Not notified yet"}
                          </span>
                          <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-muted">
                            <Lock size={11} /> Phone hidden
                          </p>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <p className="mt-4 flex items-start gap-2 text-xs text-muted">
        <ShieldCheck size={14} className="mt-0.5 shrink-0" />
        AI helps rank donors only. Blood compatibility and donor fitness are confirmed by hospital
        staff.
      </p>

      <div className="mt-8 rounded-xl border border-dashed border-slate-400 p-4">
        <h2 className="text-sm font-semibold text-slate-700">
          Prototype tools (remove before deployment)
        </h2>
        <p className="mt-1 text-xs text-muted">
          Use these controls to test AI mode, fallback banner, and donor actions.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            onClick={simulateGoing}
            disabled={finished || request.committed >= request.needed}
            className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-medium hover:bg-slate-200 disabled:opacity-50"
          >
            Simulate: a donor taps “I'm Going”
          </button>
          <button
            onClick={simulateCancel}
            disabled={request.status === "Closed" || request.committed === 0}
            className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-medium hover:bg-slate-200 disabled:opacity-50"
          >
            Simulate: a committed donor cancels
          </button>
          <button
            onClick={() => setMatchMethod(isFallback ? "ai" : "fallback")}
            className="rounded-lg bg-amber-100 px-3 py-2 text-xs font-medium text-amber-900 hover:bg-amber-200"
          >
            Toggle match_method: {isFallback ? "Switch to AI" : "Simulate Fallback"}
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={cancelOpen}
        title={`Cancel request #${request.id}?`}
        message="Donors will no longer be asked to respond. This cannot be undone."
        confirmText="Cancel request"
        cancelText="Keep request"
        danger
        onConfirm={handleCancel}
        onCancel={() => setCancelOpen(false)}
      />
    </div>
  );
}