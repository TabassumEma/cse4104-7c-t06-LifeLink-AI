import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { KeyRound, Lock } from "lucide-react";
import AuthSplitLayout from "../../components/layout/AuthSplitLayout.jsx";
import { Input } from "../../components/common/Input.jsx";
import Button from "../../components/common/Button.jsx";
import * as authService from "../../services/authService.js";
import { useToast } from "../../context/ToastContext.jsx";
import { isStrongPassword } from "../../utils/validators.js";

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    token: params.get("token") || "",
    new_password: "",
    confirm_password: "",
  });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!form.token.trim() || form.token.trim().length < 32) {
      nextErrors.token = "Enter a valid reset token";
    }
    if (!isStrongPassword(form.new_password)) {
      nextErrors.new_password = "Must be 8–72 characters with at least 1 letter and 1 number";
    }
    if (form.confirm_password !== form.new_password) {
      nextErrors.confirm_password = "Passwords do not match";
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    setApiError("");
    try {
      await authService.resetPassword(form.token.trim(), form.new_password);
      showToast("Password updated. Please log in with your new password.", "success");
      navigate("/login", { replace: true });
    } catch (err) {
      setErrors(err.fieldErrors || {});
      setApiError(err.message || "Reset token is invalid or has expired");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthSplitLayout
      headline="Set a new password."
      subtitle="Choose a strong password containing at least 8 characters with letters and numbers."
    >
      <div className="max-w-md mx-auto">
        <h2 className="text-2xl font-bold text-ink">Reset password</h2>
        <p className="text-sm text-slate-500 mt-1">Paste your reset token and enter a new password.</p>

        {apiError && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-brand">
            {apiError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <Input
            label="Reset token"
            name="token"
            value={form.token}
            onChange={(e) => {
              setForm((p) => ({ ...p, token: e.target.value }));
              setErrors((p) => ({ ...p, token: undefined }));
            }}
            error={errors.token}
            leftIcon={<KeyRound size={16} />}
            required
          />
          <Input
            label="New password"
            name="new_password"
            type="password"
            value={form.new_password}
            onChange={(e) => {
              setForm((p) => ({ ...p, new_password: e.target.value }));
              setErrors((p) => ({ ...p, new_password: undefined }));
            }}
            error={errors.new_password}
            leftIcon={<Lock size={16} />}
            required
          />
          <Input
            label="Confirm password"
            name="confirm_password"
            type="password"
            value={form.confirm_password}
            onChange={(e) => {
              setForm((p) => ({ ...p, confirm_password: e.target.value }));
              setErrors((p) => ({ ...p, confirm_password: undefined }));
            }}
            error={errors.confirm_password}
            leftIcon={<Lock size={16} />}
            required
          />

          <Button type="submit" variant="primary" size="lg" fullWidth loading={submitting}>
            Update password
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Remembered your password?{" "}
          <Link to="/login" className="font-semibold text-brand hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </AuthSplitLayout>
  );
}
