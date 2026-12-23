import { useEffect, useState } from "react";
import { Building2, CheckCircle2, MapPin, Phone, Plus, Search, X } from "lucide-react";
import api from "../../services/api";
import Spinner from "../../components/ui/Spinner";

export default function ManageHospitals() {
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showAddForm, setShowAddForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    name: "",
    district: "Khulna",
    address: "",
    phone: "",
  });

async function fetchHospitals() {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/hospitals");
      const payload = res.data;
      const list = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.items)
        ? payload.items
        : Array.isArray(payload?.data?.items)
        ? payload.data.items
        : Array.isArray(payload?.data)
        ? payload.data
        : payload?.hospitals || [];

      setHospitals(list);
    } catch (err) {
      setError(err.message || "Failed to load hospitals");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchHospitals();
  }, []);

  const filtered = hospitals.filter((h) => {
    const name = (h.name || "").toLowerCase();
    const district = (h.district || "").toLowerCase();
    const status = (h.status || (h.is_verified ? "approved" : "pending")).toLowerCase();
    const matchesSearch =
      name.includes(search.toLowerCase()) ||
      district.includes(search.toLowerCase());
    const matchesStatus =
      statusFilter === "all" || status === statusFilter.toLowerCase();
    return matchesSearch && matchesStatus;
  });

  async function handleAdd(e) {
    e.preventDefault();
    if (!form.name.trim() || !form.address.trim()) return;

    setSubmitting(true);
    setError("");
    try {
      await api.post("/hospitals", {
        name: form.name.trim(),
        district: form.district.trim(),
        address: form.address.trim(),
        phone: form.phone.trim() || undefined,
      });
      setForm({ name: "", district: "Khulna", address: "", phone: "" });
      setShowAddForm(false);
      await fetchHospitals();
    } catch (err) {
      setError(err.message || "Failed to add hospital");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleApprove(id) {
    setError("");
    try {
      await api.patch(`/hospitals/${id}/approve`);
      await fetchHospitals();
    } catch (err) {
      setError(err.message || "Failed to approve hospital");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Hospitals</h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage registered hospitals and approve pending submissions.
          </p>
        </div>

        <button
          onClick={() => setShowAddForm((prev) => !prev)}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800"
        >
          {showAddForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {showAddForm ? "Close Form" : "Add Hospital"}
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {showAddForm && (
        <form
          onSubmit={handleAdd}
          className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
        >
          <h2 className="text-base font-semibold text-slate-900">Add New Hospital</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Hospital Name
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Khulna Sadar Hospital"
                className="mt-1 block h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 outline-none focus:border-red-700"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                District
              </label>
              <input
                type="text"
                required
                value={form.district}
                onChange={(e) => setForm({ ...form, district: e.target.value })}
                placeholder="Khulna"
                className="mt-1 block h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 outline-none focus:border-red-700"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                Address
              </label>
              <input
                type="text"
                required
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="Street / Area"
                className="mt-1 block h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 outline-none focus:border-red-700"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                Phone
              </label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="041-XXXXXX"
                className="mt-1 block h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 outline-none focus:border-red-700"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="h-10 rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-10 items-center justify-center rounded-lg bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-60"
            >
              {submitting ? <Spinner size={16} label="Saving..." /> : "Save Hospital"}
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by hospital name or district..."
            className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-red-700"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none focus:border-red-700"
        >
          <option value="all">All Status</option>
          <option value="approved">Approved</option>
          <option value="pending">Pending</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-4 py-3">Hospital</th>
                <th className="px-4 py-3">District</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                    <Spinner size={20} label="Loading hospitals..." />
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                    No hospitals found matching your filter.
                  </td>
                </tr>
              ) : (
                filtered.map((h) => {
                  const id = h.hospital_id || h.id;
                  const status = (h.status || (h.is_verified ? "approved" : "pending")).toLowerCase();
                  return (
                    <tr key={id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <div className="flex items-start gap-2.5">
                          <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
                          <div>
                            <p className="font-medium text-slate-900">{h.name}</p>
                            {h.address && (
                              <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                                <MapPin className="h-3 w-3" />
                                {h.address}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-700">{h.district || "—"}</td>
                      <td className="px-4 py-3 text-slate-700">
                        <span className="inline-flex items-center gap-1">
                          <Phone className="h-3.5 w-3.5 text-slate-400" />
                          {h.phone || "N/A"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            status === "approved"
                              ? "bg-green-50 text-green-700"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {status === "approved" ? "Approved" : "Pending"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {status === "pending" ? (
                          <button
                            onClick={() => handleApprove(id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-green-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-800"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Approve
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">Verified</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}