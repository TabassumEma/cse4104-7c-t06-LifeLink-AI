import { useEffect, useState } from "react";
import { User, Phone, Mail, Calendar, MapPin, Navigation, Lock } from "lucide-react";
import AppShell from "../../components/layout/AppShell.jsx";
import Card, { CardHeader } from "../../components/common/Card.jsx";
import Button from "../../components/common/Button.jsx";
import { Input, Select } from "../../components/common/Input.jsx";
import Toggle from "../../components/common/Toggle.jsx";
import Modal from "../../components/common/Modal.jsx";
import { BloodGroupBadge, VerifiedBadge } from "../../components/common/Badge.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import * as userService from "../../services/userService.js";
import * as donorService from "../../services/donorService.js";
import * as authService from "../../services/authService.js";
import { BLOOD_GROUPS, BANGLADESH_DISTRICTS } from "../../utils/blood.js";
import { formatDateBD, formatMonthYearBD, getInitials, toDateInputValue } from "../../utils/formatters.js";
import { validateChangePasswordForm, validateProfileForm } from "../../utils/validators.js";

export default function ProfilePage() {
  const { user, donorProfile, setUser, setDonorProfile, updateToken, logout } = useAuth();
  const { showToast } = useToast();

  const isDonor = user?.role === "donor";

  const [form, setForm] = useState({
    full_name: "",
    phone: "",
    email: "",
    gender: "male",
    date_of_birth: "",
    district: "",
    area: "",
    blood_group: "",
    is_available: true,
    email_notifications: true,
    latitude: null,
    longitude: null,
  });

  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  // Modals
  const [locationOpen, setLocationOpen] = useState(false);
  const [locForm, setLocForm] = useState({ district: "", area: "", latitude: null, longitude: null });
  const [locating, setLocating] = useState(false);

  const [pwOpen, setPwOpen] = useState(false);
  const [pwForm, setPwForm] = useState({ current_password: "", new_password: "", confirm_password: "" });
  const [pwErrors, setPwErrors] = useState({});
  const [pwSaving, setPwSaving] = useState(false);

  const [deactivateOpen, setDeactivateOpen] = useState(false);
  const [deactivatePassword, setDeactivatePassword] = useState("");
  const [deactivating, setDeactivating] = useState(false);

  useEffect(() => {
    if (!user) return;
    setForm({
      full_name: user.full_name || "",
      phone: user.phone || "",
      email: user.email || "",
      gender: user.gender || "male",
      date_of_birth: toDateInputValue(user.date_of_birth),
      district: user.district || "",
      area: donorProfile?.area || "",
      blood_group: donorProfile?.blood_group || "",
      is_available: Boolean(donorProfile?.is_available ?? true),
      email_notifications: Boolean(user.email_notifications ?? true),
      latitude: donorProfile?.latitude ?? null,
      longitude: donorProfile?.longitude ?? null,
    });
  }, [user, donorProfile]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleSaveChanges = async (e) => {
    e.preventDefault();
    const validation = validateProfileForm(form, user?.role);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    setSaving(true);
    try {
      const updatedUser = await userService.updateProfile({
        full_name: form.full_name.trim(),
        phone: form.phone.trim(),
        gender: form.gender || null,
        date_of_birth: form.date_of_birth || null,
        district: form.district.trim() || null,
        email_notifications: form.email_notifications,
      });
      setUser(updatedUser);

      if (isDonor) {
        const donorPayload = {
          area: form.area.trim() || null,
          is_available: form.is_available,
        };
        if (form.blood_group && form.blood_group !== donorProfile?.blood_group) {
          donorPayload.blood_group = form.blood_group;
        }
        const updatedDonor = await donorService.updateDonorProfile(donorPayload);
        setDonorProfile(updatedDonor);
      }

      showToast("Profile updated successfully.", "success");
    } catch (err) {
      setErrors(err.fieldErrors || {});
      showToast(err.message || "Could not update profile", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAvailability = async (nextVal) => {
    setForm((p) => ({ ...p, is_available: nextVal }));
    try {
      const updated = await donorService.setAvailability(nextVal);
      setDonorProfile(updated);
      showToast(
        updated.is_available ? "You are now available to donate." : "Availability turned off.",
        "success"
      );
    } catch (err) {
      setForm((p) => ({ ...p, is_available: !nextVal }));
      showToast(err.message || "Could not update availability", "error");
    }
  };

  const handleToggleEmailNotifications = async (nextVal) => {
    setForm((p) => ({ ...p, email_notifications: nextVal }));
    try {
      const updatedUser = await userService.updateProfile({ email_notifications: nextVal });
      setUser(updatedUser);
      showToast(`Email notifications ${nextVal ? "enabled" : "disabled"}.`, "info");
    } catch (err) {
      setForm((p) => ({ ...p, email_notifications: !nextVal }));
      showToast(err.message || "Could not update notification settings", "error");
    }
  };

  const openLocationModal = () => {
    setLocForm({
      district: form.district || "Khulna",
      area: form.area || "",
      latitude: form.latitude,
      longitude: form.longitude,
    });
    setLocationOpen(true);
  };

  const captureBrowserLocation = () => {
    if (!navigator.geolocation) {
      showToast("Geolocation is not supported by your browser.", "warning");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocForm((p) => ({
          ...p,
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6)),
        }));
        setLocating(false);
        showToast("Coordinates captured.", "success");
      },
      () => {
        setLocating(false);
        showToast("Unable to read browser location.", "warning");
      },
      { timeout: 8000 }
    );
  };

  const saveLocation = async (e) => {
    e.preventDefault();
    try {
      const updatedUser = await userService.updateProfile({ district: locForm.district });
      setUser(updatedUser);

      if (isDonor) {
        const payload = { area: locForm.area.trim() || null };
        if (locForm.latitude !== null && locForm.longitude !== null) {
          payload.latitude = locForm.latitude;
          payload.longitude = locForm.longitude;
        }
        const updatedDonor = await donorService.updateDonorProfile(payload);
        setDonorProfile(updatedDonor);
      }
      setForm((p) => ({
        ...p,
        district: locForm.district,
        area: locForm.area,
        latitude: locForm.latitude,
        longitude: locForm.longitude,
      }));
      setLocationOpen(false);
      showToast("Location updated.", "success");
    } catch (err) {
      showToast(err.message || "Could not save location", "error");
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    const validation = validateChangePasswordForm(pwForm);
    if (Object.keys(validation).length > 0) {
      setPwErrors(validation);
      return;
    }
    setPwSaving(true);
    try {
      const data = await authService.changePassword(pwForm.current_password, pwForm.new_password);
      if (data?.token) updateToken(data.token);
      setPwOpen(false);
      setPwForm({ current_password: "", new_password: "", confirm_password: "" });
      setPwErrors({});
      showToast("Password changed successfully.", "success");
    } catch (err) {
      setPwErrors(err.fieldErrors || {});
      showToast(err.message || "Could not change password", "error");
    } finally {
      setPwSaving(false);
    }
  };

  const handleDeactivate = async (e) => {
    e.preventDefault();
    if (!deactivatePassword) {
      showToast("Please enter your password to confirm.", "warning");
      return;
    }
    setDeactivating(true);
    try {
      await userService.deactivateAccount(deactivatePassword);
      showToast("Account deactivated.", "info");
      await logout();
    } catch (err) {
      if (err.status === 404) {
        showToast("Account deactivation endpoint is not yet enabled on the backend.", "warning");
      } else {
        showToast(err.message || "Could not deactivate account", "error");
      }
    } finally {
      setDeactivating(false);
    }
  };

  return (
    <AppShell title="My Profile" subtitle="View and manage your personal information and settings">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Profile Summary Card */}
        <div className="lg:col-span-4">
          <Card className="text-center">
            <div className="mx-auto w-20 h-20 rounded-full bg-red-50 text-brand text-2xl font-bold flex items-center justify-center">
              {getInitials(user?.full_name)}
            </div>

            <h2 className="mt-4 text-lg font-bold text-ink">{user?.full_name}</h2>
            <p className="text-xs text-slate-500 mt-0.5 capitalize">
              {user?.role} {user?.district ? `· ${user.district}` : ""}
            </p>

            <div className="mt-3 flex items-center justify-center gap-2 flex-wrap">
              {isDonor && donorProfile?.blood_group && (
                <BloodGroupBadge group={donorProfile.blood_group} size="sm" />
              )}
              <VerifiedBadge verified={user?.is_verified} />
            </div>

            <dl className="mt-6 pt-5 border-t border-slate-100 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <dt className="text-slate-500">Member since</dt>
                <dd className="font-semibold text-ink">{formatMonthYearBD(user?.created_at)}</dd>
              </div>
              {isDonor && (
                <>
                  <div className="flex items-center justify-between">
                    <dt className="text-slate-500">Total donations</dt>
                    <dd className="font-semibold text-ink">{donorProfile?.total_donations ?? 0}</dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-slate-500">Last donation</dt>
                    <dd className="font-semibold text-ink">
                      {formatDateBD(donorProfile?.last_donation_date)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-slate-500">Next eligible</dt>
                    <dd className="font-semibold text-ink">
                      {donorProfile?.next_eligible_date
                        ? formatDateBD(donorProfile.next_eligible_date)
                        : "Eligible now"}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-slate-500">Response rate</dt>
                    <dd className="font-semibold text-ink">
                      {Math.round(Number(donorProfile?.response_rate || 0))}%
                    </dd>
                  </div>
                </>
              )}
            </dl>
          </Card>
        </div>

        {/* Right Forms */}
        <div className="lg:col-span-8 space-y-6">
          <form onSubmit={handleSaveChanges}>
            <Card>
              <CardHeader
                title="Personal information"
                action={
                  <Button type="submit" variant="primary" size="sm" loading={saving}>
                    Save changes
                  </Button>
                }
                className="mb-5"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Full name"
                  name="full_name"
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
                  value={form.email}
                  disabled
                  leftIcon={<Mail size={15} />}
                  helperText="Email cannot be changed."
                />
                <Input
                  label="Date of birth"
                  name="date_of_birth"
                  type="date"
                  value={form.date_of_birth}
                  onChange={handleChange}
                  error={errors.date_of_birth}
                  leftIcon={<Calendar size={15} />}
                />
                <Select
                  label="District"
                  name="district"
                  value={form.district}
                  onChange={handleChange}
                  error={errors.district}
                >
                  <option value="">Select district</option>
                  {BANGLADESH_DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </Select>
                {isDonor ? (
                  <Input
                    label="Area"
                    name="area"
                    value={form.area}
                    onChange={handleChange}
                    error={errors.area}
                    leftIcon={<MapPin size={15} />}
                  />
                ) : (
                  <Select
                    label="Gender"
                    name="gender"
                    value={form.gender}
                    onChange={handleChange}
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                  </Select>
                )}
              </div>
            </Card>
          </form>

          {/* Bottom settings row */}
          <div className={`grid grid-cols-1 ${isDonor ? "md:grid-cols-2" : ""} gap-6`}>
            {isDonor && (
              <Card>
                <CardHeader title="Donor settings" className="mb-4" />
                <div className="divide-y divide-slate-100">
                  <div className="py-3 first:pt-0 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-ink">Available for donation</p>
                      <p className="text-xs text-slate-500">Turn off when you are sick or travelling</p>
                    </div>
                    <Toggle
                      checked={form.is_available}
                      onChange={handleToggleAvailability}
                      label="Available for donation"
                    />
                  </div>

                  <div className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-ink">Blood group</p>
                      <p className="text-xs text-slate-500">Changing it needs admin re-verification</p>
                    </div>
                    <select
                      aria-label="Blood group"
                      name="blood_group"
                      value={form.blood_group}
                      onChange={handleChange}
                      className="rounded-lg bg-brand text-white font-bold text-xs px-2.5 py-1.5 cursor-pointer focus:outline-none"
                    >
                      {BLOOD_GROUPS.map((bg) => (
                        <option key={bg} value={bg} className="bg-white text-ink">
                          {bg}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="py-3 last:pb-0 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-ink">Location</p>
                      <p className="text-xs text-slate-500">
                        {[form.area, form.district].filter(Boolean).join(", ") || "Not set"}
                      </p>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={<MapPin size={14} />}
                      onClick={openLocationModal}
                    >
                      Update
                    </Button>
                  </div>
                </div>
              </Card>
            )}

            <Card>
              <CardHeader title="Notifications & security" className="mb-4" />
              <div className="divide-y divide-slate-100">
                <div className="py-3 first:pt-0 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-ink">Email notifications</p>
                    <p className="text-xs text-slate-500">Urgent requests and cooldown reminders</p>
                  </div>
                  <Toggle
                    checked={form.email_notifications}
                    onChange={handleToggleEmailNotifications}
                    label="Email notifications"
                  />
                </div>

                <div className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-ink">Password</p>
                    <p className="text-xs text-slate-500">Update your account password</p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    leftIcon={<Lock size={14} />}
                    onClick={() => setPwOpen(true)}
                  >
                    Change
                  </Button>
                </div>

                <div className="py-3 last:pb-0 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-brand">Deactivate account</p>
                    <p className="text-xs text-slate-500">Hide your profile and anonymize data</p>
                  </div>
                  <Button variant="danger" size="sm" onClick={() => setDeactivateOpen(true)}>
                    Deactivate
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>

      {/* Location Modal */}
      <Modal
        open={locationOpen}
        onClose={() => setLocationOpen(false)}
        title="Update location"
        subtitle="Used to calculate distance to hospitals"
      >
        <form onSubmit={saveLocation} className="space-y-4">
          <Select
            label="District"
            value={locForm.district}
            onChange={(e) => setLocForm((p) => ({ ...p, district: e.target.value }))}
          >
            {BANGLADESH_DISTRICTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </Select>
          <Input
            label="Area"
            value={locForm.area}
            onChange={(e) => setLocForm((p) => ({ ...p, area: e.target.value }))}
            placeholder="Sonadanga"
          />
          <div>
            <Button
              type="button"
              variant="secondary"
              fullWidth
              loading={locating}
              onClick={captureBrowserLocation}
              leftIcon={<Navigation size={15} />}
            >
              {locForm.latitude !== null
                ? `GPS: ${locForm.latitude}, ${locForm.longitude}`
                : "Use my current browser location"}
            </Button>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setLocationOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save location
            </Button>
          </div>
        </form>
      </Modal>

      {/* Change Password Modal */}
      <Modal
        open={pwOpen}
        onClose={() => setPwOpen(false)}
        title="Change password"
        subtitle="Changing your password logs out other sessions"
      >
        <form onSubmit={handlePasswordSubmit} className="space-y-4">
          <Input
            label="Current password"
            type="password"
            value={pwForm.current_password}
            onChange={(e) => {
              setPwForm((p) => ({ ...p, current_password: e.target.value }));
              setPwErrors((p) => ({ ...p, current_password: undefined }));
            }}
            error={pwErrors.current_password}
            required
          />
          <Input
            label="New password"
            type="password"
            value={pwForm.new_password}
            onChange={(e) => {
              setPwForm((p) => ({ ...p, new_password: e.target.value }));
              setPwErrors((p) => ({ ...p, new_password: undefined }));
            }}
            error={pwErrors.new_password}
            required
          />
          <Input
            label="Confirm new password"
            type="password"
            value={pwForm.confirm_password}
            onChange={(e) => {
              setPwForm((p) => ({ ...p, confirm_password: e.target.value }));
              setPwErrors((p) => ({ ...p, confirm_password: undefined }));
            }}
            error={pwErrors.confirm_password}
            required
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setPwOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={pwSaving}>
              Update password
            </Button>
          </div>
        </form>
      </Modal>

      {/* Deactivate Account Modal */}
      <Modal
        open={deactivateOpen}
        onClose={() => setDeactivateOpen(false)}
        title="Deactivate account"
        subtitle="Your profile will be hidden from matching and personal data anonymized."
      >
        <form onSubmit={handleDeactivate} className="space-y-4">
          <Input
            label="Confirm your password"
            type="password"
            value={deactivatePassword}
            onChange={(e) => setDeactivatePassword(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setDeactivateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={deactivating}>
              Confirm deactivation
            </Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
