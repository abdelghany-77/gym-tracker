import { useEffect, useEffectEvent, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { registerBackHandler } from "../../utils/navigationStack";
import { IconButton } from "./Button";
import { renderIcon } from "./renderIcon";

export function BottomSheet({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  footer,
  ariaLabel,
  maxWidth = "max-w-[520px]",
}) {
  const sheetRef = useRef(null);
  const titleId = useId();
  const close = useEffectEvent(() => onClose());

  useEffect(() => {
    if (!isOpen) return undefined;
    const unreg = registerBackHandler(() => close());
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKey = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
      }
    };
    document.addEventListener("keydown", onKey);
    sheetRef.current?.focus();

    return () => {
      unreg();
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-scrim backdrop-blur-sm sm:p-4 animate-fadeIn"
      onClick={onClose}
    >
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-label={!title ? ariaLabel || "Sheet" : undefined}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className={`w-full ${maxWidth} rounded-t-[24px] sm:rounded-[24px] border border-border-strong bg-surface-1 shadow-[var(--shadow-sheet)] max-h-[88dvh] flex flex-col overflow-hidden animate-slideUp pb-safe`}
      >
        {/* Drag handle affordance on mobile */}
        <div className="flex justify-center pt-2.5 pb-1 sm:hidden" aria-hidden="true">
          <span className="h-1 w-10 rounded-full bg-border-strong" />
        </div>

        {(title || onClose) && (
          <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 border-b border-border">
            <div className="min-w-0">
              {title && (
                <h2 id={titleId} className="type-section text-ink truncate">
                  {title}
                </h2>
              )}
              {subtitle && (
                <p className="type-caption text-ink-muted truncate mt-0.5">
                  {subtitle}
                </p>
              )}
            </div>
            <IconButton
              variant="ghost"
              onClick={onClose}
              aria-label="Close sheet"
            >
              <X size={18} aria-hidden="true" />
            </IconButton>
          </div>
        )}

        <div className="flex-1 overflow-y-auto overscroll-contain px-4 sm:px-5 py-4">
          {children}
        </div>

        {footer && (
          <div className="border-t border-border px-4 sm:px-5 py-3 bg-surface-1">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}

const TOAST_TONES = {
  neutral: "border-border-strong bg-surface-2 text-ink",
  brand: "border-brand-border bg-surface-2 text-ink",
  warning: "border-warning/40 bg-surface-2 text-ink",
  danger: "border-danger/40 bg-surface-2 text-ink",
  highlight: "border-highlight-soft bg-surface-2 text-ink",
};

export function Toast({
  message,
  tone = "neutral",
  icon,
  onDismiss,
  className = "",
}) {
  if (!message) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex items-center gap-3 rounded-[16px] border px-4 py-3 text-sm font-medium shadow-[var(--shadow-popover)] animate-slideDown ${
        TOAST_TONES[tone] || TOAST_TONES.neutral
      } ${className}`}
    >
      {icon && <span className="shrink-0">{renderIcon(icon, 16)}</span>}
      <p className="flex-1 min-w-0">{message}</p>
      {onDismiss && (
        <IconButton
          variant="ghost"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="-me-1.5"
        >
          <X size={15} aria-hidden="true" />
        </IconButton>
      )}
    </div>
  );
}

export function Skeleton({ className = "h-4 w-full" }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-[12px] bg-surface-2 ${className}`}
    />
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className = "",
}) {
  return (
    <div
      className={`rounded-[16px] border border-border bg-surface-1 px-6 py-8 text-center space-y-3 shadow-[var(--shadow-card)] ${className}`}
    >
      {icon && (
        <div
          className="mx-auto flex h-12 w-12 items-center justify-center rounded-[12px] border border-border bg-surface-2 text-brand-text"
          aria-hidden="true"
        >
          {renderIcon(icon, 22)}
        </div>
      )}
      <div className="space-y-1">
        <h3 className="type-section text-ink">{title}</h3>
        {description && (
          <p className="type-caption text-ink-muted max-w-xs mx-auto leading-relaxed">
            {description}
          </p>
        )}
      </div>
      {action && <div className="pt-1 flex justify-center">{action}</div>}
    </div>
  );
}

export function ProgressBar({
  value = 0,
  max = 100,
  tone = "brand",
  label,
  ariaLabel,
  showPercent = false,
  height = "h-2",
  className = "",
}) {
  const pct = Math.max(0, Math.min(100, Math.round((value / Math.max(1, max)) * 100)));
  const fillClass =
    tone === "highlight"
      ? "bg-highlight"
      : tone === "success"
        ? "bg-success"
        : tone === "warning"
          ? "bg-warning"
          : tone === "info"
            ? "bg-info"
            : "bg-brand";

  return (
    <div className={`space-y-1.5 ${className}`}>
      {(label || showPercent) && (
        <div className="flex items-center justify-between gap-2 text-xs">
          {label && <span className="text-ink-muted font-medium">{label}</span>}
          {showPercent && (
            <span className="font-mono-num font-bold text-ink">{pct}%</span>
          )}
        </div>
      )}
      <div
        role="progressbar"
        aria-label={ariaLabel || label || "Progress"}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        className={`w-full ${height} rounded-full bg-surface-2 overflow-hidden border border-border`}
      >
        <div
          className={`h-full rounded-full transition-[width] duration-300 ease-out ${fillClass}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function ProgressRing({
  value = 0,
  max = 100,
  size = 84,
  strokeWidth = 6,
  tone = "brand",
  centerLabel,
  centerSublabel,
  ariaLabel = "Progress ring",
}) {
  const pct = Math.max(0, Math.min(1, value / Math.max(1, max)));
  const r = (size - strokeWidth) / 2;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - pct);
  const strokeClass =
    tone === "highlight"
      ? "stroke-highlight"
      : tone === "success"
        ? "stroke-success"
        : tone === "warning"
          ? "stroke-warning"
          : tone === "danger"
            ? "stroke-danger"
            : "stroke-brand";

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
      role="progressbar"
      aria-label={ariaLabel}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct * 100)}
    >
      <svg
        width={size}
        height={size}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          className="stroke-surface-3"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          className={`${strokeClass} transition-[stroke-dashoffset] duration-300 ease-out`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {centerLabel !== undefined && (
          <span className="font-display text-xl font-extrabold tabular-nums text-ink leading-none">
            {centerLabel}
          </span>
        )}
        {centerSublabel && (
          <span className="text-[11px] font-semibold text-ink-muted mt-0.5 leading-none">
            {centerSublabel}
          </span>
        )}
      </div>
    </div>
  );
}

/**
 * Sticky blurred top bar with large title collapsing cleanly on scroll.
 */
export function PageHeader({
  title,
  subtitle,
  leading,
  actions,
  className = "",
}) {
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const onScroll = () => {
      setCollapsed(window.scrollY > 28);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-30 -mx-4 sm:-mx-5 px-4 sm:px-5 pt-safe transition-[background-color,border-color,padding] duration-150 ease-out ${
        collapsed
          ? "bg-base/85 backdrop-blur-xl border-b border-border py-2.5"
          : "bg-base/60 backdrop-blur-md border-b border-transparent py-3.5"
      } ${className}`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          {leading && <div className="shrink-0">{leading}</div>}
          <div className="min-w-0">
            <h1
              className={`font-extrabold tracking-tight text-ink truncate transition-[font-size] duration-150 ease-out ${
                collapsed ? "text-[16px] leading-snug" : "type-title"
              }`}
            >
              {title}
            </h1>
            {subtitle && !collapsed && (
              <p className="type-caption text-ink-muted truncate mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
        </div>
        {actions && (
          <div className="flex items-center gap-2 shrink-0">{actions}</div>
        )}
      </div>
    </header>
  );
}
