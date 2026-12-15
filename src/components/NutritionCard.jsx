import { Flame, Beef, Wheat, Droplets, Leaf, Pill } from "lucide-react";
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
  {
    key: "fiber",
    label: "Fiber",
    unit: "g",
    icon: Leaf,
    color: "text-brand",
  },
  {
    key: "calcium",
    label: "Calcium",
    unit: "mg",
    icon: Pill,
    color: "text-text-muted",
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
      <Card className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-text flex items-center gap-1.5">
            <Flame size={14} className="text-warning" aria-hidden="true" />
            Daily Nutrition
          </h3>
          <span className="text-xs text-text-muted tabular-nums font-semibold">
            {caloriesConsumed} / {calorieGoal} kcal
          </span>
        </div>

        <div className="space-y-1.5">
          <ProgressBar
            value={caloriePercent}
            max={100}
            tone={caloriePercent >= 90 ? "brand" : "info"}
            label="Daily calories"
          />
          <p className="text-[11px] text-text-subtle text-end tabular-nums">
            {caloriePercent}% of daily goal
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {macroConfig.slice(0, 3).map((m) => {
            const IconComp = m.icon;
            return (
              <div
                key={m.key}
                className="p-2 rounded-xl bg-surface-2 border border-border text-center"
              >
                <IconComp
                  size={13}
                  className={`${m.color} mx-auto mb-0.5`}
                  aria-hidden="true"
                />
                <p className="text-xs font-bold tabular-nums text-text">
                  {nutritionTargets[m.key]}
                  <span className="text-[10px] font-normal text-text-subtle ms-0.5">
                    {m.unit}
                  </span>
                </p>
                <p className="text-[10px] text-text-muted">{m.label}</p>
              </div>
            );
          })}
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-4 space-y-3.5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-text flex items-center gap-1.5">
          <Flame size={15} className="text-warning" aria-hidden="true" />
          Nutrition Targets
        </h2>
        <span className="text-xs text-text-muted tabular-nums font-semibold">
          {caloriePercent}% of goal
        </span>
      </div>

      <div className="bg-surface-2 rounded-xl p-3.5 border border-border space-y-2.5">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <p className="text-xs text-text-muted font-medium">Daily Calories</p>
            <p className="text-2xl font-extrabold tabular-nums text-text mt-0.5">
              {caloriesConsumed.toLocaleString()}
              <span className="text-xs font-normal text-text-muted ms-1">
                / {calorieGoal.toLocaleString()} kcal
              </span>
            </p>
          </div>
          <span
            className={`text-xs tabular-nums font-bold ${
              remaining === 0 ? "text-brand" : "text-text-muted"
            }`}
          >
            {remaining === 0
              ? "Target hit"
              : `${remaining.toLocaleString()} left`}
          </span>
        </div>

        <ProgressBar
          value={caloriePercent}
          max={100}
          tone={caloriePercent >= 90 ? "brand" : "info"}
          label="Daily calories"
        />
      </div>

      <div className="grid grid-cols-3 gap-2">
        {macroConfig.slice(0, 3).map((m) => {
          const IconComp = m.icon;
          return (
            <div
              key={m.key}
              className="p-2.5 rounded-xl bg-surface-2 border border-border text-center"
            >
              <IconComp
                size={14}
                className={`${m.color} mx-auto mb-1`}
                aria-hidden="true"
              />
              <p className="text-sm font-extrabold tabular-nums text-text">
                {nutritionTargets[m.key]}
                <span className="text-[10px] font-normal text-text-subtle ms-0.5">
                  {m.unit}
                </span>
              </p>
              <p className="text-xs text-text-muted font-medium">{m.label}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-2">
        {macroConfig.slice(3).map((m) => {
          const IconComp = m.icon;
          return (
            <div
              key={m.key}
              className="px-3 py-2.5 rounded-xl bg-surface-2 border border-border flex items-center justify-between"
            >
              <div className="flex items-center gap-1.5">
                <IconComp size={13} className={m.color} aria-hidden="true" />
                <span className="text-xs text-text-muted font-medium">
                  {m.label}
                </span>
              </div>
              <span className="text-xs font-bold tabular-nums text-text">
                {nutritionTargets[m.key]}
                <span className="text-[10px] font-normal text-text-subtle ms-0.5">
                  {m.unit}
                </span>
              </span>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
