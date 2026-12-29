import { ArrowUpRight, ArrowDownRight, ChevronRight } from "lucide-react";
import { renderIcon } from "./renderIcon";

const CARD_VARIANTS = {
  default: "bg-surface-1 border-border",
  interactive:
    "bg-surface-1 border-border hover:border-border-strong hover:bg-surface-2/50 active:scale-[0.99] cursor-pointer",
  selected: "bg-brand-soft/55 border-brand-border",
  elevated: "bg-surface-2 border-border-strong",
};

export function Card({
  variant = "default",
  padding = "md",
  as: Component = "div",
  className = "",
  children,
  ...props
}) {
  const padClass =
    padding === "none"
      ? ""
      : padding === "sm"
        ? "p-3"
        : padding === "lg"
          ? "p-5"
          : "p-4";

  return (
    <Component
      className={`rounded-[16px] border shadow-[var(--shadow-card)] transition-[background-color,border-color,transform] duration-150 ease-out ${
        CARD_VARIANTS[variant] || CARD_VARIANTS.default
      } ${padClass} ${className}`}
      {...props}
    >
      {children}
    </Component>
  );
}

export function StatTile({
  label,
  value,
  subtext,
  delta,
  deltaPositive,
  icon,
  highlight = false,
  className = "",
}) {
  return (
    <div
      className={`rounded-[15px] border bg-surface-1 px-3 sm:px-3.5 py-3 shadow-[var(--shadow-card)] flex flex-col justify-between gap-1.5 min-w-0 ${
        highlight ? "border-brand-border" : "border-border"
      } ${className}`}
    >
      <div className="flex items-center justify-between gap-1 min-w-0">
        <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.03em] sm:tracking-[0.07em] text-ink-muted truncate">
          {label}
        </span>
        {icon && (
          <span
            className={highlight ? "text-brand-text shrink-0" : "text-ink-subtle shrink-0"}
            aria-hidden="true"
          >
            {renderIcon(icon, 14)}
          </span>
        )}
      </div>

      <div className="flex items-baseline justify-between gap-1.5 flex-wrap">
        <p className="font-display text-[26px] sm:text-[30px] font-extrabold tracking-tight tabular-nums text-ink leading-none whitespace-nowrap">
          {value}
        </p>
        {delta !== undefined && delta !== null && (
          <span
            className={`inline-flex items-center gap-0.5 text-xs font-bold tabular-nums ${
              deltaPositive === true
                ? "text-success-text"
                : deltaPositive === false
                  ? "text-highlight-text"
                  : "text-ink-muted"
            }`}
          >
            {deltaPositive === true && (
              <ArrowUpRight size={13} aria-hidden="true" />
            )}
            {deltaPositive === false && (
              <ArrowDownRight size={13} aria-hidden="true" />
            )}
            {delta}
          </span>
        )}
      </div>

      {subtext && (
        <p className="text-[11px] font-medium text-ink-subtle truncate">
          {subtext}
        </p>
      )}
    </div>
  );
}

export function ListRow({
  leading,
  title,
  subtitle,
  trailing,
  showChevron = false,
  onClick,
  selected = false,
  className = "",
  ...props
}) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={`w-full min-h-14 flex items-center gap-3 rounded-[15px] border px-3.5 py-2.5 text-start transition-[background-color,border-color,transform] duration-150 ease-out ${
        selected
          ? "bg-brand-soft border-brand-border"
          : "bg-surface-1 border-border"
      } ${
        onClick
          ? "hover:border-border-strong hover:bg-surface-2/60 active:scale-[0.99]"
          : ""
      } ${className}`}
      {...props}
    >
      {leading && <div className="shrink-0">{leading}</div>}
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-ink truncate">{title}</p>
        {subtitle && (
          <p className="type-caption text-ink-muted truncate mt-0.5">
            {subtitle}
          </p>
        )}
      </div>
      {trailing && <div className="shrink-0 text-end">{trailing}</div>}
      {showChevron && (
        <ChevronRight
          size={16}
          className="text-ink-subtle shrink-0 rtl:rotate-180"
          aria-hidden="true"
        />
      )}
    </Tag>
  );
}
