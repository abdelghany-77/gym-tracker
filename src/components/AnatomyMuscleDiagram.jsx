import { useState, useMemo } from "react";
import {
  ANATOMY_VIEWBOX,
  ANATOMY_ZONES_FRONT,
  ANATOMY_ZONES_BACK,
  ANATOMICAL_MUSCLE_MAP,
  BODY_SILHOUETTE,
  BODY_CONTOURS_FRONT,
  BODY_CONTOURS_BACK,
} from "../data/anatomySvgPaths";

const SIZE_CLASSES = {
  sm: "max-w-[92px]",
  md: "max-w-[138px]",
  lg: "max-w-[180px]",
};

function BodySilhouetteView({
  view,
  zones,
  contours,
  getZoneStyle,
  activeMuscle,
  interactive,
  onSelect,
  onHover,
}) {
  return (
    <div className="flex flex-col items-center gap-1 min-w-0">
      <svg
        viewBox={ANATOMY_VIEWBOX}
        className="h-auto w-full select-none"
        role="img"
        aria-label={`Human anatomy ${view} view`}
      >
        {/* Head */}
        <ellipse
          cx={BODY_SILHOUETTE.head.cx}
          cy={BODY_SILHOUETTE.head.cy}
          rx={BODY_SILHOUETTE.head.rx}
          ry={BODY_SILHOUETTE.head.ry}
          fill="var(--token-surface-2)"
          stroke="var(--token-border-strong)"
          strokeWidth="1.5"
        />
        {/* Neck base */}
        <path
          d={BODY_SILHOUETTE.neck}
          fill="var(--token-surface-2)"
          stroke="var(--token-border-strong)"
          strokeWidth="1.4"
        />
        {/* Full body outline */}
        <path
          d={BODY_SILHOUETTE.torsoAndLimbs}
          fill="var(--token-surface-2)"
          stroke="var(--token-border-strong)"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {/* Subtle anatomical guide contours */}
        {contours.map((d, idx) => (
          <path
            key={idx}
            d={d}
            fill="none"
            stroke="var(--token-border-strong)"
            strokeWidth="0.9"
            strokeOpacity="0.55"
            strokeLinecap="round"
          />
        ))}

        {/* Muscle zones */}
        {zones.map((zone) => {
          const style = getZoneStyle(zone.id);
          const isActive = activeMuscle === zone.id;
          return (
            <g
              key={`${view}-${zone.id}`}
              data-muscle={zone.id}
              data-role={style.role}
              role={interactive ? "button" : undefined}
              tabIndex={interactive ? 0 : undefined}
              aria-label={
                interactive
                  ? `${zone.label} (${zone.labelAr}) — ${style.ariaStatus}`
                  : undefined
              }
              className={
                interactive ? "cursor-pointer focus:outline-none" : undefined
              }
              onClick={interactive ? () => onSelect(zone.id) : undefined}
              onMouseEnter={interactive ? () => onHover(zone.id) : undefined}
              onMouseLeave={interactive ? () => onHover(null) : undefined}
              onKeyDown={
                interactive
                  ? (e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onSelect(zone.id);
                      }
                    }
                  : undefined
              }
            >
              {zone.paths.map((d, idx) => (
                <path
                  key={idx}
                  d={d}
                  fill={style.fill}
                  fillOpacity={style.fillOpacity}
                  stroke={isActive ? "var(--token-text)" : style.stroke}
                  strokeWidth={isActive ? 1.8 : style.strokeWidth}
                  strokeLinejoin="round"
                  className="transition-all duration-150"
                />
              ))}
            </g>
          );
        })}
      </svg>
      <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-subtle">
        {view === "front" ? "Front · أمام" : "Back · خلف"}
      </span>
    </div>
  );
}

export default function AnatomyMuscleDiagram({
  primaryMuscles = [],
  secondaryMuscles = [],
  mode = "target",
  recoveryByMuscle = {},
  size = "md",
  showLegend = true,
  interactive = true,
  onMuscleClick,
  className = "",
}) {
  const [hoveredMuscle, setHoveredMuscle] = useState(null);
  const [selectedMuscle, setSelectedMuscle] = useState(null);

  const primarySet = useMemo(() => new Set(primaryMuscles), [primaryMuscles]);
  const secondarySet = useMemo(
    () => new Set(secondaryMuscles.filter((m) => !primarySet.has(m))),
    [secondaryMuscles, primarySet],
  );

  const activeMuscle = hoveredMuscle || selectedMuscle;
  const activeMeta = activeMuscle
    ? ANATOMICAL_MUSCLE_MAP.get(activeMuscle)
    : null;

  const getZoneStyle = (muscleId) => {
    if (mode === "recovery") {
      const state = recoveryByMuscle[muscleId] || "untrained";
      if (state === "trained") {
        return {
          role: "trained",
          ariaStatus: "Fatigued / مرهقة",
          fill: "var(--token-highlight)",
          fillOpacity: 0.9,
          stroke: "var(--token-highlight)",
          strokeWidth: 1.1,
        };
      }
      if (state === "recovering") {
        return {
          role: "recovering",
          ariaStatus: "Recovering / قيد الاستشفاء",
          fill: "var(--token-warning)",
          fillOpacity: 0.8,
          stroke: "var(--token-warning)",
          strokeWidth: 1.0,
        };
      }
      if (state === "ready") {
        return {
          role: "ready",
          ariaStatus: "Recovered / مستعدة",
          fill: "var(--token-success)",
          fillOpacity: 0.72,
          stroke: "var(--token-success)",
          strokeWidth: 0.95,
        };
      }
      return {
        role: "untrained",
        ariaStatus: "No recent sets / لم تُدرّب مؤخراً",
        fill: "var(--token-surface-3)",
        fillOpacity: 0.6,
        stroke: "var(--token-border-strong)",
        strokeWidth: 0.65,
      };
    }

    if (primarySet.has(muscleId)) {
      return {
        role: "primary",
        ariaStatus: "Primary target / عضلة أساسية",
        fill: "var(--token-highlight)",
        fillOpacity: 0.92,
        stroke: "var(--token-highlight)",
        strokeWidth: 1.15,
      };
    }
    if (secondarySet.has(muscleId)) {
      return {
        role: "secondary",
        ariaStatus: "Secondary synergist / عضلة مساعدة",
        fill: "var(--token-warning)",
        fillOpacity: 0.78,
        stroke: "var(--token-warning)",
        strokeWidth: 1.0,
      };
    }
    return {
      role: "inactive",
      ariaStatus: "Inactive",
      fill: "var(--token-surface-3)",
      fillOpacity: 0.65,
      stroke: "var(--token-border-strong)",
      strokeWidth: 0.65,
    };
  };

  const handleSelect = (muscleId) => {
    setSelectedMuscle((prev) => (prev === muscleId ? null : muscleId));
    onMuscleClick?.(muscleId);
  };

  const widthClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;
  const activeRole = activeMuscle ? getZoneStyle(activeMuscle).role : null;

  return (
    <div className={`flex flex-col items-center gap-2.5 ${className}`}>
      <div className="flex w-full items-center justify-center gap-3 sm:gap-5">
        <div className={`flex-1 ${widthClass}`}>
          <BodySilhouetteView
            view="front"
            zones={ANATOMY_ZONES_FRONT}
            contours={BODY_CONTOURS_FRONT}
            getZoneStyle={getZoneStyle}
            activeMuscle={activeMuscle}
            interactive={interactive}
            onSelect={handleSelect}
            onHover={setHoveredMuscle}
          />
        </div>
        <div className={`flex-1 ${widthClass}`}>
          <BodySilhouetteView
            view="back"
            zones={ANATOMY_ZONES_BACK}
            contours={BODY_CONTOURS_BACK}
            getZoneStyle={getZoneStyle}
            activeMuscle={activeMuscle}
            interactive={interactive}
            onSelect={handleSelect}
            onHover={setHoveredMuscle}
          />
        </div>
      </div>

      {/* Live Bilingual Callout for hovered/tapped muscle */}
      {interactive && activeMeta && (
        <div
          role="status"
          aria-live="polite"
          className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 rounded-chip border border-edge-strong bg-surface-1 px-3 py-1 text-[11px] shadow-xs"
        >
          <span
            className="h-2 w-2 rounded-full shrink-0"
            style={{
              backgroundColor:
                activeRole === "primary" || activeRole === "trained"
                  ? "var(--token-highlight)"
                  : activeRole === "secondary" || activeRole === "recovering"
                    ? "var(--token-warning)"
                    : activeRole === "ready"
                      ? "var(--token-brand)"
                      : "var(--token-border-strong)",
            }}
            aria-hidden="true"
          />
          <span className="font-bold text-ink">{activeMeta.label}</span>
          <span lang="ar" dir="rtl" className="text-ink-muted">
            {activeMeta.labelAr}
          </span>
          {mode === "target" && activeRole === "primary" && (
            <span className="font-semibold text-highlight-text">
              · Primary / أساسية
            </span>
          )}
          {mode === "target" && activeRole === "secondary" && (
            <span className="font-semibold text-warning-text">
              · Secondary / مساعدة
            </span>
          )}
        </div>
      )}

      {showLegend && (
        <div className="flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1 text-[11px] text-ink-muted">
          {mode === "recovery" ? (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-full bg-success"
                  aria-hidden="true"
                />
                Recovered · مستعدة
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-full bg-warning"
                  aria-hidden="true"
                />
                Recovering · استشفاء
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-full bg-highlight"
                  aria-hidden="true"
                />
                Fatigued · مرهقة
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-full bg-surface-3 border border-edge-strong"
                  aria-hidden="true"
                />
                No log · بدون تمرين
              </span>
            </>
          ) : (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-full bg-highlight"
                  aria-hidden="true"
                />
                Primary · عضلة أساسية
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-full bg-warning"
                  aria-hidden="true"
                />
                Secondary · مساعدة
              </span>
            </>
          )}
        </div>
      )}
    </div>
  );
}
