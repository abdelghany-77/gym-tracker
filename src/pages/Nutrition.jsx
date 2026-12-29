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
  User,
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
    <div className="px-4 sm:px-5 lg:px-6 pt-4 pb-8 max-w-5xl mx-auto space-y-3.5">
      {/* Athletic Header */}
      <header className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="type-label text-ink-subtle">Daily Fuel</p>
          <h1 className="type-display text-ink flex items-center gap-2 mt-0.5">
            <Apple size={22} className="text-brand-text shrink-0" aria-hidden="true" />
            Nutrition &amp; Fuel
          </h1>
          <p className="font-mono-num text-xs text-ink-muted mt-1">
            {new Date().toLocaleDateString("en-US", {
              weekday: "short",
              month: "short",
              day: "numeric",
            })}{" "}
            · {mealsEaten.length}/{meals.length} meals logged
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <Button
            variant="secondary"
            size="sm"
            iconLeft={SlidersHorizontal}
            onClick={openEditTargets}
            aria-expanded={showEditTargets}
          >
            Edit Targets
          </Button>
          <a
            href="#/profile"
            aria-label="Go to profile"
            className="lg:hidden min-h-9 min-w-9 rounded-input border border-edge bg-surface-1 hover:bg-surface-2 flex items-center justify-center text-ink-muted hover:text-ink transition-colors"
          >
            <User size={15} aria-hidden="true" />
          </a>
        </div>
      </header>

      {/* Collapsible Edit Daily Targets Panel */}
      {showEditTargets && (
        <Card className="p-3.5 space-y-3 animate-fadeIn">
          <form onSubmit={handleSaveTargets} className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[11px] font-bold uppercase tracking-[0.06em] text-ink-muted">
                Daily Nutrition Targets
              </h2>
              <button
                type="button"
                onClick={handleRecalculateFromProfile}
                className="min-h-8 px-2 text-xs text-brand hover:opacity-85 font-semibold inline-flex items-center gap-1"
              >
                <RefreshCw size={12} aria-hidden="true" />
                From Profile
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { key: "calories", label: "Calories (kcal)", min: 500 },
                { key: "protein", label: "Protein (g)", min: 0 },
                { key: "carbs", label: "Carbs (g)", min: 0 },
                { key: "fat", label: "Fat (g)", min: 0 },
              ].map((field) => (
                <div key={field.key}>
                  <label
                    htmlFor={`target-${field.key}`}
                    className="block text-[11px] font-medium text-ink-muted mb-1"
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
                    className="min-h-10 w-full rounded-input border border-edge bg-surface-2 px-2.5 text-sm font-semibold tabular-nums text-ink focus:border-brand focus:outline-none"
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
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
        <div className="lg:col-span-5 space-y-3">
          <NutritionCard />
          <ReminderWidget compact />
        </div>

        <div className="lg:col-span-7 space-y-3">
          {/* Daily Meal Tracker (primary action first) */}
          <Card className="p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-ink flex items-center gap-1.5">
                <Utensils size={14} className="text-info" aria-hidden="true" />
                Daily Meal Tracker
              </h2>
              <button
                type="button"
                onClick={() => setShowMealPlan(true)}
                className="min-h-8 px-1.5 text-xs text-brand hover:opacity-85 font-semibold transition-colors inline-flex items-center gap-0.5"
                aria-label="View full meal plan"
              >
                Full Plan <ChevronRight size={13} aria-hidden="true" />
              </button>
            </div>

            <div className="divide-y divide-edge/70 rounded-input border border-edge bg-surface-2/60 overflow-hidden">
              {meals.map((meal, i) => {
                const isEaten = mealsEaten.includes(i);
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => toggleMealEaten(i)}
                    aria-pressed={isEaten}
                    className={`w-full min-h-12 flex items-center gap-2.5 px-3 py-2 transition-colors active:scale-[0.995] ${
                      isEaten
                        ? "bg-success-soft"
                        : "hover:bg-surface-2"
                    }`}
                    aria-label={`${isEaten ? "Unmark" : "Mark"} ${meal.name} as eaten — ${meal.calories} calories`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                        isEaten
                          ? "bg-success text-base"
                          : "bg-surface-1 border-2 border-edge-strong text-transparent"
                      }`}
                    >
                      <Check size={11} strokeWidth={3} aria-hidden="true" />
                    </div>
                    <div className="flex-1 text-start min-w-0">
                      <span
                        className={`text-[13px] font-semibold block truncate ${
                          isEaten ? "text-success-text" : "text-ink"
                        }`}
                      >
                        {meal.name}
                      </span>
                      <span className="text-[11px] text-ink-muted block truncate">
                        {meal.time}
                      </span>
                    </div>
                    <div className="text-end shrink-0 font-mono-num">
                      <span
                        className={`text-xs font-bold block ${
                          isEaten ? "text-success-text" : "text-ink"
                        }`}
                      >
                        {meal.calories} kcal
                      </span>
                      <span className="text-[11px] text-ink-muted">
                        {meal.protein}g P
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {mealPlanFollowed && (
              <div className="py-1.5 px-3 rounded-[10px] bg-success-soft border border-success-border text-center">
                <p className="text-xs font-bold text-success-text">
                  All planned meals logged for today!
                </p>
              </div>
            )}
          </Card>

          {/* Compact Quick Add Food / Snack */}
          <Card className="p-3.5 space-y-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-sm font-bold text-ink">
                Quick Add Food or Snack
              </h2>
              <span className="text-[11px] text-ink-subtle">
                Off-plan item
              </span>
            </div>

            <form
              onSubmit={handleQuickAdd}
              className="grid grid-cols-12 gap-2"
            >
              <input
                type="text"
                value={quickName}
                onChange={(e) => setQuickName(e.target.value)}
                placeholder="Food name (e.g. Whey shake)"
                aria-label="Food name"
                className="col-span-12 sm:col-span-5 min-h-10 rounded-input border border-edge bg-surface-2 px-3 text-sm text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none"
              />
              <input
                type="number"
                inputMode="numeric"
                min="1"
                value={quickCalories}
                onChange={(e) => setQuickCalories(e.target.value)}
                placeholder="kcal"
                aria-label="Food calories"
                required
                className="col-span-4 sm:col-span-2 min-h-10 rounded-input border border-edge bg-surface-2 px-2.5 text-sm tabular-nums text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none"
              />
              <input
                type="number"
                inputMode="numeric"
                min="0"
                value={quickProtein}
                onChange={(e) => setQuickProtein(e.target.value)}
                placeholder="Protein (g)"
                aria-label="Food protein grams"
                className="col-span-4 sm:col-span-3 min-h-10 rounded-input border border-edge bg-surface-2 px-2.5 text-sm tabular-nums text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none"
              />
              <Button
                type="submit"
                variant="primary"
                size="sm"
                iconLeft={Plus}
                className="col-span-4 sm:col-span-2 min-h-10"
              >
                Add
              </Button>
            </form>

            {quickFoods.length > 0 && (
              <div className="divide-y divide-edge/70 pt-1.5 border-t border-edge">
                {quickFoods.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 py-1.5"
                  >
                    <div className="min-w-0 flex items-baseline gap-2">
                      <span className="text-xs font-semibold text-ink truncate">
                        {item.name}
                      </span>
                      <span className="text-[11px] text-ink-muted tabular-nums shrink-0">
                        +{item.calories} kcal
                        {item.protein > 0 ? ` · ${item.protein}g P` : ""}
                      </span>
                    </div>
                    <IconButton
                      size="sm"
                      variant="ghost"
                      onClick={() => removeQuickFood(item.id)}
                      aria-label={`Remove ${item.name}`}
                      className="text-ink-subtle hover:text-danger hover:bg-danger/10"
                    >
                      <Trash2 size={13} />
                    </IconButton>
                  </div>
                ))}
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
