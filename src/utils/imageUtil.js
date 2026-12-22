import { exercisesDatabase } from "../data/exercises";
import { PILOT_MEDIA_REGISTRY } from "../data/pilotMediaData";
import { SUPPLEMENTAL_MEDIA_REGISTRY } from "../data/supplementalMediaData";
import {
  getMatchedMovekitForExercise,
  getMovekitPosterUrl,
  getMovekitVideoUrl,
} from "../data/exerciseCatalog";

const builtInExercises = new Map(
  exercisesDatabase.map((exercise) => [exercise.id, exercise]),
);

const LEGACY_STATIC_PNG_RE = /^\/?exercises\/.+\.png$/i;

/**
 * Resolves the correct path for local assets, accounting for the Vite base path.
 * Works cleanly with relative base "./" inside Capacitor WebView and GitHub Pages.
 */
export const getImageUrl = (path) => {
  if (typeof path !== "string" || !path.trim()) return undefined;
  if (path.startsWith("http") || path.startsWith("data:")) return path;

  const base = import.meta.env.BASE_URL;
  const cleanPath = path.startsWith("/") ? path.slice(1) : path;
  if (base === "/") return `/${cleanPath}`;
  return `${base}${cleanPath}`;
};

/**
 * Resolves the verified exercise-specific anatomical illustration URL.
 * Returns undefined unless anatomy.status === "verified".
 */
export const getExerciseAnatomyUrl = (exercise) => {
  if (!exercise?.id) return undefined;
  const entry = PILOT_MEDIA_REGISTRY[exercise.id];
  if (!entry || entry.anatomy?.status !== "verified") return undefined;
  return getImageUrl(entry.anatomy.path);
};

/**
 * Resolves a supplemental anatomical illustration for built-in exercises.
 */
export const getExerciseSupplementalUrl = (exercise) => {
  if (!exercise?.id) return undefined;
  const entry = SUPPLEMENTAL_MEDIA_REGISTRY[exercise.id];
  if (!entry?.path) return undefined;
  return getImageUrl(entry.path);
};

/**
 * Resolves 3D animation URLs (poster + looping MP4 preview)
 * without polluting the legacy `videoUrl` field.
 */
const resolveMovekitMotion = (exercise) => {
  if (!exercise) return { motionVideoUrl: undefined, motionPosterUrl: undefined };

  if (exercise.motionVideoUrl || exercise.motionPosterUrl) {
    return {
      motionVideoUrl: exercise.motionVideoUrl,
      motionPosterUrl: exercise.motionPosterUrl || exercise.posterUrl,
    };
  }

  const slug =
    exercise.movekitSlug || getMatchedMovekitForExercise(exercise.id)?.slug;
  if (!slug) return { motionVideoUrl: undefined, motionPosterUrl: undefined };

  return {
    motionVideoUrl: getMovekitVideoUrl(slug),
    motionPosterUrl: getMovekitPosterUrl(slug),
  };
};

/**
 * Computes anatomical & 3D motion media status for an exercise.
 * Legacy /exercises/*.png static strips have been retired in favor of
 * 3D Motion + Verified/Supplemental Anatomy plates + Interactive SVG Atlas.
 */
export const getExerciseMediaInfo = (exercise) => {
  const entry = exercise?.id ? PILOT_MEDIA_REGISTRY[exercise.id] : null;
  const hasVerifiedAnatomy = entry?.anatomy?.status === "verified";
  const { motionVideoUrl, motionPosterUrl } = resolveMovekitMotion(exercise);
  const has3DAnimation = Boolean(motionVideoUrl);

  return {
    completionStatus: hasVerifiedAnatomy ? "verified_anatomy" : "standard",
    hasVerifiedAnatomy,
    anatomy: entry?.anatomy || { status: "pending" },
    anatomyUrl: hasVerifiedAnatomy ? getImageUrl(entry.anatomy.path) : undefined,
    supplementalUrl: getExerciseSupplementalUrl(exercise),
    fallbackImageUrl: getExerciseImageUrl(exercise),
    motionVideoUrl,
    motionPosterUrl,
    has3DAnimation,
  };
};

/**
 * Resolves explicit custom user exercise images while rejecting retired
 * legacy `/exercises/*.png` paths so stale localStorage entries never 404.
 */
export const getExerciseImageUrl = (exercise) => {
  if (!exercise) return undefined;
  const currentExercise = builtInExercises.get(exercise.id) || exercise;
  if (currentExercise.imageStatus === "unavailable") return undefined;
  if (typeof currentExercise.image !== "string" || !currentExercise.image.trim()) {
    return undefined;
  }
  if (LEGACY_STATIC_PNG_RE.test(currentExercise.image.trim())) {
    return undefined;
  }
  return getImageUrl(currentExercise.image);
};

/**
 * Best available display image for thumbnails, cards, modals, and previews:
 * prefers verified anatomy plate -> 3D studio WebP poster ->
 * lightweight offline supplemental anatomy plate -> custom user image.
 */
export const getExerciseDisplayImageUrl = (exercise) => {
  if (!exercise) return undefined;
  return (
    getExerciseAnatomyUrl(exercise) ||
    exercise.posterUrl ||
    exercise.motionPosterUrl ||
    resolveMovekitMotion(exercise).motionPosterUrl ||
    getExerciseSupplementalUrl(exercise) ||
    getExerciseImageUrl(exercise)
  );
};
