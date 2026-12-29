import { useState } from "react";
import { Dumbbell, ChevronRight, User, Droplets, Bell } from "lucide-react";
import useWorkoutStore from "../store/workoutStore";
import { Button } from "../components/ui";

const steps = [
  { id: "welcome", title: "Welcome to GymTracker" },
  { id: "profile", title: "Your Profile" },
  { id: "preferences", title: "Preferences" },
];

export default function Onboarding({ onComplete }) {
  const [step, setStep] = useState(0);
  const updateUserProfile = useWorkoutStore((s) => s.updateUserProfile);
  const completeOnboarding = useWorkoutStore((s) => s.completeOnboarding);
  const [form, setForm] = useState({
    name: "",
    weight: "",
    height: "",
    age: "",
  });
  const [prefs, setPrefs] = useState(() => ({
    reminders: useWorkoutStore.getState().remindersEnabled,
    sound: useWorkoutStore.getState().soundEnabled,
  }));

  const handleFinish = () => {
    const profile = {};
    if (form.name.trim()) profile.name = form.name.trim();
    for (const key of ["weight", "height", "age"]) {
      if (form[key]) profile[key] = Number(form[key]);
    }
    if (Object.keys(profile).length) updateUserProfile(profile);
    const store = useWorkoutStore.getState();
    if (prefs.reminders !== store.remindersEnabled) store.toggleReminders();
    if (prefs.sound !== store.soundEnabled) store.toggleSound();
    completeOnboarding();
    onComplete?.();
  };

  return (
    <div className="min-h-screen bg-base flex items-center justify-center p-5 sm:p-6">
      <div className="w-full max-w-sm rounded-3xl border border-border bg-surface-1 p-6 sm:p-7 space-y-7 shadow-[var(--shadow-card)]">
        {/* Progress indicator */}
        <div
          className="flex justify-center gap-2"
          aria-label={`Step ${step + 1} of ${steps.length}`}
        >
          {steps.map((_, i) => (
            <div
              key={i}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                i === step
                  ? "w-8 bg-brand"
                  : i < step
                    ? "w-4 bg-brand/50"
                    : "w-4 bg-surface-3"
              }`}
            />
          ))}
        </div>

        {/* Step 0: Welcome */}
        {step === 0 && (
          <div className="text-center space-y-6 animate-fadeIn">
            <div className="w-18 h-18 mx-auto rounded-[16px] bg-brand-fill text-brand-ink flex items-center justify-center">
              <Dumbbell size={32} strokeWidth={2.3} aria-hidden="true" />
            </div>
            <div>
              <p className="type-label text-brand-text mb-1.5">
                Strength &amp; Hypertrophy
              </p>
              <h1 className="type-display text-ink mb-2">
                Welcome to GymTracker
              </h1>
              <p className="text-sm text-ink-muted leading-relaxed">
                Track your training sessions, strength progression, and daily
                recovery in one focused log.
              </p>
            </div>
            <Button
              variant="primary"
              size="lg"
              fullWidth
              onClick={() => setStep(1)}
            >
              Get Started <ChevronRight size={16} strokeWidth={2.5} />
            </Button>
          </div>
        )}

        {/* Step 1: Profile */}
        {step === 1 && (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              setStep(2);
            }}
            className="space-y-6 animate-fadeIn"
          >
            <div className="text-center">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-surface-2 border border-border flex items-center justify-center mb-3">
                <User size={22} className="text-brand" aria-hidden="true" />
              </div>
              <h2 className="text-lg font-bold text-text">Your Profile</h2>
              <p className="text-xs text-text-muted mt-1">
                Personalize your targets and nutrition calculations
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label
                  htmlFor="onboarding-name"
                  className="text-[11px] font-semibold uppercase tracking-[0.06em] text-text-subtle mb-1 block text-start"
                >
                  Your Name
                </label>
                <input
                  id="onboarding-name"
                  type="text"
                  placeholder="Your Name"
                  aria-label="Your Name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full min-h-11 bg-surface-2 text-text rounded-xl px-4 py-3 border border-border focus:border-brand focus:outline-none transition-colors placeholder:text-text-subtle text-sm"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label
                    htmlFor="onboarding-weight"
                    className="text-[11px] text-text-muted mb-1 block text-start"
                  >
                    Weight (kg)
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    id="onboarding-weight"
                    min="0.1"
                    step="any"
                    placeholder="70"
                    value={form.weight}
                    onChange={(e) =>
                      setForm({ ...form, weight: e.target.value })
                    }
                    className="w-full min-h-11 bg-surface-2 text-text tabular-nums font-semibold rounded-xl px-3 py-2.5 border border-border focus:border-brand focus:outline-none transition-colors text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="onboarding-height"
                    className="text-[11px] text-text-muted mb-1 block text-start"
                  >
                    Height (cm)
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    id="onboarding-height"
                    min="0.1"
                    step="any"
                    placeholder="175"
                    value={form.height}
                    onChange={(e) =>
                      setForm({ ...form, height: e.target.value })
                    }
                    className="w-full min-h-11 bg-surface-2 text-text tabular-nums font-semibold rounded-xl px-3 py-2.5 border border-border focus:border-brand focus:outline-none transition-colors text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="onboarding-age"
                    className="text-[11px] text-text-muted mb-1 block text-start"
                  >
                    Age
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    id="onboarding-age"
                    min="1"
                    step="1"
                    placeholder="24"
                    value={form.age}
                    onChange={(e) => setForm({ ...form, age: e.target.value })}
                    className="w-full min-h-11 bg-surface-2 text-text tabular-nums font-semibold rounded-xl px-3 py-2.5 border border-border focus:border-brand focus:outline-none transition-colors text-sm"
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              <Button
                type="button"
                variant="secondary"
                className="flex-1"
                onClick={() => setStep(0)}
              >
                Back
              </Button>
              <Button type="submit" variant="primary" className="flex-[2]">
                Continue <ChevronRight size={14} strokeWidth={2.5} />
              </Button>
            </div>
          </form>
        )}

        {/* Step 2: Preferences */}
        {step === 2 && (
          <div className="space-y-6 animate-fadeIn">
            <div className="text-center">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-surface-2 border border-border flex items-center justify-center mb-3">
                <Bell size={22} className="text-warning" aria-hidden="true" />
              </div>
              <h2 className="text-lg font-bold text-text">Preferences</h2>
              <p className="text-xs text-text-muted mt-1">
                Set up your hydration and alert reminders
              </p>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                role="switch"
                aria-label="Water Reminders"
                aria-checked={prefs.reminders}
                onClick={() =>
                  setPrefs((p) => ({ ...p, reminders: !p.reminders }))
                }
                className={`w-full min-h-14 flex items-center justify-between p-4 rounded-xl border transition-colors ${
                  prefs.reminders
                    ? "bg-brand/10 border-brand/35"
                    : "bg-surface-2 border-border"
                }`}
              >
                <div className="flex items-center gap-3">
                  <Droplets
                    size={18}
                    className={
                      prefs.reminders ? "text-brand" : "text-text-subtle"
                    }
                    aria-hidden="true"
                  />
                  <div className="text-start">
                    <p className="text-sm font-semibold text-text">
                      Water Reminders
                    </p>
                    <p className="text-xs text-text-muted">
                      Stay hydrated throughout the day
                    </p>
                  </div>
                </div>
                <span
                  aria-hidden="true"
                  className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${
                    prefs.reminders ? "bg-brand" : "bg-surface-3"
                  }`}
                >
                  <span
                    className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                      prefs.reminders ? "start-[22px]" : "start-0.5"
                    }`}
                  />
                </span>
              </button>

              <button
                type="button"
                role="switch"
                aria-label="Notification Sounds"
                aria-checked={prefs.sound}
                onClick={() => setPrefs((p) => ({ ...p, sound: !p.sound }))}
                className={`w-full min-h-14 flex items-center justify-between p-4 rounded-xl border transition-colors ${
                  prefs.sound
                    ? "bg-brand/10 border-brand/35"
                    : "bg-surface-2 border-border"
                }`}
              >
                <div className="flex items-center gap-3">
                  <Bell
                    size={18}
                    className={prefs.sound ? "text-brand" : "text-text-subtle"}
                    aria-hidden="true"
                  />
                  <div className="text-start">
                    <p className="text-sm font-semibold text-text">
                      Notification Sounds
                    </p>
                    <p className="text-xs text-text-muted">
                      Play a chime for rest timers &amp; alerts
                    </p>
                  </div>
                </div>
                <span
                  aria-hidden="true"
                  className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${
                    prefs.sound ? "bg-brand" : "bg-surface-3"
                  }`}
                >
                  <span
                    className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                      prefs.sound ? "start-[22px]" : "start-0.5"
                    }`}
                  />
                </span>
              </button>
            </div>

            <div className="flex gap-2">
              <Button
                type="button"
                variant="secondary"
                className="flex-1"
                onClick={() => setStep(1)}
              >
                Back
              </Button>
              <Button
                type="button"
                variant="primary"
                className="flex-[2]"
                onClick={handleFinish}
              >
                Start Training
              </Button>
            </div>
          </div>
        )}

        {/* Skip link */}
        <button
          type="button"
          onClick={() => {
            completeOnboarding();
            onComplete?.();
          }}
          className="block mx-auto min-h-11 px-4 text-xs font-medium text-text-muted hover:text-text transition-colors"
        >
          Skip Setup →
        </button>
      </div>
    </div>
  );
}
