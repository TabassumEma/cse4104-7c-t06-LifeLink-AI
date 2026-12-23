import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../components/ui/Toast";
import Spinner from "../../components/ui/Spinner";
import { getRequesterProfile, updateRequesterProfile } from "../../utils/requesterProfileStore";

const locations = [
  "Khulna", "Dhaka", "Chattogram", "Rajshahi", "Sylhet", "Barishal",
  "Rangpur", "Mymensingh", "Jashore", "Bagerhat", "Satkhira", "Narail",
];

const inputClass =
  "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand focus:outline-none";

function Field({ label, error, children }) {
  return (
    <div>
      <label className="mb-1 block text-sm font-medium">{label}</label>
      {children}
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  );
}

export default function RequesterProfile() {
  const { user, login } = useAuth();
  const toast = useToast();
  const [profile, setProfile] = useState(getRequesterProfile());
  const [form, setForm] = useState({
    name: profile.name,
    phone: profile.phone,
    location: profile.location,
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const initials = profile.name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    if (errors[e.target.name]) setErrors({ ...errors, [e.target.name]: undefined });
  };

  const validate = () => {
    const err = {};
    if (form.name.trim().length < 3) err.name = "Please enter your full name.";
    if (!/^01[3-9]\d{8}$/.test(form.phone))
      err.phone = "Enter a valid Bangladeshi number, e.g. 01712345678.";
    if (!form.location.trim()) err.location = "Enter your district.";
    return err;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) {
      toast.error("Please fix the highlighted fields.");
      return;
    }
    setLoading(true);
    // TODO: backend তৈরি হলে এখানে axios দিয়ে PUT /users/me call হবে
    setTimeout(() => {
      const updated = updateRequesterProfile({
        name: form.name.trim(),
        phone: form.phone,
        location: form.location.trim(),
      });
      setProfile(updated);
      login({ ...user, name: updated.name }); // refresh the name in the sidebar and top bar
      toast.success("Your profile has been updated.");
      setLoading(false);
    }, 500);
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="text-2xl font-bold">My Profile</h1>
      <p className="text-sm text-muted">Keep your contact details up to date.</p>

      <div className="mt-6 flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-5">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-200 text-lg font-bold">
          {initials}
        </span>
        <div>
          <p className="font-semibold">{profile.name}</p>
          <p className="text-sm text-muted">{profile.email}</p>
          <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-success">
            <ShieldCheck size={12} /> Verified requester
          </span>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-6 grid gap-5 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-2"
      >
        <div className="sm:col-span-2">
          <Field label="Full name" error={errors.name}>
            <input name="name" value={form.name} onChange={handleChange} className={inputClass} />
          </Field>
        </div>

        <div className="sm:col-span-2">
          <Field label="Email">
            <input value={profile.email} disabled className={`${inputClass} bg-slate-100`} />
          </Field>
          <p className="mt-1 text-xs text-muted">
            Your email is used to log in and cannot be changed here.
          </p>
        </div>

        <Field label="Phone number" error={errors.phone}>
          <input
            name="phone"
            value={form.phone}
            onChange={handleChange}
            inputMode="numeric"
            maxLength={11}
            className={inputClass}
          />
        </Field>

        <Field label="District" error={errors.location}>
          <input
            name="location"
            value={form.location}
            onChange={handleChange}
            list="requester-locations"
            className={inputClass}
          />
          <datalist id="requester-locations">
            {locations.map((l) => (
              <option key={l} value={l} />
            ))}
          </datalist>
        </Field>

        <p className="text-xs text-muted sm:col-span-2">
          Your phone number is shared only with donors who tap “I'm Going” on your request.
        </p>

        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center rounded-lg bg-brand px-6 py-3 font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
          >
            {loading ? <Spinner size={16} label="Saving..." /> : "Save changes"}
          </button>
        </div>
      </form>
    </div>
  );
}