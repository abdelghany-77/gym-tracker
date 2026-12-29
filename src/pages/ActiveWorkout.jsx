import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  X,
  Clock,
  Dumbbell,
  Flag,
  ChevronDown,
  ChevronRight,
  Layers,
  Droplets,
  CheckCircle2,
  Plus,
  ArrowUp,
  ArrowDown,
  Trash2,
  ListOrdered,
  Search,
} from "lucide-react";
import useWorkoutStore from "../store/workoutStore";
import ExerciseCard from "../components/ExerciseCard";
import RestTimer from "../components/RestTimer";
import AngleCoverageBadge from "../components/AngleCoverageBadge";
import SwapExerciseModal from "../components/SwapExerciseModal";
import Modal, { ConfirmDialog } from "../components/Modal";
import WorkoutReceiptModal from "../components/WorkoutReceiptModal";
import ExerciseImage from "../components/ExerciseImage";
import {
  getUnifiedExercises,
  normalizeSearchText,
  buildExerciseSearchText,
} from "../data/exerciseCatalog";
import { primeAudio, playHydrationChime } from "../utils/audioUtil";
import {
  isNative,
  keepAwake,
  allowSleep,
  scheduleHydrationNotifications,
  cancelHydrationNotifications,
} from "../utils/nativeBridge";
import {
  getNotificationPermission,
  requestNotificationPermission,
} from "../utils/notificationService";
import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { Button, EmptyState, IconButton } from "../components/ui";
import { formatVolume, useWeightUnit } from "../utils/uiPreferences";

const HYDRATION_PRESETS = [0, 10, 15, 20, 30];

export default function ActiveWorkout() {
  const navigate = useNavigate();
  const [unit] = useWeightUnit();
  const activeWorkout = useWorkoutStore((s) => s.activeWorkout);
  const finishWorkout = useWorkoutStore((s) => s.finishWorkout);
  const cancelWorkout = useWorkoutStore((s) => s.cancelWorkout);
  const exercises = useWorkoutStore((s) => s.exercises);
  const favoriteExercises = useWorkoutStore((s) => s.favoriteExercises || []);
  const getExerciseById = useWorkoutStore((s) => s.getExerciseById);
  const personalRecords = useWorkoutStore((s) => s.personalRecords);
  const hydrationIntervalMinutes = useWorkoutStore(
    (s) => s.hydrationIntervalMinutes,
  );
  const setHydrationInterval = useWorkoutStore((s) => s.setHydrationInterval);
  const reorderExerciseInWorkout = useWorkoutStore(
    (s) => s.reorderExerciseInWorkout,
  );
  const addExerciseToWorkout = useWorkoutStore((s) => s.addExerciseToWorkout);
  const removeExerciseFromWorkout = useWorkoutStore(
    (s) => s.removeExerciseFromWorkout,
  );

  const [showConfirmFinish, setShowConfirmFinish] = useState(false);
  const [showConfirmCancel, setShowConfirmCancel] = useState(false);
  const [showCoverage, setShowCoverage] = useState(false);
  const [showSessionPlan, setShowSessionPlan] = useState(false);
  const [addSearch, setAddSearch] = useState("");
  const [addMuscleFilter, setAddMuscleFilter] = useState("All");
  const [addFavOnly, setAddFavOnly] = useState(false);
  const [completedSession, setCompletedSession] = useState(null);
  const [previousPRsSnapshot, setPreviousPRsSnapshot] = useState({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [swapTargetAngle, setSwapTargetAngle] = useState(null);
  const [showAngleSwapModal, setShowAngleSwapModal] = useState(false);
  const [showHydrationMenu, setShowHydrationMenu] = useState(false);
  const [advanceNotice, setAdvanceNotice] = useState(false);
  const [hydrationToast, setHydrationToast] = useState(false);
  const [customHydration, setCustomHydration] = useState("");
  const timerRef = useRef(null);
  const advanceTimeoutRef = useRef(null);
  const nextHydrationAtRef = useRef(null);

  useEffect(() => {
    if (!activeWorkout) return;
    const start = new Date(activeWorkout.startedAt).getTime();
    const tick = () => {
      setElapsed(Math.max(0, Math.floor((Date.now() - start) / 1000)));
    };
    tick();
    timerRef.current = setInterval(tick, 1000);
    return () => clearInterval(timerRef.current);
  }, [activeWorkout]);

  const totalExercises = activeWorkout?.exercises?.length || 0;

  const goNextExercise = useCallback(() => {
    setCurrentIndex((index) => Math.min(index + 1, totalExercises - 1));
  }, [totalExercises]);

  const handleAllSetsComplete = useCallback(() => {
    if (totalExercises < 2) return;
    if (currentIndex >= totalExercises - 1) return;
    setAdvanceNotice(true);
    clearTimeout(advanceTimeoutRef.current);
    advanceTimeoutRef.current = setTimeout(() => {
      setAdvanceNotice(false);
      goNextExercise();
    }, 1600);
  }, [currentIndex, totalExercises, goNextExercise]);

  useEffect(() => {
    return () => clearTimeout(advanceTimeoutRef.current);
  }, []);

  useEffect(() => {
    primeAudio();
  }, []);

  useEffect(() => {
    if (!activeWorkout) return undefined;
    void keepAwake();
    return () => {
      void allowSleep();
    };
  }, [activeWorkout]);

  useEffect(() => {
    if (!activeWorkout || !isNative()) return;
    void (async () => {
      try {
        const permission = await getNotificationPermission();
        if (permission === "default") await requestNotificationPermission();
      } catch {
        /* surfaced later */
      }
    })();
  }, [activeWorkout]);

  const dismissAdvanceNotice = useCallback(() => {
    clearTimeout(advanceTimeoutRef.current);
    setAdvanceNotice(false);
  }, []);

  useEffect(() => {
    if (!activeWorkout || !hydrationIntervalMinutes) {
      nextHydrationAtRef.current = null;
      return undefined;
    }
    if (
      nextHydrationAtRef.current === null ||
      nextHydrationAtRef.current < Date.now()
    ) {
      nextHydrationAtRef.current =
        Date.now() + hydrationIntervalMinutes * 60_000;
    }
    const check = () => {
      if (Date.now() >= nextHydrationAtRef.current) {
        nextHydrationAtRef.current =
          Date.now() + hydrationIntervalMinutes * 60_000;
        setHydrationToast(true);
        playHydrationChime();
        try {
          navigator.vibrate?.([80, 60, 80]);
        } catch {
          /* unsupported */
        }
        setTimeout(() => setHydrationToast(false), 5000);
      }
    };
    const interval = setInterval(check, 10_000);
    const onVisible = () => {
      if (document.visibilityState === "visible") check();
    };
    document.addEventListener("visibilitychange", onVisible);
    check();
    void scheduleHydrationNotifications(hydrationIntervalMinutes);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
      void cancelHydrationNotifications();
    };
  }, [activeWorkout, hydrationIntervalMinutes]);

  const progress = useMemo(() => {
    const activeExList = activeWorkout?.exercises || [];
    if (!activeWorkout)
      return { totalSets: 0, doneSets: 0, percent: 0, workingVolume: 0 };
    const totalSets = activeExList.reduce(
      (acc, e) => acc + (e.sets || []).length,
      0,
    );
    const doneSets = activeExList.reduce(
      (acc, e) => acc + (e.sets || []).filter((s) => s.done).length,
      0,
    );
    const workingVolume = activeExList.reduce(
      (acc, e) =>
        acc +
        (e.sets || []).reduce((sAcc, s) => {
          if (!s.done || s.type === "W") return sAcc;
          return sAcc + (Number(s.weight) || 0) * (Number(s.reps) || 0);
        }, 0),
      0,
    );
    return {
      totalSets,
      doneSets,
      workingVolume: Math.round(workingVolume),
      percent: totalSets > 0 ? Math.round((doneSets / totalSets) * 100) : 0,
    };
  }, [activeWorkout]);

  const unifiedCatalog = useMemo(
    () => (showSessionPlan ? getUnifiedExercises(exercises) : []),
    [showSessionPlan, exercises],
  );

  const filteredAddCandidates = useMemo(() => {
    if (!showSessionPlan) return [];
    const words = normalizeSearchText(addSearch).split(/\s+/).filter(Boolean);
    const favSet = new Set(favoriteExercises);
    return unifiedCatalog
      .filter((ex) => {
        if (addFavOnly && !favSet.has(ex.id)) return false;
        if (
          addMuscleFilter !== "All" &&
          ex.muscle !== addMuscleFilter &&
          !(ex.anatomicalPrimary || []).includes(addMuscleFilter)
        ) {
          return false;
        }
        if (words.length > 0) {
          const hay = buildExerciseSearchText(ex);
          return words.every((w) => hay.includes(w));
        }
        return true;
      })
      .slice(0, 24);
  }, [
    showSessionPlan,
    unifiedCatalog,
    addSearch,
    addMuscleFilter,
    addFavOnly,
    favoriteExercises,
  ]);

  const activeWorkoutExerciseObjs = useMemo(() => {
    if (!activeWorkout?.exercises) return [];
    return activeWorkout.exercises
      .map((ex) => getExerciseById(ex.exerciseId))
      .filter(Boolean);
  }, [activeWorkout, getExerciseById]);

  const formatTime = (s) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, "0")}`;
  };

  if (!activeWorkout) {
    if (completedSession) {
      return (
        <div className="min-h-dvh bg-base">
          <WorkoutReceiptModal
            isOpen={true}
            session={completedSession}
            previousPRs={previousPRsSnapshot}
            onClose={() => {
              setCompletedSession(null);
              navigate("/", { replace: true });
            }}
          />
        </div>
      );
    }

    return (
      <div className="px-4 pt-16 max-w-md mx-auto">
        <EmptyState
          icon={Dumbbell}
          title="No active workout session."
          description="Pick a program day to start logging sets, rest timers, and progressive overload."
          action={
            <Button variant="primary" onClick={() => navigate("/workout")}>
              Start a workout →
            </Button>
          }
        />
      </div>
    );
  }

  const currentExercise = (activeWorkout.exercises || [])[currentIndex];
  const handleFinish = () => {
    setPreviousPRsSnapshot({ ...personalRecords });
    const session = finishWorkout();
    setShowConfirmFinish(false);
    setCompletedSession(session);
  };

  const handleCancel = () => {
    cancelWorkout();
    navigate("/workout", { replace: true });
  };

  const handleSelectAngleSuggestion = (angleId) => {
    setSwapTargetAngle(angleId);
    setShowAngleSwapModal(true);
  };

  return (
    <div className="max-w-6xl mx-auto min-w-0 bg-base pb-24 lg:pb-10">
      {/* ═══ COMPACT STICKY SESSION HEADER ═══ */}
      <header className="sticky top-0 z-30 bg-base/95 backdrop-blur-md border-b border-edge px-3 sm:px-5 lg:px-8 pt-2.5 pb-2 space-y-2">
        {/* Row 1: Back, Session Title + Hero Elapsed Timer, Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <IconButton
              icon={ArrowLeft}
              label="Go back"
              variant="secondary"
              size="sm"
              onClick={() => navigate("/workout")}
            />

            <div className="flex-1 min-w-0">
              <h1 className="font-display text-lg sm:text-xl font-extrabold tracking-wide text-ink truncate leading-none">
                {activeWorkout.programName || "Active Routine"}
              </h1>
              <p className="font-mono-num text-[11px] font-medium text-ink-muted truncate mt-0.5">
                {progress.doneSets}/{progress.totalSets} sets
                {progress.workingVolume > 0 && (
                  <span> · {formatVolume(progress.workingVolume, unit)}</span>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 w-full sm:w-auto justify-between sm:justify-end">
            <div
              className="flex items-center gap-1.5 rounded-[10px] border border-brand-border bg-brand-soft px-2.5 py-1.5 text-brand-text shrink-0"
              aria-label="Workout elapsed time"
            >
              <Clock size={13} aria-hidden="true" />
              <span className="font-mono-num text-sm font-bold leading-none">
                {formatTime(elapsed)}
              </span>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <IconButton
                icon={Droplets}
                label="Hydration reminder settings"
                title={`Hydration reminder: ${hydrationIntervalMinutes ? `every ${hydrationIntervalMinutes} min` : "Off"}`}
                variant="ghost"
                size="sm"
                onClick={() => setShowHydrationMenu((open) => !open)}
                className={hydrationIntervalMinutes ? "text-info-text" : ""}
              />

              <IconButton
                icon={Layers}
                label="Training coverage"
                title="Training coverage"
                variant="ghost"
                size="sm"
                onClick={() => setShowCoverage(true)}
              />

              {totalExercises > 0 && currentIndex < totalExercises - 1 && (
                <button
                  type="button"
                  onClick={() => setShowConfirmFinish(true)}
                  aria-label="Finish session early"
                  title="Finish and save workout"
                  className="min-h-9 px-3 shrink-0 rounded-[10px] bg-brand-soft border border-brand-border text-brand-text hover:bg-brand/20 transition-colors flex items-center gap-1.5 text-xs font-bold"
                >
                  <Flag size={13} aria-hidden="true" />
                  <span>Finish</span>
                </button>
              )}

              <IconButton
                icon={X}
                label="Cancel workout"
                variant="ghost"
                size="sm"
                onClick={() => setShowConfirmCancel(true)}
                className="hover:text-danger-text hover:bg-danger-soft"
              />
            </div>
          </div>
        </div>

        {/* Row 2: Exercise Switcher */}
        <div className="flex items-center gap-1.5 rounded-[11px] bg-surface-1 border border-edge p-1">
          <button
            type="button"
            onClick={() => setCurrentIndex((index) => Math.max(0, index - 1))}
            disabled={currentIndex === 0}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-2 hover:text-ink transition-colors disabled:cursor-not-allowed disabled:opacity-25"
            aria-label="Previous exercise"
          >
            <ArrowLeft size={16} aria-hidden="true" />
          </button>

          <div className="relative min-w-0 flex-1">
            <label htmlFor="workout-exercise" className="sr-only">
              Jump to exercise
            </label>
            <select
              id="workout-exercise"
              value={currentIndex}
              onChange={(event) => setCurrentIndex(Number(event.target.value))}
              disabled={!totalExercises}
              className="w-full h-9 cursor-pointer appearance-none rounded-lg border-0 bg-transparent ps-2 pe-7 text-xs font-semibold text-ink truncate"
            >
              {!totalExercises && <option value={0}>No exercises</option>}
              {(activeWorkout.exercises || []).map((entry, index) => (
                <option
                  key={`${entry.exerciseId}-${index}`}
                  value={index}
                  className="bg-surface-1 text-ink"
                >
                  {index + 1}/{totalExercises} ·{" "}
                  {getExerciseById(entry.exerciseId)?.name || "Exercise"}
                  {(entry.sets || []).length > 0 &&
                  (entry.sets || []).every((set) => set.done)
                    ? " ✓"
                    : ""}
                </option>
              ))}
            </select>
            <ChevronDown
              size={14}
              className="pointer-events-none absolute end-2 top-1/2 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowSessionPlan(true)}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-2 hover:text-ink transition-colors"
            aria-label="Manage session exercises"
            title="Reorder or add exercises"
          >
            <ListOrdered size={16} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() =>
              setCurrentIndex((index) =>
                Math.min(totalExercises - 1, index + 1),
              )
            }
            disabled={currentIndex >= totalExercises - 1}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-ink hover:bg-surface-3 transition-colors disabled:cursor-not-allowed disabled:opacity-25"
            aria-label="Next exercise"
          >
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>

        {/* Slim Session Progress Bar */}
        <div
          className="h-1.5 overflow-hidden rounded-chip bg-surface-2"
          role="progressbar"
          aria-label="Workout progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress.percent}
        >
          <div
            className={`h-full rounded-chip transition-[width] duration-250 ${
              progress.percent >= 100 ? "bg-success" : "bg-brand"
            }`}
            style={{ width: `${progress.percent}%` }}
          />
        </div>

        {/* Hydration Quick Settings */}
        {showHydrationMenu && (
          <div className="rounded-input bg-surface-1 border border-edge-strong p-3 space-y-2 animate-fadeIn">
            <p className="text-xs text-ink-muted font-medium flex items-center gap-1.5">
              <Droplets size={13} className="text-info" aria-hidden="true" />
              Hydration alert interval
            </p>
            <div className="flex items-center gap-1.5 flex-wrap">
              {HYDRATION_PRESETS.map((minutes) => (
                <button
                  key={minutes}
                  type="button"
                  onClick={() => setHydrationInterval(minutes)}
                  className={`min-h-9 px-3 rounded-chip text-xs font-semibold transition-colors border ${
                    hydrationIntervalMinutes === minutes
                      ? "bg-brand text-brand-ink border-brand"
                      : "bg-surface-2 text-ink-muted border-edge hover:text-ink"
                  }`}
                >
                  {minutes === 0 ? "Off" : `${minutes}m`}
                </button>
              ))}
              <input
                type="number"
                inputMode="numeric"
                min="5"
                max="180"
                placeholder="min"
                value={customHydration}
                onChange={(event) => setCustomHydration(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    const value = Number(customHydration);
                    if (Number.isFinite(value) && value > 0) {
                      setHydrationInterval(value);
                      setCustomHydration("");
                    }
                  }
                }}
                className="w-16 h-9 bg-surface-2 text-ink rounded-input px-2 border border-edge-strong text-xs text-center tabular-nums"
                aria-label="Custom hydration interval in minutes"
              />
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  const value = Number(customHydration);
                  if (Number.isFinite(value) && value > 0) {
                    setHydrationInterval(value);
                    setCustomHydration("");
                  }
                }}
              >
                Set
              </Button>
            </div>
          </div>
        )}
      </header>

      {/* ═══ MAIN EXECUTION AREA ═══ */}
      <div className="px-2.5 sm:px-5 lg:px-8 py-2.5 space-y-2.5">
        {advanceNotice && (
          <div className="flex items-center justify-between gap-2 p-3 rounded-card bg-brand/10 border border-brand/35 animate-fadeIn">
            <div className="flex items-center gap-2 text-xs min-w-0">
              <CheckCircle2
                size={16}
                className="text-brand shrink-0"
                aria-hidden="true"
              />
              <span className="text-ink font-bold">Exercise complete!</span>
              <span className="text-ink-muted truncate">Advancing…</span>
            </div>
            <div className="flex gap-1.5 shrink-0">
              <Button
                variant="secondary"
                size="sm"
                onClick={dismissAdvanceNotice}
              >
                Stay
              </Button>
              <Button
                variant="primary"
                size="sm"
                iconRight={ChevronRight}
                onClick={() => {
                  dismissAdvanceNotice();
                  goNextExercise();
                }}
              >
                Next
              </Button>
            </div>
          </div>
        )}

        {totalExercises === 0 && (
          <EmptyState
            icon={Dumbbell}
            title="Empty freestyle workout"
            description="Add any exercise from the 680+ 3D-animated library to start logging sets."
            action={
              <Button
                variant="primary"
                iconLeft={Plus}
                onClick={() => setShowSessionPlan(true)}
              >
                Add exercise
              </Button>
            }
          />
        )}

        {currentExercise && (
          <div key={currentExercise.exerciseId}>
            <ExerciseCard
              exerciseIndex={currentIndex}
              exerciseData={currentExercise}
              onAllSetsComplete={handleAllSetsComplete}
            />
          </div>
        )}

        {(totalExercises === 0 || currentIndex === totalExercises - 1) && (
          <div className="pt-1">
            <Button
              variant="primary"
              size="lg"
              fullWidth
              iconLeft={Flag}
              onClick={() => setShowConfirmFinish(true)}
            >
              Finish workout
            </Button>
          </div>
        )}
      </div>

      {/* ═══ FLOATING REST TIMER PILL → BOTTOM SHEET ═══ */}
      <RestTimer />

      {/* ═══ HYDRATION TOAST ═══ */}
      {hydrationToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 animate-slideUp pointer-events-none px-4"
        >
          <div className="flex items-center gap-2.5 rounded-chip bg-surface-2/95 backdrop-blur-md border border-info/40 px-4 py-2.5 shadow-elevated">
            <Droplets
              size={16}
              className="text-info shrink-0"
              aria-hidden="true"
            />
            <p className="text-xs text-ink font-semibold">
              Hydration check — take a few sips of water.
            </p>
          </div>
        </div>
      )}

      {/* ═══ SESSION PLAN SHEET ═══ */}
      <Modal
        isOpen={showSessionPlan}
        onClose={() => {
          setShowSessionPlan(false);
          setAddSearch("");
        }}
        title="Session Exercises"
        maxWidth="max-w-lg"
        position="bottom"
      >
        <div className="p-4 space-y-4">
          <div className="space-y-2">
            <p className="type-label text-ink-muted">
              Current order ({totalExercises})
            </p>
            <div className="space-y-1.5 max-h-56 overflow-y-auto pe-1">
              {(activeWorkout.exercises || []).map((entry, idx) => {
                const exObj = getExerciseById(entry.exerciseId);
                const doneSets = (entry.sets || []).filter((s) => s.done).length;
                const totalSets = (entry.sets || []).length;
                const isCurrent = idx === currentIndex;
                return (
                  <div
                    key={`${entry.exerciseId}-${idx}`}
                    className={`flex items-center gap-2 rounded-input border px-3 py-2 ${
                      isCurrent
                        ? "border-brand/50 bg-brand/10"
                        : "border-edge bg-surface-2/70"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentIndex(idx);
                        setShowSessionPlan(false);
                      }}
                      className="flex-1 min-w-0 text-start"
                    >
                      <p className="text-xs font-bold text-ink truncate">
                        {idx + 1}. {exObj?.name || entry.exerciseId}
                      </p>
                      <p className="text-[11px] text-ink-muted tabular-nums">
                        {doneSets}/{totalSets} sets
                        {exObj?.muscle ? ` · ${exObj.muscle}` : ""}
                      </p>
                    </button>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => {
                          reorderExerciseInWorkout(idx, idx - 1);
                          if (currentIndex === idx) setCurrentIndex(idx - 1);
                          else if (currentIndex === idx - 1)
                            setCurrentIndex(idx);
                        }}
                        aria-label={`Move ${exObj?.name || "exercise"} up`}
                        className="flex h-9 w-9 items-center justify-center rounded-lg border border-edge bg-surface-1 text-ink-muted hover:text-ink disabled:opacity-25"
                      >
                        <ArrowUp size={14} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === totalExercises - 1}
                        onClick={() => {
                          reorderExerciseInWorkout(idx, idx + 1);
                          if (currentIndex === idx) setCurrentIndex(idx + 1);
                          else if (currentIndex === idx + 1)
                            setCurrentIndex(idx);
                        }}
                        aria-label={`Move ${exObj?.name || "exercise"} down`}
                        className="flex h-9 w-9 items-center justify-center rounded-lg border border-edge bg-surface-1 text-ink-muted hover:text-ink disabled:opacity-25"
                      >
                        <ArrowDown size={14} aria-hidden="true" />
                      </button>
                      {totalExercises > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            removeExerciseFromWorkout(idx);
                            if (currentIndex >= totalExercises - 1) {
                              setCurrentIndex(Math.max(0, totalExercises - 2));
                            } else if (idx < currentIndex) {
                              setCurrentIndex((c) => Math.max(0, c - 1));
                            }
                          }}
                          aria-label={`Remove ${exObj?.name || "exercise"}`}
                          className="flex h-9 w-9 items-center justify-center rounded-lg border border-edge text-ink-muted hover:border-danger/40 hover:text-danger"
                        >
                          <Trash2 size={14} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="border-t border-edge pt-3 space-y-2.5">
            <p className="type-label text-ink-muted flex items-center gap-1.5">
              <Plus size={13} className="text-brand" aria-hidden="true" /> Add
              exercise from 680+ library
            </p>
            <div className="relative">
              <Search
                size={15}
                className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-subtle"
                aria-hidden="true"
              />
              <input
                type="search"
                value={addSearch}
                onChange={(e) => setAddSearch(e.target.value)}
                placeholder="Search EN / AR, muscle, or equipment..."
                aria-label="Search exercises to add"
                className="w-full min-h-11 rounded-input border border-edge-strong bg-surface-2 ps-9 pe-3 text-xs text-ink placeholder:text-ink-subtle"
              />
            </div>
            <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              {[
                "All",
                "Chest",
                "Back",
                "Shoulders",
                "Legs",
                "Glutes",
                "Arms",
                "Core",
              ].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setAddFavOnly(false);
                    setAddMuscleFilter(m);
                  }}
                  aria-pressed={!addFavOnly && addMuscleFilter === m}
                  className={`shrink-0 rounded-chip border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    !addFavOnly && addMuscleFilter === m
                      ? "border-brand bg-brand text-brand-ink"
                      : "border-edge bg-surface-2 text-ink-muted hover:text-ink"
                  }`}
                >
                  {m}
                </button>
              ))}
              {favoriteExercises.length > 0 && (
                <button
                  type="button"
                  onClick={() => setAddFavOnly((v) => !v)}
                  aria-pressed={addFavOnly}
                  className={`shrink-0 rounded-chip border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    addFavOnly
                      ? "border-warning/60 bg-warning/20 text-warning"
                      : "border-edge bg-surface-2 text-ink-muted hover:text-ink"
                  }`}
                >
                  ★ Favorites ({favoriteExercises.length})
                </button>
              )}
            </div>
            <div className="space-y-1.5 max-h-56 overflow-y-auto pe-1">
              {filteredAddCandidates.map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => {
                    addExerciseToWorkout(ex.id);
                    setCurrentIndex(totalExercises);
                    setShowSessionPlan(false);
                    setAddSearch("");
                  }}
                  className="w-full min-h-12 flex items-center gap-2.5 rounded-input border border-edge bg-surface-2/60 hover:border-brand/50 px-2.5 py-2 text-start transition-colors"
                >
                  <ExerciseImage
                    exercise={ex}
                    className="h-9 w-9 shrink-0 rounded-lg border border-edge bg-base p-0.5"
                    compact
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-ink truncate">
                      {ex.name}
                    </p>
                    <p className="text-[11px] text-ink-muted truncate">
                      {ex.muscle}
                      {ex.nameAr ? ` · ${ex.nameAr}` : ""}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-chip bg-brand/15 border border-brand/30 px-2.5 py-1 text-[11px] font-bold text-brand shrink-0">
                    <Plus size={12} aria-hidden="true" /> Add
                  </span>
                </button>
              ))}
              {filteredAddCandidates.length === 0 && (
                <p className="py-6 text-center text-xs text-ink-muted">
                  No matching exercises found.
                </p>
              )}
            </div>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={showCoverage}
        onClose={() => setShowCoverage(false)}
        title="Training coverage"
        maxWidth="max-w-lg"
      >
        <div className="p-4">
          <AngleCoverageBadge
            exercises={activeWorkoutExerciseObjs}
            programContext={
              activeWorkout.programName || activeWorkout.programId
            }
            onSelectSuggestion={(angleId) => {
              setShowCoverage(false);
              handleSelectAngleSuggestion(angleId);
            }}
            compact
          />
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={showConfirmFinish}
        onClose={() => setShowConfirmFinish(false)}
        onConfirm={handleFinish}
        title="Finish Workout?"
        description={`You've completed ${progress.doneSets} of ${progress.totalSets} sets (${progress.percent}%). Only completed sets will be saved.`}
        confirmText="Save & Finish"
        cancelText="Keep Going"
        variant="success"
      />

      <ConfirmDialog
        isOpen={showConfirmCancel}
        onClose={() => setShowConfirmCancel(false)}
        onConfirm={handleCancel}
        title="Cancel Workout?"
        description="All progress from this session will be lost. This cannot be undone."
        confirmText="Discard"
        cancelText="Go Back"
        variant="danger"
      />

      {showAngleSwapModal && currentExercise && (
        <SwapExerciseModal
          isOpen={showAngleSwapModal}
          onClose={() => {
            setShowAngleSwapModal(false);
            setSwapTargetAngle(null);
          }}
          exerciseIndex={currentIndex}
          currentExerciseId={currentExercise.exerciseId}
          filterAngle={swapTargetAngle}
        />
      )}

      {completedSession && (
        <WorkoutReceiptModal
          isOpen={Boolean(completedSession)}
          session={completedSession}
          previousPRs={previousPRsSnapshot}
          onClose={() => {
            setCompletedSession(null);
            navigate("/", { replace: true });
          }}
        />
      )}
    </div>
  );
}
