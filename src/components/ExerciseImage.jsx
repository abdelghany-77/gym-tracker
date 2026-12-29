import { useMemo, useState } from "react";
import { ImageOff, ZoomIn } from "lucide-react";
import {
  getExerciseDisplayImageUrl,
  getExerciseImageUrl,
  getExerciseMediaInfo,
} from "../utils/imageUtil";
import { enrichExercise } from "../data/exerciseCatalog";
import AnatomyMuscleDiagram from "./AnatomyMuscleDiagram";
import TalktoFitThumbnail from "./TalktoFitThumbnail";
import ImageLightbox from "./ImageLightbox";

/**
 * Renders the authentic 3D exercise preview snapshot for TalktoFit exercises
 * (athlete + bench/barbell/machine + highlighted muscles), prioritizing explicit
 * custom user images, and falling back cleanly to anatomy plates or SVG diagrams
 * when WebGL or network assets are unavailable.
 */
export default function ExerciseImage({
  exercise: rawExercise,
  className = "",
  compact = false,
  loading = "lazy",
  zoomable = false,
  preferAnatomyPlate = false,
}) {
  const exercise = useMemo(() => enrichExercise(rawExercise), [rawExercise]);
  const media = useMemo(() => getExerciseMediaInfo(exercise), [exercise]);
  const customImageSrc = getExerciseImageUrl(exercise);
  const displaySrc = getExerciseDisplayImageUrl(exercise);
  const [failedSrc, setFailedSrc] = useState(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const primaryAnat = exercise?.anatomicalPrimary || [];
  const secondaryAnat = exercise?.anatomicalSecondary || [];
  const canRenderAnatomyFallback =
    primaryAnat.length > 0 || Boolean(exercise?.muscle);

  const src = preferAnatomyPlate ? displaySrc : customImageSrc || displaySrc;
  const staticAvailable = Boolean(src) && failedSrc !== src;

  const staticFallbackEl = staticAvailable ? (
    <img
      src={src}
      alt={`${exercise.name} demonstration`}
      className="h-full w-full object-contain"
      loading={loading}
      decoding="async"
      onError={() => setFailedSrc(src)}
    />
  ) : canRenderAnatomyFallback ? (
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
  );

  // Use real 3D exercise snapshot whenever available (unless custom image uploaded or static anatomy forced)
  const use3DThumbnail =
    !preferAnatomyPlate &&
    !customImageSrc &&
    !zoomable &&
    media.has3DAnimation &&
    Boolean(media.talktofitId);

  if (use3DThumbnail) {
    return (
      <div
        className={`exercise-image flex items-center justify-center overflow-hidden ${className}`}
      >
        <TalktoFitThumbnail
          talktofitId={media.talktofitId}
          exerciseName={exercise?.name || "Exercise"}
          muscles={media.talktofitMuscles}
          compact={compact}
          fallback={staticFallbackEl}
        />
      </div>
    );
  }

  if (!zoomable || !staticAvailable) {
    return (
      <div
        className={`exercise-image flex items-center justify-center overflow-hidden ${className}`}
      >
        {staticFallbackEl}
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
        {staticFallbackEl}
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
