import { useState, useMemo } from "react";
import Modal from "./Modal";
import { Button } from "./ui";

const BAR_OPTIONS = [
  { id: "olympic", label: "20 kg Bar", weight: 20 },
  { id: "womens", label: "15 kg Bar", weight: 15 },
  { id: "ez", label: "10 kg EZ", weight: 10 },
  { id: "sled", label: "0 kg Sled", weight: 0 },
];

const PLATE_SPECS = [
  { weight: 25, color: "bg-danger text-white border-danger", height: "h-16" },
  { weight: 20, color: "bg-info text-brand-ink border-info", height: "h-14" },
  {
    weight: 15,
    color: "bg-warning text-brand-ink border-warning",
    height: "h-13",
  },
  {
    weight: 10,
    color: "bg-brand text-brand-ink border-brand",
    height: "h-12",
  },
  {
    weight: 5,
    color: "bg-surface-3 text-ink border-edge-strong",
    height: "h-10",
  },
  {
    weight: 2.5,
    color: "bg-surface-2 text-ink border-edge-strong",
    height: "h-9",
  },
  {
    weight: 1.25,
    color: "bg-surface-1 text-ink-muted border-edge",
    height: "h-7",
  },
];

function computePlatesPerSide(targetWeight, barWeight) {
  const numericTarget = Number(targetWeight) || 0;
  const loadable = Math.max(0, numericTarget - barWeight);
  let remainingPerSide = Math.round((loadable / 2) * 100) / 100;

  const plates = [];
  for (const spec of PLATE_SPECS) {
    while (remainingPerSide >= spec.weight - 0.001) {
      plates.push(spec);
      remainingPerSide = Math.round((remainingPerSide - spec.weight) * 100) / 100;
    }
  }

  const perSideLoaded = plates.reduce((s, p) => s + p.weight, 0);
  const actualTotal = barWeight + perSideLoaded * 2;
  const remainder = Math.round((numericTarget - actualTotal) * 100) / 100;

  return { plates, perSideLoaded, actualTotal, remainder };
}

export default function PlateCalculatorModal({
  isOpen,
  onClose,
  initialWeight = 60,
  onApplyWeight,
}) {
  const [targetWeight, setTargetWeight] = useState(() =>
    String(Number(initialWeight) > 0 ? initialWeight : 60),
  );
  const [prevInitial, setPrevInitial] = useState(initialWeight);
  if (initialWeight !== prevInitial) {
    setPrevInitial(initialWeight);
    if (Number(initialWeight) > 0) {
      setTargetWeight(String(initialWeight));
    }
  }
  const [barWeight, setBarWeight] = useState(20);

  const result = useMemo(
    () => computePlatesPerSide(targetWeight, barWeight),
    [targetWeight, barWeight],
  );

  const groupedSummary = useMemo(() => {
    const counts = new Map();
    for (const p of result.plates) {
      counts.set(p.weight, (counts.get(p.weight) || 0) + 1);
    }
    return Array.from(counts.entries());
  }, [result.plates]);

  const nudge = (delta) => {
    const next = Math.max(
      0,
      Math.round(((Number(targetWeight) || 0) + delta) * 10) / 10,
    );
    setTargetWeight(String(next));
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Barbell Plate Calculator">
      <div className="p-4 space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-ink-muted">
            <label htmlFor="plate-calc-target" className="font-semibold">
              Target total weight (kg)
            </label>
            <span className="tabular-nums font-semibold text-ink">
              Per side: {result.perSideLoaded} kg
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            {[-5, -2.5].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => nudge(d)}
                className="min-h-11 rounded-input border border-edge-strong bg-surface-2 px-2.5 text-xs font-bold text-ink hover:bg-surface-3 transition-colors tabular-nums"
                aria-label={`Decrease target by ${Math.abs(d)} kg`}
              >
                {d}
              </button>
            ))}
            <input
              id="plate-calc-target"
              type="number"
              inputMode="decimal"
              min="0"
              step="2.5"
              value={targetWeight}
              onChange={(e) => setTargetWeight(e.target.value)}
              className="h-11 min-w-0 flex-1 rounded-input border border-edge-strong bg-base px-3 text-center text-lg font-extrabold tabular-nums text-ink"
            />
            {[2.5, 5].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => nudge(d)}
                className="min-h-11 rounded-input border border-edge-strong bg-surface-2 px-2.5 text-xs font-bold text-ink hover:bg-surface-3 transition-colors tabular-nums"
                aria-label={`Increase target by ${d} kg`}
              >
                +{d}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-4 gap-1 rounded-input border border-edge bg-surface-2 p-1">
          {BAR_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setBarWeight(opt.weight)}
              aria-pressed={barWeight === opt.weight}
              className={`min-h-9 rounded-lg px-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                barWeight === opt.weight
                  ? "bg-brand text-brand-ink font-bold"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="rounded-card border border-edge bg-surface-2/60 px-4 py-5">
          <p className="text-xs text-ink-muted mb-3 text-center">
            Load on <strong className="text-ink">each side</strong> of the bar
          </p>
          <div className="flex items-center justify-center gap-1 min-h-16">
            <div className="h-2.5 w-10 rounded-s bg-ink-subtle" />
            <div className="h-6 w-2 rounded-sm bg-ink-muted" />

            {result.plates.length === 0 ? (
              <span className="px-3 text-xs text-ink-muted">
                Bar only ({barWeight} kg)
              </span>
            ) : (
              result.plates.map((plate, idx) => (
                <div
                  key={`${plate.weight}-${idx}`}
                  className={`${plate.height} ${plate.color} min-w-7 px-1 rounded border flex items-center justify-center text-[11px] font-bold tabular-nums`}
                >
                  {plate.weight}
                </div>
              ))
            )}

            <div className="h-2.5 w-8 rounded-e bg-ink-subtle" />
          </div>

          <div className="mt-4 pt-3 border-t border-edge flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-ink-muted">
              {groupedSummary.length > 0
                ? groupedSummary
                    .map(([w, count]) => `${count}× ${w} kg`)
                    .join(" + ")
                : "No plates needed"}
            </span>
            <span className="font-bold text-ink tabular-nums">
              Total: {result.actualTotal} kg
            </span>
          </div>
          {Math.abs(result.remainder) >= 0.01 && (
            <p className="mt-1.5 text-xs text-warning">
              Closest standard plate combo is {result.actualTotal} kg (diff{" "}
              {result.remainder > 0 ? `+${result.remainder}` : result.remainder}{" "}
              kg).
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button variant="secondary" fullWidth onClick={onClose}>
            Close
          </Button>
          {onApplyWeight && (
            <Button
              variant="primary"
              fullWidth
              onClick={() => {
                onApplyWeight(String(result.actualTotal));
                onClose();
              }}
            >
              Use {result.actualTotal} kg
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
