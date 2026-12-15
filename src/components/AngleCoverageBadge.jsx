import { useState, useMemo } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Plus,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import { auditRoutineAngles } from "../utils/biomechanicsValidator";
import { angleLabels } from "../data/exercises";

export default function AngleCoverageBadge({
  exercises = [],
  programContext = "",
  onSelectSuggestion,
  className = "",
}) {
  const [expanded, setExpanded] = useState(false);

  const audit = useMemo(() => {
    return auditRoutineAngles(exercises, programContext);
  }, [exercises, programContext]);

  if (!audit || audit.totalRequired === 0) return null;

  const { isComplete, missingAngles, coveragePercent } = audit;
  const primaryMissing = missingAngles[0];

  return (
    <div className={`w-full transition-all ${className}`}>
      <div
        className={`w-full rounded-xl transition-all border text-xs flex items-center justify-between p-2.5 select-none ${
          isComplete
            ? "bg-brand/10 border-brand/30 text-brand"
            : "bg-warning/10 border-warning/30 text-warning"
        }`}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {isComplete ? (
            <span className="flex items-center gap-1.5 font-bold shrink-0">
              <CheckCircle2 size={14} className="shrink-0" />
              <span>100% Angle Coverage</span>
            </span>
          ) : (
            <div className="flex items-center gap-1.5 min-w-0 flex-1 flex-wrap">
              <span className="flex items-center gap-1 font-bold shrink-0">
                <AlertTriangle size={13} className="shrink-0" />
                <span>
                  Missing:{" "}
                  {angleLabels[primaryMissing.id]?.en || primaryMissing.id}
                </span>
              </span>

              {primaryMissing.suggestedExercise && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectSuggestion?.(
                      primaryMissing.id,
                      primaryMissing.suggestedExercise,
                    );
                  }}
                  className="inline-flex min-h-8 items-center gap-1 text-[11px] font-semibold bg-surface-1 hover:bg-surface-2 text-text px-2.5 py-0.5 rounded-lg border border-warning/35 transition-colors active:scale-[0.98]"
                  title={`Add ${primaryMissing.suggestedExercise.name}`}
                >
                  <span>
                    Suggested: {primaryMissing.suggestedExercise.name}
                  </span>
                  <ArrowRight size={11} />
                </button>
              )}

              {missingAngles.length > 1 && (
                <span className="text-[11px] font-semibold tabular-nums">
                  +{missingAngles.length - 1} more
                </span>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          className="min-w-9 min-h-9 flex items-center justify-center rounded-lg hover:bg-surface-2 transition-colors text-text-muted hover:text-text shrink-0 ms-1.5"
          aria-label={expanded ? "Hide angle breakdown" : "Show angle breakdown"}
          aria-expanded={expanded}
        >
          {expanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
        </button>
      </div>

      {expanded && (
        <div className="mt-2 bg-surface-1 border border-border rounded-2xl p-3.5 space-y-2.5 animate-fadeIn text-xs shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between pb-2 border-b border-border">
            <span className="font-bold text-text text-[11px] uppercase tracking-[0.06em] flex items-center gap-1.5">
              <Sparkles size={12} className="text-brand" />
              {audit.dayTitle} Biomechanical Audit
            </span>
            <span
              className={`tabular-nums text-[11px] font-bold ${
                isComplete ? "text-brand" : "text-warning"
              }`}
            >
              {audit.coveredCount}/{audit.totalRequired} Angles (
              {coveragePercent}%)
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-0.5">
            {audit.coveredAngles.map((angle) => (
              <div
                key={angle.id}
                className="flex items-center justify-between p-2 rounded-xl bg-brand/10 border border-brand/25 text-xs"
              >
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 size={13} className="text-brand shrink-0" />
                  <span className="text-text font-medium">{angle.label}</span>
                </div>
                <span className="text-[10px] text-brand uppercase font-bold">
                  Covered
                </span>
              </div>
            ))}

            {audit.missingAngles.map((angle) => (
              <div
                key={angle.id}
                className="flex items-center justify-between p-2 rounded-xl bg-warning/10 border border-warning/25 text-xs"
              >
                <div className="flex items-center gap-1.5 min-w-0 flex-1">
                  <AlertTriangle size={13} className="text-warning shrink-0" />
                  <div className="truncate">
                    <span className="text-text font-medium block truncate">
                      {angle.label}
                    </span>
                    {angle.suggestedExercise && (
                      <span className="text-[10px] text-text-muted block truncate">
                        Rec: {angle.suggestedExercise.name}
                      </span>
                    )}
                  </div>
                </div>

                {angle.suggestedExercise && (
                  <button
                    type="button"
                    onClick={() =>
                      onSelectSuggestion?.(angle.id, angle.suggestedExercise)
                    }
                    className="min-h-8 px-2 bg-surface-1 hover:bg-surface-2 text-text rounded-lg border border-warning/35 shrink-0 ms-1.5 font-semibold text-[11px] inline-flex items-center gap-0.5"
                  >
                    <Plus size={11} /> Add
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
