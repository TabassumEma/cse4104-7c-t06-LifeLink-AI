import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Activity, Building2, CheckCircle2, Droplets, ShieldAlert, UserCheck, Users } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import AppShell from "../../components/layout/AppShell.jsx";
import Card, { CardHeader } from "../../components/common/Card.jsx";
import Loader from "../../components/common/Loader.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import * as adminService from "../../services/adminService.js";

function Kpi({ icon: Icon, label, value, tone, to }) {
  const inner = (
    <Card padding="p-4" className={to ? "hover:border-red-200 transition" : ""}>
      <div className="flex items-center gap-3">
        <span className={`w-10 h-10 rounded-lg flex items-center justify-center ${tone}`}>
          <Icon size={18} />
        </span>
        <div>
          <p className="text-2xl font-bold text-ink leading-none">{value ?? 0}</p>
          <p className="text-xs text-slate-500 mt-1">{label}</p>
        </div>
      </div>
    </Card>
  );
  return to ? <Link to={to}>{inner}</Link> : inner;
}

export default function AdminDashboardPage() {
  const { showToast } = useToast();
  const [stats, setStats] = useState(null);

  useEffect(() => {
    adminService
      .getStats()
      .then(setStats)
      .catch((err) => showToast(err.message || "Could not load statistics", "error"));
  }, [showToast]);

  const t = stats?.totals || {};
  const chartData = (stats?.blood_groups || []).map((g) => ({
    group: g.blood_group,
    "Eligible donors": Number(g.eligible_donors),
    "All donors": Number(g.donors),
    "Active requests": Number(g.active_requests),
  }));

  return (
    <AppShell title="Admin Dashboard" subtitle="Platform overview and moderation">
      {!stats ? (
        <Loader label="Loading statistics..." />
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <Kpi icon={Users} label="Total users" value={t.total_users} tone="bg-slate-100 text-slate-700" to="/admin/users" />
            <Kpi icon={Droplets} label="Donors" value={t.total_donors} tone="bg-red-50 text-brand" />
            <Kpi icon={Activity} label="Active requests" value={t.active_requests} tone="bg-amber-50 text-warning" to="/admin/requests" />
            <Kpi icon={CheckCircle2} label="Fulfilled requests" value={t.fulfilled_requests} tone="bg-green-50 text-success" />
            <Kpi icon={UserCheck} label="Unverified users" value={t.unverified_users} tone="bg-blue-50 text-info" to="/admin/users" />
            <Kpi icon={ShieldAlert} label="Blocked users" value={t.blocked_users} tone="bg-red-50 text-brand" />
            <Kpi icon={Building2} label="Pending hospitals" value={t.pending_hospitals} tone="bg-violet-50 text-ai" to="/admin/hospitals" />
            <Kpi icon={Droplets} label="Recorded donations" value={t.total_donations} tone="bg-slate-100 text-slate-700" />
          </div>

          <Card>
            <CardHeader title="Blood group availability" subtitle="Donors and active requests per blood group" />
            <div className="mt-4 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="group" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="All donors" fill="#cbd5e1" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Eligible donors" fill="#b91c1c" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Active requests" fill="#b45309" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </>
      )}
    </AppShell>
  );
}
