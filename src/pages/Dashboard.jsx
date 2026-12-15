import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Dumbbell,
  ChevronRight,
  ChevronLeft,
  Flame,
  Edit2,
  Moon,
  Target,
  Play,
  BarChart2,
  Check,
  Receipt,
  Trophy,
  Apple,
  User,
  Clock,
  Activity,
  Compass,
} from "lucide-react";
import ActivityChart from "../components/ActivityChart";
import useWorkoutStore from "../store/workoutStore";
import ReminderWidget from "../components/ReminderWidget";
import { trainingPlans } from "../data/exercises";
import Modal from "../components/Modal";
import WorkoutReceiptModal from "../components/WorkoutReceiptModal";
import { parseLocalDate } from "../utils/dateUtils";
import { Badge, Button, Card, IconButton, StatTile } from "../components/ui";
import { formatVolume, useWeightUnit } from "../utils/uiPreferences";

const WEEK_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function computeSessionVolume(session) {
  if (!session?.exercises) return 0;
  return Math.round(
    session.exercises.reduce(
      (sum, ex) =>
        sum +
        (ex.sets || []).reduce(
          (setSum, s) =>
            s.type === "W"
              ? setSum
              : setSum + (Number(s.weight) || 0) * (Number(s.reps) || 0),
          0,
        ),
      0,
    ),
  );
}

function formatDuration(session) {
  if (!session?.startedAt || !session?.finishedAt) return null;
  const mins = Math.round(
    (new Date(session.finishedAt) - new Date(session.startedAt)) / 60000,
  );
  return mins > 0 ? `${mins}m` : "<1m";
}

function getTimeGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [unit] = useWeightUnit();
  const [editingDayIndex, setEditingDayIndex] = useState(null);
  const [activityDate, setActivityDate] = useState(new Date());
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [receiptSession, setReceiptSession] = useState(null);

  const history = useWorkoutStore((s) => s.history);
  const activeWorkout = useWorkoutStore((s) => s.activeWorkout);
  const weeklySchedule = useWorkoutStore((s) => s.weeklySchedule);
  const activeProgram = useWorkoutStore((s) => s.activeProgram);
  const programs = useWorkoutStore((s) => s.programs);
  const personalRecords = useWorkoutStore((s) => s.personalRecords);
  const activePlan = trainingPlans[activeProgram] || trainingPlans.ppl_upper;

  const heatmapData = useMemo(
    () => useWorkoutStore.getState().getHeatmapData(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [history],
  );

  const nextWorkout = useMemo(
    () => useWorkoutStore.getState().getNextWorkout(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [history, weeklySchedule, programs, activeProgram],
  );

  const recentSessions = useMemo(() => {
    if (!Array.isArray(history) || history.length === 0) return [];
    return [...history].reverse().slice(0, 2);
  }, [history]);

  const lastSession = recentSessions[0] || null;

  const weekStrip = useMemo(() => {
    const now = new Date();
    const todayIndex = (now.getDay() + 6) % 7;
    const monday = new Date(now);
    monday.setDate(now.getDate() - todayIndex);
    monday.setHours(0, 0, 0, 0);

    return WEEK_DAYS.map((label, idx) => {
      const dateObj = new Date(monday);
      dateObj.setDate(monday.getDate() + idx);
      const dateStr = dateObj.toLocaleDateString("en-CA");
      const schedId = weeklySchedule?.[idx];
      const isRest = !schedId || schedId === "rest";
      const program = !isRest ? programs?.[schedId] : null;
      return {
        idx,
        label,
        dayNum: dateObj.getDate(),
        dateStr,
        isToday: idx === todayIndex,
        completed: Boolean(heatmapData?.[dateStr]),
        isRest: isRest || !program,
        shortLabel: program
          ? (program.name || "Workout").split(" ")[0]
          : "Rest",
        fullLabel: program ? program.name || "Workout" : "Rest Day",
      };
    });
  }, [weeklySchedule, programs, heatmapData]);

  const weeklyTargetDays = useMemo(() => {
    const scheduleValues = Array.isArray(weeklySchedule)
      ? weeklySchedule
      : Object.values(weeklySchedule || {});
    const active = scheduleValues.filter(
      (id) => id && id !== "rest" && programs?.[id],
    ).length;
    return active > 0 ? active : 4;
  }, [weeklySchedule, programs]);

  const monthlySummary = useMemo(() => {
    const year = activityDate.getFullYear();
    const month = activityDate.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    let activeDays = 0;
    for (let d = 1; d <= daysInMonth; d++) {
      const key = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      if (heatmapData?.[key]) activeDays++;
    }
    const targetDays = Math.max(
      1,
      Math.round((daysInMonth / 7) * weeklyTargetDays),
    );
    const pct = Math.min(100, Math.round((activeDays / targetDays) * 100));
    return { activeDays, targetDays, pct };
  }, [activityDate, heatmapData, weeklyTargetDays]);

  const stats = useMemo(() => {
    const totalSessions = history.length;
    const totalVolumeKg = history.reduce(
      (sum, s) => sum + computeSessionVolume(s),
      0,
    );
    const prCount = Object.keys(personalRecords || {}).length;

    const thisWeek = history.filter((s) => {
      const d = parseLocalDate(s.date);
      const now = new Date();
      const weekStart = new Date(now);
      weekStart.setDate(now.getDate() - ((now.getDay() + 6) % 7));
      weekStart.setHours(0, 0, 0, 0);
      return d >= weekStart && d <= now;
    }).length;

    let streak = 0;
    const today = new Date();
    for (let i = 0; i < 365; i++) {
      const checkDate = new Date(today);
      checkDate.setDate(today.getDate() - i);
      const dateStr = checkDate.toLocaleDateString("en-CA");
      if (heatmapData[dateStr]) {
        streak++;
      } else if (i > 0) {
        break;
      }
    }

    return { totalSessions, totalVolumeKg, prCount, thisWeek, streak };
  }, [history, heatmapData, personalRecords]);

  const editingProgramId =
    editingDayIndex !== null ? weeklySchedule?.[editingDayIndex] : null;

  const estimatedDuration = nextWorkout?.program?.exercises?.length
    ? nextWorkout.program.exercises.length * 4
    : 45;

  const visibleMuscles = (nextWorkout?.program?.muscles || []).slice(0, 3);
  const extraMuscleCount = Math.max(
    0,
    (nextWorkout?.program?.muscles || []).length - visibleMuscles.length,
  );

  return (
    <div className="px-4 sm:px-5 lg:px-8 pt-3 sm:pt-4 pb-24 lg:pb-8 max-w-6xl mx-auto space-y-3 sm:space-y-3.5">
      {/* ── Compact Header ── */}
      <header className="flex items-center justify-between gap-2.5">
        <div className="min-w-0">
          <p className="type-caption text-ink-muted leading-tight">
            {getTimeGreeting()} ·{" "}
            {new Date().toLocaleDateString("en-US", {
              weekday: "short",
              month: "short",
              day: "numeric",
            })}
          </p>
          <div className="flex items-center gap-2 mt-0.5">
            <h1 className="type-title text-ink truncate leading-tight">
              GymTracker
            </h1>
            <span className="hidden sm:inline-flex shrink-0">
              <Badge tone="neutral">{activePlan.name}</Badge>
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div
            className="inline-flex min-h-11 items-center gap-1.5 rounded-input border border-edge bg-surface-1 px-2.5"
            aria-label={`${stats.streak} day streak`}
          >
            <Flame size={15} className="text-warning" aria-hidden="true" />
            <span className="text-sm font-extrabold tabular-nums text-ink">
              {stats.streak}d
            </span>
          </div>
          <IconButton
            icon={Apple}
            label="Open Nutrition"
            variant="secondary"
            onClick={() => navigate("/nutrition")}
            className="lg:hidden"
          />
          <IconButton
            icon={User}
            label="Open Profile & Settings"
            variant="secondary"
            onClick={() => navigate("/profile")}
            className="lg:hidden"
          />
        </div>
      </header>

      {/* ── Main Compact Responsive Grid ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-4 items-start">
        {/* ── PRIMARY COLUMN (7 cols) ── */}
        <div className="lg:col-span-7 space-y-3">
          {/* Active Workout Resume Banner */}
          {activeWorkout && (
            <Card
              variant="selected"
              padding="md"
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-input bg-brand text-brand-ink">
                  <Play size={18} fill="currentColor" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <Badge tone="brand" dot>
                    In Progress
                  </Badge>
                  <p className="type-section text-ink truncate mt-0.5">
                    {activeWorkout.programName}
                  </p>
                </div>
              </div>
              <Button
                variant="primary"
                size="md"
                iconRight={ChevronRight}
                onClick={() => navigate("/workout/active")}
                aria-label={`Resume ${activeWorkout.programName} workout`}
                className="w-full sm:w-auto"
              >
                Resume workout
              </Button>
            </Card>
          )}

          {/* Today's Workout Hero Card */}
          {nextWorkout && !activeWorkout && (
            <Card padding="md" className="space-y-3">
              <div className="flex items-start justify-between gap-2.5">
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge
                      tone={nextWorkout.daysUntil === 0 ? "brand" : "neutral"}
                      dot={nextWorkout.daysUntil === 0}
                    >
                      {nextWorkout.daysUntil === 0
                        ? "Today's Workout"
                        : `In ${nextWorkout.daysUntil} day${nextWorkout.daysUntil > 1 ? "s" : ""}`}
                    </Badge>
                    {!nextWorkout.isRest && nextWorkout.program && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium tabular-nums text-ink-muted">
                        <Clock size={12} aria-hidden="true" /> ~
                        {estimatedDuration} min
                      </span>
                    )}
                  </div>

                  <h2 className="type-title text-ink truncate leading-tight">
                    {nextWorkout.isRest
                      ? "Rest & Recovery"
                      : nextWorkout.program?.name}
                  </h2>

                  {nextWorkout.isRest ? (
                    <p className="type-caption text-ink-muted">
                      Focus on sleep, hydration, and light mobility work.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {visibleMuscles.map((muscle) => (
                        <span
                          key={muscle}
                          className="rounded-chip border border-edge bg-surface-2 px-2 py-0.5 text-[11px] font-medium text-ink-muted"
                        >
                          {muscle}
                        </span>
                      ))}
                      {extraMuscleCount > 0 && (
                        <span className="rounded-chip border border-edge bg-surface-2 px-2 py-0.5 text-[11px] font-medium text-ink-subtle tabular-nums">
                          +{extraMuscleCount}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <IconButton
                  icon={Edit2}
                  label="Edit schedule"
                  title="Change day target"
                  variant="secondary"
                  onClick={() => setEditingDayIndex(nextWorkout.dayIndex ?? 0)}
                />
              </div>

              <div>
                {!nextWorkout.isRest && nextWorkout.program ? (
                  <Button
                    variant="primary"
                    size="md"
                    fullWidth
                    iconLeft={Play}
                    onClick={() => {
                      useWorkoutStore
                        .getState()
                        .startWorkout(nextWorkout.program.id);
                      navigate("/workout/active");
                    }}
                    aria-label={`Start ${nextWorkout.program?.name}`}
                  >
                    Start workout
                  </Button>
                ) : (
                  <Button
                    variant="secondary"
                    size="md"
                    fullWidth
                    iconRight={ChevronRight}
                    onClick={() => navigate("/workout")}
                    aria-label="Choose a workout"
                  >
                    Browse programs
                  </Button>
                )}
              </div>
            </Card>
          )}

          {/* 7-Day Interactive Week Strip */}
          <Card padding="sm" className="space-y-2">
            <div className="flex items-center justify-between gap-2 px-0.5">
              <h2 className="text-sm font-bold text-ink">This Week</h2>
              <span className="type-caption text-ink-subtle tabular-nums">
                {stats.thisWeek}/{weeklyTargetDays} target days
              </span>
            </div>
            <div className="grid grid-cols-7 gap-1">
              {weekStrip.map((day) => (
                <button
                  key={day.idx}
                  type="button"
                  onClick={() => setEditingDayIndex(day.idx)}
                  aria-label={`${day.label}: ${day.fullLabel}${day.completed ? ", completed" : ""}`}
                  className={`min-h-[54px] rounded-input border px-0.5 py-1.5 flex flex-col items-center justify-between transition-all duration-150 active:scale-[0.97] ${
                    day.isToday
                      ? "border-brand bg-brand/10 text-ink"
                      : day.completed
                        ? "border-brand/35 bg-brand/6 text-ink hover:border-brand/60"
                        : "border-edge bg-surface-2/60 text-ink-muted hover:border-edge-strong hover:text-ink"
                  }`}
                >
                  <span className="text-[10px] font-semibold text-ink-subtle leading-none">
                    {day.label}
                  </span>
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-chip text-[11px] font-bold tabular-nums ${
                      day.completed
                        ? "bg-brand text-brand-ink"
                        : day.isToday
                          ? "bg-brand/20 text-brand"
                          : "text-ink"
                    }`}
                  >
                    {day.completed ? (
                      <Check size={12} strokeWidth={3} aria-hidden="true" />
                    ) : (
                      day.dayNum
                    )}
                  </span>
                  <span
                    className={`max-w-full truncate text-[9px] font-medium leading-none ${
                      day.isRest ? "text-ink-subtle" : "text-ink-muted"
                    }`}
                  >
                    {day.shortLabel}
                  </span>
                </button>
              ))}
            </div>
          </Card>

          {/* 3 Hero Stat Tiles (Workouts, Volume, PRs) */}
          <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
            <StatTile
              label="Workouts"
              value={stats.totalSessions}
              subtext={`${stats.thisWeek} this wk`}
              icon={Activity}
              tone="brand"
            />
            <StatTile
              label="Volume"
              value={formatVolume(stats.totalVolumeKg, unit)}
              subtext="Lifetime"
              icon={Dumbbell}
              tone="info"
            />
            <StatTile
              label="PRs"
              value={stats.prCount}
              subtext="Records"
              icon={Trophy}
              tone="highlight"
            />
          </div>

          {/* Expandable Monthly Consistency Heatmap (collapsed by default to prevent excessive scroll) */}
          <Card padding="none" className="overflow-hidden">
            <button
              type="button"
              onClick={() => setShowAnalytics(!showAnalytics)}
              className="w-full min-h-12 px-3.5 py-2.5 flex items-center justify-between gap-2 text-start hover:bg-surface-2/60 transition-colors"
              aria-expanded={showAnalytics}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <BarChart2
                  size={16}
                  className="text-brand shrink-0"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <span className="text-sm font-bold text-ink block truncate leading-tight">
                    Monthly Consistency
                  </span>
                  <span className="text-[11px] text-ink-muted tabular-nums">
                    {monthlySummary.activeDays}/{monthlySummary.targetDays} days ·{" "}
                    {monthlySummary.pct}% ·{" "}
                    {showAnalytics ? "Hide heatmap" : "View heatmap"}
                  </span>
                </div>
              </div>
              <ChevronRight
                size={16}
                className={`text-ink-muted shrink-0 transition-transform duration-200 ${
                  showAnalytics ? "rotate-90" : ""
                }`}
                aria-hidden="true"
              />
            </button>

            {showAnalytics && (
              <div className="p-3.5 pt-2.5 border-t border-edge space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-ink-muted">
                    Activity Heatmap
                  </span>
                  <div className="flex items-center gap-1 rounded-input border border-edge bg-surface-2 p-0.5">
                    <button
                      type="button"
                      onClick={() =>
                        setActivityDate(
                          new Date(
                            activityDate.getFullYear(),
                            activityDate.getMonth() - 1,
                            1,
                          ),
                        )
                      }
                      className="min-w-9 min-h-9 rounded-lg flex items-center justify-center text-ink-muted hover:text-ink transition-colors"
                      aria-label="Previous month"
                    >
                      <ChevronLeft size={15} aria-hidden="true" />
                    </button>
                    <span className="text-xs font-bold text-ink min-w-[78px] text-center select-none tabular-nums">
                      {activityDate.toLocaleDateString("en-US", {
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setActivityDate(
                          new Date(
                            activityDate.getFullYear(),
                            activityDate.getMonth() + 1,
                            1,
                          ),
                        )
                      }
                      className="min-w-9 min-h-9 rounded-lg flex items-center justify-center text-ink-muted hover:text-ink transition-colors"
                      aria-label="Next month"
                    >
                      <ChevronRight size={15} aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <ActivityChart
                  data={heatmapData}
                  currentDate={activityDate}
                  weeklyTargetDays={weeklyTargetDays}
                />
              </div>
            )}
          </Card>
        </div>

        {/* ── SECONDARY COLUMN (5 cols) ── */}
        <div className="lg:col-span-5 space-y-3">
          {/* Recent Activity / Last Session */}
          {lastSession ? (
            <Card padding="sm" className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 px-0.5">
                <h2 className="text-sm font-bold text-ink flex items-center gap-1.5">
                  <Receipt
                    size={15}
                    className="text-brand"
                    aria-hidden="true"
                  />
                  Last Session
                </h2>
                <button
                  type="button"
                  onClick={() => navigate("/history")}
                  className="text-xs font-semibold text-brand hover:underline"
                >
                  All history
                </button>
              </div>

              <div className="divide-y divide-edge">
                {recentSessions.map((session) => {
                  const vol = computeSessionVolume(session);
                  const sets = (session.exercises || []).reduce(
                    (acc, e) => acc + (e.sets || []).length,
                    0,
                  );
                  const dur = formatDuration(session);
                  return (
                    <button
                      key={session.id || session.date}
                      type="button"
                      onClick={() => setReceiptSession(session)}
                      aria-label={`View receipt for ${session.programName}`}
                      className="w-full py-2 first:pt-1 last:pb-0.5 flex items-center justify-between gap-2.5 text-start hover:opacity-90 transition-opacity min-h-11"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-ink truncate">
                          {session.programName}
                        </p>
                        <p className="text-[11px] text-ink-muted tabular-nums mt-0.5">
                          {parseLocalDate(session.date).toLocaleDateString(
                            "en-US",
                            {
                              weekday: "short",
                              month: "short",
                              day: "numeric",
                            },
                          )}{" "}
                          · {sets} sets
                          {vol > 0 ? ` · ${formatVolume(vol, unit)}` : ""}
                          {dur ? ` · ${dur}` : ""}
                        </p>
                      </div>
                      <ChevronRight
                        size={15}
                        className="text-ink-subtle shrink-0"
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>
            </Card>
          ) : (
            !activeWorkout &&
            !nextWorkout && (
              <Card
                padding="sm"
                className="flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-input bg-surface-2 border border-edge flex items-center justify-center shrink-0">
                    <Target
                      size={18}
                      className="text-brand"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-xs font-bold text-ink truncate">
                      Start Your Journey
                    </h3>
                    <p className="text-[11px] text-ink-muted truncate">
                      Log sets, weights, and progressive overload.
                    </p>
                  </div>
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => navigate("/workout")}
                  className="shrink-0"
                >
                  Start
                </Button>
              </Card>
            )
          )}

          {/* Compact Hydration & Vitamins */}
          <ReminderWidget compact />

          {/* Quick Link to Muscle Angle Coverage (keeps Home concise) */}
          <Card padding="none">
            <button
              type="button"
              onClick={() => navigate("/history?tab=angles")}
              className="w-full min-h-12 px-3.5 py-2.5 flex items-center justify-between gap-2 text-start hover:bg-surface-2/60 transition-colors rounded-card"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Compass
                  size={16}
                  className="text-info shrink-0"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <span className="text-xs font-bold text-ink block truncate leading-tight">
                    Muscle Balance &amp; Angles
                  </span>
                  <span className="text-[11px] text-ink-muted">
                    Full radar coverage in Progress
                  </span>
                </div>
              </div>
              <ChevronRight
                size={15}
                className="text-ink-subtle shrink-0"
                aria-hidden="true"
              />
            </button>
          </Card>
        </div>
      </div>

      {/* ── Edit Day's Schedule Modal ── */}
      <Modal
        isOpen={editingDayIndex !== null}
        onClose={() => setEditingDayIndex(null)}
        title={
          editingDayIndex !== null
            ? `Change ${WEEK_DAYS[editingDayIndex]}'s workout`
            : "Change day's workout"
        }
      >
        <div className="p-4 space-y-2 max-h-[60vh] overflow-y-auto custom-scrollbar">
          <button
            type="button"
            onClick={() => {
              if (editingDayIndex !== null) {
                useWorkoutStore
                  .getState()
                  .setSchedule(editingDayIndex, "rest");
                setEditingDayIndex(null);
              }
            }}
            className={`w-full min-h-12 flex items-center gap-3 p-3 rounded-input transition-colors border ${
              !editingProgramId || editingProgramId === "rest"
                ? "bg-brand/10 border-brand/50"
                : "border-edge bg-surface-2/40 hover:bg-surface-2"
            }`}
          >
            <div className="w-10 h-10 rounded-input bg-surface-2 flex items-center justify-center text-ink-muted shrink-0">
              <Moon size={17} aria-hidden="true" />
            </div>
            <div className="text-start flex-1">
              <p className="text-sm font-semibold text-ink">Rest Day</p>
              <p className="type-caption text-ink-muted">
                Active recovery &amp; sleep
              </p>
            </div>
          </button>

          {Object.values(programs || {}).map((program) => {
            const isCurrent = editingProgramId === program.id;
            return (
              <button
                key={program.id}
                type="button"
                onClick={() => {
                  if (editingDayIndex !== null) {
                    useWorkoutStore
                      .getState()
                      .setSchedule(editingDayIndex, program.id);
                    setEditingDayIndex(null);
                  }
                }}
                className={`w-full min-h-12 flex items-center gap-3 p-3 rounded-input transition-colors border ${
                  isCurrent
                    ? "bg-brand/10 border-brand/50"
                    : "border-edge bg-surface-2/40 hover:bg-surface-2"
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-input flex items-center justify-center shrink-0 ${
                    isCurrent
                      ? "bg-brand text-brand-ink"
                      : "bg-surface-2 text-ink-muted"
                  }`}
                >
                  <Dumbbell size={17} aria-hidden="true" />
                </div>
                <div className="text-start flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate text-ink">
                    {program.name}
                  </p>
                  <p className="type-caption text-ink-muted truncate">
                    {(program.muscles || []).join(" · ")}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </Modal>

      {/* ── Shareable Receipt Modal ── */}
      {receiptSession && (
        <WorkoutReceiptModal
          isOpen={Boolean(receiptSession)}
          session={receiptSession}
          onClose={() => setReceiptSession(null)}
        />
      )}
    </div>
  );
}
