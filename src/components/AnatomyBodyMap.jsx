import { useState } from "react";
import { SegmentedControl } from "./ui";
import {
  ANATOMY_VIEWBOX,
  ANATOMY_ZONES_FRONT,
  ANATOMY_ZONES_BACK,
  BODY_SILHOUETTE,
  BODY_CONTOURS_FRONT,
  BODY_CONTOURS_BACK,
} from "../data/anatomySvgPaths";

export default function AnatomyBodyMap({
  selectedMuscle,
  onSelectMuscle,
  countsByMuscle = {},
}) {
  const [view, setView] = useState("front");
  const [hovered, setHovered] = useState(null);

  const zones = view === "front" ? ANATOMY_ZONES_FRONT : ANATOMY_ZONES_BACK;
  const contours =
    view === "front" ? BODY_CONTOURS_FRONT : BODY_CONTOURS_BACK;

  const handleToggle = (muscleId) => {
    onSelectMuscle(selectedMuscle === muscleId ? "All" : muscleId);
  };

  return (
    <div className="rounded-2xl border border-border bg-surface-1 p-4 flex flex-col gap-3 shadow-[var(--shadow-card)]">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-text">Interactive Body Map</h2>
          <p className="text-xs text-text-muted">
            Tap any of 16 muscles · اضغط على العضلة
          </p>
        </div>
        <SegmentedControl
          ariaLabel="Body map orientation"
          size="sm"
          value={view}
          onChange={setView}
          options={[
            { value: "front", label: "Front" },
            { value: "back", label: "Back" },
          ]}
        />
      </div>

      <div className="flex flex-col gap-3">
        <div className="mx-auto w-[148px] select-none">
          <svg
            viewBox={ANATOMY_VIEWBOX}
            className="h-auto w-full"
            role="img"
            aria-label={`Human anatomy ${view} view muscle selector`}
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
            {/* Neck */}
            <path
              d={BODY_SILHOUETTE.neck}
              fill="var(--token-surface-2)"
              stroke="var(--token-border-strong)"
              strokeWidth="1.4"
            />
            {/* Body Outline */}
            <path
              d={BODY_SILHOUETTE.torsoAndLimbs}
              fill="var(--token-surface-2)"
              stroke="var(--token-border-strong)"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            {/* Guide Contours */}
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

            {zones.map((zone) => {
              const isSelected = selectedMuscle === zone.id;
              const isHovered = hovered === zone.id;
              const count = countsByMuscle[zone.id] || 0;
              const fill = isSelected
                ? "var(--token-highlight)"
                : isHovered
                  ? "var(--token-highlight-soft)"
                  : count > 0
                    ? "var(--token-surface-3)"
                    : "var(--token-surface-2)";
              const stroke = isSelected
                ? "var(--token-highlight)"
                : isHovered
                  ? "var(--token-highlight)"
                  : "var(--token-text-subtle)";

              return (
                <g
                  key={zone.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`Filter by ${zone.label} (${count} exercises)`}
                  aria-pressed={isSelected}
                  className="cursor-pointer focus:outline-none"
                  onClick={() => handleToggle(zone.id)}
                  onMouseEnter={() => setHovered(zone.id)}
                  onMouseLeave={() => setHovered(null)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleToggle(zone.id);
                    }
                  }}
                >
                  {zone.paths.map((d, idx) => (
                    <path
                      key={idx}
                      d={d}
                      fill={fill}
                      fillOpacity={isSelected ? 0.92 : isHovered ? 0.78 : 0.85}
                      stroke={stroke}
                      strokeWidth={isSelected ? 1.3 : 0.85}
                      strokeLinejoin="round"
                      className="transition-colors duration-150"
                    />
                  ))}
                </g>
              );
            })}
          </svg>
        </div>

        <div className="grid grid-cols-2 gap-1.5 max-h-[260px] overflow-y-auto pe-0.5">
          {zones.map((zone) => {
            const isSelected = selectedMuscle === zone.id;
            const count = countsByMuscle[zone.id] || 0;
            return (
              <button
                key={zone.id}
                type="button"
                onClick={() => handleToggle(zone.id)}
                onMouseEnter={() => setHovered(zone.id)}
                onMouseLeave={() => setHovered(null)}
                aria-pressed={isSelected}
                className={`flex min-h-10 w-full items-center justify-between gap-1.5 rounded-xl border px-2.5 py-1.5 text-start text-xs transition-colors min-w-0 ${
                  isSelected
                    ? "border-highlight/60 bg-highlight/15 text-text"
                    : "border-border bg-surface-2 text-text-muted hover:border-border-strong hover:text-text"
                }`}
              >
                <div className="min-w-0 flex-1">
                  <span className="block font-semibold truncate leading-tight">
                    {zone.label}
                  </span>
                  <span
                    lang="ar"
                    dir="rtl"
                    className="block text-[10px] text-text-subtle truncate leading-tight mt-0.5"
                  >
                    {zone.labelAr}
                  </span>
                </div>
                <span className="text-[11px] font-bold text-text-subtle tabular-nums shrink-0">
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
