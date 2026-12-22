import { useMemo, useState } from "react";
import { ImageOff, ZoomIn } from "lucide-react";
import { getExerciseDisplayImageUrl } from "../utils/imageUtil";
import { enrichExercise } from "../data/exerciseCatalog";
import AnatomyMuscleDiagram from "./AnatomyMuscleDiagram";
import ImageLightbox from "./ImageLightbox";

/**
 * Renders the unified 3D poster or offline Anatomy plate for an exercise,
 * gracefully falling back to the interactive vector Anatomy SVG diagram
 * whenever offline or no raster asset exists (zero broken image icons).
 */
export default function ExerciseImage({
  exercise: rawExercise,
  className = "",
  compact = false,
  loading = "lazy",
  zoomable = false,
}) {
  const exercise = useMemo(() => enrichExercise(rawExercise), [rawExercise]);
  const src = getExerciseDisplayImageUrl(exercise);
  const [failedSrc, setFailedSrc] = useState(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const unavailable = !src || failedSrc === src;

  const primaryAnat = exercise?.anatomicalPrimary || [];
  const secondaryAnat = exercise?.anatomicalSecondary || [];
  const canRenderAnatomyFallback =
    primaryAnat.length > 0 || Boolean(exercise?.muscle);

  const imageEl = unavailable ? (
    canRenderAnatomyFallback ? (
      <div
        role="img"
        aria-label={`${exercise?.name || "Exercise"} anatomical target muscles`}
        className="flex h-full w-full items-center justify-center p-1"
      >
        <AnatomyMuscleDiagram
          primaryMuscles={primaryAnat}
          secondaryMuscles={secondaryAnat}
          size="sm"
          showLegend={false}
          interactive={false}
        />
      </div>
    ) : (
      <div
        role="img"
        aria-label={`${exercise?.name || "Exercise"}: image unavailable`}
        className="flex h-full w-full flex-col items-center justify-center gap-2 p-2 text-center text-text-subtle"
      >
        <ImageOff size={compact ? 20 : 28} aria-hidden="true" />
        {!compact && <span className="text-xs font-medium">Image unavailable</span>}
      </div>
    )
  ) : (
    <img
      src={src}
      alt={`${exercise.name} demonstration`}
      className="h-full w-full object-contain"
      loading={loading}
      decoding="async"
      onError={() => setFailedSrc(src)}
    />
  );

  if (!zoomable || unavailable) {
    return (
      <div
        className={`exercise-image flex items-center justify-center overflow-hidden ${className}`}
      >
        {imageEl}
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setLightboxOpen(true)}
        className={`exercise-image group relative flex items-center justify-center overflow-hidden ${className}`}
        aria-label={`Zoom ${exercise?.name || "exercise"} image`}
      >
        {imageEl}
        <span className="absolute bottom-2 end-2 flex items-center gap-1 rounded-full bg-black/70 px-2.5 py-1 text-[10px] font-semibold text-white opacity-85 transition-opacity group-hover:opacity-100">
          <ZoomIn size={11} aria-hidden="true" /> Zoom
        </span>
      </button>
      <ImageLightbox
        src={src}
        alt={`${exercise.name} demonstration`}
        isOpen={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
      />
    </>
  );
}
