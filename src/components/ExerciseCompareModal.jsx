import { useMemo } from "react";
import { ArrowLeftRight, CheckCircle2, X, PlayCircle } from "lucide-react";
import Modal from "./Modal";
import ExerciseImage from "./ExerciseImage";
import AnatomyMuscleDiagram from "./AnatomyMuscleDiagram";
import { getAngleLabel } from "../utils/angleUtils";
import { getExerciseMediaInfo } from "../utils/imageUtil";
import { enrichExercise, getMuscleArLabel } from "../data/exerciseCatalog";
import { Button, IconButton } from "./ui";

const DIFFICULTY_LABELS = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
};

export default function ExerciseCompareModal({
  isOpen,
  onClose,
  selectedIds = [],
  allExercises = [],
  onChangeIds,
  onOpenDetails,
}) {
  const comparedExercises = useMemo(
    () =>
      selectedIds
        .map((id) => allExercises.find((ex) => ex.id === id))
        .filter(Boolean)
        .map(enrichExercise)
        .slice(0, 3),
    [selectedIds, allExercises],
  );

  const primaryAngle = comparedExercises[0]?.targetAngle || "";
  const angleLabel = getAngleLabel(primaryAngle);

  const anglePool = useMemo(() => {
    if (!primaryAngle) return allExercises;
    const sameAngle = allExercises.filter(
      (ex) => ex.targetAngle === primaryAngle,
    );
    return sameAngle.length > 0 ? sameAngle : allExercises;
  }, [allExercises, primaryAngle]);

  const handleReplaceSlot = (slotIdx, newId) => {
    if (!onChangeIds) return;
    const next = [...selectedIds];
    next[slotIdx] = newId;
    onChangeIds(Array.from(new Set(next)));
  };

  const handleRemoveSlot = (idToRemove) => {
    if (!onChangeIds) return;
    const next = selectedIds.filter((id) => id !== idToRemove);
    if (next.length === 0) onClose();
    else onChangeIds(next);
  };

  if (!isOpen || comparedExercises.length === 0) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Compare Alternatives"
      titleIcon={<ArrowLeftRight size={18} className="text-brand" />}
      maxWidth="max-w-5xl"
      position="bottom"
    >
      <div className="p-4 sm:p-6 space-y-5 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
          <div className="text-xs text-text-muted">
            Comparing{" "}
            <span className="font-bold text-text tabular-nums">
              {comparedExercises.length}
            </span>{" "}
            variations
            {angleLabel?.en && (
              <>
                {" · "}
                <span className="text-text font-medium">{angleLabel.en}</span>
                {angleLabel.ar && (
                  <span lang="ar" className="text-text-subtle">
                    {" "}
                    ({angleLabel.ar})
                  </span>
                )}
              </>
            )}
          </div>
          {comparedExercises.length < 3 &&
            anglePool.some((ex) => !selectedIds.includes(ex.id)) && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  const nextCandidate = anglePool.find(
                    (ex) => !selectedIds.includes(ex.id),
                  );
                  if (nextCandidate && onChangeIds) {
                    onChangeIds([...selectedIds, nextCandidate.id]);
                  }
                }}
              >
                + Add angle alternative
              </Button>
            )}
        </div>

        <div
          className={`grid gap-4 ${
            comparedExercises.length === 3
              ? "grid-cols-1 md:grid-cols-3"
              : "grid-cols-1 md:grid-cols-2"
          }`}
        >
          {comparedExercises.map((ex, idx) => {
            const media = getExerciseMediaInfo(ex);
            const primaryAnat = ex.anatomicalPrimary || [];
            const secondaryAnat = ex.anatomicalSecondary || [];
            return (
              <article
                key={ex.id}
                className="flex flex-col rounded-2xl border border-border bg-surface-1 overflow-hidden"
              >
                <div className="flex items-center justify-between gap-2 border-b border-border bg-surface-2 p-3">
                  <label className="sr-only" htmlFor={`compare-slot-${idx}`}>
                    Select exercise for comparison column {idx + 1}
                  </label>
                  <select
                    id={`compare-slot-${idx}`}
                    value={ex.id}
                    onChange={(e) => handleReplaceSlot(idx, e.target.value)}
                    className="min-h-10 min-w-0 flex-1 rounded-xl border border-border bg-surface-1 px-2.5 py-1.5 text-xs font-semibold text-text focus:border-brand focus:outline-none"
                  >
                    {anglePool.map((candidate) => (
                      <option
                        key={candidate.id}
                        value={candidate.id}
                        disabled={
                          candidate.id !== ex.id &&
                          selectedIds.includes(candidate.id)
                        }
                      >
                        {candidate.name}
                      </option>
                    ))}
                  </select>
                  {comparedExercises.length > 1 && (
                    <IconButton
                      size="sm"
                      variant="ghost"
                      onClick={() => handleRemoveSlot(ex.id)}
                      aria-label={`Remove ${ex.name} from comparison`}
                    >
                      <X size={14} />
                    </IconButton>
                  )}
                </div>

                <div className="p-3 space-y-2.5 border-b border-border">
                  {media.hasVerifiedAnatomy ? (
                    <div className="overflow-hidden rounded-xl border border-border bg-surface-2 aspect-[4/3]">
                      <img
                        src={media.anatomyUrl}
                        alt={`${ex.name} anatomical target muscles`}
                        className="h-full w-full object-contain"
                        loading="lazy"
                      />
                    </div>
                  ) : media.motionPosterUrl ? (
                    <div className="relative overflow-hidden rounded-xl border border-border bg-surface-2 aspect-[4/3]">
                      <img
                        src={media.motionPosterUrl}
                        alt={`${ex.name} 3D preview`}
                        className="h-full w-full object-contain"
                        loading="lazy"
                      />
                      {media.has3DAnimation && (
                        <span className="absolute top-2 start-2 inline-flex items-center gap-1 rounded-chip bg-surface-1/90 border border-brand/40 px-2 py-0.5 text-[10px] font-bold text-brand backdrop-blur-sm">
                          <PlayCircle size={11} aria-hidden="true" /> 3D
                        </span>
                      )}
                    </div>
                  ) : (
                    <ExerciseImage
                      exercise={ex}
                      className="aspect-[2/1] w-full rounded-xl border border-border bg-surface-2 p-1.5"
                    />
                  )}

                  {/* Compact Live Human Anatomy Map for instant comparison */}
                  <div className="rounded-xl border border-border bg-surface-2/40 p-2">
                    <AnatomyMuscleDiagram
                      primaryMuscles={primaryAnat}
                      secondaryMuscles={secondaryAnat}
                      size="sm"
                      showLegend={false}
                      interactive={false}
                    />
                  </div>
                </div>

                <div className="flex-1 p-3.5 space-y-3 text-xs">
                  <div>
                    <h3 className="text-sm font-bold text-text">{ex.name}</h3>
                    {ex.nameAr && (
                      <p lang="ar" dir="rtl" className="mt-0.5 text-text-muted">
                        {ex.nameAr}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-text-muted">
                    <span className="capitalize text-text font-medium">
                      {ex.equipmentList?.[0] || ex.equipment || "Bodyweight"}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {DIFFICULTY_LABELS[ex.difficulty] || "Intermediate"}
                    </span>
                    {ex.mechanic && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="capitalize">{ex.mechanic}</span>
                      </>
                    )}
                    {ex.met && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{ex.met} MET</span>
                      </>
                    )}
                    {media.hasVerifiedAnatomy && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-brand font-semibold">
                          <CheckCircle2 size={12} aria-hidden="true" />
                          Verified
                        </span>
                      </>
                    )}
                  </div>

                  <dl className="space-y-2 border-t border-border pt-2.5">
                    <div>
                      <dt className="text-[11px] font-semibold text-text-subtle">
                        Primary Target
                      </dt>
                      <dd className="mt-0.5 text-text">
                        {primaryAnat
                          .map((m) =>
                            getMuscleArLabel(m)
                              ? `${m} (${getMuscleArLabel(m)})`
                              : m,
                          )
                          .join(", ") || ex.primaryTarget || ex.muscle}
                      </dd>
                    </div>
                    {secondaryAnat.length > 0 && (
                      <div>
                        <dt className="text-[11px] font-semibold text-text-subtle">
                          Secondary Synergists
                        </dt>
                        <dd className="mt-0.5 text-text-muted">
                          {secondaryAnat.join(", ")}
                        </dd>
                      </div>
                    )}
                    {ex.movementPattern?.length > 0 && (
                      <div>
                        <dt className="text-[11px] font-semibold text-text-subtle">
                          Movement Pattern
                        </dt>
                        <dd className="mt-0.5 text-text-muted">
                          {ex.movementPattern.join(", ")}
                        </dd>
                      </div>
                    )}
                    {ex.jointAction && (
                      <div>
                        <dt className="text-[11px] font-semibold text-text-subtle">
                          Joint Action
                        </dt>
                        <dd className="mt-0.5 text-text-muted">
                          {ex.jointAction}
                        </dd>
                      </div>
                    )}
                  </dl>

                  {onOpenDetails && (
                    <Button
                      variant="secondary"
                      size="sm"
                      fullWidth
                      onClick={() => {
                        onClose();
                        onOpenDetails(ex.id);
                      }}
                    >
                      Open full guide
                    </Button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </Modal>
  );
}
