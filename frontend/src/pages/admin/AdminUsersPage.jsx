import { useCallback, useEffect, useState } from "react";
import { Search, Users } from "lucide-react";
import AppShell from "../../components/layout/AppShell.jsx";
import Card from "../../components/common/Card.jsx";
import Button from "../../components/common/Button.jsx";
import ConfirmDialog from "../../components/common/ConfirmDialog.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import Loader from "../../components/common/Loader.jsx";
import Pagination from "../../components/common/Pagination.jsx";
import { Select } from "../../components/common/Input.jsx";
import { BloodGroupBadge, StatusBadge, VerifiedBadge } from "../../components/common/Badge.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import * as adminService from "../../services/adminService.js";
import { formatDateBD } from "../../utils/formatters.js";

const ACTION_COPY = {
  verify: { title: "Verify user", label: "Verify", variant: "success" },
  block: { title: "Block user", label: "Block user", variant: "primary" },
  unblock: { title: "Unblock user", label: "Unblock", variant: "success" },
};

export default function AdminUsersPage() {
  const { showToast } = useToast();
  const [filters, setFilters] = useState({ q: "", role: "", status: "" });
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ items: [], pagination: null });
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(null); // { user, action }
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 15 };
      if (query) params.q = query;
      if (filters.role) params.role = filters.role;
      if (filters.status) params.status = filters.status;
      setData(await adminService.listUsers(params));
    } catch (err) {
      showToast(err.message || "Could not load users", "error");
    } finally {
      setLoading(false);
    }
  }, [page, query, filters.role, filters.status, showToast]);

  useEffect(() => {
    load();
  }, [load]);

  // debounce search box
  useEffect(() => {
    const t = setTimeout(() => {
      setQuery(filters.q.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [filters.q]);

  const runAction = async (reason) => {
    setBusy(true);
    try {
      const res = await adminService.userAction(pending.user.user_id, pending.action, reason);
      showToast(res.message || "User updated", "success");
      setPending(null);
      await load();
    } catch (err) {
      showToast(err.message || "Action failed", "error");
    } finally {
      setBusy(false);
    }
  };

  const copy = pending ? ACTION_COPY[pending.action] : null;

  return (
    <AppShell title="User Management" subtitle="Verify, block and unblock accounts">
      <Card>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 mb-4">
          <div className="relative sm:col-span-2">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={filters.q}
              onChange={(e) => setFilters((p) => ({ ...p, q: e.target.value }))}
              placeholder="Search name, email or phone"
              aria-label="Search users"
              className="w-full min-h-[42px] rounded-lg border border-slate-300 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:border-brand focus:ring-brand/20"
            />
          </div>
          <Select aria-label="Filter by role" value={filters.role} onChange={(e) => { setFilters((p) => ({ ...p, role: e.target.value })); setPage(1); }}>
            <option value="">All roles</option>
            <option value="donor">Donors</option>
            <option value="requester">Requesters</option>
            <option value="admin">Admins</option>
          </Select>
          <Select aria-label="Filter by status" value={filters.status} onChange={(e) => { setFilters((p) => ({ ...p, status: e.target.value })); setPage(1); }}>
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="pending">Pending</option>
            <option value="blocked">Blocked</option>
          </Select>
        </div>

        {loading ? (
          <Loader />
        ) : data.items.length === 0 ? (
          <EmptyState icon={Users} title="No users found" message="Try a different search or filter." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[720px]">
              <thead>
                <tr className="text-left text-xs text-slate-500 border-b border-slate-100">
                  <th className="py-2 pr-3 font-semibold">User</th>
                  <th className="py-2 pr-3 font-semibold">Role</th>
                  <th className="py-2 pr-3 font-semibold">District</th>
                  <th className="py-2 pr-3 font-semibold">Status</th>
                  <th className="py-2 pr-3 font-semibold">Joined</th>
                  <th className="py-2 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.items.map((u) => (
                  <tr key={u.user_id}>
                    <td className="py-2.5 pr-3">
                      <p className="font-semibold text-ink">{u.full_name}</p>
                      <p className="text-xs text-slate-500">{u.email} · {u.phone}</p>
                    </td>
                    <td className="py-2.5 pr-3">
                      <div className="flex items-center gap-1.5 capitalize">
                        {u.role}
                        {u.blood_group && <BloodGroupBadge group={u.blood_group} size="sm" />}
                      </div>
                    </td>
                    <td className="py-2.5 pr-3 text-slate-600">{u.district || "—"}</td>
                    <td className="py-2.5 pr-3">
                      <div className="flex flex-wrap gap-1">
                        <StatusBadge status={u.account_status} />
                        {u.role !== "admin" && <VerifiedBadge verified={u.is_verified} />}
                      </div>
                    </td>
                    <td className="py-2.5 pr-3 text-slate-600 whitespace-nowrap">{formatDateBD(u.created_at)}</td>
                    <td className="py-2.5 text-right whitespace-nowrap">
                      {u.role !== "admin" && (
                        <div className="inline-flex gap-1.5">
                          {!u.is_verified && (
                            <Button size="sm" variant="secondary" onClick={() => setPending({ user: u, action: "verify" })}>
                              Verify
                            </Button>
                          )}
                          {u.account_status === "blocked" ? (
                            <Button size="sm" variant="secondary" onClick={() => setPending({ user: u, action: "unblock" })}>
                              Unblock
                            </Button>
                          ) : (
                            <Button size="sm" variant="danger" onClick={() => setPending({ user: u, action: "block" })}>
                              Block
                            </Button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination pagination={data.pagination} onPageChange={setPage} />
      </Card>

      <ConfirmDialog
        open={Boolean(pending)}
        onClose={() => setPending(null)}
        onConfirm={runAction}
        loading={busy}
        title={copy?.title}
        message={
          pending?.action === "block"
            ? `${pending.user.full_name} will be logged out and unable to use LifeLink AI.`
            : `Apply “${pending?.action}” to ${pending?.user.full_name}?`
        }
        reasonLabel="Reason (saved in the audit log)"
        reasonRequired={pending?.action === "block"}
        confirmLabel={copy?.label}
        variant={copy?.variant}
      />
    </AppShell>
  );
}
