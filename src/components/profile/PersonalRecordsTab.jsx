import { Trophy, Dumbbell, ArrowRight } from "lucide-react";
import useWorkoutStore from "../../store/workoutStore";
import { Badge, Card } from "../ui";
import { useWeightUnit, formatWeight } from "../../utils/uiPreferences";

export default function PersonalRecordsTab() {
  const personalRecords = useWorkoutStore((s) => s.personalRecords);
  const getExerciseById = useWorkoutStore((s) => s.getExerciseById);
  const [unit] = useWeightUnit();

  const prEntries = Object.entries(personalRecords)
    .map(([exerciseId, weight]) => ({
      exercise: getExerciseById(exerciseId),
      weight,
    }))
    .filter((e) => e.exercise)
    .sort((a, b) => b.weight - a.weight);

  return (
    <Card className="p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="text-sm font-bold text-ink flex items-center gap-1.5">
            <Trophy size={14} className="text-highlight" aria-hidden="true" />
            Personal Records
          </h2>
          {prEntries.length > 0 && (
            <Badge variant="pr" className="tabular-nums">
              {prEntries.length}
            </Badge>
          )}
        </div>

        <a
          href="#/history?tab=progression"
          className="text-xs font-semibold text-brand hover:underline inline-flex items-center gap-1 shrink-0"
        >
          Strength charts <ArrowRight size={12} aria-hidden="true" />
        </a>
      </div>

      {prEntries.length > 0 ? (
        <div className="divide-y divide-edge/70">
          {prEntries.map(({ exercise, weight }) => (
            <div
              key={exercise.id}
              className="flex items-center justify-between py-2 gap-3"
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold text-ink truncate">
                  {exercise.name}
                </p>
                <p className="text-[11px] text-ink-muted">{exercise.muscle}</p>
              </div>
              <span className="text-xs font-extrabold text-highlight tabular-nums shrink-0">
                {formatWeight(weight, unit)}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-5 rounded-input bg-surface-2 border border-dashed border-edge">
          <Dumbbell
            size={20}
            className="mx-auto text-ink-subtle mb-1.5"
            aria-hidden="true"
          />
          <p className="text-xs text-ink-muted">
            Complete workouts to log your top personal records
          </p>
        </div>
      )}
    </Card>
  );
}
