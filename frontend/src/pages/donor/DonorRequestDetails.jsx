import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  Building2,
  MapPin,
  Clock,
  Droplet,
  Sparkles,
  Phone,
  Check,
  CheckCircle2,
  X,
  Hourglass,
  FileText,
} from "lucide-react";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import EmptyState from "../../components/ui/EmptyState";
import Spinner, { PageLoader } from "../../components/ui/Spinner";
import { useToast } from "../../components/ui/Toast";
import { getProfile } from "../../utils/donorProfileStore";
import { getMyRequestById } from "../../utils/myRequestStore";
import { isInCooldown, nextEligibleDate, formatDate } from "../../utils/cooldown";
import {
  getCommits,
  commitToRequest,
  cancelCommitment,
  describeMatch,
  distanceTo,
  minutesTo,
  postedAgo,
  describeTime,
} from "../../utils/donorMatching";

const urgencyColor = {
  Critical: "bg-red-100 text-red-700",
  Urgent: "bg-amber-100 text-amber-800",
  Normal: "bg-slate-100 text-slate-700",
};

function Tile({ icon: Icon, label, value }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
      <p className="flex items-center gap-1 text-xs text-muted">
        <Icon size={13} /> {label}
      </p>
      <p className="mt-1 text-sm font-semibold">{value}</p>
    </div>
  );
}

export default function DonorRequestDetails() {
  const { id } = useParams();
  const toast = useToast();
  const profile = getProfile();

  const [request, setRequest] = useState(null);
  const [going, setGoing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);

  const reload = () => {
    const r = getMyRequestById(id);
    setRequest(r);
    setGoing(r ? getCommits().includes(r.id) : false);
  };

  // TODO: backend তৈরি হলে এখানে axios দিয়ে GET /requests/:id call হবে
  useEffect(() => {
    const timer = setTimeout(() => {
      reload();
      setLoading(false);
    }, 500);
    return () => clearTimeout(timer);
  }, [id]); // eslint-disable-line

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
              to="/donor/requests"
              className="inline-block rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark"
            >
              Back to requests
            </Link>
          }
        />
      </div>
    );
  }

  const inCooldown =
    Boolean(profile.lastDonation) && isInCooldown(profile.lastDonation, profile.gender);
  const stillNeeded = Math.max(0, request.needed - request.committed);
  const percent = Math.min(100, (request.committed / request.needed) * 100);
  const km = distanceTo(request);
  const match = describeMatch(request, profile.bloodGroup);
  const finished = request.status === "Fulfilled" || request.status === "Closed";
  const phone = request.phone || "01812998877"; // prototype fallback for sample requests
  const requesterName = request.requesterName || "Nusrat Akter";

  const handleGoing = () => {
    setBusy(true);
    setTimeout(() => {
      const result = commitToRequest(request.id);
      if (result.ok) {
        toast.success(
          result.fulfilled
            ? "You're going! Enough donors have committed, so the request is now complete."
            : "You're going – thank you!"
        );
      } else {
        toast.error(result.error);
      }
      reload();
      setBusy(false);
    }, 700);
  };

  const handleCancel = () => {
    cancelCommitment(request.id);
    toast.success("Your commitment was cancelled. The request is open for other donors again.");
    setCancelOpen(false);
    reload();
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <Link to="/donor/requests" className="text-sm font-medium text-brand">
        ← Back to requests
      </Link>
      <p className="mt-2 text-sm text-muted">Respond to a matched request</p>

      <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_360px]">
        {/* ---------- left: request facts ---------- */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-brand text-lg font-bold text-white">
              {request.bloodGroup}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-bold">
                  {request.needed} bag{request.needed > 1 ? "s" : ""} of {request.bloodGroup}{" "}
                  needed
                </h1>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-semibold ${urgencyColor[request.urgency]}`}
                >
                  {request.urgency}
                </span>
              </div>
              <p className="text-xs text-muted">
                Request #{request.id} · posted {postedAgo(request.createdAt)}
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <Tile icon={Building2} label="Hospital" value={request.hospital} />
            <Tile
              icon={MapPin}
              label="Distance from you"
              value={`${km.toFixed(1)} km · about ${minutesTo(km)} min`}
            />
            <Tile icon={Clock} label="Needed by" value={describeTime(request.neededBy)} />
            <Tile
              icon={Droplet}
              label="Units"
              value={`${stillNeeded} of ${request.needed} still needed`}
            />
          </div>

          <div className="mt-4 flex h-40 items-center justify-center rounded-lg bg-slate-100 text-sm text-muted">
            <span className="inline-flex items-center gap-2">
              <MapPin size={16} /> Map preview of hospital location
            </span>
          </div>

          <p className="mt-4 flex items-start gap-2 rounded-lg bg-violet-50 px-3 py-2 text-sm text-ai">
            <Sparkles size={14} className="mt-0.5 shrink-0" />
            <span>
              <b>Why you were matched:</b> {match.reason}
            </span>
          </p>
        </div>

        {/* ---------- right: action ---------- */}
        <div className="space-y-4">
          {going ? (
            <div className="rounded-xl border border-green-400 bg-white p-5">
              <div className="text-center">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-success">
                  <CheckCircle2 size={26} />
                </span>
                <h2 className="mt-3 text-lg font-bold">You're going – thank you!</h2>
                <p className="mt-1 text-sm text-muted">
                  The requester has your number and is expecting you.
                </p>
              </div>

              <div className="mt-4 border-t pt-4">
                <p className="text-xs text-muted">Requester contact (shared after you accepted)</p>
                <div className="mt-2 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold">{requesterName}</p>
                    <p className="text-sm text-muted">{phone}</p>
                  </div>
                  <a
                    href={`tel:${phone}`}
                    className="inline-flex items-center gap-2 rounded-lg bg-success px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
                  >
                    <Phone size={16} /> Call
                  </a>
                </div>
              </div>

              <ul className="mt-4 space-y-2 text-sm">
                <li className="flex items-start gap-2">
                  <Check size={16} className="mt-0.5 shrink-0 text-success" />
                  Bring your NID and eat before donating
                </li>
                <li className="flex items-start gap-2">
                  <Check size={16} className="mt-0.5 shrink-0 text-success" />
                  Hospital staff will do the final check
                </li>
                <li className="flex items-start gap-2">
                  <Check size={16} className="mt-0.5 shrink-0 text-success" />
                  After donating,{" "}
                  <Link to="/donor/history" className="font-semibold text-brand underline">
                    record it in My Donations
                  </Link>
                </li>
              </ul>

              <button
                onClick={() => setCancelOpen(true)}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-brand px-4 py-2 text-sm font-semibold text-brand hover:bg-brand/10"
              >
                <X size={16} /> I can't go – cancel commitment
              </button>
            </div>
          ) : request.status === "Fulfilled" ? (
            <div className="rounded-xl border border-slate-200 bg-white p-5 text-center">
              <h2 className="text-lg font-bold">No longer needed</h2>
              <p className="mt-2 text-sm text-muted">
                Enough donors have already committed to this request. Thank you for being ready to
                help.
              </p>
            </div>
          ) : request.status === "Closed" ? (
            <div className="rounded-xl border border-slate-200 bg-white p-5 text-center">
              <h2 className="text-lg font-bold">Request closed</h2>
              <p className="mt-2 text-sm text-muted">The requester has closed this request.</p>
            </div>
          ) : inCooldown || !profile.available ? (
            <div className="rounded-xl bg-amber-50 p-5 text-amber-800">
              <p className="flex items-center gap-2 font-semibold">
                <Hourglass size={18} />
                {inCooldown ? "You are in the waiting period" : "You are set as not available"}
              </p>
              <p className="mt-2 text-sm">
                {inCooldown
                  ? `You can donate again from ${formatDate(
                      nextEligibleDate(profile.lastDonation, profile.gender)
                    )}.`
                  : "Turn on availability on your dashboard to respond to requests."}
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="text-lg font-bold">Can you help?</h2>
              <p className="mt-1 text-sm text-muted">
                Tap “I'm Going” if you can reach the hospital in time. The requester gets your
                number only after you tap it.
              </p>
              <button
                onClick={handleGoing}
                disabled={busy}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-brand px-4 py-3 font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
              >
                {busy ? (
                  <Spinner size={16} label="Confirming..." />
                ) : (
                  <>
                    <CheckCircle2 size={18} /> {"I'm Going"}
                  </>
                )}
              </button>
              <Link
                to="/donor/requests"
                className="mt-2 block text-center text-sm font-medium text-muted hover:underline"
              >
                Not this time
              </Link>
            </div>
          )}

          {/* request progress */}
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="font-semibold">Request progress</h2>
            <div className="mt-3 flex justify-between text-sm">
              <span className="text-muted">Donors committed</span>
              <span className="font-semibold">
                {request.committed} / {request.needed}
              </span>
            </div>
            <div className="mt-2 h-2 rounded-full bg-slate-100">
              <div className="h-2 rounded-full bg-brand" style={{ width: `${percent}%` }} />
            </div>
            <p className="mt-2 text-xs text-muted">
              When {request.needed} donor{request.needed > 1 ? "s" : ""} commit, others get “No
              longer needed”.
            </p>
          </div>

          {!finished && (
            <p className="text-xs text-muted">
              AI matched you using your blood group and location. Blood compatibility and your
              fitness to donate are confirmed by hospital staff.
            </p>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={cancelOpen}
        title="Cancel your commitment?"
        message="The requester will be told, and other donors can respond again."
        confirmText="Cancel commitment"
        cancelText="Keep commitment"
        danger
        onConfirm={handleCancel}
        onCancel={() => setCancelOpen(false)}
      />
    </div>
  );
}