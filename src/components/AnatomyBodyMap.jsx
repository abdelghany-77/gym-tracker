import { useState } from "react";
import { SegmentedControl } from "./ui";

const MUSCLE_ZONES_FRONT = [
  {
    id: "Shoulders",
    label: "Shoulders",
    labelAr: "الأكتاف",
    paths: [
      "M 62 66 C 51 67 44 76 44 88 C 52 87 60 82 65 74 Z",
      "M 138 66 C 149 67 156 76 156 88 C 148 87 140 82 135 74 Z",
    ],
  },
  {
    id: "Chest",
    label: "Chest",
    labelAr: "الصدر",
    paths: [
      "M 68 70 Q 83 68 98 76 L 98 104 Q 78 106 66 95 Z",
      "M 132 70 Q 117 68 102 76 L 102 104 Q 122 106 134 95 Z",
    ],
  },
  {
    id: "Arms",
    label: "Arms",
    labelAr: "الذراعين",
    paths: [
      "M 45 91 L 58 88 L 56 126 L 42 124 Z",
      "M 155 91 L 142 88 L 144 126 L 158 124 Z",
    ],
  },
  {
    id: "Forearms",
    label: "Forearms",
    labelAr: "السواعد",
    paths: [
      "M 42 128 L 55 130 L 49 170 L 37 167 Z",
      "M 158 128 L 145 130 L 151 170 L 163 167 Z",
    ],
  },
  {
    id: "Core",
    label: "Core",
    labelAr: "البطن والجذع",
    paths: ["M 74 107 L 126 107 L 122 162 L 78 162 Z"],
  },
  {
    id: "Legs",
    label: "Legs",
    labelAr: "الأرجل",
    paths: [
      "M 70 166 L 96 168 L 93 248 L 69 245 Z",
      "M 130 166 L 104 168 L 107 248 L 131 245 Z",
      "M 70 256 L 91 256 L 87 322 L 73 322 Z",
      "M 130 256 L 109 256 L 113 322 L 127 322 Z",
    ],
  },
];

const MUSCLE_ZONES_BACK = [
  {
    id: "Shoulders",
    label: "Shoulders",
    labelAr: "الأكتاف",
    paths: [
      "M 62 66 C 50 68 44 76 44 88 C 52 87 60 82 66 74 Z",
      "M 138 66 C 150 68 156 76 156 88 C 148 87 140 82 134 74 Z",
    ],
  },
  {
    id: "Back",
    label: "Back",
    labelAr: "الظهر",
    paths: [
      "M 76 62 L 124 62 L 134 95 L 122 146 L 78 146 L 66 95 Z",
    ],
  },
  {
    id: "Arms",
    label: "Arms",
    labelAr: "الذراعين",
    paths: [
      "M 45 91 L 58 88 L 56 126 L 42 124 Z",
      "M 155 91 L 142 88 L 144 126 L 158 124 Z",
    ],
  },
  {
    id: "Forearms",
    label: "Forearms",
    labelAr: "السواعد",
    paths: [
      "M 42 128 L 55 130 L 49 170 L 37 167 Z",
      "M 158 128 L 145 130 L 151 170 L 163 167 Z",
    ],
  },
  {
    id: "Glutes",
    label: "Glutes",
    labelAr: "الأرداف",
    paths: [
      "M 70 150 Q 85 147 99 154 L 99 188 Q 80 192 68 178 Z",
      "M 130 150 Q 115 147 101 154 L 101 188 Q 120 192 132 178 Z",
    ],
  },
  {
    id: "Legs",
    label: "Legs",
    labelAr: "الأرجل",
    paths: [
      "M 70 191 L 96 191 L 93 248 L 70 246 Z",
      "M 130 191 L 104 191 L 107 248 L 130 246 Z",
      "M 70 256 L 91 256 L 87 322 L 73 322 Z",
      "M 130 256 L 109 256 L 113 322 L 127 322 Z",
    ],
  },
];

export default function AnatomyBodyMap({
  selectedMuscle,
  onSelectMuscle,
  countsByMuscle = {},
}) {
  const [view, setView] = useState("front");
  const [hovered, setHovered] = useState(null);

  const zones = view === "front" ? MUSCLE_ZONES_FRONT : MUSCLE_ZONES_BACK;

  const handleToggle = (muscleId) => {
    onSelectMuscle(selectedMuscle === muscleId ? "All" : muscleId);
  };

  return (
    <div className="rounded-2xl border border-border bg-surface-1 p-4 flex flex-col gap-3 shadow-[var(--shadow-card)]">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-text">Interactive Body Map</h2>
          <p className="text-xs text-text-muted">
            Tap a muscle group to filter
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
        <div className="mx-auto w-[124px] select-none">
          <svg
            viewBox="0 0 200 345"
            className="h-auto w-full"
            role="img"
            aria-label={`Human anatomy ${view} view muscle selector`}
          >
            <circle
              cx="100"
              cy="32"
              r="18"
              fill="var(--color-surface-3)"
              stroke="var(--color-border-strong)"
              strokeWidth="1.5"
            />
            <rect
              x="92"
              y="50"
              width="16"
              height="12"
              rx="4"
              fill="var(--color-surface-3)"
            />
            <path
              d="M 62 64 L 138 64 L 158 88 L 164 170 L 148 172 L 138 112 L 132 164 L 132 328 L 108 328 L 103 200 L 97 200 L 92 328 L 68 328 L 68 164 L 62 112 L 52 172 L 36 170 L 42 88 Z"
              fill="var(--color-surface-2)"
              stroke="var(--color-border-strong)"
              strokeWidth="1.5"
            />

            {zones.map((zone) => {
              const isSelected = selectedMuscle === zone.id;
              const isHovered = hovered === zone.id;
              const count = countsByMuscle[zone.id] || 0;
              const fill = isSelected
                ? "var(--color-highlight)"
                : isHovered
                  ? "var(--color-highlight-soft)"
                  : count > 0
                    ? "var(--color-border-strong)"
                    : "var(--color-surface-3)";
              const stroke = isSelected
                ? "var(--color-highlight)"
                : isHovered
                  ? "var(--color-highlight)"
                  : "var(--color-text-subtle)";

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
                      stroke={stroke}
                      strokeWidth="1.2"
                      className="transition-colors duration-150"
                    />
                  ))}
                </g>
              );
            })}
          </svg>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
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
                className={`flex min-h-11 w-full items-center justify-between gap-1.5 rounded-xl border px-2.5 py-1.5 text-start text-xs transition-colors min-w-0 ${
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
                    className="block text-[10px] text-text-subtle truncate leading-tight mt-0.5"
                  >
                    {zone.labelAr}
                  </span>
                </div>
                <span className="text-xs font-bold text-text-subtle tabular-nums shrink-0">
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
