import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-500.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/inter/latin-700.css";
import "@fontsource/inter/latin-800.css";
import "./index.css";
import App from "./App.jsx";
import ErrorBoundary from "./components/ErrorBoundary.jsx";
import { registerSW } from "virtual:pwa-register";
import {
  initStatusBar,
  ensureNotificationChannel,
  isNative,
} from "./utils/nativeBridge";
import { initThemeSystem, initDirection } from "./utils/uiPreferences";
import { triggerGuardedChunkReload } from "./utils/lazyWithRetry";

// Initialize native platform integrations (status bar style, Android notification channel)
void initStatusBar();
void ensureNotificationChannel();

// Register offline PWA service worker on web/browser (native Capacitor bundles dist/ locally)
if (!isNative() && typeof window !== "undefined" && "serviceWorker" in navigator) {
  registerSW({ immediate: true });
}

// Initialize theme (dark / light / system) and text direction (ltr / rtl)
initThemeSystem();
initDirection();

// Disable pinch-to-zoom gestures (especially on iOS Safari) & recover from stale Vite chunks
if (typeof window !== "undefined") {
  window.addEventListener("vite:preloadError", (event) => {
    event.preventDefault();
    triggerGuardedChunkReload();
  });

  document.addEventListener("gesturestart", (e) => e.preventDefault(), {
    passive: false,
  });
  document.addEventListener("gesturechange", (e) => e.preventDefault(), {
    passive: false,
  });
  document.addEventListener("gestureend", (e) => e.preventDefault(), {
    passive: false,
  });
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
