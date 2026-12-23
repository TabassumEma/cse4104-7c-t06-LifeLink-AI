import { useState } from "react";
import { Link } from "react-router-dom";
import { Mail, ArrowLeft } from "lucide-react";
import AuthSplitLayout from "../../components/layout/AuthSplitLayout.jsx";
import { Input } from "../../components/common/Input.jsx";
import Button from "../../components/common/Button.jsx";
import * as authService from "../../services/authService.js";
import { isValidEmail } from "../../utils/validators.js";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedMsg, setSubmittedMsg] = useState("");
  const [devResetToken, setDevResetToken] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isValidEmail(email)) {
      setError("Enter a valid email address");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const res = await authService.forgotPassword(email.trim());
      setSubmittedMsg(res.message || "If this email is registered, a password reset link has been sent.");
      if (res.data?.reset_token) {
        setDevResetToken(res.data.reset_token);
      }
    } catch (err) {
      setError(err.message || "Could not process request");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthSplitLayout
      headline="Reset your password."
      subtitle="Enter your registered email and we will send you a single-use reset link valid for 30 minutes."
      benefits={[
        "Single-use token expires in 30 minutes",
        "Existing sessions are invalidated after reset",
        "Protected by rate limiting",
      ]}
    >
      <div className="max-w-md mx-auto">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-ink mb-4"
        >
          <ArrowLeft size={14} /> Back to Log in
        </Link>

        <h2 className="text-2xl font-bold text-ink">Forgot password</h2>
        <p className="text-sm text-slate-500 mt-1">
          Enter the email linked to your LifeLink AI account.
        </p>

        {submittedMsg ? (
          <div className="mt-6 rounded-xl border border-green-200 bg-green-50 p-4 space-y-3">
            <p className="text-sm font-medium text-success">{submittedMsg}</p>
            {devResetToken && (
              <div className="rounded-lg bg-white border border-green-200 p-3 text-xs space-y-2">
                <p className="font-semibold text-ink">Development Reset Token:</p>
                <code className="block break-all text-slate-700">{devResetToken}</code>
                <Link
                  to={`/reset-password?token=${encodeURIComponent(devResetToken)}`}
                  className="inline-block font-semibold text-brand hover:underline"
                >
                  Open Reset Password page →
                </Link>
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <Input
              label="Email"
              name="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError("");
              }}
              error={error}
              leftIcon={<Mail size={16} />}
              required
            />
            <Button type="submit" variant="primary" size="lg" fullWidth loading={submitting}>
              Send reset link
            </Button>
          </form>
        )}
      </div>
    </AuthSplitLayout>
  );
}
