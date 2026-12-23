import { useState } from "react";
import { Users, Search, ShieldCheck } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import EmptyState from "../../components/ui/EmptyState";
import { useToast } from "../../components/ui/Toast";
import { getDonors, setDonorStatus } from "../../utils/donorStore";
import { getRequesters, setRequesterStatus } from "../../utils/requesterStore";
import { addAuditLog } from "../../utils/auditStore";

const PAGE_SIZE = 7;
const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

// stored status -> label shown to the admin (as in the Week 05 design)
const statusLabel = { Verified: "Active", Pending: "Pending", Blocked: "Blocked" };
const statusColor = {
  Verified: "bg-green-100 text-green-800",
  Pending: "bg-amber-100 text-amber-800",
  Blocked: "bg-slate-200 text-slate-700",
};

const fieldClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand focus:outline-none";

function loadUsers() {
  return [
    ...getDonors().map((d) => ({ ...d, role: "Donor" })),
    ...getRequesters().map((r) => ({ ...r, role: "Requester", bloodGroup: null })),
  ];
}

function dialogMessage(label, role) {
  if (label === "Verify") return `This ${role.toLowerCase()} will be active on the platform.`;
  if (label === "Unblock") return `This ${role.toLowerCase()} will be active on the platform again.`;
  return role === "Donor"
    ? "This donor will be hidden from matching and cannot log in."
    : "This requester cannot log in or post new requests.";
}

function initials(name) {
  return name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

// 1 2 3 ... with dots when there are many pages
function pageList(total, current) {
  if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
  const list = [...new Set([1, total, current - 1, current, current + 1])]
    .filter((p) => p >= 1 && p <= total)
    .sort((a, b) => a - b);
  const out = [];
  list.forEach((p, i) => {
    if (i > 0 && p - list[i - 1] > 1) out.push("...");
    out.push(p);
  });
  return out;
}

export default function ManageDonors() {
  const { user: admin } = useAuth();
  const toast = useToast();
  const [users, setUsers] = useState(loadUsers());
  const [filters, setFilters] = useState({
    search: "",
    role: "All",
    group: "All",
    district: "All",
    status: "All",
  });
  const [page, setPage] = useState(1);
  const [pending, setPending] = useState(null); // { user, newStatus, label }

  const setFilter = (name, value) => {
    setFilters({ ...filters, [name]: value });
    setPage(1); // always go back to the first page when a filter changes
  };

  const districts = [...new Set(users.map((u) => u.location))].sort();

  const filtered = users.filter((u) => {
    const q = filters.search.trim().toLowerCase();
    const matchSearch =
      !q ||
      u.name.toLowerCase().includes(q) ||
      (u.email || "").toLowerCase().includes(q) ||
      (u.phone || "").includes(q);
    return (
      matchSearch &&
      (filters.role === "All" || u.role === filters.role) &&
      (filters.group === "All" || u.bloodGroup === filters.group) &&
      (filters.district === "All" || u.location === filters.district) &&
      (filters.status === "All" || statusLabel[u.status] === filters.status)
    );
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const start = (current - 1) * PAGE_SIZE;
  const visible = filtered.slice(start, start + PAGE_SIZE);

  const ask = (user, newStatus, label) => setPending({ user, newStatus, label });

  const handleConfirm = (reason) => {
    const { user, newStatus, label } = pending;
    // TODO: backend তৈরি হলে এখানে axios দিয়ে PATCH /admin/users/:id call হবে
    if (user.role === "Donor") setDonorStatus(user.id, newStatus);
    else setRequesterStatus(user.id, newStatus);
    setUsers(loadUsers());
    addAuditLog({
      action: `${label} ${user.role.toLowerCase()}`,
      target: user.name,
      reason,
      by: admin.name,
    });
    toast.success(`${user.name} is now ${statusLabel[newStatus]}.`);
    setPending(null);
  };

  const pageButton = (active) =>
    `h-9 min-w-9 rounded-lg border px-3 text-sm font-medium ${
      active
        ? "border-brand bg-brand text-white"
        : "border-slate-300 bg-white hover:bg-slate-50"
    }`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-bold">User Management</h1>
      <p className="mt-1 text-sm text-muted">Verify, block and manage accounts</p>

      <div className="mt-6 rounded-xl border border-slate-200 bg-white p-4">
        {/* search and filters */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_1fr]">
          <div className="relative sm:col-span-2 lg:col-span-1">
            <Search size={16} className="absolute left-3 top-3 text-slate-400" />
            <input
              value={filters.search}
              onChange={(e) => setFilter("search", e.target.value)}
              placeholder="Search by name, email or phone"
              className={`${fieldClass} pl-9`}
            />
          </div>
          <select
            value={filters.role}
            onChange={(e) => setFilter("role", e.target.value)}
            className={fieldClass}
            aria-label="Role"
          >
            <option value="All">Role: All</option>
            <option value="Donor">Donor</option>
            <option value="Requester">Requester</option>
          </select>
          <select
            value={filters.group}
            onChange={(e) => setFilter("group", e.target.value)}
            className={fieldClass}
            aria-label="Blood group"
          >
            <option value="All">Blood group: All</option>
            {bloodGroups.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
          <select
            value={filters.district}
            onChange={(e) => setFilter("district", e.target.value)}
            className={fieldClass}
            aria-label="District"
          >
            <option value="All">District: All</option>
            {districts.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
          <select
            value={filters.status}
            onChange={(e) => setFilter("status", e.target.value)}
            className={fieldClass}
            aria-label="Status"
          >
            <option value="All">Status: All</option>
            <option value="Active">Active</option>
            <option value="Pending">Pending</option>
            <option value="Blocked">Blocked</option>
          </select>
        </div>

        {filtered.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              icon={Users}
              title="No users found"
              message="Try a different name, role, district or status."
            />
          </div>
        ) : (
          <>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead>
                  <tr className="border-b bg-slate-50 text-muted">
                    <th className="px-3 py-3">User</th>
                    <th className="px-3 py-3">Role</th>
                    <th className="px-3 py-3">Blood group</th>
                    <th className="px-3 py-3">District</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((u) => (
                    <tr key={`${u.role}-${u.id}`} className="border-b last:border-0">
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold">
                            {initials(u.name)}
                          </span>
                          <div>
                            <p className="font-semibold">{u.name}</p>
                            <p className="text-xs text-muted">{u.email || u.phone}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3">{u.role}</td>
                      <td className="px-3 py-3">
                        {u.bloodGroup ? (
                          <span className="rounded bg-brand px-2 py-0.5 text-xs font-bold text-white">
                            {u.bloodGroup}
                          </span>
                        ) : (
                          "–"
                        )}
                      </td>
                      <td className="px-3 py-3">{u.location}</td>
                      <td className="px-3 py-3">
                        <span
                          className={`rounded-full px-2 py-1 text-xs font-semibold ${statusColor[u.status]}`}
                        >
                          {statusLabel[u.status]}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex flex-wrap gap-2">
                          {u.status === "Pending" && (
                            <button
                              onClick={() => ask(u, "Verified", "Verify")}
                              className="rounded-lg border border-success px-3 py-1 text-xs font-semibold text-success hover:bg-green-50"
                            >
                              Verify
                            </button>
                          )}
                          {u.status !== "Blocked" && (
                            <button
                              onClick={() => ask(u, "Blocked", "Block")}
                              className="rounded-lg border border-brand px-3 py-1 text-xs font-semibold text-brand hover:bg-brand/10"
                            >
                              Block
                            </button>
                          )}
                          {u.status === "Blocked" && (
                            <button
                              onClick={() => ask(u, "Verified", "Unblock")}
                              className="rounded-lg border border-success px-3 py-1 text-xs font-semibold text-success hover:bg-green-50"
                            >
                              Unblock
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* pagination */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted">
                Showing {start + 1}–{start + visible.length} of {filtered.length} users
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setPage(current - 1)}
                  disabled={current === 1}
                  className={`${pageButton(false)} disabled:opacity-50`}
                >
                  Previous
                </button>
                {pageList(totalPages, current).map((p, i) =>
                  p === "..." ? (
                    <span key={`dots-${i}`} className="px-1 text-muted">…</span>
                  ) : (
                    <button
                      key={p}
                      onClick={() => setPage(p)}
                      aria-current={p === current ? "page" : undefined}
                      className={pageButton(p === current)}
                    >
                      {p}
                    </button>
                  )
                )}
                <button
                  onClick={() => setPage(current + 1)}
                  disabled={current === totalPages}
                  className={`${pageButton(false)} disabled:opacity-50`}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      <p className="mt-4 flex items-center gap-2 text-xs text-muted">
        <ShieldCheck size={14} />
        Every verify, block and unblock action needs a reason and is saved in the audit log.
      </p>

      <ConfirmDialog
        open={Boolean(pending)}
        title={pending ? `${pending.label} ${pending.user.name}?` : ""}
        message={pending ? dialogMessage(pending.label, pending.user.role) : ""}
        confirmText={pending ? pending.label : "Confirm"}
        danger={pending?.label === "Block"}
        askReason
        onConfirm={handleConfirm}
        onCancel={() => setPending(null)}
      />
    </div>
  );
}