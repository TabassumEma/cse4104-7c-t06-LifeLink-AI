import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Calendar,
  Heart,
  Activity,
  MapPin,
  Clock,
  Droplets,
  HandHeart,
  Phone,
  Loader2,
} from "lucide-react";
import AppShell from "../../components/layout/AppShell.jsx";
import Card, { CardHeader } from "../../components/common/Card.jsx";
import Button from "../../components/common/Button.jsx";
import Toggle from "../../components/common/Toggle.jsx";
import {
  AiBadge,
  BloodGroupBadge,
  UrgencyBadge,
  VerifiedBadge,
} from "../../components/common/Badge.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import * as donorService from "../../services/donorService.js";
import { daysUntilEligible } from "../../utils/blood.js";
import { formatDateBD, formatDateTimeBD, getGreetingBD } from "../../utils/formatters.js";

export default function DonorDashboardPage() {
  const { user, donorProfile, setDonorProfile } = useAuth();
  const { showToast } = useToast();

  const [donor, setDonor] = useState(donorProfile);
  const [matches, setMatches] = useState([]);
  const [responses, setResponses] = useState([]);
  const [donations, setDonations] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [respondingId, setRespondingId] = useState(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const [donorData, matchedData, responseData, donationData] = await Promise.all([
        donorService.getDonorProfile(),
        donorService.getMatchedRequests(),
        donorService.getMyResponses(),
        donorService.getDonationHistory(),
      ]);
      setDonor(donorData);
      setDonorProfile(donorData);
      setMatches(Array.isArray(matchedData) ? matchedData : []);
      setResponses(Array.isArray(responseData) ? responseData : []);
      setDonations(Array.isArray(donationData) ? donationData : []);
    } catch (err) {
      showToast(err.message || "Could not load dashboard data", "error");
    } finally {
      setLoading(false);
    }
  }, [setDonorProfile, showToast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleToggleAvailability = async (nextVal) => {
    setToggling(true);
    try {
      const updated = await donorService.setAvailability(nextVal);
      setDonor(updated);
      setDonorProfile(updated);
      showToast(
        updated.is_available
          ? "You are now available to receive matching requests."
          : "You are now hidden from new requests.",
        "success"
      );
    } catch (err) {
      showToast(err.message || "Could not update availability", "error");
    } finally {
      setToggling(false);
    }
  };

  const handleImGoing = async (requestId) => {
    setRespondingId(requestId);
    try {
      const res = await donorService.respondToRequest(requestId);
      showToast(
        `You're going! Requester contact: ${res.contact_phone}`,
        "success",
        6000
      );
      await loadDashboard();
    } catch (err) {
      showToast(err.message || "Could not submit your response", "error");
    } finally {
      setRespondingId(null);
    }
  };

  const firstName = (user?.full_name || "Donor").split(" ")[0];
  const isAvailable = Boolean(donor?.is_available);
  const isEligible = Boolean(donor?.is_eligible ?? true);
  const cooldownLeft = daysUntilEligible(donor?.next_eligible_date);
  const responseRate = Math.round(Number(donor?.response_rate || 0));

  const activeCommitment = responses.find(
    (r) => r.status === "going" && ["open", "in_progress", "fulfilled"].includes(r.request_status)
  );

  const filteredMatches = matches.filter((m) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      m.hospital_name?.toLowerCase().includes(q) ||
      m.blood_group?.toLowerCase().includes(q) ||
      m.hospital_district?.toLowerCase().includes(q)
    );
  });

  return (
    <AppShell
      title="Dashboard"
      subtitle="Your donation status and matched blood requests"
      matchCount={matches.length}
      searchValue={search}
      onSearchChange={setSearch}
    >
      {/* Greeting row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-ink">
            {getGreetingBD()}, {firstName}
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            {isEligible
              ? `You are eligible to donate. ${matches.length} request${matches.length === 1 ? "" : "s"} near you need compatible blood.`
              : `You are in cooldown for ${cooldownLeft} more day(s) until ${formatDateBD(donor?.next_eligible_date)}.`}
          </p>
        </div>
        <div className="shrink-0">
          <VerifiedBadge verified={user?.is_verified} />
        </div>
      </div>

      {/* 4 KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <Card>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Availability</span>
            <Toggle
              checked={isAvailable}
              disabled={toggling || loading}
              onChange={handleToggleAvailability}
              label="Toggle donation availability"
            />
          </div>
          <p className={`mt-2 text-2xl font-bold ${isAvailable ? "text-success" : "text-slate-600"}`}>
            {isAvailable ? "Available" : "Unavailable"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {isAvailable ? "You will receive matching requests" : "Hidden from new matching"}
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Eligibility</span>
            <span className="w-8 h-8 rounded-lg bg-green-50 text-success flex items-center justify-center">
              <Calendar size={16} />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-ink">
            {isEligible ? "Eligible" : "In Cooldown"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {donor?.next_eligible_date
              ? isEligible
                ? `since ${formatDateBD(donor.next_eligible_date)}`
                : `Eligible from ${formatDateBD(donor.next_eligible_date)}`
              : "Ready whenever you are"}
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Total donations</span>
            <span className="w-8 h-8 rounded-lg bg-red-50 text-brand flex items-center justify-center">
              <Heart size={16} />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-ink">{donor?.total_donations ?? 0}</p>
          <p className="mt-1 text-xs text-slate-500">
            {donor?.last_donation_date
              ? `Last: ${formatDateBD(donor.last_donation_date)}`
              : "Last donation date not set"}
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Response rate</span>
            <span className="w-8 h-8 rounded-lg bg-blue-50 text-info flex items-center justify-center">
              <Activity size={16} />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-ink">{responseRate}%</p>
          <div className="mt-2 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-success transition-all"
              style={{ width: `${Math.min(100, Math.max(0, responseRate))}%` }}
            />
          </div>
        </Card>
      </div>

      {/* Main 2-column grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Requests for me */}
        <div className="lg:col-span-8">
          <Card>
            <CardHeader
              title="Requests for me"
              subtitle="Matched by AI · Critical first"
              action={<AiBadge label="AI matched" />}
              className="mb-4"
            />

            {loading ? (
              <div className="py-12 flex items-center justify-center gap-2 text-sm text-slate-500">
                <Loader2 size={18} className="animate-spin text-brand" />
                <span>Loading matched requests...</span>
              </div>
            ) : filteredMatches.length === 0 ? (
              <div className="py-10 text-center">
                <Droplets size={28} className="mx-auto text-slate-300" />
                <p className="mt-2 text-sm font-semibold text-ink">No matching requests right now</p>
                <p className="mt-1 text-xs text-slate-500">
                  Keep your availability on and location updated so we can notify you when someone nearby needs{" "}
                  {donor?.blood_group || "your"} blood.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredMatches.map((req) => {
                  const unitsLeft = Math.max(0, (req.units_needed || 0) - (req.units_committed || 0));
                  const alreadyGoing = req.my_response === "going";
                  const isCritical = req.urgency === "critical";

                  return (
                    <div
                      key={req.request_id}
                      className="rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-slate-300 transition-colors"
                    >
                      <div className="flex items-start gap-3.5 min-w-0">
                        <BloodGroupBadge group={req.blood_group} size="lg" className="shrink-0" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-sm font-bold text-ink truncate">
                              {req.hospital_name}
                            </h3>
                            <UrgencyBadge urgency={req.urgency} />
                          </div>
                          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                            {req.distance_km !== null && req.distance_km !== undefined && (
                              <span className="inline-flex items-center gap-1">
                                <MapPin size={12} /> {req.distance_km} km
                              </span>
                            )}
                            <span className="inline-flex items-center gap-1">
                              <Clock size={12} /> {formatDateTimeBD(req.needed_by)}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Droplets size={12} /> {unitsLeft} of {req.units_needed} left
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <Link to={`/donor/requests/${req.request_id}`}>
                          <Button variant="secondary" size="sm">
                            View
                          </Button>
                        </Link>

                        {alreadyGoing ? (
                          <Link to={`/donor/requests/${req.request_id}`}>
                            <Button variant="success" size="sm">
                              Going
                            </Button>
                          </Link>
                        ) : (
                          <Button
                            variant={isCritical ? "primary" : "secondary"}
                            size="sm"
                            disabled={Boolean(activeCommitment) || unitsLeft === 0}
                            loading={respondingId === req.request_id}
                            onClick={() => handleImGoing(req.request_id)}
                            leftIcon={<HandHeart size={14} />}
                          >
                            I&apos;m Going
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>

        {/* Right: Active commitment + Donation history */}
        <div className="lg:col-span-4 space-y-6">
          <Card>
            <CardHeader title="Active commitment" className="mb-3" />
            {activeCommitment ? (
              <div className="rounded-xl border border-green-200 bg-green-50/60 p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <BloodGroupBadge group={activeCommitment.blood_group} size="sm" />
                  <span className="text-xs font-semibold text-success">You&apos;re going</span>
                </div>
                <p className="text-sm font-bold text-ink">{activeCommitment.hospital_name}</p>
                <p className="text-xs text-slate-600">
                  Patient: {activeCommitment.patient_name} · Needed {formatDateTimeBD(activeCommitment.needed_by)}
                </p>
                {activeCommitment.contact_phone && (
                  <a
                    href={`tel:${activeCommitment.contact_phone}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-success hover:underline"
                  >
                    <Phone size={13} /> {activeCommitment.contact_phone}
                  </a>
                )}
                <div className="pt-1">
                  <Link to={`/donor/requests/${activeCommitment.request_id}`}>
                    <Button variant="secondary" size="sm" fullWidth>
                      View commitment details
                    </Button>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="py-6 text-center">
                <div className="mx-auto w-10 h-10 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center">
                  <HandHeart size={18} />
                </div>
                <p className="mt-3 text-sm font-semibold text-ink">No active commitment.</p>
                <p className="mt-1 text-xs text-slate-500">
                  Tap &ldquo;I&apos;m Going&rdquo; on a request to help.
                </p>
              </div>
            )}
          </Card>

          <Card>
            <CardHeader
              title="Donation history"
              action={
                <Link to="/donor/donations" className="text-xs font-semibold text-brand hover:underline">
                  View all
                </Link>
              }
              className="mb-3"
            />
            {donations.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">
                No completed donations recorded yet.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {donations.slice(0, 3).map((d, idx) => (
                  <li
                    key={d.donation_id || d.response_id || idx}
                    className="py-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="text-slate-600">
                      {formatDateBD(d.donation_date || d.responded_at)}
                    </span>
                    <span className="font-semibold text-ink truncate max-w-[160px]">
                      {d.hospital_name || "Confirmed donation"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
