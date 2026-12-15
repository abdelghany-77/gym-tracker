import { useState } from "react";
import {
  Zap,
  Dumbbell,
  CheckCircle2,
  ArrowRightLeft,
  Calendar,
  Target,
  Crown,
} from "lucide-react";
import useWorkoutStore from "../store/workoutStore";
import { trainingPlans } from "../data/exercises";
import { ConfirmDialog } from "./Modal";
import { Badge } from "./ui";

const planMeta = {
  ppl_upper: {
    icon: Zap,
    highlights: [
      "Push / Pull / Legs / Upper",
      "Compound + Isolation balance",
      "Full body coverage in 4 days",
      "Intermediate to advanced",
    ],
  },
  bro_split: {
    icon: Crown,
    highlights: [
      "One muscle group per day",
      "High single-session volume",
      "Classic hypertrophy split",
      "Focused muscle recovery",
    ],
  },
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
    <div className="space-y-3">
      <div className="flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-input bg-brand/12 border border-brand/25 flex items-center justify-center shrink-0">
          <ArrowRightLeft size={16} className="text-brand" aria-hidden="true" />
        </div>
        <div>
          <h2 className="type-section text-ink">Training Program</h2>
          <p className="type-caption text-ink-muted">
            Choose your weekly split architecture
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {Object.entries(trainingPlans).map(([planId, plan]) => {
          const isActive = planId === activeProgram;
          const meta = planMeta[planId] || planMeta.ppl_upper;
          const Icon = meta.icon;
          const programList = Object.values(plan.programs);

          return (
            <button
              key={planId}
              type="button"
              onClick={() => handleSelect(planId)}
              className={`w-full text-start rounded-card p-4 border transition-all duration-150 active:scale-[0.99] ${
                isActive
                  ? "border-brand/60 bg-brand/6"
                  : "border-edge bg-surface-1 hover:border-edge-strong hover:bg-surface-2/60"
              }`}
              aria-label={`${isActive ? "Active: " : "Switch to "}${plan.name} — ${plan.description}`}
              aria-pressed={isActive}
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-start gap-3">
                  <div
                    className={`w-10 h-10 shrink-0 rounded-input flex items-center justify-center border ${
                      isActive
                        ? "bg-brand text-brand-ink border-brand"
                        : "bg-surface-2 text-ink-muted border-edge"
                    }`}
                  >
                    <Icon size={19} aria-hidden="true" />
                  </div>

                  <div className="flex-1 min-w-[140px]">
                    <div className="flex items-center gap-2">
                      <h3 className="type-section text-ink">{plan.name}</h3>
                      {isActive && (
                        <CheckCircle2
                          size={16}
                          className="text-brand shrink-0"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <p
                      lang="ar"
                      dir="rtl"
                      className="type-caption text-ink-muted mt-0.5 text-start"
                    >
                      {plan.nameAr}
                    </p>
                  </div>

                  <Badge tone={isActive ? "brand" : "neutral"}>
                    {plan.tag}
                  </Badge>
                </div>

                {/* Day schedule preview */}
                <div className="flex items-center gap-1.5">
                  <Calendar
                    size={12}
                    className="text-ink-subtle shrink-0"
                    aria-hidden="true"
                  />
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {programList.map((prog, i) => (
                      <span
                        key={prog.id}
                        className={`text-[11px] font-medium px-2 py-0.5 rounded-lg border ${
                          isActive
                            ? "bg-brand/10 text-brand border-brand/25"
                            : "bg-surface-2 text-ink-muted border-edge"
                        }`}
                      >
                        D{i + 1}: {prog.name}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Highlights */}
                <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                  {meta.highlights.map((h, i) => (
                    <div key={i} className="flex items-center gap-1.5">
                      <Target
                        size={10}
                        className={isActive ? "text-brand" : "text-ink-subtle"}
                        aria-hidden="true"
                      />
                      <span className="text-xs text-ink-muted">{h}</span>
                    </div>
                  ))}
                </div>

                <div className="pt-3 border-t border-edge flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5 text-ink-muted tabular-nums">
                    <Dumbbell size={13} aria-hidden="true" />
                    <span>
                      {programList.reduce(
                        (acc, p) => acc + p.exercises.length,
                        0,
                      )}{" "}
                      exercises · {plan.daysPerWeek} days/wk
                    </span>
                  </div>
                  {isActive ? (
                    <Badge tone="brand" dot>
                      Active
                    </Badge>
                  ) : (
                    <span className="font-semibold text-brand">Switch →</span>
                  )}
                </div>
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
