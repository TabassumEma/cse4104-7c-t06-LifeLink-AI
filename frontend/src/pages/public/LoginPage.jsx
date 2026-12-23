import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Mail, Lock, ShieldAlert } from "lucide-react";
import AuthSplitLayout from "../../components/layout/AuthSplitLayout.jsx";
import { Input } from "../../components/common/Input.jsx";
import Button from "../../components/common/Button.jsx";
import { getDashboardPathByRole, useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { isValidBDPhone, validateLoginForm } from "../../utils/validators.js";

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const { showToast } = useToast();

  const [form, setForm] = useState({ email: "", password: "" });
  const [rememberMe, setRememberMe] = useState(true);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
    setApiError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validation = validateLoginForm(form);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    // Backend currently supports email login; surface a clear hint if user typed a phone number
    if (isValidBDPhone(form.email) && !form.email.includes("@")) {
      setErrors({
        email: "Backend currently accepts email login; please enter your registered email address.",
      });
      return;
    }

    setSubmitting(true);
    setApiError("");
    try {
      const user = await login(
        { email: form.email.trim(), password: form.password },
        rememberMe
      );
      showToast(`Welcome back, ${user.full_name}!`, "success");
      const target = location.state?.from || getDashboardPathByRole(user.role);
      navigate(target, { replace: true });
    } catch (err) {
      setErrors(err.fieldErrors || {});
      setApiError(err.message || "Invalid email or password");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthSplitLayout
      headline="Welcome back."
      subtitle="Log in to respond to requests or track your blood request."
      benefits={[
        "AI ranks the best donors for every request",
        "Your phone number stays private until you accept",
        "Automatic reminders when you can donate again",
      ]}
    >
      <div className="max-w-md mx-auto">
        <h2 className="text-2xl font-bold text-ink">Log in</h2>
        <p className="text-sm text-slate-500 mt-1">Use your email or phone number</p>

        {apiError && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-brand">
            {apiError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <Input
            label="Email or phone number"
            name="email"
            type="text"
            autoComplete="username"
            placeholder="nusrat.akter@gmail.com"
            value={form.email}
            onChange={handleChange}
            error={errors.email}
            leftIcon={<Mail size={16} />}
            required
          />

          <Input
            label="Password"
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            value={form.password}
            onChange={handleChange}
            error={errors.password}
            leftIcon={<Lock size={16} />}
            rightElement={
              <Link
                to="/forgot-password"
                className="text-xs font-semibold text-brand hover:underline"
              >
                Forgot password?
              </Link>
            }
            required
          />

          <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-brand focus:ring-brand"
            />
            <span>Keep me logged in</span>
          </label>

          <Button type="submit" variant="primary" size="lg" fullWidth loading={submitting}>
            Log in
          </Button>
        </form>

        <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-slate-500">
          <ShieldAlert size={14} className="text-slate-400" />
          <span>5 failed attempts pause login for 15 minutes</span>
        </p>

        <p className="mt-6 text-center text-sm text-slate-600">
          New to LifeLink AI?{" "}
          <Link to="/register" className="font-semibold text-brand hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </AuthSplitLayout>
  );
}
