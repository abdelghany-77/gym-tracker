import { Trophy } from "lucide-react";
import useWorkoutStore from "../store/workoutStore";

/**
 * Calm, athletic PR celebration (replaces particle confetti spam).
 * Shows a subtle highlight flash + crisp NEW PR badge respecting prefers-reduced-motion.
 */
export default function Confetti() {
  const show = useWorkoutStore((s) => s.showConfetti);

  if (!show) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-4 z-[200] flex justify-center px-4"
    >
      <div className="animate-prFlash inline-flex items-center gap-2.5 rounded-chip border border-highlight/50 bg-surface-2/95 px-4 py-2.5 shadow-elevated backdrop-blur-xl">
        <span className="flex h-7 w-7 items-center justify-center rounded-chip bg-highlight text-white">
          <Trophy size={14} aria-hidden="true" />
        </span>
        <div className="text-start">
          <span className="block text-[11px] font-bold uppercase tracking-[0.06em] text-highlight">
            New Personal Record
          </span>
          <span className="block text-xs font-semibold text-ink">
            Strength milestone logged
          </span>
        </div>
      </div>
    </div>
  );
}
