import { useState, useMemo } from "react";
import { Droplets, Plus, Minus, Pill, Check } from "lucide-react";
import useWorkoutStore from "../store/workoutStore";
import { haptics } from "../utils/haptics";
import { Card } from "./ui";

export default function ReminderWidget({ compact = false }) {
  const dailyChecklist = useWorkoutStore((s) => s.dailyChecklist);
  const incrementWater = useWorkoutStore((s) => s.incrementWater);
  const decrementWater = useWorkoutStore((s) => s.decrementWater);
  const userWeight = useWorkoutStore((s) => s.userProfile?.weight);
  const waterGoal = useMemo(() => {
    if (!Number.isFinite(userWeight) || userWeight <= 0) return 8;
    return Math.ceil((userWeight * 33) / 250);
  }, [userWeight]);
  const toggleChecklistItem = useWorkoutStore((s) => s.toggleChecklistItem);
  const [animatingCup, setAnimatingCup] = useState(false);

  const waterCount = dailyChecklist?.water || 0;
  const waterPercent = Math.min(100, (waterCount / waterGoal) * 100);
  const waterComplete = waterCount >= waterGoal;
  const vitaminTaken = dailyChecklist?.vitamin || false;

  const handleAddCup = () => {
    incrementWater();
    haptics.medium();
    setAnimatingCup(true);
    setTimeout(() => setAnimatingCup(false), 300);
  };

  if (compact) {
    return (
      <Card padding="sm" className="divide-y divide-edge">
        {/* Compact Water Row */}
        <div className="pb-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Droplets
                size={15}
                className={waterComplete ? "text-success-text shrink-0" : "text-info-text shrink-0"}
                aria-hidden="true"
              />
              <span className="text-xs font-bold text-ink truncate">
                Water Intake
              </span>
              <span
                className={`font-mono-num text-xs font-bold transition-transform ${
                  animatingCup ? "scale-110" : "scale-100"
                } ${waterComplete ? "text-success-text" : "text-info-text"}`}
              >
                {waterCount}/{waterGoal}
              </span>
              <span className="font-mono-num text-[11px] text-ink-subtle hidden sm:inline">
                ({(waterCount * 0.25).toFixed(2)}L)
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={decrementWater}
                disabled={waterCount === 0}
                className="min-w-10 min-h-10 rounded-[10px] bg-surface-2 border border-edge text-ink-muted hover:text-ink hover:bg-surface-3 disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center transition-colors active:scale-[0.97]"
                aria-label="Remove a cup of water"
              >
                <Minus size={14} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleAddCup}
                className={`min-h-10 px-3 rounded-[10px] text-xs font-bold flex items-center justify-center gap-1 transition-all active:scale-[0.97] ${
                  waterComplete
                    ? "bg-success-soft text-success-text border border-success-border hover:bg-success/20"
                    : "bg-brand-fill text-brand-ink hover:bg-brand-hover"
                }`}
                aria-label="Add a cup of water"
              >
                <Plus size={14} strokeWidth={2.5} aria-hidden="true" />
                <span>Cup</span>
              </button>
            </div>
          </div>

          <div
            role="progressbar"
            aria-label="Water intake"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(waterPercent)}
            aria-valuetext={`${waterCount} of ${waterGoal} cups`}
            className="h-1.5 bg-surface-2 rounded-chip overflow-hidden border border-edge"
          >
            <div
              className={`h-full rounded-chip transition-all duration-250 ease-out ${
                waterComplete ? "bg-success" : "bg-info"
              }`}
              style={{ width: `${waterPercent}%` }}
            />
          </div>
        </div>

        {/* Compact Multivitamins Row */}
        <button
          type="button"
          onClick={() => toggleChecklistItem("vitamin")}
          className="w-full pt-2.5 min-h-11 flex items-center justify-between gap-2.5 text-start group"
          aria-pressed={vitaminTaken}
          aria-label={
            vitaminTaken
              ? "Unmark multivitamins as taken"
              : "Mark multivitamins as taken"
          }
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`w-8 h-8 rounded-[10px] flex items-center justify-center shrink-0 transition-colors ${
                vitaminTaken
                  ? "bg-success text-base"
                  : "bg-surface-2 border border-edge text-ink-muted"
              }`}
            >
              <Pill size={15} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p
                className={`text-xs font-bold leading-tight ${
                  vitaminTaken ? "text-success-text" : "text-ink"
                }`}
              >
                Multivitamins
              </p>
              <p className="text-[11px] text-ink-muted leading-tight">
                {vitaminTaken ? "Taken today" : "1 Tablet / Day"}
              </p>
            </div>
          </div>
          <span
            className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-colors ${
              vitaminTaken
                ? "bg-success text-base"
                : "border-2 border-edge-strong text-transparent group-hover:border-brand/60"
            }`}
            aria-hidden="true"
          >
            <Check size={13} strokeWidth={3} />
          </span>
        </button>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {/* Water Intake Card */}
      <Card padding="md">
        <div className="flex items-center justify-between mb-3">
          <h3 className="type-section text-ink flex items-center gap-2">
            <Droplets size={16} className="text-info-text" aria-hidden="true" />
            Water Intake
          </h3>
          {waterComplete ? (
            <span className="text-xs font-bold text-success-text">Goal reached</span>
          ) : (
            <span className="font-mono-num text-xs text-ink-muted">
              {waterGoal - waterCount} cups left
            </span>
          )}
        </div>

        <div className="flex items-center gap-3.5">
          <div className="shrink-0">
            <div
              className={`w-16 h-16 rounded-[14px] border flex flex-col items-center justify-center relative overflow-hidden transition-colors ${
                waterComplete
                  ? "border-success-border bg-success-soft"
                  : "border-edge bg-surface-2"
              }`}
            >
              <div
                className={`absolute bottom-0 inset-x-0 transition-all duration-250 ease-out ${
                  waterComplete ? "bg-success/20" : "bg-info/18"
                }`}
                style={{ height: `${waterPercent}%` }}
              />
              <span
                className={`font-display text-2xl font-extrabold tabular-nums relative z-10 leading-none transition-transform ${
                  animatingCup ? "scale-110" : "scale-100"
                } ${waterComplete ? "text-success-text" : "text-info-text"}`}
              >
                {waterCount}
              </span>
              <span className="font-mono-num text-[11px] text-ink-muted relative z-10 mt-0.5">
                /{waterGoal}
              </span>
            </div>
          </div>

          <div className="flex-1 min-w-0 space-y-2.5">
            <div className="space-y-1">
              <div className="flex justify-between font-mono-num text-xs text-ink-muted">
                <span>
                  {(waterCount * 0.25).toFixed(2)}L /{" "}
                  {(waterGoal * 0.25).toFixed(2)}L
                </span>
                <span className="font-bold text-ink">
                  {Math.round(waterPercent)}%
                </span>
              </div>
              <div
                role="progressbar"
                aria-label="Water intake"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(waterPercent)}
                aria-valuetext={`${waterCount} of ${waterGoal} cups`}
                className="h-2 bg-surface-2 rounded-chip overflow-hidden border border-edge"
              >
                <div
                  className={`h-full rounded-chip transition-all duration-250 ease-out ${
                    waterComplete ? "bg-success" : "bg-info"
                  }`}
                  style={{ width: `${waterPercent}%` }}
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={decrementWater}
                disabled={waterCount === 0}
                className="flex-1 flex items-center justify-center min-h-11 rounded-[11px] bg-surface-2 border border-edge text-ink-muted hover:text-ink hover:bg-surface-3 disabled:opacity-35 disabled:cursor-not-allowed transition-colors active:scale-[0.98]"
                aria-label="Remove a cup of water"
              >
                <Minus size={15} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleAddCup}
                className={`flex-[2] flex items-center justify-center gap-1.5 min-h-11 rounded-[11px] text-xs font-bold transition-all active:scale-[0.98] ${
                  waterComplete
                    ? "bg-success-soft text-success-text border border-success-border hover:bg-success/20"
                    : "bg-brand-fill text-brand-ink hover:bg-brand-hover"
                }`}
                aria-label="Add a cup of water"
              >
                <Plus size={15} strokeWidth={2.5} aria-hidden="true" />
                <span>Add Cup</span>
              </button>
            </div>
          </div>
        </div>
      </Card>

      {/* Multivitamins Toggle Card */}
      <button
        type="button"
        onClick={() => toggleChecklistItem("vitamin")}
        className={`w-full min-h-14 rounded-[15px] p-3.5 border transition-all duration-150 active:scale-[0.99] text-start ${
          vitaminTaken
            ? "border-success-border bg-success-soft"
            : "border-edge bg-surface-1 hover:border-edge-strong"
        }`}
        aria-pressed={vitaminTaken}
        aria-label={
          vitaminTaken
            ? "Unmark multivitamins as taken"
            : "Mark multivitamins as taken"
        }
      >
        <div className="flex items-center gap-3.5">
          <div
            className={`w-10 h-10 rounded-[11px] flex items-center justify-center shrink-0 transition-colors ${
              vitaminTaken
                ? "bg-success text-base"
                : "bg-surface-2 border border-edge text-ink-muted"
            }`}
          >
            <Pill size={18} aria-hidden="true" />
          </div>
          <div className="flex-1 min-w-0">
            <p
              className={`text-sm font-bold ${
                vitaminTaken ? "text-success-text" : "text-ink"
              }`}
            >
              Multivitamins
            </p>
            <p className="type-caption text-ink-muted">1 Tablet / Day</p>
          </div>
          <div
            className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-colors ${
              vitaminTaken
                ? "bg-success text-base"
                : "border-2 border-edge-strong text-transparent"
            }`}
            aria-hidden="true"
          >
            <Check size={13} strokeWidth={3} />
          </div>
        </div>
      </button>
    </div>
  );
}
