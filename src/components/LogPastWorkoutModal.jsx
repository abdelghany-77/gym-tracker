import { useMemo, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import {
  X,
  Calendar,
  Clock,
  Plus,
  Trash2,
  Check,
  Search,
  Dumbbell,
} from "lucide-react";
import useWorkoutStore from "../store/workoutStore";
import { todayKey } from "../store/helpers";
import {
  getUnifiedExercises,
  buildExerciseSearchText,
  normalizeSearchText,
} from "../data/exerciseCatalog";
import { useOverlayBackHandler } from "../utils/navigationStack";
import { Button, IconButton } from "./ui";

function buildRowsForProgram(programId, programs, getResolvedExercises, getExerciseById, getGhostData) {
  const prog = programs[programId];
  if (!prog) return [];
  const ids = getResolvedExercises ? getResolvedExercises(programId) : prog.exercises || [];
  return ids.map((exId) => {
    const def = getExerciseById?.(exId);
    const ghost = getGhostData?.(exId);
    const defaultSets = def?.default_sets || 3;
    const defaultReps = def?.default_reps || 10;
    const sets = Array.from({ length: Math.max(1, ghost?.sets?.length || defaultSets) }, (_, idx) => {
      const g = ghost?.sets?.[idx] || ghost?.sets?.[0];
      return {
        weight: g?.weight != null ? String(g.weight) : "",
        reps: g?.reps != null ? String(g.reps) : String(defaultReps),
      };
    });
    return {
      exerciseId: exId,
      name: def?.name || exId,
      included: true,
      sets,
    };
  });
}

export default function LogPastWorkoutModal({
  isOpen,
  initialDate = null,
  onClose,
  onSaved,
}) {
  const programs = useWorkoutStore((s) => s.programs);
  const storeExercises = useWorkoutStore((s) => s.exercises);
  const getResolvedExercises = useWorkoutStore((s) => s.getResolvedExercises);
  const getExerciseById = useWorkoutStore((s) => s.getExerciseById);
  const getGhostData = useWorkoutStore((s) => s.getGhostData);
  const logPastWorkout = useWorkoutStore((s) => s.logPastWorkout);

  const programList = useMemo(() => Object.values(programs || {}), [programs]);
  const allExercises = useMemo(
    () => getUnifiedExercises(storeExercises),
    [storeExercises],
  );
  const searchIndex = useMemo(() => {
    const map = new Map();
    for (const ex of allExercises) {
      map.set(ex.id, buildExerciseSearchText(ex));
    }
    return map;
  }, [allExercises]);

  const maxDate = todayKey();
  const defaultProgramId = programList[0]?.id || "custom";

  const [date, setDate] = useState(() => initialDate || maxDate);
  const [selectedProgramId, setSelectedProgramId] = useState(defaultProgramId);
  const [customName, setCustomName] = useState("Custom Workout");
  const [durationMinutes, setDurationMinutes] = useState("45");
  const [rows, setRows] = useState(() =>
    defaultProgramId !== "custom"
      ? buildRowsForProgram(
          defaultProgramId,
          programs,
          getResolvedExercises,
          getExerciseById,
          getGhostData,
        )
      : [],
  );
  const [showAddPicker, setShowAddPicker] = useState(false);
  const [pickerQuery, setPickerQuery] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // Sync date when reopened with a different calendar date
  const [prevInitialDate, setPrevInitialDate] = useState(initialDate);
  if (initialDate !== prevInitialDate) {
    setPrevInitialDate(initialDate);
    if (initialDate) setDate(initialDate);
  }

  const handleClose = useCallback(() => {
    setErrorMsg("");
    setShowAddPicker(false);
    setPickerQuery("");
    onClose?.();
  }, [onClose]);

  useOverlayBackHandler(isOpen, handleClose);

  const handleProgramChange = (nextId) => {
    setSelectedProgramId(nextId);
    setErrorMsg("");
    if (nextId === "custom") {
      setRows([]);
      setShowAddPicker(true);
    } else {
      setRows(
        buildRowsForProgram(
          nextId,
          programs,
          getResolvedExercises,
          getExerciseById,
          getGhostData,
        ),
      );
      setShowAddPicker(false);
    }
  };

  const toggleRowIncluded = (idx) => {
    setRows((prev) =>
      prev.map((row, i) =>
        i === idx ? { ...row, included: !row.included } : row,
      ),
    );
  };

  const updateRowSet = (rowIdx, setIdx, field, val) => {
    setRows((prev) =>
      prev.map((row, i) => {
        if (i !== rowIdx) return row;
        const nextSets = row.sets.map((s, si) =>
          si === setIdx ? { ...s, [field]: val } : s,
        );
        return { ...row, sets: nextSets };
      }),
    );
  };

  const addSetToRow = (rowIdx) => {
    setRows((prev) =>
      prev.map((row, i) => {
        if (i !== rowIdx) return row;
        const last = row.sets[row.sets.length - 1] || { weight: "", reps: "10" };
        return { ...row, sets: [...row.sets, { ...last }] };
      }),
    );
  };

  const removeSetFromRow = (rowIdx, setIdx) => {
    setRows((prev) =>
      prev.map((row, i) => {
        if (i !== rowIdx || row.sets.length <= 1) return row;
        return { ...row, sets: row.sets.filter((_, si) => si !== setIdx) };
      }),
    );
  };

  const removeRow = (rowIdx) => {
    setRows((prev) => prev.filter((_, i) => i !== rowIdx));
  };

  const addExerciseRow = (ex) => {
    const ghost = getGhostData?.(ex.id);
    const defaultSets = ex.default_sets || 3;
    const defaultReps = ex.default_reps || 10;
    const sets = Array.from(
      { length: Math.max(1, ghost?.sets?.length || defaultSets) },
      (_, idx) => {
        const g = ghost?.sets?.[idx] || ghost?.sets?.[0];
        return {
          weight: g?.weight != null ? String(g.weight) : "",
          reps: g?.reps != null ? String(g.reps) : String(defaultReps),
        };
      },
    );
    setRows((prev) => [
      ...prev,
      { exerciseId: ex.id, name: ex.name, included: true, sets },
    ]);
    setShowAddPicker(false);
    setPickerQuery("");
  };

  const pickerResults = useMemo(() => {
    const words = normalizeSearchText(pickerQuery).split(/\s+/).filter(Boolean);
    const existingIds = new Set(rows.map((r) => r.exerciseId));
    return allExercises
      .filter((ex) => {
        if (existingIds.has(ex.id)) return false;
        if (words.length === 0) return true;
        const hay = searchIndex.get(ex.id) || "";
        return words.every((w) => hay.includes(w));
      })
      .slice(0, 12);
  }, [allExercises, searchIndex, pickerQuery, rows]);

  const includedCount = rows.filter((r) => r.included).length;

  const handleSave = (e) => {
    e.preventDefault();
    setErrorMsg("");
    if (!date) {
      setErrorMsg("Please pick a workout date.");
      return;
    }
    const chosen = rows
      .filter((r) => r.included)
      .map((r) => ({
        exerciseId: r.exerciseId,
        sets: r.sets
          .map((s) => ({
            weight: Number(s.weight) || 0,
            reps: Number(s.reps) || 0,
          }))
          .filter((s) => s.weight > 0 || s.reps > 0),
      }))
      .filter((r) => r.sets.length > 0);

    if (chosen.length === 0) {
      setErrorMsg("Include at least one exercise with reps or weight.");
      return;
    }

    const prog = programs[selectedProgramId];
    const session = logPastWorkout({
      programId: selectedProgramId === "custom" ? `custom_${Date.now()}` : selectedProgramId,
      programName:
        selectedProgramId === "custom"
          ? customName.trim() || "Custom Workout"
          : prog?.name || "Workout",
      date,
      durationMinutes: Number(durationMinutes) || 45,
      exercises: chosen,
    });

    if (session) {
      onSaved?.(session);
      handleClose();
    }
  };

  if (!isOpen) return null;

  const modalContent = (
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm sm:p-4 animate-fadeIn"
      onClick={handleClose}
    >
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="log-past-workout-title"
        onSubmit={handleSave}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[88dvh] flex flex-col rounded-t-sheet sm:rounded-card bg-surface-1 border border-edge-strong shadow-elevated overflow-hidden animate-slideUp"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-edge shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-input bg-brand/15 text-brand flex items-center justify-center">
              <Calendar size={16} aria-hidden="true" />
            </span>
            <div>
              <h2 id="log-past-workout-title" className="text-sm font-bold text-ink">
                Log Past Workout
              </h2>
              <p className="text-[11px] text-ink-muted">
                Record a missed session on any date
              </p>
            </div>
          </div>
          <IconButton
            icon={X}
            label="Close log workout dialog"
            variant="ghost"
            size="sm"
            onClick={handleClose}
          />
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 custom-scrollbar">
          {/* Date, Program & Duration */}
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="text-[11px] font-semibold text-ink-muted block mb-1">
                Date
              </span>
              <input
                type="date"
                aria-label="Workout date"
                max={maxDate}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="min-h-10 w-full rounded-input border border-edge-strong bg-surface-2 px-2.5 text-xs font-semibold text-ink tabular-nums"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold text-ink-muted block mb-1 flex items-center gap-1">
                <Clock size={11} aria-hidden="true" /> Duration (min)
              </span>
              <input
                type="number"
                inputMode="numeric"
                aria-label="Workout duration minutes"
                min="5"
                max="240"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                className="min-h-10 w-full rounded-input border border-edge-strong bg-surface-2 px-2.5 text-xs font-semibold text-ink tabular-nums"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <label className="block">
              <span className="text-[11px] font-semibold text-ink-muted block mb-1">
                Workout Day
              </span>
              <select
                aria-label="Workout day template"
                value={selectedProgramId}
                onChange={(e) => handleProgramChange(e.target.value)}
                className="min-h-10 w-full rounded-input border border-edge-strong bg-surface-2 px-2.5 text-xs font-semibold text-ink"
              >
                {programList.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
                <option value="custom">Custom Workout</option>
              </select>
            </label>

            {selectedProgramId === "custom" && (
              <label className="block">
                <span className="text-[11px] font-semibold text-ink-muted block mb-1">
                  Session Name
                </span>
                <input
                  type="text"
                  aria-label="Custom session name"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="e.g., Home Dumbbell Full Body"
                  className="min-h-10 w-full rounded-input border border-edge-strong bg-surface-2 px-2.5 text-xs font-semibold text-ink"
                />
              </label>
            )}
          </div>

          {/* Exercise List */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                Exercises ({includedCount}/{rows.length})
              </span>
              <button
                type="button"
                onClick={() => setShowAddPicker((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
              >
                <Plus size={13} aria-hidden="true" />
                Add exercise
              </button>
            </div>

            {showAddPicker && (
              <div className="rounded-input border border-brand/40 bg-surface-2 p-2.5 space-y-2">
                <div className="relative">
                  <Search
                    size={13}
                    className="absolute start-2.5 top-1/2 -translate-y-1/2 text-ink-subtle pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={pickerQuery}
                    onChange={(e) => setPickerQuery(e.target.value)}
                    placeholder="Search exercises (EN / AR)..."
                    aria-label="Search exercises to add"
                    className="h-9 w-full rounded-lg border border-edge bg-surface-1 ps-8 pe-2.5 text-xs text-ink"
                  />
                </div>
                <div className="max-h-36 overflow-y-auto divide-y divide-edge custom-scrollbar">
                  {pickerResults.map((ex) => (
                    <button
                      key={ex.id}
                      type="button"
                      onClick={() => addExerciseRow(ex)}
                      className="w-full py-1.5 px-1 flex items-center justify-between gap-2 text-start hover:bg-surface-1 rounded transition-colors"
                    >
                      <span className="text-xs font-semibold text-ink truncate">
                        {ex.name}
                      </span>
                      <span className="text-[11px] text-ink-muted shrink-0">
                        {ex.muscle}
                      </span>
                    </button>
                  ))}
                  {pickerResults.length === 0 && (
                    <p className="py-2 text-center text-xs text-ink-subtle">
                      No matching exercises
                    </p>
                  )}
                </div>
              </div>
            )}

            {rows.length === 0 ? (
              <div className="rounded-input border border-dashed border-edge py-6 text-center space-y-1.5">
                <Dumbbell
                  size={20}
                  className="mx-auto text-ink-subtle"
                  aria-hidden="true"
                />
                <p className="text-xs text-ink-muted">
                  Tap &ldquo;Add exercise&rdquo; to build this session
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {rows.map((row, rowIdx) => (
                  <div
                    key={`${row.exerciseId}-${rowIdx}`}
                    className={`rounded-input border p-2.5 transition-colors ${
                      row.included
                        ? "border-edge bg-surface-2/60"
                        : "border-edge/50 bg-surface-2/20 opacity-55"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => toggleRowIncluded(rowIdx)}
                        className="flex items-center gap-2 min-w-0 flex-1 text-start"
                        aria-pressed={row.included}
                      >
                        <span
                          className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border transition-colors ${
                            row.included
                              ? "bg-brand border-brand text-brand-ink"
                              : "bg-surface-1 border-edge-strong text-transparent"
                          }`}
                        >
                          <Check size={12} strokeWidth={3} aria-hidden="true" />
                        </span>
                        <span className="text-xs font-bold text-ink truncate">
                          {row.name}
                        </span>
                      </button>
                      <div className="flex items-center gap-1 shrink-0">
                        {row.included && (
                          <button
                            type="button"
                            onClick={() => addSetToRow(rowIdx)}
                            className="h-7 px-2 rounded-md border border-edge bg-surface-1 text-[11px] font-semibold text-ink-muted hover:text-ink"
                          >
                            + Set
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => removeRow(rowIdx)}
                          aria-label={`Remove ${row.name}`}
                          className="w-7 h-7 rounded-md flex items-center justify-center text-ink-subtle hover:text-danger hover:bg-danger/10"
                        >
                          <Trash2 size={13} aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {row.included && (
                      <div className="mt-2 space-y-1.5">
                        {row.sets.map((s, setIdx) => (
                          <div
                            key={setIdx}
                            className="grid grid-cols-[24px_1fr_1fr_24px] items-center gap-1.5"
                          >
                            <span className="text-[11px] font-bold text-ink-subtle tabular-nums text-center">
                              {setIdx + 1}
                            </span>
                            <input
                              type="number"
                              inputMode="decimal"
                              min="0"
                              step="any"
                              placeholder="kg"
                              aria-label={`${row.name} set ${setIdx + 1} weight`}
                              value={s.weight}
                              onChange={(e) =>
                                updateRowSet(rowIdx, setIdx, "weight", e.target.value)
                              }
                              className="h-8 w-full rounded-lg border border-edge bg-surface-1 px-2 text-xs font-semibold tabular-nums text-ink text-center"
                            />
                            <input
                              type="number"
                              inputMode="numeric"
                              min="0"
                              placeholder="reps"
                              aria-label={`${row.name} set ${setIdx + 1} reps`}
                              value={s.reps}
                              onChange={(e) =>
                                updateRowSet(rowIdx, setIdx, "reps", e.target.value)
                              }
                              className="h-8 w-full rounded-lg border border-edge bg-surface-1 px-2 text-xs font-semibold tabular-nums text-ink text-center"
                            />
                            <button
                              type="button"
                              disabled={row.sets.length <= 1}
                              onClick={() => removeSetFromRow(rowIdx, setIdx)}
                              aria-label={`Remove set ${setIdx + 1}`}
                              className="w-6 h-6 rounded flex items-center justify-center text-ink-subtle hover:text-danger disabled:opacity-25"
                            >
                              <X size={12} aria-hidden="true" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {errorMsg && (
            <p role="alert" className="text-xs font-semibold text-danger">
              {errorMsg}
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-edge flex items-center justify-end gap-2 shrink-0 bg-surface-1">
          <Button type="button" variant="secondary" size="sm" onClick={handleClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="sm">
            Save Workout
          </Button>
        </div>
      </form>
    </div>
  );

  if (typeof document !== "undefined" && document.body) {
    return createPortal(modalContent, document.body);
  }
  return modalContent;
}
