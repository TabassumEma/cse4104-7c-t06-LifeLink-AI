import { Link, useNavigate } from "react-router-dom";
import { Bell, Droplets, Menu, Search } from "lucide-react";
import Button from "../common/Button.jsx";
import { getInitials } from "../../utils/formatters.js";
import { getDashboardPathByRole, useAuth } from "../../context/AuthContext.jsx";

export function PublicNavbar() {
  const { isAuthenticated, user, logout } = useAuth();

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2.5 shrink-0">
          <span className="w-8 h-8 rounded-full bg-brand text-white flex items-center justify-center">
            <Droplets size={17} />
          </span>
          <span className="text-base font-bold text-ink tracking-tight">LifeLink AI</span>
        </Link>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
          <a href="#how-it-works" className="hover:text-ink transition-colors">
            How it works
          </a>
          <a href="#availability" className="hover:text-ink transition-colors">
            Blood availability
          </a>
          <a href="#why-donate" className="hover:text-ink transition-colors">
            Why donate
          </a>
          <a href="#about" className="hover:text-ink transition-colors">
            About
          </a>
        </nav>

        <div className="flex items-center gap-2.5">
          {isAuthenticated ? (
            <>
              <Link to={getDashboardPathByRole(user?.role)}>
                <Button variant="secondary" size="sm">
                  Dashboard
                </Button>
              </Link>
              <Button variant="primary" size="sm" onClick={logout}>
                Log out
              </Button>
            </>
          ) : (
            <>
              <Link to="/login">
                <Button variant="secondary" size="sm">
                  Log in
                </Button>
              </Link>
              <Link to="/register">
                <Button variant="primary" size="sm">
                  Register
                </Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export function TopBar({
  title = "Dashboard",
  subtitle,
  user,
  donorProfile,
  unreadCount = 0,
  onOpenMobileMenu,
  searchValue = "",
  onSearchChange,
}) {
  const navigate = useNavigate();
  const initials = getInitials(user?.full_name);
  const roleLabel =
    user?.role === "donor" && donorProfile?.blood_group
      ? `Donor · ${donorProfile.blood_group}`
      : user?.role
        ? user.role.charAt(0).toUpperCase() + user.role.slice(1)
        : "User";

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-ink cursor-pointer"
          aria-label="Open menu"
        >
          <Menu size={20} />
        </button>
        <div className="min-w-0">
          <h1 className="text-lg sm:text-xl font-bold text-ink truncate">{title}</h1>
          {subtitle && <p className="text-xs text-slate-500 truncate hidden sm:block">{subtitle}</p>}
        </div>
      </div>

      <div className="flex items-center gap-3 sm:gap-4 shrink-0">
        {onSearchChange && (
          <div className="hidden md:block relative w-56 lg:w-64">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchValue}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search..."
              className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 bg-slate-50 text-sm text-ink placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-brand"
            />
          </div>
        )}

        <button
          type="button"
          onClick={() => navigate("/notifications")}
          className="relative w-10 h-10 rounded-full border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-600 cursor-pointer"
          aria-label="Notifications"
        >
          <Bell size={18} />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-brand text-white text-[10px] font-bold flex items-center justify-center">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </button>

        <Link
          to="/profile"
          className="flex items-center gap-2.5 pl-1 pr-2 py-1 rounded-lg hover:bg-slate-50 transition-colors"
        >
          <div className="w-9 h-9 rounded-full bg-slate-100 border border-slate-200 text-ink font-bold text-xs flex items-center justify-center shrink-0">
            {initials}
          </div>
          <div className="hidden sm:block text-left leading-tight">
            <p className="text-xs font-semibold text-ink max-w-[140px] truncate">{user?.full_name || "Account"}</p>
            <p className="text-[11px] text-slate-500">{roleLabel}</p>
          </div>
        </Link>
      </div>
    </header>
  );
}
