import { useState, useMemo } from "react";
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  X,
  Check,
  Dumbbell,
  ArrowLeft,
  ChevronDown,
  Settings2,
} from "lucide-react";
import useWorkoutStore from "../store/workoutStore";
import ExerciseImage from "../components/ExerciseImage";
import { useNavigate } from "react-router-dom";
import { ConfirmDialog } from "../components/Modal";
import AngleBadge from "../components/AngleBadge";
import AngleCoverageBadge from "../components/AngleCoverageBadge";
import { angleLabels } from "../data/exercises";
import { getUnifiedExercises, normalizeSearchText } from "../data/exerciseCatalog";
import { sanitizeExerciseList } from "../store/helpers";
import { Button, Chip, IconButton, SegmentedControl } from "../components/ui";

const muscleGroups = [
  "Chest",
  "Back",
  "Shoulders",
  "Arms",
  "Legs",
  "Glutes",
  "Forearms",
  "Core",
];

const equipmentOptions = [
  { id: "all", label: "All" },
  { id: "barbell", label: "Barbell" },
  { id: "dumbbell", label: "Dumbbell" },
  { id: "cable", label: "Cable" },
  { id: "machine", label: "Machine" },
  { id: "bodyweight", label: "Bodyweight" },
];

export default function ManageExercises() {
  const navigate = useNavigate();
  const rawExercises = useWorkoutStore((s) => s.exercises);
  const programs = useWorkoutStore((s) => s.programs);
  const updateProgram = useWorkoutStore((s) => s.updateProgram);
  const addExercise = useWorkoutStore((s) => s.addExercise);
  const updateExercise = useWorkoutStore((s) => s.updateExercise);
  const deleteExercise = useWorkoutStore((s) => s.deleteExercise);

  const exercises = useMemo(
    () => getUnifiedExercises(sanitizeExerciseList(rawExercises)),
    [rawExercises],
  );

  const programList = useMemo(() => Object.values(programs), [programs]);
  const [selectedProgramId, setSelectedProgramId] = useState(
    programList[0]?.id || null,
  );
  const selectedProgram = programs[selectedProgramId];

  const [search, setSearch] = useState("");
  const [selectedEquipment, setSelectedEquipment] = useState("all");
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [view, setView] = useState("program");
  const [visibleCap, setVisibleCap] = useState(40);

  const [form, setForm] = useState({
    name: "",
    nameAr: "",
    muscle: "Chest",
    equipment: "barbell",
    targetAngle: "mid_chest",
    tips: "",
    default_sets: 3,
    default_reps: 10,
  });

  const programMuscles = useMemo(
    () => selectedProgram?.muscles || [],
    [selectedProgram],
  );

  const currentProgramExerciseObjs = useMemo(() => {
    if (!selectedProgram?.exercises) return [];
    const map = new Map(exercises.map((e) => [e.id, e]));
    return selectedProgram.exercises.map((id) => map.get(id)).filter(Boolean);
  }, [selectedProgram, exercises]);

  const matchExercise = (ex, query, equipment) => {
    if (equipment !== "all" && ex.equipment !== equipment) {
      return false;
    }
    if (!query) return true;
    const q = normalizeSearchText(query);
    const angleObj = ex.targetAngle ? angleLabels[ex.targetAngle] : null;
    const hay = normalizeSearchText(
      [
        ex.name,
        ex.nameAr,
        ...(ex.aliases || []),
        ex.targetAngle,
        ex.muscle,
        ex.primaryMuscle,
        ...(ex.anatomicalPrimary || []),
        ex.equipment,
        angleObj?.en,
        angleObj?.ar,
      ]
        .filter(Boolean)
        .join(" "),
    );
    return hay.includes(q);
  };

  const availableExercises = useMemo(() => {
    if (!selectedProgram) return [];
    return exercises.filter((ex) => {
      const matchMuscle =
        programMuscles.length === 0 || programMuscles.includes(ex.muscle);
      return matchMuscle && matchExercise(ex, search, selectedEquipment);
    });
  }, [exercises, selectedProgram, programMuscles, search, selectedEquipment]);

  const allExercisesFiltered = useMemo(
    () =>
      exercises.filter((ex) => matchExercise(ex, search, selectedEquipment)),
    [exercises, search, selectedEquipment],
  );

  const allExercisesGrouped = useMemo(() => {
    return allExercisesFiltered.slice(0, visibleCap).reduce((acc, ex) => {
      const m = ex.muscle || "Chest";
      if (!acc[m]) acc[m] = [];
      acc[m].push(ex);
      return acc;
    }, {});
  }, [allExercisesFiltered, visibleCap]);

  const isInProgram = (exerciseId) => {
    return selectedProgram?.exercises?.includes(exerciseId) || false;
  };

  const toggleExerciseInProgram = (exerciseId) => {
    if (!selectedProgram) return;
    const currentExercises = [...(selectedProgram.exercises || [])];
    const idx = currentExercises.indexOf(exerciseId);
    if (idx >= 0) {
      currentExercises.splice(idx, 1);
    } else {
      currentExercises.push(exerciseId);
    }
    const deduplicated = Array.from(new Set(currentExercises));
    updateProgram(selectedProgramId, { exercises: deduplicated });
  };

  const programExercises = useMemo(() => {
    if (!selectedProgram) return [];
    const seen = new Set();
    const list = [];
    for (const id of selectedProgram.exercises || []) {
      if (!seen.has(id)) {
        seen.add(id);
        const ex = exercises.find((e) => e.id === id);
        if (ex) list.push(ex);
      }
    }
    return list;
  }, [selectedProgram, exercises]);

  const resetForm = () => {
    setForm({
      name: "",
      nameAr: "",
      muscle: programMuscles[0] || "Chest",
      equipment: "barbell",
      targetAngle: "mid_chest",
      tips: "",
      default_sets: 3,
      default_reps: 10,
    });
    setShowAddForm(false);
    setEditingId(null);
  };

  const handleAdd = () => {
    if (!form.name.trim()) return;
    addExercise(form);
    resetForm();
  };

  const handleStartEdit = (ex) => {
    setEditingId(ex.id);
    setForm({
      name: ex.name,
      nameAr: ex.nameAr || "",
      muscle: ex.muscle || "Chest",
      equipment: ex.equipment || "barbell",
      targetAngle: ex.targetAngle || "mid_chest",
      tips: ex.tips || "",
      default_sets: ex.default_sets || ex.defaultSets || 3,
      default_reps: ex.default_reps || ex.defaultReps || 10,
    });
    setShowAddForm(false);
  };

  const handleSaveEdit = () => {
    if (!form.name.trim()) return;
    updateExercise(editingId, form);
    resetForm();
  };

  const handleDelete = (id) => {
    deleteExercise(id);
    setDeleteConfirm(null);
  };

  return (
    <div className="px-4 sm:px-5 lg:px-6 pt-5 pb-10 max-w-6xl mx-auto space-y-5">
      {/* Header */}
      <header className="flex items-center gap-3">
        <IconButton
          aria-label="Back to Exercise Library"
          variant="secondary"
          onClick={() => navigate("/exercises")}
        >
          <ArrowLeft size={18} />
        </IconButton>
        <div className="flex-1 min-w-0">
          <h1 className="text-[20px] sm:text-[22px] font-extrabold text-text truncate tracking-tight">
            Manage Exercises
          </h1>
          <p className="text-xs text-text-muted">
            Customize program lineups and add custom movements
          </p>
        </div>
        <Button
          variant="primary"
          size="sm"
          onClick={() => {
            resetForm();
            setShowAddForm(true);
          }}
        >
          <Plus size={15} />
          New
        </Button>
      </header>

      {/* View Toggle */}
      <SegmentedControl
        ariaLabel="Manage view"
        fullWidth
        value={view}
        onChange={setView}
        options={[
          {
            value: "program",
            label: (
              <span className="inline-flex items-center gap-1.5">
                <Settings2 size={13} aria-hidden="true" />
                By Program
              </span>
            ),
          },
          {
            value: "all",
            label: (
              <span className="inline-flex items-center gap-1.5">
                <Dumbbell size={13} aria-hidden="true" />
                All Exercises
              </span>
            ),
          },
        ]}
      />

      {/* Equipment Filter Chips */}
      <div
        className="flex flex-wrap gap-1.5"
        role="group"
        aria-label="Equipment filter"
      >
        {equipmentOptions.map((opt) => (
          <Chip
            key={opt.id}
            selected={selectedEquipment === opt.id}
            onClick={() => setSelectedEquipment(opt.id)}
          >
            {opt.label}
          </Chip>
        ))}
      </div>

      {/* PROGRAM VIEW */}
      {view === "program" && (
        <>
          <div className="flex flex-wrap gap-2">
            {programList.map((prog) => {
              const isSelected = prog.id === selectedProgramId;
              return (
                <button
                  key={prog.id}
                  type="button"
                  onClick={() => setSelectedProgramId(prog.id)}
                  aria-pressed={isSelected}
                  className={`inline-flex items-center gap-2 min-h-11 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors active:scale-[0.98] border ${
                    isSelected
                      ? "bg-brand text-brand-ink border-brand"
                      : "bg-surface-1 text-text-muted border-border hover:border-border-strong hover:text-text"
                  }`}
                >
                  {prog.name}
                  <span
                    className={`text-[11px] tabular-nums font-bold px-1.5 py-0.5 rounded-md ${
                      isSelected
                        ? "bg-brand-ink/15 text-brand-ink"
                        : "bg-surface-2 text-text-subtle"
                    }`}
                  >
                    {prog.exercises?.length || 0}
                  </span>
                </button>
              );
            })}
          </div>

          <AngleCoverageBadge
            exercises={currentProgramExerciseObjs}
            programContext={selectedProgram?.id || selectedProgram?.name}
            onSelectSuggestion={(_angleId, suggestedEx) => {
              if (suggestedEx?.id) toggleExerciseInProgram(suggestedEx.id);
            }}
          />

          <div className="relative">
            <Search
              size={16}
              className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-text-subtle"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search program exercises"
              placeholder={`Search ${programMuscles.join(", ") || "all"} exercises (EN / عربي / Angle / Equipment)...`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="min-h-11 w-full bg-surface-2 border border-border rounded-xl py-2.5 ps-10 pe-3 text-sm text-text focus:outline-none focus:border-brand placeholder:text-text-subtle"
            />
          </div>

          {selectedProgram && programExercises.length > 0 && (
            <div className="bg-surface-1 rounded-2xl border border-border p-3.5 space-y-2.5 shadow-[var(--shadow-card)]">
              <p className="text-[11px] text-text-subtle uppercase tracking-[0.06em] font-semibold">
                Current Lineup —{" "}
                <span className="tabular-nums">{programExercises.length}</span>{" "}
                exercises
              </p>
              <div className="flex flex-wrap gap-1.5">
                {programExercises.map((ex, i) => (
                  <span
                    key={ex.id}
                    className="inline-flex items-center gap-1.5 text-xs bg-surface-2 text-text px-2.5 py-1.5 rounded-lg border border-border"
                  >
                    <span className="text-[11px] text-text-subtle tabular-nums font-bold">
                      {i + 1}
                    </span>
                    {ex.name}
                    <button
                      type="button"
                      onClick={() => toggleExerciseInProgram(ex.id)}
                      className="text-text-subtle hover:text-danger transition-colors ms-0.5 p-0.5"
                      aria-label={`Remove ${ex.name}`}
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {availableExercises.slice(0, visibleCap).map((ex) => {
              const selected = isInProgram(ex.id);
              return (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => toggleExerciseInProgram(ex.id)}
                  aria-pressed={selected}
                  className={`w-full min-h-16 flex items-center gap-3 p-3 rounded-2xl border transition-colors active:scale-[0.99] text-start group ${
                    selected
                      ? "bg-brand/10 border-brand/40"
                      : "bg-surface-1 border-border hover:border-border-strong"
                  }`}
                >
                  <div
                    className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                      selected
                        ? "bg-brand text-brand-ink"
                        : "bg-surface-2 border border-border-strong text-transparent"
                    }`}
                  >
                    <Check size={14} strokeWidth={3} />
                  </div>

                  <ExerciseImage
                    exercise={ex}
                    className="w-12 h-12 rounded-xl object-contain bg-surface-2 border border-border p-1 shrink-0"
                    compact
                  />

                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate text-text">
                      {ex.name}
                    </p>
                    {ex.nameAr && (
                      <p
                        className="text-xs text-text-muted truncate"
                        dir="rtl"
                        lang="ar"
                      >
                        {ex.nameAr}
                      </p>
                    )}
                    <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                      <span className="text-[10px] text-text-muted bg-surface-2 px-1.5 py-0.5 rounded border border-border uppercase font-semibold">
                        {ex.equipment || "barbell"}
                      </span>
                      {ex.targetAngle && (
                        <AngleBadge angle={ex.targetAngle} size="sm" />
                      )}
                      <span className="text-[11px] text-text-subtle tabular-nums">
                        {ex.default_sets || ex.defaultSets || 3}×
                        {ex.default_reps || ex.defaultReps || 10}
                      </span>
                    </div>
                  </div>

                  {selected && (
                    <span className="text-xs font-bold tabular-nums text-brand bg-brand/15 w-6 h-6 rounded-md flex items-center justify-center shrink-0">
                      {(selectedProgram?.exercises?.indexOf(ex.id) ?? -1) + 1}
                    </span>
                  )}
                </button>
              );
            })}

            {availableExercises.length === 0 && (
              <div className="col-span-full text-center py-10 text-text-muted text-sm rounded-2xl border border-dashed border-border">
                No exercises found matching current filters
              </div>
            )}
          </div>

          {availableExercises.length > visibleCap && (
            <div className="flex justify-center pt-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setVisibleCap((n) => n + 40)}
              >
                Show more ({Math.min(visibleCap, availableExercises.length)} of{" "}
                {availableExercises.length})
              </Button>
            </div>
          )}
        </>
      )}

      {/* ALL EXERCISES VIEW */}
      {view === "all" && (
        <>
          <div className="relative">
            <Search
              size={16}
              className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-text-subtle"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search all exercises"
              placeholder="Search all exercises (EN / عربي / Angle / Equipment)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="min-h-11 w-full bg-surface-2 border border-border rounded-xl py-2.5 ps-10 pe-3 text-sm text-text focus:outline-none focus:border-brand placeholder:text-text-subtle"
            />
          </div>

          <div className="space-y-6">
            {Object.entries(allExercisesGrouped).map(([muscle, items]) => (
              <section key={muscle} className="space-y-2.5">
                <div className="flex items-center gap-2 px-1">
                  <span className="w-2 h-2 rounded-full bg-brand" />
                  <h2 className="text-xs font-bold text-text-muted uppercase tracking-[0.06em]">
                    {muscle}
                  </h2>
                  <span className="text-[11px] text-text-subtle bg-surface-2 border border-border px-2 py-0.5 rounded-full tabular-nums">
                    {items.length}
                  </span>
                  <div className="h-px bg-border flex-1" />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {items.map((ex) => (
                    <div
                      key={ex.id}
                      className="flex items-center gap-3 bg-surface-1 p-3 rounded-2xl border border-border hover:border-border-strong transition-colors"
                    >
                      <ExerciseImage
                        exercise={ex}
                        className="w-12 h-12 rounded-xl object-contain bg-surface-2 border border-border p-1 shrink-0"
                        compact
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-text truncate">
                          {ex.name}
                        </p>
                        {ex.nameAr && (
                          <p
                            className="text-xs text-text-muted truncate"
                            dir="rtl"
                            lang="ar"
                          >
                            {ex.nameAr}
                          </p>
                        )}
                        <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                          <span className="text-[10px] text-text-muted bg-surface-2 px-1.5 py-0.5 rounded border border-border uppercase font-semibold">
                            {ex.equipment || "barbell"}
                          </span>
                          {ex.targetAngle && (
                            <AngleBadge angle={ex.targetAngle} size="sm" />
                          )}
                          {ex.isCustom && (
                            <span className="text-[10px] text-brand bg-brand/10 px-1.5 py-0.5 rounded-full border border-brand/25 font-semibold">
                              Custom
                            </span>
                          )}
                        </div>
                      </div>

                      {ex.source !== "talktofit" && ex.source !== "movekit" && (
                        <div className="flex gap-1 shrink-0">
                          <IconButton
                            size="sm"
                            variant="secondary"
                            onClick={() => handleStartEdit(ex)}
                            aria-label={`Edit ${ex.name}`}
                          >
                            <Pencil size={14} />
                          </IconButton>
                          <IconButton
                            size="sm"
                            variant="ghost"
                            onClick={() => setDeleteConfirm(ex.id)}
                            aria-label={`Delete ${ex.name}`}
                            className="text-text-subtle hover:text-danger hover:bg-danger/10"
                          >
                            <Trash2 size={14} />
                          </IconButton>
                        </div>
                      )}
                      {(ex.source === "talktofit" || ex.source === "movekit") && (
                        <span className="shrink-0 rounded-full border border-brand/30 bg-brand/10 px-2 py-0.5 text-[10px] font-bold text-brand">
                          3D
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            ))}

            {Object.keys(allExercisesGrouped).length === 0 && (
              <div className="text-center py-12 text-text-muted text-sm rounded-2xl border border-dashed border-border">
                No exercises found matching current filters
              </div>
            )}

            {allExercisesFiltered.length > visibleCap && (
              <div className="flex justify-center pt-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setVisibleCap((n) => n + 40)}
                >
                  Show more ({Math.min(visibleCap, allExercisesFiltered.length)}{" "}
                  of {allExercisesFiltered.length})
                </Button>
              </div>
            )}
          </div>
        </>
      )}

      {/* Add/Edit Bottom Sheet / Modal */}
      {(showAddForm || editingId) && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm sm:p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-label={editingId ? "Edit Exercise" : "New Exercise"}
            className="bg-surface-1 w-full max-w-md rounded-t-3xl sm:rounded-2xl border-t sm:border border-border-strong p-5 space-y-4 animate-sheetUp max-h-[90dvh] overflow-y-auto shadow-[var(--shadow-sheet)]"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-text">
                {editingId ? "Edit Exercise" : "New Exercise"}
              </h3>
              <IconButton
                size="sm"
                variant="secondary"
                onClick={resetForm}
                aria-label="Cancel"
              >
                <X size={16} />
              </IconButton>
            </div>

            <input
              type="text"
              placeholder="Exercise name (English)"
              aria-label="Exercise name (English)"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="min-h-11 w-full bg-surface-2 border border-border rounded-xl px-3.5 py-2.5 text-sm text-text focus:outline-none focus:border-brand placeholder:text-text-subtle"
              autoFocus
            />

            <input
              type="text"
              placeholder="Arabic name (e.g. بنش بار مستوي)"
              aria-label="Arabic name"
              value={form.nameAr}
              dir="rtl"
              onChange={(e) => setForm({ ...form, nameAr: e.target.value })}
              className="min-h-11 w-full bg-surface-2 border border-border rounded-xl px-3.5 py-2.5 text-sm text-text focus:outline-none focus:border-brand placeholder:text-text-subtle"
            />

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-xs font-medium text-text-muted mb-1 block">
                  Muscle Group
                </label>
                <div className="relative">
                  <select
                    value={form.muscle}
                    onChange={(e) =>
                      setForm({ ...form, muscle: e.target.value })
                    }
                    className="min-h-11 w-full appearance-none bg-surface-2 border border-border rounded-xl px-3 py-2 text-sm text-text focus:outline-none focus:border-brand"
                    title="Select muscle group"
                  >
                    {muscleGroups.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={14}
                    className="absolute end-3 top-1/2 -translate-y-1/2 text-text-subtle pointer-events-none"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-text-muted mb-1 block">
                  Equipment
                </label>
                <div className="relative">
                  <select
                    value={form.equipment}
                    onChange={(e) =>
                      setForm({ ...form, equipment: e.target.value })
                    }
                    className="min-h-11 w-full appearance-none bg-surface-2 border border-border rounded-xl px-3 py-2 text-sm text-text focus:outline-none focus:border-brand"
                    title="Select equipment"
                  >
                    {equipmentOptions
                      .filter((e) => e.id !== "all")
                      .map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.label}
                        </option>
                      ))}
                  </select>
                  <ChevronDown
                    size={14}
                    className="absolute end-3 top-1/2 -translate-y-1/2 text-text-subtle pointer-events-none"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-xs font-medium text-text-muted mb-1 block">
                  Sets
                </label>
                <input
                  type="number"
                  value={form.default_sets}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      default_sets: Number(e.target.value) || 3,
                    })
                  }
                  className="min-h-11 w-full bg-surface-2 border border-border rounded-xl px-3 py-2 text-sm tabular-nums text-text focus:outline-none focus:border-brand"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-text-muted mb-1 block">
                  Reps
                </label>
                <input
                  type="number"
                  value={form.default_reps}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      default_reps: Number(e.target.value) || 10,
                    })
                  }
                  className="min-h-11 w-full bg-surface-2 border border-border rounded-xl px-3 py-2 text-sm tabular-nums text-text focus:outline-none focus:border-brand"
                />
              </div>
            </div>

            <textarea
              placeholder="Tips / How to perform..."
              aria-label="Tips or instructions"
              value={form.tips}
              onChange={(e) => setForm({ ...form, tips: e.target.value })}
              rows={2}
              className="w-full bg-surface-2 border border-border rounded-xl px-3.5 py-3 text-sm text-text focus:outline-none focus:border-brand placeholder:text-text-subtle resize-none"
            />

            <Button
              variant="primary"
              fullWidth
              disabled={!form.name.trim()}
              onClick={editingId ? handleSaveEdit : handleAdd}
            >
              <Check size={16} />
              {editingId ? "Save Changes" : "Add Exercise"}
            </Button>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={!!deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
        onConfirm={() => handleDelete(deleteConfirm)}
        title="Delete Exercise?"
        description="This exercise will be removed from all programs. This cannot be undone."
        confirmText="Delete"
        cancelText="Cancel"
        variant="danger"
      />
    </div>
  );
}
