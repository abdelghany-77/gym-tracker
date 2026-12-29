import { useMemo, useState } from "react";
import { HeartPulse } from "lucide-react";
import useWorkoutStore from "../store/workoutStore";
import { exercisesDatabase } from "../data/exercises";
import { enrichExercise, fullCatalogById } from "../data/exerciseCatalog";
import { GROUP_TO_ANATOMICAL } from "../data/anatomySvgPaths";
import { parseLocalDate } from "../utils/dateUtils";
import AnatomyMuscleDiagram from "./AnatomyMuscleDiagram";
import { Card } from "./ui";

const TRACKED_MUSCLES = [
  { id: "chest", label: "Chest", labelAr: "صدر", baseHours: 48 },
  { id: "back", label: "Back", labelAr: "ظهر", baseHours: 48 },
  { id: "shoulders", label: "Shoulders", labelAr: "أكتاف", baseHours: 36 },
  { id: "legs", label: "Legs", labelAr: "أرجل", baseHours: 60 },
  { id: "arms", label: "Arms", labelAr: "ذراعين", baseHours: 36 },
  { id: "core", label: "Core", labelAr: "بطن", baseHours: 24 },
];

const MS_PER_HOUR = 60 * 60 * 1000;
const MS_PER_DAY = 24 * MS_PER_HOUR;
const WINDOW_HOURS = 7 * 24;

// Maps exercise secondary muscle strings or anatomical IDs to the 6 tracked macro groups
function mapLabelToGroup(raw) {
  if (!raw) return null;
  const s = String(raw).toLowerCase();
  if (s.includes("chest") || s.includes("pec")) return "chest";
  if (
    s.includes("lat") ||
    s.includes("trap") ||
    s.includes("rhomb") ||
    s.includes("back") ||
    s.includes("erector") ||
    s.includes("teres")
  ) {
    return "back";
  }
  if (s.includes("delt") || s.includes("shoulder")) return "shoulders";
  if (
    s.includes("quad") ||
    s.includes("hamstring") ||
    s.includes("glute") ||
    s.includes("calf") ||
    s.includes("calves") ||
    s.includes("adduct") ||
    s.includes("abduct") ||
    s.includes("leg")
  ) {
    return "legs";
  }
  if (
    s.includes("bicep") ||
    s.includes("tricep") ||
    s.includes("forearm") ||
    s.includes("brachial") ||
    s.includes("arm")
  ) {
    return "arms";
  }
  if (s.includes("ab") || s.includes("oblique") || s.includes("core")) {
    return "core";
  }
  return null;
}

function getSessionTimestamp(session, nowMs) {
  if (session?.completedAt) {
    const parsed = Date.parse(session.completedAt);
    if (Number.isFinite(parsed)) return Math.min(parsed, nowMs);
  }
  if (session?.startedAt) {
    const parsed = Date.parse(session.startedAt);
    if (Number.isFinite(parsed)) return Math.min(parsed, nowMs);
  }
  if (session?.date) {
    const d = parseLocalDate(session.date);
    // Date-only logs assume midday of that date, clamped to now for today's sessions
    d.setHours(12, 0, 0, 0);
    return Math.min(d.getTime(), nowMs);
  }
  return null;
}

function getVolumeMultiplier(effectiveSets) {
  if (effectiveSets <= 2.5) return 0.65;
  if (effectiveSets <= 8) return 1.0;
  if (effectiveSets <= 14) return 1.25;
  return 1.5;
}

function formatCompactHours(hours) {
  if (hours <= 1) return "1h";
  if (hours < 48) return `${Math.round(hours)}h`;
  return `${Math.round((hours / 24) * 10) / 10}d`;
}

function computeSessionFatigue(entry, baseHours) {
  const totalLoad = entry.primary + entry.secondary;
  const requiredHours = baseHours * getVolumeMultiplier(totalLoad);
  const decay = Math.max(0, 1 - entry.hoursAgo / requiredHours);
  if (decay <= 0) return { fatigue: 0, hoursLeft: 0 };

  // Primary work creates full local fatigue; synergist-only spillover caps at ~55%
  const initialFatigue =
    entry.primary > 0
      ? Math.min(1, 0.55 + entry.primary * 0.12)
      : Math.min(0.55, 0.22 + entry.secondary * 0.08);

  return {
    fatigue: initialFatigue * decay,
    hoursLeft: Math.max(0, requiredHours - entry.hoursAgo),
  };
}

export default function MuscleRecoveryWidget() {
  const history = useWorkoutStore((s) => s.history);
  const storeExercises = useWorkoutStore((s) => s.exercises);
  const [nowMs] = useState(() => Date.now());

  const { recovery, recoveryByMuscle, totalWeeklySets } = useMemo(() => {
    const exMap = new Map();
    fullCatalogById.forEach((e, id) => exMap.set(id, e));
    exercisesDatabase.forEach((e) => exMap.set(e.id, enrichExercise(e)));
    (storeExercises || []).forEach((e) => exMap.set(e.id, enrichExercise(e)));

    const todayMidnight = new Date(nowMs);
    todayMidnight.setHours(0, 0, 0, 0);

    const groupSessions = new Map(TRACKED_MUSCLES.map((m) => [m.id, []]));
    const lastTrainedByGroup = new Map();
    const anatSessions = new Map();

    let weeklySetSum = 0;

    for (const session of history || []) {
      const ts = getSessionTimestamp(session, nowMs);
      if (ts === null) continue;
      const hoursAgo = Math.max(0, (nowMs - ts) / MS_PER_HOUR);
      const isWithinWeek = hoursAgo <= WINDOW_HOURS;

      // Aggregate primary + secondary working-set load per muscle inside this session
      const sessionGroupLoad = new Map();
      const sessionAnatLoad = new Map();

      const addGroupLoad = (group, field, amount) => {
        if (!group || !groupSessions.has(group)) return;
        const curr = sessionGroupLoad.get(group) || {
          primary: 0,
          secondary: 0,
        };
        curr[field] += amount;
        sessionGroupLoad.set(group, curr);
        const prevTs = lastTrainedByGroup.get(group) || 0;
        if (ts > prevTs) lastTrainedByGroup.set(group, ts);
      };

      const addAnatLoad = (anatId, field, amount) => {
        if (!anatId) return;
        const curr = sessionAnatLoad.get(anatId) || {
          primary: 0,
          secondary: 0,
        };
        curr[field] += amount;
        sessionAnatLoad.set(anatId, curr);
      };

      for (const entry of session.exercises || []) {
        const workingSets = (entry.sets || []).filter(
          (s) =>
            s.type !== "W" &&
            (Number(s.reps) > 0 || Number(s.weight) > 0 || s.done === true),
        ).length;
        if (workingSets === 0) continue;

        if (isWithinWeek) weeklySetSum += workingSets;

        const ex = exMap.get(entry.exerciseId);
        const primaryGroup = mapLabelToGroup(ex?.primaryMuscle || ex?.muscle);
        addGroupLoad(primaryGroup, "primary", workingSets);

        // Secondary synergist spillover (0.5x set load)
        const secondaryGroups = new Set();
        for (const sec of ex?.secondaryMuscles || []) {
          const g = mapLabelToGroup(sec);
          if (g && g !== primaryGroup) secondaryGroups.add(g);
        }
        for (const anatSec of ex?.anatomicalSecondary || []) {
          const g = mapLabelToGroup(anatSec);
          if (g && g !== primaryGroup) secondaryGroups.add(g);
        }
        for (const secGroup of secondaryGroups) {
          addGroupLoad(secGroup, "secondary", workingSets * 0.5);
        }

        // Exact anatomical zones (synced with body map)
        if (isWithinWeek) {
          const primaryAnat =
            ex?.anatomicalPrimary?.length > 0
              ? ex.anatomicalPrimary
              : GROUP_TO_ANATOMICAL[ex?.muscle] || [];
          const primaryAnatSet = new Set(primaryAnat);
          for (const m of primaryAnatSet) {
            addAnatLoad(m, "primary", workingSets);
          }
          for (const m of ex?.anatomicalSecondary || []) {
            if (!primaryAnatSet.has(m)) {
              addAnatLoad(m, "secondary", workingSets * 0.5);
            }
          }
        }
      }

      if (isWithinWeek) {
        for (const [g, load] of sessionGroupLoad.entries()) {
          groupSessions.get(g).push({ hoursAgo, ...load });
        }
        for (const [anatId, load] of sessionAnatLoad.entries()) {
          if (!anatSessions.has(anatId)) anatSessions.set(anatId, []);
          anatSessions.get(anatId).push({ hoursAgo, ...load });
        }
      }
    }

    const cards = TRACKED_MUSCLES.map((m) => {
      const recent = groupSessions.get(m.id) || [];
      const weeklySets = Math.round(
        recent.reduce((sum, item) => sum + item.primary + item.secondary, 0),
      );
      const lastTs = lastTrainedByGroup.get(m.id) || null;

      let daysAgo = null;
      if (lastTs !== null) {
        const lastMidnight = new Date(lastTs);
        lastMidnight.setHours(0, 0, 0, 0);
        daysAgo = Math.max(
          0,
          Math.round(
            (todayMidnight.getTime() - lastMidnight.getTime()) / MS_PER_DAY,
          ),
        );
      }

      if (recent.length === 0) {
        return {
          ...m,
          weeklySets: 0,
          percent: null,
          state: "untrained",
          statusLabel: daysAgo !== null ? `${daysAgo}d ago` : "No sets logged",
          rightMeta: "0 sets",
          barColor: "bg-edge-strong",
          textColor: "text-ink-subtle",
        };
      }

      let fatigue = 0;
      let maxHoursLeft = 0;
      for (const item of recent) {
        const res = computeSessionFatigue(item, m.baseHours);
        fatigue += res.fatigue;
        if (res.hoursLeft > maxHoursLeft) maxHoursLeft = res.hoursLeft;
      }
      fatigue = Math.min(1, fatigue);
      const percent = Math.max(
        5,
        Math.min(100, Math.round((1 - fatigue) * 100)),
      );

      if (percent < 45) {
        return {
          ...m,
          weeklySets,
          percent,
          state: "trained",
          statusLabel: `Fatigued · ${formatCompactHours(maxHoursLeft)}`,
          rightMeta: `${weeklySets} sets`,
          barColor: "bg-highlight",
          textColor: "text-highlight-text",
        };
      }

      if (percent < 85) {
        return {
          ...m,
          weeklySets,
          percent,
          state: "recovering",
          statusLabel: `Recovering · ${formatCompactHours(maxHoursLeft)}`,
          rightMeta: `${weeklySets} sets`,
          barColor: "bg-warning",
          textColor: "text-warning-text",
        };
      }

      return {
        ...m,
        weeklySets,
        percent,
        state: "ready",
        statusLabel:
          daysAgo === 0 ? "Recovered" : `Recovered · ${daysAgo}d`,
        rightMeta: `${weeklySets} sets`,
        barColor: "bg-success",
        textColor: "text-success-text",
      };
    });

    const map = {};
    for (const [anatId, entries] of anatSessions.entries()) {
      const group = mapLabelToGroup(anatId);
      const baseHours =
        TRACKED_MUSCLES.find((m) => m.id === group)?.baseHours || 48;
      let fatigue = 0;
      for (const item of entries) {
        fatigue += computeSessionFatigue(item, baseHours).fatigue;
      }
      const pct = Math.round((1 - Math.min(1, fatigue)) * 100);
      if (pct < 45) map[anatId] = "trained";
      else if (pct < 85) map[anatId] = "recovering";
      else map[anatId] = "ready";
    }

    return {
      recovery: cards,
      recoveryByMuscle: map,
      totalWeeklySets: weeklySetSum,
    };
  }, [history, storeExercises, nowMs]);

  return (
    <Card
      as="section"
      aria-label="Muscle recovery readiness"
      padding="md"
      className="space-y-4"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <HeartPulse
            size={16}
            className="text-brand shrink-0"
            aria-hidden="true"
          />
          <h2 className="type-section text-ink truncate">
            Muscle Recovery Map
          </h2>
        </div>
        <span className="type-caption text-ink-subtle whitespace-nowrap shrink-0 tabular-nums">
          {totalWeeklySets > 0
            ? `Last 7d · ${totalWeeklySets} sets`
            : "No logs yet"}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-4 items-center">
        <div className="rounded-xl border border-edge bg-surface-2/50 p-3">
          <AnatomyMuscleDiagram
            mode="recovery"
            recoveryByMuscle={recoveryByMuscle}
            size="sm"
            showLegend
            interactive
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {recovery.map((item) => (
            <div
              key={item.id}
              className="rounded-input border border-edge bg-surface-2/70 p-2.5 sm:p-3 space-y-2"
            >
              <div className="flex items-baseline justify-between gap-1.5">
                <div className="flex items-baseline gap-1 min-w-0">
                  <span className="text-xs font-bold text-ink truncate">
                    {item.label}
                  </span>
                  <span
                    lang="ar"
                    dir="rtl"
                    className="text-[10px] text-ink-subtle shrink-0"
                  >
                    {item.labelAr}
                  </span>
                </div>
                <span
                  className={`text-xs font-extrabold tabular-nums shrink-0 ${
                    item.percent === null ? "text-ink-subtle" : item.textColor
                  }`}
                >
                  {item.percent === null ? "—" : `${item.percent}%`}
                </span>
              </div>

              <div className="h-1.5 w-full rounded-chip bg-surface-3 overflow-hidden">
                <div
                  className={`h-full rounded-chip transition-[width] duration-250 ${item.barColor}`}
                  style={{ width: `${item.percent ?? 0}%` }}
                />
              </div>

              <div className="flex items-center justify-between gap-1 text-[10.5px]">
                <span className={`font-semibold truncate ${item.textColor}`}>
                  {item.statusLabel}
                </span>
                <span className="text-ink-subtle tabular-nums shrink-0">
                  {item.rightMeta}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}
