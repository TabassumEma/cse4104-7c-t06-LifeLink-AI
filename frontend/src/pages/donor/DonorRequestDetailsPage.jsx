import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AlertTriangle, ArrowLeft, Building2, CheckCircle2, Clock, HandHeart, MapPin, Phone, User, XCircle } from "lucide-react";
import AppShell from "../../components/layout/AppShell.jsx";
import Card from "../../components/common/Card.jsx";
import Button from "../../components/common/Button.jsx";
import ConfirmDialog from "../../components/common/ConfirmDialog.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import Loader from "../../components/common/Loader.jsx";
import { BloodGroupBadge, StatusBadge, UrgencyBadge } from "../../components/common/Badge.jsx";
import RequestProgress from "../../components/requests/RequestProgress.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import * as donorService from "../../services/donorService.js";
import * as requestService from "../../services/requestService.js";
import { canDonateTo } from "../../utils/blood.js";
import { formatDateBD, formatDateTimeBD } from "../../utils/formatters.js";

export default function DonorRequestDetailsPage() {
  const { id } = useParams();
  const { donorProfile, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [goingOpen, setGoingOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setRequest(await requestService.getRequest(id));
    } catch (err) {
      if (err.status === 404) setNotFound(true);
      else showToast(err.message || "Could not load request", "error");
    } finally {
      setLoading(false);
    }
  }, [id, showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleGoing = async () => {
    setBusy(true);
    try {
      const res = await donorService.respondToRequest(id);
      showToast(`Thank you! The requester has been notified. Contact: ${res.contact_phone}`, "success", 7000);
      setGoingOpen(false);
      await load();
    } catch (err) {
      showToast(err.message || "Could not accept the request", "error");
      setGoingOpen(false);
    } finally {
      setBusy(false);
    }
  };

  const handleCancel = async (reason) => {
    setBusy(true);
    try {
      await donorService.cancelResponse(id, reason || undefined);
      showToast("Your response has been cancelled. The requester has been notified.", "info", 6000);
      setCancelOpen(false);
      await Promise.all([load(), refreshUser()]);
    } catch (err) {
      showToast(err.message || "Could not cancel your response", "error");
    } finally {
      setBusy(false);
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
            title="This request is no longer available"
            message="It may have been fulfilled, cancelled or removed."
            action={
              <Link to="/donor/requests">
                <Button size="sm">Back to requests</Button>
              </Link>
            }
          />
        </Card>
      </AppShell>
    );
  }

  const isGoing = request.my_response === "going";
  const isActive = ["open", "in_progress"].includes(request.status);
  const compatible = !donorProfile?.blood_group || canDonateTo(donorProfile.blood_group, request.blood_group);
  const available = donorProfile?.is_available ?? true;
  const eligible = donorProfile?.is_eligible ?? true;
  const blockReason = !available
    ? "Turn on your availability on the dashboard to accept requests."
    : !eligible
      ? `You are in your donation cooldown until ${formatDateBD(donorProfile?.next_eligible_date)}.`
      : !compatible
        ? `Your blood group (${donorProfile.blood_group}) is not compatible with ${request.blood_group}.`
        : null;

  return (
    <AppShell title="Request Details" subtitle={`Request #${request.request_id}`}>
      <Link to="/donor/requests" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-ink mb-4">
        <ArrowLeft size={16} /> Requests for me
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <Card className="lg:col-span-2">
          <div className="flex flex-col sm:flex-row gap-4">
            <BloodGroupBadge group={request.blood_group} size="lg" />
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold text-ink">{request.patient_name}</h2>
                <UrgencyBadge urgency={request.urgency} />
                <StatusBadge status={request.status} />
              </div>
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-slate-600">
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
                  <User size={15} /> Posted by {request.requester_name}
                </span>
              </div>
              {request.notes && <p className="mt-3 text-sm text-slate-600 bg-slate-50 rounded-lg p-3">{request.notes}</p>}
            </div>
          </div>
          <RequestProgress committed={request.units_committed} needed={request.units_needed} className="mt-5" />
        </Card>

        <Card>
          {isGoing ? (
            <div>
              <div className="flex items-center gap-2 text-success">
                <CheckCircle2 size={20} />
                <p className="font-bold">You're going</p>
              </div>
              <p className="mt-2 text-sm text-slate-600">Please contact the requester and reach the hospital on time.</p>
              {request.contact_phone && (
                <a
                  href={`tel:${request.contact_phone}`}
                  className="mt-4 flex items-center justify-center gap-2 rounded-lg bg-green-50 border border-green-200 py-3 text-success font-bold"
                >
                  <Phone size={16} /> {request.contact_phone}
                </a>
              )}
              <Button variant="danger" fullWidth className="mt-4" onClick={() => setCancelOpen(true)}>
                I can't make it
              </Button>
            </div>
          ) : isActive ? (
            <div>
              <p className="font-bold text-ink">Can you donate?</p>
              <p className="mt-1 text-sm text-slate-600">
                The requester's phone number is shared with you after you press “I'm Going”.
              </p>
              {blockReason && (
                <p className="mt-3 text-xs text-warning bg-amber-50 border border-amber-200 rounded-lg p-2.5 flex gap-1.5">
                  <AlertTriangle size={14} className="shrink-0 mt-0.5" /> {blockReason}
                </p>
              )}
              <Button
                fullWidth
                size="lg"
                className="mt-4"
                leftIcon={<HandHeart size={18} />}
                disabled={Boolean(blockReason)}
                onClick={() => setGoingOpen(true)}
              >
                I'm Going
              </Button>
            </div>
          ) : (
            <EmptyState
              icon={CheckCircle2}
              title={request.status === "fulfilled" ? "Enough donors are going" : `This request is ${request.status}`}
              message="Thank you for checking. We will notify you about other requests."
              className="py-4"
            />
          )}
        </Card>
      </div>

      <ConfirmDialog
        open={goingOpen}
        onClose={() => setGoingOpen(false)}
        onConfirm={handleGoing}
        loading={busy}
        variant="success"
        title="Confirm you are going"
        message={`You are committing to donate ${request.blood_group} blood at ${request.hospital_name} by ${formatDateTimeBD(request.needed_by)}. The requester will see your name and phone number.`}
        confirmLabel="Yes, I'm going"
      />
      <ConfirmDialog
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        onConfirm={handleCancel}
        loading={busy}
        title="Cancel your commitment?"
        message="The requester will be notified and the request will reopen for other donors."
        reasonLabel="Reason (optional)"
        confirmLabel="Cancel my response"
      />
    </AppShell>
  );
}
