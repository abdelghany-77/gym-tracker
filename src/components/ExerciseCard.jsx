import { memo, useState, useMemo } from "react";
import {
  Check,
  Plus,
  Minus,
  Info,
  ArrowLeftRight,
  TrendingUp,
  TrendingDown,
  Copy,
  Disc3,
  StickyNote,
  Trophy,
  Flame,
} from "lucide-react";
import useWorkoutStore from "../store/workoutStore";
import ActiveExerciseMediaPanel from "./ActiveExerciseMediaPanel";
import ExerciseDetails from "./ExerciseDetails";
import SwapExerciseModal from "./SwapExerciseModal";
import PlateCalculatorModal from "./PlateCalculatorModal";
import { haptics } from "../utils/haptics";
import { enrichExercise } from "../data/exerciseCatalog";
import { Badge, Card } from "./ui";

const SET_TYPE_META = {
  W: {
    label: "W",
    nameAr: "إحماء",
    nameEn: "Warm-up",
    badge: "bg-warning/12 text-warning border-warning/35",
  },
  N: {
    label: "N",
    nameAr: "عادية",
    nameEn: "Normal",
    badge: "bg-surface-2 text-ink-muted border-edge-strong",
  },
  D: {
    label: "D",
    nameAr: "دروب سيت",
    nameEn: "Drop set",
    badge: "bg-info/12 text-info border-info/40",
  },
  F: {
    label: "F",
    nameAr: "فشل عضلي",
    nameEn: "Failure",
    badge: "bg-highlight/12 text-highlight border-highlight/40",
  },
};

const RPE_CYCLE = ["", 7, 8, 9, 10];

const SET_GRID =
  "grid grid-cols-[1.75rem_2.25rem_minmax(0,1fr)_minmax(0,1fr)_2.75rem] gap-1.5 sm:gap-2 items-center";

function ExerciseCard({ exerciseIndex, exerciseData, onAllSetsComplete }) {
  const { exerciseId, sets } = exerciseData;
  const getExerciseById = useWorkoutStore((s) => s.getExerciseById);
  const getGhostData = useWorkoutStore((s) => s.getGhostData);
  const updateSet = useWorkoutStore((s) => s.updateSet);
  const toggleSetDone = useWorkoutStore((s) => s.toggleSetDone);
  const cycleSetType = useWorkoutStore((s) => s.cycleSetType);
  const addSet = useWorkoutStore((s) => s.addSet);
  const addWarmupSets = useWorkoutStore((s) => s.addWarmupSets);
  const removeSet = useWorkoutStore((s) => s.removeSet);
  const history = useWorkoutStore((s) => s.history);
  const exercises = useWorkoutStore((s) => s.exercises);
  const personalRecord = useWorkoutStore(
    (s) => Number(s.personalRecords?.[exerciseId]) || 0,
  );
  const savedNote = useWorkoutStore((s) => s.exerciseNotes?.[exerciseId] || "");
  const setExerciseNote = useWorkoutStore((s) => s.setExerciseNote);

  const [showSwap, setShowSwap] = useState(false);
  const [showTechniqueModal, setShowTechniqueModal] = useState(false);
  const [showPlateCalc, setShowPlateCalc] = useState(false);
  const [showNoteEditor, setShowNoteEditor] = useState(false);

  const exercise = useMemo(() => {
    const raw =
      exercises.find((item) => item.id === exerciseId) ||
      getExerciseById(exerciseId);
    return raw ? enrichExercise(raw) : null;
  }, [getExerciseById, exerciseId, exercises]);

  const ghostData = useMemo(() => {
    if (!history.length) return null;
    const ghost = getGhostData(exerciseId);
    if (!ghost) return null;
    const workingSets = ghost.sets.filter((s) => s.type !== "W");
    if (!workingSets.length) return null;
    return { ...ghost, sets: workingSets };
  }, [getGhostData, exerciseId, history]);

  const liveStats = useMemo(() => {
    let workingVolume = 0;
    let bestE1rm = 0;
    let beatPR = false;
    for (const set of sets) {
      if (!set.done || set.type === "W") continue;
      const w = Number(set.weight) || 0;
      const r = Number(set.reps) || 0;
      if (w > 0 && r > 0) {
        workingVolume += w * r;
        const e1rm = r === 1 ? w : Math.round(w * (1 + r / 30));
        if (e1rm > bestE1rm) bestE1rm = e1rm;
        if (personalRecord > 0 && w > personalRecord) beatPR = true;
      }
    }
    return { workingVolume: Math.round(workingVolume), bestE1rm, beatPR };
  }, [sets, personalRecord]);

  const activeSetIdx = useMemo(() => sets.findIndex((s) => !s.done), [sets]);

  // Smart Progressive Overload Hint: when every working set last session hit the target rep ceiling
  const overloadHint = useMemo(() => {
    const prevSets = (ghostData?.sets || []).filter(
      (s) => s.type !== "W" && Number(s.reps) > 0,
    );
    if (prevSets.length === 0) return null;

    let targetMaxReps = Number(exercise?.default_reps) || 10;
    if (typeof exercise?.reps === "string") {
      const nums = exercise.reps.match(/\d+/g);
      if (nums && nums.length > 0) {
        targetMaxReps = Number(nums[nums.length - 1]);
      }
    }

    const allHitTarget = prevSets.every(
      (s) => Number(s.reps) >= targetMaxReps,
    );
    if (!allHitTarget) return null;

    const maxWeight = Math.max(...prevSets.map((s) => Number(s.weight) || 0));
    if (maxWeight > 0) {
      const nextWeight = Math.round((maxWeight + 2.5) * 10) / 10;
      return {
        kind: "weight",
        value: nextWeight,
        deltaLabel: "+2.5 kg",
        label: `Try ${nextWeight} kg (+2.5)`,
      };
    }

    const minReps = Math.min(...prevSets.map((s) => Number(s.reps) || 0));
    return {
      kind: "reps",
      value: minReps + 1,
      deltaLabel: "+1 rep",
      label: `Try ${minReps + 1} reps (+1)`,
    };
  }, [ghostData, exercise]);

  if (!exercise) return null;

  const handleToggleDone = (si) => {
    const set = sets[si];
    if (!set.done) {
      const prevSet = si > 0 ? sets[si - 1] : null;
      if (!set.weight) {
        const fallbackWeight =
          ghostData?.sets[si]?.weight ?? prevSet?.weight ?? "";
        if (fallbackWeight) {
          updateSet(exerciseIndex, si, "weight", fallbackWeight);
        }
      }
      if (!set.reps) {
        updateSet(
          exerciseIndex,
          si,
          "reps",
          ghostData?.sets[si]?.reps ||
            prevSet?.reps ||
            exercise.default_reps ||
            10,
        );
      }
      try {
        navigator.vibrate?.(10);
      } catch {
        /* unsupported */
      }
      haptics.light();
    }
    toggleSetDone(exerciseIndex, si);

    if (!set.done && onAllSetsComplete) {
      const allDone =
        sets.length > 0 && sets.every((s, idx) => s.done || idx === si);
      if (allDone) onAllSetsComplete();
    }
  };

  const handleQuickFill = () => {
    const firstFilled = sets.find((s) => s.weight || s.reps);
    sets.forEach((set, idx) => {
      if (set.done) return;
      const targetWeight =
        ghostData?.sets[idx]?.weight ??
        ghostData?.sets[0]?.weight ??
        firstFilled?.weight ??
        "";
      const targetReps =
        ghostData?.sets[idx]?.reps ??
        ghostData?.sets[0]?.reps ??
        firstFilled?.reps ??
        exercise.default_reps ??
        10;
      if (!set.weight && targetWeight !== "") {
        updateSet(exerciseIndex, idx, "weight", String(targetWeight));
      }
      if (!set.reps && targetReps !== "") {
        updateSet(exerciseIndex, idx, "reps", String(targetReps));
      }
    });
    haptics.light();
  };

  const handleNudgeActiveWeight = (delta) => {
    if (activeSetIdx < 0) return;
    const set = sets[activeSetIdx];
    const base =
      Number(set.weight) ||
      Number(ghostData?.sets[activeSetIdx]?.weight) ||
      (activeSetIdx > 0 ? Number(sets[activeSetIdx - 1]?.weight) : 0) ||
      0;
    const next = Math.max(0, Math.round((base + delta) * 10) / 10);
    updateSet(exerciseIndex, activeSetIdx, "weight", String(next));
    haptics.light();
  };

  const handleNudgeActiveReps = (delta) => {
    if (activeSetIdx < 0) return;
    const set = sets[activeSetIdx];
    const base =
      Number(set.reps) ||
      Number(ghostData?.sets[activeSetIdx]?.reps) ||
      Number(exercise.default_reps) ||
      10;
    const next = Math.max(1, Math.round(base + delta));
    updateSet(exerciseIndex, activeSetIdx, "reps", String(next));
    haptics.light();
  };

  const activeSet = activeSetIdx >= 0 ? sets[activeSetIdx] : null;
  const canFill =
    activeSetIdx >= 0 && (Boolean(ghostData) || sets.some((s) => s.weight));
  const canWarmup =
    activeSetIdx >= 0 &&
    !sets.some((s) => s.type === "W") &&
    (Number(ghostData?.sets[0]?.weight) >= 20 || Number(sets[0]?.weight) >= 20);

  const handleApplyOverload = () => {
    if (!overloadHint || activeSetIdx < 0) return;
    sets.forEach((set, idx) => {
      if (set.done || set.type === "W") return;
      if (overloadHint.kind === "weight") {
        if (idx === activeSetIdx || !set.weight) {
          updateSet(exerciseIndex, idx, "weight", String(overloadHint.value));
        }
      } else if (idx === activeSetIdx || !set.reps) {
        updateSet(exerciseIndex, idx, "reps", String(overloadHint.value));
      }
    });
    haptics.light();
  };

  const showUtilityBar =
    Boolean(ghostData) ||
    liveStats.workingVolume > 0 ||
    canFill ||
    canWarmup ||
    Boolean(overloadHint);

  const handleCycleActiveRpe = () => {
    if (activeSetIdx < 0 || !activeSet) return;
    const currentRpe =
      activeSet.rpe === undefined || activeSet.rpe === null
        ? ""
        : activeSet.rpe;
    const idx = RPE_CYCLE.indexOf(currentRpe);
    const next = RPE_CYCLE[(idx + 1) % RPE_CYCLE.length];
    updateSet(exerciseIndex, activeSetIdx, "rpe", next);
    haptics.light();
  };

  return (
    <>
      <Card padding="none" className="overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 lg:divide-x lg:divide-edge">
          {/* ── HERO COLUMN: Minimal Header + Edge-to-Edge 3D Video ── */}
          <div className="lg:col-span-7 flex flex-col">
            <div className="flex items-center justify-between gap-2 px-3 py-2">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <h2 className="text-[15px] sm:text-[16px] font-extrabold text-ink leading-tight truncate">
                    {exercise.name}
                  </h2>
                  {liveStats.beatPR && (
                    <Badge tone="highlight" className="animate-prFlash shrink-0">
                      <Trophy size={10} aria-hidden="true" /> PR
                    </Badge>
                  )}
                </div>
                <p className="text-[11px] text-ink-muted truncate mt-0.5">
                  {exercise.nameAr ? (
                    <span dir="rtl" lang="ar">
                      {exercise.nameAr}
                    </span>
                  ) : (
                    exercise.muscle
                  )}
                </p>
              </div>

              {/* Ultra-compact icon toolbar */}
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowTechniqueModal(true)}
                  aria-label="Full guide"
                  title="Full guide & anatomy"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-edge bg-surface-2 text-ink-muted hover:text-ink transition-colors"
                >
                  <Info size={14} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowNoteEditor((v) => !v)}
                  aria-label="Exercise note"
                  aria-expanded={showNoteEditor}
                  title="Saved note"
                  className={`relative flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
                    savedNote
                      ? "border-warning/40 bg-warning/10 text-warning"
                      : "border-edge bg-surface-2 text-ink-muted hover:text-ink"
                  }`}
                >
                  <StickyNote size={14} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowPlateCalc(true)}
                  aria-label="Open plate calculator"
                  title="Plate calculator"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-edge bg-surface-2 text-ink-muted hover:text-ink transition-colors"
                >
                  <Disc3 size={14} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowSwap(true)}
                  aria-label={`Swap ${exercise.name} for another exercise`}
                  title="Swap exercise"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-edge bg-surface-2 text-ink-muted hover:text-ink transition-colors"
                >
                  <ArrowLeftRight size={14} aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Full-bleed Hero 3D Video / Anatomy Stage */}
            <ActiveExerciseMediaPanel exercise={exercise} />

            {savedNote && !showNoteEditor && (
              <button
                type="button"
                onClick={() => setShowNoteEditor(true)}
                className="mx-3 my-2 text-start rounded-lg border border-warning/30 bg-warning/8 px-2.5 py-1.5 text-[11px] text-ink hover:border-warning/50 transition-colors flex items-center gap-1.5"
              >
                <StickyNote
                  size={12}
                  className="text-warning shrink-0"
                  aria-hidden="true"
                />
                <span className="truncate">{savedNote}</span>
              </button>
            )}

            {showNoteEditor && (
              <div className="mx-3 my-2 rounded-lg border border-edge-strong bg-surface-2 p-2">
                <label htmlFor={`note-${exerciseId}`} className="sr-only">
                  Exercise note
                </label>
                <textarea
                  id={`note-${exerciseId}`}
                  rows={2}
                  value={savedNote}
                  onChange={(e) => setExerciseNote(exerciseId, e.target.value)}
                  placeholder="Seat notch, grip width, cue…"
                  className="w-full rounded-md border border-edge bg-surface-1 px-2.5 py-1.5 text-xs text-ink placeholder:text-ink-subtle resize-none"
                />
              </div>
            )}
          </div>

          {/* ── SET LOGGER COLUMN: Clean & Distraction-Free ── */}
          <div className="lg:col-span-5 flex flex-col">
            {showUtilityBar && (
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 border-b border-edge bg-surface-2/40 text-[11px]">
                <div className="min-w-0 flex items-center gap-2 truncate">
                  {ghostData && (
                    <span className="text-ink-muted truncate">
                      Last:{" "}
                      <span className="text-ink font-semibold tabular-nums">
                        {ghostData.sets
                          .map((s) => `${s.weight || 0}×${s.reps || 0}`)
                          .join(" · ")}
                      </span>
                    </span>
                  )}
                  {liveStats.workingVolume > 0 && (
                    <span className="text-ink-muted tabular-nums shrink-0">
                      {ghostData ? "· " : ""}
                      <strong className="text-ink">
                        {liveStats.workingVolume.toLocaleString()} kg
                      </strong>
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {overloadHint && activeSetIdx >= 0 && (
                    <button
                      type="button"
                      onClick={handleApplyOverload}
                      aria-label={`Apply progressive overload suggestion: ${overloadHint.label}`}
                      title="All working sets hit target last session — tap to apply"
                      className="inline-flex h-7 items-center gap-1 rounded-lg border border-brand/40 bg-brand/12 px-2 text-[11px] font-bold text-brand hover:bg-brand/20 active:scale-[0.97] transition-all tabular-nums"
                    >
                      <TrendingUp size={11} aria-hidden="true" />
                      {overloadHint.label}
                    </button>
                  )}
                  {canFill && (
                    <button
                      type="button"
                      onClick={handleQuickFill}
                      className="inline-flex h-7 items-center gap-1 rounded-lg border border-edge bg-surface-2 px-2 text-[11px] font-semibold text-ink hover:bg-surface-3 transition-colors"
                      title="Auto-fill remaining sets"
                    >
                      <Copy size={11} aria-hidden="true" /> Fill
                    </button>
                  )}
                  {canWarmup && (
                    <button
                      type="button"
                      onClick={() => {
                        const base =
                          Number(sets[0]?.weight) ||
                          Number(ghostData?.sets[0]?.weight) ||
                          0;
                        addWarmupSets?.(exerciseIndex, base);
                        haptics.light();
                      }}
                      className="inline-flex h-7 items-center gap-1 rounded-lg border border-warning/35 bg-warning/10 px-2 text-[11px] font-semibold text-warning hover:bg-warning/15 transition-colors"
                      title="Prepend 3 smart warm-up sets"
                    >
                      <Flame size={11} aria-hidden="true" /> Warm-up
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="p-2.5 sm:p-3 space-y-1.5 flex-1">
              {/* Compact Active Set Stepper Strip */}
              {activeSetIdx >= 0 && (
                <div className="flex items-center justify-between gap-1.5 pb-1 overflow-x-auto no-scrollbar">
                  <div className="flex items-center gap-1 shrink-0">
                    {[-5, -2.5, +2.5, +5].map((delta) => (
                      <button
                        key={delta}
                        type="button"
                        onClick={() => handleNudgeActiveWeight(delta)}
                        aria-label={`Adjust set ${activeSetIdx + 1} weight by ${delta > 0 ? `+${delta}` : delta} kg`}
                        className="h-8 min-w-9 rounded-lg border border-edge-strong bg-surface-2 px-2 text-[11px] font-bold text-ink hover:bg-surface-3 active:scale-[0.96] transition-all tabular-nums"
                      >
                        {delta > 0 ? `+${delta}` : delta}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={handleCycleActiveRpe}
                      aria-label={`Set ${activeSetIdx + 1} RPE ${activeSet?.rpe || "unset"}. Tap to cycle`}
                      className={`h-8 rounded-lg border px-2 text-[11px] font-bold tabular-nums transition-colors ${
                        activeSet?.rpe
                          ? "border-brand/40 bg-brand/12 text-brand"
                          : "border-edge bg-surface-2 text-ink-muted hover:text-ink"
                      }`}
                    >
                      {activeSet?.rpe ? `RPE ${activeSet.rpe}` : "RPE"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNudgeActiveReps(-1)}
                      aria-label={`Decrease set ${activeSetIdx + 1} reps by 1`}
                      className="h-8 min-w-7 rounded-lg border border-edge bg-surface-2 px-1.5 text-[11px] font-bold text-ink-muted hover:text-ink active:scale-[0.96] tabular-nums"
                    >
                      -1
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNudgeActiveReps(1)}
                      aria-label={`Increase set ${activeSetIdx + 1} reps by 1`}
                      className="h-8 min-w-7 rounded-lg border border-edge bg-surface-2 px-1.5 text-[11px] font-bold text-ink-muted hover:text-ink active:scale-[0.96] tabular-nums"
                    >
                      +1
                    </button>
                  </div>
                </div>
              )}

              {/* Table Header */}
              <div
                className={`${SET_GRID} text-[10px] font-bold uppercase tracking-[0.06em] text-ink-subtle px-1 pb-1 border-b border-edge`}
              >
                <span className="text-center">#</span>
                <span className="text-center">Type</span>
                <span className="text-center">kg</span>
                <span className="text-center">Reps</span>
                <span className="text-center">Done</span>
              </div>

              {/* Clean Set Rows */}
              {sets.map((set, si) => {
                const typeMeta = SET_TYPE_META[set.type || "N"];
                const isActiveRow = si === activeSetIdx;
                const isNewPRRow =
                  set.done &&
                  set.type !== "W" &&
                  personalRecord > 0 &&
                  Number(set.weight) > personalRecord;

                const deltaInfo =
                  ghostData?.sets[si] &&
                  (set.weight || set.reps) &&
                  (set.type || "N") !== "W"
                    ? (() => {
                        const prevW = Number(ghostData.sets[si].weight) || 0;
                        const prevR = Number(ghostData.sets[si].reps) || 0;
                        const curW = Number(set.weight) || 0;
                        const curR = Number(set.reps) || 0;
                        const wDiff = Math.round((curW - prevW) * 10) / 10;
                        const rDiff = curR - prevR;
                        if (curW > 0 && wDiff > 0)
                          return { type: "up", text: `+${wDiff} kg` };
                        if (curW > 0 && wDiff === 0 && curR > 0 && rDiff > 0)
                          return {
                            type: "up",
                            text: `+${rDiff} rep${rDiff > 1 ? "s" : ""}`,
                          };
                        if (curW > 0 && wDiff < 0)
                          return { type: "down", text: `${wDiff} kg` };
                        return null;
                      })()
                    : null;

                return (
                  <div
                    key={si}
                    className={`${SET_GRID} px-1.5 py-1.5 rounded-[11px] relative transition-colors duration-150 border ${
                      isNewPRRow
                        ? "border-highlight/50 bg-highlight-tint animate-prFlash"
                        : set.done
                          ? "bg-success-soft border-success-border"
                          : set.type === "F"
                            ? "border-highlight/35 bg-highlight-tint/60"
                            : isActiveRow
                              ? "bg-surface-2 border-edge-strong"
                              : "bg-surface-2/40 border-edge"
                    }`}
                  >
                    {/* Set Number */}
                    <div className="flex items-center justify-center">
                      <span
                        className={`w-6 h-6 rounded-md flex items-center justify-center font-mono-num text-xs font-bold transition-colors ${
                          set.done
                            ? "text-base bg-success"
                            : isActiveRow
                              ? "text-ink bg-surface-3 border border-edge-strong"
                              : "text-ink-muted bg-surface-2"
                        }`}
                      >
                        {si + 1}
                      </span>
                    </div>

                    {/* Set Type Button */}
                    <button
                      type="button"
                      onClick={() => {
                        cycleSetType(exerciseIndex, si);
                        haptics.light();
                      }}
                      className={`w-9 h-9 rounded-lg flex items-center justify-center text-xs font-extrabold border transition-all active:scale-[0.94] ${typeMeta.badge}`}
                      aria-label={`Set ${si + 1} type: ${typeMeta.nameEn}. Tap to change`}
                      title={`${typeMeta.nameEn} / ${typeMeta.nameAr}`}
                    >
                      {typeMeta.label}
                    </button>

                    {/* Weight Input */}
                    <input
                      type="text"
                      inputMode="decimal"
                      autoComplete="off"
                      spellCheck={false}
                      placeholder={String(ghostData?.sets[si]?.weight ?? 0)}
                      value={set.weight}
                      disabled={set.done}
                      onChange={(event) =>
                        updateSet(
                          exerciseIndex,
                          si,
                          "weight",
                          event.target.value,
                        )
                      }
                      className="h-10 min-w-0 w-full rounded-lg border border-edge-strong bg-base/80 px-2 text-center font-mono-num text-[15px] font-bold text-ink placeholder:text-ink-subtle disabled:opacity-80 disabled:border-transparent disabled:bg-transparent focus:border-brand focus:outline-none"
                      aria-label={`Set ${si + 1} weight in kg`}
                    />

                    {/* Reps Input */}
                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      spellCheck={false}
                      placeholder={String(
                        ghostData?.sets[si]?.reps ?? exercise.default_reps ?? 10,
                      )}
                      value={set.reps}
                      disabled={set.done}
                      onChange={(event) =>
                        updateSet(exerciseIndex, si, "reps", event.target.value)
                      }
                      className="h-10 min-w-0 w-full rounded-lg border border-edge-strong bg-base/80 px-2 text-center font-mono-num text-[15px] font-bold text-ink placeholder:text-ink-subtle disabled:opacity-80 disabled:border-transparent disabled:bg-transparent focus:border-brand focus:outline-none"
                      aria-label={`Set ${si + 1} reps`}
                    />

                    {/* Done Toggle Button */}
                    <button
                      type="button"
                      onClick={() => handleToggleDone(si)}
                      className={`w-10 h-10 rounded-lg flex items-center justify-center transition-all duration-150 active:scale-[0.95] ${
                        set.done ? "animate-set-complete " : ""
                      }${
                        set.done
                          ? "bg-success text-base font-bold"
                          : set.type === "F"
                            ? "bg-highlight-tint text-highlight-text border border-highlight/40 hover:bg-highlight/20"
                            : "bg-surface-2 text-ink-muted border border-edge-strong hover:text-ink hover:bg-surface-3"
                      }`}
                      aria-label={
                        set.done
                          ? `Mark set ${si + 1} as incomplete`
                          : `Mark set ${si + 1} as complete`
                      }
                    >
                      <Check
                        size={17}
                        strokeWidth={set.done ? 3 : 2.2}
                        aria-hidden="true"
                      />
                    </button>

                    {/* Only render extra micro-row when RPE is set or PR delta exists */}
                    {(Boolean(set.rpe) || deltaInfo) && (
                      <div className="col-span-5 flex items-center justify-between px-1 font-mono-num text-[10px] font-semibold">
                        {set.rpe ? (
                          <span className="text-brand-text">RPE {set.rpe}</span>
                        ) : (
                          <span />
                        )}
                        {deltaInfo && (
                          <span
                            className={`inline-flex items-center gap-0.5 ${
                              deltaInfo.type === "up"
                                ? "text-success-text"
                                : "text-ink-muted"
                            }`}
                          >
                            {deltaInfo.type === "up" ? (
                              <TrendingUp size={10} aria-hidden="true" />
                            ) : (
                              <TrendingDown
                                size={10}
                                className="text-highlight-text"
                                aria-hidden="true"
                              />
                            )}
                            {deltaInfo.text}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Compact Add / Remove Set Footer */}
              <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-edge">
                <button
                  type="button"
                  onClick={() => removeSet(exerciseIndex, sets.length - 1)}
                  className="min-h-9 text-xs font-semibold text-ink-muted hover:text-danger flex items-center gap-1 transition-colors disabled:opacity-35 px-2 rounded-lg"
                  disabled={sets.length <= 1}
                  aria-label="Remove last set"
                >
                  <Minus size={13} aria-hidden="true" /> Remove
                </button>
                <button
                  type="button"
                  onClick={() => addSet(exerciseIndex)}
                  className="min-h-9 text-xs font-bold text-ink bg-surface-2 border border-edge-strong hover:bg-surface-3 flex items-center gap-1 transition-colors px-3 rounded-lg active:scale-[0.98]"
                  aria-label="Add a set"
                >
                  <Plus size={13} aria-hidden="true" /> Add Set
                </button>
              </div>
            </div>
          </div>
        </div>
      </Card>

      <ExerciseDetails
        exercise={exercise}
        isOpen={showTechniqueModal}
        onClose={() => setShowTechniqueModal(false)}
      />

      <SwapExerciseModal
        isOpen={showSwap}
        onClose={() => setShowSwap(false)}
        exerciseIndex={exerciseIndex}
        currentExerciseId={exerciseId}
      />

      <PlateCalculatorModal
        isOpen={showPlateCalc}
        onClose={() => setShowPlateCalc(false)}
        initialWeight={
          (activeSetIdx >= 0 && sets[activeSetIdx]?.weight) ||
          ghostData?.sets[Math.max(0, activeSetIdx)]?.weight ||
          60
        }
        onApplyWeight={
          activeSetIdx >= 0
            ? (val) => updateSet(exerciseIndex, activeSetIdx, "weight", val)
            : undefined
        }
      />
    </>
  );
}

export default memo(ExerciseCard);
