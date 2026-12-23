import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

const inputClass =
  "w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-brand focus:outline-none";

const isEmail = (v) => /^\S+@\S+\.\S+$/.test(v);
const isPhone = (v) => /^01[3-9]\d{8}$/.test(v);

export default function RequesterLogin() {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");
    const id = identifier.trim().toLowerCase();

    if (!isEmail(id) && !isPhone(id)) {
      setError("Enter a valid email address or Bangladeshi phone number.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setLoading(true);
    // TODO: backend তৈরি হলে এখানে axios দিয়ে login API call হবে
    setTimeout(() => {
      const known = ["nusrat.akter@gmail.com", "01812998877"].includes(id);
      if (known && password === "12345678") {
        login({ name: "Nusrat Akter", role: "requester" });
        navigate("/requester/dashboard");
      } else {
        setError("Invalid email/phone or password.");
      }
      setLoading(false);
    }, 800);
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-3xl font-bold text-brand">Requester Login</h1>
      <p className="mt-2 text-muted">
        Log in to post blood requests and track who is coming.
      </p>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-6 space-y-4 rounded-xl border border-slate-200 bg-white p-6"
      >
        <div>
          <label className="mb-1 block text-sm font-medium">Email or phone number</label>
          <input
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            className={inputClass}
            placeholder="name@example.com or 01712345678"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
          />
        </div>

        {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-brand px-6 py-3 font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
        >
          {loading ? "Logging in..." : "Log in"}
        </button>

        <p className="text-center text-sm text-muted">
          Are you a donor?{" "}
          <Link to="/donor/login" className="font-medium text-brand">
            Donor Login
          </Link>
        </p>
      </form>

      <p className="mt-4 rounded-lg bg-slate-100 p-3 text-xs text-muted">
        Prototype demo requester: <b>nusrat.akter@gmail.com</b> / <b>12345678</b>
      </p>
    </div>
  );
}