import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarClock, Droplets, HeartHandshake } from "lucide-react";
import AppShell from "../../components/layout/AppShell.jsx";
import Card, { CardHeader } from "../../components/common/Card.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import Loader from "../../components/common/Loader.jsx";
import { BloodGroupBadge, StatusBadge } from "../../components/common/Badge.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import * as donorService from "../../services/donorService.js";
import { cooldownDays, daysUntilEligible } from "../../utils/blood.js";
import { formatDateBD, formatDateTimeBD } from "../../utils/formatters.js";

export default function DonationsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [donor, setDonor] = useState(null);
  const [responses, setResponses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [d, r] = await Promise.all([donorService.getDonorProfile(), donorService.getMyResponses()]);
        setDonor(d);
        setResponses(Array.isArray(r) ? r : []);
      } catch (err) {
        showToast(err.message || "Could not load donation history", "error");
      } finally {
        setLoading(false);
      }
    })();
  }, [showToast]);

  const cooldownLeft = daysUntilEligible(donor?.next_eligible_date);
  const totalCooldown = cooldownDays(user?.gender);
  const pct = cooldownLeft ? Math.round(((totalCooldown - cooldownLeft) / totalCooldown) * 100) : 100;

  return (
    <AppShell title="My Donations" subtitle="Your donation history and eligibility">
      {loading ? (
        <Loader />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <div className="space-y-4">
            <Card>
              <div className="flex items-center gap-3">
                <span className="w-11 h-11 rounded-xl bg-red-50 text-brand flex items-center justify-center">
                  <Droplets size={20} />
                </span>
                <div>
                  <p className="text-2xl font-bold text-ink leading-none">{donor?.total_donations ?? 0}</p>
                  <p className="text-xs text-slate-500 mt-1">Total donations</p>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg bg-slate-50 p-3">
                  <p className="text-slate-500">Blood group</p>
                  <BloodGroupBadge group={donor?.blood_group} size="sm" className="mt-1" />
                </div>
                <div className="rounded-lg bg-slate-50 p-3">
                  <p className="text-slate-500">Last donation</p>
                  <p className="mt-1 font-semibold text-ink">{formatDateBD(donor?.last_donation_date)}</p>
                </div>
              </div>
            </Card>
            <Card>
              <div className="flex items-center gap-2">
                <CalendarClock size={18} className="text-info" />
                <p className="text-sm font-bold text-ink">Eligibility</p>
              </div>
              {cooldownLeft > 0 ? (
                <>
                  <p className="mt-2 text-sm text-slate-600">
                    You can donate again in <span className="font-bold text-ink">{cooldownLeft} days</span> (
                    {formatDateBD(donor?.next_eligible_date)}).
                  </p>
                  <div className="mt-3 h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full bg-info rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">{totalCooldown}-day cooldown for {user?.gender || "donors"}</p>
                </>
              ) : (
                <p className="mt-2 text-sm text-success font-semibold">You are eligible to donate now.</p>
              )}
            </Card>
          </div>

          <Card className="lg:col-span-2">
            <CardHeader title="Response history" subtitle="Requests you accepted with “I'm Going”" />
            {responses.length === 0 ? (
              <EmptyState
                icon={HeartHandshake}
                title="No donations yet"
                message="When you accept a blood request it will show up here."
                action={
                  <Link to="/donor/requests" className="text-sm font-semibold text-brand hover:underline">
                    Browse requests
                  </Link>
                }
              />
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-slate-500 border-b border-slate-100">
                      <th className="py-2 pr-3 font-semibold">Patient</th>
                      <th className="py-2 pr-3 font-semibold">Hospital</th>
                      <th className="py-2 pr-3 font-semibold">Responded</th>
                      <th className="py-2 pr-3 font-semibold">My status</th>
                      <th className="py-2 font-semibold">Request</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {responses.map((r) => (
                      <tr key={r.response_id}>
                        <td className="py-2.5 pr-3">
                          <Link to={`/donor/requests/${r.request_id}`} className="font-semibold text-ink hover:text-brand">
                            {r.patient_name}
                          </Link>
                          <span className="ml-2">
                            <BloodGroupBadge group={r.blood_group} size="sm" />
                          </span>
                        </td>
                        <td className="py-2.5 pr-3 text-slate-600">{r.hospital_name}</td>
                        <td className="py-2.5 pr-3 text-slate-600 whitespace-nowrap">{formatDateTimeBD(r.responded_at)}</td>
                        <td className="py-2.5 pr-3">
                          <StatusBadge status={r.status} />
                        </td>
                        <td className="py-2.5">
                          <StatusBadge status={r.request_status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}
    </AppShell>
  );
}
