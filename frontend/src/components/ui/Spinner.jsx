export default function Spinner({ size = 24, label = "Loading..." }) {
  return (
    <span role="status" className="inline-flex items-center gap-2 text-muted">
      <span
        style={{ width: size, height: size }}
        className="inline-block animate-spin rounded-full border-2 border-slate-300 border-t-brand"
      />
      {label && <span className="text-sm">{label}</span>}
    </span>
  );
}

export function PageLoader({ label = "Loading..." }) {
  return (
    <div className="flex justify-center py-16">
      <Spinner size={32} label={label} />
    </div>
  );
}