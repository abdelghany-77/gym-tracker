import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Play,
  ChevronRight,
  ChevronDown,
  Activity,
  Clock,
  Dumbbell,
  Library,
  Calendar,
  Zap,
} from "lucide-react";
import useWorkoutStore from "../store/workoutStore";
import ExerciseImage from "../components/ExerciseImage";
import MuscleRecoveryWidget from "../components/MuscleRecoveryWidget";
import { ConfirmDialog } from "../components/Modal";
import { trainingPlans } from "../data/exercises";
import { getCatalogExerciseById } from "../data/exerciseCatalog";
import { parseLocalDate } from "../utils/dateUtils";
import {
  Button,
  Card,
  Chip,
  EmptyState,
  ProgressBar,
  SegmentedControl,
} from "../components/ui";

const FILTER_OPTIONS = [
  { id: "all", label: "All" },
  { id: "upper", label: "Upper" },
  { id: "lower", label: "Lower" },
  { id: "custom", label: "Custom" },
];

export default function WorkoutSelect() {
  const navigate = useNavigate();
  const startWorkout = useWorkoutStore((s) => s.startWorkout);
  const startQuickWorkout = useWorkoutStore((s) => s.startQuickWorkout);
  const activeWorkout = useWorkoutStore((s) => s.activeWorkout);
  const programs = useWorkoutStore((s) => s.programs);
  const exercises = useWorkoutStore((s) => s.exercises);
  const history = useWorkoutStore((s) => s.history);
  const weeklySchedule = useWorkoutStore((s) => s.weeklySchedule);
  const customProgramOverrides = useWorkoutStore(
    (s) => s.customProgramOverrides,
  );
  const activeProgram = useWorkoutStore((s) => s.activeProgram);
  const setActiveProgram = useWorkoutStore((s) => s.setActiveProgram);

  const [expandedProgramId, setExpandedProgramId] = useState(null);
  const [pendingPlanSwitch, setPendingPlanSwitch] = useState(null);
  const [filter, setFilter] = useState("all");

  const todayProgramId = useMemo(() => {
    const todayIndex = (new Date().getDay() + 6) % 7;
    return weeklySchedule?.[todayIndex] || null;
  }, [weeklySchedule]);

  const programList = Object.values(programs || {});

  const filteredPrograms = useMemo(() => {
    if (filter === "all") return programList;
    return programList.filter((program) => {
      const musclesStr = `${program.name || ""} ${(program.muscles || []).join(" ")}`.toLowerCase();
      if (filter === "lower") {
        return /leg|quad|ham|glute|calf|lower/.test(musclesStr);
      }
      if (filter === "upper") {
        return /chest|back|shoulder|arm|push|pull|upper|bicep|tricep/.test(
          musclesStr,
        );
      }
      if (filter === "custom") {
        return Boolean(
          program.isCustom ||
            (customProgramOverrides?.[program.id] &&
              Object.keys(customProgramOverrides[program.id]).length > 0),
        );
      }
      return true;
    });
  }, [programList, filter, customProgramOverrides]);

  // Weekly plan completion progress
  const weeklyPlanProgress = useMemo(() => {
    const now = new Date();
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - ((now.getDay() + 6) % 7));
    weekStart.setHours(0, 0, 0, 0);

    const trainedIdsThisWeek = new Set(
      (history || [])
        .filter((s) => {
          const d = parseLocalDate(s.date);
          return d >= weekStart && d <= now;
        })
        .map((s) => s.programId),
    );
    const total = Math.max(1, programList.length);
    const completed = programList.filter((p) =>
      trainedIdsThisWeek.has(p.id),
    ).length;
    return { completed, total, trainedIdsThisWeek };
  }, [history, programList]);

  const lastTrainedByProgram = useMemo(() => {
    const map = {};
    for (const session of history) {
      if (!session.programId) continue;
      if (!map[session.programId] || session.date > map[session.programId]) {
        map[session.programId] = session.date;
      }
    }
    return map;
  }, [history]);

  const exerciseById = useMemo(
    () => new Map(exercises.map((e) => [e.id, e])),
    [exercises],
  );

  const resolveProgramExercises = (program) => {
    const resolvedIds =
      useWorkoutStore.getState().getResolvedExercises?.(program.id) ||
      program.exercises ||
      [];
    return resolvedIds
      .map((id) => exerciseById.get(id) || getCatalogExerciseById(id))
      .filter(Boolean);
  };

  const handleStartWorkout = (programId) => {
    if (useWorkoutStore.getState().activeWorkout) {
      navigate("/workout/active");
      return;
    }
    if (!programs?.[programId]?.exercises?.length) return;
    startWorkout(programId);
    if (useWorkoutStore.getState().activeWorkout) {
      navigate("/workout/active");
    }
  };

  const estimateDuration = (count) => count * 4;

  const formatLastTrained = (dateStr) => {
    if (!dateStr) return "Not trained yet";
    return `Last ${parseLocalDate(dateStr).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    })}`;
  };

  const planOptions = Object.entries(trainingPlans).map(([id, plan]) => ({
    value: id,
    label: plan.name,
  }));

  return (
    <div className="px-4 sm:px-5 lg:px-8 pt-4 sm:pt-5 pb-24 lg:pb-10 max-w-6xl mx-auto space-y-4">
      {/* ── Header + Plan Switcher ── */}
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="type-label text-ink-subtle">Training Split</p>
            <h1 className="type-display text-ink mt-0.5">Start Workout</h1>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {!activeWorkout && (
              <Button
                variant="primary"
                size="sm"
                iconLeft={Zap}
                onClick={() => {
                  startQuickWorkout({ name: "Freestyle Workout" });
                  navigate("/workout/active");
                }}
                aria-label="Start empty freestyle workout"
              >
                <span className="hidden sm:inline">Quick Workout</span>
                <span className="sm:hidden">Quick</span>
              </Button>
            )}
            <Button
              variant="secondary"
              size="sm"
              iconLeft={Library}
              onClick={() => navigate("/exercises")}
              aria-label="Exercise Library"
            >
              <span className="hidden sm:inline">Library</span>
            </Button>
          </div>
        </div>

        {/* Plan Architecture Segmented Switcher + Weekly Split Progress */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="overflow-x-auto scrollbar-hide pb-0.5">
            <SegmentedControl
              label="Training plan switcher"
              value={activeProgram}
              onChange={(nextPlan) => {
                if (nextPlan !== activeProgram) setPendingPlanSwitch(nextPlan);
              }}
              options={planOptions}
              fullWidth={false}
              className="min-w-max"
            />
          </div>
          <div className="sm:w-56">
            <ProgressBar
              value={weeklyPlanProgress.completed}
              max={weeklyPlanProgress.total}
              tone={
                weeklyPlanProgress.completed >= weeklyPlanProgress.total
                  ? "success"
                  : "brand"
              }
              label={`Week split (${weeklyPlanProgress.completed}/${weeklyPlanProgress.total})`}
              showPercent
            />
          </div>
        </div>

        {/* Filter Chips */}
        <div
          className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-hide"
          role="group"
          aria-label="Filter programs"
        >
          {FILTER_OPTIONS.map((opt) => (
            <Chip
              key={opt.id}
              selected={filter === opt.id}
              onClick={() => setFilter(opt.id)}
            >
              {opt.label}
            </Chip>
          ))}
        </div>
      </div>

      {/* ── Active Workout Banner ── */}
      {activeWorkout && (
        <Card
          variant="selected"
          padding="md"
          onClick={() => navigate("/workout/active")}
          className="cursor-pointer"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="type-label text-brand-text inline-flex items-center gap-1.5">
                <Activity size={12} aria-hidden="true" />
                Active Workout
              </p>
              <p className="font-display text-xl font-extrabold text-ink mt-0.5 truncate">
                {activeWorkout.programName}
              </p>
              <p className="type-caption text-ink-muted mt-0.5">
                Started{" "}
                {new Date(activeWorkout.startedAt).toLocaleTimeString("en-US", {
                  hour: "numeric",
                  minute: "2-digit",
                })}
              </p>
            </div>
            <ChevronRight
              size={20}
              className="text-brand-text shrink-0"
              aria-hidden="true"
            />
          </div>
        </Card>
      )}

      {/* ── Empty State ── */}
      {filteredPrograms.length === 0 && (
        <EmptyState
          icon={Dumbbell}
          title={
            programList.length === 0
              ? "No programs yet"
              : "No programs match this filter"
          }
          description={
            programList.length === 0
              ? "Head to Exercise Management to build your first custom routine."
              : "Try switching back to All programs or customize an existing day."
          }
          action={
            programList.length === 0 ? (
              <Button
                variant="primary"
                onClick={() => navigate("/exercises/manage")}
              >
                Create program
              </Button>
            ) : (
              <Button variant="secondary" onClick={() => setFilter("all")}>
                Show all programs
              </Button>
            )
          }
        />
      )}

      {/* ── Program Cards ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 items-start">
        {filteredPrograms.map((program) => {
          const resolvedExercises = resolveProgramExercises(program);
          const thumbnails = resolvedExercises.slice(0, 4);
          const programExercisesList = program.exercises || [];
          const exerciseCount =
            resolvedExercises.length || programExercisesList.length;
          const duration = estimateDuration(exerciseCount);
          const cannotStart =
            !activeWorkout && programExercisesList.length === 0;
          const isExpanded = expandedProgramId === program.id;
          const lastTrained = lastTrainedByProgram[program.id];
          const isTodayScheduled = todayProgramId === program.id;
          const doneThisWeek = weeklyPlanProgress.trainedIdsThisWeek.has(
            program.id,
          );
          const hasSwaps =
            customProgramOverrides?.[program.id] &&
            Object.keys(customProgramOverrides[program.id]).length > 0;

          return (
            <Card
              key={program.id}
              variant={isTodayScheduled ? "selected" : "default"}
              padding="none"
              className="overflow-hidden"
            >
              <div className="p-4 space-y-3">
                <div className="min-w-0 space-y-1">
                  {(isTodayScheduled || doneThisWeek || program.isCustom || hasSwaps) && (
                    <div className="flex items-center gap-2 flex-wrap">
                      {isTodayScheduled && (
                        <span className="type-label text-brand-text">
                          Active Today
                        </span>
                      )}
                      {doneThisWeek && !isTodayScheduled && (
                        <span className="type-label text-success-text">
                          Done This Week
                        </span>
                      )}
                      {program.isCustom && (
                        <span className="type-label text-info-text">
                          Custom
                        </span>
                      )}
                      {hasSwaps && (
                        <span className="type-label text-ink-subtle">
                          Customized
                        </span>
                      )}
                    </div>
                  )}

                  <h2 className="font-display text-[22px] font-extrabold text-ink leading-tight">
                    {program.name}
                  </h2>

                  <p className="text-xs font-medium text-ink-muted">
                    {(program.muscles || []).join(" · ")}
                  </p>

                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono-num text-[11.5px] text-ink-subtle pt-0.5">
                    <span>{exerciseCount} exercises</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock size={11} aria-hidden="true" />~{duration}m
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar size={11} aria-hidden="true" />
                      {formatLastTrained(lastTrained)}
                    </span>
                  </div>
                </div>

                {/* Exercise Thumbnails + Actions */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-edge">
                  <div className="flex items-center gap-1.5 pt-2">
                    {thumbnails.map((exercise, index) => (
                      <ExerciseImage
                        key={`${exercise.id}-${index}`}
                        exercise={exercise}
                        className="w-10 h-10 rounded-[10px] object-contain bg-media-bg border border-edge p-0.5 shrink-0"
                        compact
                      />
                    ))}
                    {thumbnails.length === 0 && (
                      <div className="w-10 h-10 rounded-[10px] bg-surface-2 border border-edge flex items-center justify-center text-ink-subtle">
                        <Dumbbell size={15} aria-hidden="true" />
                      </div>
                    )}
                    {exerciseCount > 4 && (
                      <div className="w-10 h-10 rounded-[10px] bg-surface-2 border border-edge flex items-center justify-center font-mono-num text-xs font-bold text-ink-muted">
                        +{exerciseCount - 4}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0 pt-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        setExpandedProgramId(isExpanded ? null : program.id)
                      }
                      aria-expanded={isExpanded}
                    >
                      <span>Preview</span>
                      <ChevronDown
                        size={14}
                        className={`transition-transform duration-150 ${
                          isExpanded ? "rotate-180" : ""
                        }`}
                        aria-hidden="true"
                      />
                    </Button>

                    <Button
                      variant="primary"
                      size="sm"
                      iconLeft={Play}
                      disabled={cannotStart}
                      onClick={() => handleStartWorkout(program.id)}
                      aria-label={
                        activeWorkout
                          ? `Resume ${activeWorkout.programName} workout`
                          : cannotStart
                            ? `${program.name} — add exercises to start`
                            : `Start ${program.name} — ${exerciseCount} exercises, approximately ${duration} minutes`
                      }
                    >
                      {activeWorkout
                        ? "Resume"
                        : cannotStart
                          ? "Empty"
                          : "Start"}
                    </Button>
                  </div>
                </div>
              </div>

              {/* Expandable Exercise Preview */}
              {isExpanded && (
                <div className="border-t border-edge bg-surface-2/50 px-4 py-3 space-y-2 animate-fadeIn">
                  <p className="type-label text-ink-muted">Planned Exercises</p>
                  {resolvedExercises.length === 0 ? (
                    <p className="type-caption text-ink-subtle">
                      No exercises assigned to this day yet.
                    </p>
                  ) : (
                    <ol className="divide-y divide-edge">
                      {resolvedExercises.map((ex, idx) => (
                        <li
                          key={`${ex.id}-${idx}`}
                          className="py-2 flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="text-xs font-semibold tabular-nums text-ink-subtle w-5 shrink-0">
                              {idx + 1}.
                            </span>
                            <div className="min-w-0">
                              <p className="font-semibold text-ink truncate">
                                {ex.name}
                              </p>
                              <p className="text-[11px] text-ink-muted truncate">
                                {ex.muscle}
                                {ex.angle ? ` · ${ex.angle}` : ""}
                              </p>
                            </div>
                          </div>
                          <span className="text-xs font-semibold tabular-nums text-ink-muted shrink-0">
                            {ex.defaultSets || 3} × {ex.defaultReps || "8-12"}
                          </span>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              )}
            </Card>
          );
        })}
      </div>

      {/* ── Muscle Recovery Readiness ── */}
      <MuscleRecoveryWidget />

      {/* Plan Switch Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(pendingPlanSwitch)}
        onClose={() => setPendingPlanSwitch(null)}
        onConfirm={() => {
          if (pendingPlanSwitch) {
            setActiveProgram(pendingPlanSwitch);
            setExpandedProgramId(null);
            setPendingPlanSwitch(null);
          }
        }}
        title="Switch Training Plan?"
        description="Your workout history, PRs, and exercise library will be preserved. The weekly schedule and program list will switch to the selected plan's defaults."
        confirmText="Switch Plan"
        cancelText="Keep Current"
        variant="default"
      />
    </div>
  );
}
