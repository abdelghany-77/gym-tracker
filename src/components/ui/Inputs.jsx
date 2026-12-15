import { forwardRef, useId } from "react";
import { Minus, Plus } from "lucide-react";

export const Input = forwardRef(function Input(
  {
    label,
    hint,
    error,
    id: providedId,
    className = "",
    inputClassName = "",
    leading,
    trailing,
    ...props
  },
  ref,
) {
  const generatedId = useId();
  const id = providedId || generatedId;
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;

  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <label
          htmlFor={id}
          className="block type-label text-ink-muted"
        >
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {leading && (
          <span
            className="pointer-events-none absolute inset-y-0 start-3 flex items-center text-ink-subtle"
            aria-hidden="true"
          >
            {leading}
          </span>
        )}
        <input
          ref={ref}
          id={id}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={
            error ? errorId : hint ? hintId : undefined
          }
          className={`w-full min-h-11 rounded-[12px] border bg-surface-2 text-sm font-medium text-ink placeholder:text-ink-subtle transition-colors duration-150 focus:outline-none focus:border-brand disabled:opacity-50 ${
            error ? "border-danger" : "border-border-strong"
          } ${leading ? "ps-10" : "ps-3.5"} ${
            trailing ? "pe-10" : "pe-3.5"
          } py-2.5 ${inputClassName}`}
          {...props}
        />
        {trailing && (
          <span className="absolute inset-y-0 end-3 flex items-center text-ink-muted">
            {trailing}
          </span>
        )}
      </div>
      {error ? (
        <p
          id={errorId}
          role="alert"
          className="type-caption font-medium text-danger-text"
        >
          {error}
        </p>
      ) : (
        hint && (
          <p id={hintId} className="type-caption text-ink-subtle">
            {hint}
          </p>
        )
      )}
    </div>
  );
});

export function NumberStepper({
  value,
  onChange,
  step = 1,
  min = 0,
  max = 9999,
  placeholder = "0",
  ariaLabel,
  decrementLabel,
  incrementLabel,
  inputMode = "decimal",
  disabled = false,
  compact = false,
  className = "",
}) {
  const adjust = (delta) => {
    const current = Number(value) || 0;
    const next = Math.min(
      max,
      Math.max(min, Math.round((current + delta) * 100) / 100),
    );
    onChange(String(next));
  };

  return (
    <div
      className={`flex items-center rounded-[12px] border border-border-strong bg-surface-2 overflow-hidden focus-within:border-brand transition-colors ${className}`}
    >
      <button
        type="button"
        disabled={disabled}
        onClick={() => adjust(-step)}
        aria-label={decrementLabel || `Decrease ${ariaLabel || "value"} by ${step}`}
        className={`flex items-center justify-center shrink-0 text-ink-muted hover:text-ink hover:bg-surface-3 active:scale-[0.96] transition-all disabled:opacity-40 ${
          compact ? "min-h-11 w-8 sm:w-9" : "min-h-11 w-11"
        }`}
      >
        <Minus size={14} aria-hidden="true" />
      </button>

      <input
        type="number"
        inputMode={inputMode}
        min={min}
        max={max}
        step="any"
        disabled={disabled}
        value={value}
        placeholder={placeholder}
        aria-label={ariaLabel}
        onChange={(e) => onChange(e.target.value)}
        className="w-full min-w-0 min-h-11 bg-transparent text-center text-sm font-bold tabular-nums text-ink placeholder:text-ink-subtle focus:outline-none px-1"
      />

      <button
        type="button"
        disabled={disabled}
        onClick={() => adjust(step)}
        aria-label={incrementLabel || `Increase ${ariaLabel || "value"} by ${step}`}
        className={`flex items-center justify-center shrink-0 text-ink-muted hover:text-ink hover:bg-surface-3 active:scale-[0.96] transition-all disabled:opacity-40 ${
          compact ? "min-h-11 w-8 sm:w-9" : "min-h-11 w-11"
        }`}
      >
        <Plus size={14} aria-hidden="true" />
      </button>
    </div>
  );
}
