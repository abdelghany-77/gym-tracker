import { useState, useMemo } from "react";
import {
  Search,
  Grid,
  List,
  X,
  Settings,
  ChevronRight,
  SlidersHorizontal,
  ArrowLeftRight,
  Layers,
  User,
  Check,
} from "lucide-react";
import { Link, useParams, useNavigate } from "react-router-dom";
import useWorkoutStore from "../store/workoutStore";
import ExerciseImage from "../components/ExerciseImage";
import ExerciseDetails from "../components/ExerciseDetails";
import AnatomyBodyMap from "../components/AnatomyBodyMap";
import ExerciseCompareModal from "../components/ExerciseCompareModal";
import { getExerciseMediaInfo } from "../utils/imageUtil";
import { getAngleLabel } from "../utils/angleUtils";
import { Button, Chip, EmptyState } from "../components/ui";

const DIFFICULTY_OPTIONS = [
  { id: "All", label: "All levels" },
  { id: "beginner", label: "Beginner" },
  { id: "intermediate", label: "Intermediate" },
  { id: "advanced", label: "Advanced" },
];

const PAGE_SIZE = 24;

export default function ExerciseLibrary() {
  const { exerciseId: routeExerciseId } = useParams();
  const navigate = useNavigate();
  const exercises = useWorkoutStore((s) => s.exercises);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedMuscle, setSelectedMuscle] = useState("All");
  const [selectedAngle, setSelectedAngle] = useState("All");
  const [selectedEquipment, setSelectedEquipment] = useState("All");
  const [selectedDifficulty, setSelectedDifficulty] = useState("All");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [showBodyMap, setShowBodyMap] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 1024 : true,
  );
  const [viewMode, setViewMode] = useState("grid");
  const [selectedId, setSelectedId] = useState(() => routeExerciseId || null);
  const [prevRouteExId, setPrevRouteExId] = useState(routeExerciseId);
  if (routeExerciseId !== prevRouteExId) {
    setPrevRouteExId(routeExerciseId);
    setSelectedId(routeExerciseId || null);
  }
  const [compareIds, setCompareIds] = useState([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);
  const filterSignature = `${searchTerm}|${selectedMuscle}|${selectedAngle}|${selectedEquipment}|${selectedDifficulty}|${verifiedOnly}`;
  const [prevFilterSig, setPrevFilterSig] = useState(filterSignature);
  if (filterSignature !== prevFilterSig) {
    setPrevFilterSig(filterSignature);
    setVisibleLimit(PAGE_SIZE);
  }

  const closeExerciseDetail = () => {
    setSelectedId(null);
    if (routeExerciseId) {
      navigate("/exercises", { replace: true });
    }
  };

  const selectedExercise = exercises.find(
    (exercise) => exercise.id === selectedId,
  );

  const countsByMuscle = useMemo(() => {
    const counts = {};
    for (const ex of exercises) {
      if (ex.muscle) counts[ex.muscle] = (counts[ex.muscle] || 0) + 1;
    }
    return counts;
  }, [exercises]);

  const verifiedCount = useMemo(
    () =>
      exercises.filter((ex) => getExerciseMediaInfo(ex).hasVerifiedAnatomy)
        .length,
    [exercises],
  );

  const muscles = useMemo(
    () => [
      "All",
      ...new Set(exercises.map((exercise) => exercise.muscle).filter(Boolean)),
    ],
    [exercises],
  );

  const availableAngles = useMemo(() => {
    const scoped =
      selectedMuscle === "All"
        ? exercises
        : exercises.filter((ex) => ex.muscle === selectedMuscle);
    const unique = Array.from(
      new Set(scoped.map((ex) => ex.targetAngle).filter(Boolean)),
    );
    return unique.sort((a, b) => {
      const la = getAngleLabel(a)?.en || a;
      const lb = getAngleLabel(b)?.en || b;
      return la.localeCompare(lb);
    });
  }, [exercises, selectedMuscle]);

  const equipment = useMemo(
    () =>
      [
        ...new Set(
          exercises.map((exercise) => exercise.equipment).filter(Boolean),
        ),
      ].sort(),
    [exercises],
  );

  const handleMuscleSelect = (muscle) => {
    setSelectedMuscle(muscle);
    setSelectedAngle("All");
  };

  const filteredExercises = useMemo(() => {
    const words = searchTerm
      .trim()
      .toLocaleLowerCase()
      .split(/\s+/)
      .filter(Boolean);
    return exercises.filter((exercise) => {
      const angleText = getAngleLabel(exercise.targetAngle);
      const searchable = [
        exercise.name,
        exercise.nameAr,
        exercise.muscle,
        exercise.equipment,
        exercise.primaryTarget,
        angleText?.en,
        angleText?.ar,
      ]
        .filter(Boolean)
        .join(" ")
        .toLocaleLowerCase();

      const media = getExerciseMediaInfo(exercise);
      return (
        words.every((word) => searchable.includes(word)) &&
        (selectedMuscle === "All" || exercise.muscle === selectedMuscle) &&
        (selectedAngle === "All" || exercise.targetAngle === selectedAngle) &&
        (selectedEquipment === "All" ||
          exercise.equipment === selectedEquipment) &&
        (selectedDifficulty === "All" ||
          (exercise.difficulty || "intermediate") === selectedDifficulty) &&
        (!verifiedOnly || media.hasVerifiedAnatomy)
      );
    });
  }, [
    exercises,
    searchTerm,
    selectedMuscle,
    selectedAngle,
    selectedEquipment,
    selectedDifficulty,
    verifiedOnly,
  ]);

  const visibleExercises = useMemo(
    () => filteredExercises.slice(0, visibleLimit),
    [filteredExercises, visibleLimit],
  );

  const groupedExercises = useMemo(
    () =>
      visibleExercises.reduce((groups, exercise) => {
        const muscle = exercise.muscle || "Other";
        (groups[muscle] ||= []).push(exercise);
        return groups;
      }, {}),
    [visibleExercises],
  );

  const clearFilters = () => {
    setSearchTerm("");
    setSelectedMuscle("All");
    setSelectedAngle("All");
    setSelectedEquipment("All");
    setSelectedDifficulty("All");
    setVerifiedOnly(false);
  };

  const hasFilters =
    Boolean(searchTerm) ||
    selectedMuscle !== "All" ||
    selectedAngle !== "All" ||
    selectedEquipment !== "All" ||
    selectedDifficulty !== "All" ||
    verifiedOnly;

  const toggleCompare = (exerciseId) => {
    setCompareIds((prev) => {
      if (prev.includes(exerciseId)) {
        return prev.filter((id) => id !== exerciseId);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), exerciseId];
      }
      return [...prev, exerciseId];
    });
  };

  const openCompareForExercise = (exercise) => {
    const sameAngleAlternatives = exercises
      .filter(
        (candidate) =>
          candidate.id !== exercise.id &&
          candidate.targetAngle === exercise.targetAngle,
      )
      .slice(0, 2)
      .map((candidate) => candidate.id);

    const fallbackSameMuscle =
      sameAngleAlternatives.length === 0
        ? exercises
            .filter(
              (candidate) =>
                candidate.id !== exercise.id &&
                candidate.muscle === exercise.muscle,
            )
            .slice(0, 1)
            .map((candidate) => candidate.id)
        : [];

    setSelectedId(null);
    setCompareIds([
      exercise.id,
      ...sameAngleAlternatives,
      ...fallbackSameMuscle,
    ]);
    setCompareOpen(true);
  };

  const handleOpenCompareBar = () => {
    if (compareIds.length === 1) {
      const base = exercises.find((ex) => ex.id === compareIds[0]);
      if (base) {
        const peer = exercises.find(
          (ex) => ex.id !== base.id && ex.targetAngle === base.targetAngle,
        );
        if (peer) {
          setCompareIds([base.id, peer.id]);
        }
      }
    }
    setCompareOpen(true);
  };

  return (
    <div
      className={`mx-auto max-w-6xl px-4 sm:px-5 lg:px-6 pt-5 pb-10 space-y-5 ${
        compareIds.length > 0 ? "pb-28" : ""
      }`}
    >
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.06em] text-text-subtle mb-1">
            Exercise Encyclopedia
          </p>
          <h1 className="text-[22px] sm:text-[26px] font-extrabold text-text tracking-tight">
            Exercise Library
          </h1>
          <p className="mt-1 text-sm text-text-muted">
            Explore{" "}
            <span className="font-semibold text-text tabular-nums">
              {exercises.length}
            </span>{" "}
            exercises ({verifiedCount} with verified anatomy illustrations).
            Open any movement for setup, cues, and comparisons.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowBodyMap((v) => !v)}
            aria-pressed={showBodyMap}
            className={`inline-flex min-h-11 items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
              showBodyMap
                ? "border-brand/40 bg-brand/15 text-brand"
                : "border-border bg-surface-1 text-text-muted hover:text-text hover:border-border-strong"
            }`}
          >
            <User size={15} aria-hidden="true" />
            Body Map
          </button>
          <Link
            to="/exercises/manage"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-surface-1 px-3.5 py-2 text-xs font-semibold text-text hover:border-border-strong hover:bg-surface-2 transition-colors"
          >
            <Settings size={15} aria-hidden="true" /> Manage
          </Link>
        </div>
      </header>

      {/* Interactive Body Map + Multi-Dimensional Filters */}
      <div
        className={`grid gap-4 ${
          showBodyMap ? "grid-cols-1 lg:grid-cols-[310px_1fr]" : "grid-cols-1"
        }`}
      >
        {showBodyMap && (
          <AnatomyBodyMap
            selectedMuscle={selectedMuscle}
            onSelectMuscle={handleMuscleSelect}
            countsByMuscle={countsByMuscle}
          />
        )}

        <section
          aria-label="Exercise filters"
          className="space-y-4 rounded-2xl border border-border bg-surface-1 p-4 flex flex-col justify-between shadow-[var(--shadow-card)]"
        >
          <div className="space-y-3">
            {/* Search row */}
            <div className="relative">
              <Search
                size={18}
                className="pointer-events-none absolute start-3.5 top-3.5 text-text-subtle"
                aria-hidden="true"
              />
              <label htmlFor="exercise-search" className="sr-only">
                Search exercises
              </label>
              <input
                id="exercise-search"
                type="search"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search by name (EN / AR), muscle angle, or equipment…"
                className="min-h-11 w-full rounded-xl border border-border bg-surface-2 py-2.5 ps-10 pe-11 text-sm text-text placeholder:text-text-subtle focus:border-brand focus:outline-none transition-colors"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm("")}
                  aria-label="Clear search"
                  className="absolute end-0 top-0 flex h-11 w-11 items-center justify-center text-text-subtle hover:text-text"
                >
                  <X size={18} />
                </button>
              )}
            </div>

            {/* Angle, Equipment, Difficulty Selects */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <label className="flex flex-col gap-1 text-xs font-medium text-text-muted">
                <span>Muscle Angle / Emphasis</span>
                <select
                  aria-label="Muscle Angle"
                  value={selectedAngle}
                  onChange={(event) => setSelectedAngle(event.target.value)}
                  className="min-h-11 rounded-xl border border-border bg-surface-2 px-3 py-2 text-sm text-text focus:border-brand focus:outline-none"
                >
                  <option value="All">All angles</option>
                  {availableAngles.map((angle) => {
                    const label = getAngleLabel(angle);
                    return (
                      <option key={angle} value={angle}>
                        {label?.en || angle}
                      </option>
                    );
                  })}
                </select>
              </label>

              <label className="flex flex-col gap-1 text-xs font-medium text-text-muted">
                <span className="flex items-center gap-1">
                  <SlidersHorizontal size={12} aria-hidden="true" />
                  Equipment
                </span>
                <select
                  aria-label="Equipment"
                  value={selectedEquipment}
                  onChange={(event) => setSelectedEquipment(event.target.value)}
                  className="min-h-11 rounded-xl border border-border bg-surface-2 px-3 py-2 text-sm text-text capitalize focus:border-brand focus:outline-none"
                >
                  <option value="All">All equipment</option>
                  {equipment.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1 text-xs font-medium text-text-muted">
                <span>Difficulty</span>
                <select
                  aria-label="Difficulty"
                  value={selectedDifficulty}
                  onChange={(event) =>
                    setSelectedDifficulty(event.target.value)
                  }
                  className="min-h-11 rounded-xl border border-border bg-surface-2 px-3 py-2 text-sm text-text focus:border-brand focus:outline-none"
                >
                  {DIFFICULTY_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          {/* Muscle Filter Chips + Verified Dual-Media Toggle */}
          <div className="space-y-3 pt-1">
            <div
              className="flex flex-wrap gap-1.5"
              role="group"
              aria-label="Muscle group"
            >
              {muscles.map((muscle) => (
                <Chip
                  key={muscle}
                  selected={selectedMuscle === muscle}
                  onClick={() => handleMuscleSelect(muscle)}
                >
                  {muscle}
                </Chip>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
              <button
                type="button"
                aria-pressed={verifiedOnly}
                onClick={() => setVerifiedOnly((v) => !v)}
                className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  verifiedOnly
                    ? "border-brand bg-brand text-brand-ink"
                    : "border-border bg-surface-2 text-text-muted hover:border-border-strong hover:text-text"
                }`}
              >
                <Layers size={14} aria-hidden="true" />
                Verified Anatomy ({verifiedCount})
              </button>
              <span className="text-xs text-text-subtle">
                Select up to 3 cards to compare side-by-side
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Results Count + View Switcher */}
      <div className="flex items-center justify-between gap-3">
        <p role="status" className="text-sm text-text-muted tabular-nums">
          <span className="font-semibold text-text">
            {filteredExercises.length}
          </span>{" "}
          {filteredExercises.length === 1 ? "exercise" : "exercises"}
          {hasFilters ? " found" : " in catalog"}
        </p>
        <div className="flex items-center gap-3">
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="min-h-11 px-2 text-xs font-semibold text-brand underline underline-offset-4 hover:opacity-85"
            >
              Reset filters
            </button>
          )}
          <div
            className="inline-flex rounded-xl border border-border bg-surface-2 p-1"
            role="group"
            aria-label="View mode"
          >
            {[
              { id: "grid", Icon: Grid },
              { id: "list", Icon: List },
            ].map(({ id, Icon }) => (
              <button
                type="button"
                key={id}
                aria-label={`${id === "grid" ? "Grid" : "List"} view`}
                aria-pressed={viewMode === id}
                onClick={() => setViewMode(id)}
                className={`flex h-9 w-10 items-center justify-center rounded-lg transition-colors ${
                  viewMode === id
                    ? "bg-surface-1 text-text shadow-xs"
                    : "text-text-subtle hover:text-text"
                }`}
              >
                <Icon size={17} />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Grouped Exercise Cards */}
      <div className="space-y-8">
        {Object.entries(groupedExercises).map(([muscle, group]) => (
          <section
            key={muscle}
            aria-label={`${muscle} exercises`}
            className="space-y-3"
          >
            <div className="flex items-center gap-3">
              <h2 className="text-base font-bold text-text">{muscle}</h2>
              <span className="text-xs font-medium text-text-subtle tabular-nums">
                {group.length} {group.length === 1 ? "exercise" : "exercises"}
              </span>
              <div className="h-px bg-border flex-1" />
            </div>
            <div
              className={
                viewMode === "grid"
                  ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3"
                  : "grid gap-2.5"
              }
            >
              {group.map((exercise) => {
                const media = getExerciseMediaInfo(exercise);
                const angleLabel = getAngleLabel(exercise.targetAngle);
                const isCompared = compareIds.includes(exercise.id);
                const metaLine = [
                  angleLabel?.en,
                  exercise.equipment || "Bodyweight",
                  exercise.difficulty || "intermediate",
                ]
                  .filter(Boolean)
                  .join(" · ");

                return (
                  <article
                    key={exercise.id}
                    className={`group overflow-hidden rounded-2xl border bg-surface-1 transition-colors shadow-[var(--shadow-card)] ${
                      isCompared
                        ? "border-brand"
                        : "border-border hover:border-border-strong"
                    } ${
                      viewMode === "list"
                        ? "flex items-center gap-3 p-3"
                        : "flex flex-col"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedId(exercise.id)}
                      aria-label={`View ${exercise.name} details`}
                      aria-haspopup="dialog"
                      className={`text-start focus-visible:outline-none ${
                        viewMode === "list"
                          ? "flex min-w-0 flex-1 items-center gap-3"
                          : "flex flex-1 flex-col"
                      }`}
                    >
                      {media.hasVerifiedAnatomy ? (
                        <div
                          className={`relative overflow-hidden bg-surface-2 ${
                            viewMode === "grid"
                              ? "aspect-[16/10] w-full border-b border-border"
                              : "h-20 w-24 shrink-0 rounded-xl border border-border"
                          }`}
                        >
                          <img
                            src={media.anatomyUrl}
                            alt={`${exercise.name} anatomical target`}
                            className="h-full w-full object-contain"
                            loading="lazy"
                            decoding="async"
                          />
                        </div>
                      ) : (
                        <ExerciseImage
                          exercise={exercise}
                          compact={viewMode === "list"}
                          className={
                            viewMode === "grid"
                              ? "aspect-[16/10] w-full border-b border-border p-2 bg-surface-2"
                              : "h-20 w-24 shrink-0 rounded-xl p-1 bg-surface-2 border border-border"
                          }
                        />
                      )}

                      <div
                        className={`min-w-0 flex-1 ${
                          viewMode === "grid" ? "p-3.5" : "py-1"
                        }`}
                      >
                        <p className="font-bold leading-snug text-text group-hover:text-brand transition-colors text-sm">
                          {exercise.name}
                        </p>
                        {exercise.nameAr && (
                          <p
                            lang="ar"
                            dir="rtl"
                            className="mt-1 text-xs leading-relaxed text-text-muted"
                          >
                            {exercise.nameAr}
                          </p>
                        )}
                        <p className="mt-2 text-xs text-text-subtle capitalize">
                          {metaLine}
                        </p>
                        {media.hasVerifiedAnatomy && (
                          <p className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-semibold text-brand">
                            <Layers size={12} aria-hidden="true" />
                            Verified Anatomy
                          </p>
                        )}
                      </div>
                    </button>

                    {/* Independent accessible Compare action */}
                    <div
                      className={
                        viewMode === "grid"
                          ? "border-t border-border px-3 py-2 flex items-center justify-between"
                          : "flex shrink-0 items-center gap-1.5"
                      }
                    >
                      <button
                        type="button"
                        onClick={() => toggleCompare(exercise.id)}
                        aria-pressed={isCompared}
                        aria-label={
                          isCompared
                            ? `Remove ${exercise.name} from comparison`
                            : `Add ${exercise.name} to comparison`
                        }
                        className={`inline-flex min-h-10 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                          isCompared
                            ? "border-brand bg-brand text-brand-ink"
                            : "border-border bg-surface-2 text-text-muted hover:border-border-strong hover:text-text"
                        }`}
                      >
                        {isCompared ? (
                          <Check size={13} aria-hidden="true" />
                        ) : (
                          <ArrowLeftRight size={13} aria-hidden="true" />
                        )}
                        {isCompared ? "Selected" : "Compare"}
                      </button>

                      {viewMode === "list" && (
                        <button
                          type="button"
                          onClick={() => setSelectedId(exercise.id)}
                          aria-label={`Open ${exercise.name}`}
                          className="flex h-10 w-10 items-center justify-center rounded-lg text-text-subtle hover:text-text"
                        >
                          <ChevronRight size={18} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ))}

        {filteredExercises.length > visibleLimit && (
          <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
            <Button
              variant="primary"
              className="w-full sm:w-auto"
              onClick={() => setVisibleLimit((n) => n + PAGE_SIZE)}
            >
              Show more ({visibleExercises.length} of {filteredExercises.length})
            </Button>
            <Button
              variant="secondary"
              className="w-full sm:w-auto"
              onClick={() => setVisibleLimit(filteredExercises.length)}
            >
              Show all ({filteredExercises.length})
            </Button>
          </div>
        )}

        {filteredExercises.length === 0 && (
          <EmptyState
            icon={<Search size={24} />}
            title="No exercises found"
            description="Try another name, muscle angle, difficulty, or equipment type."
            action={
              <Button variant="secondary" onClick={clearFilters}>
                Clear filters
              </Button>
            }
          />
        )}
      </div>

      {/* Compact Sticky Comparison Bar */}
      {compareIds.length > 0 && (
        <div
          role="region"
          aria-label="Selected exercises for comparison"
          className="fixed bottom-20 lg:bottom-5 start-4 end-4 z-40 mx-auto max-w-xl rounded-2xl border border-border-strong bg-surface-1/95 px-4 py-2.5 shadow-[var(--shadow-sheet)] backdrop-blur-md flex items-center justify-between gap-3"
        >
          <div className="min-w-0 text-xs text-text-muted">
            <span className="font-bold text-text tabular-nums">
              {compareIds.length}/3
            </span>{" "}
            selected to compare
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setCompareIds([])}
            >
              Clear
            </Button>
            <Button variant="primary" size="sm" onClick={handleOpenCompareBar}>
              <ArrowLeftRight size={14} aria-hidden="true" />
              Compare now
            </Button>
          </div>
        </div>
      )}

      <ExerciseDetails
        exercise={selectedExercise}
        isOpen={Boolean(selectedExercise)}
        onClose={closeExerciseDetail}
        onCompareAlternatives={openCompareForExercise}
      />

      <ExerciseCompareModal
        isOpen={compareOpen}
        onClose={() => setCompareOpen(false)}
        selectedIds={compareIds}
        allExercises={exercises}
        onChangeIds={setCompareIds}
        onOpenDetails={(id) => setSelectedId(id)}
      />
    </div>
  );
}
