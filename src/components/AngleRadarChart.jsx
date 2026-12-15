import { useState, useMemo } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  Layers,
  Crosshair,
  Dumbbell,
  GitCompareArrows,
} from "lucide-react";
import useWorkoutStore from "../store/workoutStore";
import { exercisesDatabase } from "../data/exercises";
import { getAngleLabel } from "../utils/angleUtils";
import { Badge, Chip, SegmentedControl } from "./ui";

const MUSCLE_GROUPS = [
  { id: "chest", label: "Chest", labelAr: "صدر" },
  { id: "back", label: "Back", labelAr: "ظهر" },
  { id: "shoulders", label: "Shoulders", labelAr: "أكتاف" },
  { id: "legs", label: "Legs", labelAr: "أرجل" },
  { id: "arms", label: "Arms", labelAr: "ذراعين" },
  { id: "core", label: "Core", labelAr: "بطن" },
];

const MUSCLE_ANGLES = {
  chest: ["upper_chest", "mid_chest", "lower_chest", "inner_chest"],
  back: [
    "vertical_pull",
    "horizontal_row",
    "unilateral_row",
    "lat_isolation",
    "upper_back_rear_delt",
    "lower_back_posterior",
  ],
  shoulders: ["anterior_delt", "lateral_delt", "posterior_delt", "upper_traps"],
  legs: [
    "quad_compound",
    "quad_isolation",
    "hamstring_hinge",
    "hamstring_curl",
    "calves",
  ],
  arms: [
    "bicep_short_head",
    "bicep_long_head",
    "brachialis",
    "tricep_lateral_medial",
    "tricep_long_head",
  ],
  core: ["core_abs"],
};

const MUSCLE_TARGETS = {
  chest: 22,
  back: 25,
  shoulders: 21,
  legs: 30,
  arms: 20,
  core: 6,
};

const WEEKLY_TARGET_SETS = {
  upper_chest: 6,
  mid_chest: 6,
  lower_chest: 6,
  inner_chest: 4,
  vertical_pull: 6,
  horizontal_row: 6,
  unilateral_row: 4,
  lat_isolation: 3,
  upper_back_rear_delt: 3,
  lower_back_posterior: 3,
  anterior_delt: 6,
  lateral_delt: 6,
  posterior_delt: 6,
  upper_traps: 3,
  quad_compound: 9,
  quad_isolation: 3,
  hamstring_hinge: 6,
  hamstring_curl: 6,
  calves: 6,
  bicep_short_head: 4,
  bicep_long_head: 4,
  brachialis: 3,
  tricep_long_head: 4,
  tricep_lateral_medial: 5,
  core_abs: 6,
};

const NEGLECT_THRESHOLD = 0.7;

export default function AngleRadarChart({ showRecommendations = true }) {
  const history = useWorkoutStore((s) => s.history);
  const storeExercises = useWorkoutStore((s) => s.exercises);

  const [viewMode, setViewMode] = useState("macro");
  const [selectedMuscle, setSelectedMuscle] = useState("chest");
  const [dataMode, setDataMode] = useState("30d");
  const [activeTooltip, setActiveTooltip] = useState(null);
  const [referenceTime] = useState(() => Date.now());

  const exerciseCatalog = useMemo(() => {
    const map = new Map();
    exercisesDatabase.forEach((ex) => map.set(ex.id, ex));
    (storeExercises || []).forEach((ex) => map.set(ex.id, ex));
    return map;
  }, [storeExercises]);

  const {
    setsLast30ByAngle,
    setsLast14ByAngle,
    setsLast30ByMuscle,
    weekByAngle,
    weekByMuscle,
  } = useMemo(() => {
    const ms30Days = 30 * 24 * 60 * 60 * 1000;
    const ms14Days = 14 * 24 * 60 * 60 * 1000;
    const ms7Days = 7 * 24 * 60 * 60 * 1000;

    const last30 = {};
    const last14 = {};
    const week = {};
    const muscle30 = {
      chest: 0,
      back: 0,
      shoulders: 0,
      legs: 0,
      arms: 0,
      core: 0,
    };
    const muscleWeek = {
      chest: 0,
      back: 0,
      shoulders: 0,
      legs: 0,
      arms: 0,
      core: 0,
    };

    history.forEach((session) => {
      const sessionTime = new Date(
        session.date || session.startedAt,
      ).getTime();
      const in30 = referenceTime - sessionTime <= ms30Days;
      const in14 = referenceTime - sessionTime <= ms14Days;
      const in7 = referenceTime - sessionTime <= ms7Days;

      if (!in30 && !in14 && !in7) return;

      (session.exercises || []).forEach((exEntry) => {
        const workingSets = (exEntry.sets || []).filter((s) => s.type !== "W");
        const setsCount = workingSets.length;
        if (!setsCount) return;

        const exDef = exerciseCatalog.get(exEntry.exerciseId);
        if (!exDef) return;

        const angle = exDef.targetAngle;
        const muscle = exDef.primaryMuscle || exDef.muscle?.toLowerCase();

        if (angle) {
          if (in30) last30[angle] = (last30[angle] || 0) + setsCount;
          if (in14) last14[angle] = (last14[angle] || 0) + setsCount;
          if (in7) week[angle] = (week[angle] || 0) + setsCount;
        }

        if (muscle30[muscle] !== undefined) {
          if (in30) muscle30[muscle] += setsCount;
          if (in7) muscleWeek[muscle] += setsCount;
        }
      });
    });

    return {
      setsLast30ByAngle: last30,
      setsLast14ByAngle: last14,
      setsLast30ByMuscle: muscle30,
      weekByAngle: week,
      weekByMuscle: muscleWeek,
    };
  }, [history, exerciseCatalog, referenceTime]);

  const neglectedAngles = useMemo(() => {
    const list = [];
    const useWeek = dataMode !== "30d";
    const targetAngles =
      viewMode === "macro"
        ? Object.values(MUSCLE_ANGLES).flat()
        : MUSCLE_ANGLES[selectedMuscle] || [];

    targetAngles.forEach((angle) => {
      const target = WEEKLY_TARGET_SETS[angle] || 6;
      const week = weekByAngle[angle] || 0;
      const sets14 = setsLast14ByAngle[angle] || 0;
      const isNeglected = useWeek
        ? week < NEGLECT_THRESHOLD * target
        : sets14 < 3;
      if (isNeglected) {
        const recommendation =
          exercisesDatabase.find((e) => e.targetAngle === angle) ||
          exercisesDatabase.find((e) => e.primaryMuscle === selectedMuscle);

        list.push({
          angle,
          label: getAngleLabel(angle).en,
          sets14,
          week,
          target,
          recommendation,
        });
      }
    });

    return list;
  }, [viewMode, selectedMuscle, dataMode, setsLast14ByAngle, weekByAngle]);

  const svgSize = 340;
  const cx = svgSize / 2;
  const cy = svgSize / 2;
  const radius = 100;

  const chartAxes = useMemo(() => {
    const useWeek = dataMode !== "30d";
    if (viewMode === "macro") {
      return MUSCLE_GROUPS.map((m) => {
        const value = useWeek
          ? weekByMuscle[m.id] || 0
          : setsLast30ByMuscle[m.id] || 0;
        const target = MUSCLE_TARGETS[m.id] || 10;
        const isNeglected = useWeek ? value < NEGLECT_THRESHOLD * target : false;
        return {
          id: m.id,
          label: m.label,
          value,
          target,
          sets14: null,
          isNeglected,
        };
      });
    }
    const angles = MUSCLE_ANGLES[selectedMuscle] || [];
    return angles.map((angle) => {
      const value = useWeek
        ? weekByAngle[angle] || 0
        : setsLast30ByAngle[angle] || 0;
      const sets14 = setsLast14ByAngle[angle] || 0;
      const target = WEEKLY_TARGET_SETS[angle] || 6;
      const isNeglected = useWeek
        ? value < NEGLECT_THRESHOLD * target
        : sets14 < 3;
      return {
        id: angle,
        label: getAngleLabel(angle).en,
        value,
        target,
        sets14,
        isNeglected,
      };
    });
  }, [
    viewMode,
    selectedMuscle,
    dataMode,
    setsLast30ByMuscle,
    setsLast30ByAngle,
    setsLast14ByAngle,
    weekByAngle,
    weekByMuscle,
  ]);

  const numAxes = chartAxes.length;
  const maxVal = Math.max(
    ...chartAxes.map((a) =>
      Math.max(a.value, dataMode === "compare" ? a.target : 0),
    ),
    10,
  );

  const getCoordinates = (index, total, r) => {
    const angle = (2 * Math.PI * index) / total - Math.PI / 2;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    };
  };

  const gridLevels = [0.25, 0.5, 0.75, 1.0];
  const gridPolygons = gridLevels.map((lvl) =>
    chartAxes
      .map((_, i) => {
        const pt = getCoordinates(i, numAxes, radius * lvl);
        return `${pt.x},${pt.y}`;
      })
      .join(" "),
  );

  const dataPolygonPoints = chartAxes
    .map((axis, i) => {
      const normalizedRatio = Math.max(axis.value / maxVal, 0.05);
      const pt = getCoordinates(i, numAxes, radius * normalizedRatio);
      return `${pt.x},${pt.y}`;
    })
    .join(" ");

  const targetPolygonPoints = chartAxes
    .map((axis, i) => {
      const normalizedRatio = Math.max((axis.target || 0) / maxVal, 0.05);
      const pt = getCoordinates(i, numAxes, radius * normalizedRatio);
      return `${pt.x},${pt.y}`;
    })
    .join(" ");

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-input bg-brand/12 border border-brand/25 text-brand shrink-0">
              <Crosshair size={15} aria-hidden="true" />
            </span>
            <h2 className="type-section text-ink truncate">
              Biomechanical Angle Radar
            </h2>
          </div>
          <p className="type-caption text-ink-muted mt-0.5">
            {dataMode === "compare"
              ? "Current Week vs Target Volume"
              : dataMode === "week"
                ? viewMode === "macro"
                  ? "Macro Muscle Balance (This Week)"
                  : `Micro Angle Coverage: ${MUSCLE_GROUPS.find((m) => m.id === selectedMuscle)?.label} (This Week)`
                : viewMode === "macro"
                  ? "Macro Muscle Balance (Last 30 Days)"
                  : `Micro Angle Coverage: ${MUSCLE_GROUPS.find((m) => m.id === selectedMuscle)?.label} (Last 30 Days)`}
          </p>
        </div>

        <SegmentedControl
          label="Radar view mode"
          value={viewMode}
          onChange={(v) => {
            setViewMode(v);
            setActiveTooltip(null);
          }}
          options={[
            { value: "macro", label: "Macro Balance", icon: Layers },
            { value: "micro", label: "Micro Angles", icon: Crosshair },
          ]}
          size="sm"
          fullWidth
        />

        <SegmentedControl
          label="Chart data comparison"
          value={dataMode}
          onChange={(v) => {
            setDataMode(v);
            setActiveTooltip(null);
          }}
          options={[
            { value: "30d", label: "30 Days" },
            { value: "week", label: "This Week" },
            { value: "compare", label: "vs Target", icon: GitCompareArrows },
          ]}
          size="sm"
          fullWidth
        />
      </div>

      {viewMode === "micro" && (
        <div className="flex items-center gap-1.5 flex-wrap">
          {MUSCLE_GROUPS.map((m) => (
            <Chip
              key={m.id}
              selected={selectedMuscle === m.id}
              onClick={() => {
                setSelectedMuscle(m.id);
                setActiveTooltip(null);
              }}
            >
              {m.label}
            </Chip>
          ))}
        </div>
      )}

      {/* Token-Driven SVG Radar Chart */}
      <div className="relative flex items-center justify-center py-2">
        <p className="sr-only">
          Angle balance summary:{" "}
          {chartAxes.map((a) => `${a.label}: ${a.value} sets`).join(", ")}.
        </p>
        <svg
          viewBox={`0 0 ${svgSize} ${svgSize}`}
          className="w-full max-w-[340px] h-auto overflow-visible select-none"
          role="img"
          aria-label="Biomechanical angle coverage radar chart"
        >
          <defs>
            <linearGradient id="radarBrandFill" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="var(--color-brand)" stopOpacity="0.32" />
              <stop offset="100%" stopColor="var(--color-info)" stopOpacity="0.1" />
            </linearGradient>
          </defs>

          {gridPolygons.map((pts, idx) => (
            <polygon
              key={idx}
              points={pts}
              fill="none"
              stroke="var(--color-chart-grid)"
              strokeWidth="1"
              strokeDasharray={idx === 3 ? "none" : "2,3"}
            />
          ))}

          {chartAxes.map((_, i) => {
            const end = getCoordinates(i, numAxes, radius);
            return (
              <line
                key={i}
                x1={cx}
                y1={cy}
                x2={end.x}
                y2={end.y}
                stroke="var(--color-chart-grid)"
                strokeWidth="1"
              />
            );
          })}

          <polygon
            points={dataPolygonPoints}
            fill="url(#radarBrandFill)"
            stroke="var(--color-brand)"
            strokeWidth="2.2"
            strokeLinejoin="round"
            className="transition-all duration-250 ease-out"
          />

          {dataMode === "compare" && (
            <polygon
              points={targetPolygonPoints}
              fill="var(--color-highlight-soft)"
              fillOpacity="0.22"
              stroke="var(--color-highlight)"
              strokeWidth="1.8"
              strokeDasharray="5,4"
              strokeLinejoin="round"
              className="transition-all duration-250 ease-out"
            />
          )}

          {chartAxes.map((axis, i) => {
            const normalizedRatio = Math.max(axis.value / maxVal, 0.05);
            const pt = getCoordinates(i, numAxes, radius * normalizedRatio);
            const isWarn = axis.isNeglected;

            return (
              <g
                key={axis.id}
                onClick={() =>
                  setActiveTooltip(activeTooltip === axis.id ? null : axis.id)
                }
                className="cursor-pointer"
              >
                <circle cx={pt.x} cy={pt.y} r="12" fill="transparent" />
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isWarn ? "5" : "4"}
                  fill={isWarn ? "var(--color-warning)" : "var(--color-brand)"}
                  stroke="var(--color-surface-1)"
                  strokeWidth="2"
                />
              </g>
            );
          })}

          {chartAxes.map((axis, i) => {
            const labelPt = getCoordinates(i, numAxes, radius + 22);
            const isLeft = labelPt.x < cx - 10;
            const isRight = labelPt.x > cx + 10;
            const textAnchor = isRight ? "start" : isLeft ? "end" : "middle";

            return (
              <text
                key={axis.id}
                x={labelPt.x}
                y={labelPt.y + 4}
                textAnchor={textAnchor}
                fill={
                  axis.isNeglected
                    ? "var(--color-warning)"
                    : "var(--color-ink-muted)"
                }
                fontSize="10.5"
                fontWeight="700"
              >
                {axis.label}
                <tspan
                  fill="var(--color-ink-subtle)"
                  fontSize="9.5"
                  fontWeight="500"
                  dx="3"
                >
                  {dataMode === "compare"
                    ? `(${axis.value}/${axis.target})`
                    : `(${axis.value})`}
                </tspan>
              </text>
            );
          })}
        </svg>

        {activeTooltip && (
          <div className="absolute top-2 bg-surface-1/95 backdrop-blur-md border border-edge-strong p-3 rounded-input shadow-elevated text-xs z-30 animate-fadeIn">
            {(() => {
              const item = chartAxes.find((a) => a.id === activeTooltip);
              if (!item) return null;
              return (
                <div className="space-y-1">
                  <p className="font-bold text-ink flex items-center gap-1.5">
                    {item.label}
                    {item.isNeglected && (
                      <Badge tone="warning">Low volume</Badge>
                    )}
                  </p>
                  <p className="text-ink-muted tabular-nums">
                    Total:{" "}
                    <span className="text-brand font-bold">
                      {item.value} sets
                    </span>
                  </p>
                  {item.sets14 !== null && (
                    <p className="text-ink-muted tabular-nums">
                      14-Day Velocity:{" "}
                      <span
                        className={
                          item.sets14 < 3
                            ? "text-warning font-bold"
                            : "text-brand font-bold"
                        }
                      >
                        {item.sets14} sets
                      </span>
                    </p>
                  )}
                </div>
              );
            })()}
          </div>
        )}

        {dataMode === "compare" && (
          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 flex items-center justify-center gap-3 whitespace-nowrap z-10 bg-surface-2 px-3 py-1 rounded-chip border border-edge">
            <span className="flex items-center gap-1.5 text-[11px] font-semibold text-brand">
              <span
                className="w-2.5 h-2.5 rounded-sm bg-brand/60 border border-brand"
                aria-hidden="true"
              />
              This Week
            </span>
            <span className="flex items-center gap-1.5 text-[11px] font-semibold text-highlight">
              <span
                className="w-2.5 h-2.5 rounded-sm bg-highlight/20 border border-dashed border-highlight"
                aria-hidden="true"
              />
              Weekly Target
            </span>
          </div>
        )}
      </div>

      {showRecommendations && (
        <div className="border-t border-edge pt-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="type-label text-ink-muted flex items-center gap-1.5">
              {neglectedAngles.length > 0 ? (
                <>
                  <AlertTriangle
                    size={14}
                    className="text-warning"
                    aria-hidden="true"
                  />
                  {dataMode === "30d"
                    ? "Under-trained Angles (< 3 sets in 14d)"
                    : "Under-trained Angles (< 70% Target)"}
                </>
              ) : (
                <>
                  <CheckCircle2
                    size={14}
                    className="text-brand"
                    aria-hidden="true"
                  />
                  Balance Status
                </>
              )}
            </h3>
            <Badge tone={neglectedAngles.length > 0 ? "warning" : "success"}>
              {neglectedAngles.length > 0
                ? `${neglectedAngles.length} Under-Trained`
                : "100% Complete"}
            </Badge>
          </div>

          {neglectedAngles.length === 0 ? (
            <div className="bg-brand/10 border border-brand/25 rounded-card p-3.5 flex items-center gap-3">
              <div className="w-9 h-9 rounded-input bg-brand/15 flex items-center justify-center shrink-0">
                <Sparkles size={16} className="text-brand" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-bold text-ink">
                  Full Biomechanical Coverage
                </p>
                <p className="text-xs text-ink-muted mt-0.5">
                  Every tracked muscle angle has met its overload threshold.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-2 max-h-52 overflow-y-auto pe-1 custom-scrollbar">
              {neglectedAngles.map(
                ({ angle, label, sets14, week, target, recommendation }) => (
                  <div
                    key={angle}
                    className="bg-surface-2/60 rounded-input p-3 border border-edge flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge tone="warning">{label}</Badge>
                        <span className="text-[11px] text-ink-subtle tabular-nums">
                          {dataMode === "30d"
                            ? `${sets14} sets in 14d`
                            : `${week}/${target} sets (${target > 0 ? Math.round((week / target) * 100) : 0}%)`}
                        </span>
                      </div>
                      {recommendation && (
                        <p className="text-xs font-semibold text-ink truncate">
                          Prescription: {recommendation.name}
                        </p>
                      )}
                    </div>
                    {recommendation && (
                      <span
                        title={recommendation.tips}
                        className="w-9 h-9 rounded-input bg-surface-1 border border-edge flex items-center justify-center text-ink-muted shrink-0"
                      >
                        <Dumbbell size={15} aria-hidden="true" />
                      </span>
                    )}
                  </div>
                ),
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
