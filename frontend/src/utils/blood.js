export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"];

export const BANGLADESH_DISTRICTS = [
  "Khulna",
  "Dhaka",
  "Chattogram",
  "Rajshahi",
  "Sylhet",
  "Barishal",
  "Rangpur",
  "Mymensingh",
  "Jessore",
  "Bagerhat",
  "Satkhira",
  "Kushtia",
  "Narayanganj",
  "Gazipur",
  "Cumilla",
  "Bogura",
];

export function cooldownDays(gender) {
  return gender === "female" ? 120 : 90;
}

export function calculateNextEligibleDate(lastDonationDate, gender) {
  if (!lastDonationDate) return null;
  const d = new Date(`${lastDonationDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return null;
  d.setUTCDate(d.getUTCDate() + cooldownDays(gender));
  return d.toISOString().slice(0, 10);
}

export function daysUntilEligible(nextEligibleDate) {
  if (!nextEligibleDate) return 0;
  const target = new Date(`${String(nextEligibleDate).slice(0, 10)}T00:00:00Z`);
  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const diff = Math.ceil((target.getTime() - todayUtc) / (1000 * 60 * 60 * 24));
  return Math.max(0, diff);
}

// Which recipient blood groups a donor of each group can give red cells to
const CAN_DONATE_TO = {
  "O-": ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"],
  "O+": ["O+", "A+", "B+", "AB+"],
  "A-": ["A-", "A+", "AB-", "AB+"],
  "A+": ["A+", "AB+"],
  "B-": ["B-", "B+", "AB-", "AB+"],
  "B+": ["B+", "AB+"],
  "AB-": ["AB-", "AB+"],
  "AB+": ["AB+"],
};

export function canDonateTo(donorGroup, recipientGroup) {
  return (CAN_DONATE_TO[donorGroup] || []).includes(recipientGroup);
}
