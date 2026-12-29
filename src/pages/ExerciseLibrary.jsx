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
  Star,
  PlayCircle,
  Plus,
  Play,
  Repeat,
  Home,
  Building2,
} from "lucide-react";
import { Link, useParams, useNavigate } from "react-router-dom";
import useWorkoutStore from "../store/workoutStore";
import ExerciseImage from "../components/ExerciseImage";
import ExerciseDetails from "../components/ExerciseDetails";
import AnatomyBodyMap from "../components/AnatomyBodyMap";
import ExerciseCompareModal from "../components/ExerciseCompareModal";
import { getExerciseMediaInfo } from "../utils/imageUtil";
import { getAngleLabel } from "../utils/angleUtils";
import {
  ANATOMICAL_MUSCLES,
  ANATOMICAL_MUSCLE_MAP,
  getUnifiedExercises,
  buildExerciseSearchText,
  normalizeSearchText,
  getEquipmentArLabel,
  getPatternArLabel,
  getMuscleArLabel,
  isHomeFriendlyExercise,
} from "../data/exerciseCatalog";
import { Button, Chip, EmptyState } from "../components/ui";

const DIFFICULTY_OPTIONS = [
  { id: "All", label: "All levels" },
  { id: "beginner", label: "Beginner · مبتدئ" },
  { id: "intermediate", label: "Intermediate · متوسط" },
  { id: "advanced", label: "Advanced · متقدم" },
];

const PAGE_SIZE = 24;

export default function ExerciseLibrary() {
  const { exerciseId: routeExerciseId } = useParams();
  const navigate = useNavigate();
  const storeExercises = useWorkoutStore((s) => s.exercises);
  const favoriteExercises = useWorkoutStore((s) => s.favoriteExercises || []);
  const toggleFavoriteExercise = useWorkoutStore((s) => s.toggleFavoriteExercise);
  const activeWorkout = useWorkoutStore((s) => s.activeWorkout);
  const addExerciseToWorkout = useWorkoutStore((s) => s.addExerciseToWorkout);
  const startQuickWorkout = useWorkoutStore((s) => s.startQuickWorkout);

  // Unified 714+ encyclopedia (140 curated + 574 unique MoveKit 3D exercises)
  const allExercises = useMemo(
    () => getUnifiedExercises(storeExercises),
    [storeExercises],
  );

  // Precompute normalized bilingual search index once per catalog change
  const searchIndex = useMemo(() => {
    const map = new Map();
    for (const ex of allExercises) {
      map.set(ex.id, buildExerciseSearchText(ex));
    }
    return map;
  }, [allExercises]);

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedMuscle, setSelectedMuscle] = useState("All");
  const [selectedAngle, setSelectedAngle] = useState("All");
  const [selectedEquipment, setSelectedEquipment] = useState("All");
  const [selectedPattern, setSelectedPattern] = useState("All");
  const [selectedDifficulty, setSelectedDifficulty] = useState("All");
  const [motionOnly, setMotionOnly] = useState(false);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [locationFilter, setLocationFilter] = useState("All"); // All | home | gym
  const [mechanicFilter, setMechanicFilter] = useState("All"); // All | compound | isolation | unilateral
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
  const [addedFeedbackId, setAddedFeedbackId] = useState(null);

  const filterSignature = `${searchTerm}|${selectedMuscle}|${selectedAngle}|${selectedEquipment}|${selectedPattern}|${selectedDifficulty}|${motionOnly}|${verifiedOnly}|${favoritesOnly}|${locationFilter}|${mechanicFilter}`;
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

  const selectedExercise = useMemo(
    () => allExercises.find((exercise) => exercise.id === selectedId) || null,
    [allExercises, selectedId],
  );

  // Count exercises per 16 anatomical muscles (primary)
  const countsByMuscle = useMemo(() => {
    const counts = {};
    for (const ex of allExercises) {
      const prims = ex.anatomicalPrimary || [];
      for (const m of prims) {
        counts[m] = (counts[m] || 0) + 1;
      }
      // Also support coarse parent group names in case of legacy filters
      if (ex.muscle && !ANATOMICAL_MUSCLE_MAP.has(ex.muscle)) {
        counts[ex.muscle] = (counts[ex.muscle] || 0) + 1;
      }
    }
    return counts;
  }, [allExercises]);

  const { verifiedCount, animatedCount, homeCount, gymCount } = useMemo(() => {
    let verified = 0;
    let animated = 0;
    let home = 0;
    let gym = 0;
    for (const ex of allExercises) {
      const media = getExerciseMediaInfo(ex);
      if (media.hasVerifiedAnatomy) verified += 1;
      if (media.has3DAnimation) animated += 1;
      if (isHomeFriendlyExercise(ex)) home += 1;
      else gym += 1;
    }
    return {
      verifiedCount: verified,
      animatedCount: animated,
      homeCount: home,
      gymCount: gym,
    };
  }, [allExercises]);

  const favoriteSet = useMemo(
    () => new Set(favoriteExercises),
    [favoriteExercises],
  );

  // Anatomical muscle chip list (All + 16 anatomical muscles sorted by count desc)
  const muscleChips = useMemo(() => {
    const items = ANATOMICAL_MUSCLES.map((m) => ({
      id: m.id,
      label: m.label,
      labelAr: m.labelAr,
      count: countsByMuscle[m.id] || 0,
    })).filter((m) => m.count > 0);
    return [{ id: "All", label: "All", labelAr: "الكل", count: allExercises.length }, ...items];
  }, [countsByMuscle, allExercises.length]);

  const matchesMuscle = (ex, muscleFilter) => {
    if (muscleFilter === "All") return true;
    if ((ex.anatomicalPrimary || []).includes(muscleFilter)) return true;
    return ex.muscle === muscleFilter;
  };

  const availableAngles = useMemo(() => {
    const scoped =
      selectedMuscle === "All"
        ? allExercises
        : allExercises.filter((ex) => matchesMuscle(ex, selectedMuscle));
    const unique = Array.from(
      new Set(scoped.map((ex) => ex.targetAngle).filter(Boolean)),
    );
    return unique.sort((a, b) => {
      const la = getAngleLabel(a)?.en || a;
      const lb = getAngleLabel(b)?.en || b;
      return la.localeCompare(lb);
    });
  }, [allExercises, selectedMuscle]);

  const equipmentOptions = useMemo(() => {
    const set = new Set();
    for (const ex of allExercises) {
      if (Array.isArray(ex.equipmentList) && ex.equipmentList.length > 0) {
        ex.equipmentList.forEach((item) => set.add(item));
      } else if (ex.equipment) {
        set.add(ex.equipment.charAt(0).toUpperCase() + ex.equipment.slice(1));
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [allExercises]);

  const patternOptions = useMemo(() => {
    const set = new Set();
    for (const ex of allExercises) {
      (ex.movementPattern || []).forEach((p) => set.add(p));
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [allExercises]);

  const handleMuscleSelect = (muscle) => {
    setSelectedMuscle(muscle);
    setSelectedAngle("All");
  };

  const filteredExercises = useMemo(() => {
    const words = normalizeSearchText(searchTerm)
      .split(/\s+/)
      .filter(Boolean);

    return allExercises.filter((exercise) => {
      if (words.length > 0) {
        const searchable = searchIndex.get(exercise.id) || "";
        if (!words.every((w) => searchable.includes(w))) return false;
      }

      if (!matchesMuscle(exercise, selectedMuscle)) return false;

      if (selectedAngle !== "All" && exercise.targetAngle !== selectedAngle) {
        return false;
      }

      if (selectedEquipment !== "All") {
        const eqLower = selectedEquipment.toLowerCase();
        const matchesList = (exercise.equipmentList || []).some(
          (item) => item.toLowerCase() === eqLower,
        );
        const matchesToken = (exercise.equipment || "").toLowerCase() === eqLower;
        if (!matchesList && !matchesToken) return false;
      }

      if (
        selectedPattern !== "All" &&
        !(exercise.movementPattern || []).includes(selectedPattern)
      ) {
        return false;
      }

      if (
        selectedDifficulty !== "All" &&
        (exercise.difficulty || "intermediate") !== selectedDifficulty
      ) {
        return false;
      }

      if (mechanicFilter === "compound" && exercise.mechanic !== "compound") {
        return false;
      }
      if (mechanicFilter === "isolation" && exercise.mechanic !== "isolation") {
        return false;
      }
      if (mechanicFilter === "unilateral" && !exercise.isUnilateral) {
        return false;
      }

      if (locationFilter === "home" && !isHomeFriendlyExercise(exercise)) {
        return false;
      }
      if (locationFilter === "gym" && isHomeFriendlyExercise(exercise)) {
        return false;
      }

      if (favoritesOnly && !favoriteSet.has(exercise.id)) {
        return false;
      }

      const media = getExerciseMediaInfo(exercise);
      if (motionOnly && !media.has3DAnimation) return false;
      if (verifiedOnly && !media.hasVerifiedAnatomy) return false;

      return true;
    });
  }, [
    allExercises,
    searchIndex,
    searchTerm,
    selectedMuscle,
    selectedAngle,
    selectedEquipment,
    selectedPattern,
    selectedDifficulty,
    mechanicFilter,
    locationFilter,
    favoritesOnly,
    favoriteSet,
    motionOnly,
    verifiedOnly,
  ]);

  const visibleExercises = useMemo(
    () => filteredExercises.slice(0, visibleLimit),
    [filteredExercises, visibleLimit],
  );

  const groupedExercises = useMemo(
    () =>
      visibleExercises.reduce((groups, exercise) => {
        const groupKey = exercise.muscle || "Other";
        (groups[groupKey] ||= []).push(exercise);
        return groups;
      }, {}),
    [visibleExercises],
  );

  const clearFilters = () => {
    setSearchTerm("");
    setSelectedMuscle("All");
    setSelectedAngle("All");
    setSelectedEquipment("All");
    setSelectedPattern("All");
    setSelectedDifficulty("All");
    setMotionOnly(false);
    setVerifiedOnly(false);
    setFavoritesOnly(false);
    setLocationFilter("All");
    setMechanicFilter("All");
  };

  const hasFilters =
    Boolean(searchTerm) ||
    selectedMuscle !== "All" ||
    selectedAngle !== "All" ||
    selectedEquipment !== "All" ||
    selectedPattern !== "All" ||
    selectedDifficulty !== "All" ||
    motionOnly ||
    verifiedOnly ||
    favoritesOnly ||
    locationFilter !== "All" ||
    mechanicFilter !== "All";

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
    const sameAngleAlternatives = allExercises
      .filter(
        (candidate) =>
          candidate.id !== exercise.id &&
          exercise.targetAngle &&
          candidate.targetAngle === exercise.targetAngle,
      )
      .slice(0, 2)
      .map((candidate) => candidate.id);

    const fallbackSameMuscle =
      sameAngleAlternatives.length === 0
        ? allExercises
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
      const base = allExercises.find((ex) => ex.id === compareIds[0]);
      if (base) {
        const peer = allExercises.find(
          (ex) => ex.id !== base.id && ex.targetAngle === base.targetAngle,
        );
        if (peer) {
          setCompareIds([base.id, peer.id]);
        }
      }
    }
    setCompareOpen(true);
  };

  const handleQuickWorkoutAction = (exercise) => {
    if (activeWorkout) {
      addExerciseToWorkout(exercise.id);
      setAddedFeedbackId(exercise.id);
      setTimeout(() => {
        setAddedFeedbackId((prev) => (prev === exercise.id ? null : prev));
      }, 1500);
    } else {
      startQuickWorkout({
        name: `${exercise.name} Session`,
        exerciseIds: [exercise.id],
      });
      navigate("/workout/active");
    }
  };

  return (
    <div
      className={`mx-auto max-w-6xl px-4 sm:px-5 lg:px-8 pt-4 sm:pt-5 pb-10 space-y-4 ${
        compareIds.length > 0 ? "pb-28" : ""
      }`}
    >
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="type-label text-ink-subtle">
            3D Exercise Encyclopedia · موسوعة التمارين
          </p>
          <h1 className="type-display text-ink">
            Exercise Library
          </h1>
          <p className="text-xs sm:text-sm text-ink-muted">
            <span className="font-mono-num font-bold text-ink">
              {allExercises.length}
            </span>{" "}
            exercises ·{" "}
            <span className="font-mono-num font-bold text-brand-text">
              {animatedCount} 3D animated
            </span>{" "}
            ·{" "}
            <span className="font-mono-num font-semibold text-ink">16</span>{" "}
            muscles ·{" "}
            <span className="text-ink-subtle">
              EN &amp; AR ({verifiedCount} verified)
            </span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowBodyMap((v) => !v)}
            aria-pressed={showBodyMap}
            className={`inline-flex min-h-10 items-center gap-2 rounded-[11px] border px-3 py-2 text-xs font-semibold transition-colors ${
              showBodyMap
                ? "border-brand-border bg-brand-soft text-brand-text font-bold"
                : "border-border bg-surface-1 text-ink-muted hover:text-ink hover:border-border-strong"
            }`}
          >
            <User size={14} aria-hidden="true" />
            Body Map
          </button>
          <Link
            to="/exercises/manage"
            className="inline-flex min-h-10 items-center gap-2 rounded-[11px] border border-border bg-surface-1 px-3 py-2 text-xs font-semibold text-ink hover:border-border-strong hover:bg-surface-2 transition-colors"
          >
            <Settings size={14} aria-hidden="true" /> Manage
          </Link>
        </div>
      </header>

      {/* Interactive 16-Muscle Body Map + Compact Multi-Dimensional Filter Console */}
      <div
        className={`grid gap-3.5 items-start ${
          showBodyMap ? "grid-cols-1 lg:grid-cols-[316px_1fr]" : "grid-cols-1"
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
          className="space-y-3 rounded-[16px] border border-border bg-surface-1 p-3.5 sm:p-4 flex flex-col shadow-[var(--shadow-card)]"
        >
          <div className="space-y-2.5">
            {/* Search row */}
            <div className="relative">
              <Search
                size={16}
                className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-ink-subtle"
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
                placeholder="Search exercises (EN / AR), muscle, pattern, or equipment…"
                className="min-h-11 w-full rounded-[11px] border border-border bg-surface-2 py-2.5 ps-10 pe-11 text-sm text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none transition-colors"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm("")}
                  aria-label="Clear search"
                  className="absolute end-0 top-0 flex h-11 w-11 items-center justify-center text-ink-subtle hover:text-ink"
                >
                  <X size={16} />
                </button>
              )}
            </div>

            {/* Home vs Gym Training Environment Filter */}
            <div
              className="grid grid-cols-3 gap-1 rounded-[11px] border border-border bg-surface-2 p-1"
              role="group"
              aria-label="Training location filter"
            >
              {[
                {
                  id: "All",
                  en: "All",
                  ar: "الكل",
                  aria: "All",
                  sub: `${allExercises.length}`,
                  icon: null,
                },
                {
                  id: "home",
                  en: "Home",
                  ar: "البيت",
                  aria: "Home · البيت",
                  sub: `${homeCount}`,
                  icon: Home,
                },
                {
                  id: "gym",
                  en: "Gym",
                  ar: "الجيم",
                  aria: "Gym · الجيم",
                  sub: `${gymCount}`,
                  icon: Building2,
                },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = locationFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-label={`${opt.aria} (${opt.sub})`}
                    aria-pressed={active}
                    onClick={() => setLocationFilter(opt.id)}
                    className={`min-h-10 rounded-[9px] px-2 py-1 flex flex-col items-center justify-center leading-tight transition-colors ${
                      active
                        ? "bg-brand-fill text-brand-ink shadow-xs"
                        : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    <span className="inline-flex items-center gap-1 text-xs font-bold">
                      {Icon && <Icon size={12} className="shrink-0" aria-hidden="true" />}
                      <span>{opt.en}</span>
                      <span
                        className={`font-mono-num text-[10px] font-semibold ${
                          active ? "opacity-85" : "opacity-65"
                        }`}
                      >
                        {opt.sub}
                      </span>
                    </span>
                    <span
                      lang="ar"
                      className={`text-[10px] font-semibold mt-0.5 ${
                        active ? "opacity-90" : "opacity-70"
                      }`}
                    >
                      {opt.ar}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Compact 2-Column Mobile / 4-Column Desktop Filter Selects */}
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-2">
              <label className="flex flex-col gap-1 text-[11px] font-semibold text-ink-muted">
                <span className="flex items-center gap-1">
                  <SlidersHorizontal size={11} aria-hidden="true" />
                  Equipment
                </span>
                <select
                  aria-label="Equipment"
                  value={selectedEquipment}
                  onChange={(event) => setSelectedEquipment(event.target.value)}
                  className="min-h-10 rounded-[10px] border border-border bg-surface-2 px-2.5 py-1.5 text-xs font-medium text-ink focus:border-brand focus:outline-none"
                >
                  <option value="All">All equipment</option>
                  {equipmentOptions.map((item) => {
                    const ar = getEquipmentArLabel(item);
                    return (
                      <option key={item} value={item}>
                        {ar ? `${item} · ${ar}` : item}
                      </option>
                    );
                  })}
                </select>
              </label>

              <label className="flex flex-col gap-1 text-[11px] font-semibold text-ink-muted">
                <span>Movement Pattern</span>
                <select
                  aria-label="Movement Pattern"
                  value={selectedPattern}
                  onChange={(event) => setSelectedPattern(event.target.value)}
                  className="min-h-10 rounded-[10px] border border-border bg-surface-2 px-2.5 py-1.5 text-xs font-medium text-ink focus:border-brand focus:outline-none"
                >
                  <option value="All">All patterns</option>
                  {patternOptions.map((pattern) => {
                    const ar = getPatternArLabel(pattern);
                    return (
                      <option key={pattern} value={pattern}>
                        {ar ? `${pattern} · ${ar}` : pattern}
                      </option>
                    );
                  })}
                </select>
              </label>

              <label className="flex flex-col gap-1 text-[11px] font-semibold text-ink-muted">
                <span>Difficulty</span>
                <select
                  aria-label="Difficulty"
                  value={selectedDifficulty}
                  onChange={(event) =>
                    setSelectedDifficulty(event.target.value)
                  }
                  className="min-h-10 rounded-[10px] border border-border bg-surface-2 px-2.5 py-1.5 text-xs font-medium text-ink focus:border-brand focus:outline-none"
                >
                  {DIFFICULTY_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1 text-[11px] font-semibold text-ink-muted">
                <span>Muscle Angle</span>
                <select
                  aria-label="Muscle Angle"
                  value={selectedAngle}
                  onChange={(event) => setSelectedAngle(event.target.value)}
                  className="min-h-10 rounded-[10px] border border-border bg-surface-2 px-2.5 py-1.5 text-xs font-medium text-ink focus:border-brand focus:outline-none"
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
            </div>
          </div>

          {/* 16 Anatomical Muscle Filter Chips (single horizontal strip on mobile, wrapped on desktop) */}
          <div className="space-y-2.5 pt-0.5">
            <div
              className="flex flex-nowrap lg:flex-wrap gap-1.5 overflow-x-auto scrollbar-hide pb-0.5"
              role="group"
              aria-label="Muscle group"
            >
              {muscleChips.map((chip) => (
                <Chip
                  key={chip.id}
                  selected={selectedMuscle === chip.id}
                  onClick={() => handleMuscleSelect(chip.id)}
                  className="min-h-9 px-2.5 py-1"
                >
                  {chip.label}
                  {chip.id !== "All" && (
                    <span className="ms-1 opacity-70 font-mono-num text-[10.5px]">
                      {chip.count}
                    </span>
                  )}
                </Chip>
              ))}
            </div>

            {/* Quick Pro Filter Toggle Strip */}
            <div className="flex flex-nowrap sm:flex-wrap items-center gap-1.5 overflow-x-auto scrollbar-hide border-t border-border pt-2.5">
              <button
                type="button"
                aria-pressed={motionOnly}
                onClick={() => setMotionOnly((v) => !v)}
                className={`inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-[9px] border px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                  motionOnly
                    ? "border-transparent bg-brand-fill text-brand-ink font-bold"
                    : "border-border bg-surface-2 text-ink-muted hover:border-border-strong hover:text-ink"
                }`}
              >
                <PlayCircle size={13} aria-hidden="true" />
                3D Motion ({animatedCount})
              </button>

              <button
                type="button"
                aria-pressed={verifiedOnly}
                onClick={() => setVerifiedOnly((v) => !v)}
                className={`inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-[9px] border px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                  verifiedOnly
                    ? "border-transparent bg-brand-fill text-brand-ink font-bold"
                    : "border-border bg-surface-2 text-ink-muted hover:border-border-strong hover:text-ink"
                }`}
              >
                <Layers size={13} aria-hidden="true" />
                Verified Anatomy ({verifiedCount})
              </button>

              <button
                type="button"
                aria-pressed={favoritesOnly}
                onClick={() => setFavoritesOnly((v) => !v)}
                className={`inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-[9px] border px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                  favoritesOnly
                    ? "border-warning/50 bg-warning-soft text-warning-text font-bold"
                    : "border-border bg-surface-2 text-ink-muted hover:border-border-strong hover:text-ink"
                }`}
              >
                <Star
                  size={13}
                  fill={favoritesOnly ? "currentColor" : "none"}
                  aria-hidden="true"
                />
                Favorites ({favoriteExercises.length})
              </button>

              {[
                { id: "compound", label: "Compound" },
                { id: "isolation", label: "Isolation" },
                { id: "unilateral", label: "Unilateral", icon: Repeat },
              ].map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={mechanicFilter === id}
                  onClick={() =>
                    setMechanicFilter((prev) => (prev === id ? "All" : id))
                  }
                  className={`inline-flex min-h-9 shrink-0 items-center gap-1 rounded-[9px] border px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                    mechanicFilter === id
                      ? "border-info/45 bg-info-soft text-info-text font-bold"
                      : "border-border bg-surface-2 text-ink-muted hover:border-border-strong hover:text-ink"
                  }`}
                >
                  {Icon && <Icon size={12} aria-hidden="true" />}
                  {label}
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Results Count + View Switcher */}
      <div className="flex items-center justify-between gap-3">
        <p role="status" className="text-xs sm:text-sm text-ink-muted tabular-nums">
          <span className="font-mono-num font-bold text-ink">
            {filteredExercises.length}
          </span>{" "}
          {filteredExercises.length === 1 ? "exercise" : "exercises"}
          {hasFilters ? " found" : " in catalog"}
          {selectedMuscle !== "All" && (
            <span className="ms-1.5 text-xs text-brand-text font-bold">
              · {selectedMuscle}
              {getMuscleArLabel(selectedMuscle)
                ? ` (${getMuscleArLabel(selectedMuscle)})`
                : ""}
            </span>
          )}
        </p>
        <div className="flex items-center gap-2.5">
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="min-h-10 px-2 text-xs font-bold text-brand-text underline underline-offset-4 hover:opacity-85"
            >
              Reset filters
            </button>
          )}
          <div
            className="inline-flex rounded-[11px] border border-border bg-surface-2 p-1"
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
                className={`flex h-8 w-9 items-center justify-center rounded-[8px] transition-colors ${
                  viewMode === id
                    ? "bg-surface-1 text-ink shadow-xs"
                    : "text-ink-subtle hover:text-ink"
                }`}
              >
                <Icon size={16} />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Grouped Exercise Cards */}
      <div className="space-y-7">
        {Object.entries(groupedExercises).map(([muscle, group]) => (
          <section
            key={muscle}
            aria-label={`${muscle} exercises`}
            className="space-y-3"
          >
            <div className="flex items-center gap-3">
              <h2 className="font-display text-xl font-extrabold uppercase tracking-wide text-ink">
                {muscle}
              </h2>
              <span className="font-mono-num text-xs font-semibold text-ink-subtle">
                {group.length}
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
                const isFav = favoriteSet.has(exercise.id);
                const isAdded = addedFeedbackId === exercise.id;
                const primaryAnat = exercise.anatomicalPrimary || [];
                const secondaryCount = (exercise.anatomicalSecondary || []).length;
                const metaLine = [
                  angleLabel?.en || exercise.movementPattern?.[0],
                  exercise.equipmentList?.[0] || exercise.equipment || "Bodyweight",
                  exercise.difficulty || "intermediate",
                ]
                  .filter(Boolean)
                  .join(" · ");

                return (
                  <article
                    key={exercise.id}
                    className={`group relative overflow-hidden rounded-[15px] border bg-surface-1 transition-colors shadow-[var(--shadow-card)] ${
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
                      <div
                        className={`relative overflow-hidden bg-media-bg ${
                          viewMode === "grid"
                            ? "aspect-[16/10] w-full border-b border-border"
                            : "h-20 w-24 shrink-0 rounded-[11px] border border-border"
                        }`}
                      >
                        <ExerciseImage
                          exercise={exercise}
                          compact={viewMode === "list"}
                          className="h-full w-full"
                        />

                        {media.has3DAnimation && (
                          <span className="absolute top-2 start-2 inline-flex items-center gap-1 rounded-[7px] border border-brand-border bg-base/85 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-brand-text">
                            <PlayCircle size={10} aria-hidden="true" /> 3D
                          </span>
                        )}
                      </div>

                      <div
                        className={`min-w-0 flex-1 ${
                          viewMode === "grid" ? "p-3" : "py-1"
                        }`}
                      >
                        <p className="font-bold leading-snug text-ink group-hover:text-brand-text transition-colors text-[14px] line-clamp-1">
                          {exercise.name}
                        </p>
                        {exercise.nameAr && (
                          <p
                            lang="ar"
                            dir="rtl"
                            className="mt-0.5 text-xs leading-relaxed text-ink-muted line-clamp-1"
                          >
                            {exercise.nameAr}
                          </p>
                        )}

                        {/* Clean Unboxed Primary Muscle Focus Line */}
                        {primaryAnat.length > 0 && (
                          <p className="mt-1.5 text-[11px] font-bold text-highlight-text truncate">
                            {primaryAnat.slice(0, 2).join(" · ")}
                            {secondaryCount > 0 ? (
                              <span className="font-mono-num text-ink-subtle font-medium">
                                {" "}· +{secondaryCount}
                              </span>
                            ) : null}
                          </p>
                        )}

                        <p className="mt-1 text-[11px] text-ink-subtle capitalize truncate">
                          {metaLine}
                        </p>

                        {media.hasVerifiedAnatomy && (
                          <p className="mt-1 inline-flex items-center gap-1 text-[10.5px] font-bold text-success-text">
                            <Layers size={11} aria-hidden="true" />
                            Verified Anatomy
                          </p>
                        )}
                      </div>
                    </button>

                    {/* Floating Favorite Star on Grid Cards */}
                    {viewMode === "grid" && (
                      <button
                        type="button"
                        onClick={() => toggleFavoriteExercise(exercise.id)}
                        aria-pressed={isFav}
                        aria-label={
                          isFav
                            ? `Remove ${exercise.name} from favorites`
                            : `Save ${exercise.name} to favorites`
                        }
                        className={`absolute top-2 end-2 z-10 flex h-8 w-8 items-center justify-center rounded-[9px] border transition-colors ${
                          isFav
                            ? "border-warning/60 bg-base/90 text-warning"
                            : "border-edge bg-base/75 text-ink-subtle hover:text-warning"
                        }`}
                      >
                        <Star
                          size={14}
                          fill={isFav ? "currentColor" : "none"}
                          aria-hidden="true"
                        />
                      </button>
                    )}

                    {/* Independent Card Footer Actions */}
                    <div
                      className={
                        viewMode === "grid"
                          ? "border-t border-border px-3 py-2 flex items-center justify-between gap-2"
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
                        className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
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

                      <button
                        type="button"
                        onClick={() => handleQuickWorkoutAction(exercise)}
                        aria-label={
                          activeWorkout
                            ? `Add ${exercise.name} to active workout`
                            : `Start quick workout with ${exercise.name}`
                        }
                        className={`inline-flex min-h-9 items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                          isAdded
                            ? "border-brand bg-brand/15 text-brand"
                            : "border-border bg-surface-2 text-text-muted hover:border-brand/50 hover:text-brand"
                        }`}
                      >
                        {isAdded ? (
                          <>
                            <Check size={13} aria-hidden="true" /> Added
                          </>
                        ) : activeWorkout ? (
                          <>
                            <Plus size={13} aria-hidden="true" /> Session
                          </>
                        ) : (
                          <>
                            <Play size={11} fill="currentColor" aria-hidden="true" /> Train
                          </>
                        )}
                      </button>

                      {viewMode === "list" && (
                        <button
                          type="button"
                          onClick={() => setSelectedId(exercise.id)}
                          aria-label={`Open ${exercise.name}`}
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-text-subtle hover:text-text"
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
            description="Try another English or Arabic name, muscle group, movement pattern, or equipment type."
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
        allExercises={allExercises}
        onChangeIds={setCompareIds}
        onOpenDetails={(id) => setSelectedId(id)}
      />
    </div>
  );
}
