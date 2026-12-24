import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import {
  CloudDownload,
  CheckCircle2,
  Trash2,
  X,
  HardDrive,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { Card, SegmentedControl } from "../ui";
import { ConfirmDialog } from "../Modal";
import useWorkoutStore from "../../store/workoutStore";
import talktofitData from "../../data/talktofitCatalog.json";
import { getCatalogExerciseById } from "../../data/exerciseCatalog";
import {
  getOfflineCacheStats,
  downloadOfflineExercisePack,
  clearOfflineExerciseCache,
  isOfflineCacheSupported,
} from "../../lib/talktofit/offlineSync";

const SEX_STORAGE_KEY = "gym_3d_model_sex";

function getInitialSexMode() {
  try {
    const saved = localStorage.getItem(SEX_STORAGE_KEY);
    return saved === "female" ? "female" : "male";
  } catch {
    return "male";
  }
}

export default function OfflineExercisesCard() {
  const programs = useWorkoutStore((s) => s.programs);

  const [sexMode, setSexMode] = useState(getInitialSexMode);
  const [stats, setStats] = useState({
    supported: isOfflineCacheSupported(),
    totalFiles: 0,
    cachedCore: 0,
    totalCore: 0,
    cachedAll: 0,
    totalAll: 0,
    skinsReady: false,
  });
  const [downloadingPack, setDownloadingPack] = useState(null); // "core" | "all" | null
  const [progress, setProgress] = useState({ completed: 0, total: 0, failed: 0 });
  const [notice, setNotice] = useState(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const abortRef = useRef(null);

  // All 680 TalktoFit 3D exercise IDs
  const allIds = useMemo(
    () => (talktofitData.exercises || []).map((e) => e.id),
    [],
  );

  // All 139 core curated exercises + any extra exercises in the user's training programs
  const coreIds = useMemo(() => {
    const set = new Set(Object.values(talktofitData.curatedMatches || {}));
    for (const prog of Object.values(programs || {})) {
      for (const exId of prog?.exercises || []) {
        const entry = getCatalogExerciseById(exId);
        if (entry?.talktofitId) set.add(entry.talktofitId);
      }
    }
    return Array.from(set);
  }, [programs]);

  const refreshStats = useCallback(async () => {
    const next = await getOfflineCacheStats({ coreIds, allIds, sexMode });
    setStats(next);
  }, [coreIds, allIds, sexMode]);

  useEffect(() => {
    let active = true;
    getOfflineCacheStats({ coreIds, allIds, sexMode }).then((next) => {
      if (active) setStats(next);
    });
    return () => {
      active = false;
    };
  }, [coreIds, allIds, sexMode]);

  // Abort active download cleanly on unmount
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const handleDownload = async (packType) => {
    if (downloadingPack) return;
    const ids = packType === "all" ? allIds : coreIds;
    const controller = new AbortController();
    abortRef.current = controller;

    setDownloadingPack(packType);
    setNotice(null);
    setProgress({ completed: 0, total: ids.length * (sexMode === "both" ? 2 : 1), failed: 0 });

    try {
      const result = await downloadOfflineExercisePack({
        ids,
        sexMode,
        concurrency: 6,
        signal: controller.signal,
        onProgress: (p) => setProgress(p),
      });

      await refreshStats();

      if (result.aborted) {
        setNotice({
          type: "info",
          text: "Paused — tap again anytime to resume where you left off.",
        });
      } else if (result.failed > 0) {
        setNotice({
          type: "error",
          text: `Saved ${result.completed - result.failed}/${result.total}. Tap again when online to finish remaining exercises.`,
        });
      } else {
        setNotice({
          type: "success",
          text:
            packType === "all"
              ? "All 680 3D exercises are saved offline! Works with zero internet."
              : "All core & program 3D exercises are saved offline!",
        });
      }
    } catch (err) {
      setNotice({
        type: "error",
        text: err?.message || "Could not download offline exercises.",
      });
    } finally {
      abortRef.current = null;
      setDownloadingPack(null);
    }
  };

  const handleCancel = () => {
    abortRef.current?.abort();
  };

  const handleClearCache = async () => {
    setConfirmClearOpen(false);
    await clearOfflineExerciseCache();
    await refreshStats();
    setNotice({
      type: "info",
      text: "Offline 3D exercise cache cleared.",
    });
  };

  const allReady =
    stats.totalAll > 0 && stats.cachedAll >= stats.totalAll && stats.skinsReady;
  const coreReady =
    stats.totalCore > 0 && stats.cachedCore >= stats.totalCore && stats.skinsReady;

  const pct =
    progress.total > 0
      ? Math.min(100, Math.round((progress.completed / progress.total) * 100))
      : 0;

  return (
    <Card className="p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-ink flex items-center gap-1.5">
            <HardDrive size={14} className="text-brand shrink-0" aria-hidden="true" />
            Offline 3D Exercises
          </h2>
          <p lang="ar" dir="rtl" className="text-[11px] text-ink-muted mt-0.5">
            حفظ التمارين على جهازك للعمل بدون إنترنت نهائياً
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${
              allReady
                ? "bg-brand/15 text-brand border border-brand/30"
                : "bg-surface-2 text-ink-muted border border-edge"
            }`}
          >
            {allReady && <CheckCircle2 size={11} aria-hidden="true" />}
            {stats.cachedAll}/{stats.totalAll || allIds.length}
          </span>

          {stats.totalFiles > 0 && !downloadingPack && (
            <button
              type="button"
              onClick={() => setConfirmClearOpen(true)}
              aria-label="Clear offline 3D exercise cache"
              title="Clear offline cache"
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-edge bg-surface-2 text-ink-muted hover:text-danger transition-colors"
            >
              <Trash2 size={12} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Body model selector for offline download */}
      <SegmentedControl
        ariaLabel="Offline 3D body model selection"
        value={sexMode}
        onChange={setSexMode}
        size="sm"
        fullWidth
        options={[
          { value: "male", label: "Male ♂" },
          { value: "female", label: "Female ♀" },
          { value: "both", label: "Both" },
        ]}
      />

      {/* Active download progress bar */}
      {downloadingPack ? (
        <div className="rounded-input border border-brand/30 bg-brand/8 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-ink flex items-center gap-1.5">
              <Loader2 size={13} className="animate-spin text-brand" aria-hidden="true" />
              Downloading {progress.completed} / {progress.total} ({pct}%)
            </span>
            <button
              type="button"
              onClick={handleCancel}
              className="inline-flex items-center gap-1 rounded-lg bg-surface-1 border border-edge px-2 py-1 text-[11px] font-semibold text-ink-muted hover:text-ink transition-colors"
            >
              <X size={12} aria-hidden="true" />
              Pause
            </button>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-surface-2">
            <div
              className="h-full rounded-full bg-brand transition-[width] duration-200"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={!stats.supported}
            onClick={() => handleDownload("core")}
            className={`min-h-12 flex items-center gap-2 px-3 py-2 rounded-input border transition-colors active:scale-[0.98] text-start disabled:opacity-40 ${
              coreReady
                ? "bg-brand/10 border-brand/35 text-brand"
                : "bg-surface-2 border-edge hover:border-brand/50 text-ink"
            }`}
          >
            {coreReady ? (
              <CheckCircle2 size={15} className="text-brand shrink-0" aria-hidden="true" />
            ) : (
              <CloudDownload size={15} className="text-brand shrink-0" aria-hidden="true" />
            )}
            <div className="min-w-0">
              <p className="text-xs font-bold leading-tight truncate">
                {coreReady ? "Core Ready" : `Core (${coreIds.length})`}
              </p>
              <p className="text-[10px] text-ink-muted truncate mt-0.5">
                {sexMode === "both" ? "~65 MB · برامجك" : "~35 MB · برامجك"}
              </p>
            </div>
          </button>

          <button
            type="button"
            disabled={!stats.supported}
            onClick={() => handleDownload("all")}
            className={`min-h-12 flex items-center gap-2 px-3 py-2 rounded-input border transition-colors active:scale-[0.98] text-start disabled:opacity-40 ${
              allReady
                ? "bg-brand/10 border-brand/35 text-brand"
                : "bg-brand text-brand-ink border-brand hover:opacity-95"
            }`}
          >
            {allReady ? (
              <CheckCircle2 size={15} className="text-brand shrink-0" aria-hidden="true" />
            ) : (
              <CloudDownload size={15} className="shrink-0" aria-hidden="true" />
            )}
            <div className="min-w-0">
              <p className="text-xs font-bold leading-tight truncate">
                {allReady ? "All 680 Ready" : "Download All 680"}
              </p>
              <p
                className={`text-[10px] truncate mt-0.5 ${
                  allReady ? "text-ink-muted" : "text-brand-ink/80"
                }`}
              >
                {sexMode === "both" ? "~285 MB · الكل" : "~145 MB · الكل"}
              </p>
            </div>
          </button>
        </div>
      )}

      {notice && (
        <div
          role={notice.type === "error" ? "alert" : "status"}
          className={`p-2.5 rounded-input border text-xs flex items-start gap-2 ${
            notice.type === "success"
              ? "bg-brand/10 border-brand/30 text-brand"
              : notice.type === "error"
                ? "bg-danger/10 border-danger/30 text-danger"
                : "bg-surface-2 border-edge text-ink-muted"
          }`}
        >
          {notice.type === "success" ? (
            <CheckCircle2 size={14} className="shrink-0 mt-0.5" aria-hidden="true" />
          ) : (
            <AlertCircle size={14} className="shrink-0 mt-0.5" aria-hidden="true" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      <ConfirmDialog
        isOpen={confirmClearOpen}
        onClose={() => setConfirmClearOpen(false)}
        onConfirm={handleClearCache}
        title="Clear Offline 3D Exercises?"
        description="This removes downloaded 3D exercise models from device storage. Your workouts, programs, and personal records will not be affected."
        confirmText="Clear Cache"
        cancelText="Cancel"
        variant="warning"
      />
    </Card>
  );
}
