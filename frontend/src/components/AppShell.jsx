import { useEffect } from "react";
import { NavLink, Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Droplet,
  Heart,
  History,
  Bell,
  User,
  LogOut,
  Users,
  ClipboardList,
  UserPlus,
  ScrollText,
  Plus,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { getProfile } from "../utils/donorProfileStore";
import { useNotifications, syncCooldownNotifications } from "../utils/notificationStore";
import { useRequesterNotifications } from "../utils/requesterNotificationStore";

// menus follow the Week 05 UI design (more items will be added as pages are built)
const menus = {
  donor: [
    { to: "/donor/dashboard", label: "Dashboard", short: "Home", icon: LayoutDashboard },
    { to: "/donor/requests", label: "Requests for Me", short: "Requests", icon: Heart },
    { to: "/donor/history", label: "My Donations", short: "Donations", icon: History },
    { to: "/donor/notifications", label: "Notifications", short: "Alerts", icon: Bell, badge: true },
    { to: "/donor/profile", label: "My Profile", short: "Profile", icon: User },
  ],
  requester: [
    { to: "/requester/dashboard", label: "Dashboard", short: "Home", icon: LayoutDashboard },
    { to: "/requester/new", label: "New Request", short: "New", icon: Plus },
        { to: "/requester/notifications", label: "Notifications", short: "Alerts", icon: Bell, badge: true },
    { to: "/requester/profile", label: "My Profile", short: "Profile", icon: User },
  ],
  admin: [
    { to: "/admin/dashboard", label: "Dashboard", short: "Home", icon: LayoutDashboard },
    { to: "/admin/donors", label: "User Management", short: "Users", icon: Users },
    { to: "/admin/requests", label: "Blood Requests", short: "Requests", icon: ClipboardList },
    { to: "/admin/audit", label: "Audit Log", short: "Audit", icon: ScrollText },
    { to: "/admin/create", label: "Create Admin", short: "Admins", icon: UserPlus },
  ],
};

function SideLink({ item, unread }) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.to}
      className={({ isActive }) =>
        `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium ${
          isActive ? "bg-brand/10 text-brand" : "text-muted hover:bg-slate-100"
        }`
      }
    >
      <Icon size={18} />
      <span className="flex-1">{item.label}</span>
      {item.badge && unread > 0 && (
        <span className="rounded-full bg-brand px-2 py-0.5 text-xs font-bold text-white">
          {unread}
        </span>
      )}
    </NavLink>
  );
}

export default function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();

    // each role has its own notification list
  const donorUnread = useNotifications().filter((n) => !n.read).length;
  const requesterUnread = useRequesterNotifications().filter((n) => !n.read).length;
  const unread =
    user.role === "donor" ? donorUnread : user.role === "requester" ? requesterUnread : 0;

  const items = menus[user.role] || [];
  const current = items.find((i) => pathname.startsWith(i.to));
  const initials = user.name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  // create cooldown reminders from the donor's last donation
  useEffect(() => {
    if (user.role === "donor") syncCooldownNotifications(getProfile());
  }, [user.role]);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <div className="min-h-screen">
      {/* desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200 bg-white lg:flex">
        <Link to="/" className="flex items-center gap-2 px-6 py-5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand text-white">
            <Droplet size={18} />
          </span>
          <span className="text-lg font-bold">
            LifeLink <span className="text-brand">AI</span>
          </span>
        </Link>
        <p className="px-6 pb-2 text-xs font-semibold tracking-wider text-slate-400">MENU</p>
        <nav className="flex-1 space-y-1 px-3">
          {items.map((item) => (
            <SideLink key={item.to} item={item} unread={unread} />
          ))}
        </nav>
        <button
          onClick={handleLogout}
          className="m-3 flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted hover:bg-slate-100"
        >
          <LogOut size={18} /> Log out
        </button>
      </aside>

      <div className="lg:pl-64">
        {/* top bar */}
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 lg:px-8">
          <h1 className="text-lg font-bold">{current?.label || "Dashboard"}</h1>
          <div className="flex items-center gap-3">
            {user.role !== "admin" && (
              <Link
                to={`/${user.role}/notifications`}
                className="relative rounded-full border border-slate-200 p-2 hover:bg-slate-50"
                aria-label="Notifications"
              >
                <Bell size={18} />
                {unread > 0 && (
                  <span className="absolute -right-1 -top-1 rounded-full bg-brand px-1.5 text-[10px] font-bold text-white">
                    {unread}
                  </span>
                )}
              </Link>
            )}
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-200 text-sm font-bold">
                {initials}
              </span>
              <div className="hidden text-left sm:block">
                <p className="text-sm font-semibold leading-tight">{user.name}</p>
                <p className="text-xs capitalize text-muted">{user.role}</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="rounded-full p-2 text-muted hover:bg-slate-100 lg:hidden"
              aria-label="Log out"
            >
              <LogOut size={18} />
            </button>
          </div>
        </header>

        <main className="pb-24 lg:pb-8">
          <Outlet />
        </main>
      </div>

      {/* mobile and tablet bottom tab bar */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-slate-200 bg-white lg:hidden">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `relative flex flex-1 flex-col items-center gap-1 py-2 text-[11px] font-medium ${
                  isActive ? "text-brand" : "text-muted"
                }`
              }
            >
              <Icon size={20} />
              {item.short}
              {item.badge && unread > 0 && (
                <span className="absolute right-1/4 top-1 h-2 w-2 rounded-full bg-brand" />
              )}
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}