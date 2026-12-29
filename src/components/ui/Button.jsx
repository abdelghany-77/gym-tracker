import { forwardRef } from "react";
import { Loader2 } from "lucide-react";
import { renderIcon } from "./renderIcon";

const VARIANT_CLASSES = {
  primary:
    "bg-brand-fill text-brand-ink hover:bg-brand-hover border border-transparent font-bold tracking-[0.01em] shadow-[0_1px_0_rgba(255,255,255,0.18)_inset]",
  secondary:
    "bg-surface-2 text-ink hover:bg-surface-3 border border-border-strong font-semibold",
  ghost:
    "bg-transparent text-ink-muted hover:text-ink hover:bg-surface-2 border border-transparent font-semibold",
  danger:
    "bg-danger-soft text-danger-text hover:bg-danger/20 border border-danger/35 font-semibold",
};

const SIZE_CLASSES = {
  sm: "min-h-10 px-3.5 py-2 text-xs gap-1.5 rounded-[11px]",
  md: "min-h-11 px-4 py-2.5 text-sm gap-2 rounded-[12px]",
  lg: "min-h-12 px-5 py-3 text-sm gap-2 rounded-[12px]",
};

export const Button = forwardRef(function Button(
  {
    variant = "primary",
    size = "md",
    loading = false,
    disabled = false,
    fullWidth = false,
    type = "button",
    leftIcon,
    rightIcon,
    iconLeft,
    iconRight,
    className = "",
    children,
    ...props
  },
  ref,
) {
  const isDisabled = disabled || loading;
  const resolvedLeft = leftIcon ?? iconLeft;
  const resolvedRight = rightIcon ?? iconRight;

  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={`inline-flex items-center justify-center whitespace-nowrap select-none transition-[background-color,border-color,color,transform,opacity] duration-150 ease-out active:scale-[0.98] disabled:opacity-50 disabled:active:scale-100 ${
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary
      } ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${
        fullWidth ? "w-full" : ""
      } ${className}`}
      {...props}
    >
      {loading ? (
        <Loader2
          size={16}
          className="animate-spin shrink-0"
          aria-hidden="true"
        />
      ) : (
        resolvedLeft && (
          <span className="shrink-0 flex items-center">
            {renderIcon(resolvedLeft, 16)}
          </span>
        )
      )}
      <span className="inline-flex items-center justify-center gap-1.5 min-w-0 max-w-full">
        {children}
      </span>
      {!loading && resolvedRight && (
        <span className="shrink-0 flex items-center">
          {renderIcon(resolvedRight, 16)}
        </span>
      )}
    </button>
  );
});

const ICON_VARIANT_CLASSES = {
  default:
    "bg-surface-2 text-ink-muted hover:text-ink hover:bg-surface-3 border border-border",
  secondary:
    "bg-surface-2 text-ink-muted hover:text-ink hover:bg-surface-3 border border-border",
  ghost:
    "bg-transparent text-ink-muted hover:text-ink hover:bg-surface-2 border border-transparent",
  brand:
    "bg-brand-soft text-brand-text hover:bg-brand/20 border border-brand-border",
  danger:
    "bg-danger-soft text-danger-text hover:bg-danger/20 border border-danger/30",
};

export const IconButton = forwardRef(function IconButton(
  {
    variant = "default",
    size = "md",
    type = "button",
    "aria-label": ariaLabel,
    label,
    icon,
    className = "",
    children,
    ...props
  },
  ref,
) {
  const sizeClass =
    size === "lg"
      ? "min-h-12 min-w-12"
      : size === "sm"
        ? "min-h-9 min-w-9"
        : "min-h-11 min-w-11";
  const resolvedLabel = ariaLabel || label;
  const resolvedContent = children ?? renderIcon(icon, size === "lg" ? 20 : 18);

  return (
    <button
      ref={ref}
      type={type}
      aria-label={resolvedLabel}
      className={`inline-flex items-center justify-center shrink-0 rounded-[11px] transition-[background-color,border-color,color,transform,opacity] duration-150 ease-out active:scale-[0.97] disabled:opacity-40 disabled:active:scale-100 ${sizeClass} ${
        ICON_VARIANT_CLASSES[variant] || ICON_VARIANT_CLASSES.default
      } ${className}`}
      {...props}
    >
      {resolvedContent}
    </button>
  );
});
