import { useState } from "react";
import {
  Bell,
  BellOff,
  Droplets,
  Clock,
  BellRing,
  Volume2,
  VolumeX,
  Send,
  CheckCircle2,
} from "lucide-react";
import useWorkoutStore from "../store/workoutStore";
import { todayKey } from "../store/helpers";
import {
  requestNotificationPermission as requestPermission,
  getBackgroundCapability,
  scheduleDelayedNotification,
  syncBackgroundReminders,
} from "../utils/notificationService";
import PWAInstallButton from "./PWAInstallButton";
import { Button, Card } from "./ui";

const HYDRATION_PRESETS = [0, 10, 15, 20, 30];

export default function ReminderSettings() {
  const remindersEnabled = useWorkoutStore((s) => s.remindersEnabled);
  const toggleReminders = useWorkoutStore((s) => s.toggleReminders);
  const soundEnabled = useWorkoutStore((s) => s.soundEnabled);
  const toggleSound = useWorkoutStore((s) => s.toggleSound);
  const waterIntervalMinutes = useWorkoutStore((s) => s.waterIntervalMinutes);
  const setWaterInterval = useWorkoutStore((s) => s.setWaterInterval);
  const hydrationIntervalMinutes = useWorkoutStore(
    (s) => s.hydrationIntervalMinutes,
  );
  const setHydrationInterval = useWorkoutStore((s) => s.setHydrationInterval);
  const notificationsGranted = useWorkoutStore((s) => s.notificationsGranted);
  const setNotificationsGranted = useWorkoutStore(
    (s) => s.setNotificationsGranted,
  );

  const [permissionError, setPermissionError] = useState("");
  const [requestingPermission, setRequestingPermission] = useState(false);
  const [customHydration, setCustomHydration] = useState("");
  const [testScheduled, setTestScheduled] = useState(false);

  const capability = getBackgroundCapability();

  const requestNotificationPermission = async () => {
    setPermissionError("");
    setRequestingPermission(true);
    try {
      const perm = await requestPermission();
      const granted = perm === "granted";
      setNotificationsGranted(granted);
      if (granted) {
        const state = useWorkoutStore.getState();
        void syncBackgroundReminders({
          enabled: Boolean(state.remindersEnabled),
          waterIntervalMinutes: state.waterIntervalMinutes,
          waterCount: state.dailyChecklist?.water || 0,
          waterGoal: state.getWaterGoal(),
          vitaminDone: Boolean(state.dailyChecklist?.vitamin),
          lastWaterReminderTime: state.lastWaterReminderTime,
          lastVitaminReminderDate: state.lastVitaminReminderDate,
          today: todayKey(),
          weeklySchedule: state.weeklySchedule,
          programs: state.programs,
        });
      } else if (perm === "denied") {
        setPermissionError(
          "Notifications are blocked. Enable them in your device or browser settings.",
        );
      }
    } catch {
      setNotificationsGranted(false);
      setPermissionError(
        "Could not enable notifications. Try again in your device or browser settings.",
      );
    } finally {
      setRequestingPermission(false);
    }
  };

  const handleScheduleTestNotification = async () => {
    if (!notificationsGranted) {
      await requestNotificationPermission();
      if (!useWorkoutStore.getState().notificationsGranted) return;
    }
    const ok = await scheduleDelayedNotification({
      title: "GymTracker Background Check",
      body: "Background notifications are working even while the app is minimized or closed.",
      delayMs: 5000,
      tag: "gym-test-alert",
      url: "#/",
    });
    if (ok) {
      setTestScheduled(true);
      setTimeout(() => setTestScheduled(false), 6000);
    }
  };

  return (
    <Card className="p-5 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-bold text-text flex items-center gap-2">
          <BellRing size={16} className="text-warning" aria-hidden="true" />
          Reminders &amp; Background Alerts
        </h2>
        <button
          type="button"
          onClick={toggleReminders}
          className={`relative w-12 h-7 rounded-full transition-colors duration-200 shrink-0 ${
            remindersEnabled ? "bg-brand" : "bg-surface-3"
          }`}
          aria-label="Toggle reminders"
          role="switch"
          aria-checked={remindersEnabled}
        >
          <span
            aria-hidden="true"
            className={`absolute top-1 w-5 h-5 rounded-full bg-white shadow-sm transition-all duration-200 ${
              remindersEnabled ? "start-[24px]" : "start-1"
            }`}
          />
        </button>
      </div>

      {remindersEnabled && (
        <>
          <div className="rounded-xl bg-surface-2 border border-border p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                {notificationsGranted ? (
                  <Bell size={16} className="text-brand shrink-0" />
                ) : (
                  <BellOff size={16} className="text-text-subtle shrink-0" />
                )}
                <div className="min-w-0">
                  <p className="text-xs text-text font-semibold">
                    Push Notifications
                  </p>
                  <p className="text-xs text-text-muted leading-snug mt-0.5">
                    {notificationsGranted
                      ? capability.label
                      : "Allow OS alarms for water, vitamins, rest timers & workout days"}
                  </p>
                </div>
              </div>
              {!notificationsGranted ? (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={requestNotificationPermission}
                  loading={requestingPermission}
                >
                  {requestingPermission ? "Enabling…" : "Enable"}
                </Button>
              ) : (
                <span className="text-xs text-brand font-bold shrink-0">
                  Active ✓
                </span>
              )}
            </div>

            {notificationsGranted && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-border">
                <p className="text-xs text-text-muted">
                  {testScheduled
                    ? "Scheduled! Minimize or lock your screen — arrives in 5s."
                    : "Verify delivery when app is closed or screen locked."}
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleScheduleTestNotification}
                >
                  {testScheduled ? (
                    <>
                      <CheckCircle2 size={14} className="text-brand" />
                      Sent (5s)
                    </>
                  ) : (
                    <>
                      <Send size={13} />
                      Test in 5s
                    </>
                  )}
                </Button>
              </div>
            )}

            <PWAInstallButton compact />
          </div>

          {permissionError && (
            <p role="alert" className="text-xs text-warning font-medium">
              {permissionError}
            </p>
          )}

          {/* Sound Toggle */}
          <div className="flex items-center justify-between p-3.5 rounded-xl bg-surface-2 border border-border gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              {soundEnabled ? (
                <Volume2 size={16} className="text-brand shrink-0" />
              ) : (
                <VolumeX size={16} className="text-text-subtle shrink-0" />
              )}
              <div className="min-w-0">
                <p className="text-xs text-text font-semibold">
                  Notification Sound
                </p>
                <p className="text-xs text-text-muted">
                  Play a chime when reminders fire
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={toggleSound}
              className={`relative w-12 h-7 rounded-full transition-colors duration-200 shrink-0 ${
                soundEnabled ? "bg-brand" : "bg-surface-3"
              }`}
              aria-label="Toggle notification sound"
              role="switch"
              aria-checked={soundEnabled}
            >
              <span
                aria-hidden="true"
                className={`absolute top-1 w-5 h-5 rounded-full bg-white shadow-sm transition-all duration-200 ${
                  soundEnabled ? "start-[24px]" : "start-1"
                }`}
              />
            </button>
          </div>

          {/* Water Interval */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-text-subtle uppercase tracking-[0.06em] flex items-center gap-1.5">
              <Droplets size={13} className="text-info" />
              Water Reminder Interval
            </h3>
            <div className="flex items-center gap-3 p-3.5 rounded-xl bg-surface-2 border border-border">
              <Clock size={15} className="text-info shrink-0" />
              <span className="text-xs font-medium text-text flex-1">
                Daytime reminders every
              </span>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  aria-label="Water reminder interval in minutes"
                  inputMode="numeric"
                  min="10"
                  max="180"
                  step="10"
                  key={waterIntervalMinutes}
                  defaultValue={waterIntervalMinutes}
                  onBlur={(e) => {
                    const value = e.target.valueAsNumber;
                    if (Number.isFinite(value)) setWaterInterval(value);
                    e.target.value = String(
                      useWorkoutStore.getState().waterIntervalMinutes,
                    );
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") e.currentTarget.blur();
                  }}
                  className="min-h-11 w-16 bg-surface-1 text-text font-bold tabular-nums rounded-xl px-2 border border-border focus:border-brand focus:outline-none text-sm text-center"
                />
                <span className="text-xs text-text-muted">min</span>
              </div>
            </div>
          </div>

          {/* Active-Workout Hydration Reminder */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-text-subtle uppercase tracking-[0.06em] flex items-center gap-1.5">
              <Droplets size={13} className="text-info" />
              Workout Hydration Reminder
            </h3>
            <div className="p-3.5 rounded-xl bg-surface-2 border border-border space-y-2.5">
              <p className="text-xs text-text-muted">
                Scheduled alerts during active workouts (works in background).
              </p>
              <div className="flex items-center gap-2 flex-wrap">
                {HYDRATION_PRESETS.map((minutes) => (
                  <button
                    key={minutes}
                    type="button"
                    onClick={() => setHydrationInterval(minutes)}
                    aria-pressed={hydrationIntervalMinutes === minutes}
                    className={`min-h-11 px-3 rounded-xl text-xs font-semibold transition-colors border tabular-nums ${
                      hydrationIntervalMinutes === minutes
                        ? "bg-brand text-brand-ink border-brand"
                        : "bg-surface-1 text-text-muted border-border hover:text-text hover:border-border-strong"
                    }`}
                  >
                    {minutes === 0 ? "Off" : `${minutes}m`}
                  </button>
                ))}
                <span className="w-px h-5 bg-border" aria-hidden="true" />
                <input
                  type="number"
                  aria-label="Custom hydration interval in minutes"
                  inputMode="numeric"
                  min="5"
                  max="180"
                  placeholder="min"
                  value={customHydration}
                  onChange={(e) => setCustomHydration(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      const value = Number(customHydration);
                      if (Number.isFinite(value) && value > 0) {
                        setHydrationInterval(value);
                        setCustomHydration("");
                      }
                    }
                  }}
                  className="min-h-11 w-16 bg-surface-1 text-text rounded-xl px-2 border border-border focus:border-brand focus:outline-none text-sm text-center font-bold tabular-nums"
                />
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    const value = Number(customHydration);
                    if (Number.isFinite(value) && value > 0) {
                      setHydrationInterval(value);
                      setCustomHydration("");
                    }
                  }}
                >
                  Set
                </Button>
              </div>
              <p className="text-xs text-text-muted">
                Current:{" "}
                <span className="text-brand font-bold tabular-nums">
                  {hydrationIntervalMinutes
                    ? `Every ${hydrationIntervalMinutes} min`
                    : "Off"}
                </span>
              </p>
            </div>
          </div>
        </>
      )}
    </Card>
  );
}
