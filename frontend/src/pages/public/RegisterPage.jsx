import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  User,
  Phone,
  Mail,
  Lock,
  MapPin,
  Navigation,
  Droplets,
  CheckCircle2,
  Sparkles,
  Users,
  ShieldCheck,
} from "lucide-react";
import AuthSplitLayout from "../../components/layout/AuthSplitLayout.jsx";
import { Input, Select } from "../../components/common/Input.jsx";
import Button from "../../components/common/Button.jsx";
import { BLOOD_GROUPS, BANGLADESH_DISTRICTS, calculateNextEligibleDate } from "../../utils/blood.js";
import { formatDateBD } from "../../utils/formatters.js";
import { validateRegisterForm } from "../../utils/validators.js";
import { getDashboardPathByRole, useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";

export default function RegisterPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { register } = useAuth();
  const { showToast } = useToast();

  const initialRole = searchParams.get("role") === "requester" ? "requester" : "donor";

  const [form, setForm] = useState({
    role: initialRole,
    full_name: "",
    phone: "",
    email: "",
    password: "",
    gender: "male",
    date_of_birth: "",
    district: "Khulna",
    area: "",
    blood_group: "",
    last_donation_date: "",
    latitude: null,
    longitude: null,
    agreed: false,
  });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [locating, setLocating] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const qRole = searchParams.get("role");
    if (qRole === "donor" || qRole === "requester") {
      setForm((prev) => ({ ...prev, role: qRole }));
    }
  }, [searchParams]);

  const switchRole = (role) => {
    setForm((prev) => ({ ...prev, role, agreed: false }));
    setErrors({});
    setApiError("");
    setSearchParams({ role });
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
    setApiError("");
  };

  const handleUseLocation = () => {
    if (!navigator.geolocation) {
      showToast("Geolocation is not supported by your browser.", "warning");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((prev) => ({
          ...prev,
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6)),
        }));
        showToast("Location captured for nearby donor matching.", "success");
        setLocating(false);
      },
      () => {
        showToast("Could not access browser location. You can continue using district & area.", "warning");
        setLocating(false);
      },
      { timeout: 8000 }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validation = validateRegisterForm(form);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    const payload = {
      full_name: form.full_name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      password: form.password,
      role: form.role,
      gender: form.gender,
      date_of_birth: form.date_of_birth,
      district: form.district.trim(),
    };

    if (form.role === "donor") {
      payload.blood_group = form.blood_group;
      payload.area = form.area.trim();
      if (form.last_donation_date) payload.last_donation_date = form.last_donation_date;
      if (form.latitude !== null && form.longitude !== null) {
        payload.latitude = form.latitude;
        payload.longitude = form.longitude;
      }
    }

    setSubmitting(true);
    setApiError("");
    try {
      const data = await register(payload);
      showToast("Account created! Welcome to LifeLink AI.", "success");
      navigate(getDashboardPathByRole(data.user.role), { replace: true });
    } catch (err) {
      setErrors(err.fieldErrors || {});
      setApiError(err.message || "Could not create account. Please check the fields below.");
    } finally {
      setSubmitting(false);
    }
  };

  const isDonor = form.role === "donor";
  const previewEligibleDate =
    isDonor && form.last_donation_date
      ? calculateNextEligibleDate(form.last_donation_date, form.gender)
      : null;

  return (
    <AuthSplitLayout
      headline={isDonor ? "Join and save lives." : "Find blood fast."}
      subtitle={
        isDonor
          ? "Register as a donor to receive matching requests, or as a requester to find donors fast."
          : "Register as a requester to post blood requests and see AI-ranked donors near your hospital."
      }
      benefits={
        isDonor
          ? [
              "AI ranks the best donors for every request",
              "Your phone number stays private until you accept",
              "Automatic reminders when you can donate again",
            ]
          : [
              "Post a request in under a minute with AI",
              "Only eligible donors near your hospital",
              "Track who is coming in real time",
            ]
      }
    >
      <div>
        <h2 className="text-2xl font-bold text-ink">Create your account</h2>
        <p className="text-xs text-slate-500 mt-1">
          Step 1 of 1 · takes about {isDonor ? "2 minutes" : "1 minute"}
        </p>

        {apiError && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-brand">
            {apiError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          {/* Role selector cards */}
          <div>
            <p className="text-xs font-semibold text-ink mb-2">I want to</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => switchRole("donor")}
                className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                  isDonor
                    ? "border-brand bg-red-50/40 ring-1 ring-brand"
                    : "border-slate-200 bg-white hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                      isDonor ? "bg-brand text-white" : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    <Droplets size={16} />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-ink">Donate blood</p>
                    <p className="text-[11px] text-slate-500">Register as a Donor</p>
                  </div>
                </div>
                {isDonor && <CheckCircle2 size={18} className="text-brand shrink-0" />}
              </button>

              <button
                type="button"
                onClick={() => switchRole("requester")}
                className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                  !isDonor
                    ? "border-brand bg-red-50/40 ring-1 ring-brand"
                    : "border-slate-200 bg-white hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                      !isDonor ? "bg-brand text-white" : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    <Droplets size={16} />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-ink">Request blood</p>
                    <p className="text-[11px] text-slate-500">Register as a Requester</p>
                  </div>
                </div>
                {!isDonor && <CheckCircle2 size={18} className="text-brand shrink-0" />}
              </button>
            </div>
          </div>

          {/* Shared personal fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Input
              label="Full name"
              name="full_name"
              placeholder={isDonor ? "Rahim Karim" : "Nusrat Akter"}
              value={form.full_name}
              onChange={handleChange}
              error={errors.full_name}
              leftIcon={<User size={15} />}
              required
            />
            <Input
              label="Phone number"
              name="phone"
              type="tel"
              placeholder="01712345678"
              value={form.phone}
              onChange={handleChange}
              error={errors.phone}
              leftIcon={<Phone size={15} />}
              required
            />
            <Input
              label="Email"
              name="email"
              type="email"
              placeholder={isDonor ? "rahim.karim@gmail.com" : "nusrat.akter@gmail.com"}
              value={form.email}
              onChange={handleChange}
              error={errors.email}
              leftIcon={<Mail size={15} />}
              required
            />
            <Input
              label="Password"
              name="password"
              type="password"
              placeholder="Min 8 chars (letter + number)"
              value={form.password}
              onChange={handleChange}
              error={errors.password}
              leftIcon={<Lock size={15} />}
              required
            />
            <Select
              label="Gender"
              name="gender"
              value={form.gender}
              onChange={handleChange}
              error={errors.gender}
              required
            >
              <option value="male">Male</option>
              <option value="female">Female</option>
            </Select>
            <Input
              label="Date of birth"
              name="date_of_birth"
              type="date"
              value={form.date_of_birth}
              onChange={handleChange}
              error={errors.date_of_birth}
              required
            />
            <Select
              label="District"
              name="district"
              value={form.district}
              onChange={handleChange}
              error={errors.district}
              required
            >
              {BANGLADESH_DISTRICTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </Select>
            <Input
              label="Area"
              name="area"
              placeholder={isDonor ? "Sonadanga" : "Boyra"}
              value={form.area}
              onChange={handleChange}
              error={errors.area}
              leftIcon={<MapPin size={15} />}
              required={isDonor}
            />
          </div>

          {/* Conditional Donor vs Requester box */}
          {isDonor ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-ink">Donor details</h3>
                <span className="text-[11px] font-semibold text-brand">Donor only</span>
              </div>

              <div>
                <p className="text-xs font-semibold text-ink mb-2">
                  Blood group <span className="text-brand">*</span>
                </p>
                <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                  {BLOOD_GROUPS.map((bg) => {
                    const selected = form.blood_group === bg;
                    return (
                      <button
                        key={bg}
                        type="button"
                        onClick={() => {
                          setForm((p) => ({ ...p, blood_group: bg }));
                          setErrors((p) => ({ ...p, blood_group: undefined }));
                        }}
                        className={`min-h-[38px] rounded-lg border text-xs font-bold transition-colors cursor-pointer ${
                          selected
                            ? "bg-brand border-brand text-white"
                            : "bg-white border-slate-200 text-ink hover:border-brand/50"
                        }`}
                      >
                        {bg}
                      </button>
                    );
                  })}
                </div>
                {errors.blood_group && (
                  <p className="mt-1 text-xs font-medium text-brand">{errors.blood_group}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <Input
                  label="Last donation date (optional)"
                  name="last_donation_date"
                  type="date"
                  value={form.last_donation_date}
                  onChange={handleChange}
                  error={errors.last_donation_date}
                  helperText={
                    previewEligibleDate
                      ? `Next eligible date: ${formatDateBD(previewEligibleDate)} (${form.gender === "female" ? 120 : 90} days)`
                      : "Leave empty if you have never donated. Next eligible date is calculated automatically."
                  }
                />

                <div>
                  <label className="block text-xs font-semibold text-ink mb-1.5">
                    Location (optional)
                  </label>
                  <Button
                    type="button"
                    variant="secondary"
                    fullWidth
                    loading={locating}
                    onClick={handleUseLocation}
                    leftIcon={<Navigation size={15} />}
                  >
                    {form.latitude !== null
                      ? `Captured (${form.latitude}, ${form.longitude})`
                      : "Use my current location"}
                  </Button>
                  <p className="mt-1 text-xs text-slate-500">Used only to find nearby requests.</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-ink">What you can do as a requester</h3>
                <span className="text-[11px] font-semibold text-info">Requester</span>
              </div>
              <div className="grid sm:grid-cols-3 gap-3 text-xs">
                <div className="flex items-start gap-2">
                  <Sparkles size={15} className="text-ai shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-ink">AI Request Assistant</p>
                    <p className="text-slate-500 mt-0.5">
                      Paste a message — AI fills the request form.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Users size={15} className="text-brand shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-ink">AI-ranked donors</p>
                    <p className="text-slate-500 mt-0.5">
                      See the best nearby donors with a reason for each.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <ShieldCheck size={15} className="text-info shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-ink">Private contact</p>
                    <p className="text-slate-500 mt-0.5">
                      Donor phone numbers are shown only after they accept.
                    </p>
                  </div>
                </div>
              </div>
              <p className="text-[11px] text-slate-500">
                No blood group or medical details needed — you add the patient&apos;s blood group when
                posting a request.
              </p>
            </div>
          )}

          <div>
            <label className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                name="agreed"
                checked={form.agreed}
                onChange={handleChange}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand focus:ring-brand"
              />
              <span>
                {isDonor
                  ? "I am 18 or older and my information is correct."
                  : "I agree to use LifeLink AI only for real blood needs."}
              </span>
            </label>
            {errors.agreed && <p className="mt-1 text-xs font-medium text-brand">{errors.agreed}</p>}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
            <Button type="submit" variant="primary" size="lg" loading={submitting} className="sm:px-8">
              Create account
            </Button>
            <p className="text-xs text-slate-600">
              Already have an account?{" "}
              <Link to="/login" className="font-semibold text-brand hover:underline">
                Log in
              </Link>
            </p>
          </div>
        </form>
      </div>
    </AuthSplitLayout>
  );
}
