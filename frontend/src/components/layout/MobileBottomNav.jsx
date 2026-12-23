import { NavLink } from "react-router-dom";
import { LayoutDashboard, HeartHandshake, Droplets, User, FileText, Bell, Users, Plus } from "lucide-react";

export default function MobileBottomNav({ role = "donor" }) {
  const tabs =
    role === "admin"
      ? [
          { to: "/admin/dashboard", label: "Home", icon: LayoutDashboard },
          { to: "/admin/users", label: "Users", icon: Users },
          { to: "/admin/requests", label: "Requests", icon: FileText },
          { to: "/profile", label: "Profile", icon: User },
        ]
      : role === "requester"
        ? [
            { to: "/requester/dashboard", label: "Home", icon: LayoutDashboard },
            { to: "/requester/requests/new", label: "Request", icon: Plus },
            { to: "/notifications", label: "Alerts", icon: Bell },
            { to: "/profile", label: "Profile", icon: User },
          ]
        : [
            { to: "/donor/dashboard", label: "Home", icon: LayoutDashboard },
            { to: "/donor/requests", label: "Requests", icon: HeartHandshake },
            { to: "/donor/donations", label: "Donations", icon: Droplets },
            { to: "/profile", label: "Profile", icon: User },
          ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="sm:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 grid grid-cols-4 h-16"
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        return (
          <NavLink
            key={tab.to}
            to={tab.to}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                isActive ? "text-brand font-semibold" : "text-slate-500 hover:text-ink"
              }`
            }
          >
            <Icon size={18} />
            <span>{tab.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}
