import { exercisesDatabase } from "../data/exercises";
import { PILOT_MEDIA_REGISTRY } from "../data/pilotMediaData";
import { SUPPLEMENTAL_MEDIA_REGISTRY } from "../data/supplementalMediaData";

const builtInExercises = new Map(
  exercisesDatabase.map((exercise) => [exercise.id, exercise]),
);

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
 * Resolves a supplemental anatomical illustration for built-in exercises
 * that have neither a legacy PNG nor a verified anatomy WebP entry.
 */
export const getExerciseSupplementalUrl = (exercise) => {
  if (!exercise?.id) return undefined;
  const entry = SUPPLEMENTAL_MEDIA_REGISTRY[exercise.id];
  if (!entry?.path) return undefined;
  return getImageUrl(entry.path);
};

/**
 * Computes anatomical media status for an exercise.
 */
export const getExerciseMediaInfo = (exercise) => {
  const entry = exercise?.id ? PILOT_MEDIA_REGISTRY[exercise.id] : null;
  const hasVerifiedAnatomy = entry?.anatomy?.status === "verified";

  return {
    completionStatus: hasVerifiedAnatomy ? "verified_anatomy" : "standard",
    hasVerifiedAnatomy,
    anatomy: entry?.anatomy || { status: "pending" },
    anatomyUrl: hasVerifiedAnatomy ? getImageUrl(entry.anatomy.path) : undefined,
    supplementalUrl: getExerciseSupplementalUrl(exercise),
    fallbackImageUrl: getExerciseImageUrl(exercise),
  };
};

/** Persisted built-ins cannot override the current catalog's audited image decision. */
export const getExerciseImageUrl = (exercise) => {
  if (!exercise) return undefined;
  const currentExercise = builtInExercises.get(exercise.id) || exercise;
  if (currentExercise.imageStatus === "unavailable") return undefined;
  return getImageUrl(currentExercise.image);
};

/**
 * Best available display image for thumbnails, cards, modals, and previews:
 * prefers verified anatomy plate -> audited legacy static form image -> supplemental anatomy plate.
 */
export const getExerciseDisplayImageUrl = (exercise) => {
  if (!exercise) return undefined;
  return (
    getExerciseAnatomyUrl(exercise) ||
    getExerciseImageUrl(exercise) ||
    getExerciseSupplementalUrl(exercise)
  );
};
