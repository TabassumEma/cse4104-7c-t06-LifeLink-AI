import { Inbox } from "lucide-react";

export default function EmptyState({ icon: Icon = Inbox, title, message, action, className = "" }) {
  return (
    <div className={`flex flex-col items-center justify-center text-center py-10 px-4 ${className}`}>
      <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center">
        <Icon size={22} />
      </div>
      <p className="mt-3 text-sm font-semibold text-ink">{title}</p>
      {message && <p className="mt-1 text-xs text-slate-500 max-w-sm">{message}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
