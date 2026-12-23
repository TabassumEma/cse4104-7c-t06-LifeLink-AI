import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, Droplets, Hospital, MapPin, Phone, User } from "lucide-react";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import Spinner from "../../components/ui/Spinner";

export default function DonorDashboard() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toggling, setToggling] = useState(false);

  useEffect(() => {
    async function loadDashboard() {
      setLoading(true);
      setError("");
      try {
        const [profileRes, donationsRes] = await Promise.allSettled([
          api.get("/donors/me"),
          api.get("/donations/me"),
        ]);

        if (profileRes.status === "fulfilled") {
          const data = profileRes.value?.data;
          setProfile(data?.donor || data || user);
        } else {
          setProfile(user);
        }

        if (donationsRes.status === "fulfilled") {
          const dData = donationsRes.value?.data;
          const list = Array.isArray(dData) ? dData : dData?.donations || [];
          setDonations(list);
        }
      } catch (err) {
        setError(err.message || "Failed to load dashboard data.");
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, [user]);

  async function handleToggleAvailability() {
    if (!profile) return;
    const nextValue = !(profile.is_available ?? profile.isAvailable ?? true);
    setToggling(true);
    setError("");
    try {
      await api.patch("/donors/me/availability", { is_available: nextValue });
      setProfile((prev) => ({
        ...prev,
        is_available: nextValue,
        isAvailable: nextValue,
      }));
    } catch (err) {
      setError(err.message || "Failed to update availability.");
    } finally {
      setToggling(false);
    }
  }

  function formatDate(value) {
    if (!value) return "—";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }

  if (loading) {
    return (
      <div className="flex min-h-[300px] items-center justify-center">
        <Spinner size={24} label="Loading dashboard..." />
      </div>
    );
  }

  const displayName = profile?.full_name || profile?.name || user?.name || "Donor";
  const bloodGroup = profile?.blood_group || profile?.bloodGroup || "—";
  const gender = profile?.gender || "—";
  const location = profile?.district || profile?.location || "—";
  const phone = profile?.phone || "—";
  const isAvailable = profile?.is_available ?? profile?.isAvailable ?? true;
  const lastDonationDate =
    profile?.last_donation_date ||
    profile?.lastDonationDate ||
    donations[0]?.donation_date ||
    donations[0]?.date ||
    null;

  let nextEligibleDate = null;
  let daysRemaining = 0;
  if (lastDonationDate) {
    const last = new Date(lastDonationDate);
    if (!Number.isNaN(last.getTime())) {
      nextEligibleDate = new Date(last);
      nextEligibleDate.setDate(nextEligibleDate.getDate() + 90);
      const diffMs = nextEligibleDate.getTime() - Date.now();
      daysRemaining = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
    }
  }
  const inCooldown = daysRemaining > 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Welcome, {displayName}
        </h1>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-5 md:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">My Profile</h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-red-800 px-3 py-1 text-xs font-bold text-white">
              <Droplets className="h-3.5 w-3.5" />
              {bloodGroup}
            </span>
          </div>

          <dl className="space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <dt className="flex items-center gap-1.5 text-slate-500">
                <User className="h-4 w-4" />
                Gender
              </dt>
              <dd className="font-medium text-slate-900 capitalize">{gender}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="flex items-center gap-1.5 text-slate-500">
                <MapPin className="h-4 w-4" />
                Location
              </dt>
              <dd className="font-medium text-slate-900">{location}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="flex items-center gap-1.5 text-slate-500">
                <Phone className="h-4 w-4" />
                Phone
              </dt>
              <dd className="font-medium text-slate-900">{phone}</dd>
            </div>
          </dl>

          <p className="text-xs text-slate-500">
            Your phone number is shared with a requester only after you accept their request.
          </p>

          <Link
            to="/donor/profile"
            className="inline-block text-sm font-semibold text-red-700 hover:underline"
          >
            Edit profile
          </Link>
        </div>

        <div
          className={`rounded-xl border p-5 space-y-2 ${
            inCooldown
              ? "border-amber-200 bg-amber-50/70"
              : "border-green-200 bg-green-50/70"
          }`}
        >
          <h2 className="text-base font-semibold text-slate-900">Donation Status</h2>
          <p
            className={`text-lg font-bold ${
              inCooldown ? "text-amber-800" : "text-green-800"
            }`}
          >
            {inCooldown ? "In cooldown" : "Eligible to donate"}
          </p>

          {inCooldown && nextEligibleDate ? (
            <>
              <p className="text-sm text-amber-800">
                You can donate again from {formatDate(nextEligibleDate)}.
              </p>
              <p className="text-sm font-medium text-amber-900">
                {daysRemaining} days remaining.
              </p>
            </>
          ) : (
            <p className="text-sm text-green-800">
              You are currently eligible to respond to matching blood requests.
            </p>
          )}

          {lastDonationDate && (
            <p className="pt-2 text-xs text-slate-600">
              Last donation: {formatDate(lastDonationDate)}
            </p>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Availability</h2>

          <button
            type="button"
            disabled={toggling}
            onClick={handleToggleAvailability}
            className={`h-10 w-full rounded-lg text-sm font-semibold text-white transition disabled:opacity-60 ${
              isAvailable
                ? "bg-green-600 hover:bg-green-700"
                : "bg-slate-600 hover:bg-slate-700"
            }`}
          >
            {toggling
              ? "Updating..."
              : isAvailable
              ? "Available"
              : "Unavailable"}
          </button>

          <p className="text-xs text-slate-500">
            {inCooldown
              ? "You are hidden from matching until your cooldown ends."
              : isAvailable
              ? "You are visible for matching blood requests in your area."
              : "You are currently hidden from new blood request matches."}
          </p>

          <Link
            to="/donor/requests"
            className="flex h-10 w-full items-center justify-center rounded-lg border border-red-700 text-sm font-semibold text-red-700 hover:bg-red-50"
          >
            View blood requests
          </Link>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">Recent Donations</h2>
          <Link
            to="/donor/donations"
            className="text-sm font-semibold text-red-700 hover:underline"
          >
            View all
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Hospital</th>
                <th className="px-5 py-3">Blood group</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {donations.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-5 py-8 text-center text-slate-500">
                    No donations recorded yet.
                  </td>
                </tr>
              ) : (
                donations.slice(0, 5).map((d, index) => (
                  <tr key={d.id || index} className="hover:bg-slate-50">
                    <td className="px-5 py-3 text-slate-900">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-4 w-4 text-slate-400" />
                        {formatDate(d.donation_date || d.date)}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-slate-700">
                      <span className="inline-flex items-center gap-1.5">
                        <Hospital className="h-4 w-4 text-red-700" />
                        {d.hospital_name || d.hospital || "—"}
                      </span>
                    </td>
                    <td className="px-5 py-3 font-medium text-slate-900">
                      {d.blood_group || d.bloodGroup || bloodGroup}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}