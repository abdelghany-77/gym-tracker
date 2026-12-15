import { Trophy, Dumbbell } from "lucide-react";
import useWorkoutStore from "../../store/workoutStore";
import OneRepMaxChart from "./OneRepMaxChart";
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
    <Card className="p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-text flex items-center gap-2">
          <Trophy size={15} className="text-highlight" aria-hidden="true" />
          Personal Records
        </h2>
        {prEntries.length > 0 && (
          <Badge variant="pr" className="tabular-nums">
            {prEntries.length} PRs
          </Badge>
        )}
      </div>

      {prEntries.length > 0 ? (
        <div className="divide-y divide-border">
          {prEntries.map(({ exercise, weight }) => (
            <div
              key={exercise.id}
              className="flex items-center justify-between py-2.5 gap-3"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-text truncate">
                  {exercise.name}
                </p>
                <p className="text-xs text-text-muted">{exercise.muscle}</p>
              </div>
              <span className="text-sm font-extrabold text-highlight tabular-nums shrink-0">
                {formatWeight(weight, unit)}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-8 rounded-xl bg-surface-2 border border-dashed border-border">
          <Dumbbell
            size={22}
            className="mx-auto text-text-subtle mb-2"
            aria-hidden="true"
          />
          <p className="text-xs text-text-muted">
            Complete workouts to log your top personal records
          </p>
        </div>
      )}

      <div className="pt-2">
        <OneRepMaxChart />
      </div>
    </Card>
  );
}
