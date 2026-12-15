import { useEffect, useRef, useState, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import useWorkoutStore from "../store/workoutStore";
import { tryCloseTopOverlay } from "../utils/navigationStack";
import {
  isNative,
  addNativeBackButtonListener,
  exitNativeApp,
  addNotificationTapListener,
} from "../utils/nativeBridge";

const DOUBLE_BACK_WINDOW_MS = 2200;

/**
 * Global navigation & back-button controller for Android (Capacitor) and Web/PWA:
 * 1. Closes topmost open Modal / Lightbox / Drawer first.
 * 2. Protects Active Workout (minimizes to Dashboard instead of killing session).
 * 3. Navigates cleanly through in-app history back to Home (/) before exiting.
 * 4. Requires double-press on Home with a calm bilingual confirmation toast.
 * 5. Deep-links native notification taps directly to target routes.
 */
export default function NavigationController() {
  const location = useLocation();
  const navigate = useNavigate();
  const [toastMessage, setToastMessage] = useState(null);

  const historyStackRef = useRef([`${location.pathname}${location.search}`]);
  const isPoppingRef = useRef(false);
  const lastExitAttemptRef = useRef(0);
  const toastTimerRef = useRef(null);
  const locationRef = useRef(location);

  useEffect(() => {
    locationRef.current = location;
    const full = `${location.pathname}${location.search}`;
    if (isPoppingRef.current) {
      isPoppingRef.current = false;
      return;
    }
    const stack = historyStackRef.current;
    if (stack[stack.length - 1] !== full) {
      stack.push(full);
      if (stack.length > 40) stack.shift();
    }
  }, [location]);

  const showToast = useCallback((msg, duration = DOUBLE_BACK_WINDOW_MS) => {
    setToastMessage(msg);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, duration);
  }, []);

  useEffect(() => () => clearTimeout(toastTimerRef.current), []);

  // Core back action shared between Capacitor Android hardware back and Web exit guard
  const handleBackNavigation = useCallback(
    (source = "native") => {
      // 1. Always close the topmost open modal / lightbox / drawer first
      if (tryCloseTopOverlay()) {
        return true;
      }

      const loc = locationRef.current;
      const currentPath = loc.pathname;
      const activeWorkout = useWorkoutStore.getState().activeWorkout;

      // 2. Active workout protection: minimize back to Home while session stays live
      if (currentPath === "/workout/active" && activeWorkout) {
        isPoppingRef.current = true;
        navigate("/", { replace: true });
        showToast("Workout running in background · التمرين مستمر بالخلفية", 2600);
        return true;
      }

      // 3. If we have an in-app previous route, navigate cleanly back to it
      const stack = historyStackRef.current;
      if (stack.length > 1) {
        stack.pop();
        const prev = stack[stack.length - 1] || "/";
        isPoppingRef.current = true;
        navigate(prev, { replace: true });
        return true;
      }

      // 4. If on any non-home tab/page with shallow history, return to Home first
      if (currentPath !== "/" || loc.search) {
        historyStackRef.current = ["/"];
        isPoppingRef.current = true;
        navigate("/", { replace: true });
        return true;
      }

      // 5. Already on Home (/): double-press within 2.2s to exit
      const now = Date.now();
      if (now - lastExitAttemptRef.current < DOUBLE_BACK_WINDOW_MS) {
        lastExitAttemptRef.current = 0;
        setToastMessage(null);
        if (source === "native") {
          void exitNativeApp();
        }
        return false; // allow exit
      }

      lastExitAttemptRef.current = now;
      showToast("Press back again to exit · اضغط رجوع مرة أخرى للخروج");
      return true; // consumed — prevent immediate exit
    },
    [navigate, showToast],
  );

  // Native Android (Capacitor) back button + notification deep-link listeners
  useEffect(() => {
    if (!isNative()) return undefined;

    const cleanupBack = addNativeBackButtonListener(() => {
      handleBackNavigation("native");
    });

    const cleanupNotif = addNotificationTapListener((targetUrl) => {
      if (!targetUrl) return;
      const normalized = String(targetUrl).replace(/^#/, "") || "/";
      navigate(normalized);
    });

    return () => {
      cleanupBack?.();
      cleanupNotif?.();
    };
  }, [handleBackNavigation, navigate]);

  // Web / PWA back guard: intercept browser Back on Home or open overlays
  useEffect(() => {
    if (isNative() || typeof window === "undefined") return undefined;

    const pushSentinel = () => {
      try {
        window.history.pushState(
          { ...(window.history.state || {}), __gymExitGuard: true },
          "",
          window.location.href,
        );
      } catch {
        /* ignore restricted history environments */
      }
    };

    if (!window.history.state?.__gymExitGuard) {
      pushSentinel();
    }

    const onPopState = () => {
      // If a modal/overlay is open, close it and stay on the current route
      if (tryCloseTopOverlay()) {
        pushSentinel();
        return;
      }

      const loc = locationRef.current;
      // Only guard exit when sitting on Home (/) with no query params
      if (loc.pathname === "/" && !loc.search) {
        const now = Date.now();
        if (now - lastExitAttemptRef.current < DOUBLE_BACK_WINDOW_MS) {
          lastExitAttemptRef.current = 0;
          setToastMessage(null);
          return;
        }
        lastExitAttemptRef.current = now;
        showToast("Press back again to exit · اضغط رجوع مرة أخرى للخروج");
        pushSentinel();
      }
    };

    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [showToast]);

  if (!toastMessage) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-24 lg:bottom-8 left-1/2 -translate-x-1/2 z-[150] max-w-[92vw] px-4 py-2.5 rounded-chip border border-edge-strong bg-surface-2/95 text-ink text-xs font-semibold shadow-elevated backdrop-blur-md text-center whitespace-nowrap truncate animate-fadeIn pointer-events-none"
    >
      {toastMessage}
    </div>
  );
}
