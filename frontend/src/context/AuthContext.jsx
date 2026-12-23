import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import * as authService from "../services/authService.js";
import * as userService from "../services/userService.js";
import {
  clearAuthStorage,
  getStoredToken,
  getStoredUser,
  registerUnauthorizedHandler,
  setAuthStorage,
  updateStoredUser,
} from "../services/api.js";
import { useToast } from "./ToastContext.jsx";

const AuthContext = createContext(null);

export function getDashboardPathByRole(role) {
  if (role === "admin") return "/admin/dashboard";
  if (role === "requester") return "/requester/dashboard";
  return "/donor/dashboard";
}

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [token, setToken] = useState(() => getStoredToken());
  const [user, setUser] = useState(() => getStoredUser());
  const [donorProfile, setDonorProfile] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(getStoredToken()));
  const [loggedOut, setLoggedOut] = useState(false);

  const forceLogout = useCallback(
    (reason) => {
      clearAuthStorage();
      setToken(null);
      setUser(null);
      setDonorProfile(null);
      if (reason) showToast(reason, "warning");
      navigate("/login", { replace: true });
    },
    [navigate, showToast]
  );

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      forceLogout("Your session expired. Please log in again.");
    });
    return () => registerUnauthorizedHandler(null);
  }, [forceLogout]);

  const refreshUser = useCallback(async () => {
    const activeToken = getStoredToken();
    if (!activeToken) {
      setLoading(false);
      return null;
    }
    try {
      const profile = await userService.getProfile();
      const { donor_profile, ...safeUser } = profile;
      setUser(safeUser);
      setDonorProfile(donor_profile || null);
      updateStoredUser(safeUser);
      return profile;
    } catch (err) {
      if (err.status === 401) {
        clearAuthStorage();
        setToken(null);
        setUser(null);
        setDonorProfile(null);
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (token) {
      refreshUser();
    } else {
      setLoading(false);
    }
  }, [token, refreshUser]);

  const login = async (credentials, rememberMe = true) => {
    const data = await authService.login(credentials);
    setLoggedOut(false);
    setAuthStorage(data.token, data.user, rememberMe);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const register = async (payload) => {
    const data = await authService.register(payload);
    setLoggedOut(false);
    setAuthStorage(data.token, data.user, true);
    setToken(data.token);
    setUser(data.user);
    setDonorProfile(data.donor_profile || null);
    return data;
  };

  const logout = async () => {
    await authService.logout();
    setLoggedOut(true);
    clearAuthStorage();
    setToken(null);
    setUser(null);
    setDonorProfile(null);
    showToast("You have been logged out.", "info");
    navigate("/", { replace: true });
  };

  const updateToken = (newToken) => {
    const remember = Boolean(localStorage.getItem("lifelink_token"));
    setAuthStorage(newToken, user, remember);
    setToken(newToken);
  };

  const value = {
    token,
    user,
    donorProfile,
    loading,
    loggedOut,
    isAuthenticated: Boolean(token && user),
    login,
    register,
    logout,
    refreshUser,
    updateToken,
    setUser,
    setDonorProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
