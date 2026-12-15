import { useState } from "react";
import {
  User,
  Activity,
  Sun,
  Moon,
  Monitor,
  Flame,
  Check,
  Scale,
  Languages,
  Info,
} from "lucide-react";
import useWorkoutStore from "../store/workoutStore";
import { calculateMacros } from "../store/nutritionSlice";
import ReminderSettings from "../components/ReminderSettings";
import ScheduleEditor from "../components/ScheduleEditor";
import AchievementsList from "../components/profile/AchievementsList";
import PersonalRecordsTab from "../components/profile/PersonalRecordsTab";
import DataManagement from "../components/profile/DataManagement";
import BodyMeasurementsTab from "../components/profile/BodyMeasurementsTab";
import ProgramSelector from "../components/ProgramSelector";
import { useSafeTabParam } from "../utils/navigationStack";
import { Button, Card, SegmentedControl } from "../components/ui";
import { useDirection, useWeightUnit } from "../utils/uiPreferences";

const PROFILE_TABS = ["overview", "inbody", "progress", "settings"];

export default function Profile() {
  const history = useWorkoutStore((s) => s.history);
  const exercises = useWorkoutStore((s) => s.exercises);
  const personalRecords = useWorkoutStore((s) => s.personalRecords);
  const userProfile = useWorkoutStore((s) => s.userProfile);
  const updateUserProfile = useWorkoutStore((s) => s.updateUserProfile);
  const updateNutritionTargets = useWorkoutStore(
    (s) => s.updateNutritionTargets,
  );
  const getWeeklyTrend = useWorkoutStore((s) => s.getWeeklyTrend);
  const getBMI = useWorkoutStore((s) => s.getBMI);
  const getSuggestedCalories = useWorkoutStore((s) => s.getSuggestedCalories);
  const theme = useWorkoutStore((s) => s.theme);
  const setTheme = useWorkoutStore((s) => s.setTheme);

  const [unit, setUnit] = useWeightUnit();
  const [dir, setDir] = useDirection();

  const [activeTab, setActiveTab] = useSafeTabParam(
    "tab",
    "overview",
    PROFILE_TABS,
  );
  const [appliedTargets, setAppliedTargets] = useState(false);

  const weeklyTrend = getWeeklyTrend() || [];
  const bmi = getBMI();
  const suggestedEnergy = getSuggestedCalories?.() || null;
  const suggestedMacros = suggestedEnergy ? calculateMacros(userProfile) : null;
  const maxTrend = Math.max(...weeklyTrend.map((w) => w.count), 1);

  const handleApplyTargets = () => {
    if (!suggestedMacros) return;
    updateNutritionTargets(suggestedMacros);
    setAppliedTargets(true);
    setTimeout(() => setAppliedTargets(false), 2000);
  };

  return (
    <div className="px-4 sm:px-5 lg:px-8 pt-5 pb-24 lg:pb-10 max-w-6xl mx-auto space-y-5">
      {/* ── Profile Header ── */}
      <div className="flex items-center gap-3.5">
        <div className="w-14 h-14 rounded-card bg-surface-1 border border-edge flex items-center justify-center text-xl font-extrabold text-brand shrink-0">
          {userProfile.name ? (
            userProfile.name.charAt(0).toUpperCase()
          ) : (
            <User size={24} className="text-ink-muted" aria-hidden="true" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <input
            type="text"
            value={userProfile.name || ""}
            onChange={(e) => updateUserProfile({ name: e.target.value })}
            placeholder="Your Name"
            aria-label="Your Name"
            className="type-title text-ink bg-transparent border-none outline-none placeholder:text-ink-subtle w-full"
          />
          <p className="type-caption text-ink-muted tabular-nums mt-0.5">
            {(history || []).length} workouts ·{" "}
            {Object.keys(personalRecords || {}).length} PRs
          </p>
        </div>
      </div>

      {/* ── 4-Tab Segmented Switcher ── */}
      <div className="grid grid-cols-4 bg-surface-1 p-1 rounded-input border border-edge gap-1">
        {[
          { id: "overview", label: "Overview" },
          { id: "inbody", label: "InBody" },
          { id: "progress", label: "Progress" },
          { id: "settings", label: "Settings" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            aria-pressed={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`min-h-11 text-xs font-bold rounded-lg transition-colors ${
              activeTab === tab.id
                ? "bg-brand text-brand-ink"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── Tab Contents ── */}
      <div>
        {/* OVERVIEW TAB */}
        {activeTab === "overview" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start animate-fadeIn">
            <Card padding="md" className="lg:col-span-7 space-y-4">
              <h2 className="type-section text-ink">Your Stats</h2>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label
                    htmlFor="profile-weight"
                    className="type-caption text-ink-muted mb-1 block font-semibold"
                  >
                    Weight (kg)
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    id="profile-weight"
                    min="0"
                    step="any"
                    value={userProfile.weight || ""}
                    onChange={(e) =>
                      updateUserProfile({ weight: Number(e.target.value) })
                    }
                    placeholder="0"
                    className="min-h-11 w-full bg-surface-2 text-ink font-bold tabular-nums rounded-input px-3 border border-edge-strong"
                  />
                </div>
                <div>
                  <label
                    htmlFor="profile-height"
                    className="type-caption text-ink-muted mb-1 block font-semibold"
                  >
                    Height (cm)
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    id="profile-height"
                    min="0"
                    step="any"
                    value={userProfile.height || ""}
                    onChange={(e) =>
                      updateUserProfile({ height: Number(e.target.value) })
                    }
                    placeholder="0"
                    className="min-h-11 w-full bg-surface-2 text-ink font-bold tabular-nums rounded-input px-3 border border-edge-strong"
                  />
                </div>
                <div>
                  <label
                    htmlFor="profile-age"
                    className="type-caption text-ink-muted mb-1 block font-semibold"
                  >
                    Age
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    id="profile-age"
                    min="0"
                    step="1"
                    value={userProfile.age || ""}
                    onChange={(e) =>
                      updateUserProfile({ age: Number(e.target.value) })
                    }
                    placeholder="24"
                    className="min-h-11 w-full bg-surface-2 text-ink font-bold tabular-nums rounded-input px-3 border border-edge-strong"
                  />
                </div>
              </div>

              {bmi && (
                <div className="flex items-center justify-between bg-surface-2 rounded-input p-3.5 border border-edge">
                  <div>
                    <p className="type-label text-ink-subtle">BMI</p>
                    <p
                      className={`text-xl font-extrabold tabular-nums ${bmi.color}`}
                    >
                      {bmi.value}
                    </p>
                  </div>
                  <span className={`text-xs font-bold ${bmi.color}`}>
                    {bmi.category}
                  </span>
                </div>
              )}

              {suggestedEnergy && suggestedMacros && (
                <div className="bg-surface-2 rounded-input p-3.5 border border-edge space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Flame
                        size={15}
                        className="text-warning"
                        aria-hidden="true"
                      />
                      <h3 className="text-xs font-bold text-ink">
                        Daily Energy &amp; Suggested Macros
                      </h3>
                    </div>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={handleApplyTargets}
                    >
                      {appliedTargets ? (
                        <>
                          <Check size={13} aria-hidden="true" /> Applied
                        </>
                      ) : (
                        "Apply targets"
                      )}
                    </Button>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-input bg-surface-1 border border-edge py-2 px-1.5">
                      <p className="text-[11px] text-ink-muted">BMR</p>
                      <p className="text-xs font-bold tabular-nums text-ink mt-0.5">
                        {suggestedEnergy.bmr} kcal
                      </p>
                    </div>
                    <div className="rounded-input bg-surface-1 border border-edge py-2 px-1.5">
                      <p className="text-[11px] text-ink-muted">Maintenance</p>
                      <p className="text-xs font-bold tabular-nums text-ink mt-0.5">
                        {suggestedEnergy.tdee} kcal
                      </p>
                    </div>
                    <div className="rounded-input bg-surface-1 border border-edge py-2 px-1.5">
                      <p className="text-[11px] text-ink-muted">Lean Bulk</p>
                      <p className="text-xs font-bold tabular-nums text-brand mt-0.5">
                        {suggestedEnergy.surplus} kcal
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-ink-muted tabular-nums">
                    Suggested split: {suggestedMacros.protein}g P ·{" "}
                    {suggestedMacros.carbs}g C · {suggestedMacros.fat}g F
                  </p>
                </div>
              )}
            </Card>

            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
              <Card padding="md" className="space-y-3">
                <h2 className="type-section text-ink flex items-center gap-2">
                  <Activity
                    size={15}
                    className="text-brand"
                    aria-hidden="true"
                  />
                  Weekly Trend
                </h2>
                <div className="flex items-end justify-between gap-2 h-24">
                  {weeklyTrend.map((week, i) => (
                    <div
                      key={i}
                      className="flex-1 flex flex-col items-center gap-1"
                    >
                      <div
                        className="w-full flex items-end justify-center"
                        style={{ height: "72px" }}
                      >
                        <div
                          className={`w-full max-w-[28px] rounded-t-md transition-all duration-250 ${
                            week.count > 0 ? "bg-brand" : "bg-surface-3"
                          }`}
                          style={{
                            height: `${Math.max(4, (week.count / maxTrend) * 72)}px`,
                          }}
                        />
                      </div>
                      <span className="text-[11px] text-ink-muted font-medium">
                        {week.label}
                      </span>
                      {week.count > 0 && (
                        <span className="text-[11px] text-brand tabular-nums font-bold">
                          {week.count}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </Card>

              <Card padding="md" className="space-y-3">
                <h2 className="type-section text-ink">Training Summary</h2>
                <div className="grid grid-cols-2 gap-3 text-center">
                  <div className="rounded-input bg-surface-2 border border-edge py-3 px-2">
                    <p className="text-2xl font-extrabold tabular-nums text-ink">
                      {history.length}
                    </p>
                    <p className="type-label text-ink-muted mt-1">
                      Total Sessions
                    </p>
                  </div>
                  <div className="rounded-input bg-surface-2 border border-edge py-3 px-2">
                    <p className="text-2xl font-extrabold tabular-nums text-brand">
                      {(history || []).reduce(
                        (acc, s) =>
                          acc +
                          (s.exercises || []).reduce(
                            (a, e) => a + (e.sets || []).length,
                            0,
                          ),
                        0,
                      )}
                    </p>
                    <p className="type-label text-ink-muted mt-1">Total Sets</p>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        )}

        {/* INBODY TAB */}
        {activeTab === "inbody" && (
          <div className="space-y-4 animate-fadeIn">
            <BodyMeasurementsTab />
          </div>
        )}

        {/* PROGRESS TAB */}
        {activeTab === "progress" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start animate-fadeIn">
            <div className="lg:col-span-6">
              <ScheduleEditor />
            </div>
            <div className="lg:col-span-6 space-y-4">
              <PersonalRecordsTab />
              <AchievementsList />
            </div>
          </div>
        )}

        {/* SETTINGS TAB */}
        {activeTab === "settings" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start animate-fadeIn">
            <div className="space-y-4">
              {/* Preferences: Theme, Units, Direction */}
              <Card padding="md" className="space-y-4">
                <h2 className="type-section text-ink">Display &amp; Units</h2>

                <div className="space-y-1.5">
                  <p className="type-caption text-ink-muted font-semibold">
                    Theme
                  </p>
                  <SegmentedControl
                    label="Theme mode"
                    value={theme || "dark"}
                    onChange={(next) => setTheme(next)}
                    fullWidth
                    options={[
                      { value: "dark", label: "Dark", icon: Moon },
                      { value: "light", label: "Light", icon: Sun },
                      { value: "system", label: "System", icon: Monitor },
                    ]}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="space-y-1.5">
                    <p className="type-caption text-ink-muted font-semibold flex items-center gap-1.5">
                      <Scale size={13} aria-hidden="true" /> Weight Units
                    </p>
                    <SegmentedControl
                      label="Weight display units"
                      value={unit}
                      onChange={setUnit}
                      size="sm"
                      fullWidth
                      options={[
                        { value: "kg", label: "kg" },
                        { value: "lb", label: "lb" },
                      ]}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <p className="type-caption text-ink-muted font-semibold flex items-center gap-1.5">
                      <Languages size={13} aria-hidden="true" /> Layout Direction
                    </p>
                    <SegmentedControl
                      label="Text direction"
                      value={dir}
                      onChange={setDir}
                      size="sm"
                      fullWidth
                      options={[
                        { value: "ltr", label: "LTR (EN)" },
                        { value: "rtl", label: "RTL (AR)" },
                      ]}
                    />
                  </div>
                </div>
              </Card>

              <Card padding="md">
                <ProgramSelector />
              </Card>
            </div>

            <div className="space-y-4">
              <ReminderSettings />
              <DataManagement />

              {/* About Card */}
              <Card padding="md" className="space-y-2">
                <h2 className="type-section text-ink flex items-center gap-2">
                  <Info size={16} className="text-brand" aria-hidden="true" />
                  About GymTracker
                </h2>
                <p className="type-caption text-ink-muted leading-relaxed">
                  Offline-first strength &amp; hypertrophy log with{" "}
                  <strong className="text-ink tabular-nums">
                    {(exercises || []).length}
                  </strong>{" "}
                  biomechanically classified exercises. All workouts, PRs, and
                  body stats are stored privately on your device.
                </p>
              </Card>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
