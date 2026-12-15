import { useState } from "react";
import {
  AlertTriangle,
  ArrowLeftRight,
  ZoomIn,
  Layers,
} from "lucide-react";
import Modal from "./Modal";
import ExerciseImage from "./ExerciseImage";
import ImageLightbox from "./ImageLightbox";
import { getExerciseMediaInfo } from "../utils/imageUtil";
import { getAngleLabel } from "../utils/angleUtils";
import { Button } from "./ui";

const DIFFICULTY_LABELS = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
};

export default function ExerciseDetails({
  exercise,
  isOpen,
  onClose,
  onCompareAlternatives,
}) {
  const [anatomyZoomOpen, setAnatomyZoomOpen] = useState(false);

  if (!exercise) return null;

  const media = getExerciseMediaInfo(exercise);
  const angleLabel = getAngleLabel(exercise.targetAngle);

  const metaParts = [
    exercise.muscle,
    angleLabel?.en || null,
    exercise.equipment ? exercise.equipment : null,
    exercise.difficulty
      ? DIFFICULTY_LABELS[exercise.difficulty] || exercise.difficulty
      : null,
  ].filter(Boolean);

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={exercise.name}
        maxWidth="max-w-xl"
        position="bottom"
      >
        <div className="p-4 sm:p-5 space-y-5 text-sm">
          <div className="space-y-1">
            {exercise.nameAr && (
              <p lang="ar" dir="rtl" className="text-text-muted">
                {exercise.nameAr}
              </p>
            )}
            <p className="text-xs text-text-subtle capitalize">
              {metaParts.join(" · ")}
            </p>
          </div>

          {media.hasVerifiedAnatomy ? (
            <section
              aria-label="Targeted anatomy illustration"
              className="space-y-2"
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
                <span className="text-[11px] text-text-subtle">
                  Tap to zoom
                </span>
              </div>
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
                    <ZoomIn size={12} aria-hidden="true" /> Zoom
                  </span>
                </button>

                <div className="border-t border-border bg-surface-1 px-3 py-2.5 space-y-1.5 text-xs">
                  <div className="flex items-start gap-2">
                    <span
                      className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-highlight"
                      aria-hidden="true"
                    />
                    <p className="text-text-muted leading-snug">
                      <span className="font-semibold text-text">Primary:</span>{" "}
                      {exercise.primaryTarget || exercise.muscle}
                    </p>
                  </div>
                  {exercise.secondaryMuscles?.length > 0 && (
                    <div className="flex items-start gap-2">
                      <span
                        className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-warning"
                        aria-hidden="true"
                      />
                      <p className="text-text-muted leading-snug">
                        <span className="font-semibold text-text">
                          Secondary:
                        </span>{" "}
                        {exercise.secondaryMuscles.join(", ")}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </section>
          ) : (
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

          <section className="space-y-2">
            <h3 className="font-bold text-text">How to do it</h3>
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

          <section className="rounded-2xl border border-border bg-surface-2 p-3.5 space-y-1.5">
            <h3 className="font-bold text-text">Muscles worked</h3>
            <p className="text-text font-medium">
              {exercise.primaryTarget || exercise.muscle}
            </p>
            {exercise.secondaryMuscles?.length > 0 && (
              <p className="text-text-muted text-xs">
                Also involves: {exercise.secondaryMuscles.join(", ")}
              </p>
            )}
            {exercise.jointAction && (
              <p className="text-text-subtle text-xs">{exercise.jointAction}</p>
            )}
          </section>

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

          <p className="text-xs text-text-subtle leading-relaxed">
            Visuals illustrate the movement pattern, not every detail of safe
            technique. Use a controlled range of motion and stop if you feel
            sharp pain.
          </p>

          {onCompareAlternatives && (
            <Button
              variant="primary"
              fullWidth
              onClick={() => onCompareAlternatives(exercise)}
            >
              <ArrowLeftRight size={16} aria-hidden="true" />
              Compare same-angle alternatives
            </Button>
          )}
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
