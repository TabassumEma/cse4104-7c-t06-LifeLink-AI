import { Navigate, Outlet, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { getDashboardPathByRole, useAuth } from "../../context/AuthContext.jsx";

function FullPageLoader() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-3">
      <Loader2 className="animate-spin text-brand" size={28} />
      <p className="text-sm font-medium text-slate-600">Loading your LifeLink AI session...</p>
    </div>
  );
}

export function ProtectedRoute({ allowedRoles, children }) {
  const { isAuthenticated, user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <FullPageLoader />;

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getDashboardPathByRole(user.role)} replace />;
  }

  return children || <Outlet />;
}

export function GuestRoute({ children }) {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) return <FullPageLoader />;

  if (isAuthenticated) {
    return <Navigate to={getDashboardPathByRole(user.role)} replace />;
  }

  return children || <Outlet />;
}
