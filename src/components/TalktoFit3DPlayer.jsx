import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Eye,
} from "lucide-react";
import { ExercisePlayer } from "../lib/talktofit/player";
import AnatomyMuscleDiagram from "./AnatomyMuscleDiagram";

const SEX_STORAGE_KEY = "gym_3d_model_sex";
const SEX_SYNC_EVENT = "gym-3d-sex-sync";

const ANGLE_PRESETS = [
  { id: "iso", label: "3/4" },
  { id: "front", label: "Front" },
  { id: "side", label: "Side" },
  { id: "back", label: "Back" },
];

const FULL_SPEEDS = [0.5, 1, 1.5];

const MISTAKE_LABELS_AR = {
  Neck: "الرقبة",
  "Lower Back": "أسفل الظهر",
  "Upper Back": "أعلى الظهر",
  Back: "الظهر",
  Elbows: "المرفقان",
  Shoulders: "الأكتاف",
  Knees: "الركبتان",
  Hips: "الوركان",
  Wrists: "الرسغان",
  Chest: "الصدر",
  Feet: "القدمان",
  Heels: "الكعبان",
  Ankles: "الكاحلان",
  Hands: "اليدان",
  Arms: "الذراعان",
  Legs: "الأرجل",
  Torso: "الجذع",
  Head: "الرأس",
  Bar: "البار",
  Depth: "العمق",
  Tempo: "السرعة",
  Range: "المدى الحركي",
  Grip: "القبضة",
  Core: "الجذع",
  Posture: "الوضعية",
};

function readSavedSex() {
  try {
    const val = localStorage.getItem(SEX_STORAGE_KEY);
    return val === "female" ? "female" : "male";
  } catch {
    return "male";
  }
}

function saveSexPreference(sex) {
  try {
    localStorage.setItem(SEX_STORAGE_KEY, sex);
    window.dispatchEvent(new CustomEvent(SEX_SYNC_EVENT, { detail: sex }));
  } catch {
    // ignore storage quota errors
  }
}

function canUseWebGL() {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return false;
  }
  try {
    const c = document.createElement("canvas");
    const gl =
      c.getContext("webgl2") ||
      c.getContext("webgl") ||
      c.getContext("experimental-webgl");
    if (!gl) return false;
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

/**
 * Interactive 360° 3D Exercise Player powered by TalktoFit WebGL skeletal engine.
 * Renders a completely unobstructed, zero-overlay 3D stage with all controls cleanly
 * docked below the canvas for maximum clarity.
 */
export default function TalktoFit3DPlayer({
  talktofitId,
  exerciseName = "Exercise",
  muscles = [],
  mistakes = [],
  primaryAnat = [],
  secondaryAnat = [],
  compact = false,
  stageClassName = "",
  footerSlotStart = null,
  footerSlotEnd = null,
}) {
  const canvasRef = useRef(null);
  const playerRef = useRef(null);
  const lastFrameUpdateRef = useRef(0);

  const [sex, setSex] = useState(readSavedSex);
  const [anglePreset, setAnglePreset] = useState("iso");
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [frame, setFrame] = useState(0);
  const [totalFrames, setTotalFrames] = useState(0);
  const [selectedMuscleIdx, setSelectedMuscleIdx] = useState(0);
  const [activeMistake, setActiveMistake] = useState(null); // { mistake, wrong: boolean } | null
  const [status, setStatus] = useState(() =>
    canUseWebGL() ? "loading" : "unsupported",
  );
  const [retryToken, setRetryToken] = useState(0);

  const opacityKey = useMemo(
    () => muscles.map((m) => Number(m?.share ?? 1)).join(","),
    [muscles],
  );
  const opacityValues = useMemo(
    () => (opacityKey ? opacityKey.split(",").map(Number) : []),
    [opacityKey],
  );

  // Sync Male/Female selection across instances
  useEffect(() => {
    const onSync = (e) => {
      if (e.detail === "male" || e.detail === "female") {
        setSex(e.detail);
      }
    };
    window.addEventListener(SEX_SYNC_EVENT, onSync);
    return () => window.removeEventListener(SEX_SYNC_EVENT, onSync);
  }, []);

  const webglSupported = status !== "unsupported";
  const speedRef = useRef(speed);
  const isPlayingRef = useRef(isPlaying);

  useEffect(() => {
    speedRef.current = speed;
    if (playerRef.current) playerRef.current.speed = speed;
  }, [speed]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  // Initialize WebGL ExercisePlayer once per mount
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !webglSupported) return undefined;

    let player;
    try {
      player = new ExercisePlayer(canvas, {
        accent: 0xe11d48,
        background: null,
        onFrame: (nextFrame) => {
          if (compact) return;
          const now = performance.now();
          if (now - lastFrameUpdateRef.current > 65) {
            lastFrameUpdateRef.current = now;
            setFrame(nextFrame);
          }
        },
        onMuscle: (groupIdx) => {
          if (compact) return;
          setSelectedMuscleIdx((prev) => {
            const next = groupIdx === prev ? 0 : groupIdx;
            playerRef.current?.select(next);
            return next;
          });
        },
      });
    } catch {
      queueMicrotask(() => setStatus("unsupported"));
      return undefined;
    }

    playerRef.current = player;
    return () => {
      playerRef.current = null;
      try {
        player.dispose();
      } catch {
        // ignore dispose errors during unmount
      }
    };
  }, [compact, webglSupported]);

  // Load clip whenever exercise ID, sex, or retry changes
  useEffect(() => {
    const player = playerRef.current;
    if (!player || !talktofitId || !webglSupported) return undefined;

    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      setStatus("loading");
      setAnglePreset("iso");
      setSelectedMuscleIdx(0);
      setActiveMistake(null);
      setFrame(0);
    });

    player
      .load(talktofitId, sex, opacityValues)
      .then((loaded) => {
        if (cancelled || !loaded) return;
        player.speed = speedRef.current;
        if (!isPlayingRef.current) player.pause();
        setTotalFrames(player.frames);
        setStatus("ready");
      })
      .catch((err) => {
        if (cancelled || err?.name === "AbortError") return;
        setStatus("error");
      });

    return () => {
      cancelled = true;
    };
  }, [talktofitId, sex, opacityValues, retryToken, webglSupported]);

  const handleTogglePlay = useCallback(() => {
    const player = playerRef.current;
    if (!player) return;
    if (player.playing) {
      player.pause();
      setIsPlaying(false);
    } else {
      player.play();
      setIsPlaying(true);
    }
  }, []);

  const handleAnglePreset = useCallback((presetId) => {
    const player = playerRef.current;
    if (!player) return;
    setAnglePreset(presetId);
    setActiveMistake(null);
    player.compare(null, false);
    player.setAnglePreset(presetId);
  }, []);

  const handleCycleAngle = useCallback(() => {
    const idx = ANGLE_PRESETS.findIndex((p) => p.id === anglePreset);
    const next = ANGLE_PRESETS[(idx + 1) % ANGLE_PRESETS.length];
    handleAnglePreset(next.id);
  }, [anglePreset, handleAnglePreset]);

  const handleSwitchSex = useCallback((nextSex) => {
    setSex(nextSex);
    saveSexPreference(nextSex);
  }, []);

  const handleToggleSex = useCallback(() => {
    handleSwitchSex(sex === "male" ? "female" : "male");
  }, [sex, handleSwitchSex]);

  const handleCycleCompactSpeed = useCallback(() => {
    setSpeed((prev) => (prev === 1 ? 0.5 : 1));
  }, []);

  const handleScrub = useCallback((e) => {
    const player = playerRef.current;
    const next = Number(e.target.value);
    setFrame(next);
    if (!player) return;
    if (player.playing) {
      player.pause();
      setIsPlaying(false);
    }
    player.seek(next);
  }, []);

  const handleToggleMuscle = useCallback((muscleIdx) => {
    const player = playerRef.current;
    if (!player) return;
    setActiveMistake(null);
    player.compare(null, false);
    setSelectedMuscleIdx((prev) => {
      const next = prev === muscleIdx ? 0 : muscleIdx;
      player.select(next);
      return next;
    });
  }, []);

  const handleToggleMistake = useCallback((mistake) => {
    const player = playerRef.current;
    if (!player) return;
    setSelectedMuscleIdx(0);
    player.select(0);

    setActiveMistake((prev) => {
      if (!prev || prev.mistake.id !== mistake.id) {
        player.compare(mistake, true);
        return { mistake, wrong: true };
      }
      if (prev.wrong) {
        player.compare(mistake, false);
        return { mistake, wrong: false };
      }
      player.compare(null, false);
      return null;
    });
  }, []);

  const handleClearMistake = useCallback(() => {
    const player = playerRef.current;
    setActiveMistake(null);
    player?.compare(null, false);
  }, []);

  // Graceful fallback when WebGL is unavailable (tests / legacy WebViews) or offline
  if (status === "unsupported" || status === "error") {
    return (
      <div className="flex flex-col w-full">
        <div
          data-testid="exercise-3d-stage"
          data-talktofit-id={talktofitId}
          aria-label={`${exerciseName} interactive 3D exercise demonstration`}
          className={`relative flex flex-col items-center justify-center overflow-hidden bg-surface-2 ${
            compact
              ? stageClassName || "h-[46svh] min-h-[330px] max-h-[480px] sm:h-[420px] lg:h-[500px] w-full p-3"
              : "h-[48svh] min-h-[340px] max-h-[520px] sm:h-[460px] w-full rounded-2xl border border-border p-4"
          }`}
        >
          <AnatomyMuscleDiagram
            primaryMuscles={primaryAnat}
            secondaryMuscles={secondaryAnat}
            size={compact ? "md" : "md"}
            showLegend={false}
            interactive={false}
          />
          {status === "error" && (
            <div className="mt-2 flex flex-col items-center gap-1.5 text-center">
              <p className="text-[10px] text-ink-muted">
                Offline · حمّل التمارين للعمل بدون إنترنت من Profile → Settings
              </p>
              <button
                type="button"
                onClick={() => setRetryToken((t) => t + 1)}
                className="inline-flex items-center gap-1.5 rounded-full bg-surface-1 px-3 py-1.5 text-[11px] font-semibold text-ink border border-edge hover:border-brand/50 transition-colors"
              >
                <RefreshCw size={12} aria-hidden="true" />
                Retry 3D
              </button>
            </div>
          )}
        </div>
        {compact && (footerSlotStart || footerSlotEnd) && (
          <div className="flex items-center justify-between gap-2 border-t border-edge bg-surface-1 px-2.5 py-1.5">
            <div className="flex items-center gap-1.5 min-w-0">{footerSlotStart}</div>
            <div className="flex items-center gap-1 shrink-0">{footerSlotEnd}</div>
          </div>
        )}
      </div>
    );
  }

  // ── COMPACT MODE (Active Workout Dominant Hero Stage — Zero Overlays) ──────
  if (compact) {
    const currentPresetLabel =
      ANGLE_PRESETS.find((p) => p.id === anglePreset)?.label || "3/4";

    return (
      <div className="flex flex-col w-full">
        {/* 100% Pure, Unobstructed 3D Canvas Stage */}
        <div
          data-testid="exercise-3d-stage"
          data-talktofit-id={talktofitId}
          aria-label={`${exerciseName} interactive 3D exercise demonstration`}
          className={`relative w-full overflow-hidden bg-[radial-gradient(ellipse_at_50%_40%,rgba(249,115,22,0.06)_0%,rgba(14,18,28,0.96)_62%,#090b10_100%)] ${
            stageClassName ||
            "h-[46svh] min-h-[330px] max-h-[480px] sm:h-[420px] lg:h-[500px]"
          }`}
        >
          <canvas
            ref={canvasRef}
            className="block h-full w-full touch-none cursor-grab active:cursor-grabbing"
          />

          {/* Quiet centered loader while initially fetching clip */}
          {status === "loading" && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-black/75 px-3 py-1.5 text-[11px] font-semibold text-white">
                <Loader2
                  size={13}
                  className="animate-spin text-brand"
                  aria-hidden="true"
                />
                Loading 3D…
              </span>
            </div>
          )}
        </div>

        {/* Sleek External Control Dock strictly BELOW the 3D canvas */}
        <div className="flex items-center justify-between gap-2 border-t border-edge bg-surface-1 px-2.5 py-1.5">
          <div className="flex items-center gap-1.5 min-w-0">
            {footerSlotStart}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleCycleAngle}
              aria-label={`Switch camera angle (current: ${currentPresetLabel})`}
              className="flex h-8 items-center gap-1 rounded-lg border border-edge bg-surface-2 px-2 text-[11px] font-bold text-ink hover:bg-surface-3 transition-colors whitespace-nowrap shrink-0"
            >
              <Eye size={12} className="text-brand" aria-hidden="true" />
              {currentPresetLabel}
            </button>

            <button
              type="button"
              onClick={handleToggleSex}
              aria-label={`Switch 3D model to ${sex === "male" ? "female" : "male"}`}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-edge bg-surface-2 text-xs font-bold text-ink hover:bg-surface-3 transition-colors shrink-0"
            >
              {sex === "male" ? "♂" : "♀"}
            </button>

            <button
              type="button"
              onClick={handleCycleCompactSpeed}
              aria-label={`Playback speed ${speed}x`}
              className={`flex h-8 items-center justify-center rounded-lg border px-2 text-[11px] font-bold tabular-nums transition-colors shrink-0 ${
                speed < 1
                  ? "border-brand bg-brand text-brand-ink"
                  : "border-edge bg-surface-2 text-ink hover:bg-surface-3"
              }`}
            >
              {speed}×
            </button>

            <button
              type="button"
              onClick={handleTogglePlay}
              aria-label={isPlaying ? "Pause 3D animation" : "Play 3D animation"}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-edge bg-surface-2 text-ink hover:bg-surface-3 transition-colors shrink-0"
            >
              {isPlaying ? (
                <Pause size={13} aria-hidden="true" />
              ) : (
                <Play size={13} fill="currentColor" aria-hidden="true" />
              )}
            </button>

            {footerSlotEnd}
          </div>
        </div>
      </div>
    );
  }

  // ── FULL INTERACTIVE MODE (Exercise Details — Dominant Zero-Overlay Stage) ─
  return (
    <div className="space-y-2.5">
      {/* 100% Pure, Unobstructed Hero 360° WebGL Stage */}
      <div
        data-testid="exercise-3d-stage"
        data-talktofit-id={talktofitId}
        aria-label={`${exerciseName} interactive 3D exercise demonstration`}
        className="relative h-[48svh] min-h-[340px] max-h-[520px] sm:h-[460px] w-full overflow-hidden rounded-2xl border border-border bg-[radial-gradient(ellipse_at_50%_40%,rgba(249,115,22,0.06)_0%,rgba(14,18,28,0.96)_62%,#090b10_100%)]"
      >
        <canvas
          ref={canvasRef}
          className="block h-full w-full touch-none cursor-grab active:cursor-grabbing"
        />

        {/* Loading indicator (only while fetching initial clip) */}
        {status === "loading" && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="inline-flex items-center gap-2 rounded-full bg-black/80 px-3.5 py-1.5 text-xs font-semibold text-white">
              <Loader2
                size={14}
                className="animate-spin text-brand"
                aria-hidden="true"
              />
              Loading 3D model…
            </span>
          </div>
        )}
      </div>

      {/* Active Mistake / Good Form status bar (cleanly below stage, never covering the figure) */}
      {activeMistake && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface-2 px-2.5 py-1.5">
          <span
            className={`inline-flex items-center gap-1.5 text-xs font-bold ${
              activeMistake.wrong ? "text-highlight-text" : "text-success-text"
            }`}
          >
            {activeMistake.wrong ? (
              <AlertTriangle size={13} className="shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircle2 size={13} className="shrink-0" aria-hidden="true" />
            )}
            {activeMistake.wrong ? "Mistake" : "Good Form"} ·{" "}
            {activeMistake.mistake.label}
          </span>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => handleToggleMistake(activeMistake.mistake)}
              className="whitespace-nowrap rounded-lg bg-surface-1 border border-border px-2.5 py-1 text-[11px] font-bold text-text hover:border-brand/50 transition-colors"
            >
              {activeMistake.wrong ? "Good Form" : "Done"}
            </button>
            <button
              type="button"
              onClick={handleClearMistake}
              aria-label="Exit mistake focus"
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-surface-1 border border-border text-xs font-bold text-text-muted hover:text-text transition-colors"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* External Camera & Model Dock (below stage — zero occlusion) */}
      <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface-2/80 px-2 py-1.5">
        {/* 1-tap Angle Presets */}
        <div
          className="inline-flex items-center gap-0.5 rounded-lg bg-surface-1 border border-border p-0.5"
          role="group"
          aria-label="3D camera angle"
        >
          {ANGLE_PRESETS.map((preset) => {
            const active = !activeMistake && anglePreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleAnglePreset(preset.id)}
                aria-pressed={active}
                className={`h-7 rounded-md px-2.5 text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? "bg-brand text-brand-ink"
                    : "text-text-muted hover:text-text"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        {/* Male / Female Toggle + Reset Camera */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div
            className="inline-flex items-center gap-0.5 rounded-lg bg-surface-1 border border-border p-0.5"
            role="group"
            aria-label="3D body model"
          >
            {[
              { id: "male", label: "♂" },
              { id: "female", label: "♀" },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleSwitchSex(opt.id)}
                aria-pressed={sex === opt.id}
                aria-label={
                  opt.id === "male" ? "Male 3D model" : "Female 3D model"
                }
                className={`h-7 w-8 rounded-md text-xs font-bold transition-colors ${
                  sex === opt.id
                    ? "bg-brand-fill text-brand-ink"
                    : "text-text-muted hover:text-text"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => handleAnglePreset("iso")}
            aria-label="Reset camera angle"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-1 text-text-muted hover:text-text transition-colors"
          >
            <RotateCcw size={13} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Unified Playback & Scrubber Bar */}
      <div className="flex items-center gap-2 rounded-xl border border-border bg-surface-2/80 px-2.5 py-2">
        <button
          type="button"
          onClick={handleTogglePlay}
          aria-label={isPlaying ? "Pause 3D animation" : "Play 3D animation"}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand text-brand-ink hover:opacity-90 transition-opacity"
        >
          {isPlaying ? (
            <Pause size={14} aria-hidden="true" />
          ) : (
            <Play size={14} fill="currentColor" aria-hidden="true" />
          )}
        </button>

        <input
          type="range"
          min={0}
          max={Math.max(1, totalFrames - 1)}
          value={Math.min(frame, Math.max(1, totalFrames - 1))}
          onChange={handleScrub}
          aria-label="Scrub exercise animation frame"
          className="h-1.5 flex-1 cursor-pointer accent-brand"
        />

        <div
          className="inline-flex items-center rounded-lg border border-border bg-surface-1 p-0.5"
          role="group"
          aria-label="Playback speed"
        >
          {FULL_SPEEDS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSpeed(s)}
              aria-pressed={speed === s}
              className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums transition-colors ${
                speed === s
                  ? "bg-brand text-brand-ink"
                  : "text-text-muted hover:text-text"
              }`}
            >
              {s}×
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Working Muscles Isolation Controls */}
      {muscles.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold text-text-subtle me-0.5">
            Focus muscle:
          </span>
          {muscles.map((m, idx) => {
            const muscleIndex = idx + 1;
            const active = selectedMuscleIdx === muscleIndex;
            const isPrimary = Number(m.share ?? 1) >= 0.7;
            return (
              <button
                key={`${m.name}-${idx}`}
                type="button"
                onClick={() => handleToggleMuscle(muscleIndex)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  active
                    ? "border-rose-500 bg-rose-500/18 text-rose-400"
                    : "border-border bg-surface-2 text-text-muted hover:border-rose-500/40 hover:text-text"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isPrimary ? "bg-rose-500" : "bg-amber-400"
                  }`}
                  aria-hidden="true"
                />
                {m.name}
              </button>
            );
          })}
        </div>
      )}

      {/* Interactive 3D Mistakes vs Good Form Comparison */}
      {mistakes.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold text-text-subtle me-0.5 flex items-center gap-1">
            <AlertTriangle size={11} className="text-warning" aria-hidden="true" />
            3D Form Check:
          </span>
          {mistakes.map((mistake) => {
            const isActive = activeMistake?.mistake?.id === mistake.id;
            const isWrong = isActive && activeMistake.wrong;
            const isGood = isActive && !activeMistake.wrong;
            const arLabel = MISTAKE_LABELS_AR[mistake.label];
            return (
              <button
                key={mistake.id}
                type="button"
                onClick={() => handleToggleMistake(mistake)}
                aria-pressed={isActive}
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  isWrong
                    ? "border-highlight/60 bg-highlight-tint text-highlight-text"
                    : isGood
                      ? "border-success-border bg-success-soft text-success-text"
                      : "border-border bg-surface-2 text-text-muted hover:border-warning/50 hover:text-text"
                }`}
              >
                {mistake.label}
                {arLabel && (
                  <span lang="ar" dir="rtl" className="text-[10px] opacity-75">
                    · {arLabel}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
