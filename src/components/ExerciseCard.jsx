import { memo, useState, useMemo } from "react";
import {
  Check,
  Plus,
  Minus,
  Info,
  ArrowLeftRight,
  TrendingUp,
  TrendingDown,
  ChevronDown,
  ChevronUp,
  Copy,
  AlertTriangle,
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
import AngleBadge from "./AngleBadge";
import { haptics } from "../utils/haptics";
import { enrichExercise } from "../data/exerciseCatalog";
import { Badge, Card, IconButton } from "./ui";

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
  const [showQuickCues, setShowQuickCues] = useState(false);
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

  const hasQuickCues = Boolean(
    exercise.setupAlignment ||
      exercise.executionCues?.length > 0 ||
      exercise.commonMistakes?.length > 0,
  );

  return (
    <>
      <Card padding="none" className="overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 lg:divide-x lg:divide-edge">
          {/* ── LEFT COLUMN: Identity, Side-by-Side Media & Form Cues ── */}
          <div className="lg:col-span-5 p-3.5 space-y-3 border-b lg:border-b-0 border-edge">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="type-section text-ink leading-snug truncate">
                    {exercise.name}
                  </h2>
                  {liveStats.beatPR && (
                    <Badge tone="highlight" className="animate-prFlash">
                      <Trophy size={11} aria-hidden="true" /> PR
                    </Badge>
                  )}
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-ink-muted">
                  {exercise.nameAr && (
                    <span dir="rtl" lang="ar" className="text-ink-muted">
                      {exercise.nameAr}
                    </span>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>{exercise.muscle}</span>
                  {exercise.equipment && (
                    <span className="capitalize">· {exercise.equipment}</span>
                  )}
                  {exercise.targetAngle && (
                    <AngleBadge angle={exercise.targetAngle} size="xs" />
                  )}
                </div>
              </div>
              <IconButton
                icon={ArrowLeftRight}
                label={`Swap ${exercise.name} for another exercise`}
                title="Swap for same-angle alternative"
                variant="secondary"
                size="sm"
                onClick={() => setShowSwap(true)}
              />
            </div>

            <ActiveExerciseMediaPanel exercise={exercise} />

            {/* Form helper buttons */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowNoteEditor((v) => !v)}
                aria-expanded={showNoteEditor}
                className={`inline-flex min-h-9 items-center gap-1.5 rounded-input border px-3 py-1 text-xs font-semibold transition-colors ${
                  savedNote
                    ? "border-warning/40 bg-warning/10 text-warning"
                    : "border-edge bg-surface-2 text-ink-muted hover:text-ink"
                }`}
              >
                <StickyNote size={13} aria-hidden="true" />
                {savedNote ? "Note" : "Add note"}
              </button>
              {hasQuickCues && (
                <button
                  type="button"
                  onClick={() => setShowQuickCues((v) => !v)}
                  aria-expanded={showQuickCues}
                  className="inline-flex min-h-9 items-center gap-1 rounded-input border border-edge bg-surface-2 px-3 py-1 text-xs font-semibold text-ink-muted hover:text-ink transition-colors"
                >
                  Quick cues
                  {showQuickCues ? (
                    <ChevronUp size={13} aria-hidden="true" />
                  ) : (
                    <ChevronDown size={13} aria-hidden="true" />
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowTechniqueModal(true)}
                className="inline-flex min-h-9 items-center gap-1 rounded-input border border-edge bg-surface-2 px-3 py-1 text-xs font-semibold text-ink-muted hover:text-ink transition-colors"
              >
                <Info size={13} aria-hidden="true" /> Full guide
              </button>
            </div>

            {savedNote && !showNoteEditor && (
              <button
                type="button"
                onClick={() => setShowNoteEditor(true)}
                className="w-full text-start rounded-input border border-warning/30 bg-warning/8 px-3 py-2 text-xs text-ink hover:border-warning/50 transition-colors flex items-start gap-2"
              >
                <StickyNote
                  size={13}
                  className="text-warning shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span className="leading-snug">{savedNote}</span>
              </button>
            )}

            {showNoteEditor && (
              <div className="rounded-input border border-edge-strong bg-surface-2 p-2.5 space-y-1.5">
                <label
                  htmlFor={`note-${exerciseId}`}
                  className="block text-[11px] font-semibold text-ink-muted"
                >
                  Saved cue / seat setting (persists for future sessions)
                </label>
                <textarea
                  id={`note-${exerciseId}`}
                  rows={2}
                  value={savedNote}
                  onChange={(e) => setExerciseNote(exerciseId, e.target.value)}
                  placeholder="e.g., Bench notch 3 · Pause 1s at bottom · Wide grip"
                  className="w-full rounded-lg border border-edge bg-surface-1 px-2.5 py-2 text-xs text-ink placeholder:text-ink-subtle resize-none"
                />
              </div>
            )}

            {showQuickCues && hasQuickCues && (
              <div className="rounded-input border border-edge bg-surface-2/80 p-3 space-y-1.5 text-xs">
                {exercise.setupAlignment && (
                  <p className="text-ink-muted leading-relaxed">
                    <span className="font-bold text-ink">Setup: </span>
                    {exercise.setupAlignment}
                  </p>
                )}
                {exercise.executionCues?.length > 0 && (
                  <ol className="list-decimal ps-4 space-y-0.5 text-ink-muted leading-relaxed">
                    {exercise.executionCues.map((cue, idx) => (
                      <li key={idx}>{cue}</li>
                    ))}
                  </ol>
                )}
                {exercise.commonMistakes?.length > 0 && (
                  <div className="pt-1.5 border-t border-edge flex items-start gap-1.5 text-ink-muted">
                    <AlertTriangle
                      size={13}
                      className="text-warning shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>
                      <strong className="text-ink">Avoid: </strong>
                      {exercise.commonMistakes[0]}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ── RIGHT COLUMN: Set Logger Table ── */}
          <div className="lg:col-span-7 flex flex-col">
            {/* Previous Baseline + Utility Actions */}
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-2 px-3.5 py-2.5 border-b border-edge bg-surface-2/40 text-xs">
              <div className="min-w-0 flex items-center gap-2 flex-wrap">
                <span className="text-ink-muted">
                  Prev:{" "}
                  <span className="text-ink font-semibold tabular-nums">
                    {ghostData
                      ? ghostData.sets
                          .map((s) => `${s.weight || 0}×${s.reps || 0}`)
                          .join(" · ")
                      : "None"}
                  </span>
                </span>
                {liveStats.workingVolume > 0 && (
                  <span className="text-ink-muted tabular-nums">
                    ·{" "}
                    <strong className="text-ink">
                      {liveStats.workingVolume.toLocaleString()} kg
                    </strong>
                    {liveStats.bestE1rm > 0
                      ? ` (e1RM ${liveStats.bestE1rm})`
                      : ""}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {activeSetIdx >= 0 &&
                  (ghostData || sets.some((s) => s.weight)) && (
                    <button
                      type="button"
                      onClick={handleQuickFill}
                      className="inline-flex min-h-9 items-center gap-1 rounded-input border border-edge bg-surface-2 px-2.5 text-xs font-semibold text-ink hover:bg-surface-3 transition-colors"
                      title="Auto-fill remaining sets from previous log or first set"
                    >
                      <Copy size={12} aria-hidden="true" /> Fill
                    </button>
                  )}
                {activeSetIdx >= 0 &&
                  !sets.some((s) => s.type === "W") &&
                  (Number(ghostData?.sets[0]?.weight) >= 20 ||
                    Number(sets[0]?.weight) >= 20) && (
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
                      className="inline-flex min-h-9 items-center gap-1 rounded-input border border-warning/35 bg-warning/10 px-2.5 text-xs font-semibold text-warning hover:bg-warning/15 transition-colors"
                      title="Prepend 3 smart warm-up ramp sets (50%, 70%, 85%)"
                    >
                      <Flame size={12} aria-hidden="true" /> Warm-up
                    </button>
                  )}
                {activeSetIdx >= 0 && (
                  <button
                    type="button"
                    onClick={() => setShowPlateCalc(true)}
                    className="inline-flex min-h-9 items-center gap-1 rounded-input border border-edge bg-surface-2 px-2.5 text-xs font-semibold text-ink hover:bg-surface-3 transition-colors"
                    aria-label="Open plate calculator"
                    title="Calculate barbell plates per side"
                  >
                    <Disc3 size={12} aria-hidden="true" /> Plates
                  </button>
                )}
              </div>
            </div>

            {/* Active Set Thumb-Friendly Stepper Strip */}
            <div className="p-3 sm:p-4 space-y-2 flex-1">
              {activeSetIdx >= 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-ink-muted">
                      Set{" "}
                      <strong className="text-ink tabular-nums">
                        {activeSetIdx + 1}
                      </strong>
                    </span>
                    <div className="flex items-center gap-1">
                      {[-5, -2.5, +2.5, +5].map((delta) => (
                        <button
                          key={delta}
                          type="button"
                          onClick={() => handleNudgeActiveWeight(delta)}
                          aria-label={`Adjust set ${activeSetIdx + 1} weight by ${delta > 0 ? `+${delta}` : delta} kg`}
                          className="min-h-9 min-w-10 rounded-input border border-edge-strong bg-surface-2 px-2 text-xs font-bold text-ink hover:bg-surface-3 active:scale-[0.96] transition-all tabular-nums"
                        >
                          {delta > 0 ? `+${delta}` : delta}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleNudgeActiveReps(-1)}
                      aria-label={`Decrease set ${activeSetIdx + 1} reps by 1`}
                      className="min-h-9 min-w-9 rounded-input border border-edge bg-surface-2 px-2 text-xs font-bold text-ink-muted hover:text-ink active:scale-[0.96] tabular-nums"
                    >
                      -1 rep
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNudgeActiveReps(1)}
                      aria-label={`Increase set ${activeSetIdx + 1} reps by 1`}
                      className="min-h-9 min-w-9 rounded-input border border-edge bg-surface-2 px-2 text-xs font-bold text-ink-muted hover:text-ink active:scale-[0.96] tabular-nums"
                    >
                      +1 rep
                    </button>
                  </div>
                </div>
              )}

              {/* Table Header */}
              <div
                className={`${SET_GRID} type-label text-ink-subtle px-1.5 pb-1.5 border-b border-edge`}
              >
                <span className="text-center">Set</span>
                <span className="text-center">Type</span>
                <span className="text-center">kg</span>
                <span className="text-center">Reps</span>
                <span className="text-center">Done</span>
              </div>

              {/* Set Rows */}
              {sets.map((set, si) => {
                const typeMeta = SET_TYPE_META[set.type || "N"];
                const isActiveRow = si === activeSetIdx;
                const isNewPRRow =
                  set.done &&
                  set.type !== "W" &&
                  personalRecord > 0 &&
                  Number(set.weight) > personalRecord;

                return (
                  <div
                    key={si}
                    className={`${SET_GRID} px-1.5 py-2 rounded-input relative transition-colors duration-150 border ${
                      isNewPRRow
                        ? "border-highlight/50 bg-highlight/10 animate-prFlash"
                        : set.done
                          ? "bg-brand/10 border-brand/35"
                          : set.type === "F"
                            ? "border-highlight/35 bg-highlight/5"
                            : isActiveRow
                              ? "bg-surface-2 border-edge-strong"
                              : "bg-surface-2/40 border-edge"
                    }`}
                  >
                    {/* Set Number */}
                    <div className="flex items-center justify-center">
                      <span
                        className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold tabular-nums transition-colors ${
                          set.done
                            ? "text-brand-ink bg-brand"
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
                      className={`w-9 h-10 rounded-lg flex items-center justify-center text-xs font-extrabold border transition-all active:scale-[0.94] ${typeMeta.badge}`}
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
                      className="h-11 min-w-0 w-full rounded-input border border-edge-strong bg-base/70 px-2 text-center text-base font-bold tabular-nums text-ink placeholder:text-ink-subtle disabled:opacity-75 disabled:border-transparent disabled:bg-transparent"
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
                      className="h-11 min-w-0 w-full rounded-input border border-edge-strong bg-base/70 px-2 text-center text-base font-bold tabular-nums text-ink placeholder:text-ink-subtle disabled:opacity-75 disabled:border-transparent disabled:bg-transparent"
                      aria-label={`Set ${si + 1} reps`}
                    />

                    {/* Done Toggle Button (44x44) */}
                    <button
                      type="button"
                      onClick={() => handleToggleDone(si)}
                      className={`w-11 h-11 rounded-input flex items-center justify-center transition-all duration-150 active:scale-[0.95] ${
                        set.done ? "animate-set-complete " : ""
                      }${
                        set.done
                          ? "bg-brand text-brand-ink font-bold"
                          : set.type === "F"
                            ? "bg-highlight/15 text-highlight border border-highlight/40 hover:bg-highlight/25"
                            : "bg-surface-2 text-ink-muted border border-edge-strong hover:text-ink hover:bg-surface-3"
                      }`}
                      aria-label={
                        set.done
                          ? `Mark set ${si + 1} as incomplete`
                          : `Mark set ${si + 1} as complete`
                      }
                    >
                      <Check
                        size={18}
                        strokeWidth={set.done ? 3 : 2.2}
                        aria-hidden="true"
                      />
                    </button>

                    {/* Optional RPE + Progressive Overload Delta row */}
                    {((set.type || "N") !== "W" ||
                      (set.rpe !== undefined && set.rpe !== "")) && (
                      <div className="col-span-5 flex items-center justify-between gap-2 px-1 pt-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            const currentRpe =
                              set.rpe === undefined || set.rpe === null
                                ? ""
                                : set.rpe;
                            const idx = RPE_CYCLE.indexOf(currentRpe);
                            const next =
                              RPE_CYCLE[(idx + 1) % RPE_CYCLE.length];
                            updateSet(exerciseIndex, si, "rpe", next);
                            haptics.light();
                          }}
                          aria-label={`Set ${si + 1} RPE ${set.rpe || "unset"}. Tap to cycle`}
                          className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-bold tabular-nums transition-colors ${
                            set.rpe
                              ? "border-brand/40 bg-brand/12 text-brand"
                              : "border-edge bg-surface-1/60 text-ink-subtle hover:text-ink"
                          }`}
                        >
                          {set.rpe ? `RPE ${set.rpe}` : "+ RPE"}
                        </button>

                        {ghostData?.sets[si] &&
                          (set.weight || set.reps) &&
                          (set.type || "N") !== "W" &&
                          (() => {
                            const prevW =
                              Number(ghostData.sets[si].weight) || 0;
                            const prevR = Number(ghostData.sets[si].reps) || 0;
                            const curW = Number(set.weight) || 0;
                            const curR = Number(set.reps) || 0;
                            const wDiff = Math.round((curW - prevW) * 10) / 10;
                            const rDiff = curR - prevR;
                            if (curW > 0 && wDiff > 0) {
                              return (
                                <div className="flex items-center justify-end gap-1 text-[11px] font-semibold tabular-nums text-brand">
                                  <TrendingUp size={11} aria-hidden="true" />
                                  <span>+{wDiff} kg vs last</span>
                                </div>
                              );
                            }
                            if (
                              curW > 0 &&
                              wDiff === 0 &&
                              curR > 0 &&
                              rDiff > 0
                            ) {
                              return (
                                <div className="flex items-center justify-end gap-1 text-[11px] font-semibold tabular-nums text-brand">
                                  <TrendingUp size={11} aria-hidden="true" />
                                  <span>
                                    +{rDiff} rep{rDiff > 1 ? "s" : ""} vs last
                                  </span>
                                </div>
                              );
                            }
                            if (curW > 0 && wDiff < 0) {
                              return (
                                <div className="flex items-center justify-end gap-1 text-[11px] font-medium tabular-nums text-ink-muted">
                                  <TrendingDown
                                    size={11}
                                    className="text-highlight"
                                    aria-hidden="true"
                                  />
                                  <span>{wDiff} kg vs last</span>
                                </div>
                              );
                            }
                            return null;
                          })()}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Add / Remove Set Footer */}
              <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-edge">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => removeSet(exerciseIndex, sets.length - 1)}
                    className="min-h-10 text-xs font-semibold text-ink-muted hover:text-danger flex items-center gap-1 transition-colors disabled:opacity-35 px-2.5 rounded-input"
                    disabled={sets.length <= 1}
                    aria-label="Remove last set"
                  >
                    <Minus size={14} aria-hidden="true" /> Remove
                  </button>
                  <span className="hidden sm:inline text-[11px] text-ink-subtle">
                    <strong className="text-warning">W</strong> Warm-up ·{" "}
                    <strong className="text-ink-muted">N</strong> Normal ·{" "}
                    <strong className="text-info">D</strong> Drop ·{" "}
                    <strong className="text-highlight">F</strong> Failure
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => addSet(exerciseIndex)}
                  className="min-h-10 text-xs font-bold text-ink bg-surface-2 border border-edge-strong hover:bg-surface-3 flex items-center gap-1 transition-colors px-3.5 rounded-input active:scale-[0.98]"
                  aria-label="Add a set"
                >
                  <Plus size={14} aria-hidden="true" /> Add Set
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
