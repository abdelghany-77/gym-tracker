import { useState } from "react";
import {
  User,
  Sun,
  Moon,
  Monitor,
  Flame,
  Check,
  Scale,
  Languages,
  Apple,
} from "lucide-react";
import useWorkoutStore from "../store/workoutStore";
import { calculateMacros } from "../store/nutritionSlice";
import ReminderSettings from "../components/ReminderSettings";
import ScheduleEditor from "../components/ScheduleEditor";
import AchievementsList from "../components/profile/AchievementsList";
import PersonalRecordsTab from "../components/profile/PersonalRecordsTab";
import DataManagement from "../components/profile/DataManagement";
import OfflineExercisesCard from "../components/profile/OfflineExercisesCard";
import BodyMeasurementsTab from "../components/profile/BodyMeasurementsTab";
import GymMembershipCard from "../components/profile/GymMembershipCard";
import ProgramSelector from "../components/ProgramSelector";
import { useSafeTabParam } from "../utils/navigationStack";
import { Button, Card, SegmentedControl } from "../components/ui";
import { useDirection, useWeightUnit } from "../utils/uiPreferences";

const PROFILE_TABS = ["overview", "inbody", "progress", "settings"];

export default function Profile() {
  const history = useWorkoutStore((s) => s.history);
  const personalRecords = useWorkoutStore((s) => s.personalRecords);
  const userProfile = useWorkoutStore((s) => s.userProfile);
  const updateUserProfile = useWorkoutStore((s) => s.updateUserProfile);
  const updateNutritionTargets = useWorkoutStore(
    (s) => s.updateNutritionTargets,
  );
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

  const bmi = getBMI();
  const suggestedEnergy = getSuggestedCalories?.() || null;
  const suggestedMacros = suggestedEnergy ? calculateMacros(userProfile) : null;

  const handleApplyTargets = () => {
    if (!suggestedMacros) return;
    updateNutritionTargets(suggestedMacros);
    setAppliedTargets(true);
    setTimeout(() => setAppliedTargets(false), 2000);
  };

  return (
    <div className="px-4 sm:px-5 lg:px-8 pt-4 sm:pt-5 pb-10 max-w-5xl mx-auto space-y-4">
      {/* ── Athlete Profile Header ── */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="w-12 h-12 rounded-[14px] bg-brand-soft border border-brand-border flex items-center justify-center font-display text-2xl font-extrabold text-brand-text shrink-0">
            {userProfile.name ? (
              userProfile.name.charAt(0).toUpperCase()
            ) : (
              <User size={20} className="text-brand-text" aria-hidden="true" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <input
              type="text"
              value={userProfile.name || ""}
              onChange={(e) => updateUserProfile({ name: e.target.value })}
              placeholder="Your Name"
              aria-label="Your Name"
              className="font-display text-[26px] font-extrabold tracking-tight text-ink bg-transparent border-none outline-none placeholder:text-ink-subtle w-full leading-none"
            />
            <p className="font-mono-num text-xs text-ink-muted mt-1">
              {(history || []).length} workouts ·{" "}
              {Object.keys(personalRecords || {}).length} PRs
            </p>
          </div>
        </div>

        <a
          href="#/nutrition"
          className="inline-flex items-center gap-1.5 min-h-10 px-3 rounded-[11px] border border-edge bg-surface-1 hover:bg-surface-2 text-xs font-semibold text-ink transition-colors shrink-0"
        >
          <Apple size={14} className="text-brand-text" aria-hidden="true" />
          <span>Nutrition</span>
        </a>
      </div>

      {/* ── 4-Tab Segmented Switcher ── */}
      <div className="grid grid-cols-4 bg-surface-2 p-1 rounded-[12px] border border-edge gap-1">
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
            className={`min-h-10 text-xs font-bold rounded-[9px] transition-colors ${
              activeTab === tab.id
                ? "bg-brand-fill text-brand-ink"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── Tab Contents ── */}
      <div>
        {/* OVERVIEW TAB — Focused biometrics & macro calculator without duplicate charts */}
        {activeTab === "overview" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start animate-fadeIn">
            <Card padding="sm" className="lg:col-span-6 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-ink">Your Stats</h2>
                {bmi && (
                  <div className="inline-flex items-center gap-1.5 text-xs tabular-nums">
                    <span className="text-ink-subtle font-semibold uppercase tracking-[0.06em] text-[10px]">
                      BMI
                    </span>
                    <span className={`font-extrabold ${bmi.color}`}>
                      {bmi.value}
                    </span>
                    <span className={`text-[11px] font-semibold ${bmi.color}`}>
                      · {bmi.category}
                    </span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label
                    htmlFor="profile-weight"
                    className="text-[11px] text-ink-muted mb-1 block font-semibold"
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
                    className="min-h-10 w-full bg-surface-2 text-ink text-sm font-bold tabular-nums rounded-input px-2.5 border border-edge-strong focus:border-brand focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="profile-height"
                    className="text-[11px] text-ink-muted mb-1 block font-semibold"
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
                    className="min-h-10 w-full bg-surface-2 text-ink text-sm font-bold tabular-nums rounded-input px-2.5 border border-edge-strong focus:border-brand focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="profile-age"
                    className="text-[11px] text-ink-muted mb-1 block font-semibold"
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
                    className="min-h-10 w-full bg-surface-2 text-ink text-sm font-bold tabular-nums rounded-input px-2.5 border border-edge-strong focus:border-brand focus:outline-none"
                  />
                </div>
              </div>
            </Card>

            {suggestedEnergy && suggestedMacros && (
              <Card padding="sm" className="lg:col-span-6 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Flame
                      size={14}
                      className="text-warning shrink-0"
                      aria-hidden="true"
                    />
                    <h3 className="text-xs font-bold text-ink truncate">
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

                <div className="grid grid-cols-3 divide-x divide-edge rounded-input bg-surface-2 border border-edge py-2 text-center tabular-nums">
                  <div className="px-1.5">
                    <p className="text-[10px] text-ink-muted font-medium">BMR</p>
                    <p className="text-xs font-extrabold text-ink mt-0.5">
                      {suggestedEnergy.bmr} kcal
                    </p>
                  </div>
                  <div className="px-1.5">
                    <p className="text-[10px] text-ink-muted font-medium">
                      Maintenance
                    </p>
                    <p className="text-xs font-extrabold text-ink mt-0.5">
                      {suggestedEnergy.tdee} kcal
                    </p>
                  </div>
                  <div className="px-1.5">
                    <p className="text-[10px] text-ink-muted font-medium">
                      Lean Bulk
                    </p>
                    <p className="text-xs font-extrabold text-brand mt-0.5">
                      {suggestedEnergy.surplus} kcal
                    </p>
                  </div>
                </div>

                <p className="text-xs text-ink-muted tabular-nums">
                  Suggested split:{" "}
                  <strong className="text-ink">{suggestedMacros.protein}g P</strong>{" "}
                  · <strong className="text-ink">{suggestedMacros.carbs}g C</strong>{" "}
                  · <strong className="text-ink">{suggestedMacros.fat}g F</strong>
                </p>
              </Card>
            )}

            <GymMembershipCard className="lg:col-span-6" />
          </div>
        )}

        {/* INBODY TAB */}
        {activeTab === "inbody" && (
          <div className="animate-fadeIn">
            <BodyMeasurementsTab />
          </div>
        )}

        {/* PROGRESS TAB */}
        {activeTab === "progress" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start animate-fadeIn">
            <div className="lg:col-span-6 space-y-3.5">
              <PersonalRecordsTab />
              <AchievementsList />
            </div>
            <div className="lg:col-span-6">
              <ScheduleEditor />
            </div>
          </div>
        )}

        {/* SETTINGS TAB */}
        {activeTab === "settings" && (
          <div className="space-y-3.5 animate-fadeIn">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 items-start">
              <div className="space-y-3.5">
                {/* Preferences: Theme, Units, Direction */}
                <Card padding="sm" className="p-4 space-y-3">
                  <h2 className="text-sm font-bold text-ink">
                    Display &amp; Units
                  </h2>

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

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <p className="text-[11px] text-ink-muted font-semibold flex items-center gap-1">
                        <Scale size={12} aria-hidden="true" /> Weight Units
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

                    <div className="space-y-1">
                      <p className="text-[11px] text-ink-muted font-semibold flex items-center gap-1">
                        <Languages size={12} aria-hidden="true" /> Direction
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

                <Card padding="sm" className="p-4">
                  <ProgramSelector />
                </Card>
              </div>

              <div className="space-y-3.5">
                <OfflineExercisesCard />
                <ReminderSettings />
                <DataManagement />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
