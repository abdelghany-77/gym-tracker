import { useState, useCallback } from "react";
import { Calendar, Moon, Dumbbell, X } from "lucide-react";
import useWorkoutStore from "../store/workoutStore";
import { useOverlayBackHandler } from "../utils/navigationStack";
import { Badge, Card, IconButton } from "./ui";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function ScheduleEditor() {
  const weeklySchedule = useWorkoutStore((s) => s.weeklySchedule);
  const programs = useWorkoutStore((s) => s.programs);
  const setSchedule = useWorkoutStore((s) => s.setSchedule);
  const [editingDay, setEditingDay] = useState(null);

  const closeEditor = useCallback(() => setEditingDay(null), []);
  useOverlayBackHandler(editingDay !== null, closeEditor);

  const programList = Object.values(programs);

  const getDayProgram = (dayIndex) => {
    const programId = weeklySchedule[dayIndex];
    if (!programId || programId === "rest") return null;
    return programs[programId];
  };

  return (
    <Card className="p-5 space-y-4">
      <h2 className="text-sm font-bold text-text flex items-center gap-2">
        <Calendar size={15} className="text-brand" aria-hidden="true" />
        Weekly Schedule
      </h2>

      <div className="space-y-2">
        {DAYS.map((day, i) => {
          const program = getDayProgram(i);
          const isRest = weeklySchedule[i] === "rest" || !weeklySchedule[i];

          return (
            <button
              key={i}
              type="button"
              onClick={() => setEditingDay(i)}
              className={`w-full min-h-14 flex items-center gap-3 p-3 rounded-xl border transition-colors active:scale-[0.99] ${
                isRest
                  ? "bg-surface-2 border-border hover:border-border-strong"
                  : "bg-brand/10 border-brand/30 hover:border-brand/50"
              }`}
            >
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  isRest
                    ? "bg-surface-1 text-text-subtle border border-border"
                    : "bg-brand/15 text-brand"
                }`}
              >
                {isRest ? <Moon size={16} /> : <Dumbbell size={16} />}
              </div>
              <div className="flex-1 text-start min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-text-subtle">
                  {day}
                </p>
                <p
                  className={`text-sm font-bold truncate ${
                    isRest ? "text-text-muted" : "text-text"
                  }`}
                >
                  {isRest ? "Rest Day" : program?.name}
                </p>
              </div>
              {!isRest && program && (
                <span className="text-xs text-text-muted tabular-nums shrink-0">
                  {program.exercises.length} exercises
                </span>
              )}
            </button>
          );
        })}
      </div>

      {editingDay !== null && (
        <div
          className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm sm:p-4"
          onClick={() => setEditingDay(null)}
        >
          <div
            className="bg-surface-1 rounded-t-3xl sm:rounded-2xl w-full max-w-sm border-t sm:border border-border-strong overflow-hidden shadow-[var(--shadow-sheet)] animate-sheetUp"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={`Set ${DAYS[editingDay]} workout`}
          >
            <div className="p-4 sm:p-5 border-b border-border flex items-center justify-between">
              <h3 className="font-bold text-text text-[15px]">
                {DAYS[editingDay]}&apos;s Workout
              </h3>
              <IconButton
                size="sm"
                variant="secondary"
                onClick={() => setEditingDay(null)}
                aria-label="Close"
              >
                <X size={16} />
              </IconButton>
            </div>
            <div className="p-3 space-y-1.5 max-h-[60dvh] overflow-y-auto">
              <button
                type="button"
                onClick={() => {
                  setSchedule(editingDay, "rest");
                  setEditingDay(null);
                }}
                className={`w-full min-h-14 flex items-center gap-3 p-3 rounded-xl transition-colors border ${
                  weeklySchedule[editingDay] === "rest" ||
                  !weeklySchedule[editingDay]
                    ? "bg-surface-2 border-border-strong"
                    : "border-transparent hover:bg-surface-2"
                }`}
              >
                <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-surface-3 text-text-muted">
                  <Moon size={18} />
                </div>
                <div className="text-start">
                  <p className="text-sm font-semibold text-text">Rest Day</p>
                  <p className="text-xs text-text-muted">
                    Recover &amp; Sleep
                  </p>
                </div>
              </button>

              <div className="h-px bg-border my-2 mx-2" />

              {programList.map((program) => {
                const isActive = weeklySchedule[editingDay] === program.id;
                return (
                  <button
                    key={program.id}
                    type="button"
                    onClick={() => {
                      setSchedule(editingDay, program.id);
                      setEditingDay(null);
                    }}
                    className={`w-full min-h-14 flex items-center gap-3 p-3 rounded-xl transition-colors border ${
                      isActive
                        ? "bg-brand/10 border-brand/35"
                        : "border-transparent hover:bg-surface-2"
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                        isActive
                          ? "bg-brand text-brand-ink"
                          : "bg-surface-2 text-text-subtle border border-border"
                      }`}
                    >
                      <Dumbbell size={18} />
                    </div>
                    <div className="text-start min-w-0 flex-1">
                      <p className="text-sm font-semibold text-text truncate">
                        {program.name}
                      </p>
                      <p className="text-xs text-text-muted truncate">
                        {program.muscles?.join(", ")}
                      </p>
                    </div>
                    {isActive && (
                      <Badge variant="brand" className="ms-auto">
                        Active
                      </Badge>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
