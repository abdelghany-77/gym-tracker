import { useEffect, useState } from "react";
import { Download, Share, X } from "lucide-react";
import {
  isNativePlatform,
  isStandalonePWA,
} from "../utils/notificationService";

export default function PWAInstallButton({ compact = false }) {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [installed, setInstalled] = useState(
    () => isNativePlatform() || isStandalonePWA(),
  );
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  const isIOS =
    typeof navigator !== "undefined" &&
    /iphone|ipad|ipod/i.test(navigator.userAgent);

  useEffect(() => {
    if (installed) return undefined;

    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    const handleInstalled = () => {
      setInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, [installed]);

  if (installed) return null;

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setInstalled(true);
      setDeferredPrompt(null);
    }
  };

  if (deferredPrompt) {
    return (
      <button
        type="button"
        onClick={handleInstall}
        className={`min-h-11 rounded-input bg-brand text-brand-ink font-bold hover:bg-brand-hover active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2 ${
          compact ? "w-full px-3 text-xs" : "px-3.5 text-xs"
        }`}
      >
        <Download size={15} aria-hidden="true" />
        Install App
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`min-h-11 rounded-input border border-edge-strong bg-surface-2 text-ink font-semibold hover:bg-surface-3 transition-colors inline-flex items-center justify-center gap-2 ${
            compact ? "w-full px-3 text-xs" : "px-3.5 text-xs"
          }`}
        >
          <Share size={15} aria-hidden="true" />
          Install on iOS
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-card border border-edge-strong bg-surface-1 p-5 space-y-3 shadow-elevated"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-ink">
                  Install on iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close install guide"
                  className="min-w-11 min-h-11 -me-2 rounded-input text-ink-muted hover:text-ink hover:bg-surface-2 flex items-center justify-center"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
              <p className="text-xs text-ink-muted leading-relaxed">
                1. Tap the <strong className="text-ink">Share</strong> button in
                Safari.
                <br />
                2. Select{" "}
                <strong className="text-ink">Add to Home Screen</strong> for
                offline access and background notifications.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="min-h-11 w-full rounded-input bg-brand text-brand-ink text-xs font-bold hover:bg-brand-hover transition-colors"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
