import { useState, useEffect } from "react";
import { now } from "./clock";

const KEY = "lifelink_requester_notifications";
const SEEN_KEY = "lifelink_requester_notification_ids";
const EVENT = "lifelink-requester-notifications-changed";

// types: "donor_going", "donor_cancelled", "request_fulfilled",
//        "request_posted", "ai_ranked", "account"
const seed = [
  {
    id: "seed-r1",
    type: "donor_going",
    title: "A donor is going to request #2041",
    message: "1 of 2 donors have committed. Contact details are on the request page.",
    link: "/requester/requests/2041",
    read: false,
    createdAt: "2026-12-13T18:20:00.000Z",
  },
  {
    id: "seed-r2",
    type: "ai_ranked",
    title: "10 donors notified for request #2041",
    message: "AI ranked the eligible donors near Khulna Medical College Hospital and notified the best matches.",
    link: "/requester/requests/2041",
    read: false,
    createdAt: "2026-12-10T10:05:00.000Z",
  },
  {
    id: "seed-r3",
    type: "request_fulfilled",
    title: "Request #2033 is fulfilled",
    message: "Enough donors committed. Thank you for using LifeLink AI.",
    link: "/requester/requests/2033",
    read: true,
    createdAt: "2026-12-07T15:40:00.000Z",
  },
  {
    id: "seed-r4",
    type: "account",
    title: "Your account is verified",
    message: "You can now post blood requests and track them from your dashboard.",
    link: null,
    read: true,
    createdAt: "2026-11-02T09:00:00.000Z",
  },
];

function read(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch (e) {
    console.error("Storage read failed", e);
    return fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error("Storage write failed", e);
  }
}

function save(list) {
  write(KEY, list);
  // tell every component that shows these notifications to refresh
  window.dispatchEvent(new Event(EVENT));
}

export function getRequesterNotifications() {
  return [...read(KEY, seed)].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

// If an id is given, the same notification is never created twice.
export function addRequesterNotification({ id, type, title, message, link = null }) {
  if (id) {
    const seen = read(SEEN_KEY, []);
    if (seen.includes(id)) return;
    write(SEEN_KEY, [...seen, id]);
  }
  const item = {
    id: id || `rn-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    type,
    title,
    message,
    link,
    read: false,
    createdAt: now().toISOString(),
  };
  save([item, ...read(KEY, seed)]);
}

export function markRequesterRead(id) {
  save(read(KEY, seed).map((n) => (n.id === id ? { ...n, read: true } : n)));
}

export function markAllRequesterRead() {
  save(read(KEY, seed).map((n) => ({ ...n, read: true })));
}

export function removeRequesterNotification(id) {
  save(read(KEY, seed).filter((n) => n.id !== id));
}

export function clearAllRequester() {
  save([]);
}

// React hook: always returns the latest notifications
export function useRequesterNotifications() {
  const [items, setItems] = useState(getRequesterNotifications());

  useEffect(() => {
    const update = () => setItems(getRequesterNotifications());
    window.addEventListener(EVENT, update);
    update();
    return () => window.removeEventListener(EVENT, update);
  }, []);

  return items;
}