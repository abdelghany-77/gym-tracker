import { exercisesDatabase } from "../data/exercises";
import { PILOT_MEDIA_REGISTRY } from "../data/pilotMediaData";
import { SUPPLEMENTAL_MEDIA_REGISTRY } from "../data/supplementalMediaData";
import { getMatchedTalktoFitForExercise } from "../data/exerciseCatalog";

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
 * Resolves interactive 360° TalktoFit 3D animation clip metadata.
 */
const resolveTalktoFit3D = (exercise) => {
  if (!exercise) {
    return {
      talktofitId: undefined,
      talktofitMuscles: [],
      talktofitMistakes: [],
      talktofitFrames: 0,
      talktofitFps: 30,
    };
  }

  if (exercise.talktofitId) {
    return {
      talktofitId: exercise.talktofitId,
      talktofitMuscles: exercise.talktofitMuscles || [],
      talktofitMistakes: exercise.talktofitMistakes || [],
      talktofitFrames: exercise.talktofitFrames || 0,
      talktofitFps: exercise.talktofitFps || 30,
    };
  }

  const matched = getMatchedTalktoFitForExercise(exercise.id);
  if (!matched) {
    return {
      talktofitId: undefined,
      talktofitMuscles: [],
      talktofitMistakes: [],
      talktofitFrames: 0,
      talktofitFps: 30,
    };
  }

  return {
    talktofitId: matched.id,
    talktofitMuscles: matched.muscles || [],
    talktofitMistakes: matched.mistakes || [],
    talktofitFrames: matched.frames || 0,
    talktofitFps: matched.fps || 30,
  };
};

/**
 * Computes anatomical & interactive 360° 3D media status for an exercise.
 */
export const getExerciseMediaInfo = (exercise) => {
  const entry = exercise?.id ? PILOT_MEDIA_REGISTRY[exercise.id] : null;
  const hasVerifiedAnatomy = entry?.anatomy?.status === "verified";
  const ttf = resolveTalktoFit3D(exercise);
  const has3DAnimation = Boolean(ttf.talktofitId);

  return {
    completionStatus: hasVerifiedAnatomy ? "verified_anatomy" : "standard",
    hasVerifiedAnatomy,
    anatomy: entry?.anatomy || { status: "pending" },
    anatomyUrl: hasVerifiedAnatomy ? getImageUrl(entry.anatomy.path) : undefined,
    supplementalUrl: getExerciseSupplementalUrl(exercise),
    fallbackImageUrl: getExerciseImageUrl(exercise),
    talktofitId: ttf.talktofitId,
    talktofitMuscles: ttf.talktofitMuscles,
    talktofitMistakes: ttf.talktofitMistakes,
    talktofitFrames: ttf.talktofitFrames,
    talktofitFps: ttf.talktofitFps,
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
 * prefers verified anatomy plate -> lightweight offline supplemental anatomy plate
 * -> custom user image. When unavailable, ExerciseImage renders crisp vector Anatomy SVG.
 */
export const getExerciseDisplayImageUrl = (exercise) => {
  if (!exercise) return undefined;
  return (
    getExerciseAnatomyUrl(exercise) ||
    getExerciseSupplementalUrl(exercise) ||
    getExerciseImageUrl(exercise)
  );
};
