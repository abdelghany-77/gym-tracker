import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { exercisesDatabase } from "../src/data/exercises.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_PATH = resolve(__dirname, "../src/data/movekitCatalog.json");

const CDN_BASE =
  "https://cdn.jsdelivr.net/gh/movekit-dev/exercise-database@main/data";

// Explicit high-confidence canonical overrides from curated ID -> preferred MoveKit slug candidates.
// Each candidate is verified against the live fetched catalog before acceptance.
const CURATED_SLUG_CANDIDATES = {
  chest_bb_flat_bench: ["barbell-bench-press", "bench-press"],
  chest_db_flat_press: ["dumbbell-bench-press", "flat-dumbbell-bench-press"],
  chest_bb_incline_press: [
    "incline-barbell-bench-press",
    "barbell-incline-bench-press",
  ],
  chest_db_incline_press: [
    "incline-dumbbell-bench-press",
    "dumbbell-incline-bench-press",
    "incline-dumbbell-press",
  ],
  chest_machine_incline_press: [
    "incline-chest-press-machine",
    "machine-incline-chest-press",
    "incline-machine-chest-press",
  ],
  chest_machine_flat_press: [
    "chest-press-machine",
    "machine-chest-press",
    "seated-chest-press-machine",
  ],
  chest_bb_decline_press: [
    "decline-barbell-bench-press",
    "barbell-decline-bench-press",
  ],
  chest_db_decline_press: [
    "decline-dumbbell-bench-press",
    "dumbbell-decline-bench-press",
  ],
  chest_high_to_low_cable_fly: [
    "high-to-low-cable-fly",
    "high-to-low-cable-flyes",
    "cable-crossover-high-to-low",
  ],
  chest_low_to_high_cable_fly: [
    "low-to-high-cable-fly",
    "low-to-high-cable-flyes",
    "cable-crossover-low-to-high",
  ],
  chest_pec_deck_fly: ["machine-pec-fly", "pec-deck-fly", "pec-deck", "machine-chest-fly"],
  chest_dips: ["parralel-bar-dips", "chest-dips", "dips"],
  chest_db_flat_fly: ["dumbbell-chest-fly", "dumbbell-fly", "flat-dumbbell-fly"],
  chest_pushups: ["push-ups", "push-up"],
  chest_weighted_pushups: ["deficit-push-ups", "deficit-push-up"],
  chest_smith_incline_press: [
    "smith-machine-incline-bench-press",
    "smith-machine-incline-press",
  ],
  chest_flat_bench_cable_fly: ["cable-chest-fly", "cable-fly"],
  chest_svend_press: ["svend-press", "plate-press"],
  chest_decline_machine_press: [
    "decline-chest-press-machine",
    "machine-decline-chest-press",
  ],

  back_wide_lat_pulldown: ["lat-pulldown", "wide-grip-lat-pulldown"],
  back_close_grip_pulldown: [
    "close-grip-lat-pulldown",
    "v-bar-lat-pulldown",
    "neutral-grip-lat-pulldown",
  ],
  back_pullups: ["pull-ups", "pull-up"],
  back_chinups: ["chin-ups", "chin-up"],
  back_neutral_pullups: ["neutral-grip-pull-ups", "neutral-grip-pull-up"],
  back_bb_bent_over_row: [
    "barbell-bent-over-row",
    "bent-over-barbell-row",
    "barbell-row",
  ],
  back_tbar_row: ["t-bar-row", "chest-supported-t-bar-row"],
  back_seated_cable_row: ["machine-seated-cable-row", "seated-cable-row", "cable-seated-row"],
  back_bb_pullover: ["barbell-pullover"],
  back_superman_hold: ["dumbbell-superman", "superman-hold", "superman"],
  back_incline_reverse_fly: [
    "dumbbell-laying-reverse-fly",
    "incline-dumbbell-reverse-fly",
    "chest-supported-rear-delt-fly",
    "incline-reverse-fly",
  ],
  back_db_single_arm_row: [
    "single-arm-dumbbell-row",
    "one-arm-dumbbell-row",
    "dumbbell-single-arm-row",
  ],
  back_chest_supported_row: [
    "chest-supported-machine-row",
    "chest-supported-row",
    "machine-row",
  ],
  back_straight_arm_pulldown: [
    "straight-arm-lat-pulldown",
    "straight-arm-pulldown",
    "cable-straight-arm-pulldown",
  ],
  back_db_pullover: ["dumbbell-pullover"],
  back_face_pulls: ["cable-seated-rope-face-pull", "cable-rope-kneeling-face-pull", "face-pulls", "cable-face-pull", "face-pull"],
  back_hyperextension: ["hyperextensions", "back-extensions", "hyperextension"],
  back_landmine_row: ["meadows-row", "landmine-row"],
  back_single_arm_cable_row: [
    "single-arm-cable-row",
    "one-arm-cable-row",
    "seated-single-arm-cable-row",
  ],
  back_incline_reverse_fly: [
    "incline-dumbbell-reverse-fly",
    "chest-supported-rear-delt-fly",
    "incline-reverse-fly",
  ],
  back_good_morning: ["barbell-good-morning", "good-morning", "good-mornings"],
  back_superman_hold: ["superman-hold", "superman"],
  back_pendlay_row: ["pendlay-row", "barbell-pendlay-row"],
  back_seal_row: ["dumbbell-seal-row", "seal-row"],
  back_single_arm_lat_pulldown: [
    "single-arm-lat-pulldown",
    "single-arm-cable-lat-pulldown",
  ],
  back_inverted_row: ["inverted-row", "inverted-rows", "bodyweight-row"],

  sh_seated_db_press: [
    "seated-dumbbell-shoulder-press",
    "dumbbell-shoulder-press",
  ],
  sh_standing_bb_ohp: [
    "barbell-overhead-press",
    "overhead-press",
    "standing-barbell-overhead-press",
    "military-press",
  ],
  sh_machine_shoulder_press: [
    "machine-shoulder-press",
    "shoulder-press-machine",
  ],
  sh_arnold_press: ["arnold-press", "dumbbell-arnold-press"],
  sh_db_lateral_raise: ["dumbbell-lateral-raise", "lateral-raise"],
  sh_cable_lateral_raise: ["cable-lateral-raise"],
  sh_machine_lateral_raise: ["machine-lateral-raise", "lateral-raise-machine"],
  sh_reverse_pec_deck: [
    "reverse-pec-deck",
    "reverse-pec-deck-fly",
    "rear-delt-machine-fly",
  ],
  sh_bent_over_db_raise: [
    "bent-over-dumbbell-reverse-fly",
    "bent-over-rear-delt-raise",
    "dumbbell-rear-delt-fly",
  ],
  sh_cable_rear_delt_fly: ["cable-crossover-rear-delt-fly", "cable-rear-delt-fly", "cable-reverse-fly"],
  sh_db_shrugs: ["dumbbell-shrugs", "dumbbell-shrug"],
  sh_bb_shrugs: ["barbell-shrugs", "barbell-shrug"],
  sh_cable_shrug: ["cable-shrugs", "cable-shrug"],
  sh_db_front_raise: ["dumbbell-front-raise", "front-raise"],
  sh_cable_front_raise: ["cable-front-raise"],
  sh_landmine_press: ["landmine-press", "single-arm-landmine-press"],
  sh_upright_row_ez: ["ez-bar-upright-row", "barbell-upright-row", "upright-row"],
  sh_band_pull_apart: ["band-pull-apart", "band-pull-aparts"],

  leg_bb_back_squat: ["barbell-back-squat", "barbell-squat", "back-squat"],
  leg_front_squat: ["barbell-front-squat", "front-squat"],
  leg_hack_squat: ["hack-squat", "hack-squat-machine"],
  leg_45_press: ["machine-leg-press", "leg-press", "45-degree-leg-press"],
  leg_extension: ["machine-leg-extension", "leg-extension", "seated-leg-extension"],
  leg_single_leg_extension: ["single-leg-extension", "single-leg-leg-extension"],
  leg_bulgarian_split_squat: [
    "bulgarian-split-squat",
    "dumbbell-bulgarian-split-squat",
  ],
  leg_walking_lunges: ["walking-lunges", "dumbbell-walking-lunges"],
  leg_reverse_lunge: ["dumbbell-reverse-lunge", "reverse-lunges", "dumbbell-reverse-lunges", "reverse-lunge"],
  leg_bb_rdl: ["romanian-deadlift", "barbell-romanian-deadlift"],
  leg_db_rdl: ["dumbbell-romanian-deadlift"],
  leg_bb_deadlift: ["barbell-deadlift", "deadlift", "conventional-deadlift"],
  leg_sumo_deadlift: ["sumo-deadlift", "barbell-sumo-deadlift"],
  leg_lying_curl: ["lying-leg-curl", "prone-leg-curl"],
  leg_seated_curl: ["seated-leg-curl"],
  leg_nordic_hamstring_curl: ["nordic-hamstring-curl", "nordic-curl"],
  leg_ball_hamstring_curl: [
    "stability-ball-hamstring-curl",
    "stability-ball-leg-curl",
  ],
  leg_standing_calf_raise: ["single-leg-standing-calf-raise", "standing-calf-raise", "standing-calf-raises"],
  leg_seated_calf_raise: ["seated-calf-raise", "seated-calf-raises"],
  leg_db_calf_raise: ["dumbbell-single-leg-calf-raise", "dumbbell-calf-raise", "dumbbell-standing-calf-raise"],
  leg_donkey_calf_raise: ["bodyweight-donkey-calf-raise", "donkey-calf-raise"],
  leg_sissy_squat: ["sissy-squat"],
  leg_goblet_squat: ["goblet-squat", "dumbbell-goblet-squat"],
  leg_smith_squat: ["smith-machine-squat"],
  leg_pendulum_squat: ["pendulum-squat"],
  leg_hip_adduction: ["machine-hip-adduction", "hip-adduction-machine", "seated-hip-adduction"],

  glute_bb_hip_thrust: ["barbell-hip-thrust", "hip-thrust"],
  glute_db_hip_thrust: ["dumbbell-hip-thrust"],
  glute_cable_kickback: ["cable-glute-kickback", "cable-kickback"],
  glute_bridge_weighted: ["barbell-glute-bridge", "glute-bridge"],
  glute_hip_abduction_machine: [
    "machine-hip-abduction",
    "hip-abduction-machine",
    "seated-hip-abduction",
  ],
  glute_cable_hip_abduction: [
    "cable-hip-abduction",
    "standing-cable-hip-abduction",
  ],
  glute_step_up: ["step-ups", "dumbbell-step-up", "box-step-up"],
  glute_single_leg_rdl: [
    "single-leg-romanian-deadlift",
    "single-leg-dumbbell-rdl",
  ],

  arm_bb_bicep_curl: ["barbell-bicep-curl", "barbell-curl"],
  arm_ez_bar_curl: ["ez-bar-curl", "ez-bar-bicep-curl"],
  arm_db_incline_curl: ["incline-dumbbell-curl", "incline-dumbbell-bicep-curl"],
  arm_preacher_curl: ["preacher-curl", "ez-bar-preacher-curl"],
  arm_db_hammer_curl: ["hammer-curl", "dumbbell-hammer-curl"],
  arm_cable_rope_curl: ["cable-hammer-curl", "rope-hammer-curl"],
  arm_concentration_curl: ["concentration-curl", "dumbbell-concentration-curl"],
  arm_overhead_cable_curl: ["high-cable-curl", "overhead-cable-curl"],
  arm_drag_curl: ["drag-curl", "barbell-drag-curl"],
  arm_zottman_curl: ["zottman-curl", "dumbbell-zottman-curl"],
  arm_bayesian_cable_curl: ["bayesian-cable-curl", "bayesian-curl"],
  arm_spider_curl: ["spider-curl", "dumbbell-spider-curl"],
  arm_rope_pushdown: ["tricep-rope-pushdown", "rope-tricep-pushdown"],
  arm_straight_bar_pushdown: [
    "tricep-pushdown",
    "straight-bar-tricep-pushdown",
    "cable-tricep-pushdown",
  ],
  arm_ez_skull_crushers: ["ez-bar-skullcrusher", "skull-crushers", "ez-bar-skull-crushers"],
  arm_overhead_cable_ext: [
    "cable-rope-overhead-tricep-extension",
    "overhead-cable-tricep-extension",
    "cable-overhead-tricep-extension",
  ],
  arm_db_overhead_ext: [
    "single-arm-dumbbell-overhead-tricep-extension",
    "dumbbell-overhead-tricep-extension",
  ],
  arm_single_arm_cable_ext: [
    "single-arm-overhead-cable-tricep-extension",
    "single-arm-cable-tricep-extension",
  ],
  arm_close_grip_bench: ["close-grip-bench-press"],
  arm_tricep_dips: ["tricep-dips", "bench-dips"],
  arm_jm_press: ["jm-press"],
  arm_cable_tricep_kickback: ["cable-tricep-kickback", "tricep-kickback"],

  forearm_farmer_walk: [
    "kettlebell-farmers-walk",
    "farmers-walk",
    "farmers-carry",
  ],
  forearm_wrist_curl: ["barbell-wrist-curl", "wrist-curl"],
  forearm_reverse_wrist_curl: [
    "reverse-wrist-curl",
    "dumbbell-reverse-wrist-curl",
  ],
  forearm_reverse_barbell_curl: ["reverse-curl", "reverse-barbell-curl"],
  forearm_dead_hang: ["dead-hang"],
  forearm_plate_pinch: ["plate-pinch", "weight-plate-pinch"],

  core_hanging_leg_raise: ["hanging-leg-raise", "hanging-leg-raises"],
  core_captain_chair_raise: [
    "captains-chair-knee-raise",
    "captains-chair-leg-raise",
  ],
  core_cable_kneeling_crunch: ["kneeling-cable-crunch", "cable-crunch"],
  core_decline_crunch: ["decline-crunch", "decline-sit-up"],
  core_weighted_plank: ["front-plank", "weighted-plank", "plank"],
  core_side_plank: ["side-plank"],
  core_ab_wheel_rollout: ["ab-wheel-rollout", "ab-roller-rollout"],
  core_russian_twist: ["dumbbell-russian-twist", "russian-twist", "russian-twists"],
  core_woodchopper: ["cable-woodchop", "cable-woodchopper", "woodchopper"],
  core_lying_leg_raise: ["lying-straight-leg-raise", "lying-leg-raise", "lying-leg-raises"],
  core_bicycle_crunches: ["bicycle-crunches", "bicycle-crunch"],
  core_hollow_body_hold: ["hollow-body-hold", "hollow-hold"],
  core_pallof_press: ["pallof-press", "cable-pallof-press"],
  core_dead_bug: ["dead-bug"],
  core_dragon_flag_neg: ["bench-dragon-flag", "dragon-flag"],
};

const EQUIPMENT_SYNONYMS = {
  barbell: ["barbell", "ez bar"],
  dumbbell: ["dumbbell"],
  cable: ["cable machine", "cable"],
  machine: ["machine", "smith machine"],
  bodyweight: ["bodyweight", "pull-up bar", "dip bars", "bench", "wall"],
  kettlebell: ["kettlebell"],
};

const MUSCLE_SYNONYMS = {
  chest: ["chest"],
  back: ["back", "lower back", "trapezius"],
  shoulders: ["shoulders", "trapezius"],
  legs: ["quadriceps", "hamstrings", "calves", "glutes", "adductors", "tibialis"],
  glutes: ["glutes", "hamstrings"],
  arms: ["biceps", "triceps", "forearms"],
  forearms: ["forearms", "biceps"],
  core: ["core"],
};

function normText(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function tokenSet(s) {
  return new Set(
    normText(s)
      .split(" ")
      .filter((t) => t && t !== "the" && t !== "with" && t !== "on" && t !== "to"),
  );
}

function equipmentCompatible(builtInEq, mkEqList) {
  if (!builtInEq || !Array.isArray(mkEqList) || mkEqList.length === 0) {
    return true;
  }
  const allowed = EQUIPMENT_SYNONYMS[builtInEq.toLowerCase()] || [
    builtInEq.toLowerCase(),
  ];
  const mkLower = mkEqList.map((e) => e.toLowerCase());
  return mkLower.some((e) => allowed.some((a) => e.includes(a)));
}

function muscleCompatible(builtInMuscle, mkPrimaryList) {
  if (!builtInMuscle || !Array.isArray(mkPrimaryList) || mkPrimaryList.length === 0) {
    return true;
  }
  const allowed = MUSCLE_SYNONYMS[builtInMuscle.toLowerCase()] || [
    builtInMuscle.toLowerCase(),
  ];
  return mkPrimaryList.some((m) => allowed.includes(m.toLowerCase()));
}

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch ${url}: ${res.status} ${res.statusText}`);
  }
  return res.json();
}

async function main() {
  console.log("Fetching MoveKit Open Exercise Database (CC BY 4.0)...");
  const [exercisesData, taxonomiesData, arData] = await Promise.all([
    fetchJson(`${CDN_BASE}/exercises.json`),
    fetchJson(`${CDN_BASE}/taxonomies.json`),
    fetchJson(`${CDN_BASE}/i18n/ar.json`),
  ]);

  const rawExercises = exercisesData.exercises || [];
  if (!Array.isArray(rawExercises) || rawExercises.length === 0) {
    throw new Error("Invalid exercises.json schema: missing exercises array.");
  }

  const bySlug = new Map(rawExercises.map((e) => [e.slug, e]));
  const arExercises = arData.exercises || {};

  // Match curated 140 built-in exercises to unique MoveKit slugs
  const curatedMatches = {};
  const usedSlugs = new Set();

  // Pass 1: explicit curated slug candidates
  for (const builtIn of exercisesDatabase) {
    const candidates = CURATED_SLUG_CANDIDATES[builtIn.id] || [];
    for (const slug of candidates) {
      if (bySlug.has(slug) && !usedSlugs.has(slug)) {
        curatedMatches[builtIn.id] = slug;
        usedSlugs.add(slug);
        break;
      }
    }
  }

  // Pass 2: deterministic exact normalized name/alias match (strict equipment + muscle guard)
  for (const builtIn of exercisesDatabase) {
    if (curatedMatches[builtIn.id]) continue;
    const targetNorm = normText(builtIn.name);
    for (const mk of rawExercises) {
      if (usedSlugs.has(mk.slug)) continue;
      if (!muscleCompatible(builtIn.primaryMuscle, mk.primaryMuscles)) continue;
      if (!equipmentCompatible(builtIn.equipment, mk.equipment)) continue;

      const names = [mk.name, ...(mk.aliases || [])].map(normText);
      if (names.includes(targetNorm)) {
        curatedMatches[builtIn.id] = mk.slug;
        usedSlugs.add(mk.slug);
        break;
      }
    }
  }

  // Pass 3: high-overlap Jaccard token match (>= 0.8) with equipment + muscle agreement
  for (const builtIn of exercisesDatabase) {
    if (curatedMatches[builtIn.id]) continue;
    const targetTokens = tokenSet(builtIn.name);
    if (targetTokens.size < 2) continue;

    let bestSlug = null;
    let bestScore = 0;

    for (const mk of rawExercises) {
      if (usedSlugs.has(mk.slug)) continue;
      if (!muscleCompatible(builtIn.primaryMuscle, mk.primaryMuscles)) continue;
      if (!equipmentCompatible(builtIn.equipment, mk.equipment)) continue;

      for (const candidateName of [mk.name, ...(mk.aliases || [])]) {
        const candTokens = tokenSet(candidateName);
        if (candTokens.size === 0) continue;
        let overlap = 0;
        for (const t of targetTokens) {
          if (candTokens.has(t)) overlap += 1;
        }
        const union = targetTokens.size + candTokens.size - overlap;
        const score = union > 0 ? overlap / union : 0;
        if (score >= 0.8 && score > bestScore) {
          bestScore = score;
          bestSlug = mk.slug;
        }
      }
    }

    if (bestSlug) {
      curatedMatches[builtIn.id] = bestSlug;
      usedSlugs.add(bestSlug);
    }
  }

  // Build compact minified dataset (no redundant poster/preview/url/packs strings)
  const compactExercises = rawExercises.map((ex) => {
    const ar = arExercises[ex.slug] || {};
    const entry = {
      id: String(ex.id),
      slug: ex.slug,
      name: ex.name,
      nameAr: ar.name || "",
      primaryMuscles: ex.primaryMuscles || [],
      secondaryMuscles: ex.secondaryMuscles || [],
      equipment: ex.equipment || [],
      movementPattern: ex.movementPattern || [],
      difficulty: ex.difficulty || "intermediate",
    };

    if (Array.isArray(ex.aliases) && ex.aliases.length > 0) {
      entry.aliases = ex.aliases.slice(0, 3);
    }
    if (Array.isArray(ar.aliases) && ar.aliases.length > 0) {
      entry.aliasesAr = ar.aliases
        .filter((a) => a && a !== ar.name && a !== ex.name)
        .slice(0, 3);
    }
    if (ar.description) {
      entry.descriptionAr = ar.description;
    }
    if (typeof ex.durationSeconds === "number") {
      entry.durationSeconds = ex.durationSeconds;
    }
    if (typeof ex.met === "number") {
      entry.met = ex.met;
    }
    if (ex.mechanic) {
      entry.mechanic = ex.mechanic;
    }
    if (ex.forceType && ex.forceType !== "other") {
      entry.forceType = ex.forceType;
    }
    if (ex.isUnilateral) {
      entry.isUnilateral = true;
    }

    return entry;
  });

  const output = {
    meta: {
      source: "MoveKit",
      url: "https://movekit.com",
      license: exercisesData.license?.name || "CC BY 4.0",
      licenseUrl:
        exercisesData.license?.url ||
        "https://creativecommons.org/licenses/by/4.0/",
      count: compactExercises.length,
      syncedAt: new Date().toISOString().slice(0, 10),
    },
    taxonomies: {
      muscles: (taxonomiesData.muscles || []).map((m) => m.name),
      musclesAr: arData.muscles || {},
      equipmentAr: arData.equipment || {},
      patternsAr: arData.movementPatterns || {},
      difficultiesAr: arData.difficulties || {},
    },
    curatedMatches,
    exercises: compactExercises,
  };

  const json = JSON.stringify(output);
  await writeFile(OUT_PATH, json, "utf8");

  const matchedCount = Object.keys(curatedMatches).length;
  const unmatchedCount = compactExercises.length - matchedCount;
  console.log(`Synced ${compactExercises.length} MoveKit exercises -> ${OUT_PATH}`);
  console.log(`File size: ${(Buffer.byteLength(json, "utf8") / 1024).toFixed(1)} KB`);
  console.log(
    `Curated matches: ${matchedCount}/${exercisesDatabase.length} built-ins paired with 3D MoveKit previews`,
  );
  console.log(
    `New unique MoveKit exercises added to unified catalog: ${unmatchedCount}`,
  );
  console.log(
    `Total unified encyclopedia size: ${exercisesDatabase.length + unmatchedCount} exercises`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
