import { useMemo, useState } from "react";
import {
  Utensils,
  Check,
  ChevronRight,
  Apple,
  Plus,
  Trash2,
  SlidersHorizontal,
  RefreshCw,
} from "lucide-react";
import useWorkoutStore from "../store/workoutStore";
import { calculateMacros } from "../store/nutritionSlice";
import MealPlanModal from "../components/MealPlanModal";
import NutritionCard from "../components/NutritionCard";
import ReminderWidget from "../components/ReminderWidget";
import { Button, Card, IconButton } from "../components/ui";

export default function Nutrition() {
  const dailyChecklist = useWorkoutStore((s) => s.dailyChecklist);
  const toggleMealEaten = useWorkoutStore((s) => s.toggleMealEaten);
  const addQuickFood = useWorkoutStore((s) => s.addQuickFood);
  const removeQuickFood = useWorkoutStore((s) => s.removeQuickFood);
  const nutritionTargets = useWorkoutStore((s) => s.nutritionTargets);
  const updateNutritionTargets = useWorkoutStore(
    (s) => s.updateNutritionTargets,
  );
  const userProfile = useWorkoutStore((s) => s.userProfile);

  const meals = useMemo(
    () => useWorkoutStore.getState().getMealPlan(nutritionTargets),
    [nutritionTargets],
  );

  const [showMealPlan, setShowMealPlan] = useState(false);
  const [showEditTargets, setShowEditTargets] = useState(false);
  const [targetForm, setTargetForm] = useState(() => ({
    calories: nutritionTargets.calories,
    protein: nutritionTargets.protein,
    carbs: nutritionTargets.carbs,
    fat: nutritionTargets.fat,
  }));

  const [quickName, setQuickName] = useState("");
  const [quickCalories, setQuickCalories] = useState("");
  const [quickProtein, setQuickProtein] = useState("");

  const mealPlanFollowed = dailyChecklist?.mealPlanFollowed || false;
  const mealsEaten = dailyChecklist?.mealsEaten || [];
  const quickFoods = dailyChecklist?.quickFoods || [];

  const openEditTargets = () => {
    setTargetForm({
      calories: nutritionTargets.calories,
      protein: nutritionTargets.protein,
      carbs: nutritionTargets.carbs,
      fat: nutritionTargets.fat,
    });
    setShowEditTargets((prev) => !prev);
  };

  const handleSaveTargets = (e) => {
    e.preventDefault();
    updateNutritionTargets({
      calories: Number(targetForm.calories),
      protein: Number(targetForm.protein),
      carbs: Number(targetForm.carbs),
      fat: Number(targetForm.fat),
    });
    setShowEditTargets(false);
  };

  const handleRecalculateFromProfile = () => {
    const suggested = calculateMacros(userProfile);
    updateNutritionTargets(suggested);
    setTargetForm({
      calories: suggested.calories,
      protein: suggested.protein,
      carbs: suggested.carbs,
      fat: suggested.fat,
    });
  };

  const handleQuickAdd = (e) => {
    e.preventDefault();
    const cal = Number(quickCalories);
    if (!Number.isFinite(cal) || cal <= 0) return;
    addQuickFood({
      name: quickName.trim() || "Quick Snack",
      calories: cal,
      protein: Number(quickProtein) || 0,
    });
    setQuickName("");
    setQuickCalories("");
    setQuickProtein("");
  };

  return (
    <div className="px-4 sm:px-5 lg:px-6 pt-5 pb-10 max-w-6xl mx-auto space-y-5">
      {/* Header */}
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-extrabold text-text flex items-center gap-2 tracking-tight">
            <Apple size={20} className="text-brand" aria-hidden="true" />
            Nutrition &amp; Fuel
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            {new Date().toLocaleDateString("en-US", {
              weekday: "short",
              month: "short",
              day: "numeric",
            })}
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={openEditTargets}
          aria-expanded={showEditTargets}
        >
          <SlidersHorizontal size={14} aria-hidden="true" />
          Edit Targets
        </Button>
      </header>

      {/* Collapsible Edit Daily Targets Panel */}
      {showEditTargets && (
        <Card className="p-4 space-y-3.5 animate-fadeIn">
          <form onSubmit={handleSaveTargets} className="space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-bold uppercase tracking-[0.06em] text-text-muted">
                Daily Nutrition Targets
              </h2>
              <button
                type="button"
                onClick={handleRecalculateFromProfile}
                className="min-h-9 px-2 text-xs text-brand hover:opacity-85 font-semibold inline-flex items-center gap-1.5"
              >
                <RefreshCw size={12} aria-hidden="true" />
                Recalculate from Profile
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                { key: "calories", label: "Calories (kcal)", min: 500 },
                { key: "protein", label: "Protein (g)", min: 0 },
                { key: "carbs", label: "Carbs (g)", min: 0 },
                { key: "fat", label: "Fat (g)", min: 0 },
              ].map((field) => (
                <div key={field.key}>
                  <label
                    htmlFor={`target-${field.key}`}
                    className="block text-xs font-medium text-text-muted mb-1"
                  >
                    {field.label}
                  </label>
                  <input
                    id={`target-${field.key}`}
                    type="number"
                    inputMode="numeric"
                    min={field.min}
                    value={targetForm[field.key]}
                    onChange={(e) =>
                      setTargetForm((prev) => ({
                        ...prev,
                        [field.key]: e.target.value,
                      }))
                    }
                    className="min-h-11 w-full rounded-xl border border-border bg-surface-2 px-3 text-sm font-semibold tabular-nums text-text focus:border-brand focus:outline-none"
                  />
                </div>
              ))}
            </div>

            <div className="flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setShowEditTargets(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm">
                Save Targets
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Main 2-Column Desktop Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 space-y-4">
          <NutritionCard />
          <ReminderWidget />
        </div>

        <div className="lg:col-span-7 space-y-4">
          {/* Quick Add Food / Snack */}
          <Card className="p-4 space-y-3">
            <div>
              <h2 className="text-sm font-bold text-text">
                Quick Add Food or Snack
              </h2>
              <p className="text-xs text-text-muted mt-0.5">
                Log an off-plan snack, shake, or meal directly into today&apos;s
                calories
              </p>
            </div>

            <form
              onSubmit={handleQuickAdd}
              className="grid grid-cols-1 sm:grid-cols-[1fr_110px_110px_auto] gap-2"
            >
              <input
                type="text"
                value={quickName}
                onChange={(e) => setQuickName(e.target.value)}
                placeholder="Food name (e.g. Whey shake)"
                aria-label="Food name"
                className="min-h-11 rounded-xl border border-border bg-surface-2 px-3 text-sm text-text placeholder:text-text-subtle focus:border-brand focus:outline-none"
              />
              <input
                type="number"
                inputMode="numeric"
                min="1"
                value={quickCalories}
                onChange={(e) => setQuickCalories(e.target.value)}
                placeholder="Calories"
                aria-label="Food calories"
                required
                className="min-h-11 rounded-xl border border-border bg-surface-2 px-3 text-sm tabular-nums text-text placeholder:text-text-subtle focus:border-brand focus:outline-none"
              />
              <input
                type="number"
                inputMode="numeric"
                min="0"
                value={quickProtein}
                onChange={(e) => setQuickProtein(e.target.value)}
                placeholder="Protein (g)"
                aria-label="Food protein grams"
                className="min-h-11 rounded-xl border border-border bg-surface-2 px-3 text-sm tabular-nums text-text placeholder:text-text-subtle focus:border-brand focus:outline-none"
              />
              <Button type="submit" variant="primary" size="md">
                <Plus size={15} />
                Add
              </Button>
            </form>

            {quickFoods.length > 0 && (
              <div className="space-y-1.5 pt-2 border-t border-border">
                {quickFoods.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-xl bg-surface-2 border border-border px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-text truncate">
                        {item.name}
                      </p>
                      <p className="text-xs text-text-muted tabular-nums">
                        +{item.calories} kcal
                        {item.protein > 0 ? ` · ${item.protein}g protein` : ""}
                      </p>
                    </div>
                    <IconButton
                      size="sm"
                      variant="ghost"
                      onClick={() => removeQuickFood(item.id)}
                      aria-label={`Remove ${item.name}`}
                      className="text-text-subtle hover:text-danger hover:bg-danger/10"
                    >
                      <Trash2 size={14} />
                    </IconButton>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Daily Meal Tracker */}
          <Card className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-text flex items-center gap-2">
                <Utensils size={15} className="text-info" aria-hidden="true" />
                Daily Meal Tracker
              </h2>
              <button
                type="button"
                onClick={() => setShowMealPlan(true)}
                className="min-h-9 px-2 text-xs text-brand hover:opacity-85 font-semibold transition-colors inline-flex items-center gap-0.5"
                aria-label="View full meal plan"
              >
                Full Plan <ChevronRight size={14} />
              </button>
            </div>

            <div className="space-y-2">
              {meals.map((meal, i) => {
                const isEaten = mealsEaten.includes(i);
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => toggleMealEaten(i)}
                    aria-pressed={isEaten}
                    className={`w-full min-h-14 flex items-center gap-3 p-3 rounded-xl border transition-colors active:scale-[0.99] ${
                      isEaten
                        ? "bg-brand/10 border-brand/40"
                        : "bg-surface-2 border-border hover:border-border-strong"
                    }`}
                    aria-label={`${isEaten ? "Unmark" : "Mark"} ${meal.name} as eaten — ${meal.calories} calories`}
                  >
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                        isEaten
                          ? "bg-brand text-brand-ink"
                          : "bg-surface-1 border-2 border-border-strong text-transparent"
                      }`}
                    >
                      <Check size={12} strokeWidth={3} />
                    </div>
                    <div className="flex-1 text-start min-w-0">
                      <span
                        className={`text-sm font-semibold block truncate ${
                          isEaten ? "text-brand" : "text-text"
                        }`}
                      >
                        {meal.name}
                      </span>
                      <span className="text-xs text-text-muted">
                        {meal.time}
                      </span>
                    </div>
                    <div className="text-end shrink-0 tabular-nums">
                      <span
                        className={`text-xs font-bold block ${
                          isEaten ? "text-brand" : "text-text"
                        }`}
                      >
                        {meal.calories} kcal
                      </span>
                      <span className="text-xs text-text-muted">
                        {meal.protein}g P
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {mealPlanFollowed && (
              <div className="py-2.5 px-3 rounded-xl bg-brand/10 border border-brand/30 text-center">
                <p className="text-xs font-semibold text-brand">
                  All planned meals logged for today!
                </p>
              </div>
            )}
          </Card>
        </div>
      </div>

      <MealPlanModal
        isOpen={showMealPlan}
        onClose={() => setShowMealPlan(false)}
      />
    </div>
  );
}
