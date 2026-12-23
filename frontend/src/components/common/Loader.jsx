import { Loader2 } from "lucide-react";

export default function Loader({ label = "Loading...", className = "" }) {
  return (
    <div className={`flex items-center justify-center gap-2 py-12 text-sm text-slate-500 ${className}`} role="status">
      <Loader2 size={18} className="animate-spin text-brand" />
      <span>{label}</span>
    </div>
  );
}
