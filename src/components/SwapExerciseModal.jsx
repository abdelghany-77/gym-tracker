import { useState, useMemo } from "react";
import { createPortal } from "react-dom";
import {
  X,
  ArrowLeftRight,
  Search,
  Dumbbell,
  Filter,
  ChevronDown,
  Check,
  Zap,
  Home,
  Building2,
} from "lucide-react";
import useWorkoutStore from "../store/workoutStore";
import ExerciseImage from "./ExerciseImage";
import { getAngleLabel } from "../utils/angleUtils";
import { haptics } from "../utils/haptics";
import {
  getUnifiedExercises,
  getSmartSwapAlternatives,
  normalizeSearchText,
  enrichExercise,
  isHomeFriendlyExercise,
} from "../data/exerciseCatalog";
import AngleBadge from "./AngleBadge";
import { useOverlayBackHandler } from "../utils/navigationStack";

export default function SwapExerciseModal({
  isOpen,
  onClose,
  exerciseIndex,
  currentExerciseId,
  filterAngle = null,
}) {
  const storeExercises = useWorkoutStore((s) => s.exercises);
  const swapExercise = useWorkoutStore((s) => s.swapExercise);
  const getExerciseById = useWorkoutStore((s) => s.getExerciseById);
  const [search, setSearch] = useState("");
  const [permanent, setPermanent] = useState(false);
  const [showAllMuscle, setShowAllMuscle] = useState(false);
  const [locationFilter, setLocationFilter] = useState("All"); // All | home | gym

  useOverlayBackHandler(isOpen, onClose);

  const exercises = useMemo(
    () => (isOpen ? getUnifiedExercises(storeExercises) : []),
    [isOpen, storeExercises],
  );

  const locationFilteredPool = useMemo(() => {
    if (locationFilter === "home") {
      return exercises.filter(isHomeFriendlyExercise);
    }
    if (locationFilter === "gym") {
      return exercises.filter((ex) => !isHomeFriendlyExercise(ex));
    }
    return exercises;
  }, [exercises, locationFilter]);

  const currentExercise = useMemo(() => {
    if (!isOpen) return null;
    const raw = getExerciseById(currentExerciseId);
    return raw ? enrichExercise(raw) : null;
  }, [isOpen, getExerciseById, currentExerciseId]);

  const targetAngle = filterAngle || currentExercise?.targetAngle || "";
  const targetMuscle =
    currentExercise?.primaryMuscle ||
    currentExercise?.muscle?.toLowerCase() ||
    "";

  const smartAlternatives = useMemo(
    () =>
      isOpen
        ? getSmartSwapAlternatives(currentExerciseId, locationFilteredPool, 8)
        : [],
    [isOpen, currentExerciseId, locationFilteredPool],
  );

  const alternatives = useMemo(() => {
    if (!isOpen) return [];
    const q = normalizeSearchText(search);
    return locationFilteredPool
      .filter((ex) => {
        if (ex.id === currentExerciseId) return false;

        if (filterAngle) {
          if (ex.targetAngle !== filterAngle) return false;
        } else if (!q) {
          const exMuscle = ex.primaryMuscle || ex.muscle?.toLowerCase() || "";
          if (exMuscle !== targetMuscle) return false;
          if (!showAllMuscle && targetAngle && ex.targetAngle !== targetAngle)
            return false;
        }

        if (q) {
          const hay = normalizeSearchText(
            [
              ex.name,
              ex.nameAr,
              ex.muscle,
              ex.equipment,
              ...(ex.anatomicalPrimary || []),
              ...(ex.aliases || []),
            ]
              .filter(Boolean)
              .join(" "),
          );
          return hay.includes(q);
        }
        return true;
      })
      .slice(0, 60);
  }, [
    locationFilteredPool,
    currentExerciseId,
    targetMuscle,
    targetAngle,
    showAllMuscle,
    search,
    isOpen,
    filterAngle,
  ]);

  if (!isOpen) return null;

  const handleSelect = (newExerciseId) => {
    haptics.medium();
    swapExercise(exerciseIndex, newExerciseId, permanent);
    setSearch("");
    setShowAllMuscle(false);
    setLocationFilter("All");
    onClose();
  };

  const angleLabel = getAngleLabel(targetAngle);

  const modalContent = (
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="bg-surface-1 w-full max-w-lg max-h-[88dvh] sm:max-h-[82vh] flex flex-col rounded-t-sheet sm:rounded-card border-t sm:border border-edge-strong shadow-elevated animate-slideUp overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="w-10 h-1 bg-edge-strong rounded-chip mx-auto mt-3 mb-1 sm:hidden shrink-0"
          aria-hidden="true"
        />

        <div className="flex items-center justify-between px-4 sm:px-5 py-3 border-b border-edge">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-input bg-brand/12 border border-brand/25 flex items-center justify-center shrink-0">
              <ArrowLeftRight
                size={17}
                className="text-brand"
                aria-hidden="true"
              />
            </div>
            <div className="min-w-0">
              <h3 className="type-section text-ink truncate">
                {filterAngle ? "Missing Angle Candidates" : "Swap Exercise"}
              </h3>
              <p
                className={`text-xs font-medium truncate ${filterAngle ? "text-warning" : "text-ink-muted"}`}
              >
                {filterAngle
                  ? `Targeting: ${angleLabel.en} (${angleLabel.ar})`
                  : "Smart angle-matched alternatives"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-10 min-h-10 -me-1.5 rounded-input flex items-center justify-center hover:bg-surface-2 text-ink-muted hover:text-ink transition-colors"
            aria-label="Close"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {currentExercise && (
          <div className="px-4 sm:px-5 pt-2.5 pb-2 bg-surface-2/40">
            <div className="flex items-center gap-2.5 p-2.5 rounded-input bg-surface-1 border border-edge">
              <ExerciseImage
                exercise={currentExercise}
                className="w-10 h-10 rounded-lg object-contain bg-base shrink-0 border border-edge p-0.5"
                compact
              />
              <div className="flex-1 min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-ink-subtle">
                  Replacing
                </p>
                <p className="text-xs sm:text-sm font-bold text-ink truncate">
                  {currentExercise.name}
                </p>
              </div>
              {currentExercise.targetAngle && (
                <AngleBadge angle={currentExercise.targetAngle} />
              )}
            </div>
          </div>
        )}

        {/* Home vs Gym Filter + Search */}
        <div className="px-4 sm:px-5 pt-2.5 pb-2 space-y-2">
          <div
            className="grid grid-cols-3 gap-1 rounded-input border border-edge bg-surface-2 p-1"
            role="group"
            aria-label="Swap training location filter"
          >
            {[
              { id: "All", en: "All", ar: "الكل", aria: "All", icon: null },
              {
                id: "home",
                en: "Home",
                ar: "البيت",
                aria: "Home · البيت",
                icon: Home,
              },
              {
                id: "gym",
                en: "Gym",
                ar: "الجيم",
                aria: "Gym · الجيم",
                icon: Building2,
              },
            ].map((opt) => {
              const Icon = opt.icon;
              const active = locationFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-label={opt.aria}
                  aria-pressed={active}
                  onClick={() => setLocationFilter(opt.id)}
                  className={`min-h-9 rounded-lg px-2 py-1 flex items-center justify-center gap-1.5 text-xs font-bold transition-colors ${
                    active
                      ? "bg-brand text-brand-ink"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  {Icon && <Icon size={12} className="shrink-0" aria-hidden="true" />}
                  <span>{opt.en}</span>
                  <span
                    lang="ar"
                    className={`text-[10px] font-semibold ${
                      active ? "opacity-90" : "opacity-65"
                    }`}
                  >
                    {opt.ar}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative">
            <Search
              size={15}
              className="absolute start-3 top-1/2 -translate-y-1/2 text-ink-subtle"
              aria-hidden="true"
            />
            <input
              type="text"
              placeholder="Search alternatives..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full min-h-10 bg-surface-2 border border-edge-strong rounded-input ps-9 pe-3 text-sm text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none"
            />
          </div>

          {!filterAngle && (
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowAllMuscle(!showAllMuscle)}
                className={`min-h-8 flex items-center gap-1.5 text-xs font-semibold transition-colors px-2.5 py-1 rounded-chip border ${
                  showAllMuscle
                    ? "text-brand bg-brand/12 border-brand/35"
                    : "text-ink-muted bg-surface-2 border-edge hover:text-ink"
                }`}
              >
                <Filter size={11} aria-hidden="true" />
                {showAllMuscle
                  ? `All ${targetMuscle} exercises`
                  : `${angleLabel.en} only`}
                <ChevronDown
                  size={12}
                  className={`transition-transform ${showAllMuscle ? "rotate-180" : ""}`}
                  aria-hidden="true"
                />
              </button>
              <span className="text-xs text-ink-subtle tabular-nums">
                {alternatives.length} match
                {alternatives.length === 1 ? "" : "es"}
              </span>
            </div>
          )}
        </div>

        {/* Quick same-angle swaps */}
        {!filterAngle && smartAlternatives.length > 0 && !search.trim() && (
          <div className="px-4 sm:px-5 pb-2">
            <p className="type-label text-ink-subtle mb-1.5 flex items-center gap-1">
              <Zap size={11} className="text-warning" aria-hidden="true" />
              Quick swaps · same angle
            </p>
            <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
              {smartAlternatives.map((alt) => (
                <button
                  key={alt.id}
                  type="button"
                  onClick={() => handleSelect(alt.id)}
                  className="shrink-0 w-24 flex flex-col items-center gap-1 p-2 rounded-input bg-surface-2 border border-edge hover:border-brand/50 active:scale-[0.97] transition-all"
                >
                  <ExerciseImage
                    exercise={alt}
                    className="w-12 h-12 rounded-lg object-contain bg-base border border-edge p-0.5"
                    compact
                  />
                  <p className="text-[10px] font-semibold text-ink text-center leading-tight line-clamp-2">
                    {alt.name}
                  </p>
                  <span className="text-[9px] uppercase tracking-wider text-brand font-bold truncate max-w-full">
                    {alt.equipment}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-4 sm:px-5 pb-3 space-y-2 custom-scrollbar min-h-[160px]">
          {alternatives.length === 0 ? (
            <div className="text-center py-8 space-y-2">
              <Dumbbell
                size={24}
                className="mx-auto text-ink-subtle"
                aria-hidden="true"
              />
              <p className="text-sm text-ink-muted font-medium">
                No direct alternatives found
                {locationFilter === "home"
                  ? " for home equipment"
                  : locationFilter === "gym"
                    ? " for gym equipment"
                    : " for this angle"}
              </p>
              <div className="flex items-center justify-center gap-3 flex-wrap">
                {!showAllMuscle && !filterAngle && (
                  <button
                    type="button"
                    onClick={() => setShowAllMuscle(true)}
                    className="text-xs text-brand hover:underline font-bold"
                  >
                    Show all {targetMuscle} exercises →
                  </button>
                )}
                {locationFilter !== "All" && (
                  <button
                    type="button"
                    onClick={() => setLocationFilter("All")}
                    className="text-xs text-ink-muted hover:text-ink underline font-semibold"
                  >
                    Reset location filter
                  </button>
                )}
              </div>
            </div>
          ) : (
            alternatives.map((ex) => {
              const homeOk = isHomeFriendlyExercise(ex);
              return (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => handleSelect(ex.id)}
                  className="w-full flex items-center gap-3 p-2.5 rounded-card border border-edge bg-surface-2/60 hover:border-brand/50 hover:bg-surface-2 text-start active:scale-[0.98] transition-all group"
                >
                  <ExerciseImage
                    exercise={ex}
                    className="w-11 h-11 rounded-input object-contain bg-base shrink-0 border border-edge p-0.5"
                    compact
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-ink truncate group-hover:text-brand transition-colors">
                      {ex.name}
                    </p>
                    {ex.nameAr && (
                      <p className="text-xs text-ink-muted truncate" dir="rtl">
                        {ex.nameAr}
                      </p>
                    )}
                    <p className="text-[10px] text-ink-subtle mt-0.5 flex items-center gap-1.5">
                      <span>{ex.equipment}</span>
                      <span>·</span>
                      <span className={homeOk ? "text-brand font-semibold" : ""}>
                        {homeOk ? "Home" : "Gym"}
                      </span>
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    {ex.targetAngle && (
                      <AngleBadge angle={ex.targetAngle} size="sm" />
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="p-3.5 border-t border-edge bg-surface-2/60">
          <label className="flex items-center gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={permanent}
              onChange={(e) => setPermanent(e.target.checked)}
              className="sr-only"
            />
            <span
              className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors shrink-0 ${
                permanent
                  ? "bg-brand border-brand text-brand-ink"
                  : "border-edge-strong bg-surface-1"
              }`}
              aria-hidden="true"
            >
              {permanent && <Check size={13} strokeWidth={3} />}
            </span>
            <div className="text-xs">
              <span className="text-ink font-semibold">
                Save as permanent routine override
              </span>
              <p className="text-[11px] text-ink-muted">
                Updates future sessions while keeping default templates intact
              </p>
            </div>
          </label>
        </div>
      </div>
    </div>
  );

  if (typeof document !== "undefined" && document.body) {
    return createPortal(modalContent, document.body);
  }
  return modalContent;
}
