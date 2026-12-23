import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  HeartHandshake,
  Droplets,
  Bell,
  User,
  Plus,
  Settings,
  LogOut,
  Users,
  FileText,
  Building2,
  Bot,
  ClipboardList,
  X,
} from "lucide-react";

function getMenuItems(role, { unreadCount = 0, matchCount = 0 } = {}) {
  if (role === "admin") {
    return [
      { to: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { to: "/admin/users", label: "Users", icon: Users },
      { to: "/admin/requests", label: "Blood Requests", icon: FileText },
      { to: "/admin/hospitals", label: "Hospitals", icon: Building2 },
      { to: "/admin/ai-logs", label: "AI Logs", icon: Bot },
      { to: "/admin/audit-log", label: "Audit Log", icon: ClipboardList },
    ];
  }

  if (role === "requester") {
    return [
      { to: "/requester/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { to: "/requester/requests/new", label: "New Request", icon: Plus },
      { to: "/requester/requests", label: "My Requests", icon: FileText },
      { to: "/notifications", label: "Notifications", icon: Bell, badge: unreadCount },
      { to: "/profile", label: "My Profile", icon: User },
    ];
  }

  return [
    { to: "/donor/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/donor/requests", label: "Requests for Me", icon: HeartHandshake, badge: matchCount },
    { to: "/donor/donations", label: "My Donations", icon: Droplets },
    { to: "/notifications", label: "Notifications", icon: Bell, badge: unreadCount },
    { to: "/profile", label: "My Profile", icon: User },
  ];
}

export default function Sidebar({
  role = "donor",
  unreadCount = 0,
  matchCount = 0,
  onLogout,
  mobileOpen = false,
  onCloseMobile,
}) {
  const menuItems = getMenuItems(role, { unreadCount, matchCount });

  const linkClass = ({ isActive }) =>
    [
      "flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
      isActive
        ? "bg-red-50 text-brand font-semibold"
        : "text-slate-600 hover:bg-slate-100 hover:text-ink",
    ].join(" ");

  const content = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200 w-60">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-100 shrink-0">
        <NavLink to="/" className="flex items-center gap-2.5" onClick={onCloseMobile}>
          <span className="w-8 h-8 rounded-full bg-brand text-white flex items-center justify-center">
            <Droplets size={17} />
          </span>
          <span className="text-base font-bold text-ink tracking-tight">LifeLink AI</span>
        </NavLink>
        {mobileOpen && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 text-slate-500 hover:text-ink rounded-lg cursor-pointer"
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4">
        <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Menu
        </p>
        <nav className="space-y-1" aria-label="Main navigation">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink key={item.to} to={item.to} className={linkClass} onClick={onCloseMobile}>
                <span className="flex items-center gap-2.5">
                  <Icon size={17} />
                  <span>{item.label}</span>
                </span>
                {item.badge > 0 && (
                  <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-brand text-white text-[11px] font-bold">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        {role === "donor" && (
          <div className="mt-6">
            <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Quick Action
            </p>
            <NavLink to="/requester/requests/new" className={linkClass} onClick={onCloseMobile}>
              <span className="flex items-center gap-2.5">
                <Plus size={17} />
                <span>Request Blood</span>
              </span>
            </NavLink>
          </div>
        )}
      </div>

      <div className="p-3 border-t border-slate-100 space-y-1 shrink-0">
        <NavLink to="/profile" className={linkClass} onClick={onCloseMobile}>
          <span className="flex items-center gap-2.5">
            <Settings size={17} />
            <span>Settings</span>
          </span>
        </NavLink>
        <button
          type="button"
          onClick={() => {
            onCloseMobile?.();
            onLogout?.();
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-600 hover:bg-red-50 hover:text-brand transition-colors cursor-pointer"
        >
          <LogOut size={17} />
          <span>Log out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0">{content}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/40" onClick={onCloseMobile} />
          <div className="relative z-50 h-full">{content}</div>
        </div>
      )}
    </>
  );
}
