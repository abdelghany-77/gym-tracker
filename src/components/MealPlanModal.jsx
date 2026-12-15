import { useMemo } from "react";
import { Utensils, Clock, Flame, Check } from "lucide-react";
import Modal from "./Modal";
import useWorkoutStore from "../store/workoutStore";
import { Button, ProgressBar } from "./ui";

export default function MealPlanModal({ isOpen, onClose }) {
  const nutritionTargets = useWorkoutStore((s) => s.nutritionTargets);
  const dailyChecklist = useWorkoutStore((s) => s.dailyChecklist);
  const toggleMealEaten = useWorkoutStore((s) => s.toggleMealEaten);
  const meals = useMemo(
    () => useWorkoutStore.getState().getMealPlan(nutritionTargets),
    [nutritionTargets],
  );

  if (!isOpen) return null;

  const mealsEaten = dailyChecklist?.mealsEaten || [];
  const totalCals = meals.reduce((acc, m) => acc + m.calories, 0);
  const totalProtein = meals.reduce((acc, m) => acc + m.protein, 0);
  const eatenCals = mealsEaten.reduce(
    (acc, idx) =>
      acc + (dailyChecklist?.mealCalories?.[idx] ?? meals[idx]?.calories ?? 0),
    0,
  );
  const eatenProtein = mealsEaten.reduce(
    (acc, idx) => acc + (meals[idx]?.protein || 0),
    0,
  );
  const progressPercent =
    totalCals > 0
      ? Math.min(100, Math.round((eatenCals / totalCals) * 100))
      : 0;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Your Meal Plan"
      titleIcon={<Utensils size={16} className="text-warning" />}
      maxWidth="max-w-md"
      position="bottom"
    >
      <div className="max-h-[75dvh] flex flex-col">
        <p className="px-4 py-2 text-xs text-text-muted shrink-0 tabular-nums">
          {totalCals.toLocaleString()} kcal · Based on your profile
        </p>

        <div className="px-4 py-3 bg-surface-2 border-y border-border shrink-0 space-y-2.5">
          <div className="flex items-center justify-around tabular-nums">
            <div className="text-center">
              <p className="text-lg font-extrabold text-warning">
                {eatenCals}
                <span className="text-xs font-normal text-text-subtle ms-0.5">
                  /{totalCals}
                </span>
              </p>
              <p className="text-[10px] font-semibold text-text-subtle uppercase tracking-[0.06em]">
                Calories
              </p>
            </div>
            <div className="w-px h-8 bg-border" />
            <div className="text-center">
              <p className="text-lg font-extrabold text-info">
                {eatenProtein}g
                <span className="text-xs font-normal text-text-subtle ms-0.5">
                  /{totalProtein}g
                </span>
              </p>
              <p className="text-[10px] font-semibold text-text-subtle uppercase tracking-[0.06em]">
                Protein
              </p>
            </div>
            <div className="w-px h-8 bg-border" />
            <div className="text-center">
              <p className="text-lg font-extrabold text-brand">
                {mealsEaten.length}
                <span className="text-xs font-normal text-text-subtle ms-0.5">
                  /{meals.length}
                </span>
              </p>
              <p className="text-[10px] font-semibold text-text-subtle uppercase tracking-[0.06em]">
                Meals
              </p>
            </div>
          </div>
          <ProgressBar
            value={progressPercent}
            max={100}
            tone={progressPercent >= 90 ? "brand" : "warning"}
            label="Meal plan progress"
          />
          <p className="text-xs text-text-muted text-center tabular-nums">
            {progressPercent}% of daily goal completed
          </p>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2.5">
          {meals.map((meal, i) => {
            const isEaten = mealsEaten.includes(i);
            return (
              <button
                key={i}
                type="button"
                onClick={() => toggleMealEaten(i)}
                aria-pressed={isEaten}
                className={`w-full text-start rounded-2xl p-3.5 border transition-colors active:scale-[0.99] ${
                  isEaten
                    ? "bg-brand/10 border-brand/35"
                    : "bg-surface-2 border-border hover:border-border-strong"
                }`}
              >
                <div className="flex items-center justify-between mb-2 gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                        isEaten
                          ? "bg-brand text-brand-ink"
                          : "bg-surface-1 border-2 border-border-strong text-transparent"
                      }`}
                    >
                      <Check size={13} strokeWidth={3} />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[11px] text-text-subtle flex items-center gap-1">
                        <Clock size={10} />
                        {meal.time}
                      </span>
                      <h4
                        className={`text-sm font-bold leading-tight truncate ${
                          isEaten ? "text-brand" : "text-text"
                        }`}
                      >
                        {meal.name}
                      </h4>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 tabular-nums text-xs font-semibold">
                    <span
                      className={`flex items-center gap-0.5 ${
                        isEaten ? "text-brand" : "text-warning"
                      }`}
                    >
                      <Flame size={11} />
                      {meal.calories}
                    </span>
                    <span className={isEaten ? "text-brand" : "text-info"}>
                      {meal.protein}g P
                    </span>
                  </div>
                </div>

                <ul className="ms-9 space-y-0.5">
                  {meal.items.map((item, j) => (
                    <li
                      key={j}
                      className={`text-xs flex items-start gap-1.5 transition-colors ${
                        isEaten
                          ? "text-text-subtle line-through"
                          : "text-text-muted"
                      }`}
                    >
                      <span className="mt-0.5 text-text-subtle">•</span>
                      {item}
                    </li>
                  ))}
                </ul>
              </button>
            );
          })}
        </div>

        <div className="p-4 border-t border-border shrink-0">
          {mealsEaten.length === meals.length ? (
            <div className="w-full py-3 rounded-xl bg-brand/15 border border-brand/35 text-center">
              <p className="text-sm font-bold text-brand">
                All meals completed
              </p>
              <p className="text-xs text-text-muted mt-0.5">
                Daily meal plan logged in full
              </p>
            </div>
          ) : (
            <Button variant="secondary" fullWidth onClick={onClose}>
              Close · {meals.length - mealsEaten.length} meals remaining
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
