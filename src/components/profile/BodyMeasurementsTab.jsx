import { useState } from "react";
import {
  Activity,
  Plus,
  Trash2,
  Calendar,
  Scale,
  ChevronDown,
  ChevronUp,
  Zap,
  Sparkles,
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
    "min-h-11 w-full bg-surface-1 text-text tabular-nums rounded-xl px-2.5 py-2 text-xs font-semibold border border-border focus:border-brand focus:outline-none";

  return (
    <Card className="p-5 space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-text flex items-center gap-2">
            <Activity size={16} className="text-brand shrink-0" />
            <span>InBody &amp; Body Composition</span>
          </h2>
          <p className="text-xs text-text-muted mt-0.5">
            Track height, age, weight &amp; InBody scan metrics
          </p>
        </div>
        <Button
          variant={showForm ? "secondary" : "primary"}
          size="sm"
          onClick={() => (showForm ? setShowForm(false) : handleOpenForm())}
          className="self-start sm:self-auto"
        >
          <Plus size={14} className="shrink-0" />
          {showForm ? "Cancel" : "New InBody Scan"}
        </Button>
      </div>

      {/* Add Entry Form */}
      {showForm && (
        <div className="bg-surface-2 rounded-2xl p-4 border border-border space-y-4 animate-fadeIn">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
            <span className="text-xs font-bold text-brand flex items-center gap-1.5">
              <Sparkles size={14} /> Record InBody Test Data
            </span>
            <div className="flex items-center gap-2">
              <Calendar size={14} className="text-text-subtle" />
              <input
                type="date"
                aria-label="Scan date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="min-h-10 bg-surface-1 text-xs text-text rounded-xl px-2.5 py-1 border border-border focus:outline-none focus:border-brand"
              />
            </div>
          </div>

          {/* Core Attributes */}
          <div className="space-y-2">
            <p className="text-[11px] font-semibold text-text-subtle uppercase tracking-[0.06em]">
              Personal Attributes
            </p>
            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="text-xs text-text-muted block mb-1">
                  Height (cm)
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  placeholder="175"
                  value={form.height}
                  onChange={(e) => setForm({ ...form, height: e.target.value })}
                  className={fieldCls}
                />
              </div>
              <div>
                <label className="text-xs text-text-muted block mb-1">
                  Age (yrs)
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  placeholder="24"
                  value={form.age}
                  onChange={(e) => setForm({ ...form, age: e.target.value })}
                  className={fieldCls}
                />
              </div>
              <div>
                <label className="text-xs text-text-muted block mb-1">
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
            </div>
          </div>

          {/* InBody Metrics */}
          <div className="space-y-2">
            <p className="text-[11px] font-semibold text-text-subtle uppercase tracking-[0.06em]">
              InBody Composition Analysis
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="text-xs text-text-muted mb-1 block">
                  Muscle Mass (kg)
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  placeholder="e.g. 34.5"
                  value={form.skeletalMuscleMass}
                  onChange={(e) =>
                    setForm({ ...form, skeletalMuscleMass: e.target.value })
                  }
                  className={fieldCls}
                />
              </div>
              <div>
                <label className="text-xs text-text-muted mb-1 block">
                  Body Fat (%)
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  placeholder="e.g. 15.0"
                  value={form.bodyFat}
                  onChange={(e) => handleBodyFatChange(e.target.value)}
                  className={fieldCls}
                />
              </div>
              <div>
                <label className="text-xs text-text-muted mb-1 block">
                  Body Fat Mass (kg)
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  placeholder="e.g. 10.5"
                  value={form.bodyFatMass}
                  onChange={(e) =>
                    setForm({ ...form, bodyFatMass: e.target.value })
                  }
                  className={fieldCls}
                />
              </div>
              <div>
                <label className="text-xs text-text-muted mb-1 block">
                  Visceral Fat (1–20)
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  placeholder="e.g. 4"
                  value={form.visceralFat}
                  onChange={(e) =>
                    setForm({ ...form, visceralFat: e.target.value })
                  }
                  className={fieldCls}
                />
              </div>
              <div>
                <label className="text-xs text-text-muted mb-1 block">
                  Body Water (%)
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  placeholder="e.g. 60.0"
                  value={form.water}
                  onChange={(e) => setForm({ ...form, water: e.target.value })}
                  className={fieldCls}
                />
              </div>
              <div>
                <label className="text-xs text-text-muted mb-1 block">
                  BMR (kcal)
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  placeholder="e.g. 1700"
                  value={form.bmr}
                  onChange={(e) => setForm({ ...form, bmr: e.target.value })}
                  className={fieldCls}
                />
              </div>
            </div>
          </div>

          {/* Tape Circumferences */}
          <div className="space-y-2 pt-2 border-t border-border">
            <p className="text-[11px] font-semibold text-text-subtle uppercase tracking-[0.06em]">
              Tape Circumferences (cm) &amp; Notes
            </p>
            <div className="grid grid-cols-4 gap-2">
              {["chest", "waist", "arms", "thighs"].map((key) => (
                <div key={key}>
                  <label className="text-[11px] text-text-muted block capitalize mb-1">
                    {key}
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    placeholder="—"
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
              placeholder="Scan Notes (e.g. Fasting scan in morning)"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="min-h-11 w-full bg-surface-1 text-text rounded-xl px-3 py-2 text-xs border border-border focus:outline-none focus:border-brand placeholder:text-text-subtle"
            />
          </div>

          <div className="pt-1 flex flex-col gap-3">
            <label className="flex items-center gap-2.5 cursor-pointer min-h-10">
              <input
                type="checkbox"
                checked={syncProfile}
                onChange={(e) => setSyncProfile(e.target.checked)}
                className="w-4 h-4 rounded accent-[var(--color-brand)]"
              />
              <span className="text-xs text-text-muted">
                Update Height, Age, and Weight in Profile
              </span>
            </label>

            <Button variant="primary" fullWidth onClick={handleSave}>
              <Zap size={15} /> Save InBody Measurement
            </Button>
          </div>
        </div>
      )}

      {/* Latest InBody Summary */}
      {latestEntry ? (
        <div className="bg-surface-2 rounded-2xl p-4 border border-border space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Scale size={16} className="text-brand" />
              <span className="text-xs font-bold text-text">
                Latest InBody Summary
              </span>
            </div>
            <span className="text-xs text-text-subtle tabular-nums font-medium">
              {latestEntry.date}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 tabular-nums">
            <div className="bg-surface-1 p-3 rounded-xl border border-border text-center">
              <p className="text-[10px] text-text-subtle uppercase font-semibold tracking-[0.06em]">
                Height
              </p>
              <p className="text-base font-extrabold text-text mt-0.5">
                {latestEntry.height ? `${latestEntry.height} cm` : "—"}
              </p>
            </div>
            <div className="bg-surface-1 p-3 rounded-xl border border-border text-center">
              <p className="text-[10px] text-text-subtle uppercase font-semibold tracking-[0.06em]">
                Age
              </p>
              <p className="text-base font-extrabold text-text mt-0.5">
                {latestEntry.age ? `${latestEntry.age} yrs` : "—"}
              </p>
            </div>
            <div className="bg-surface-1 p-3 rounded-xl border border-border text-center">
              <p className="text-[10px] text-text-subtle uppercase font-semibold tracking-[0.06em]">
                Weight
              </p>
              <p className="text-base font-extrabold text-brand mt-0.5">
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
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 tabular-nums">
            <div className="bg-surface-1 p-3 rounded-xl border border-border">
              <p className="text-[11px] text-text-muted font-medium">
                Muscle Mass
              </p>
              <p className="text-sm font-extrabold text-info mt-0.5">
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

            <div className="bg-surface-1 p-3 rounded-xl border border-border">
              <p className="text-[11px] text-text-muted font-medium">
                Body Fat %
              </p>
              <p className="text-sm font-extrabold text-warning mt-0.5">
                {latestEntry.bodyFat ? `${latestEntry.bodyFat}%` : "—"}
              </p>
              {bodyFatStatus && (
                <p className="text-[11px] font-medium text-text-subtle">
                  {bodyFatStatus.category}
                </p>
              )}
            </div>

            <div className="bg-surface-1 p-3 rounded-xl border border-border">
              <p className="text-[11px] text-text-muted font-medium">
                Visceral Fat
              </p>
              <p className="text-sm font-extrabold text-text mt-0.5">
                {latestEntry.visceralFat != null
                  ? latestEntry.visceralFat
                  : "—"}
              </p>
              {visceralStatus && (
                <p className="text-[11px] font-medium text-text-subtle">
                  {visceralStatus.category}
                </p>
              )}
            </div>

            <div className="bg-surface-1 p-3 rounded-xl border border-border">
              <p className="text-[11px] text-text-muted font-medium">BMR</p>
              <p className="text-sm font-extrabold text-brand mt-0.5">
                {latestEntry.bmr ? `${latestEntry.bmr} kcal` : "—"}
              </p>
              {latestBmi && (
                <p className="text-[11px] font-medium text-text-subtle">
                  BMI: {latestBmi.value}
                </p>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="text-center py-8 bg-surface-2 rounded-2xl border border-dashed border-border">
          <Activity
            size={26}
            className="mx-auto text-text-subtle mb-2"
            aria-hidden="true"
          />
          <p className="text-xs text-text font-semibold">
            No InBody measurements logged yet
          </p>
          <p className="text-xs text-text-muted mt-1 px-4">
            Tap &ldquo;New InBody Scan&rdquo; above to log your height, weight,
            and body composition.
          </p>
        </div>
      )}

      {/* Scan History Log */}
      {sortedEntries.length > 0 && (
        <div className="space-y-2.5 pt-2 border-t border-border">
          <h3 className="text-xs font-bold text-text-subtle uppercase tracking-[0.06em]">
            InBody History Log ({sortedEntries.length})
          </h3>
          <div className="space-y-2">
            {sortedEntries.map((entry) => {
              const isExpanded = expandedId === entry.id;
              const entryBmi = calculateBMI(entry.weight, entry.height);

              return (
                <div
                  key={entry.id}
                  className="bg-surface-2 rounded-xl p-3 border border-border hover:border-border-strong transition-colors text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2.5 tabular-nums min-w-0">
                      <span className="text-text-subtle font-medium">
                        {entry.date}
                      </span>
                      {entry.weight && (
                        <span className="font-bold text-text">
                          {entry.weight} kg
                        </span>
                      )}
                      {entry.height && (
                        <span className="text-text-muted">
                          ({entry.height} cm)
                        </span>
                      )}
                      {entry.age && (
                        <span className="text-text-subtle">
                          {entry.age} yrs
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 tabular-nums">
                      {entry.skeletalMuscleMass && (
                        <span className="text-info font-semibold hidden sm:inline me-1">
                          SMM: {entry.skeletalMuscleMass}kg
                        </span>
                      )}
                      {entry.bodyFat && (
                        <span className="text-warning font-semibold me-1">
                          {entry.bodyFat}% BF
                        </span>
                      )}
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
                          <ChevronUp size={15} />
                        ) : (
                          <ChevronDown size={15} />
                        )}
                      </IconButton>
                      <IconButton
                        size="sm"
                        variant="ghost"
                        onClick={() => deleteMeasurement(entry.id)}
                        aria-label="Delete scan"
                        className="text-text-subtle hover:text-danger hover:bg-danger/10"
                      >
                        <Trash2 size={14} />
                      </IconButton>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="mt-3 pt-3 border-t border-border grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs animate-fadeIn tabular-nums">
                      <div>
                        <span className="text-text-subtle block">
                          Height &amp; Age:
                        </span>
                        <span className="text-text font-medium">
                          {entry.height ? `${entry.height} cm` : "N/A"} ·{" "}
                          {entry.age ? `${entry.age} yrs` : "N/A"}
                        </span>
                      </div>
                      <div>
                        <span className="text-text-subtle block">Fat Mass:</span>
                        <span className="text-text font-medium">
                          {entry.bodyFatMass ? `${entry.bodyFatMass} kg` : "N/A"}
                        </span>
                      </div>
                      <div>
                        <span className="text-text-subtle block">
                          Visceral Fat:
                        </span>
                        <span className="text-text font-medium">
                          {entry.visceralFat != null
                            ? `Level ${entry.visceralFat}`
                            : "N/A"}
                        </span>
                      </div>
                      <div>
                        <span className="text-text-subtle block">
                          BMR &amp; BMI:
                        </span>
                        <span className="text-text font-medium">
                          {entry.bmr ? `${entry.bmr} kcal` : "N/A"}{" "}
                          {entryBmi ? `(BMI ${entryBmi.value})` : ""}
                        </span>
                      </div>

                      {(entry.chest ||
                        entry.waist ||
                        entry.arms ||
                        entry.thighs) && (
                        <div className="col-span-2 sm:col-span-4 pt-1 flex flex-wrap gap-3 text-text-muted">
                          <span className="text-text-subtle">Tape:</span>
                          {entry.chest && <span>Chest: {entry.chest}cm</span>}
                          {entry.waist && <span>Waist: {entry.waist}cm</span>}
                          {entry.arms && <span>Arms: {entry.arms}cm</span>}
                          {entry.thighs && (
                            <span>Thighs: {entry.thighs}cm</span>
                          )}
                        </div>
                      )}

                      {entry.notes && (
                        <div className="col-span-2 sm:col-span-4 text-text-muted italic">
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
