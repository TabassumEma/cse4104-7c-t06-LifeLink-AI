// Prototype pool of sample donors around Khulna hospitals.
// In the real system the backend selects these from the database and Gemini ranks them.
// eligibleDays = days since the donor became eligible again (negative = still in cooldown)
export const matchDonors = [
  { id: 1, name: "Rahim K.", bloodGroup: "B+", distanceKm: 3.2, verified: true, available: true, eligibleDays: 62, responseRate: 0.9, phone: "01712345678" },
  { id: 2, name: "Sadia R.", bloodGroup: "O+", distanceKm: 1.1, verified: true, available: true, eligibleDays: 20, responseRate: 0.8, phone: "01712000002" },
  { id: 3, name: "Tanvir H.", bloodGroup: "B+", distanceKm: 6.8, verified: true, available: true, eligibleDays: 40, responseRate: 0.7, phone: "01712000003" },
  { id: 4, name: "Mitu A.", bloodGroup: "B-", distanceKm: 4.5, verified: true, available: true, eligibleDays: 15, responseRate: 0.75, phone: "01712000004" },
  { id: 5, name: "Sabbir R.", bloodGroup: "O+", distanceKm: 9.4, verified: true, available: true, eligibleDays: 80, responseRate: 0.6, phone: "01712000005" },
  { id: 6, name: "Farzana Y.", bloodGroup: "A+", distanceKm: 2.0, verified: true, available: true, eligibleDays: 35, responseRate: 0.85, phone: "01712000006" },
  { id: 7, name: "Jahid H.", bloodGroup: "B-", distanceKm: 12.5, verified: true, available: true, eligibleDays: 10, responseRate: 0.5, phone: "01712000007" },
  { id: 8, name: "Nusrat J.", bloodGroup: "O-", distanceKm: 7.1, verified: true, available: true, eligibleDays: 55, responseRate: 0.95, phone: "01712000008" },
  { id: 9, name: "Imtiaz K.", bloodGroup: "O+", distanceKm: 18.3, verified: true, available: true, eligibleDays: 5, responseRate: 0.4, phone: "01712000009" },
  { id: 10, name: "Lipi K.", bloodGroup: "B+", distanceKm: 22.0, verified: true, available: true, eligibleDays: 25, responseRate: 0.55, phone: "01712000010" },
  { id: 11, name: "Arif C.", bloodGroup: "A+", distanceKm: 3.9, verified: true, available: true, eligibleDays: 90, responseRate: 0.65, phone: "01712000011" },
  { id: 12, name: "Habib M.", bloodGroup: "A-", distanceKm: 5.5, verified: true, available: true, eligibleDays: 30, responseRate: 0.7, phone: "01712000012" },
  { id: 13, name: "Shuvo D.", bloodGroup: "B+", distanceKm: 31.0, verified: true, available: true, eligibleDays: 45, responseRate: 0.8, phone: "01712000013" },
  { id: 14, name: "Rima B.", bloodGroup: "O-", distanceKm: 38.5, verified: true, available: true, eligibleDays: 12, responseRate: 0.6, phone: "01712000014" },
  { id: 15, name: "Omar F.", bloodGroup: "A+", distanceKm: 29.0, verified: true, available: true, eligibleDays: 50, responseRate: 0.7, phone: "01712000015" },
  // these three must never appear: unavailable, in cooldown, not verified
  { id: 16, name: "Kamal S.", bloodGroup: "B+", distanceKm: 2.5, verified: true, available: false, eligibleDays: 30, responseRate: 0.9, phone: "01712000016" },
  { id: 17, name: "Dilruba P.", bloodGroup: "B+", distanceKm: 3.0, verified: true, available: true, eligibleDays: -20, responseRate: 0.9, phone: "01712000017" },
  { id: 18, name: "Tuhin A.", bloodGroup: "B+", distanceKm: 1.8, verified: false, available: true, eligibleDays: 40, responseRate: 0.9, phone: "01712000018" },
];