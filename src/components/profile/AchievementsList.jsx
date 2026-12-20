import { Trophy, Award, Dumbbell } from "lucide-react";
import useWorkoutStore from "../../store/workoutStore";
import { useMemo } from "react";
import { Card } from "../ui";

const achievementIcons = {
  flag: Trophy,
  dumbbell: Dumbbell,
  flame: Award,
  zap: Award,
  crown: Trophy,
  trophy: Trophy,
  target: Award,
  "bar-chart": Award,
  rocket: Award,
};

export default function AchievementsList() {
  const getAchievements = useWorkoutStore((s) => s.getAchievements);
  const history = useWorkoutStore((s) => s.history);
  const personalRecords = useWorkoutStore((s) => s.personalRecords);
  const achievements = useMemo(
    () => getAchievements(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [getAchievements, history, personalRecords],
  );

  const earnedCount = achievements.filter((a) => a.earned).length;

  return (
    <Card className="p-4 space-y-2.5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-ink flex items-center gap-1.5">
          <Trophy size={14} className="text-warning" aria-hidden="true" />
          Achievements
        </h2>
        <span className="text-xs font-semibold text-ink-muted tabular-nums">
          {earnedCount} / {achievements.length}
        </span>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {achievements.map((a) => {
          const IconComponent = achievementIcons[a.icon] || Award;
          return (
            <div
              key={a.id}
              className={`group relative rounded-input py-2.5 px-2 flex flex-col items-center justify-center text-center gap-1.5 border transition-colors ${
                a.earned
                  ? "bg-surface-2 border-brand/35"
                  : "bg-surface-2/50 border-edge opacity-50"
              }`}
            >
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center ${
                  a.earned
                    ? "bg-brand/15 text-brand"
                    : "bg-surface-3 text-ink-subtle"
                }`}
              >
                <IconComponent size={14} aria-hidden="true" />
              </div>
              <p
                className={`text-[11px] font-semibold leading-tight line-clamp-1 ${
                  a.earned ? "text-ink" : "text-ink-subtle"
                }`}
              >
                {a.label}
              </p>
              {a.earned && (
                <span
                  aria-label="Earned"
                  className="absolute top-2 end-2 w-1.5 h-1.5 rounded-full bg-brand"
                />
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}
