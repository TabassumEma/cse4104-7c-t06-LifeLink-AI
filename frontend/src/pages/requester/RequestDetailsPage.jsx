import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Building2, Clock, MapPin, Pencil, Phone, RefreshCw, Users, XCircle } from "lucide-react";
import AppShell from "../../components/layout/AppShell.jsx";
import Card, { CardHeader } from "../../components/common/Card.jsx";
import Button from "../../components/common/Button.jsx";
import ConfirmDialog from "../../components/common/ConfirmDialog.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import Loader from "../../components/common/Loader.jsx";
import { AiBadge, BloodGroupBadge, StatusBadge, UrgencyBadge } from "../../components/common/Badge.jsx";
import RequestProgress from "../../components/requests/RequestProgress.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import * as requestService from "../../services/requestService.js";
import { formatDateTimeBD, maskName } from "../../utils/formatters.js";

const ACTIVE = ["open", "in_progress"];

export default function RequestDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [request, setRequest] = useState(null);
  const [matches, setMatches] = useState([]);
  const [responses, setResponses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [busy, setBusy] = useState("");

  const load = useCallback(async () => {
    try {
      const [req, m, r] = await Promise.all([
        requestService.getRequest(id),
        requestService.getMatches(id),
        requestService.getResponses(id),
      ]);
      setRequest(req);
      setMatches(m || []);
      setResponses(r || []);
    } catch (err) {
      if (err.status === 404 || err.status === 403) setNotFound(true);
      else showToast(err.message || "Could not load request", "error");
    } finally {
      setLoading(false);
    }
  }, [id, showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCancel = async () => {
    setBusy("cancel");
    try {
      await requestService.cancelRequest(id);
      showToast("Request cancelled. Committed donors have been told they do not need to go.", "success", 6000);
      setCancelOpen(false);
      await load();
    } catch (err) {
      showToast(err.message || "Could not cancel request", "error");
    } finally {
      setBusy("");
    }
  };

  const handleRematch = async () => {
    setBusy("match");
    try {
      const res = await requestService.rematch(id);
      showToast(res.message || "Matching complete", "success");
      await load();
    } catch (err) {
      showToast(err.message || "Could not run matching", "error");
    } finally {
      setBusy("");
    }
  };

  if (loading) {
    return (
      <AppShell title="Request Details">
        <Loader />
      </AppShell>
    );
  }

  if (notFound || !request) {
    return (
      <AppShell title="Request Details">
        <Card>
          <EmptyState
            icon={XCircle}
            title="Request not found"
            message="It may have been removed, or you do not have access to it."
            action={
              <Button size="sm" onClick={() => navigate("/requester/requests")}>
                Back to my requests
              </Button>
            }
          />
        </Card>
      </AppShell>
    );
  }

  const isOwner = request.requester_id === user?.user_id;
  const isActive = ACTIVE.includes(request.status);
  const going = responses.filter((r) => r.status === "going");

  return (
    <AppShell title="Request Details" subtitle={`Request #${request.request_id}`}>
      <Link to="/requester/requests" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-ink mb-4">
        <ArrowLeft size={16} /> My requests
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <div className="flex flex-col sm:flex-row sm:items-start gap-4">
              <BloodGroupBadge group={request.blood_group} size="lg" />
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold text-ink">{request.patient_name}</h2>
                  <UrgencyBadge urgency={request.urgency} />
                  <StatusBadge status={request.status} />
                </div>
                <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <Building2 size={15} /> {request.hospital_name}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin size={15} /> {request.hospital_district}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock size={15} /> Needed by {formatDateTimeBD(request.needed_by)}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Phone size={15} /> {request.contact_phone}
                  </span>
                </div>
                {request.notes && <p className="mt-3 text-sm text-slate-600 bg-slate-50 rounded-lg p-3">{request.notes}</p>}
              </div>
            </div>
            <RequestProgress committed={request.units_committed} needed={request.units_needed} className="mt-5" />

            {isOwner && isActive && (
              <div className="mt-5 flex flex-wrap gap-2">
                <Link to={`/requester/requests/${id}/edit`}>
                  <Button variant="secondary" size="sm" leftIcon={<Pencil size={14} />}>
                    Edit
                  </Button>
                </Link>
                <Button variant="secondary" size="sm" leftIcon={<RefreshCw size={14} />} loading={busy === "match"} onClick={handleRematch}>
                  Find more donors
                </Button>
                <Button variant="danger" size="sm" leftIcon={<XCircle size={14} />} onClick={() => setCancelOpen(true)}>
                  Cancel request
                </Button>
              </div>
            )}
            {isOwner && request.status === "fulfilled" && (
              <div className="mt-5">
                <Button variant="danger" size="sm" leftIcon={<XCircle size={14} />} onClick={() => setCancelOpen(true)}>
                  Cancel request
                </Button>
              </div>
            )}
          </Card>

          <Card>
            <CardHeader
              title="Matched donors"
              subtitle="Ranked by blood compatibility, distance, and response history"
              action={<AiBadge label="Smart match" />}
            />
            {matches.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No donors matched yet"
                message="No eligible compatible donors were found nearby. Try “Find more donors” later."
              />
            ) : (
              <ul className="mt-4 divide-y divide-slate-100">
                {matches.map((m) => (
                  <li key={m.match_id} className="py-3 flex items-start gap-3">
                    <span className="w-8 h-8 shrink-0 rounded-full bg-slate-100 text-slate-700 text-xs font-bold flex items-center justify-center">
                      #{m.rank ?? "–"}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-ink">{maskName(m.full_name)}</p>
                        <BloodGroupBadge group={m.blood_group} size="sm" />
                        {m.response_status && <StatusBadge status={m.response_status} />}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {[m.area, m.district].filter(Boolean).join(", ")}
                        {m.distance_km != null && ` · ${Number(m.distance_km).toFixed(1)} km`}
                        {` · ${m.total_donations ?? 0} donations`}
                      </p>
                      {m.reason && <p className="text-xs text-violet-800 mt-1">{m.reason}</p>}
                    </div>
                    {m.score != null && <span className="text-sm font-bold text-ai shrink-0">{Math.round(m.score)}</span>}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <Card>
          <CardHeader title="Donors going" subtitle="Phone numbers appear once a donor commits" />
          {going.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500">No donor has committed yet. You will get a notification when someone does.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {going.map((r) => (
                <li key={r.response_id} className="rounded-lg border border-green-200 bg-green-50 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-ink">{r.full_name}</p>
                    <BloodGroupBadge group={r.blood_group} size="sm" />
                  </div>
                  {r.donor_phone && (
                    <a href={`tel:${r.donor_phone}`} className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-success">
                      <Phone size={14} /> {r.donor_phone}
                    </a>
                  )}
                  <p className="text-[11px] text-slate-500 mt-1">Committed {formatDateTimeBD(r.responded_at)}</p>
                </li>
              ))}
            </ul>
          )}
          {responses.some((r) => r.status === "cancelled") && (
            <>
              <p className="mt-5 text-xs font-semibold text-slate-500 uppercase tracking-wide">Cancelled</p>
              <ul className="mt-2 space-y-1">
                {responses
                  .filter((r) => r.status === "cancelled")
                  .map((r) => (
                    <li key={r.response_id} className="text-xs text-slate-500">
                      {maskName(r.full_name)} {r.cancel_reason ? `– ${r.cancel_reason}` : ""}
                    </li>
                  ))}
              </ul>
            </>
          )}
        </Card>
      </div>

      <ConfirmDialog
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        onConfirm={handleCancel}
        loading={busy === "cancel"}
        title="Cancel this request?"
        message={
          going.length
            ? `${going.length} donor(s) have committed. They will be notified that they no longer need to come.`
            : "Matched donors will no longer see this request."
        }
        confirmLabel="Yes, cancel request"
      />
    </AppShell>
  );
}
