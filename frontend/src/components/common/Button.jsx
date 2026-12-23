import { Loader2 } from "lucide-react";

const VARIANTS = {
  primary: "bg-brand hover:bg-brand-dark text-white border border-transparent shadow-xs",
  secondary: "bg-white hover:bg-slate-50 text-ink border border-slate-300",
  ai: "bg-ai hover:bg-violet-800 text-white border border-transparent shadow-xs",
  success: "bg-success hover:bg-green-800 text-white border border-transparent",
  danger: "bg-white hover:bg-red-50 text-brand border border-red-200",
  ghost: "bg-transparent hover:bg-slate-100 text-slate-700 border border-transparent",
};

const SIZES = {
  sm: "min-h-[36px] px-3 py-1.5 text-xs",
  md: "min-h-[42px] px-4 py-2 text-sm",
  lg: "min-h-[46px] px-5 py-2.5 text-sm",
};

export default function Button({
  children,
  variant = "primary",
  size = "md",
  type = "button",
  loading = false,
  disabled = false,
  fullWidth = false,
  className = "",
  leftIcon,
  rightIcon,
  ...props
}) {
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      className={[
        "inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:ring-offset-1",
        "disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer",
        VARIANTS[variant] || VARIANTS.primary,
        SIZES[size] || SIZES.md,
        fullWidth ? "w-full" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      {loading ? <Loader2 size={16} className="animate-spin shrink-0" /> : leftIcon}
      <span>{children}</span>
      {!loading && rightIcon}
    </button>
  );
}
