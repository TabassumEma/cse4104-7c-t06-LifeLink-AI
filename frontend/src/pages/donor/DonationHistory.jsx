import { useEffect, useState } from "react";
import { Calendar, Droplets, Hospital } from "lucide-react";
import api from "../../services/api";
import Spinner from "../../components/ui/Spinner";

export default function MyDonations() {
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchDonations() {
      setLoading(true);
      setError("");
      try {
        const res = await api.get("/donations/me");
        const list = Array.isArray(res.data)
          ? res.data
          : res.data?.donations || [];
        setDonations(list);
      } catch (err) {
        setError(err.message || "Failed to load donation history.");
      } finally {
        setLoading(false);
      }
    }

    fetchDonations();
  }, []);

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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Donations</h1>
        <p className="mt-1 text-sm text-slate-600">
          View your completed blood donation history. Records are read-only and verified by the system.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Hospital</th>
                <th className="px-4 py-3">Blood Group</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={3} className="px-4 py-10 text-center text-slate-500">
                    <Spinner size={20} label="Loading donations..." />
                  </td>
                </tr>
              ) : donations.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-4 py-10 text-center text-slate-500">
                    No donations recorded yet.
                  </td>
                </tr>
              ) : (
                donations.map((d, index) => (
                  <tr key={d.id || index} className="hover:bg-slate-50">
                    <td className="px-4 py-3 text-slate-900">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-4 w-4 text-slate-400" />
                        {formatDate(d.donation_date || d.date)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      <span className="inline-flex items-center gap-1.5">
                        <Hospital className="h-4 w-4 text-red-700" />
                        {d.hospital_name || d.hospital || "—"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700">
                        <Droplets className="h-3 w-3" />
                        {d.blood_group || d.bloodGroup || "—"}
                      </span>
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