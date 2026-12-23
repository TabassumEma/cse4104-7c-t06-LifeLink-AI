export default function RequestProgress({ committed = 0, needed = 1, className = "" }) {
  const pct = Math.min(100, Math.round((Number(committed) / Math.max(1, Number(needed))) * 100));
  return (
    <div className={className}>
      <div className="flex items-center justify-between text-xs mb-1">
        <span className="font-semibold text-ink">
          {committed}/{needed} unit{Number(needed) === 1 ? "" : "s"} committed
        </span>
        <span className="text-slate-500">{pct}%</span>
      </div>
      <div className="h-2 rounded-full bg-slate-100 overflow-hidden" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className={`h-full rounded-full ${pct >= 100 ? "bg-success" : "bg-brand"}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
