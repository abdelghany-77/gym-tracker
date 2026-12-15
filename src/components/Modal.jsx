import { useEffect, useEffectEvent, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { registerBackHandler } from "../utils/navigationStack";

let scrollLocks = 0;
let previousOverflow = "";

/**
 * Shared token-styled Modal dialog with focus trap, Escape, and overlay back-stack integration.
 */
export default function Modal({
  isOpen,
  onClose,
  title,
  titleIcon,
  children,
  maxWidth = "max-w-sm",
  showClose = true,
  position = "center",
  ariaLabel,
}) {
  const modalRef = useRef(null);
  const titleId = useId();
  const close = useEffectEvent(() => onClose());

  useEffect(() => {
    if (!isOpen) return;

    const modal = modalRef.current;
    if (!modal) return;

    const unregisterBack = registerBackHandler(() => close());
    const opener = document.activeElement;
    const getFocusable = () =>
      [
        ...modal.querySelectorAll(
          'button:not(:disabled), a[href], input:not(:disabled):not([type="hidden"]), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"]):not(:disabled)',
        ),
      ].filter(
        (el) =>
          el.tabIndex >= 0 &&
          !el.closest('[hidden], [aria-hidden="true"], [inert]'),
      );
    const isTopmost = () =>
      [...document.querySelectorAll("[data-modal-panel]")].at(-1) === modal;

    const handleKey = (e) => {
      if (!isTopmost()) return;
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        close();
      }
      if (e.key !== "Tab") return;
      const elements = getFocusable();
      const first = elements[0];
      const last = elements.at(-1);
      if (!first) {
        e.preventDefault();
        modal.focus();
      } else if (
        !modal.contains(document.activeElement) ||
        document.activeElement === modal
      ) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      } else if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    const containFocus = (e) => {
      if (isTopmost() && !modal.contains(e.target))
        (getFocusable()[0] || modal).focus();
    };

    if (scrollLocks++ === 0) previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKey);
    document.addEventListener("focusin", containFocus);
    (getFocusable()[0] || modal).focus();

    return () => {
      unregisterBack();
      document.removeEventListener("keydown", handleKey);
      document.removeEventListener("focusin", containFocus);
      if (--scrollLocks === 0) document.body.style.overflow = previousOverflow;
      if (opener?.isConnected) opener.focus();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return createPortal(
    <div
      className={`fixed inset-0 z-[100] flex ${
        position === "bottom" ? "items-end sm:items-center" : "items-center"
      } justify-center bg-scrim backdrop-blur-sm p-3 sm:p-4 animate-fadeIn`}
      onClick={onClose}
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-label={!title ? ariaLabel || "Dialog" : undefined}
        tabIndex={-1}
        data-modal-panel=""
        className={`bg-surface-1 border border-border-strong w-full ${maxWidth} shadow-[var(--shadow-sheet)] max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain ${
          position === "bottom"
            ? "rounded-t-[24px] sm:rounded-[20px] animate-slideUp pb-safe"
            : "rounded-[20px] animate-fadeIn"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {position === "bottom" && (
          <div className="flex justify-center pt-2.5 sm:hidden" aria-hidden="true">
            <span className="h-1 w-10 rounded-full bg-border-strong" />
          </div>
        )}

        {(title || showClose) && (
          <div className="flex items-center justify-between gap-3 px-4 py-3.5 border-b border-border">
            {title && (
              <h2
                id={titleId}
                className="type-section text-ink flex items-center gap-2 min-w-0 truncate"
              >
                {titleIcon}
                <span className="truncate">{title}</span>
              </h2>
            )}
            {showClose && (
              <button
                type="button"
                onClick={onClose}
                className="min-w-11 min-h-11 shrink-0 rounded-[12px] bg-surface-2 border border-border flex items-center justify-center hover:bg-surface-3 transition-colors text-ink-muted hover:text-ink ms-auto active:scale-[0.98]"
                aria-label="Close dialog"
              >
                <X size={16} aria-hidden="true" />
              </button>
            )}
          </div>
        )}

        {children}
      </div>
    </div>,
    document.body,
  );
}

/**
 * Shared ConfirmDialog built on Modal (renders as bottom sheet on mobile, centered dialog on desktop).
 */
export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  message,
  confirmText = "Confirm",
  cancelText = "Cancel",
  variant = "danger",
}) {
  const variantStyles = {
    danger:
      "bg-danger-soft text-danger-text border border-danger/35 hover:bg-danger/20",
    warning:
      "bg-warning-soft text-warning-text border border-warning/35 hover:bg-warning/20",
    default:
      "bg-brand-fill text-brand-ink border border-transparent hover:bg-brand-hover font-bold",
    success:
      "bg-brand-fill text-brand-ink border border-transparent hover:bg-brand-hover font-bold",
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      showClose={false}
      position="bottom"
      ariaLabel={title}
    >
      <div className="p-5 sm:p-6 space-y-4">
        <div className="space-y-1.5">
          <h3 className="type-section text-ink">{title}</h3>
          <p className="type-body text-ink-muted">{description ?? message}</p>
        </div>
        <div className="flex gap-3 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-12 py-3 rounded-[12px] bg-surface-2 border border-border-strong text-ink font-semibold hover:bg-surface-3 transition-colors active:scale-[0.98]"
          >
            {cancelText}
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={`flex-1 min-h-12 py-3 rounded-[12px] font-semibold transition-colors active:scale-[0.98] ${
              variantStyles[variant] || variantStyles.danger
            }`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </Modal>
  );
}
