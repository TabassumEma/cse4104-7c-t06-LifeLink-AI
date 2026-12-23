const KEY = "lifelink_requester_profile";

// the demo requester (same person as the demo login)
const seed = {
  name: "Nusrat Akter",
  email: "nusrat.akter@gmail.com",
  phone: "01812998877",
  location: "Khulna",
};

export function getRequesterProfile() {
  try {
    const saved = localStorage.getItem(KEY);
    return saved ? JSON.parse(saved) : seed;
  } catch (e) {
    console.error("Storage read failed", e);
    return seed;
  }
}

export function updateRequesterProfile(changes) {
  const updated = { ...getRequesterProfile(), ...changes };
  try {
    localStorage.setItem(KEY, JSON.stringify(updated));
  } catch (e) {
    console.error("Storage write failed", e);
  }
  return updated;
}