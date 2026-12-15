import { useState, useMemo } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Activity, Dumbbell } from "lucide-react";
import useWorkoutStore from "../../store/workoutStore";
import { parseLocalDate } from "../../utils/dateUtils";
import { useWeightUnit, formatWeight } from "../../utils/uiPreferences";

const calculate1RM = (weight, reps) => {
  const load = Number(weight);
  const repetitions = Number(reps);
  if (
    !Number.isFinite(load) ||
    !Number.isFinite(repetitions) ||
    load <= 0 ||
    repetitions <= 0
  )
    return 0;
  if (repetitions === 1) return load;
  return Math.round(load * (1 + repetitions / 30));
};

function CustomOrmTooltip({ active, payload, label, unit }) {
  if (!active || !payload?.length) return null;
  const val = payload[0]?.value;
  return (
    <div className="rounded-xl border border-border-strong bg-surface-1 px-3 py-2 text-xs shadow-[var(--shadow-card)]">
      <p className="text-text-subtle font-medium mb-0.5">{label}</p>
      <p className="font-extrabold text-brand tabular-nums">
        {formatWeight(val, unit)} est. 1RM
      </p>
    </div>
  );
}

export default function OneRepMaxChart() {
  const history = useWorkoutStore((s) => s.history);
  const globalExercises = useWorkoutStore((s) => s.exercises);
  const [unit] = useWeightUnit();

  const exercisesWithData = useMemo(() => {
    const exerciseSet = new Set();
    history.forEach((session) => {
      session.exercises.forEach((ex) => {
        if (ex.sets.some((set) => calculate1RM(set.weight, set.reps) > 0))
          exerciseSet.add(ex.exerciseId);
      });
    });

    return Array.from(exerciseSet)
      .map((id) => globalExercises.find((e) => e.id === id))
      .filter(Boolean)
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [history, globalExercises]);

  const [preferredExercise, setSelectedExercise] = useState("");
  const selectedExercise = exercisesWithData.some(
    (exercise) => exercise.id === preferredExercise,
  )
    ? preferredExercise
    : exercisesWithData.find(
        (exercise) => exercise.id === "chest_bb_flat_bench",
      )?.id ||
      exercisesWithData[0]?.id ||
      "";

  const chartData = useMemo(() => {
    if (!selectedExercise) return [];
    const dataPoints = [];

    history.forEach((session) => {
      const exerciseInSession = session.exercises.find(
        (e) => e.exerciseId === selectedExercise,
      );
      if (exerciseInSession) {
        let best1RM = 0;
        exerciseInSession.sets.forEach((set) => {
          const current1RM = calculate1RM(set.weight, set.reps);
          if (current1RM > best1RM) best1RM = current1RM;
        });

        if (best1RM > 0) {
          dataPoints.push({
            date: parseLocalDate(session.date).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
            }),
            rawDate: parseLocalDate(session.date).getTime(),
            orm: best1RM,
          });
        }
      }
    });

    return dataPoints.sort((a, b) => a.rawDate - b.rawDate);
  }, [history, selectedExercise]);

  if (exercisesWithData.length === 0) return null;

  const latestOrm = chartData[chartData.length - 1]?.orm;
  const activeName =
    exercisesWithData.find((e) => e.id === selectedExercise)?.name ||
    "Exercise";

  return (
    <div className="bg-surface-2 rounded-2xl p-4 border border-border space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h3 className="text-sm font-bold text-text flex items-center gap-2">
          <Activity size={15} className="text-brand" aria-hidden="true" />
          1RM Progression
        </h3>

        <select
          aria-label="Select exercise for 1RM progression"
          value={selectedExercise}
          onChange={(e) => setSelectedExercise(e.target.value)}
          className="min-h-11 bg-surface-1 text-sm text-text rounded-xl px-3 py-1.5 border border-border outline-none focus:border-brand"
        >
          {exercisesWithData.map((e) => (
            <option key={e.id} value={e.id}>
              {e.name}
            </option>
          ))}
        </select>
      </div>

      {chartData.length < 2 ? (
        <div className="text-center py-6">
          <Dumbbell
            size={22}
            className="mx-auto text-text-subtle mb-2"
            aria-hidden="true"
          />
          <p className="text-xs text-text-muted">
            Log this exercise in at least 2 sessions to view your 1RM trend.
          </p>
        </div>
      ) : (
        <>
          <p className="sr-only">
            Estimated 1RM trend for {activeName}: {chartData.length} sessions,
            latest estimated 1RM is {formatWeight(latestOrm, unit)}.
          </p>
          <div className="w-full h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={chartData}
                margin={{ top: 10, right: 10, left: -16, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="colorOrmToken" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="5%"
                      stopColor="var(--color-brand)"
                      stopOpacity={0.28}
                    />
                    <stop
                      offset="95%"
                      stopColor="var(--color-brand)"
                      stopOpacity={0}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--color-chart-grid)"
                  vertical={false}
                />
                <XAxis
                  dataKey="date"
                  stroke="var(--color-chart-axis)"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="var(--color-chart-axis)"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip content={<CustomOrmTooltip unit={unit} />} />
                <Area
                  type="monotone"
                  dataKey="orm"
                  stroke="var(--color-brand)"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#colorOrmToken)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </div>
  );
}
