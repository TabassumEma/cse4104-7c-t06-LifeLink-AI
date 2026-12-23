import { CheckCircle2, Sparkles } from "lucide-react";

const BADGE_VARIANTS = {
  brand: "bg-brand text-white",
  brandSoft: "bg-red-50 text-brand border border-red-200",
  success: "bg-green-50 text-success border border-green-200",
  warning: "bg-amber-50 text-warning border border-amber-200",
  info: "bg-blue-50 text-info border border-blue-200",
  ai: "bg-violet-50 text-ai border border-violet-200",
  neutral: "bg-slate-100 text-slate-700 border border-slate-200",
};

export function Badge({ children, variant = "neutral", className = "" }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${BADGE_VARIANTS[variant] || BADGE_VARIANTS.neutral} ${className}`}
    >
      {children}
    </span>
  );
}

export function BloodGroupBadge({ group, size = "md", className = "" }) {
  const sizes = {
    sm: "px-2 py-0.5 text-xs min-w-[34px]",
    md: "px-2.5 py-1 text-xs min-w-[38px]",
    lg: "w-11 h-11 text-sm rounded-xl",
  };
  return (
    <span
      className={`inline-flex items-center justify-center font-bold bg-brand text-white ${size === "lg" ? "" : "rounded-full"} ${sizes[size] || sizes.md} ${className}`}
    >
      {group || "—"}
    </span>
  );
}

export function UrgencyBadge({ urgency }) {
  const map = {
    critical: { variant: "brandSoft", label: "Critical" },
    urgent: { variant: "warning", label: "Urgent" },
    normal: { variant: "neutral", label: "Normal" },
  };
  const cfg = map[String(urgency).toLowerCase()] || map.normal;
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

export function StatusBadge({ status }) {
  const map = {
    open: { variant: "warning", label: "Open" },
    in_progress: { variant: "info", label: "In Progress" },
    fulfilled: { variant: "success", label: "Fulfilled" },
    closed: { variant: "neutral", label: "Closed" },
    cancelled: { variant: "brandSoft", label: "Cancelled" },
    removed: { variant: "brandSoft", label: "Removed" },
    going: { variant: "success", label: "Going" },
    donated: { variant: "success", label: "Donated" },
    no_show: { variant: "brandSoft", label: "No Show" },
    active: { variant: "success", label: "Active" },
    pending: { variant: "warning", label: "Pending" },
    blocked: { variant: "brandSoft", label: "Blocked" },
    notified: { variant: "info", label: "Notified" },
  };
  const key = String(status || "").toLowerCase();
  const cfg = map[key] || { variant: "neutral", label: status || "Unknown" };
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

export function VerifiedBadge({ verified }) {
  if (verified) {
    return (
      <Badge variant="success">
        <CheckCircle2 size={12} /> Verified
      </Badge>
    );
  }
  return <Badge variant="warning">Unverified</Badge>;
}

export function AiBadge({ label = "AI matched" }) {
  return (
    <Badge variant="ai">
      <Sparkles size={12} /> {label}
    </Badge>
  );
}

export default Badge;
