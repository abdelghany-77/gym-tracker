import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeftRight,
  ZoomIn,
  Layers,
  Star,
  Plus,
  Play,
  Check,
  Trophy,
  FolderPlus,
  Flame,
  Repeat,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import Modal from "./Modal";
import ExerciseImage from "./ExerciseImage";
import ExerciseVideoPlayer from "./ExerciseVideoPlayer";
import AnatomyMuscleDiagram from "./AnatomyMuscleDiagram";
import ImageLightbox from "./ImageLightbox";
import { getExerciseMediaInfo } from "../utils/imageUtil";
import { getAngleLabel } from "../utils/angleUtils";
import {
  enrichExercise,
  getMuscleArLabel,
  getPatternArLabel,
  getDifficultyArLabel,
  MOVEKIT_ATTRIBUTION,
} from "../data/exerciseCatalog";
import useWorkoutStore from "../store/workoutStore";
import { formatWeight, useWeightUnit } from "../utils/uiPreferences";
import { Badge, Button, SegmentedControl } from "./ui";

const DIFFICULTY_LABELS = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
};

function findLastLog(exerciseId, history) {
  if (!exerciseId || !history?.length) return null;
  for (let i = history.length - 1; i >= 0; i--) {
    const session = history[i];
    const match = (session.exercises || []).find(
      (e) => e.exerciseId === exerciseId && e.sets?.length > 0,
    );
    if (match) {
      const best = match.sets.reduce(
        (acc, s) => {
          const w = Number(s.weight) || 0;
          const r = Number(s.reps) || 0;
          return w > acc.w ? { w, r } : acc;
        },
        { w: 0, r: 0 },
      );
      return { date: session.date, best };
    }
  }
  return null;
}

export default function ExerciseDetails({
  exercise: rawExercise,
  isOpen,
  onClose,
  onCompareAlternatives,
}) {
  const navigate = useNavigate();
  const [unit] = useWeightUnit();
  const exercise = useMemo(() => enrichExercise(rawExercise), [rawExercise]);

  const favoriteExercises = useWorkoutStore((s) => s.favoriteExercises || []);
  const toggleFavoriteExercise = useWorkoutStore((s) => s.toggleFavoriteExercise);
  const personalRecords = useWorkoutStore((s) => s.personalRecords);
  const history = useWorkoutStore((s) => s.history);
  const activeWorkout = useWorkoutStore((s) => s.activeWorkout);
  const addExerciseToWorkout = useWorkoutStore((s) => s.addExerciseToWorkout);
  const startQuickWorkout = useWorkoutStore((s) => s.startQuickWorkout);
  const programs = useWorkoutStore((s) => s.programs);
  const updateProgram = useWorkoutStore((s) => s.updateProgram);

  const [anatomyZoomOpen, setAnatomyZoomOpen] = useState(false);
  const [showProgramPicker, setShowProgramPicker] = useState(false);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [prevExId, setPrevExId] = useState(exercise?.id);

  const media = useMemo(() => getExerciseMediaInfo(exercise), [exercise]);

  const defaultTab = media.has3DAnimation ? "motion" : "anatomy";
  const [activeTab, setActiveTab] = useState(defaultTab);

  const lastLog = findLastLog(exercise?.id, history);

  if (exercise?.id !== prevExId) {
    setPrevExId(exercise?.id);
    setActiveTab(media.has3DAnimation ? "motion" : "anatomy");
    setShowProgramPicker(false);
    setAddedFeedback(false);
    setAnatomyZoomOpen(false);
  }

  if (!exercise) return null;

  const isFavorite = favoriteExercises.includes(exercise.id);
  const prWeight = Number(personalRecords?.[exercise.id]) || 0;
  const angleLabel = getAngleLabel(exercise.targetAngle);
  const primaryAnat = exercise.anatomicalPrimary || [];
  const secondaryAnat = exercise.anatomicalSecondary || [];
  const diffLabel =
    DIFFICULTY_LABELS[exercise.difficulty] || exercise.difficulty || "Intermediate";
  const diffAr = getDifficultyArLabel(exercise.difficulty || "intermediate");

  const visualTabs = [
    ...(media.has3DAnimation ? [{ value: "motion", label: "3D Motion" }] : []),
    { value: "anatomy", label: "Anatomy" },
    ...(media.fallbackImageUrl ? [{ value: "form", label: "Form" }] : []),
  ];
  const effectiveTab = visualTabs.some((t) => t.value === activeTab)
    ? activeTab
    : visualTabs[0]?.value || "anatomy";

  const metaParts = [
    exercise.muscle,
    angleLabel?.en || null,
    exercise.equipmentList?.[0] || exercise.equipment || null,
    diffLabel,
  ].filter(Boolean);

  const handleAddToActiveWorkout = () => {
    addExerciseToWorkout(exercise.id);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1800);
  };

  const handleStartQuickWorkout = () => {
    startQuickWorkout({
      name: `${exercise.name} Session`,
      exerciseIds: [exercise.id],
    });
    onClose?.();
    navigate("/workout/active");
  };

  const handleToggleProgram = (program) => {
    const current = program.exercises || [];
    const exists = current.includes(exercise.id);
    const updated = exists
      ? current.filter((id) => id !== exercise.id)
      : [...current, exercise.id];
    updateProgram(program.id, { exercises: updated });
  };

  const usesMovekit =
    exercise.source === "movekit" ||
    exercise.source === "curated+movekit" ||
    media.has3DAnimation;

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={exercise.name}
        maxWidth="max-w-2xl"
        position="bottom"
      >
        <div className="p-4 sm:p-5 space-y-5 text-sm">
          {/* Header: Arabic name, meta, Favorite star */}
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1 min-w-0">
              {exercise.nameAr && (
                <p
                  lang="ar"
                  dir="rtl"
                  className="text-base font-semibold text-ink-muted leading-snug"
                >
                  {exercise.nameAr}
                </p>
              )}
              <p className="text-xs text-text-subtle capitalize">
                {metaParts.join(" · ")}
                {diffAr ? ` · ${diffAr}` : ""}
              </p>
            </div>

            {toggleFavoriteExercise && (
              <button
                type="button"
                onClick={() => toggleFavoriteExercise(exercise.id)}
                aria-pressed={isFavorite}
                aria-label={
                  isFavorite ? "Remove from favorites" : "Add to favorites"
                }
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                  isFavorite
                    ? "border-warning/50 bg-warning/15 text-warning"
                    : "border-border bg-surface-2 text-text-muted hover:text-text"
                }`}
              >
                <Star
                  size={18}
                  fill={isFavorite ? "currentColor" : "none"}
                  aria-hidden="true"
                />
              </button>
            )}
          </div>

          {/* Visual Mode Switcher */}
          {visualTabs.length > 1 && (
            <SegmentedControl
              ariaLabel="Exercise visual view"
              value={effectiveTab}
              onChange={setActiveTab}
              options={visualTabs}
              size="sm"
              fullWidth
            />
          )}

          {/* ── 3D Motion Tab ── */}
          {effectiveTab === "motion" && media.has3DAnimation && (
            <div className="space-y-3">
              <ExerciseVideoPlayer
                src={media.motionVideoUrl}
                poster={media.motionPosterUrl}
                exerciseName={exercise.name}
                durationSec={exercise.durationSeconds}
                attribution="MoveKit 3D Preview · CC BY 4.0"
              />

              {/* Simultaneous compact anatomical target card below 3D video */}
              <div className="rounded-2xl border border-border bg-surface-2/60 p-3.5 flex flex-col sm:flex-row items-center gap-4">
                <div className="shrink-0 w-full sm:w-[200px]">
                  <AnatomyMuscleDiagram
                    primaryMuscles={primaryAnat}
                    secondaryMuscles={secondaryAnat}
                    size="sm"
                    showLegend={false}
                    interactive
                  />
                </div>
                <div className="flex-1 w-full space-y-2 text-xs">
                  <h3 className="font-bold text-text flex items-center gap-1.5">
                    <Layers size={14} className="text-highlight" aria-hidden="true" />
                    Targeted Muscles · العضلات المستهدفة
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {primaryAnat.map((m) => (
                      <span
                        key={m}
                        className="inline-flex items-center gap-1.5 rounded-chip border border-highlight/40 bg-highlight/12 px-2.5 py-1 text-[11px] font-semibold text-text"
                      >
                        <span className="h-2 w-2 rounded-full bg-highlight" aria-hidden="true" />
                        {m}
                        {getMuscleArLabel(m) && (
                          <span lang="ar" dir="rtl" className="text-ink-muted font-normal">
                            · {getMuscleArLabel(m)}
                          </span>
                        )}
                      </span>
                    ))}
                  </div>
                  {secondaryAnat.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {secondaryAnat.map((m) => (
                        <span
                          key={m}
                          className="inline-flex items-center gap-1.5 rounded-chip border border-warning/35 bg-warning/10 px-2 py-0.5 text-[11px] text-text-muted"
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-warning" aria-hidden="true" />
                          {m}
                          {getMuscleArLabel(m) && (
                            <span lang="ar" dir="rtl" className="text-text-subtle">
                              · {getMuscleArLabel(m)}
                            </span>
                          )}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ── Human Anatomy Tab ── */}
          {effectiveTab === "anatomy" && (
            <section
              aria-label="Targeted anatomy illustration"
              className="space-y-3"
            >
              <div className="flex items-center justify-between text-xs">
                <h3 className="font-bold text-text flex items-center gap-1.5">
                  <Layers
                    size={14}
                    className="text-highlight"
                    aria-hidden="true"
                  />
                  Targeted Anatomy
                </h3>
                <span lang="ar" dir="rtl" className="text-[11px] text-text-subtle">
                  التشريح العضلي المستهدف
                </span>
              </div>

              {/* Interactive Front + Back 16-muscle SVG Atlas */}
              <div className="rounded-2xl border border-border bg-surface-2/50 p-4 space-y-3">
                <AnatomyMuscleDiagram
                  primaryMuscles={primaryAnat}
                  secondaryMuscles={secondaryAnat}
                  size="md"
                  showLegend
                  interactive
                />

                <div className="border-t border-border pt-3 space-y-1.5 text-xs">
                  <div className="flex items-start gap-2">
                    <span
                      className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-highlight"
                      aria-hidden="true"
                    />
                    <p className="text-text-muted leading-snug">
                      <span className="font-semibold text-text">Primary:</span>{" "}
                      {exercise.primaryTarget || primaryAnat.join(", ") || exercise.muscle}
                    </p>
                  </div>
                  {(exercise.secondaryMuscles?.length > 0 || secondaryAnat.length > 0) && (
                    <div className="flex items-start gap-2">
                      <span
                        className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-warning"
                        aria-hidden="true"
                      />
                      <p className="text-text-muted leading-snug">
                        <span className="font-semibold text-text">
                          Secondary:
                        </span>{" "}
                        {(exercise.secondaryMuscles?.length > 0
                          ? exercise.secondaryMuscles
                          : secondaryAnat
                        ).join(", ")}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Verified Anatomy Illustration Plate when available */}
              {media.hasVerifiedAnatomy && (
                <div className="overflow-hidden rounded-2xl border border-border bg-base">
                  <button
                    type="button"
                    onClick={() => setAnatomyZoomOpen(true)}
                    aria-label={`Zoom ${exercise.name} anatomical muscle diagram`}
                    className="group relative block aspect-[4/3] w-full overflow-hidden bg-surface-2"
                  >
                    <img
                      src={media.anatomyUrl}
                      alt={`${exercise.name} anatomical illustration highlighting ${exercise.primaryTarget || exercise.muscle}`}
                      className="h-full w-full object-contain"
                      loading="eager"
                    />
                    <span className="absolute bottom-2 end-2 flex items-center gap-1 rounded-lg bg-black/75 px-2.5 py-1 text-[11px] font-semibold text-white opacity-90 transition-opacity group-hover:opacity-100">
                      <ZoomIn size={12} aria-hidden="true" /> Zoom plate
                    </span>
                  </button>
                </div>
              )}
            </section>
          )}

          {/* ── Form Guide Tab ── */}
          {effectiveTab === "form" && media.fallbackImageUrl && (
            <div className="space-y-2">
              <ExerciseImage
                exercise={exercise}
                className="w-full aspect-[2/1] rounded-2xl border border-border bg-surface-2"
                zoomable
              />
              <p className="text-xs text-text-subtle">
                Static reference preview — tap image to inspect in full screen.
              </p>
            </div>
          )}

          {/* Pro Exercise Intelligence Badges */}
          <div className="flex flex-wrap gap-1.5">
            {exercise.movementPattern?.map((pattern) => (
              <Badge key={pattern} tone="neutral">
                {pattern}
                {getPatternArLabel(pattern) ? ` · ${getPatternArLabel(pattern)}` : ""}
              </Badge>
            ))}
            {exercise.mechanic && (
              <Badge tone="brand" className="capitalize">
                {exercise.mechanic}
              </Badge>
            )}
            {exercise.forceType && (
              <Badge tone="info" className="capitalize">
                {exercise.forceType}
              </Badge>
            )}
            {exercise.isUnilateral && (
              <Badge tone="warning">
                <Repeat size={11} aria-hidden="true" /> Unilateral
              </Badge>
            )}
            {exercise.met && (
              <Badge tone="neutral">
                <Flame size={11} aria-hidden="true" /> {exercise.met} MET
              </Badge>
            )}
            {exercise.equipmentAr?.length > 0 && (
              <Badge tone="neutral">
                {exercise.equipmentList?.join(", ")}
                <span lang="ar" dir="rtl" className="ms-1 text-text-subtle">
                  ({exercise.equipmentAr.join("، ")})
                </span>
              </Badge>
            )}
          </div>

          {/* Athlete Personal Stats Strip */}
          {(prWeight > 0 || lastLog) && (
            <div className="grid grid-cols-2 gap-2.5 rounded-2xl border border-border bg-surface-2/70 p-3 text-xs">
              <div>
                <p className="text-text-subtle flex items-center gap-1">
                  <Trophy size={12} className="text-highlight" aria-hidden="true" />
                  Personal Record
                </p>
                <p className="mt-0.5 text-sm font-extrabold text-text tabular-nums">
                  {prWeight > 0 ? formatWeight(prWeight, unit) : "—"}
                </p>
              </div>
              <div>
                <p className="text-text-subtle">Last Logged</p>
                <p className="mt-0.5 text-sm font-bold text-text tabular-nums">
                  {lastLog?.best?.w > 0
                    ? `${formatWeight(lastLog.best.w, unit)} × ${lastLog.best.r}`
                    : "Not logged yet"}
                </p>
              </div>
            </div>
          )}

          {/* Pro Quick Actions Bar */}
          <div className="space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {activeWorkout ? (
                <Button
                  variant="primary"
                  fullWidth
                  onClick={handleAddToActiveWorkout}
                >
                  {addedFeedback ? (
                    <>
                      <Check size={16} aria-hidden="true" />
                      Added to Session!
                    </>
                  ) : (
                    <>
                      <Plus size={16} aria-hidden="true" />
                      Add to Active Workout
                    </>
                  )}
                </Button>
              ) : (
                <Button
                  variant="primary"
                  fullWidth
                  onClick={handleStartQuickWorkout}
                >
                  <Play size={15} fill="currentColor" aria-hidden="true" />
                  Start Quick Workout
                </Button>
              )}

              <Button
                variant="secondary"
                fullWidth
                onClick={() => setShowProgramPicker((v) => !v)}
                aria-expanded={showProgramPicker}
              >
                <FolderPlus size={16} aria-hidden="true" />
                Add to Program
                {showProgramPicker ? (
                  <ChevronUp size={14} aria-hidden="true" />
                ) : (
                  <ChevronDown size={14} aria-hidden="true" />
                )}
              </Button>
            </div>

            {showProgramPicker && (
              <div className="rounded-xl border border-border bg-surface-2 p-2.5 space-y-1.5">
                <p className="text-[11px] font-semibold text-text-muted px-1">
                  Toggle in your active training plan days:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {Object.values(programs || {}).map((prog) => {
                    const included = (prog.exercises || []).includes(exercise.id);
                    return (
                      <button
                        key={prog.id}
                        type="button"
                        onClick={() => handleToggleProgram(prog)}
                        aria-pressed={included}
                        className={`flex min-h-10 items-center justify-between gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                          included
                            ? "border-brand/50 bg-brand/12 text-brand"
                            : "border-border bg-surface-1 text-text-muted hover:text-text"
                        }`}
                      >
                        <span className="truncate">{prog.name}</span>
                        {included ? (
                          <Check size={14} aria-hidden="true" />
                        ) : (
                          <Plus size={14} aria-hidden="true" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Bilingual Execution Guide */}
          <section className="space-y-2.5">
            <h3 className="font-bold text-text flex items-center justify-between gap-2">
              <span>How to do it</span>
              <span lang="ar" dir="rtl" className="text-xs font-semibold text-text-muted">
                طريقة الأداء
              </span>
            </h3>

            {exercise.descriptionAr && (
              <div
                lang="ar"
                dir="rtl"
                className="rounded-xl border border-border bg-surface-2/80 p-3 text-sm leading-relaxed text-ink"
              >
                {exercise.descriptionAr}
              </div>
            )}

            {exercise.setupAlignment && (
              <p className="text-text-muted leading-relaxed">
                {exercise.setupAlignment}
              </p>
            )}
            {exercise.tips && (
              <p className="text-text-muted leading-relaxed">{exercise.tips}</p>
            )}
            {exercise.executionCues?.length > 0 && (
              <ol className="list-decimal ps-5 space-y-1.5 text-text-muted leading-relaxed">
                {exercise.executionCues.map((cue, index) => (
                  <li key={index}>{cue}</li>
                ))}
              </ol>
            )}
          </section>

          {exercise.jointAction && (
            <section className="rounded-2xl border border-border bg-surface-2 p-3.5 space-y-1">
              <h3 className="font-bold text-text text-xs">Biomechanics &amp; Joint Action</h3>
              <p className="text-text-muted text-xs">{exercise.jointAction}</p>
            </section>
          )}

          {exercise.commonMistakes?.length > 0 && (
            <section className="space-y-2">
              <h3 className="font-bold text-text flex items-center gap-2">
                <AlertTriangle
                  size={16}
                  className="text-warning"
                  aria-hidden="true"
                />
                Common mistakes
              </h3>
              <ul className="list-disc ps-5 space-y-1.5 text-text-muted">
                {exercise.commonMistakes.map((mistake, index) => (
                  <li key={index}>{mistake}</li>
                ))}
              </ul>
            </section>
          )}

          {onCompareAlternatives && (
            <Button
              variant="secondary"
              fullWidth
              onClick={() => onCompareAlternatives(exercise)}
            >
              <ArrowLeftRight size={16} aria-hidden="true" />
              Compare same-angle alternatives
            </Button>
          )}

          <p className="text-[11px] text-text-subtle leading-relaxed">
            Visuals illustrate the movement pattern, not every detail of safe
            technique. Use a controlled range of motion and stop if you feel
            sharp pain.
            {usesMovekit && (
              <>
                {" "}
                Exercise data &amp; 3D preview metadata by{" "}
                <a
                  href={MOVEKIT_ATTRIBUTION.url}
                  target="_blank"
                  rel="noreferrer"
                  className="underline hover:text-text"
                >
                  MoveKit
                </a>{" "}
                ({MOVEKIT_ATTRIBUTION.license}).
              </>
            )}
          </p>
        </div>
      </Modal>

      {media.anatomyUrl && (
        <ImageLightbox
          src={media.anatomyUrl}
          alt={`${exercise.name} anatomical target muscles`}
          isOpen={anatomyZoomOpen}
          onClose={() => setAnatomyZoomOpen(false)}
        />
      )}
    </>
  );
}
