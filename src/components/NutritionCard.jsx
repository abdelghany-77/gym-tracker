import { Flame, Beef, Wheat, Droplets } from "lucide-react";
import useWorkoutStore from "../store/workoutStore";
import { Card, ProgressBar } from "./ui";

const macroConfig = [
  {
    key: "protein",
    label: "Protein",
    unit: "g",
    icon: Beef,
    color: "text-info",
  },
  {
    key: "carbs",
    label: "Carbs",
    unit: "g",
    icon: Wheat,
    color: "text-warning",
  },
  {
    key: "fat",
    label: "Fat",
    unit: "g",
    icon: Droplets,
    color: "text-highlight",
  },
];

export default function NutritionCard({ compact = false }) {
  const nutritionTargets = useWorkoutStore((s) => s.nutritionTargets);
  const dailyChecklist = useWorkoutStore((s) => s.dailyChecklist);
  const caloriesConsumed = dailyChecklist?.caloriesConsumed || 0;
  const calorieGoal = nutritionTargets.calories || 0;
  const remaining = Math.max(0, calorieGoal - caloriesConsumed);
  const caloriePercent =
    calorieGoal > 0
      ? Math.max(
          0,
          Math.min(100, Math.round((caloriesConsumed / calorieGoal) * 100)),
        )
      : 0;

  if (compact) {
    return (
      <Card className="p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-bold text-ink flex items-center gap-1.5">
            <Flame size={14} className="text-warning" aria-hidden="true" />
            Daily Nutrition
          </h3>
          <span className="text-xs text-ink-muted tabular-nums font-semibold">
            {caloriesConsumed} / {calorieGoal} kcal
          </span>
        </div>

        <ProgressBar
          value={caloriePercent}
          max={100}
          tone={caloriePercent >= 90 ? "brand" : "info"}
          label="Daily calories"
        />

        <div className="grid grid-cols-3 divide-x divide-edge rounded-input bg-surface-2 border border-edge py-1.5 text-center tabular-nums">
          {macroConfig.map((m) => (
            <div key={m.key} className="px-1.5">
              <p className="text-xs font-bold text-ink">
                {nutritionTargets[m.key]}
                <span className="text-[10px] font-normal text-ink-subtle ms-0.5">
                  {m.unit}
                </span>
              </p>
              <p className="text-[10px] text-ink-muted">{m.label}</p>
            </div>
          ))}
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-4 space-y-3">
      {/* Calorie Hero */}
      <div className="space-y-2">
        <div className="flex items-baseline justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-subtle flex items-center gap-1.5">
              <Flame size={13} className="text-warning" aria-hidden="true" />
              Daily Calories
            </p>
            <p className="text-2xl font-extrabold tabular-nums text-ink mt-0.5 leading-none">
              {caloriesConsumed.toLocaleString()}
              <span className="text-xs font-medium text-ink-muted ms-1.5">
                / {calorieGoal.toLocaleString()} kcal
              </span>
            </p>
          </div>
          <div className="text-end shrink-0 tabular-nums">
            <span
              className={`block text-xs font-bold ${
                remaining === 0 ? "text-brand" : "text-ink"
              }`}
            >
              {remaining === 0
                ? "Target hit"
                : `${remaining.toLocaleString()} left`}
            </span>
            <span className="text-[11px] text-ink-subtle font-medium">
              {caloriePercent}% of goal
            </span>
          </div>
        </div>

        <ProgressBar
          value={caloriePercent}
          max={100}
          tone={caloriePercent >= 90 ? "brand" : "info"}
          label="Daily calories"
        />
      </div>

      {/* Unified 3-column Macro Strip */}
      <div className="grid grid-cols-3 divide-x divide-edge rounded-input bg-surface-2 border border-edge py-2 text-center tabular-nums">
        {macroConfig.map((m) => {
          const IconComp = m.icon;
          return (
            <div key={m.key} className="px-2">
              <div className="inline-flex items-center justify-center gap-1 text-[11px] text-ink-muted font-medium">
                <IconComp size={12} className={m.color} aria-hidden="true" />
                <span>{m.label}</span>
              </div>
              <p className="text-sm font-extrabold text-ink mt-0.5">
                {nutritionTargets[m.key]}
                <span className="text-[10px] font-normal text-ink-subtle ms-0.5">
                  {m.unit}
                </span>
              </p>
            </div>
          );
        })}
      </div>

      {/* Single quiet micro-nutrient footer line */}
      <div className="flex items-center justify-between text-[11px] text-ink-muted tabular-nums pt-0.5">
        <span>
          Fiber target:{" "}
          <strong className="text-ink">{nutritionTargets.fiber}g</strong>
        </span>
        <span>
          Calcium target:{" "}
          <strong className="text-ink">{nutritionTargets.calcium}mg</strong>
        </span>
      </div>
    </Card>
  );
}
