import { useState } from "react";
import { Eye, EyeOff, Sparkles } from "lucide-react";

export function Input({
  label,
  id,
  name,
  type = "text",
  error,
  warning,
  aiFilled = false,
  helperText,
  leftIcon,
  rightElement,
  className = "",
  required = false,
  ...props
}) {
  const [showPassword, setShowPassword] = useState(false);
  const inputId = id || name;
  const isPassword = type === "password";
  const resolvedType = isPassword && showPassword ? "text" : type;

  const stateBorder = error
    ? "border-brand bg-red-50/30 focus:border-brand focus:ring-brand/20"
    : warning
      ? "border-amber-400 bg-amber-50/50 focus:border-warning focus:ring-amber-200"
      : aiFilled
        ? "border-violet-300 bg-violet-50/30 focus:border-ai focus:ring-violet-200"
        : "border-slate-300 bg-white focus:border-brand focus:ring-brand/20";

  return (
    <div className="w-full">
      {(label || rightElement || aiFilled || warning) && (
        <div className="flex items-center justify-between gap-2 mb-1.5">
          {label && (
            <label htmlFor={inputId} className="text-xs font-semibold text-ink flex items-center gap-1.5">
              <span>{label}</span>
              {required && <span className="text-brand">*</span>}
              {aiFilled && (
                <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 text-ai px-2 py-0.5 text-[10px] font-semibold">
                  <Sparkles size={10} /> AI
                </span>
              )}
              {warning && !error && (
                <span className="inline-flex items-center rounded-full bg-amber-100 text-warning px-2 py-0.5 text-[10px] font-semibold">
                  Required
                </span>
              )}
            </label>
          )}
          {rightElement}
        </div>
      )}

      <div className="relative">
        {leftIcon && (
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
            {leftIcon}
          </div>
        )}

        <input
          id={inputId}
          name={name}
          type={resolvedType}
          aria-invalid={Boolean(error)}
          className={[
            "w-full min-h-[42px] rounded-lg border px-3 py-2 text-sm text-ink placeholder:text-slate-400",
            "transition-colors focus:outline-none focus:ring-2",
            "disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed",
            leftIcon ? "pl-10" : "",
            isPassword ? "pr-10" : "",
            stateBorder,
            className,
          ]
            .filter(Boolean)
            .join(" ")}
          {...props}
        />

        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-ink cursor-pointer"
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        )}
      </div>

      {error ? (
        <p className="mt-1 text-xs font-medium text-brand">{error}</p>
      ) : warning ? (
        <p className="mt-1 text-xs font-medium text-warning">{warning}</p>
      ) : helperText ? (
        <p className="mt-1 text-xs text-slate-500">{helperText}</p>
      ) : null}
    </div>
  );
}

export function Select({
  label,
  id,
  name,
  error,
  warning,
  aiFilled = false,
  helperText,
  required = false,
  children,
  className = "",
  ...props
}) {
  const selectId = id || name;

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={selectId} className="text-xs font-semibold text-ink mb-1.5 flex items-center gap-1.5">
          <span>{label}</span>
          {required && <span className="text-brand">*</span>}
          {aiFilled && (
            <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 text-ai px-2 py-0.5 text-[10px] font-semibold">
              <Sparkles size={10} /> AI
            </span>
          )}
        </label>
      )}
      <select
        id={selectId}
        name={name}
        aria-invalid={Boolean(error)}
        className={[
          "w-full min-h-[42px] rounded-lg border px-3 py-2 text-sm text-ink",
          "transition-colors focus:outline-none focus:ring-2",
          error
            ? "border-brand bg-white focus:border-brand focus:ring-brand/20"
            : warning
              ? "border-amber-400 bg-amber-50/50 focus:border-warning focus:ring-amber-200"
              : aiFilled
                ? "border-violet-300 bg-violet-50/30 focus:border-ai focus:ring-violet-200"
                : "border-slate-300 bg-white focus:border-brand focus:ring-brand/20",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
        {...props}
      >
        {children}
      </select>
      {error ? (
        <p className="mt-1 text-xs font-medium text-brand">{error}</p>
      ) : warning ? (
        <p className="mt-1 text-xs font-medium text-warning">{warning}</p>
      ) : helperText ? (
        <p className="mt-1 text-xs text-slate-500">{helperText}</p>
      ) : null}
    </div>
  );
}

export default Input;
