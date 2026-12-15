import { useMemo, useState } from "react";
import { Flame, CalendarCheck2, Activity } from "lucide-react";
import { ProgressBar } from "./ui";

const DAY_HEADERS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function getIntensityClasses(count, maxCount, isFuture) {
  if (isFuture) {
    return "bg-surface-2/35 border-edge/50 text-ink-subtle/60";
  }
  if (count === 0) {
    return "bg-surface-2/80 border-edge text-ink-subtle hover:border-edge-strong hover:text-ink";
  }
  const ratio = count / Math.max(maxCount, 1);
  if (count >= 3 || ratio > 0.75) {
    return "bg-brand border-brand text-brand-ink font-extrabold";
  }
  if (count === 2 || ratio > 0.45) {
    return "bg-brand/55 border-brand/70 text-ink font-bold";
  }
  return "bg-brand/22 border-brand/45 text-brand font-bold";
}

export default function ActivityChart({
  data = {},
  currentDate = new Date(),
  weeklyTargetDays = 4,
}) {
  const [selectedKey, setSelectedKey] = useState(null);

  const { cells, maxCount, summary, todayKey } = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDayOffset = (new Date(year, month, 1).getDay() + 6) % 7;

    const now = new Date();
    const localTodayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

    const list = [];
    for (let i = 0; i < firstDayOffset; i++) {
      list.push({ isPadding: true, key: `pad-${year}-${month}-${i}` });
    }

    let activeDays = 0;
    let totalSessions = 0;
    let maxVal = 0;
    let currentStreak = 0;
    let bestStreak = 0;

    for (let d = 1; d <= daysInMonth; d++) {
      const dateObj = new Date(year, month, d);
      const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const count = Number(data?.[dateStr]) || 0;
      const isToday = dateStr === localTodayStr;
      const isFuture = dateStr > localTodayStr;

      if (count > 0) {
        activeDays++;
        totalSessions += count;
        if (count > maxVal) maxVal = count;
        currentStreak++;
        if (currentStreak > bestStreak) bestStreak = currentStreak;
      } else {
        currentStreak = 0;
      }

      list.push({
        isPadding: false,
        day: d,
        key: dateStr,
        fullLabel: dateObj.toLocaleDateString("en-US", {
          weekday: "short",
          month: "short",
          day: "numeric",
        }),
        count,
        isToday,
        isFuture,
      });
    }

    const weeksInMonth = daysInMonth / 7;
    const targetDays = Math.max(
      1,
      Math.round(Math.max(1, weeklyTargetDays) * weeksInMonth),
    );
    const goalPercent = Math.min(
      100,
      Math.round((activeDays / targetDays) * 100),
    );

    return {
      cells: list,
      maxCount: Math.max(maxVal, 1),
      todayKey: localTodayStr,
      summary: {
        activeDays,
        totalSessions,
        bestStreak,
        targetDays,
        goalPercent,
      },
    };
  }, [data, currentDate, weeklyTargetDays]);

  const activeCell = useMemo(() => {
    const validCells = cells.filter((c) => !c.isPadding);
    if (selectedKey) {
      const found = validCells.find((c) => c.key === selectedKey);
      if (found) return found;
    }
    const todayCell = validCells.find((c) => c.key === todayKey);
    if (todayCell) return todayCell;
    const lastActive = [...validCells].reverse().find((c) => c.count > 0);
    return lastActive || validCells[0] || null;
  }, [cells, selectedKey, todayKey]);

  return (
    <div className="space-y-3.5">
      {/* ── Monthly Consistency Summary Strip ── */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-input bg-surface-2/80 border border-edge px-2.5 py-2 min-w-0">
          <div className="flex items-center gap-1 text-[11px] font-medium text-ink-muted">
            <CalendarCheck2
              size={12}
              className="text-brand shrink-0"
              aria-hidden="true"
            />
            <span className="truncate">Active</span>
          </div>
          <p className="text-base font-extrabold tabular-nums text-ink mt-0.5">
            {summary.activeDays}
            <span className="text-xs font-medium text-ink-subtle">
              /{summary.targetDays}
            </span>
          </p>
        </div>

        <div className="rounded-input bg-surface-2/80 border border-edge px-2.5 py-2 min-w-0">
          <div className="flex items-center gap-1 text-[11px] font-medium text-ink-muted">
            <Activity
              size={12}
              className="text-info shrink-0"
              aria-hidden="true"
            />
            <span className="truncate">Sessions</span>
          </div>
          <p className="text-base font-extrabold tabular-nums text-ink mt-0.5">
            {summary.totalSessions}
          </p>
        </div>

        <div className="rounded-input bg-surface-2/80 border border-edge px-2.5 py-2 min-w-0">
          <div className="flex items-center gap-1 text-[11px] font-medium text-ink-muted">
            <Flame
              size={12}
              className="text-warning shrink-0"
              aria-hidden="true"
            />
            <span className="truncate">Streak</span>
          </div>
          <p className="text-base font-extrabold tabular-nums text-ink mt-0.5">
            {summary.bestStreak}d
          </p>
        </div>
      </div>

      {/* ── Monthly Goal Progress Bar ── */}
      <ProgressBar
        value={summary.goalPercent}
        max={100}
        label="Monthly Consistency Progress"
        ariaLabel="Monthly training consistency"
        showPercent
        tone="brand"
      />

      {/* ── Interactive Heatmap Grid ── */}
      <div className="rounded-input border border-edge bg-base/50 p-3 space-y-2">
        <div className="grid grid-cols-7 gap-1.5">
          {DAY_HEADERS.map((d) => (
            <div
              key={d}
              className="text-center text-[11px] font-semibold text-ink-subtle"
            >
              {d}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {cells.map((cell) => {
            if (cell.isPadding) {
              return <div key={cell.key} className="aspect-square" />;
            }
            const isSelected = activeCell?.key === cell.key;
            return (
              <button
                key={cell.key}
                type="button"
                onClick={() => setSelectedKey(cell.key)}
                aria-label={`${cell.fullLabel}: ${cell.count} workout${cell.count === 1 ? "" : "s"}`}
                aria-pressed={isSelected}
                className={`aspect-square rounded-lg border text-xs tabular-nums flex items-center justify-center transition-all duration-150 relative ${getIntensityClasses(
                  cell.count,
                  maxCount,
                  cell.isFuture,
                )} ${
                  isSelected
                    ? "ring-2 ring-brand ring-offset-1 ring-offset-base scale-[1.03] z-10"
                    : cell.isToday
                      ? "ring-1 ring-info"
                      : ""
                }`}
              >
                <span>{cell.day}</span>
                {cell.isToday && (
                  <span
                    className={`absolute bottom-1 w-1 h-1 rounded-full ${
                      cell.count > 0 ? "bg-brand-ink" : "bg-info"
                    }`}
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* ── Day Inspector & Legend ── */}
        <div className="pt-2.5 mt-1 border-t border-edge flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs text-ink-muted min-w-0">
            {activeCell ? (
              <span>
                <strong className="text-ink font-semibold">
                  {activeCell.fullLabel}
                </strong>{" "}
                ·{" "}
                {activeCell.count > 0 ? (
                  <span className="text-brand font-semibold tabular-nums">
                    {activeCell.count} workout
                    {activeCell.count === 1 ? "" : "s"}
                  </span>
                ) : (
                  <span className="text-ink-subtle">
                    {activeCell.isFuture ? "Upcoming" : "Rest day"}
                  </span>
                )}
              </span>
            ) : (
              <span className="text-ink-subtle">Tap any day for details</span>
            )}
          </div>

          <div
            className="flex items-center gap-1.5 shrink-0"
            aria-label="Activity intensity legend"
          >
            <span className="text-[11px] text-ink-subtle">Less</span>
            <span className="w-3 h-3 rounded-sm bg-surface-2 border border-edge" />
            <span className="w-3 h-3 rounded-sm bg-brand/25 border border-brand/45" />
            <span className="w-3 h-3 rounded-sm bg-brand/55 border border-brand/70" />
            <span className="w-3 h-3 rounded-sm bg-brand border border-brand" />
            <span className="text-[11px] text-ink-subtle">More</span>
          </div>
        </div>
      </div>
    </div>
  );
}
