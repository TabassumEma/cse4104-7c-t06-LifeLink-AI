import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Heart, Building2, MapPin, Clock, Sparkles, Hourglass, CheckCircle2 } from "lucide-react";
import EmptyState from "../../components/ui/EmptyState";
import { PageLoader } from "../../components/ui/Spinner";
import { getProfile } from "../../utils/donorProfileStore";
import { addNotification } from "../../utils/notificationStore";
import { isInCooldown, nextEligibleDate, formatDate } from "../../utils/cooldown";
import {
  getMatchingRequests,
  describeTime,
  postedAgo,
  minutesTo,
} from "../../utils/donorMatching";

const urgencyColor = {
  Critical: "bg-red-100 text-red-700",
  Urgent: "bg-amber-100 text-amber-800",
  Normal: "bg-slate-100 text-slate-700",
};

export default function DonorRequests() {
  const profile = getProfile();
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);

  const inCooldown =
    Boolean(profile.lastDonation) && isInCooldown(profile.lastDonation, profile.gender);
  const blocked = inCooldown || !profile.available;

  // TODO: backend তৈরি হলে এখানে axios দিয়ে GET /donors/me/requests call হবে (AI-matched list)
  useEffect(() => {
    const timer = setTimeout(() => {
      const list = blocked ? [] : getMatchingRequests(profile);
      setMatches(list);
      setLoading(false);

      // notifications about these requests (each one is created only once)
      list.forEach(({ request: r, going }) => {
        if (going) return;
        if (r.status === "Open" || r.status === "In Progress") {
          addNotification({
            id: `new-req-${r.id}`,
            type: "new_request",
            title: `New request: ${r.bloodGroup} blood needed`,
            message: `${r.needed} bag${r.needed > 1 ? "s" : ""} of ${r.bloodGroup} at ${r.hospital} (${r.urgency}).`,
            link: `/donor/requests/${r.id}`,
          });
        } else if (r.status === "Fulfilled") {
          addNotification({
            id: `nln-${r.id}`,
            type: "no_longer_needed",
            title: `Request #${r.id}: no longer needed`,
            message: "Enough donors have committed. Thank you for being ready to help.",
          });
        }
      });
    }, 500);
    return () => clearTimeout(timer);
  }, []); // eslint-disable-line

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-2xl font-bold">Requests for Me</h1>
        <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-2 py-0.5 text-xs font-semibold text-ai">
          <Sparkles size={12} /> AI-matched
        </span>
      </div>
      <p className="text-sm text-muted">
        Blood requests that match your blood group ({profile.bloodGroup}) and your area (
        {profile.location}).
      </p>

      {inCooldown ? (
        <div className="mt-6 flex items-start gap-3 rounded-xl bg-amber-50 p-5 text-amber-800">
          <Hourglass size={20} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold">You are in the donation waiting period.</p>
            <p className="mt-1 text-sm">
              You will not receive requests until{" "}
              {formatDate(nextEligibleDate(profile.lastDonation, profile.gender))}. This protects
              your health.
            </p>
          </div>
        </div>
      ) : !profile.available ? (
        <div className="mt-6 flex items-start gap-3 rounded-xl bg-amber-50 p-5 text-amber-800">
          <Hourglass size={20} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold">You are set as not available.</p>
            <p className="mt-1 text-sm">
              Turn on availability on your{" "}
              <Link to="/donor/dashboard" className="font-semibold underline">
                dashboard
              </Link>{" "}
              to receive requests.
            </p>
          </div>
        </div>
      ) : loading ? (
        <PageLoader label="Finding requests for you..." />
      ) : matches.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            icon={Heart}
            title="No matching requests right now"
            message="We will notify you as soon as a request needs your blood group nearby."
          />
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {matches.map(({ request: r, going, distanceKm, reason }) => {
            const stillNeeded = Math.max(0, r.needed - r.committed);
            const done = r.status === "Fulfilled" || r.status === "Closed";
            return (
              <div
                key={r.id}
                className={`rounded-xl border bg-white p-5 ${
                  going ? "border-green-400" : "border-slate-200"
                }`}
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-brand text-lg font-bold text-white">
                    {r.bloodGroup}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-bold">
                        {r.needed} bag{r.needed > 1 ? "s" : ""} of {r.bloodGroup} needed
                      </h2>
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${urgencyColor[r.urgency]}`}
                      >
                        {r.urgency}
                      </span>
                    </div>
                    <p className="text-xs text-muted">
                      Request #{r.id} · posted {postedAgo(r.createdAt)}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
                      <span className="inline-flex items-center gap-1">
                        <Building2 size={14} /> {r.hospital}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={14} /> {distanceKm.toFixed(1)} km · about{" "}
                        {minutesTo(distanceKm)} min
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock size={14} /> {describeTime(r.neededBy)}
                      </span>
                    </div>

                    <p className="mt-3 flex items-start gap-2 rounded-lg bg-violet-50 px-3 py-2 text-sm text-ai">
                      <Sparkles size={14} className="mt-0.5 shrink-0" />
                      <span>
                        <b>Why you were matched:</b> {reason}
                      </span>
                    </p>
                  </div>

                  <div className="flex flex-row items-center justify-between gap-3 sm:w-40 sm:flex-col sm:items-end">
                    {going ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-success">
                        <CheckCircle2 size={14} /> You're going
                      </span>
                    ) : r.status === "Fulfilled" ? (
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-muted">
                        No longer needed
                      </span>
                    ) : (
                      <span className="text-xs text-muted">
                        {stillNeeded} of {r.needed} still needed
                      </span>
                    )}
                    <Link
                      to={`/donor/requests/${r.id}`}
                      className={`rounded-lg px-4 py-2 text-sm font-semibold ${
                        done && !going
                          ? "border border-slate-300 hover:bg-slate-50"
                          : "bg-brand text-white hover:bg-brand-dark"
                      }`}
                    >
                      View details
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}