import { useState, useEffect, useRef, useCallback } from "react";
import {
  X,
  Play,
  Pause,
  RotateCcw,
  Plus,
  Minus,
  Settings,
  Timer,
} from "lucide-react";
import useWorkoutStore from "../store/workoutStore";
import { playTone } from "../utils/audioUtil";
import {
  showLocalNotification,
  scheduleDelayedNotification,
  cancelDelayedNotification,
} from "../utils/notificationService";
import {
  isNative,
  scheduleRestNotification,
  cancelRestNotification,
} from "../utils/nativeBridge";
import { haptics } from "../utils/haptics";

const RADIUS = 32;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const PRESETS = [30, 45, 60, 90, 120, 180];
const WARMUP_REST_SECONDS = 45;

const notifyRestComplete = async () => {
  if (isNative()) {
    await cancelRestNotification();
    return;
  }
  await cancelDelayedNotification("rest-complete");
  await showLocalNotification({
    title: "Rest complete",
    body: "Time for your next set!",
    tag: "rest-complete",
    url: "#/workout/active",
  });
};

export default function RestTimer({ inline = false }) {
  const [isOpen, setIsOpen] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const [totalTime, setTotalTime] = useState(60);
  const [isRunning, setIsRunning] = useState(false);
  const [showPresets, setShowPresets] = useState(false);

  const activeWorkout = useWorkoutStore((s) => s.activeWorkout);
  const restTimerTrigger = useWorkoutStore((s) => s.restTimerTrigger);
  const exerciseRestTimes = useWorkoutStore((s) => s.exerciseRestTimes);
  const setExerciseRestTime = useWorkoutStore((s) => s.setExerciseRestTime);
  const restTimerExerciseId = useWorkoutStore((s) => s.restTimerExerciseId);
  const restTimerSetType = useWorkoutStore((s) => s.restTimerSetType);
  const getRestTimeForExercise = useWorkoutStore(
    (s) => s.getRestTimeForExercise,
  );
  const previousTriggerRef = useRef(restTimerTrigger);
  const inlineContainerRef = useRef(null);
  const [deadline, setDeadline] = useState(null);

  useEffect(() => {
    if (inline && isOpen && inlineContainerRef.current?.scrollIntoView) {
      inlineContainerRef.current.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    }
  }, [inline, isOpen]);

  useEffect(() => {
    if (activeWorkout && restTimerTrigger > previousTriggerRef.current) {
      const type = restTimerSetType || "N";
      const defaultDuration =
        type === "W"
          ? WARMUP_REST_SECONDS
          : getRestTimeForExercise(restTimerExerciseId);
      const restDuration =
        exerciseRestTimes[restTimerExerciseId] || defaultDuration;
      const timerId = setTimeout(() => {
        previousTriggerRef.current = restTimerTrigger;
        setDeadline(Date.now() + restDuration * 1000);
        setTotalTime(restDuration);
        setIsOpen(true);
        setTimeLeft(restDuration);
        setIsRunning(true);
      }, 0);
      return () => clearTimeout(timerId);
    }
  }, [
    restTimerTrigger,
    restTimerExerciseId,
    restTimerSetType,
    activeWorkout,
    exerciseRestTimes,
    getRestTimeForExercise,
  ]);

  const playBeep = useCallback(() => {
    playTone(880, 0, 0.28, 0.12);
    playTone(440, 0.28, 0.32, 0.1);
  }, []);

  useEffect(() => {
    if (!isRunning || deadline === null || !activeWorkout) return;
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setTimeLeft(remaining);
      if (remaining === 0) {
        setIsRunning(false);
        haptics.warning();
        playBeep();
        notifyRestComplete();
      }
    };
    const intervalId = setInterval(tick, 1000);
    const onVisible = () => {
      if (document.visibilityState === "visible") tick();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(intervalId);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [isRunning, deadline, activeWorkout, playBeep]);

  useEffect(() => {
    if (!isRunning || deadline === null) return undefined;
    const delayMs = deadline - Date.now();
    if (delayMs <= 0) return undefined;

    if (isNative()) {
      void scheduleRestNotification(deadline);
      return () => {
        void cancelRestNotification();
      };
    }

    void scheduleDelayedNotification({
      title: "Rest complete",
      body: "Time for your next set!",
      delayMs,
      tag: "rest-complete",
      url: "#/workout/active",
    });
    return () => {
      void cancelDelayedNotification("rest-complete");
    };
  }, [isRunning, deadline]);

  const toggleRunning = () => {
    if (isRunning) {
      setTimeLeft(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
      setIsRunning(false);
    } else {
      const remaining = timeLeft || totalTime;
      setTimeLeft(remaining);
      setDeadline(Date.now() + remaining * 1000);
      setIsRunning(true);
    }
  };

  const adjustTime = (delta) => {
    const newTotal = Math.max(10, totalTime + delta);
    setTotalTime(newTotal);
    if (isRunning) {
      const newDeadline = deadline + delta * 1000;
      setDeadline(newDeadline);
      setTimeLeft(Math.max(0, Math.ceil((newDeadline - Date.now()) / 1000)));
    } else {
      setTimeLeft(newTotal);
    }
  };

  const selectPreset = (seconds) => {
    setTotalTime(seconds);
    setTimeLeft(seconds);
    setIsRunning(false);
    if (restTimerExerciseId) setExerciseRestTime(restTimerExerciseId, seconds);
    setShowPresets(false);
  };

  const progress = totalTime > 0 ? timeLeft / totalTime : 0;
  const dashOffset = CIRCUMFERENCE * (1 - progress);

  const getStrokeColor = () => {
    if (timeLeft === 0) return "stroke-success";
    if (timeLeft < 10) return "stroke-highlight";
    return "stroke-brand";
  };

  const getTextColor = () => {
    if (timeLeft === 0) return "text-success-text";
    if (timeLeft < 10) return "text-highlight-text";
    return "text-ink";
  };

  if (!activeWorkout) return null;

  // ═══ INLINE MODE ═══
  if (inline) {
    if (!isOpen && !isRunning) {
      return (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="w-full min-h-12 flex items-center gap-3 px-4 py-2.5 rounded-card bg-surface-1 border border-edge hover:border-edge-strong transition-colors active:scale-[0.99]"
          aria-label="Open rest timer"
        >
          <div className="w-9 h-9 rounded-input bg-brand/12 flex items-center justify-center shrink-0">
            <Timer size={16} className="text-brand" aria-hidden="true" />
          </div>
          <div className="flex-1 text-start flex items-center gap-2 min-w-0">
            <p className="text-xs text-ink font-bold">Rest Timer</p>
            <span className="text-xs text-ink-subtle truncate">
              · Tap to start
            </span>
          </div>
          <span className="text-sm text-ink tabular-nums font-bold">
            {totalTime}s
          </span>
        </button>
      );
    }

    return (
      <div
        ref={inlineContainerRef}
        className="w-full bg-surface-1 border border-edge rounded-card overflow-hidden animate-fadeIn scroll-mb-24"
      >
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-edge">
          <div className="flex items-center gap-2">
            <Timer size={14} className="text-brand" aria-hidden="true" />
            <span className="type-label text-ink-muted">Rest Timer</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setIsOpen(false);
              setIsRunning(false);
              setTimeLeft(0);
            }}
            className="w-9 h-9 flex items-center justify-center rounded-input text-ink-muted hover:text-ink hover:bg-surface-2 transition-colors"
            aria-label="Close rest timer"
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center gap-4 p-4">
          <div className="relative w-20 h-20 flex items-center justify-center shrink-0">
            <svg className="absolute inset-0 w-full h-full -rotate-90">
              <circle
                cx="50%"
                cy="50%"
                r={RADIUS}
                className="stroke-surface-3"
                strokeWidth="5"
                fill="none"
              />
              <circle
                cx="50%"
                cy="50%"
                r={RADIUS}
                className={`transition-all duration-1000 ease-linear ${getStrokeColor()}`}
                strokeWidth="5"
                fill="none"
                strokeLinecap="round"
                strokeDasharray={CIRCUMFERENCE}
                strokeDashoffset={dashOffset}
              />
            </svg>
            <div
              className="relative z-10 text-center"
              role="timer"
              aria-live="assertive"
              aria-atomic="true"
            >
              <span
                className={`text-2xl font-extrabold tabular-nums block leading-none ${getTextColor()}`}
              >
                {timeLeft}
              </span>
              <span className="text-[10px] text-ink-subtle font-semibold uppercase">
                sec
              </span>
            </div>
          </div>

          <div className="flex-1 flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleRunning}
                className={`flex-1 min-h-11 rounded-input flex items-center justify-center gap-2 transition-all active:scale-[0.98] text-sm font-bold ${
                  isRunning
                    ? "bg-warning/15 text-warning border border-warning/35"
                    : "bg-brand text-brand-ink hover:bg-brand-hover"
                }`}
                aria-label={isRunning ? "Pause" : "Start"}
              >
                {isRunning ? (
                  <>
                    <Pause size={15} fill="currentColor" aria-hidden="true" />{" "}
                    Pause
                  </>
                ) : (
                  <>
                    <Play size={15} fill="currentColor" aria-hidden="true" />{" "}
                    {timeLeft === 0 ? "Start" : "Resume"}
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsRunning(false);
                  setTimeLeft(totalTime);
                }}
                className="min-w-11 min-h-11 rounded-input bg-surface-2 text-ink-muted flex items-center justify-center transition-colors hover:text-ink border border-edge"
                aria-label="Reset"
              >
                <RotateCcw size={15} aria-hidden="true" />
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => adjustTime(-15)}
                className="flex-1 min-h-9 rounded-input bg-surface-2 flex items-center justify-center text-ink-muted text-xs font-semibold gap-1 border border-edge hover:text-ink transition-colors"
              >
                <Minus size={12} aria-hidden="true" /> 15s
              </button>
              <button
                type="button"
                onClick={() => adjustTime(15)}
                className="flex-1 min-h-9 rounded-input bg-surface-2 flex items-center justify-center text-ink-muted text-xs font-semibold gap-1 border border-edge hover:text-ink transition-colors"
              >
                <Plus size={12} aria-hidden="true" /> 15s
              </button>
              <button
                type="button"
                onClick={() => setShowPresets(!showPresets)}
                className="min-w-9 min-h-9 rounded-input bg-surface-2 flex items-center justify-center text-ink-muted border border-edge hover:text-ink transition-colors"
                aria-label="Presets"
              >
                <Settings size={14} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {showPresets && (
          <div className="px-4 pb-3 pt-2 border-t border-edge">
            <div className="flex flex-wrap gap-1.5 justify-center">
              {PRESETS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => selectPreset(s)}
                  className={`min-h-9 px-3 rounded-chip text-xs font-bold transition-colors ${
                    totalTime === s
                      ? "bg-brand text-brand-ink"
                      : "bg-surface-2 text-ink-muted hover:text-ink"
                  }`}
                >
                  {s >= 60 ? `${s / 60}m` : `${s}s`}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ═══ ULTRA-COMPACT FLOATING PILL → SLEEK MINI DOCK ═══
  if (!isOpen) {
    return (
      <div
        className="fixed end-3 z-40 lg:bottom-6 lg:end-6"
        style={{
          bottom: "calc(4.5rem + env(safe-area-inset-bottom, 0px))",
        }}
      >
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className={`min-h-10 rounded-full border px-3.5 flex items-center gap-1.5 shadow-elevated backdrop-blur-xl transition-all duration-150 active:scale-[0.97] ${
            isRunning
              ? "bg-brand text-brand-ink border-brand font-extrabold"
              : "bg-surface-1/95 text-ink border-edge-strong hover:border-brand/50 font-semibold"
          }`}
          aria-label={
            isRunning
              ? `Rest timer: ${timeLeft} seconds left`
              : "Open rest timer"
          }
        >
          <Timer
            size={14}
            className={isRunning ? "text-brand-ink" : "text-brand"}
            aria-hidden="true"
          />
          <span className="text-xs tabular-nums">
            {isRunning ? `${timeLeft}s` : `${totalTime}s`}
          </span>
        </button>
      </div>
    );
  }

  const miniRadius = 15;
  const miniCircumference = 2 * Math.PI * miniRadius;
  const miniDashOffset = miniCircumference * (1 - progress);

  return (
    <div
      className="fixed inset-x-0 z-40 flex justify-center pointer-events-none px-3 pb-1.5 lg:bottom-4"
      style={{
        bottom: "calc(4.15rem + env(safe-area-inset-bottom, 0px))",
      }}
    >
      <div className="w-full max-w-[420px] overflow-hidden rounded-2xl border border-edge-strong bg-surface-1/95 backdrop-blur-2xl shadow-elevated pointer-events-auto animate-slideUp">
        {/* 2px linear top countdown track */}
        <div className="h-0.5 w-full bg-surface-3">
          <div
            className={`h-full transition-[width] duration-1000 ease-linear ${
              timeLeft < 10 && timeLeft > 0 ? "bg-highlight" : "bg-brand"
            }`}
            style={{ width: `${Math.max(0, Math.min(100, progress * 100))}%` }}
          />
        </div>

        {/* Single ultra-compact horizontal dock (~56px tall) */}
        <div className="flex items-center justify-between gap-2 px-2.5 py-2">
          {/* Mini ring + live countdown */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="relative flex h-9 w-9 items-center justify-center shrink-0">
              <svg className="absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 36 36">
                <circle
                  cx="18"
                  cy="18"
                  r={miniRadius}
                  className="stroke-surface-3"
                  strokeWidth="3"
                  fill="none"
                />
                <circle
                  cx="18"
                  cy="18"
                  r={miniRadius}
                  className={`transition-all duration-1000 ease-linear ${getStrokeColor()}`}
                  strokeWidth="3"
                  fill="none"
                  strokeLinecap="round"
                  strokeDasharray={miniCircumference}
                  strokeDashoffset={miniDashOffset}
                />
              </svg>
              <Timer
                size={13}
                className={isRunning ? "text-brand" : "text-ink-muted"}
                aria-hidden="true"
              />
            </div>

            <div
              role="timer"
              aria-live="assertive"
              aria-atomic="true"
              className={`min-w-[2.4rem] text-lg font-extrabold leading-none tabular-nums ${getTextColor()}`}
            >
              {timeLeft}
              <span className="sr-only">Seconds</span>
            </div>
          </div>

          {/* Compact -15 / +15 / presets */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => adjustTime(-15)}
              aria-label="Subtract 15 seconds"
              className="flex h-8 items-center justify-center rounded-lg border border-edge bg-surface-2 px-2 text-[11px] font-bold text-ink-muted hover:text-ink hover:bg-surface-3 active:scale-[0.95] transition-all tabular-nums"
            >
              -15
            </button>
            <button
              type="button"
              onClick={() => adjustTime(15)}
              aria-label="Add 15 seconds"
              className="flex h-8 items-center justify-center rounded-lg border border-edge bg-surface-2 px-2 text-[11px] font-bold text-ink-muted hover:text-ink hover:bg-surface-3 active:scale-[0.95] transition-all tabular-nums"
            >
              +15
            </button>
            <button
              type="button"
              onClick={() => setShowPresets((v) => !v)}
              aria-label="Rest time presets"
              aria-pressed={showPresets}
              className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
                showPresets
                  ? "border-brand/40 bg-brand/12 text-brand"
                  : "border-edge bg-surface-2 text-ink-muted hover:text-ink"
              }`}
            >
              <Settings size={13} aria-hidden="true" />
            </button>
          </div>

          {/* Play/Pause, Reset, Minimize */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={toggleRunning}
              aria-label={isRunning ? "Pause" : "Start"}
              className={`flex h-9 w-9 items-center justify-center rounded-xl transition-all active:scale-[0.95] ${
                isRunning
                  ? "bg-warning/15 text-warning border border-warning/40"
                  : "bg-brand text-brand-ink hover:bg-brand-hover"
              }`}
            >
              {isRunning ? (
                <Pause size={16} fill="currentColor" aria-hidden="true" />
              ) : (
                <Play size={16} fill="currentColor" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setIsRunning(false);
                setTimeLeft(totalTime);
              }}
              aria-label="Reset"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:text-ink hover:bg-surface-2 transition-colors"
            >
              <RotateCcw size={14} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Minimize rest timer"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:text-ink hover:bg-surface-2 transition-colors"
            >
              <X size={15} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Slim inline preset strip (only when toggled) */}
        {showPresets && (
          <div className="flex items-center justify-between gap-1 border-t border-edge bg-surface-2/50 px-2.5 py-1.5">
            {PRESETS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => selectPreset(s)}
                className={`flex-1 min-h-7 rounded-lg text-[11px] font-bold tabular-nums transition-colors ${
                  totalTime === s
                    ? "bg-brand text-brand-ink"
                    : "text-ink-muted hover:text-ink hover:bg-surface-3"
                }`}
              >
                {s >= 60 ? `${s / 60}m` : `${s}s`}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
