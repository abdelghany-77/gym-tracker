import { useMemo, useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import {
  TrendingUp,
  TrendingDown,
  Trophy,
  BarChart3,
} from "lucide-react";
import useWorkoutStore from "../store/workoutStore";
import { parseLocalDate } from "../utils/dateUtils";
import { getCatalogExerciseById } from "../data/exerciseCatalog";
import {
  Badge,
  Card,
  EmptyState,
  SegmentedControl,
} from "./ui";
import {
  formatWeight,
  formatVolume,
  useWeightUnit,
} from "../utils/uiPreferences";

const RANGE_OPTIONS = [
  { value: "1m", label: "1M", days: 30 },
  { value: "3m", label: "3M", days: 90 },
  { value: "6m", label: "6M", days: 180 },
  { value: "1y", label: "1Y", days: 365 },
];

const METRIC_OPTIONS = [
  { value: "e1rm", label: "Est. 1RM" },
  { value: "maxWeight", label: "Top Weight" },
  { value: "volume", label: "Volume" },
];

function ProgressionTooltip({ active, payload, metric, unit }) {
  if (!active || !payload?.length) return null;
  const point = payload[0]?.payload;
  if (!point) return null;

  const displayVal =
    metric === "volume"
      ? formatVolume(point.volume, unit)
      : formatWeight(point[metric], unit);

  return (
    <div className="rounded-input border border-edge-strong bg-surface-1/95 backdrop-blur-md px-3 py-2 shadow-elevated text-xs space-y-1">
      <p className="font-bold text-ink">{point.label}</p>
      <p className="font-extrabold text-brand tabular-nums text-sm">
        {displayVal}
      </p>
      <p className="text-[11px] text-ink-muted tabular-nums">
        Best set: {point.bestSetLabel}
      </p>
    </div>
  );
}

export default function ExerciseProgressionChart() {
  const [unit] = useWeightUnit();
  const history = useWorkoutStore((s) => s.history);
  const exercises = useWorkoutStore((s) => s.exercises);
  const [range, setRange] = useState("3m");
  const [metric, setMetric] = useState("e1rm");
  const [selectedExId, setSelectedExId] = useState("");
  const [nowMs] = useState(() => Date.now());

  const exerciseById = useMemo(
    () => new Map(exercises.map((e) => [e.id, e])),
    [exercises],
  );

  const rangeDays =
    RANGE_OPTIONS.find((r) => r.value === range)?.days || 90;

  const loggedExercises = useMemo(() => {
    const counts = new Map();
    for (const session of history) {
      for (const ex of session.exercises || []) {
        const working = (ex.sets || []).filter(
          (s) => s.type !== "W" && Number(s.weight) > 0,
        );
        if (working.length > 0) {
          counts.set(ex.exerciseId, (counts.get(ex.exerciseId) || 0) + 1);
        }
      }
    }
    return Array.from(counts.entries())
      .map(([id, sessions]) => {
        const def = exerciseById.get(id) || getCatalogExerciseById(id);
        return {
          id,
          name:
            def?.name ||
            String(id)
              .replace(/^mk_/, "")
              .replace(/[-_]+/g, " ")
              .replace(/\b\w/g, (c) => c.toUpperCase()),
          muscle: def?.muscle || "",
          sessions,
        };
      })
      .sort((a, b) => b.sessions - a.sessions || a.name.localeCompare(b.name));
  }, [history, exerciseById]);

  const effectiveExId =
    selectedExId && loggedExercises.some((e) => e.id === selectedExId)
      ? selectedExId
      : loggedExercises[0]?.id || "";

  const allPoints = useMemo(() => {
    if (!effectiveExId) return [];
    const list = [];
    for (const session of history) {
      const ex = (session.exercises || []).find(
        (item) => item.exerciseId === effectiveExId,
      );
      if (!ex) continue;
      const working = (ex.sets || []).filter(
        (s) => s.type !== "W" && Number(s.weight) > 0,
      );
      if (!working.length) continue;

      let maxWeight = 0;
      let e1rm = 0;
      let volume = 0;
      let bestSetLabel = "";

      for (const s of working) {
        const w = Number(s.weight) || 0;
        const r = Number(s.reps) || 0;
        volume += w * r;
        const est = r <= 1 ? w : Math.round(w * (1 + r / 30));
        if (w > maxWeight) maxWeight = w;
        if (est >= e1rm) {
          e1rm = est;
          bestSetLabel = `${w} kg × ${r}`;
        }
      }

      const d = parseLocalDate(session.date);
      list.push({
        date: session.date,
        timestamp: d.getTime(),
        label: d.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        }),
        maxWeight: Math.round(maxWeight * 10) / 10,
        e1rm,
        volume: Math.round(volume),
        bestSetLabel,
      });
    }
    return list;
  }, [history, effectiveExId]);

  const points = useMemo(() => {
    const cutoff = nowMs - rangeDays * 24 * 60 * 60 * 1000;
    const within = allPoints.filter((p) => p.timestamp >= cutoff);
    return within.length > 0 ? within : allPoints;
  }, [allPoints, rangeDays, nowMs]);

  // Muscle-volume breakdown within the selected time range
  const muscleVolume = useMemo(() => {
    const cutoff = nowMs - rangeDays * 24 * 60 * 60 * 1000;
    const totals = new Map();
    for (const session of history) {
      const t = parseLocalDate(session.date).getTime();
      if (t < cutoff && history.length > 0) continue;
      for (const ex of session.exercises || []) {
        const def =
          exerciseById.get(ex.exerciseId) ||
          getCatalogExerciseById(ex.exerciseId);
        const muscle = def?.muscle || "Other";
        let setsCount = 0;
        let vol = 0;
        for (const s of ex.sets || []) {
          if (s.type === "W") continue;
          setsCount += 1;
          vol += (Number(s.weight) || 0) * (Number(s.reps) || 0);
        }
        if (setsCount > 0) {
          const prev = totals.get(muscle) || { muscle, sets: 0, volume: 0 };
          prev.sets += setsCount;
          prev.volume += Math.round(vol);
          totals.set(muscle, prev);
        }
      }
    }
    const sorted = Array.from(totals.values()).sort(
      (a, b) => b.volume - a.volume || b.sets - a.sets,
    );
    const maxVol = Math.max(1, ...sorted.map((m) => m.volume || m.sets));
    return sorted.slice(0, 6).map((item) => ({
      ...item,
      pct: Math.max(8, Math.round(((item.volume || item.sets) / maxVol) * 100)),
    }));
  }, [history, exerciseById, rangeDays, nowMs]);

  if (loggedExercises.length === 0 || allPoints.length === 0) {
    return (
      <EmptyState
        icon={TrendingUp}
        title="No strength history yet"
        description="Log working sets with weights to visualize your strength trend, PRs, and muscle volume over time."
      />
    );
  }

  const values = points.map((p) => p[metric]);
  const firstVal = values[0] ?? 0;
  const latestVal = values[values.length - 1] ?? 0;
  const bestVal = Math.max(...values);
  const delta = Math.round((latestVal - firstVal) * 10) / 10;
  const deltaPct =
    firstVal > 0 ? Math.round(((latestVal - firstVal) / firstVal) * 100) : 0;

  const selectedExName =
    loggedExercises.find((e) => e.id === effectiveExId)?.name || "Exercise";

  const formatMetricVal = (v) =>
    metric === "volume" ? formatVolume(v, unit) : formatWeight(v, unit);

  return (
    <div className="space-y-4">
      <Card padding="md" className="space-y-4">
        {/* Range + Exercise Controls */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="flex-1 min-w-0">
            <label
              htmlFor="progression-exercise-select"
              className="type-label text-ink-muted block mb-1.5"
            >
              Exercise progression
            </label>
            <select
              id="progression-exercise-select"
              value={effectiveExId}
              onChange={(e) => setSelectedExId(e.target.value)}
              className="min-h-11 w-full rounded-input border border-edge-strong bg-surface-2 px-3 text-sm font-semibold text-ink"
            >
              {loggedExercises.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.name} ({ex.sessions}{" "}
                  {ex.sessions === 1 ? "session" : "sessions"})
                </option>
              ))}
            </select>
          </div>

          <SegmentedControl
            label="Time range"
            value={range}
            onChange={setRange}
            options={RANGE_OPTIONS}
            size="sm"
            fullWidth={false}
            className="w-full sm:w-auto shrink-0"
          />
        </div>

        {/* Metric Selector */}
        <SegmentedControl
          label="Progression metric"
          value={metric}
          onChange={setMetric}
          options={METRIC_OPTIONS}
          size="sm"
          fullWidth
        />

        {/* Stat KPIs with Up/Down Delta Badges */}
        <div className="grid grid-cols-3 gap-2.5 border-y border-edge py-3.5">
          <div>
            <p className="type-caption text-ink-muted">Latest</p>
            <p className="text-lg sm:text-xl font-extrabold tabular-nums text-ink mt-0.5">
              {formatMetricVal(latestVal)}
            </p>
          </div>

          <div>
            <p className="type-caption text-ink-muted flex items-center gap-1">
              <Trophy
                size={12}
                className="text-highlight"
                aria-hidden="true"
              />
              All-Time Best
            </p>
            <p className="text-lg sm:text-xl font-extrabold tabular-nums text-ink mt-0.5">
              {formatMetricVal(bestVal)}
            </p>
          </div>

          <div>
            <p className="type-caption text-ink-muted">Net Change</p>
            <div className="mt-1 flex items-center gap-1.5 flex-wrap">
              <Badge
                tone={delta > 0 ? "success" : delta < 0 ? "danger" : "neutral"}
              >
                {delta > 0 ? (
                  <TrendingUp size={11} aria-hidden="true" />
                ) : delta < 0 ? (
                  <TrendingDown size={11} aria-hidden="true" />
                ) : null}
                <span className="tabular-nums">
                  {delta > 0 ? `+${delta}` : delta}
                  {deltaPct !== 0 ? ` (${deltaPct > 0 ? `+${deltaPct}` : deltaPct}%)` : ""}
                </span>
              </Badge>
            </div>
          </div>
        </div>

        {/* Token-Styled Recharts Area Chart (fixed height prevents CLS) */}
        <div className="rounded-input border border-edge bg-base/50 p-3">
          <p className="sr-only">
            {selectedExName} progression chart over {points.length} sessions.
            Latest {metric}: {formatMetricVal(latestVal)}, all-time best:{" "}
            {formatMetricVal(bestVal)}, change: {delta >= 0 ? `+${delta}` : delta}.
          </p>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={points}
                margin={{ top: 10, right: 8, left: -18, bottom: 0 }}
              >
                <defs>
                  <linearGradient
                    id="brandAreaGrad"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="0%"
                      stopColor="var(--color-brand)"
                      stopOpacity={0.28}
                    />
                    <stop
                      offset="100%"
                      stopColor="var(--color-brand)"
                      stopOpacity={0.0}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  stroke="var(--color-chart-grid)"
                  strokeDasharray="3 4"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={{
                    fill: "var(--color-chart-axis)",
                    fontSize: 11,
                    fontFamily: "var(--font-sans)",
                  }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{
                    fill: "var(--color-chart-axis)",
                    fontSize: 11,
                    fontFamily: "var(--font-sans)",
                  }}
                  axisLine={false}
                  tickLine={false}
                  domain={["auto", "auto"]}
                />
                <Tooltip
                  content={<ProgressionTooltip metric={metric} unit={unit} />}
                  cursor={{
                    stroke: "var(--color-edge-strong)",
                    strokeWidth: 1,
                    strokeDasharray: "3 3",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey={metric}
                  isAnimationActive={false}
                  stroke="var(--color-brand)"
                  strokeWidth={2.5}
                  fill="url(#brandAreaGrad)"
                  dot={{
                    r: 3.5,
                    fill: "var(--color-brand)",
                    stroke: "var(--color-base)",
                    strokeWidth: 2,
                  }}
                  activeDot={{
                    r: 5.5,
                    fill: "var(--color-ink)",
                    stroke: "var(--color-brand)",
                    strokeWidth: 2,
                  }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </Card>

      {/* Muscle-Volume Breakdown Bars */}
      {muscleVolume.length > 0 && (
        <Card padding="md" className="space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="type-section text-ink flex items-center gap-2">
              <BarChart3
                size={16}
                className="text-brand"
                aria-hidden="true"
              />
              Muscle Volume
            </h3>
            <span className="type-caption text-ink-subtle uppercase">
              Last {range.toUpperCase()}
            </span>
          </div>

          <div className="space-y-2.5">
            {muscleVolume.map((item) => (
              <div key={item.muscle} className="space-y-1">
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="font-semibold text-ink truncate">
                    {item.muscle}
                  </span>
                  <span className="text-ink-muted tabular-nums shrink-0">
                    {item.sets} sets
                    {item.volume > 0
                      ? ` · ${formatVolume(item.volume, unit)}`
                      : ""}
                  </span>
                </div>
                <div className="h-2 w-full rounded-chip bg-surface-2 overflow-hidden">
                  <div
                    className="h-full rounded-chip bg-brand transition-[width] duration-250"
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
