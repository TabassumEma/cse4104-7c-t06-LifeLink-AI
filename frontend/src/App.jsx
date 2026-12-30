import { BrowserRouter, Routes, Route, Outlet } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ToastProvider } from "./components/ui/Toast";
import Navbar from "./components/Navbar";
import AppShell from "./components/AppShell";
import ProtectedRoute from "./components/ProtectedRoute";
import Home from "./pages/public/Home";
import Placeholder from "./pages/Placeholder";
import DonorRegister from "./pages/auth/DonorRegister";
import DonorLogin from "./pages/auth/DonorLogin";
import AdminLogin from "./pages/auth/AdminLogin";
import DonorDashboard from "./pages/donor/DonorDashboard";
import DonorProfile from "./pages/donor/DonorProfile";
import DonationHistory from "./pages/donor/DonationHistory";
import Notifications from "./pages/donor/Notifications";
import AdminDashboard from "./pages/admin/AdminDashboard";
import ManageDonors from "./pages/admin/ManageDonors";
import ManageRequests from "./pages/admin/ManageRequests";
import CreateAdmin from "./pages/admin/CreateAdmin";
import AuditLog from "./pages/admin/AuditLog";
import RequesterLogin from "./pages/auth/RequesterLogin";
import RequesterDashboard from "./pages/requester/RequesterDashboard";
import NewRequest from "./pages/requester/NewRequest";
import RequestDetails from "./pages/requester/RequestDetails";
import DonorRequests from "./pages/donor/DonorRequests";
import DonorRequestDetails from "./pages/donor/DonorRequestDetails";
import RequesterNotifications from "./pages/requester/RequesterNotifications";
import RequesterProfile from "./pages/requester/RequesterProfile";
import ApiTest from "./pages/ApiTest";
import Login from "./pages/auth/Login";
import ManageHospitals from "./pages/admin/ManageHospitals";

function PublicLayout() {
  return (
    <>
      <Navbar />
      <Outlet />
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/api-test" element={<ApiTest />} />

            {/* public pages: top navbar */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<Home />} />
              <Route path="/request" element={<Placeholder title="Request Blood" />} />
              <Route path="/track" element={<Placeholder title="Track Request" />} />
              <Route path="/login" element={<Login />} />
              <Route path="/donor/login" element={<DonorLogin />} />
              <Route path="/donor/register" element={<DonorRegister />} />
              <Route path="/admin/login" element={<AdminLogin />} />
              <Route path="/requester/login" element={<RequesterLogin />} />
            </Route>

            {/* donor pages: sidebar shell */}
            <Route
              element={
                <ProtectedRoute role="donor">
                  <AppShell />
                </ProtectedRoute>
              }
            >
              <Route path="/donor/dashboard" element={<DonorDashboard />} />
              <Route path="/donor/requests" element={<DonorRequests />} />
              <Route path="/donor/requests/:id" element={<DonorRequestDetails />} />
              <Route path="/donor/history" element={<DonationHistory />} />
              <Route path="/donor/notifications" element={<Notifications />} />
              <Route path="/donor/profile" element={<DonorProfile />} />
            </Route>

            {/* admin pages: sidebar shell */}
            <Route
              element={
                <ProtectedRoute role="admin">
                  <AppShell />
                </ProtectedRoute>
              }
            >
              <Route path="/admin/dashboard" element={<AdminDashboard />} />
              <Route path="/admin/donors" element={<ManageDonors />} />
              <Route path="/admin/requests" element={<ManageRequests />} />
              <Route path="/admin/hospitals" element={<ManageHospitals />} />
              <Route path="/admin/create" element={<CreateAdmin />} />
              <Route path="/admin/audit" element={<AuditLog />} />
            </Route>

            {/* requester pages: sidebar shell */}
            <Route
              element={
                <ProtectedRoute role="requester">
                  <AppShell />
                </ProtectedRoute>
              }
            >
              <Route path="/requester/dashboard" element={<RequesterDashboard />} />
              <Route path="/requester/new" element={<NewRequest />} />
              <Route path="/requester/requests/:id" element={<RequestDetails />} />
              <Route path="/requester/notifications" element={<RequesterNotifications />} />
              <Route path="/requester/profile" element={<RequesterProfile />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}