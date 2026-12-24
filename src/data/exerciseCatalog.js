// ════════════════════════════════════════════════════════════════════════════════
// UNIFIED 680+ INTERACTIVE 3D EXERCISE CATALOG
// Merges the 140 curated biomechanical exercises (untouched in exercises.js)
// with all 680 TalktoFit interactive 360° 3D exercises (MIT) — EN + AR.
// Never persists extra catalog entries into localStorage.
// ════════════════════════════════════════════════════════════════════════════════

import talktofitData from "./talktofitCatalog.json";
import { exercisesDatabase, angleLabels, getSwapAlternatives } from "./exercises.js";
import {
  ANATOMICAL_MUSCLES,
  ANATOMICAL_MUSCLE_MAP,
  GROUP_TO_ANATOMICAL,
  normalizeAnatomicalMuscle,
} from "./anatomySvgPaths.js";

export const TALKTOFIT_CATALOG_META = {
  source: talktofitData.meta?.source || "TalktoFit 3D Exercises",
  url:
    talktofitData.meta?.url ||
    "https://cihataykas.github.io/talktofit-3d-exercises",
  license: talktofitData.meta?.license || "MIT",
  licenseUrl:
    talktofitData.meta?.licenseUrl || "https://opensource.org/licenses/MIT",
  count: talktofitData.meta?.count || talktofitData.exercises?.length || 0,
  syncedAt: talktofitData.meta?.syncedAt || "",
};

// Backwards-compatible taxonomy export consumed across filters & modals
export const MOVEKIT_TAXONOMIES = talktofitData.taxonomies || {
  muscles: ANATOMICAL_MUSCLES.map((m) => m.id),
  musclesAr: {},
  equipmentAr: {},
  patternsAr: {},
  difficultiesAr: {},
};

// Normalize EN & AR search text (strip Arabic diacritics, unify alef/taa marbuta/ya)
export const normalizeSearchText = (value) => {
  if (!value) return "";
  return String(value)
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/\s+/g, " ")
    .trim();
};

const CURATED_MATCHES = talktofitData.curatedMatches || {};
const talktofitById = new Map(
  (talktofitData.exercises || []).map((ex) => [ex.id, ex]),
);
const matchedIds = new Set(Object.values(CURATED_MATCHES));

// Map anatomical primary muscle -> top-level app muscle group
const ANATOMICAL_TO_GROUP = {
  Chest: { muscle: "Chest", primaryMuscle: "chest" },
  Back: { muscle: "Back", primaryMuscle: "back" },
  "Lower Back": { muscle: "Back", primaryMuscle: "back" },
  Shoulders: { muscle: "Shoulders", primaryMuscle: "shoulders" },
  Trapezius: { muscle: "Shoulders", primaryMuscle: "shoulders" },
  Neck: { muscle: "Shoulders", primaryMuscle: "shoulders" },
  Biceps: { muscle: "Arms", primaryMuscle: "arms" },
  Triceps: { muscle: "Arms", primaryMuscle: "arms" },
  Forearms: { muscle: "Forearms", primaryMuscle: "forearms" },
  Core: { muscle: "Core", primaryMuscle: "core" },
  Glutes: { muscle: "Glutes", primaryMuscle: "glutes" },
  Quadriceps: { muscle: "Legs", primaryMuscle: "legs" },
  Hamstrings: { muscle: "Legs", primaryMuscle: "legs" },
  Adductors: { muscle: "Legs", primaryMuscle: "legs" },
  Calves: { muscle: "Legs", primaryMuscle: "legs" },
  Tibialis: { muscle: "Legs", primaryMuscle: "legs" },
};

// Normalize equipment list into the app's primary equipment token
const normalizeEquipmentToken = (equipmentList = []) => {
  const joined = equipmentList.join(" ").toLowerCase();
  if (/barbell|ez bar|trap bar|landmine/.test(joined)) return "barbell";
  if (/dumbbell/.test(joined)) return "dumbbell";
  if (/kettlebell/.test(joined)) return "kettlebell";
  if (/cable/.test(joined)) return "cable";
  if (/machine|smith|sled/.test(joined)) return "machine";
  if (/band|resistance/.test(joined)) return "band";
  if (/suspension|trx/.test(joined)) return "suspension";
  return "bodyweight";
};

// Equipment that typically requires a commercial gym setup
const GYM_ONLY_EQUIPMENT_RE =
  /barbell|ez bar|trap bar|cable|machine|smith|sled|squat rack|landmine|battle ropes|bicycle|weight plate|dip bars|wrist roller/i;

/**
 * Returns true if the exercise can be performed at home (bodyweight, dumbbells,
 * bands, kettlebells, pull-up bar, chair/wall/towel/bench without gym machines or cables).
 */
export const isHomeFriendlyExercise = (exercise) => {
  if (!exercise) return false;
  const tokens = [
    exercise.equipment,
    ...(Array.isArray(exercise.equipmentList) ? exercise.equipmentList : []),
  ]
    .filter(Boolean)
    .join(" ");
  if (!tokens) return true;
  return !GYM_ONLY_EQUIPMENT_RE.test(tokens);
};

/** Returns "home" for home-friendly exercises, or "gym" for gym-equipment exercises. */
export const getExerciseLocation = (exercise) =>
  isHomeFriendlyExercise(exercise) ? "home" : "gym";

// Deterministic targetAngle inference so AngleBadge, Swap & Compare work on all 680+ exercises
const inferTargetAngle = (entry) => {
  const primary = entry.primaryMuscles?.[0] || "";
  const name = `${entry.name || ""} ${(entry.aliases || []).join(" ")}`.toLowerCase();
  const patterns = (entry.movementPattern || []).map((p) => p.toLowerCase());

  switch (primary) {
    case "Chest":
      if (/incline/.test(name)) return "upper_chest";
      if (/decline|dip/.test(name)) return "lower_chest";
      if (/fly|crossover|pec/.test(name)) return "inner_chest";
      if (/machine/.test(name) && /press/.test(name)) return "machine_compound";
      return "mid_chest";
    case "Back":
      if (/pull[- ]?up|chin[- ]?up|pulldown/.test(name)) {
        return /straight[- ]?arm|pullover/.test(name)
          ? "lat_isolation"
          : "vertical_pull";
      }
      if (/pullover/.test(name)) return "lat_isolation";
      if (/face pull|rear delt|reverse fly/.test(name))
        return "upper_back_rear_delt";
      if (/single[- ]?arm|one[- ]?arm|meadows/.test(name)) return "unilateral_row";
      return "horizontal_row";
    case "Lower Back":
      return "lower_back_posterior";
    case "Shoulders":
      if (/rear|reverse|face pull|external rotation/.test(name))
        return "posterior_delt";
      if (/lateral|side raise/.test(name)) return "lateral_delt";
      return "anterior_delt";
    case "Trapezius":
    case "Neck":
      return "upper_traps";
    case "Biceps":
      if (/hammer|neutral|reverse/.test(name)) return "brachialis";
      if (/preacher|spider|concentration/.test(name)) return "bicep_short_head";
      return "bicep_long_head";
    case "Triceps":
      if (/overhead|skull|french|kickback/.test(name))
        return "tricep_long_head";
      return "tricep_lateral_medial";
    case "Forearms":
      if (/reverse|extensor/.test(name)) return "forearms_extensors";
      return "forearms_flexors";
    case "Glutes":
      if (/abduct|clamshell|fire hydrant|monster walk|side/.test(name))
        return "glutes_abduction";
      return "glutes_thrust";
    case "Quadriceps":
      if (/extension/.test(name) && !/hip|back/.test(name))
        return "quad_isolation";
      return "quad_compound";
    case "Hamstrings":
      if (/curl/.test(name)) return "hamstring_curl";
      return "hamstring_hinge";
    case "Adductors":
      return "hip_adductors";
    case "Calves":
    case "Tibialis":
      return "calves";
    case "Core":
      if (/rotation|twist|woodchop|wood chop|pallof|oblique|side plank/.test(name))
        return "core_obliques_rotation";
      if (/leg raise|knee raise|reverse crunch/.test(name))
        return "core_lower_pelvic";
      if (/plank|rollout|dead bug|hollow|hold|carry/.test(name))
        return "core_anti_extension";
      if (patterns.includes("rotation")) return "core_obliques_rotation";
      return "core_upper_flexion";
    default:
      return "";
  }
};

// Infer anatomical primary muscle IDs from a curated exercise's fields
const inferCuratedAnatomicalPrimary = (ex) => {
  const fromTarget = normalizeAnatomicalMuscle(ex.primaryTarget || "");
  if (fromTarget.length > 0) return fromTarget;

  const angle = ex.targetAngle || "";
  if (
    angle === "bicep_long_head" ||
    angle === "bicep_short_head" ||
    angle === "brachialis"
  ) {
    return ["Biceps"];
  }
  if (angle === "tricep_long_head" || angle === "tricep_lateral_medial") {
    return ["Triceps"];
  }
  if (angle === "quad_compound" || angle === "quad_isolation") return ["Quadriceps"];
  if (angle === "hamstring_hinge" || angle === "hamstring_curl") return ["Hamstrings"];
  if (angle === "calves") return ["Calves"];
  if (angle === "hip_adductors") return ["Adductors"];
  if (angle === "glutes_thrust" || angle === "glutes_abduction") return ["Glutes"];
  if (angle === "upper_traps") return ["Trapezius"];
  if (angle === "lower_back_posterior") return ["Lower Back"];

  const mapped = GROUP_TO_ANATOMICAL[ex.muscle];
  if (mapped && mapped.length > 0) return [mapped[0]];
  const fromMuscle = normalizeAnatomicalMuscle(ex.muscle || ex.primaryMuscle || "");
  return fromMuscle.length > 0 ? fromMuscle : ["Chest"];
};

const inferCuratedAnatomicalSecondary = (ex, primarySet) => {
  const out = new Set();
  for (const raw of ex.secondaryMuscles || []) {
    for (const id of normalizeAnatomicalMuscle(raw)) {
      if (!primarySet.has(id)) out.add(id);
    }
  }
  return Array.from(out);
};

// Build a clean app-shape TalktoFit exercise object (preserves mk_<slug> ID format for saved-program compatibility)
const buildTalktoFitExercise = (ttf) => {
  const primaryAnat = (ttf.primaryMuscles || []).filter((m) =>
    ANATOMICAL_MUSCLE_MAP.has(m),
  );
  const safePrimary = primaryAnat.length > 0 ? primaryAnat : ["Core"];
  const primarySet = new Set(safePrimary);
  const secondaryAnat = (ttf.secondaryMuscles || []).filter(
    (m) => ANATOMICAL_MUSCLE_MAP.has(m) && !primarySet.has(m),
  );

  const groupInfo = ANATOMICAL_TO_GROUP[safePrimary[0]] || {
    muscle: "Core",
    primaryMuscle: "core",
  };
  const equipToken = normalizeEquipmentToken(ttf.equipment);
  const isCompound = ttf.mechanic === "compound";
  const targetAngle = inferTargetAngle(ttf);

  return {
    id: `mk_${ttf.slug}`,
    talktofitId: ttf.id,
    talktofitMuscles: ttf.muscles || [],
    talktofitMistakes: ttf.mistakes || [],
    talktofitFrames: ttf.frames || 0,
    talktofitFps: ttf.fps || 30,
    source: "talktofit",
    name: ttf.name,
    nameAr: ttf.nameAr || "",
    aliases: ttf.aliases || [],
    aliasesAr: ttf.aliasesAr || [],
    descriptionAr: ttf.descriptionAr || "",
    primaryMuscle: groupInfo.primaryMuscle,
    muscle: groupInfo.muscle,
    anatomicalPrimary: safePrimary,
    anatomicalSecondary: secondaryAnat,
    primaryTarget: safePrimary.join(", "),
    secondaryMuscles: secondaryAnat,
    targetAngle,
    equipment: equipToken,
    equipmentList: ttf.equipment || ["Bodyweight"],
    equipmentAr: (ttf.equipment || []).map(
      (eq) => MOVEKIT_TAXONOMIES.equipmentAr[eq] || eq,
    ),
    movementPattern: ttf.movementPattern || [],
    movementPatternAr: (ttf.movementPattern || []).map(
      (p) => MOVEKIT_TAXONOMIES.patternsAr[p] || p,
    ),
    difficulty: ttf.difficulty || "intermediate",
    category:
      equipToken === "machine"
        ? "machine"
        : isCompound
          ? "compound"
          : (ttf.movementPattern || []).includes("Stretch")
            ? "stretch"
            : "isolation",
    mechanic: ttf.mechanic || (isCompound ? "compound" : "isolation"),
    forceType: ttf.forceType || null,
    isUnilateral: Boolean(ttf.isUnilateral),
    met: typeof ttf.met === "number" ? ttf.met : null,
    durationSeconds:
      typeof ttf.durationSeconds === "number" ? ttf.durationSeconds : null,
    defaultSets: 3,
    defaultReps: isCompound ? 10 : 12,
    default_sets: 3,
    default_reps: isCompound ? 10 : 12,
    restSeconds: isCompound ? 90 : 60,
    image: null,
    imageStatus: "available",
    tips: ttf.descriptionAr
      ? ""
      : `${ttf.name} — focus on controlled tempo and full range of motion.`,
  };
};

// Look up the matched TalktoFit 3D record for any curated exercise ID
export const getMatchedTalktoFitForExercise = (exerciseId) => {
  if (!exerciseId) return null;
  const ttfId = CURATED_MATCHES[exerciseId];
  if (!ttfId) return null;
  return talktofitById.get(ttfId) || null;
};

// Backwards-compatible alias
export const getMatchedMovekitForExercise = getMatchedTalktoFitForExercise;

/**
 * Returns an enriched copy of any exercise (curated, custom, or TalktoFit)
 * with normalized 16-muscle anatomical targets, Arabic descriptions,
 * movement patterns, and interactive 360° TalktoFit 3D clip metadata.
 * Never mutates the input object.
 */
export const enrichExercise = (exercise) => {
  if (!exercise) return null;

  // Already a native TalktoFit entry
  if (exercise.source === "talktofit" && exercise.talktofitId) {
    return exercise;
  }

  const ttf = exercise.talktofitId
    ? talktofitById.get(exercise.talktofitId)
    : getMatchedTalktoFitForExercise(exercise.id);

  // Merge anatomical primary/secondary muscles cleanly
  const primaryList = ttf?.primaryMuscles?.length
    ? ttf.primaryMuscles.filter((m) => ANATOMICAL_MUSCLE_MAP.has(m))
    : inferCuratedAnatomicalPrimary(exercise);
  const safePrimary =
    primaryList.length > 0 ? primaryList : inferCuratedAnatomicalPrimary(exercise);
  const primarySet = new Set(safePrimary);

  const secondarySet = new Set(
    inferCuratedAnatomicalSecondary(exercise, primarySet),
  );
  if (ttf?.secondaryMuscles?.length) {
    for (const m of ttf.secondaryMuscles) {
      if (ANATOMICAL_MUSCLE_MAP.has(m) && !primarySet.has(m)) {
        secondarySet.add(m);
      }
    }
  }

  const equipmentList = ttf?.equipment?.length
    ? ttf.equipment
    : exercise.equipment
      ? [exercise.equipment.charAt(0).toUpperCase() + exercise.equipment.slice(1)]
      : ["Bodyweight"];

  const equipmentAr = equipmentList.map(
    (eq) => MOVEKIT_TAXONOMIES.equipmentAr[eq] || eq,
  );
  const movementPattern = ttf?.movementPattern || exercise.movementPattern || [];
  const movementPatternAr = movementPattern.map(
    (p) => MOVEKIT_TAXONOMIES.patternsAr[p] || p,
  );

  return {
    ...exercise,
    source: exercise.isCustom ? "custom" : ttf ? "curated+3d" : "curated",
    talktofitId: ttf?.id || exercise.talktofitId || null,
    talktofitMuscles: ttf?.muscles || exercise.talktofitMuscles || [],
    talktofitMistakes: ttf?.mistakes || exercise.talktofitMistakes || [],
    talktofitFrames: ttf?.frames || exercise.talktofitFrames || 0,
    talktofitFps: ttf?.fps || exercise.talktofitFps || 30,
    anatomicalPrimary: safePrimary,
    anatomicalSecondary: Array.from(secondarySet),
    aliases: ttf?.aliases || exercise.aliases || [],
    aliasesAr: ttf?.aliasesAr || exercise.aliasesAr || [],
    descriptionAr: ttf?.descriptionAr || exercise.descriptionAr || "",
    equipmentList,
    equipmentAr,
    movementPattern,
    movementPatternAr,
    mechanic:
      ttf?.mechanic ||
      exercise.mechanic ||
      (exercise.category === "compound"
        ? "compound"
        : exercise.category === "isolation"
          ? "isolation"
          : null),
    forceType: ttf?.forceType || exercise.forceType || null,
    isUnilateral: Boolean(ttf?.isUnilateral || exercise.isUnilateral),
    met: typeof ttf?.met === "number" ? ttf.met : exercise.met ?? null,
    durationSeconds:
      typeof ttf?.durationSeconds === "number"
        ? ttf.durationSeconds
        : exercise.durationSeconds ?? null,
  };
};

// All unmatched TalktoFit exercises prepared once at module load
export const talktofitExtraExercises = (talktofitData.exercises || [])
  .filter((ttf) => !matchedIds.has(ttf.id))
  .map(buildTalktoFitExercise);

// Backwards-compatible alias
export const movekitExtraExercises = talktofitExtraExercises;

// Full static encyclopedia: 140 enriched curated + all unique unmatched TalktoFit 3D exercises
export const fullExerciseCatalog = [
  ...exercisesDatabase.map(enrichExercise),
  ...talktofitExtraExercises,
];

export const fullCatalogById = new Map(
  fullExerciseCatalog.map((ex) => [ex.id, ex]),
);

export const getCatalogExerciseById = (id) =>
  id ? fullCatalogById.get(id) : undefined;

/**
 * Merges the persisted store exercises (140 curated + any user custom exercises)
 * with the extra TalktoFit 3D exercises without mutating or persisting extra rows.
 */
export const getUnifiedExercises = (storeExercises = exercisesDatabase) => {
  const baseList = Array.isArray(storeExercises) ? storeExercises : [];
  const seen = new Set();
  const result = [];

  for (const ex of baseList) {
    if (!ex?.id || seen.has(ex.id)) continue;
    seen.add(ex.id);
    result.push(enrichExercise(ex));
  }

  for (const extraEx of talktofitExtraExercises) {
    if (seen.has(extraEx.id)) continue;
    seen.add(extraEx.id);
    result.push(extraEx);
  }

  return result;
};

/**
 * Bilingual search helper across EN/AR names, aliases, muscles, equipment, patterns & angles.
 */
export const buildExerciseSearchText = (ex) => {
  const angleLabel = ex.targetAngle ? angleLabels[ex.targetAngle] : null;
  const primaryAr = (ex.anatomicalPrimary || []).map(
    (m) => ANATOMICAL_MUSCLE_MAP.get(m)?.labelAr || "",
  );
  const secondaryAr = (ex.anatomicalSecondary || []).map(
    (m) => ANATOMICAL_MUSCLE_MAP.get(m)?.labelAr || "",
  );

  return normalizeSearchText(
    [
      ex.name,
      ex.nameAr,
      ...(ex.aliases || []),
      ...(ex.aliasesAr || []),
      ex.muscle,
      ex.primaryTarget,
      ...(ex.anatomicalPrimary || []),
      ...(ex.anatomicalSecondary || []),
      ...primaryAr,
      ...secondaryAr,
      ex.equipment,
      ...(ex.equipmentList || []),
      ...(ex.equipmentAr || []),
      ...(ex.movementPattern || []),
      ...(ex.movementPatternAr || []),
      angleLabel?.en,
      angleLabel?.ar,
    ]
      .filter(Boolean)
      .join(" "),
  );
};

/**
 * Returns ranked swap alternatives: curated symmetric links first,
 * followed by same-angle / same-anatomical-muscle alternatives prioritizing different equipment.
 */
export const getSmartSwapAlternatives = (
  exerciseId,
  allExercises = fullExerciseCatalog,
  limit = 6,
) => {
  const current = allExercises.find((e) => e.id === exerciseId);
  if (!current) return [];

  const curatedIds = new Set(getSwapAlternatives(exerciseId));
  const curatedItems = [];
  const scored = [];
  const currentPrimary = new Set(current.anatomicalPrimary || []);

  for (const cand of allExercises) {
    if (cand.id === exerciseId) continue;
    if (curatedIds.has(cand.id)) {
      curatedItems.push(cand);
      continue;
    }

    const sameAngle =
      current.targetAngle && cand.targetAngle === current.targetAngle;
    const sharesAnat = (cand.anatomicalPrimary || []).some((m) =>
      currentPrimary.has(m),
    );
    if (!sameAngle && !sharesAnat) continue;

    let score = 0;
    if (sameAngle) score += 10;
    if (sharesAnat) score += 6;
    if (cand.equipment !== current.equipment) score += 3;
    if (cand.talktofitId) score += 2;
    if (cand.mechanic && cand.mechanic === current.mechanic) score += 1;

    scored.push({ cand, score });
  }

  scored.sort(
    (a, b) => b.score - a.score || a.cand.name.localeCompare(b.cand.name),
  );

  return [...curatedItems, ...scored.map((s) => s.cand)].slice(0, limit);
};

export const getEquipmentArLabel = (eq) => {
  if (!eq) return "";
  if (MOVEKIT_TAXONOMIES.equipmentAr[eq]) return MOVEKIT_TAXONOMIES.equipmentAr[eq];
  const titleCase = eq.charAt(0).toUpperCase() + eq.slice(1);
  return MOVEKIT_TAXONOMIES.equipmentAr[titleCase] || "";
};

export const getPatternArLabel = (pattern) =>
  MOVEKIT_TAXONOMIES.patternsAr[pattern] || "";

export const getDifficultyArLabel = (diff) =>
  MOVEKIT_TAXONOMIES.difficultiesAr[diff] || "";

export const getMuscleArLabel = (muscle) =>
  ANATOMICAL_MUSCLE_MAP.get(muscle)?.labelAr ||
  MOVEKIT_TAXONOMIES.musclesAr[muscle] ||
  "";

export { ANATOMICAL_MUSCLES, ANATOMICAL_MUSCLE_MAP };
