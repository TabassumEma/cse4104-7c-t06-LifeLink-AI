import { useEffect, useState } from "react";
import Sidebar from "./Sidebar.jsx";
import { TopBar } from "./Navbar.jsx";
import MobileBottomNav from "./MobileBottomNav.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { getUnreadNotificationCount } from "../../services/publicService.js";

export default function AppShell({
  title,
  subtitle,
  children,
  matchCount = 0,
  searchValue,
  onSearchChange,
}) {
  const { user, donorProfile, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let active = true;
    getUnreadNotificationCount().then((count) => {
      if (active) setUnreadCount(count);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <Sidebar
        role={user?.role}
        unreadCount={unreadCount}
        matchCount={matchCount}
        onLogout={logout}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          title={title}
          subtitle={subtitle}
          user={user}
          donorProfile={donorProfile}
          unreadCount={unreadCount}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          searchValue={searchValue}
          onSearchChange={onSearchChange}
        />

        <main className="flex-1 p-4 sm:p-6 pb-24 sm:pb-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      <MobileBottomNav role={user?.role} />
    </div>
  );
}
