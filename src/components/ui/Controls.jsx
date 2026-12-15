import { useId, useState } from "react";
import { renderIcon } from "./renderIcon";

export function Chip({
  active = false,
  selected = false,
  disabled = false,
  icon,
  children,
  className = "",
  ...props
}) {
  const isActive = Boolean(active || selected);
  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={isActive}
      className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-[background-color,border-color,color,transform] duration-150 ease-out active:scale-[0.98] disabled:opacity-40 ${
        isActive
          ? "bg-brand-fill text-brand-ink border-transparent"
          : "bg-surface-2 text-ink-muted border-border hover:border-border-strong hover:text-ink"
      } ${className}`}
      {...props}
    >
      {icon && (
        <span className="shrink-0 flex items-center" aria-hidden="true">
          {renderIcon(icon, 14)}
        </span>
      )}
      {children}
    </button>
  );
}

export function SegmentedControl({
  options = [],
  value,
  onChange,
  ariaLabel,
  label,
  fullWidth = true,
  size = "md",
  className = "",
}) {
  const heightClass = size === "sm" ? "min-h-11" : "min-h-11";
  const resolvedLabel = ariaLabel || label || "Select option";
  return (
    <div
      role="group"
      aria-label={resolvedLabel}
      className={`inline-flex items-center gap-1 rounded-[12px] border border-border bg-surface-2 p-1 ${
        fullWidth ? "w-full" : ""
      } ${className}`}
    >
      {options.map((opt) => {
        const isActive = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            disabled={opt.disabled}
            aria-pressed={isActive}
            onClick={() => onChange(opt.value)}
            className={`flex-1 ${heightClass} inline-flex items-center justify-center gap-1.5 rounded-[9px] px-3 text-xs font-semibold whitespace-nowrap transition-[background-color,color,transform] duration-150 ease-out active:scale-[0.98] disabled:opacity-40 ${
              isActive
                ? "bg-surface-1 text-ink shadow-[var(--shadow-card)] border border-border-strong"
                : "text-ink-muted hover:text-ink border border-transparent"
            }`}
          >
            {opt.icon && (
              <span className="shrink-0 flex items-center" aria-hidden="true">
                {renderIcon(opt.icon, 14)}
              </span>
            )}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function Tabs({
  tabs = [],
  value,
  onChange,
  ariaLabel = "Section tabs",
  className = "",
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`grid rounded-[12px] border border-border bg-surface-2 p-1 gap-1 ${className}`}
      style={{
        gridTemplateColumns: `repeat(${Math.max(1, tabs.length)}, minmax(0, 1fr))`,
      }}
    >
      {tabs.map((tab) => {
        const isActive = tab.id === value;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className={`min-h-11 inline-flex items-center justify-center gap-1.5 rounded-[9px] px-2 text-xs font-semibold whitespace-nowrap transition-[background-color,color,transform] duration-150 ease-out active:scale-[0.98] ${
              isActive
                ? "bg-brand-fill text-brand-ink"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            {tab.icon && (
              <span className="shrink-0 flex items-center" aria-hidden="true">
                {renderIcon(tab.icon, 15)}
              </span>
            )}
            <span className="truncate">{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}

const BADGE_VARIANTS = {
  brand: "bg-brand-soft text-brand-text border-brand-border",
  success: "bg-brand-soft text-brand-text border-brand-border",
  active: "bg-brand-fill text-brand-ink border-transparent",
  pr: "bg-highlight text-highlight-ink border-transparent",
  highlight: "bg-highlight-tint text-highlight-text border-highlight-soft",
  warning: "bg-warning-soft text-warning-text border-warning/30",
  danger: "bg-danger-soft text-danger-text border-danger/30",
  info: "bg-info-soft text-info-text border-info/30",
  neutral: "bg-surface-2 text-ink-muted border-border",
};

export function Badge({
  variant,
  tone,
  dot = false,
  icon,
  children,
  className = "",
}) {
  const resolvedVariant = variant || tone || "neutral";
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold leading-tight whitespace-nowrap ${
        BADGE_VARIANTS[resolvedVariant] || BADGE_VARIANTS.neutral
      } ${className}`}
    >
      {dot && (
        <span
          className="h-1.5 w-1.5 rounded-full bg-current shrink-0"
          aria-hidden="true"
        />
      )}
      {icon && (
        <span className="shrink-0 flex items-center" aria-hidden="true">
          {renderIcon(icon, 12)}
        </span>
      )}
      {children}
    </span>
  );
}

export function Tooltip({ content, children, className = "" }) {
  const [open, setOpen] = useState(false);
  const tooltipId = useId();

  return (
    <span
      className={`relative inline-flex ${className}`}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      <span aria-describedby={open ? tooltipId : undefined}>{children}</span>
      {open && content && (
        <span
          id={tooltipId}
          role="tooltip"
          className="pointer-events-none absolute bottom-full start-1/2 -translate-x-1/2 rtl:translate-x-1/2 mb-2 z-50 w-max max-w-[220px] rounded-[12px] border border-border-strong bg-surface-2 px-3 py-1.5 text-xs font-medium text-ink shadow-[var(--shadow-popover)] animate-fadeIn"
        >
          {content}
        </span>
      )}
    </span>
  );
}
