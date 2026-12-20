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
    <Card className="p-4 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-bold text-ink flex items-center gap-1.5">
          <BellRing size={15} className="text-warning" aria-hidden="true" />
          Reminders &amp; Background Alerts
        </h2>
        <button
          type="button"
          onClick={toggleReminders}
          className={`relative w-11 h-6 rounded-full transition-colors duration-200 shrink-0 ${
            remindersEnabled ? "bg-brand" : "bg-surface-3"
          }`}
          aria-label="Toggle reminders"
          role="switch"
          aria-checked={remindersEnabled}
        >
          <span
            aria-hidden="true"
            className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-all duration-200 ${
              remindersEnabled ? "start-[22px]" : "start-0.5"
            }`}
          />
        </button>
      </div>

      {remindersEnabled && (
        <div className="space-y-2.5">
          {/* Push + Sound grouped cleanly */}
          <div className="divide-y divide-edge/70 rounded-input border border-edge bg-surface-2/60">
            <div className="p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  {notificationsGranted ? (
                    <Bell size={15} className="text-brand shrink-0" aria-hidden="true" />
                  ) : (
                    <BellOff size={15} className="text-ink-subtle shrink-0" aria-hidden="true" />
                  )}
                  <div className="min-w-0">
                    <p className="text-xs text-ink font-semibold">
                      Push Notifications
                    </p>
                    <p className="text-[11px] text-ink-muted truncate">
                      {notificationsGranted
                        ? capability.label
                        : "OS alarms for water, vitamins & rest"}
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
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleScheduleTestNotification}
                  >
                    {testScheduled ? (
                      <>
                        <CheckCircle2 size={13} className="text-brand" />
                        Sent (5s)
                      </>
                    ) : (
                      <>
                        <Send size={12} />
                        Test 5s
                      </>
                    )}
                  </Button>
                )}
              </div>
              <PWAInstallButton compact />
            </div>

            <div className="flex items-center justify-between px-3 py-2.5 gap-3">
              <div className="flex items-center gap-2 min-w-0">
                {soundEnabled ? (
                  <Volume2 size={15} className="text-brand shrink-0" aria-hidden="true" />
                ) : (
                  <VolumeX size={15} className="text-ink-subtle shrink-0" aria-hidden="true" />
                )}
                <span className="text-xs text-ink font-semibold">
                  Notification Sound
                </span>
              </div>
              <button
                type="button"
                onClick={toggleSound}
                className={`relative w-11 h-6 rounded-full transition-colors duration-200 shrink-0 ${
                  soundEnabled ? "bg-brand" : "bg-surface-3"
                }`}
                aria-label="Toggle notification sound"
                role="switch"
                aria-checked={soundEnabled}
              >
                <span
                  aria-hidden="true"
                  className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-all duration-200 ${
                    soundEnabled ? "start-[22px]" : "start-0.5"
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 px-3 py-2.5">
              <div className="flex items-center gap-2 min-w-0">
                <Clock size={14} className="text-info shrink-0" aria-hidden="true" />
                <span className="text-xs font-semibold text-ink truncate">
                  Water Reminder Interval
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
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
                  className="min-h-9 w-14 bg-surface-1 text-ink font-bold tabular-nums rounded-lg px-2 border border-edge focus:border-brand focus:outline-none text-xs text-center"
                />
                <span className="text-[11px] text-ink-muted">min</span>
              </div>
            </div>
          </div>

          {permissionError && (
            <p role="alert" className="text-xs text-warning font-medium">
              {permissionError}
            </p>
          )}

          {/* Active-Workout Hydration Reminder */}
          <div className="p-3 rounded-input bg-surface-2/60 border border-edge space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-ink flex items-center gap-1.5">
                <Droplets size={13} className="text-info" aria-hidden="true" />
                Workout Hydration
              </span>
              <span className="text-[11px] text-brand font-bold tabular-nums">
                {hydrationIntervalMinutes
                  ? `Every ${hydrationIntervalMinutes}m`
                  : "Off"}
              </span>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {HYDRATION_PRESETS.map((minutes) => (
                <button
                  key={minutes}
                  type="button"
                  onClick={() => setHydrationInterval(minutes)}
                  aria-pressed={hydrationIntervalMinutes === minutes}
                  className={`min-h-9 px-2.5 rounded-lg text-xs font-semibold transition-colors border tabular-nums ${
                    hydrationIntervalMinutes === minutes
                      ? "bg-brand text-brand-ink border-brand"
                      : "bg-surface-1 text-ink-muted border-edge hover:text-ink"
                  }`}
                >
                  {minutes === 0 ? "Off" : `${minutes}m`}
                </button>
              ))}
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
                className="min-h-9 w-14 bg-surface-1 text-ink rounded-lg px-2 border border-edge focus:border-brand focus:outline-none text-xs text-center font-bold tabular-nums"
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
          </div>
        </div>
      )}
    </Card>
  );
}
