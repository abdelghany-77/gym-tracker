import { useEffect, useRef, useState } from "react";
import { Play, Pause, RotateCcw, Film, WifiOff } from "lucide-react";

const SPEEDS = [0.5, 0.75, 1, 1.5];

/**
 * Calm, accessible continuous 3D movement video player for exercise loops.
 * Theme-token aware (dark & light mode), respects prefers-reduced-motion,
 * and gracefully falls back to the 3D WebP poster when offline.
 */
export default function ExerciseVideoPlayer({
  src,
  poster,
  exerciseName,
  attribution,
  license,
  durationSec,
  compact = false,
  bgClass = "bg-[#f4f4f1]",
  className = "",
}) {
  const videoRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(durationSec || 0);
  const [failed, setFailed] = useState(false);
  const [prevSrc, setPrevSrc] = useState(src);
  const [reducedMotion, setReducedMotion] = useState(() => {
    if (typeof window === "undefined" || !window.matchMedia) return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });

  if (src !== prevSrc) {
    setPrevSrc(src);
    setFailed(false);
    setCurrentTime(0);
    setSpeed(1);
    setDuration(durationSec || 0);
  }

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (e) => setReducedMotion(e.matches);
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    el.playbackRate = 1;
    if (!reducedMotion) {
      const playPromise = el.play?.();
      if (playPromise && typeof playPromise.then === "function") {
        playPromise
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false));
      }
    } else {
      el.pause?.();
    }
  }, [src, reducedMotion]);

  const togglePlay = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      const p = el.play?.();
      if (p && typeof p.then === "function") {
        p.then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
      } else {
        setIsPlaying(true);
      }
    } else {
      el.pause?.();
      setIsPlaying(false);
    }
  };

  const handleRestart = () => {
    const el = videoRef.current;
    if (!el) return;
    el.currentTime = 0;
    setCurrentTime(0);
    if (el.paused) {
      const p = el.play?.();
      if (p && typeof p.then === "function") {
        p.then(() => setIsPlaying(true)).catch(() => {});
      }
    }
  };

  const handleSpeedChange = (nextSpeed) => {
    setSpeed(nextSpeed);
    if (videoRef.current) {
      videoRef.current.playbackRate = nextSpeed;
    }
  };

  const cycleSpeed = () => {
    const idx = SPEEDS.indexOf(speed);
    const next = SPEEDS[(idx + 1) % SPEEDS.length];
    handleSpeedChange(next);
  };

  const handleScrub = (e) => {
    const next = Number(e.target.value);
    setCurrentTime(next);
    if (videoRef.current) {
      videoRef.current.currentTime = next;
    }
  };

  // Graceful offline / failed video fallback — show 3D poster when available
  if (!src || failed) {
    if (poster) {
      return (
        <div
          className={`relative overflow-hidden rounded-xl border border-edge bg-surface-2 flex items-center justify-center ${
            compact ? "h-full w-full" : "aspect-[4/3] w-full"
          } ${className}`}
        >
          <img
            src={poster}
            alt={`${exerciseName} 3D movement preview`}
            className="h-full w-full object-contain"
            loading="eager"
          />
          <span className="absolute bottom-2 start-2 inline-flex items-center gap-1 rounded-chip border border-edge-strong bg-surface-1/90 px-2.5 py-1 text-[10px] font-semibold text-ink-muted backdrop-blur-sm">
            <WifiOff size={11} aria-hidden="true" />
            3D preview offline
          </span>
        </div>
      );
    }

    return (
      <div
        className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border border-edge bg-base p-4 text-center text-ink-muted ${className}`}
      >
        <Film size={20} aria-hidden="true" />
        <span className="text-[11px] font-medium">
          Movement video unavailable offline
        </span>
      </div>
    );
  }

  if (compact) {
    return (
      <div
        className={`relative h-full w-full overflow-hidden ${bgClass} ${className}`}
      >
        <video
          ref={videoRef}
          data-testid="exercise-motion-video"
          src={src}
          poster={poster}
          loop
          muted
          playsInline
          preload="metadata"
          aria-label={`${exerciseName} 3D movement demonstration video`}
          className="h-full w-full object-contain cursor-pointer"
          onClick={togglePlay}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onLoadedMetadata={(e) => {
            if (Number.isFinite(e.currentTarget.duration)) {
              setDuration(e.currentTarget.duration);
            }
          }}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onError={() => setFailed(true)}
        />

        <div className="absolute bottom-2 end-2 flex items-center gap-1">
          <button
            type="button"
            onClick={cycleSpeed}
            aria-label={`Playback speed ${speed}x, tap to change`}
            className="flex h-7 min-w-8 items-center justify-center rounded-full border border-black/15 bg-black/65 px-2 text-[11px] font-bold text-white hover:bg-black/80 transition-colors tabular-nums backdrop-blur-sm"
          >
            {speed}x
          </button>
          <button
            type="button"
            onClick={togglePlay}
            aria-label={
              isPlaying ? "Pause movement video" : "Play movement video"
            }
            className="flex h-7 w-7 items-center justify-center rounded-full border border-black/15 bg-black/65 text-white hover:bg-black/80 transition-colors backdrop-blur-sm"
          >
            {isPlaying ? <Pause size={12} /> : <Play size={12} />}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`overflow-hidden rounded-2xl border border-edge bg-surface-2 ${className}`}
    >
      <div className="relative aspect-[16/10] sm:aspect-[4/3] w-full bg-base flex items-center justify-center overflow-hidden">
        <video
          ref={videoRef}
          data-testid="exercise-motion-video"
          src={src}
          poster={poster}
          loop
          muted
          playsInline
          preload="metadata"
          aria-label={`${exerciseName} 3D movement demonstration video`}
          className="h-full w-full object-contain cursor-pointer"
          onClick={togglePlay}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onLoadedMetadata={(e) => {
            if (Number.isFinite(e.currentTarget.duration)) {
              setDuration(e.currentTarget.duration);
            }
          }}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onError={() => setFailed(true)}
        />
      </div>

      {/* Controls bar (44px accessible touch targets) */}
      <div className="border-t border-edge bg-surface-1 px-3 py-2.5 space-y-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={togglePlay}
            aria-label={
              isPlaying ? "Pause movement video" : "Play movement video"
            }
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-edge-strong bg-surface-2 text-ink hover:bg-surface-3 transition-colors"
          >
            {isPlaying ? <Pause size={16} /> : <Play size={16} />}
          </button>

          <button
            type="button"
            onClick={handleRestart}
            aria-label="Restart movement loop"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-edge bg-surface-2/70 text-ink-muted hover:bg-surface-3 hover:text-ink transition-colors"
          >
            <RotateCcw size={15} />
          </button>

          <input
            type="range"
            min={0}
            max={duration || 4.5}
            step={0.05}
            value={Math.min(currentTime, duration || 4.5)}
            onChange={handleScrub}
            aria-label="Scrub movement timeline"
            className="h-2 flex-1 cursor-pointer accent-brand"
          />

          <span className="w-12 shrink-0 text-end font-mono text-[11px] text-ink-muted tabular-nums">
            {currentTime.toFixed(1)}s
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-muted">
          <div
            className="inline-flex items-center gap-1 rounded-lg bg-surface-2 p-0.5 border border-edge"
            role="group"
            aria-label="Playback speed"
          >
            {SPEEDS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => handleSpeedChange(s)}
                aria-pressed={speed === s}
                className={`min-h-7 rounded-md px-2 text-[11px] font-semibold tabular-nums transition-colors ${
                  speed === s
                    ? "bg-brand text-brand-ink"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                {s}x
              </button>
            ))}
          </div>

          {(attribution || license) && (
            <span className="truncate text-[10px] text-ink-subtle">
              {attribution || license}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
