import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { ToastProvider } from "./context/ToastContext.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";
import { GuestRoute, ProtectedRoute } from "./components/common/RouteGuards.jsx";

import LandingPage from "./pages/public/LandingPage.jsx";
import LoginPage from "./pages/public/LoginPage.jsx";
import RegisterPage from "./pages/public/RegisterPage.jsx";
import ForgotPasswordPage from "./pages/public/ForgotPasswordPage.jsx";
import ResetPasswordPage from "./pages/public/ResetPasswordPage.jsx";

import DonorDashboardPage from "./pages/donor/DonorDashboardPage.jsx";
import ProfilePage from "./pages/shared/ProfilePage.jsx";
import RoleRoutePlaceholder from "./pages/RoleRoutePlaceholder.jsx";

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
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
              <Route
                path="/notifications"
                element={
                  <RoleRoutePlaceholder
                    title="Notifications"
                    description="In-app alerts and read/unread filters will be rendered here."
                  />
                }
              />
            </Route>

            {/* Donor routes */}
            <Route element={<ProtectedRoute allowedRoles={["donor"]} />}>
              <Route path="/donor/dashboard" element={<DonorDashboardPage />} />
              <Route
                path="/donor/requests"
                element={
                  <RoleRoutePlaceholder
                    title="Requests for Me"
                    description="Full list of AI-matched requests for donors."
                  />
                }
              />
              <Route
                path="/donor/requests/:id"
                element={
                  <RoleRoutePlaceholder
                    title="Matched Request Details"
                    description={`Matched request details and "I'm Going" confirmation screen.`}
                  />
                }
              />
              <Route
                path="/donor/donations"
                element={
                  <RoleRoutePlaceholder
                    title="My Donations"
                    description="Completed donations and eligibility countdown history."
                  />
                }
              />
            </Route>

            {/* Requester routes (also accessible to donors & admins for emergency requests) */}
            <Route element={<ProtectedRoute allowedRoles={["requester", "donor", "admin"]} />}>
              <Route
                path="/requester/dashboard"
                element={
                  <RoleRoutePlaceholder
                    title="Requester Dashboard"
                    description="Track blood requests, progress bars, and AI assistant banner."
                  />
                }
              />
              <Route
                path="/requester/requests"
                element={
                  <RoleRoutePlaceholder
                    title="My Requests"
                    description="All submitted blood requests and their statuses."
                  />
                }
              />
              <Route
                path="/requester/requests/new"
                element={
                  <RoleRoutePlaceholder
                    title="New Blood Request + AI Assistant"
                    description="Paste free text for Gemini AI form-filling or submit manually."
                  />
                }
              />
              <Route
                path="/requester/requests/:id"
                element={
                  <RoleRoutePlaceholder
                    title="Request Details & AI-Ranked Donors"
                    description="Ranked donor cards with AI scores, reasons, and commitment status."
                  />
                }
              />
            </Route>

            {/* Admin routes */}
            <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
              <Route
                path="/admin/dashboard"
                element={
                  <RoleRoutePlaceholder
                    title="Admin Dashboard"
                    description="Platform KPIs, blood-group chart, pending verifications, and AI performance."
                  />
                }
              />
              <Route
                path="/admin/users"
                element={
                  <RoleRoutePlaceholder
                    title="Admin User Management"
                    description="Search, verify, block, and unblock users with audit reasons."
                  />
                }
              />
              <Route
                path="/admin/requests"
                element={
                  <RoleRoutePlaceholder
                    title="Admin Blood Requests"
                    description="Review all blood requests and remove fake or duplicate posts."
                  />
                }
              />
              <Route
                path="/admin/hospitals"
                element={
                  <RoleRoutePlaceholder
                    title="Admin Hospitals"
                    description="Approve pending hospitals and manage hospital records."
                  />
                }
              />
              <Route
                path="/admin/ai-logs"
                element={
                  <RoleRoutePlaceholder
                    title="Admin AI Logs"
                    description="Monitor Gemini API calls, latency, and fallback rates."
                  />
                }
              />
              <Route
                path="/admin/audit-log"
                element={
                  <RoleRoutePlaceholder
                    title="Admin Audit Log"
                    description="Review all recorded moderation actions."
                  />
                }
              />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
