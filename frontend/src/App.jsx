import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { ToastProvider } from "./context/ToastContext.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";
import { GuestRoute, ProtectedRoute } from "./components/common/RouteGuards.jsx";
import Loader from "./components/common/Loader.jsx";

const LandingPage = lazy(() => import("./pages/public/LandingPage.jsx"));
const LoginPage = lazy(() => import("./pages/public/LoginPage.jsx"));
const RegisterPage = lazy(() => import("./pages/public/RegisterPage.jsx"));
const ForgotPasswordPage = lazy(() => import("./pages/public/ForgotPasswordPage.jsx"));
const ResetPasswordPage = lazy(() => import("./pages/public/ResetPasswordPage.jsx"));

const DonorDashboardPage = lazy(() => import("./pages/donor/DonorDashboardPage.jsx"));
const ProfilePage = lazy(() => import("./pages/shared/ProfilePage.jsx"));
const DonorRequestsPage = lazy(() => import("./pages/donor/DonorRequestsPage.jsx"));
const DonorRequestDetailsPage = lazy(() => import("./pages/donor/DonorRequestDetailsPage.jsx"));
const DonationsPage = lazy(() => import("./pages/donor/DonationsPage.jsx"));
const NotificationsPage = lazy(() => import("./pages/shared/NotificationsPage.jsx"));
const RequesterDashboardPage = lazy(() => import("./pages/requester/RequesterDashboardPage.jsx"));
const MyRequestsPage = lazy(() => import("./pages/requester/MyRequestsPage.jsx"));
const RequestFormPage = lazy(() => import("./pages/requester/RequestFormPage.jsx"));
const RequestDetailsPage = lazy(() => import("./pages/requester/RequestDetailsPage.jsx"));
const AdminDashboardPage = lazy(() => import("./pages/admin/AdminDashboardPage.jsx"));
const AdminUsersPage = lazy(() => import("./pages/admin/AdminUsersPage.jsx"));
const AdminRequestsPage = lazy(() => import("./pages/admin/AdminRequestsPage.jsx"));
const AdminHospitalsPage = lazy(() => import("./pages/admin/AdminHospitalsPage.jsx"));
const AdminAuditLogPage = lazy(() => import("./pages/admin/AdminAuditLogPage.jsx"));
const RoleRoutePlaceholder = lazy(() => import("./pages/RoleRoutePlaceholder.jsx"));

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Suspense fallback={<Loader className="min-h-screen" />}>
            <Routes>
              {/* Public routes */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />

              {/* Guest-only auth routes */}
              <Route element={<GuestRoute />}>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              </Route>

              {/* Shared authenticated routes (all roles) */}
              <Route element={<ProtectedRoute />}>
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/notifications" element={<NotificationsPage />} />
              </Route>

              {/* Donor routes */}
              <Route element={<ProtectedRoute allowedRoles={["donor"]} />}>
                <Route path="/donor/dashboard" element={<DonorDashboardPage />} />
                <Route path="/donor/requests" element={<DonorRequestsPage />} />
                <Route path="/donor/requests/:id" element={<DonorRequestDetailsPage />} />
                <Route path="/donor/donations" element={<DonationsPage />} />
              </Route>

              {/* Requester routes – the backend only lets requesters and admins create requests */}
              <Route element={<ProtectedRoute allowedRoles={["requester", "admin"]} />}>
                <Route path="/requester/dashboard" element={<RequesterDashboardPage />} />
                <Route path="/requester/requests" element={<MyRequestsPage />} />
                <Route path="/requester/requests/new" element={<RequestFormPage />} />
                <Route path="/requester/requests/:id" element={<RequestDetailsPage />} />
                <Route path="/requester/requests/:id/edit" element={<RequestFormPage />} />
              </Route>

              {/* Admin routes */}
              <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
                <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
                <Route path="/admin/users" element={<AdminUsersPage />} />
                <Route path="/admin/requests" element={<AdminRequestsPage />} />
                <Route path="/admin/hospitals" element={<AdminHospitalsPage />} />
                <Route path="/admin/audit-log" element={<AdminAuditLogPage />} />
                <Route
                  path="/admin/ai-logs"
                  element={
                    <RoleRoutePlaceholder
                      title="AI Logs"
                      description="Gemini API call logs (latency, fallback rate, token usage) will be shown here once AI integration is added in Week 08."
                    />
                  }
                />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
