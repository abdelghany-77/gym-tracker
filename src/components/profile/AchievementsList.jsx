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
    <Card className="p-5 space-y-3.5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-text flex items-center gap-2">
          <Trophy size={15} className="text-warning" aria-hidden="true" />
          Achievements
        </h2>
        <span className="text-xs font-semibold text-text-muted tabular-nums">
          {earnedCount} / {achievements.length}
        </span>
      </div>
      <div className="grid grid-cols-3 gap-2.5">
        {achievements.map((a) => {
          const IconComponent = achievementIcons[a.icon] || Award;
          return (
            <div
              key={a.id}
              className={`group relative aspect-square rounded-2xl p-3 flex flex-col items-center justify-center text-center gap-2 border transition-colors ${
                a.earned
                  ? "bg-surface-2 border-brand/35"
                  : "bg-surface-2/50 border-border opacity-50"
              }`}
            >
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center ${
                  a.earned
                    ? "bg-brand/15 text-brand"
                    : "bg-surface-3 text-text-subtle"
                }`}
              >
                <IconComponent size={19} aria-hidden="true" />
              </div>
              <p
                className={`text-[11px] font-semibold leading-tight ${
                  a.earned ? "text-text" : "text-text-subtle"
                }`}
              >
                {a.label}
              </p>
              {a.earned && (
                <span
                  aria-label="Earned"
                  className="absolute top-2.5 end-2.5 w-2 h-2 rounded-full bg-brand"
                />
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}
