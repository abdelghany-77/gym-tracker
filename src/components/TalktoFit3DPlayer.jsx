import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Move3d,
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
 * Supports smooth touch/mouse orbit, Front/Side/Back/3-4 presets, Male/Female body,
 * slow-motion speed, frame scrubbing, working-muscle isolation, and 3D mistake comparison.
 */
export default function TalktoFit3DPlayer({
  talktofitId,
  exerciseName = "Exercise",
  muscles = [],
  mistakes = [],
  primaryAnat = [],
  secondaryAnat = [],
  compact = false,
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
  const [hasInteracted, setHasInteracted] = useState(false);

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
    setHasInteracted(true);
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
    setHasInteracted(true);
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
      <div
        data-testid="exercise-3d-stage"
        data-talktofit-id={talktofitId}
        aria-label={`${exerciseName} interactive 3D exercise demonstration`}
        className={`relative flex flex-col items-center justify-center overflow-hidden bg-surface-2 ${
          compact
            ? "h-full w-full p-3"
            : "aspect-[16/10] sm:aspect-[4/3] w-full rounded-2xl border border-border p-4"
        }`}
      >
        <AnatomyMuscleDiagram
          primaryMuscles={primaryAnat}
          secondaryMuscles={secondaryAnat}
          size={compact ? "sm" : "md"}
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
    );
  }

  // ── COMPACT MODE (Active Workout Hero Stage) ───────────────────────────────
  if (compact) {
    const currentPresetLabel =
      ANGLE_PRESETS.find((p) => p.id === anglePreset)?.label || "3/4";

    return (
      <div
        data-testid="exercise-3d-stage"
        data-talktofit-id={talktofitId}
        aria-label={`${exerciseName} interactive 3D exercise demonstration`}
        className="relative h-full w-full overflow-hidden bg-[radial-gradient(ellipse_at_50%_40%,rgba(52,211,153,0.1)_0%,rgba(15,23,42,0.92)_68%,#0b111b_100%)]"
        onPointerDown={() => setHasInteracted(true)}
      >
        <canvas
          ref={canvasRef}
          className="block h-full w-full touch-none cursor-grab active:cursor-grabbing"
        />

        {/* Loading indicator */}
        {status === "loading" && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-black/75 px-3 py-1.5 text-[11px] font-semibold text-white">
              <Loader2 size={13} className="animate-spin text-brand" aria-hidden="true" />
              Loading 3D…
            </span>
          </div>
        )}

        {/* Subtle 360° drag cue (fades once user rotates or picks an angle) */}
        {status === "ready" && !hasInteracted && (
          <span className="pointer-events-none absolute top-2.5 left-1/2 -translate-x-1/2 z-10 inline-flex items-center gap-1 rounded-full bg-black/70 px-2.5 py-0.5 text-[10px] font-semibold text-white/90">
            <Move3d size={11} className="text-brand" aria-hidden="true" />
            360° Drag
          </span>
        )}

        {/* Bottom-end solid ergonomic controls (no backdrop-blur over WebGL) */}
        <div className="absolute bottom-2 end-2 z-10 flex items-center gap-1">
          <button
            type="button"
            onClick={handleCycleAngle}
            aria-label={`Switch camera angle (current: ${currentPresetLabel})`}
            className="flex h-7 items-center gap-1 rounded-full bg-black/80 px-2.5 text-[10px] font-bold text-white hover:bg-black transition-colors"
          >
            <Eye size={11} className="text-brand" aria-hidden="true" />
            {currentPresetLabel}
          </button>

          <button
            type="button"
            onClick={handleToggleSex}
            aria-label={`Switch 3D model to ${sex === "male" ? "female" : "male"}`}
            className="flex h-7 w-7 items-center justify-center rounded-full bg-black/80 text-xs font-bold text-white hover:bg-black transition-colors"
          >
            {sex === "male" ? "♂" : "♀"}
          </button>

          <button
            type="button"
            onClick={handleCycleCompactSpeed}
            aria-label={`Playback speed ${speed}x`}
            className={`flex h-7 items-center justify-center rounded-full px-2 text-[10px] font-bold tabular-nums transition-colors ${
              speed < 1
                ? "bg-brand text-brand-ink"
                : "bg-black/80 text-white hover:bg-black"
            }`}
          >
            {speed}×
          </button>

          <button
            type="button"
            onClick={handleTogglePlay}
            aria-label={isPlaying ? "Pause 3D animation" : "Play 3D animation"}
            className="flex h-7 w-7 items-center justify-center rounded-full bg-black/80 text-white hover:bg-black transition-colors"
          >
            {isPlaying ? (
              <Pause size={12} aria-hidden="true" />
            ) : (
              <Play size={12} fill="currentColor" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    );
  }

  // ── FULL INTERACTIVE MODE (Exercise Details Modal) ─────────────────────────
  return (
    <div className="space-y-2.5">
      {/* 360° Interactive WebGL Stage */}
      <div
        data-testid="exercise-3d-stage"
        data-talktofit-id={talktofitId}
        aria-label={`${exerciseName} interactive 3D exercise demonstration`}
        className="relative aspect-[16/10] sm:aspect-[4/3] w-full overflow-hidden rounded-2xl border border-border bg-[radial-gradient(ellipse_at_50%_40%,rgba(52,211,153,0.1)_0%,rgba(15,23,42,0.92)_68%,#0b111b_100%)]"
        onPointerDown={() => setHasInteracted(true)}
      >
        <canvas
          ref={canvasRef}
          className="block h-full w-full touch-none cursor-grab active:cursor-grabbing"
        />

        {/* Top-start: 1-tap Angle Presets */}
        <div
          className="absolute top-2.5 start-2.5 z-10 inline-flex items-center gap-0.5 rounded-full bg-black/80 p-0.5"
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
                className={`h-6 rounded-full px-2 text-[10px] font-bold transition-colors ${
                  active
                    ? "bg-brand text-brand-ink"
                    : "text-white/80 hover:text-white"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        {/* Top-end: Male / Female Model Toggle */}
        <div
          className="absolute top-2.5 end-2.5 z-10 inline-flex items-center gap-0.5 rounded-full bg-black/80 p-0.5"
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
              aria-label={opt.id === "male" ? "Male 3D model" : "Female 3D model"}
              className={`h-6 w-7 rounded-full text-xs font-bold transition-colors ${
                sex === opt.id
                  ? "bg-white text-slate-950"
                  : "text-white/75 hover:text-white"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Active Mistake / Good Form status pill */}
        {activeMistake && (
          <div className="absolute bottom-2 inset-x-2 z-10 flex items-center justify-between gap-1.5">
            <span
              className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-bold ${
                activeMistake.wrong
                  ? "bg-rose-500 text-white"
                  : "bg-emerald-500 text-slate-950"
              }`}
            >
              {activeMistake.wrong ? (
                <AlertTriangle size={11} className="shrink-0" aria-hidden="true" />
              ) : (
                <CheckCircle2 size={11} className="shrink-0" aria-hidden="true" />
              )}
              {activeMistake.wrong ? "Mistake" : "Good Form"} ·{" "}
              {activeMistake.mistake.label}
            </span>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => handleToggleMistake(activeMistake.mistake)}
                className="whitespace-nowrap rounded-full bg-black/85 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-black transition-colors"
              >
                {activeMistake.wrong ? "Good Form" : "Done"}
              </button>
              <button
                type="button"
                onClick={handleClearMistake}
                aria-label="Exit mistake focus"
                className="flex h-6 w-6 items-center justify-center rounded-full bg-black/85 text-[10px] font-bold text-white/80 hover:text-white transition-colors"
              >
                ✕
              </button>
            </div>
          </div>
        )}

        {/* Loading overlay */}
        {status === "loading" && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="inline-flex items-center gap-2 rounded-full bg-black/80 px-3.5 py-1.5 text-xs font-semibold text-white">
              <Loader2 size={14} className="animate-spin text-brand" aria-hidden="true" />
              Loading 3D model…
            </span>
          </div>
        )}

        {/* Drag 360° hint */}
        {status === "ready" && !hasInteracted && !activeMistake && (
          <span className="pointer-events-none absolute bottom-2.5 left-1/2 -translate-x-1/2 z-10 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-black/75 px-3 py-1 text-[10px] font-semibold text-white/90">
            <Move3d size={12} className="text-brand shrink-0" aria-hidden="true" />
            Drag 360° · اسحب للتدوير
          </span>
        )}
      </div>

      {/* Unified Playback & Scrubber Bar (below stage — zero occlusion) */}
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

        <button
          type="button"
          onClick={() => handleAnglePreset("iso")}
          aria-label="Reset camera angle"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-1 text-text-muted hover:text-text transition-colors"
        >
          <RotateCcw size={13} aria-hidden="true" />
        </button>
      </div>

      {/* Interactive Working Muscles Isolation Chips */}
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
                    ? "border-rose-500 bg-rose-500/15 text-rose-400"
                    : isGood
                      ? "border-emerald-500 bg-emerald-500/15 text-emerald-400"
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
