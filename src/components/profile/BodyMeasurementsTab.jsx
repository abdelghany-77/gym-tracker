import { useState } from "react";
import {
  Activity,
  Plus,
  Trash2,
  Calendar,
  ChevronDown,
  ChevronUp,
  Zap,
} from "lucide-react";
import useWorkoutStore from "../../store/workoutStore";
import {
  calculateBMI,
  getVisceralFatStatus,
  getBodyFatStatus,
  calculateInbodyDeltas,
} from "../../utils/inbodyUtils";
import { Button, Card, IconButton } from "../ui";

export default function BodyMeasurementsTab() {
  const userProfile = useWorkoutStore((s) => s.userProfile) || {};
  const measurements = useWorkoutStore((s) => s.measurements) || {
    entries: [],
  };
  const addMeasurement = useWorkoutStore((s) => s.addMeasurement);
  const deleteMeasurement = useWorkoutStore((s) => s.deleteMeasurement);

  const [showForm, setShowForm] = useState(false);
  const [showOptionalTape, setShowOptionalTape] = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const [syncProfile, setSyncProfile] = useState(true);

  const [form, setForm] = useState({
    date: new Date().toLocaleDateString("en-CA"),
    height: userProfile.height || "",
    age: userProfile.age || "",
    weight: userProfile.weight || "",
    skeletalMuscleMass: "",
    bodyFat: "",
    bodyFatMass: "",
    water: "",
    visceralFat: "",
    bmr: "",
    boneMass: "",
    chest: "",
    waist: "",
    arms: "",
    thighs: "",
    notes: "",
  });

  const handleOpenForm = () => {
    setForm((prev) => ({
      ...prev,
      date: new Date().toLocaleDateString("en-CA"),
      height: userProfile.height || prev.height || "",
      age: userProfile.age || prev.age || "",
      weight: userProfile.weight || prev.weight || "",
    }));
    setShowForm(true);
  };

  const handleWeightChange = (val) => {
    const newWeight = val;
    let newBfMass = form.bodyFatMass;
    if (newWeight && form.bodyFat) {
      newBfMass = (Number(newWeight) * (Number(form.bodyFat) / 100)).toFixed(1);
    }
    setForm({ ...form, weight: newWeight, bodyFatMass: newBfMass });
  };

  const handleBodyFatChange = (val) => {
    const newBf = val;
    let newBfMass = form.bodyFatMass;
    if (form.weight && newBf) {
      newBfMass = (Number(form.weight) * (Number(newBf) / 100)).toFixed(1);
    }
    setForm({ ...form, bodyFat: newBf, bodyFatMass: newBfMass });
  };

  const handleSave = () => {
    if (
      !form.weight &&
      !form.height &&
      !form.bodyFat &&
      !form.skeletalMuscleMass
    ) {
      return;
    }

    let computedBmr = form.bmr;
    if (!computedBmr && form.weight && form.height && form.age) {
      computedBmr = Math.round(
        10 * Number(form.weight) +
          6.25 * Number(form.height) -
          5 * Number(form.age) +
          5,
      );
    }

    addMeasurement({
      date: form.date,
      height: form.height ? Number(form.height) : null,
      age: form.age ? Number(form.age) : null,
      weight: form.weight ? Number(form.weight) : null,
      skeletalMuscleMass: form.skeletalMuscleMass
        ? Number(form.skeletalMuscleMass)
        : null,
      bodyFat: form.bodyFat ? Number(form.bodyFat) : null,
      bodyFatMass: form.bodyFatMass ? Number(form.bodyFatMass) : null,
      water: form.water ? Number(form.water) : null,
      visceralFat: form.visceralFat ? Number(form.visceralFat) : null,
      bmr: computedBmr ? Number(computedBmr) : null,
      boneMass: form.boneMass ? Number(form.boneMass) : null,
      chest: form.chest ? Number(form.chest) : null,
      waist: form.waist ? Number(form.waist) : null,
      arms: form.arms ? Number(form.arms) : null,
      thighs: form.thighs ? Number(form.thighs) : null,
      notes: form.notes,
      syncProfile,
    });

    setShowForm(false);
    setShowOptionalTape(false);
    setForm({
      date: new Date().toLocaleDateString("en-CA"),
      height: form.height,
      age: form.age,
      weight: form.weight,
      skeletalMuscleMass: "",
      bodyFat: "",
      bodyFatMass: "",
      water: "",
      visceralFat: "",
      bmr: "",
      boneMass: "",
      chest: "",
      waist: "",
      arms: "",
      thighs: "",
      notes: "",
    });
  };

  const sortedEntries = [...measurements.entries].sort(
    (a, b) => new Date(b.date) - new Date(a.date),
  );
  const latestEntry = sortedEntries[0] || null;
  const previousEntry = sortedEntries[1] || null;

  const latestBmi = latestEntry
    ? calculateBMI(latestEntry.weight, latestEntry.height)
    : null;
  const visceralStatus = latestEntry
    ? getVisceralFatStatus(latestEntry.visceralFat)
    : null;
  const bodyFatStatus = latestEntry
    ? getBodyFatStatus(latestEntry.bodyFat)
    : null;
  const deltas =
    latestEntry && previousEntry
      ? calculateInbodyDeltas(latestEntry, previousEntry)
      : null;

  const fieldCls =
    "min-h-10 w-full bg-surface-1 text-ink tabular-nums rounded-input px-2.5 py-1.5 text-xs font-semibold border border-edge focus:border-brand focus:outline-none";

  return (
    <Card className="p-4 space-y-3.5">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-ink flex items-center gap-1.5">
            <Activity size={15} className="text-brand shrink-0" aria-hidden="true" />
            <span className="truncate">InBody &amp; Composition</span>
          </h2>
          {latestEntry && (
            <p className="text-[11px] text-ink-muted tabular-nums mt-0.5">
              Latest scan · {latestEntry.date}
            </p>
          )}
        </div>
        <Button
          variant={showForm ? "secondary" : "primary"}
          size="sm"
          iconLeft={showForm ? undefined : Plus}
          onClick={() => (showForm ? setShowForm(false) : handleOpenForm())}
        >
          {showForm ? "Cancel" : "New Scan"}
        </Button>
      </div>

      {/* Compact Add Entry Form */}
      {showForm && (
        <div className="bg-surface-2 rounded-card p-3.5 border border-edge space-y-3 animate-fadeIn">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-edge">
            <span className="text-xs font-bold text-brand">Record InBody Scan</span>
            <div className="flex items-center gap-1.5">
              <Calendar size={13} className="text-ink-subtle" aria-hidden="true" />
              <input
                type="date"
                aria-label="Scan date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="min-h-9 bg-surface-1 text-xs text-ink rounded-input px-2 py-1 border border-edge focus:outline-none focus:border-brand tabular-nums"
              />
            </div>
          </div>

          {/* Core InBody Fields */}
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="text-[11px] text-ink-muted block mb-1">
                Weight (kg)
              </label>
              <input
                type="number"
                inputMode="decimal"
                placeholder="70.0"
                value={form.weight}
                onChange={(e) => handleWeightChange(e.target.value)}
                className={fieldCls}
              />
            </div>
            <div>
              <label className="text-[11px] text-ink-muted block mb-1">
                Muscle (kg)
              </label>
              <input
                type="number"
                inputMode="decimal"
                placeholder="34.5"
                value={form.skeletalMuscleMass}
                onChange={(e) =>
                  setForm({ ...form, skeletalMuscleMass: e.target.value })
                }
                className={fieldCls}
              />
            </div>
            <div>
              <label className="text-[11px] text-ink-muted block mb-1">
                Body Fat (%)
              </label>
              <input
                type="number"
                inputMode="decimal"
                placeholder="15.0"
                value={form.bodyFat}
                onChange={(e) => handleBodyFatChange(e.target.value)}
                className={fieldCls}
              />
            </div>
            <div>
              <label className="text-[11px] text-ink-muted block mb-1">
                Visceral (1–20)
              </label>
              <input
                type="number"
                inputMode="numeric"
                placeholder="4"
                value={form.visceralFat}
                onChange={(e) =>
                  setForm({ ...form, visceralFat: e.target.value })
                }
                className={fieldCls}
              />
            </div>
            <div>
              <label className="text-[11px] text-ink-muted block mb-1">
                Water (%)
              </label>
              <input
                type="number"
                inputMode="decimal"
                placeholder="60.0"
                value={form.water}
                onChange={(e) => setForm({ ...form, water: e.target.value })}
                className={fieldCls}
              />
            </div>
            <div>
              <label className="text-[11px] text-ink-muted block mb-1">
                BMR (kcal)
              </label>
              <input
                type="number"
                inputMode="numeric"
                placeholder="Auto"
                value={form.bmr}
                onChange={(e) => setForm({ ...form, bmr: e.target.value })}
                className={fieldCls}
              />
            </div>
          </div>

          {/* Collapsible Optional Tape, Height/Age & Notes */}
          <div className="pt-1 border-t border-edge">
            <button
              type="button"
              onClick={() => setShowOptionalTape((prev) => !prev)}
              aria-expanded={showOptionalTape}
              className="w-full flex items-center justify-between py-1 text-xs font-semibold text-ink-muted hover:text-ink"
            >
              <span>Tape measurements, height &amp; notes (optional)</span>
              {showOptionalTape ? (
                <ChevronUp size={14} aria-hidden="true" />
              ) : (
                <ChevronDown size={14} aria-hidden="true" />
              )}
            </button>

            {showOptionalTape && (
              <div className="space-y-2.5 pt-2 animate-fadeIn">
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-[11px] text-ink-muted block mb-1">
                      Height (cm)
                    </label>
                    <input
                      type="number"
                      inputMode="decimal"
                      placeholder="175"
                      value={form.height}
                      onChange={(e) =>
                        setForm({ ...form, height: e.target.value })
                      }
                      className={fieldCls}
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-ink-muted block mb-1">
                      Age (yrs)
                    </label>
                    <input
                      type="number"
                      inputMode="numeric"
                      placeholder="24"
                      value={form.age}
                      onChange={(e) =>
                        setForm({ ...form, age: e.target.value })
                      }
                      className={fieldCls}
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-ink-muted block mb-1">
                      Fat Mass (kg)
                    </label>
                    <input
                      type="number"
                      inputMode="decimal"
                      placeholder="10.5"
                      value={form.bodyFatMass}
                      onChange={(e) =>
                        setForm({ ...form, bodyFatMass: e.target.value })
                      }
                      className={fieldCls}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {["chest", "waist", "arms", "thighs"].map((key) => (
                    <div key={key}>
                      <label className="text-[11px] text-ink-muted block capitalize mb-1">
                        {key}
                      </label>
                      <input
                        type="number"
                        inputMode="decimal"
                        placeholder="cm"
                        value={form[key]}
                        onChange={(e) =>
                          setForm({ ...form, [key]: e.target.value })
                        }
                        className={fieldCls}
                      />
                    </div>
                  ))}
                </div>

                <input
                  type="text"
                  placeholder="Scan notes (e.g. Fasting scan)"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="min-h-10 w-full bg-surface-1 text-ink rounded-input px-3 py-1.5 text-xs border border-edge focus:outline-none focus:border-brand placeholder:text-ink-subtle"
                />
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <label className="flex items-center gap-2 cursor-pointer text-xs text-ink-muted">
              <input
                type="checkbox"
                checked={syncProfile}
                onChange={(e) => setSyncProfile(e.target.checked)}
                className="w-4 h-4 rounded accent-[var(--color-brand)]"
              />
              <span>Sync with Profile</span>
            </label>

            <Button variant="primary" size="sm" iconLeft={Zap} onClick={handleSave}>
              Save Scan
            </Button>
          </div>
        </div>
      )}

      {/* Single Unified 4-KPI Latest Summary Strip */}
      {latestEntry ? (
        <div className="space-y-2">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 tabular-nums">
            <div className="bg-surface-2 px-3 py-2.5 rounded-input border border-edge">
              <p className="text-[10px] text-ink-subtle uppercase font-semibold tracking-[0.06em]">
                Weight
              </p>
              <p className="text-[15px] font-extrabold text-brand mt-0.5">
                {latestEntry.weight ? `${latestEntry.weight} kg` : "—"}
              </p>
              {deltas?.weight != null && (
                <span
                  className={`text-[11px] font-bold ${
                    deltas.weight <= 0 ? "text-brand" : "text-warning"
                  }`}
                >
                  {deltas.weight > 0 ? `+${deltas.weight}` : deltas.weight} kg
                </span>
              )}
            </div>

            <div className="bg-surface-2 px-3 py-2.5 rounded-input border border-edge">
              <p className="text-[10px] text-ink-subtle uppercase font-semibold tracking-[0.06em]">
                Muscle Mass
              </p>
              <p className="text-[15px] font-extrabold text-info mt-0.5">
                {latestEntry.skeletalMuscleMass
                  ? `${latestEntry.skeletalMuscleMass} kg`
                  : "—"}
              </p>
              {deltas?.skeletalMuscleMass != null && (
                <span
                  className={`text-[11px] font-bold ${
                    deltas.skeletalMuscleMass >= 0
                      ? "text-brand"
                      : "text-warning"
                  }`}
                >
                  {deltas.skeletalMuscleMass > 0
                    ? `+${deltas.skeletalMuscleMass}`
                    : deltas.skeletalMuscleMass}{" "}
                  kg
                </span>
              )}
            </div>

            <div className="bg-surface-2 px-3 py-2.5 rounded-input border border-edge">
              <p className="text-[10px] text-ink-subtle uppercase font-semibold tracking-[0.06em]">
                Body Fat
              </p>
              <p className="text-[15px] font-extrabold text-warning mt-0.5">
                {latestEntry.bodyFat ? `${latestEntry.bodyFat}%` : "—"}
              </p>
              {bodyFatStatus && (
                <p className="text-[11px] font-medium text-ink-muted truncate">
                  {bodyFatStatus.category}
                </p>
              )}
            </div>

            <div className="bg-surface-2 px-3 py-2.5 rounded-input border border-edge">
              <p className="text-[10px] text-ink-subtle uppercase font-semibold tracking-[0.06em]">
                BMR / BMI
              </p>
              <p className="text-[15px] font-extrabold text-ink mt-0.5">
                {latestEntry.bmr ? `${latestEntry.bmr}` : "—"}
                {latestEntry.bmr && (
                  <span className="text-[10px] font-normal text-ink-subtle ms-0.5">
                    kcal
                  </span>
                )}
              </p>
              <p className="text-[11px] font-medium text-ink-muted truncate">
                {latestBmi ? `BMI ${latestBmi.value}` : ""}
                {latestEntry.visceralFat != null && visceralStatus
                  ? `${latestBmi ? " · " : ""}VF ${latestEntry.visceralFat}`
                  : ""}
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="text-center py-6 bg-surface-2 rounded-input border border-dashed border-edge">
          <Activity
            size={22}
            className="mx-auto text-ink-subtle mb-1.5"
            aria-hidden="true"
          />
          <p className="text-xs text-ink font-semibold">
            No InBody scans logged yet
          </p>
          <p className="text-xs text-ink-muted mt-0.5 px-4">
            Tap &ldquo;New Scan&rdquo; above to track body weight, muscle mass,
            and body fat %.
          </p>
        </div>
      )}

      {/* Compact Scan History Log */}
      {sortedEntries.length > 0 && (
        <div className="space-y-1.5 pt-2 border-t border-edge">
          <h3 className="text-[11px] font-bold text-ink-subtle uppercase tracking-[0.06em]">
            Scan History ({sortedEntries.length})
          </h3>
          <div className="divide-y divide-edge/70 rounded-input border border-edge bg-surface-2/60 overflow-hidden">
            {sortedEntries.map((entry) => {
              const isExpanded = expandedId === entry.id;
              const entryBmi = calculateBMI(entry.weight, entry.height);

              return (
                <div key={entry.id} className="px-3 py-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 tabular-nums min-w-0">
                      <span className="text-ink-subtle font-medium shrink-0">
                        {entry.date}
                      </span>
                      {entry.weight && (
                        <span className="font-bold text-ink shrink-0">
                          {entry.weight} kg
                        </span>
                      )}
                      {entry.skeletalMuscleMass && (
                        <span className="text-info font-semibold hidden sm:inline">
                          {entry.skeletalMuscleMass}kg SMM
                        </span>
                      )}
                      {entry.bodyFat && (
                        <span className="text-warning font-semibold shrink-0">
                          {entry.bodyFat}% BF
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <IconButton
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          setExpandedId(isExpanded ? null : entry.id)
                        }
                        aria-label="Toggle details"
                        aria-expanded={isExpanded}
                      >
                        {isExpanded ? (
                          <ChevronUp size={14} />
                        ) : (
                          <ChevronDown size={14} />
                        )}
                      </IconButton>
                      <IconButton
                        size="sm"
                        variant="ghost"
                        onClick={() => deleteMeasurement(entry.id)}
                        aria-label="Delete scan"
                        className="text-ink-subtle hover:text-danger hover:bg-danger/10"
                      >
                        <Trash2 size={13} />
                      </IconButton>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="mt-2 pt-2 border-t border-edge/70 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] animate-fadeIn tabular-nums">
                      <div>
                        <span className="text-ink-subtle block">Fat Mass</span>
                        <span className="text-ink font-semibold">
                          {entry.bodyFatMass ? `${entry.bodyFatMass} kg` : "—"}
                        </span>
                      </div>
                      <div>
                        <span className="text-ink-subtle block">
                          Visceral Fat
                        </span>
                        <span className="text-ink font-semibold">
                          {entry.visceralFat != null
                            ? `Level ${entry.visceralFat}`
                            : "—"}
                        </span>
                      </div>
                      <div>
                        <span className="text-ink-subtle block">
                          BMR &amp; BMI
                        </span>
                        <span className="text-ink font-semibold">
                          {entry.bmr ? `${entry.bmr} kcal` : "—"}{" "}
                          {entryBmi ? `(${entryBmi.value})` : ""}
                        </span>
                      </div>
                      <div>
                        <span className="text-ink-subtle block">
                          Body Water
                        </span>
                        <span className="text-ink font-semibold">
                          {entry.water ? `${entry.water}%` : "—"}
                        </span>
                      </div>

                      {(entry.chest ||
                        entry.waist ||
                        entry.arms ||
                        entry.thighs) && (
                        <div className="col-span-2 sm:col-span-4 flex flex-wrap gap-3 text-ink-muted">
                          <span className="text-ink-subtle">Tape:</span>
                          {entry.chest && <span>Chest {entry.chest}cm</span>}
                          {entry.waist && <span>Waist {entry.waist}cm</span>}
                          {entry.arms && <span>Arms {entry.arms}cm</span>}
                          {entry.thighs && <span>Thighs {entry.thighs}cm</span>}
                        </div>
                      )}

                      {entry.notes && (
                        <div className="col-span-2 sm:col-span-4 text-ink-muted italic">
                          &ldquo;{entry.notes}&rdquo;
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </Card>
  );
}
