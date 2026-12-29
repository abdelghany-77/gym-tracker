import { useRef, useState, useMemo } from "react";
import {
  Trophy,
  Share2,
  X,
  CheckCircle2,
  Clock,
  Flame,
  Activity,
  Layers,
} from "lucide-react";
import useWorkoutStore from "../store/workoutStore";
import { exercisesDatabase } from "../data/exercises";
import { fullCatalogById } from "../data/exerciseCatalog";
import { getAngleLabel } from "../utils/angleUtils";
import { useOverlayBackHandler } from "../utils/navigationStack";
import { Badge, Button, IconButton } from "./ui";

export default function WorkoutReceiptModal({
  isOpen,
  onClose,
  session,
  previousPRs = {},
}) {
  const storeExercises = useWorkoutStore((s) => s.exercises);
  const [isExporting, setIsExporting] = useState(false);
  const [exportNotice, setExportNotice] = useState(null);
  const receiptCardRef = useRef(null);

  useOverlayBackHandler(isOpen, onClose);

  const exerciseMap = useMemo(() => {
    const map = new Map();
    fullCatalogById.forEach((e, id) => map.set(id, e));
    exercisesDatabase.forEach((e) => map.set(e.id, e));
    (storeExercises || []).forEach((e) => map.set(e.id, e));
    return map;
  }, [storeExercises]);

  const metrics = useMemo(() => {
    if (!session) {
      return {
        title: "Workout Completed",
        dateStr: new Date().toLocaleDateString("en-US", {
          weekday: "short",
          month: "short",
          day: "numeric",
          year: "numeric",
        }),
        durationStr: "0m",
        totalVolumeKg: 0,
        volumeTons: "0",
        totalSets: 0,
        totalReps: 0,
        warmupSets: 0,
        avgIntensity: 0,
        newPRs: [],
        anglesHit: [],
      };
    }

    const title = session.programName || "Custom Session";
    const dateSource = session.date || session.finishedAt || session.startedAt;
    const dateStr = dateSource
      ? new Date(dateSource).toLocaleDateString("en-US", {
          weekday: "short",
          month: "short",
          day: "numeric",
          year: "numeric",
        })
      : "Today";

    let durationStr = "35m";
    if (session.startedAt && session.finishedAt) {
      const diffMs = new Date(session.finishedAt) - new Date(session.startedAt);
      const mins = Math.max(1, Math.round(diffMs / 60000));
      if (mins >= 60) {
        const hrs = Math.floor(mins / 60);
        const remMins = mins % 60;
        durationStr = `${hrs}h ${remMins}m`;
      } else {
        durationStr = `${mins}m`;
      }
    }

    let totalVolumeKg = 0;
    let totalSets = 0;
    let totalReps = 0;
    let warmupSets = 0;
    let intensitySum = 0;
    let workingSetCount = 0;
    const newPRs = [];
    const anglesSet = new Set();

    (session.exercises || []).forEach((exEntry) => {
      const exDef = exerciseMap.get(exEntry.exerciseId);
      if (exDef?.targetAngle) {
        anglesSet.add(exDef.targetAngle);
      }

      let maxSessionWeight = 0;
      (exEntry.sets || []).forEach((s) => {
        const w = Number(s.weight) || 0;
        const r = Number(s.reps) || 0;
        if (s.type === "W") {
          warmupSets += 1;
          return;
        }
        totalVolumeKg += w * r;
        totalSets += 1;
        totalReps += r;
        intensitySum += w;
        workingSetCount += 1;
        if (w > maxSessionWeight) maxSessionWeight = w;
      });

      const oldPR = Number(previousPRs[exEntry.exerciseId]) || 0;
      if (maxSessionWeight > oldPR && maxSessionWeight > 0) {
        newPRs.push({
          exerciseId: exEntry.exerciseId,
          name: exDef?.name || exEntry.exerciseId,
          newWeight: maxSessionWeight,
          oldWeight: oldPR,
          diff: oldPR > 0 ? (maxSessionWeight - oldPR).toFixed(1) : null,
        });
      }
    });

    return {
      title,
      dateStr,
      durationStr,
      totalVolumeKg,
      volumeTons: (totalVolumeKg / 1000).toFixed(2),
      totalSets,
      totalReps,
      warmupSets,
      avgIntensity: workingSetCount > 0 ? intensitySum / workingSetCount : 0,
      newPRs,
      anglesHit: Array.from(anglesSet),
    };
  }, [session, previousPRs, exerciseMap]);

  if (!isOpen || !session) return null;

  const renderReceiptToCanvas = () => {
    const cs = getComputedStyle(document.documentElement);
    const tok = (name, fallback) => cs.getPropertyValue(name).trim() || fallback;

    const canvas = document.createElement("canvas");
    const width = 640;
    const height = 880;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = tok("--color-base", "#090B10");
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = tok("--color-surface-1", "#11151E");
    ctx.roundRect(24, 24, width - 48, height - 48, 24);
    ctx.fill();

    ctx.strokeStyle = tok("--color-edge-strong", "#273043");
    ctx.lineWidth = 2;
    ctx.roundRect(24, 24, width - 48, height - 48, 24);
    ctx.stroke();

    ctx.fillStyle = tok("--color-brand", "#F97316");
    ctx.font = '800 18px "Barlow Condensed", "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText("GYMTRACKER · TRAINING LOG", 52, 74);

    ctx.fillStyle = tok("--color-ink", "#F8FAFC");
    ctx.font = '800 34px "Barlow Condensed", "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(metrics.title, 52, 128);

    ctx.fillStyle = tok("--color-ink-muted", "#94A3B8");
    ctx.font = '500 14px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(
      `${metrics.dateStr} · Duration ${metrics.durationStr}`,
      52,
      156,
    );

    const boxW = (width - 104 - 24) / 3;
    const statY = 192;
    const stats = [
      {
        label: "VOLUME",
        val: `${metrics.totalVolumeKg.toLocaleString()} kg`,
        sub: `${metrics.volumeTons} t`,
        color: tok("--color-brand", "#F97316"),
      },
      {
        label: "WORKING SETS",
        val: `${metrics.totalSets}`,
        sub: "completed",
        color: tok("--color-ink", "#F8FAFC"),
      },
      {
        label: "TOTAL REPS",
        val: `${metrics.totalReps}`,
        sub: `avg ${metrics.avgIntensity.toFixed(1)} kg`,
        color: tok("--color-info", "#38BDF8"),
      },
    ];

    stats.forEach((st, idx) => {
      const bx = 52 + idx * (boxW + 12);
      ctx.fillStyle = tok("--color-surface-2", "#171C28");
      ctx.roundRect(bx, statY, boxW, 96, 16);
      ctx.fill();

      ctx.fillStyle = tok("--color-ink-muted", "#94A3B8");
      ctx.font = '600 11px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(st.label, bx + 16, statY + 28);

      ctx.fillStyle = st.color;
      ctx.font = '800 24px "Barlow Condensed", "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(st.val, bx + 16, statY + 58);

      ctx.fillStyle = tok("--color-ink-subtle", "#7C8EA6");
      ctx.font = '500 12px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(st.sub, bx + 16, statY + 80);
    });

    let currentY = 336;
    ctx.fillStyle = tok("--color-highlight", "#F43F5E");
    ctx.font = '700 14px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText("PERSONAL RECORDS", 52, currentY);
    currentY += 16;

    if (metrics.newPRs.length > 0) {
      metrics.newPRs.slice(0, 4).forEach((pr) => {
        currentY += 36;
        ctx.fillStyle = tok("--color-surface-2", "#171C28");
        ctx.roundRect(52, currentY - 24, width - 104, 38, 12);
        ctx.fill();

        ctx.fillStyle = tok("--color-ink", "#F8FAFC");
        ctx.font = '600 14px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.fillText(pr.name, 68, currentY);

        ctx.fillStyle = tok("--color-highlight", "#F43F5E");
        ctx.font = '700 14px "Plus Jakarta Sans", system-ui, sans-serif';
        const prStr = `${pr.newWeight} kg${pr.diff ? ` (+${pr.diff})` : " PR"}`;
        ctx.fillText(
          prStr,
          width - 68 - ctx.measureText(prStr).width,
          currentY,
        );
      });
    } else {
      currentY += 28;
      ctx.fillStyle = tok("--color-ink-muted", "#94A3B8");
      ctx.font = '500 13px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText("Consistent working volume logged.", 52, currentY);
    }

    currentY += 56;
    ctx.fillStyle = tok("--color-brand", "#F97316");
    ctx.font = '700 14px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText("ANGLES COVERED", 52, currentY);
    currentY += 28;

    let badgeX = 52;
    metrics.anglesHit.forEach((angle) => {
      const label = getAngleLabel(angle).en;
      ctx.font = '600 12px "Plus Jakarta Sans", system-ui, sans-serif';
      const bW = ctx.measureText(label).width + 24;
      if (badgeX + bW > width - 52) {
        badgeX = 52;
        currentY += 34;
      }
      ctx.fillStyle = tok("--color-surface-2", "#171C28");
      ctx.roundRect(badgeX, currentY - 18, bW, 26, 13);
      ctx.fill();
      ctx.fillStyle = tok("--color-ink", "#F8FAFC");
      ctx.fillText(label, badgeX + 12, currentY);
      badgeX += bW + 8;
    });

    return canvas;
  };

  const handleShareOrSave = async () => {
    try {
      setIsExporting(true);
      const canvas = renderReceiptToCanvas();

      canvas.toBlob(async (blob) => {
        if (!blob) {
          setIsExporting(false);
          return;
        }

        const dateTag = new Date().toISOString().split("T")[0];
        const fileName = `workout-summary-${dateTag}.png`;
        const file = new File([blob], fileName, { type: "image/png" });

        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({
              title: `${metrics.title} — Session Summary`,
              text: `Completed ${metrics.title}: ${metrics.totalVolumeKg.toLocaleString()} kg across ${metrics.totalSets} sets.`,
              files: [file],
            });
            setExportNotice("Summary shared!");
            setTimeout(() => setExportNotice(null), 3000);
            setIsExporting(false);
            return;
          } catch (shareErr) {
            if (shareErr.name === "AbortError") {
              setIsExporting(false);
              return;
            }
          }
        }

        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        setExportNotice("Summary saved as PNG!");
        setTimeout(() => setExportNotice(null), 3500);
        setIsExporting(false);
      }, "image/png");
    } catch (err) {
      console.error("Receipt export error:", err);
      setIsExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/75 backdrop-blur-sm animate-fadeIn">
      <div
        role="dialog"
        aria-modal="true"
        className="relative w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-t-sheet sm:rounded-card bg-surface-1 border border-edge-strong shadow-elevated p-5 text-ink space-y-4 animate-slideUp"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <Badge tone="brand" dot>
              Session Complete
            </Badge>
            <h2 className="type-title text-ink mt-1">Cyber Receipt</h2>
          </div>
          <IconButton
            icon={X}
            label="Close modal"
            variant="ghost"
            onClick={onClose}
          />
        </div>

        <div
          ref={receiptCardRef}
          className="rounded-card border border-edge bg-surface-2/60 p-4 space-y-4"
        >
          <div className="flex items-start justify-between border-b border-edge pb-3 gap-2">
            <div className="min-w-0">
              <h3 className="type-section text-ink truncate">
                {metrics.title}
              </h3>
              <p className="type-caption text-ink-muted mt-0.5 flex items-center gap-2">
                <span>{metrics.dateStr}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-brand font-semibold">
                  <Clock size={12} aria-hidden="true" /> {metrics.durationStr}
                </span>
              </p>
            </div>
            <Badge tone="success">
              <CheckCircle2 size={11} aria-hidden="true" /> Saved
            </Badge>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="bg-surface-1 rounded-input p-2.5 border border-edge">
              <p className="type-label text-ink-subtle">Volume</p>
              <p className="text-base font-extrabold text-brand mt-0.5 tabular-nums">
                {metrics.totalVolumeKg.toLocaleString()}
                <span className="text-[11px] font-medium text-ink-muted ms-0.5">
                  kg
                </span>
              </p>
              <p className="text-[11px] text-ink-subtle tabular-nums">
                {metrics.volumeTons} t
              </p>
            </div>

            <div className="bg-surface-1 rounded-input p-2.5 border border-edge">
              <p className="type-label text-ink-subtle">Sets</p>
              <p className="text-base font-extrabold text-ink mt-0.5 tabular-nums">
                {metrics.totalSets}
              </p>
              <p className="text-[11px] text-ink-subtle">Working</p>
            </div>

            <div className="bg-surface-1 rounded-input p-2.5 border border-edge">
              <p className="type-label text-ink-subtle">Reps</p>
              <p className="text-base font-extrabold text-info mt-0.5 tabular-nums">
                {metrics.totalReps}
              </p>
              <p className="text-[11px] text-ink-subtle tabular-nums">
                Avg {metrics.avgIntensity.toFixed(1)} kg
              </p>
            </div>
          </div>

          {metrics.warmupSets > 0 && (
            <p className="text-[11px] text-ink-subtle text-center" role="note">
              * {metrics.warmupSets} warm-up set
              {metrics.warmupSets === 1 ? "" : "s"} excluded from working
              volume, sets &amp; records
            </p>
          )}

          <div className="space-y-2">
            <p className="type-label text-highlight flex items-center gap-1.5">
              <Trophy size={13} aria-hidden="true" />
              New PRs Broken Today
            </p>

            {metrics.newPRs.length > 0 ? (
              <div className="space-y-1.5">
                {metrics.newPRs.map((pr) => (
                  <div
                    key={pr.exerciseId}
                    className="flex items-center justify-between p-2.5 rounded-input bg-highlight/10 border border-highlight/30"
                  >
                    <span className="text-xs font-bold text-ink truncate me-2">
                      {pr.name}
                    </span>
                    <span className="text-xs font-extrabold text-highlight shrink-0 bg-surface-1 px-2.5 py-0.5 rounded-chip border border-highlight/35 tabular-nums">
                      {pr.newWeight} kg
                      {pr.diff && (
                        <span className="text-brand ms-1">(+{pr.diff})</span>
                      )}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-2.5 rounded-input bg-surface-1 border border-edge text-xs text-ink-muted flex items-center gap-2">
                <Flame
                  size={14}
                  className="text-warning shrink-0"
                  aria-hidden="true"
                />
                <span>Consistent working volume logged and saved.</span>
              </div>
            )}
          </div>

          {metrics.anglesHit.length > 0 && (
            <div className="space-y-2">
              <p className="type-label text-ink-muted flex items-center gap-1.5">
                <Activity size={13} className="text-brand" aria-hidden="true" />
                Angles Hit This Session
              </p>
              <div className="flex flex-wrap gap-1.5">
                {metrics.anglesHit.map((angle) => (
                  <span
                    key={angle}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-chip bg-surface-1 text-ink border border-edge"
                  >
                    <Layers
                      size={11}
                      className="text-brand"
                      aria-hidden="true"
                    />
                    {getAngleLabel(angle).en}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <Button
            variant="primary"
            size="lg"
            fullWidth
            loading={isExporting}
            iconLeft={Share2}
            onClick={handleShareOrSave}
          >
            Share / Save PNG
          </Button>

          {exportNotice && (
            <p className="text-center text-xs text-brand font-semibold animate-fadeIn">
              {exportNotice}
            </p>
          )}

          <Button variant="secondary" size="md" fullWidth onClick={onClose}>
            Done &amp; Return to Dashboard
          </Button>
        </div>
      </div>
    </div>
  );
}
