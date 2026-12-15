import { useState, useEffect } from "react";
import { WifiOff, X } from "lucide-react";

export default function OfflineIndicator() {
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const handleOffline = () => {
      setIsOffline(true);
      setDismissed(false);
    };
    const handleOnline = () => setIsOffline(false);

    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);
    return () => {
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
    };
  }, []);

  if (!isOffline || dismissed) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-0 inset-x-0 z-[90] animate-slideDown"
    >
      <div className="bg-surface-2/95 backdrop-blur-md border-b border-warning/35 px-4 py-1.5 flex items-center justify-between gap-2 max-w-[480px] lg:max-w-5xl mx-auto">
        <div className="flex items-center gap-2 min-w-0">
          <WifiOff size={15} className="text-warning shrink-0" aria-hidden="true" />
          <p className="text-xs text-ink font-medium truncate">
            Offline mode — workouts save locally
          </p>
        </div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="min-h-11 min-w-11 -me-2 inline-flex items-center justify-center rounded-input text-ink-muted hover:text-ink transition-colors shrink-0"
          aria-label="Dismiss offline notice"
        >
          <X size={15} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
