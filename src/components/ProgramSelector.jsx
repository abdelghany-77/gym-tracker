import { useState } from "react";
import { Zap, CheckCircle2, ArrowRightLeft, Crown } from "lucide-react";
import useWorkoutStore from "../store/workoutStore";
import { trainingPlans } from "../data/exercises";
import { ConfirmDialog } from "./Modal";
import { Badge } from "./ui";

const planIcons = {
  ppl_upper: Zap,
  bro_split: Crown,
};

export default function ProgramSelector() {
  const activeProgram = useWorkoutStore((s) => s.activeProgram);
  const setActiveProgram = useWorkoutStore((s) => s.setActiveProgram);
  const activeWorkout = useWorkoutStore((s) => s.activeWorkout);
  const [pendingSwitch, setPendingSwitch] = useState(null);

  const handleSelect = (planId) => {
    if (planId === activeProgram) return;
    setPendingSwitch(planId);
  };

  const confirmSwitch = () => {
    if (pendingSwitch) {
      setActiveProgram(pendingSwitch);
      setPendingSwitch(null);
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-ink flex items-center gap-1.5">
          <ArrowRightLeft size={14} className="text-brand" aria-hidden="true" />
          Training Program
        </h2>
        <span className="text-[11px] text-ink-subtle">Weekly split</span>
      </div>

      <div className="space-y-2">
        {Object.entries(trainingPlans).map(([planId, plan]) => {
          const isActive = planId === activeProgram;
          const Icon = planIcons[planId] || Zap;
          const programList = Object.values(plan.programs);
          const totalExercises = programList.reduce(
            (acc, p) => acc + p.exercises.length,
            0,
          );

          return (
            <button
              key={planId}
              type="button"
              onClick={() => handleSelect(planId)}
              className={`w-full text-start rounded-input p-3 border transition-all duration-150 active:scale-[0.99] ${
                isActive
                  ? "border-brand/60 bg-brand/8"
                  : "border-edge bg-surface-2/60 hover:border-edge-strong hover:bg-surface-2"
              }`}
              aria-label={`${isActive ? "Active: " : "Switch to "}${plan.name} — ${plan.description}`}
              aria-pressed={isActive}
            >
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-9 h-9 shrink-0 rounded-lg flex items-center justify-center border ${
                    isActive
                      ? "bg-brand text-brand-ink border-brand"
                      : "bg-surface-1 text-ink-muted border-edge"
                  }`}
                >
                  <Icon size={16} aria-hidden="true" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-xs font-bold text-ink truncate">
                      {plan.name}
                    </h3>
                    {isActive && (
                      <CheckCircle2
                        size={13}
                        className="text-brand shrink-0"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <p className="text-[11px] text-ink-muted tabular-nums truncate mt-0.5">
                    {plan.daysPerWeek} days/wk · {totalExercises} exercises
                  </p>
                </div>

                {isActive ? (
                  <Badge tone="brand" dot>
                    Active
                  </Badge>
                ) : (
                  <span className="text-xs font-semibold text-brand shrink-0">
                    Switch
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      <ConfirmDialog
        isOpen={Boolean(pendingSwitch)}
        onClose={() => setPendingSwitch(null)}
        onConfirm={confirmSwitch}
        title="Switch Training Program?"
        description={
          activeWorkout
            ? "Your active workout and history will be preserved. The weekly schedule and program exercises will be reset to the new plan's defaults."
            : "The weekly schedule and program exercises will be reset to the new plan's defaults. Your workout history and exercise library will be preserved."
        }
        confirmText="Switch Program"
        cancelText="Keep Current"
        variant="default"
      />
    </div>
  );
}
