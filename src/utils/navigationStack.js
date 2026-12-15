import { useEffect, useState, useCallback } from "react";
import { useInRouterContext, useSearchParams } from "react-router-dom";

/**
 * Lightweight LIFO stack for modals, drawers, lightboxes, and overlays.
 * Allows hardware/gesture Back (Android Capacitor or Web popstate) to close
 * the topmost open overlay cleanly before navigating between pages.
 */
const backStack = [];

export function registerBackHandler(handler) {
  if (typeof handler !== "function") return () => {};
  const entry = { handler };
  backStack.push(entry);
  return () => {
    const idx = backStack.lastIndexOf(entry);
    if (idx !== -1) backStack.splice(idx, 1);
  };
}

export function tryCloseTopOverlay() {
  if (backStack.length === 0) return false;
  const top = backStack[backStack.length - 1];
  try {
    top.handler();
  } catch {
    /* ignore handler errors */
  }
  return true;
}

export function hasOpenOverlay() {
  return backStack.length > 0;
}

/** Hook that registers an overlay's close callback with the back-button stack while open. */
export function useOverlayBackHandler(isOpen, onClose) {
  useEffect(() => {
    if (!isOpen || typeof onClose !== "function") return undefined;
    return registerBackHandler(onClose);
  }, [isOpen, onClose]);
}

/**
 * Router-safe tab/query param state hook.
 * Syncs with URL search params (?tab=...) when rendered inside a Router,
 * and falls back seamlessly to local useState when rendered standalone in unit tests.
 */
function useRouterSearchParam(key, defaultValue, allowedValues) {
  const [searchParams, setSearchParams] = useSearchParams();
  const raw = searchParams.get(key);
  const value =
    raw && (!allowedValues || allowedValues.includes(raw)) ? raw : defaultValue;

  const setValue = useCallback(
    (next) => {
      if (allowedValues && !allowedValues.includes(next)) return;
      setSearchParams(
        (prev) => {
          const updated = new URLSearchParams(prev);
          if (next === defaultValue) {
            updated.delete(key);
          } else {
            updated.set(key, next);
          }
          return updated;
        },
        { replace: false },
      );
    },
    [allowedValues, defaultValue, key, setSearchParams],
  );

  return [value, setValue];
}

export function useSafeTabParam(key, defaultValue, allowedValues) {
  const inRouter = useInRouterContext();
  const [localValue, setLocalValue] = useState(defaultValue);

  if (inRouter) {
    // Router context is static for the lifetime of a component mount
    // eslint-disable-next-line react-hooks/rules-of-hooks
    return useRouterSearchParam(key, defaultValue, allowedValues);
  }

  return [localValue, setLocalValue];
}
