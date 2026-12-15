import { useMemo } from "react";
import { HeartPulse } from "lucide-react";
import useWorkoutStore from "../store/workoutStore";
import { exercisesDatabase } from "../data/exercises";
import { parseLocalDate } from "../utils/dateUtils";
import { Card } from "./ui";

const TRACKED_MUSCLES = [
  { id: "chest", label: "Chest", labelAr: "صدر", recoveryDays: 2 },
  { id: "back", label: "Back", labelAr: "ظهر", recoveryDays: 2 },
  { id: "shoulders", label: "Shoulders", labelAr: "أكتاف", recoveryDays: 2 },
  { id: "legs", label: "Legs", labelAr: "أرجل", recoveryDays: 3 },
  { id: "arms", label: "Arms", labelAr: "ذراعين", recoveryDays: 2 },
  { id: "core", label: "Core", labelAr: "بطن", recoveryDays: 1 },
];

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export default function MuscleRecoveryWidget() {
  const history = useWorkoutStore((s) => s.history);
  const storeExercises = useWorkoutStore((s) => s.exercises);

  const recovery = useMemo(() => {
    const exMap = new Map();
    exercisesDatabase.forEach((e) => exMap.set(e.id, e));
    (storeExercises || []).forEach((e) => exMap.set(e.id, e));

    const lastDateByMuscle = {};
    for (const session of history || []) {
      if (!session?.date) continue;
      for (const entry of session.exercises || []) {
        const doneWorking = (entry.sets || []).some((s) => s.type !== "W");
        if (!doneWorking) continue;
        const ex = exMap.get(entry.exerciseId);
        const muscleKey = (
          ex?.primaryMuscle ||
          ex?.muscle ||
          ""
        ).toLowerCase();
        const normalized =
          muscleKey === "glutes"
            ? "legs"
            : muscleKey === "forearms"
              ? "arms"
              : muscleKey;
        if (
          normalized &&
          (!lastDateByMuscle[normalized] ||
            session.date > lastDateByMuscle[normalized])
        ) {
          lastDateByMuscle[normalized] = session.date;
        }
      }
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return TRACKED_MUSCLES.map((m) => {
      const lastStr = lastDateByMuscle[m.id];
      if (!lastStr) {
        return {
          ...m,
          daysAgo: null,
          percent: 100,
          status: "Ready",
          subtext: "Fresh",
          barColor: "bg-brand",
          textColor: "text-brand",
        };
      }
      const lastDate = parseLocalDate(lastStr);
      lastDate.setHours(0, 0, 0, 0);
      const daysAgo = Math.max(
        0,
        Math.round((today.getTime() - lastDate.getTime()) / MS_PER_DAY),
      );
      const ratio = Math.min(1, daysAgo / m.recoveryDays);
      const percent = daysAgo === 0 ? 18 : Math.round(25 + ratio * 75);

      let status = "Ready";
      let barColor = "bg-brand";
      let textColor = "text-brand";
      if (daysAgo === 0) {
        status = "Trained today";
        barColor = "bg-highlight";
        textColor = "text-highlight";
      } else if (daysAgo < m.recoveryDays) {
        status = "Recovering";
        barColor = "bg-warning";
        textColor = "text-warning";
      }

      return {
        ...m,
        daysAgo,
        percent: daysAgo >= m.recoveryDays ? 100 : percent,
        status,
        subtext: daysAgo === 0 ? "Today" : `${daysAgo}d ago`,
        barColor,
        textColor,
      };
    });
  }, [history, storeExercises]);

  return (
    <Card
      as="section"
      aria-label="Muscle recovery readiness"
      padding="md"
      className="space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <HeartPulse
            size={16}
            className="text-brand shrink-0"
            aria-hidden="true"
          />
          <h2 className="type-section text-ink truncate">Muscle Recovery</h2>
        </div>
        <span className="type-caption text-ink-subtle whitespace-nowrap shrink-0">
          Recent workload
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {recovery.map((item) => (
          <div
            key={item.id}
            className="rounded-input border border-edge bg-surface-2/70 p-3 space-y-2"
          >
            <div className="flex items-baseline justify-between gap-1">
              <span className="text-xs font-bold text-ink truncate">
                {item.label}
              </span>
              <span className="text-[11px] font-medium tabular-nums text-ink-muted shrink-0">
                {item.subtext}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-chip bg-surface-3 overflow-hidden">
              <div
                className={`h-full rounded-chip transition-[width] duration-250 ${item.barColor}`}
                style={{ width: `${item.percent}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px]">
              <span className={`font-semibold ${item.textColor}`}>
                {item.status}
              </span>
              <span lang="ar" dir="rtl" className="text-ink-subtle">
                {item.labelAr}
              </span>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
