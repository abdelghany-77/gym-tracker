import { readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { exercisesDatabase } from "../src/data/exercises.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_PATH = resolve(__dirname, "../src/data/talktofitCatalog.json");
const MOVEKIT_PATH = resolve(__dirname, "../src/data/movekitCatalog.json");
const LIVE_CATALOG_URL =
  "https://cihataykas.github.io/talktofit-3d-exercises/catalog.json";
const LOCAL_CACHE_PATH = "/tmp/ttf/catalog.json";

// Map TalktoFit muscle labels -> app's 16 anatomical muscle IDs
const TTF_TO_ANATOMICAL = {
  Chest: "Chest",
  Back: "Back",
  "Lower back": "Lower Back",
  Shoulders: "Shoulders",
  "Front delts": "Shoulders",
  Traps: "Trapezius",
  Neck: "Neck",
  Biceps: "Biceps",
  Triceps: "Triceps",
  Forearms: "Forearms",
  Core: "Core",
  Glutes: "Glutes",
  Quads: "Quadriceps",
  Hamstrings: "Hamstrings",
  Adductors: "Adductors",
  Calves: "Calves",
  "Tibialis anterior": "Tibialis",
};

// Verified curated exercise ID -> TalktoFit clip ID overrides (allows intentional clip sharing when no dedicated variant exists)
const CURATED_TTF_OVERRIDES = {
  chest_bb_flat_bench: "barbell-bench-press",
  chest_db_flat_press: "dumbbell-bench-press",
  chest_bb_incline_press: "incline-barbell-bench-press",
  chest_db_incline_press: "incline-dumbbell-bench-press",
  chest_machine_incline_press: "incline-chest-press-machine",
  chest_machine_flat_press: "chest-press-machine",
  chest_bb_decline_press: "decline-barbell-bench-press",
  chest_db_decline_press: "decline-dumbbell-bench-press",
  chest_high_to_low_cable_fly: "high-to-low-cable-fly",
  chest_low_to_high_cable_fly: "low-to-high-cable-fly",
  chest_pec_deck_fly: "machine-pec-fly",
  chest_dips: "parralel-bar-dips",
  chest_db_flat_fly: "dumbbell-chest-fly",
  chest_pushups: "push-up",
  chest_weighted_pushups: "push-up",
  chest_smith_incline_press: "smith-machine-incline-bench-press",
  chest_flat_bench_cable_fly: "cable-chest-fly",
  chest_decline_machine_press: "decline-chest-press-machine",

  back_wide_lat_pulldown: "lat-pulldown",
  back_close_grip_pulldown: "narrow-pulldown",
  back_pullups: "pull-up",
  back_chinups: "chin-up",
  back_neutral_pullups: "neutral-grip-pull-up",
  back_bb_bent_over_row: "barbell-bent-over-row",
  back_tbar_row: "t-bar-row",
  back_seated_cable_row: "machine-seated-cable-row",
  back_bb_pullover: "barbell-pullover",
  back_superman_hold: "supermans",
  back_incline_reverse_fly: "dumbbell-laying-reverse-fly",
  back_db_single_arm_row: "single-arm-dumbbell-row",
  back_chest_supported_row: "machine-neutral-row",
  back_straight_arm_pulldown: "straight-arm-lat-pulldown",
  back_db_pullover: "dumbbell-pullover",
  back_face_pulls: "cable-seated-rope-face-pull",
  back_hyperextension: "hyperextension",
  back_landmine_row: "single-arm-landmine-row",
  back_single_arm_cable_row: "single-arm-cable-row",
  back_good_morning: "barbell-good-morning",
  back_pendlay_row: "pendlay-row",
  back_seal_row: "dumbbell-seal-row",
  back_single_arm_lat_pulldown: "single-arm-lat-pulldown",
  back_inverted_row: "inverted-row",

  sh_seated_db_press: "seated-dumbbell-shoulder-press",
  sh_standing_bb_ohp: "barbell-overhead-press",
  sh_machine_shoulder_press: "selectorized-overhead-press-machine",
  sh_arnold_press: "arnold-press",
  sh_db_lateral_raise: "dumbbell-lateral-raise",
  sh_cable_lateral_raise: "cable-lateral-raise",
  sh_machine_lateral_raise: "machine-lateral-raise",
  sh_reverse_pec_deck: "reverse-pec-deck",
  sh_bent_over_db_raise: "dumbbell-rear-delt-fly",
  sh_cable_rear_delt_fly: "cable-crossover-rear-delt-fly",
  sh_db_shrugs: "dumbbell-shrug",
  sh_bb_shrugs: "barbell-shrug",
  sh_cable_shrug: "cable-shrug",
  sh_db_front_raise: "dumbbell-front-raise",
  sh_cable_front_raise: "cable-front-raise",
  sh_landmine_press: "landmine-press",
  sh_upright_row_ez: "ez-bar-upright-row",
  sh_band_pull_apart: "band-high-face-pull",

  leg_bb_back_squat: "barbell-back-squat",
  leg_front_squat: "barbell-front-squat",
  leg_hack_squat: "hack-squat",
  leg_45_press: "machine-leg-press",
  leg_extension: "machine-leg-extension",
  leg_single_leg_extension: "machine-leg-extension",
  leg_bulgarian_split_squat: "bulgarian-split-squat",
  leg_walking_lunges: "walking-lunges",
  leg_reverse_lunge: "dumbbell-reverse-lunge",
  leg_bb_rdl: "romanian-deadlift",
  leg_db_rdl: "deficit-dumbbell-romanian-deadlift",
  leg_bb_deadlift: "barbell-deadlift",
  leg_sumo_deadlift: "sumo-deadlift",
  leg_lying_curl: "lying-leg-curl",
  leg_seated_curl: "seated-leg-curl",
  leg_nordic_hamstring_curl: "nordic-hamstring-curl",
  leg_ball_hamstring_curl: "stability-ball-hamstring-curl",
  leg_standing_calf_raise: "single-leg-standing-calf-raise",
  leg_seated_calf_raise: "seated-calf-raise",
  leg_db_calf_raise: "dumbbell-single-leg-calf-raise",
  leg_donkey_calf_raise: "bodyweight-donkey-calf-raise",
  leg_sissy_squat: "sissy-squat",
  leg_goblet_squat: "goblet-squat",
  leg_smith_squat: "smith-machine-squat",
  leg_pendulum_squat: "pendulum-squat",
  leg_hip_adduction: "machine-hip-adduction",

  glute_bb_hip_thrust: "barbell-hip-thrust",
  glute_db_hip_thrust: "dumbbell-heels-elevated-hip-thrust",
  glute_cable_kickback: "cable-glute-kickback",
  glute_bridge_weighted: "barbell-glute-bridge",
  glute_hip_abduction_machine: "machine-hip-abduction",
  glute_cable_hip_abduction: "cable-hip-abduction",
  glute_step_up: "bodyweight-step-up",
  glute_single_leg_rdl: "single-leg-romanian-deadlift",

  arm_bb_bicep_curl: "barbell-curl",
  arm_ez_bar_curl: "barbell-curl",
  arm_db_incline_curl: "incline-dumbbell-curl",
  arm_preacher_curl: "ez-bar-preacher-curl",
  arm_db_hammer_curl: "hammer-curl",
  arm_cable_rope_curl: "cable-hammer-curl",
  arm_concentration_curl: "concentration-curl",
  arm_overhead_cable_curl: "cable-bar-curl",
  arm_drag_curl: "barbell-drag-curl",
  arm_zottman_curl: "zottman-curl",
  arm_bayesian_cable_curl: "bayesian-curl",
  arm_spider_curl: "spider-curl",
  arm_rope_pushdown: "tricep-rope-pushdown",
  arm_straight_bar_pushdown: "cable-bar-pushdown",
  arm_ez_skull_crushers: "ez-bar-skullcrusher",
  arm_overhead_cable_ext: "cable-rope-overhead-tricep-extension",
  arm_db_overhead_ext: "dumbbell-seated-overhead-tricep-extension",
  arm_single_arm_cable_ext: "single-arm-overhead-cable-tricep-extension",
  arm_close_grip_bench: "close-grip-bench-press",
  arm_tricep_dips: "tricep-dips",
  arm_jm_press: "jm-press",
  arm_cable_tricep_kickback: "cable-tricep-kickback",

  forearm_farmer_walk: "kettlebell-farmers-carry",
  forearm_wrist_curl: "barbell-wrist-curl",
  forearm_reverse_wrist_curl: "dumbbell-wrist-extension",
  forearm_reverse_barbell_curl: "reverse-grip-barbell-curl",
  forearm_dead_hang: "dead-hang",
  forearm_plate_pinch: "plate-pinch",

  core_hanging_leg_raise: "hanging-leg-raise",
  core_captain_chair_raise: "captains-chair-knee-raise",
  core_cable_kneeling_crunch: "kneeling-cable-crunch",
  core_decline_crunch: "decline-crunch",
  core_weighted_plank: "front-plank",
  core_side_plank: "side-plank",
  core_ab_wheel_rollout: "suspension-kneeling-rollout",
  core_russian_twist: "bodyweight-russian-twist",
  core_woodchopper: "cable-wood-chopper",
  core_lying_leg_raise: "lying-straight-leg-raise",
  core_bicycle_crunches: "bicycle-crunch",
  core_hollow_body_hold: "hollow-body-hold",
  core_pallof_press: "pallof-press",
  core_dead_bug: "dead-bug",
  core_dragon_flag_neg: "bench-dragon-flag",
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
      .filter((t) => t && !["the", "with", "on", "to", "of", "and"].includes(t)),
  );
}

function inferEquipment(name, id) {
  const s = `${name} ${id}`.toLowerCase();
  const list = [];
  if (/\bsmith\b/.test(s)) list.push("Smith Machine");
  else if (/\bez[- ]?bar\b/.test(s)) list.push("EZ Bar");
  else if (/\btrap[- ]?bar\b/.test(s)) list.push("Trap Bar");
  else if (/\blandmine\b/.test(s)) list.push("Landmine");
  else if (/\bbarbell\b/.test(s)) list.push("Barbell");

  if (/\bdumbbell/.test(s)) list.push("Dumbbell");
  if (/\bkettlebell/.test(s)) list.push("Kettlebell");
  if (/\bcable\b|pulldown|pushdown|face[- ]?pull|wood[- ]?chop/.test(s)) {
    list.push("Cable Machine");
  }
  if (
    /\bmachine\b|selectorized|hack squat|leg press|leg extension|leg curl|pec deck|pec fly|pendulum|hip adduction|hip abduction|belt squat|t[- ]?bar/.test(
      s,
    ) &&
    !list.includes("Smith Machine") &&
    !list.includes("Cable Machine")
  ) {
    list.push("Machine");
  }
  if (/\bband\b|banded|miniband|resistance band/.test(s)) list.push("Resistance Band");
  if (/\bsuspension|trx|ring\b|rings\b/.test(s)) list.push("Suspension");
  if (/\bmedicine[- ]?ball|med[- ]?ball|slam ball|wall ball/.test(s)) {
    list.push("Medicine Ball");
  }
  if (/\bstability[- ]?ball|swiss[- ]?ball|bosu/.test(s)) list.push("Stability Ball");
  if (/\bplate\b|weight plate/.test(s)) list.push("Weight Plate");
  if (/\bsled\b|prowler/.test(s)) list.push("Sled");
  if (/\bpull[- ]?up|chin[- ]?up|hanging|dead hang|muscle[- ]?up/.test(s)) {
    list.push("Pull-Up Bar");
  }
  if (/\bdip\b|dips\b|captains[- ]?chair|parallel[- ]?bar|parralel[- ]?bar/.test(s)) {
    list.push("Dip Bars");
  }

  return list.length > 0 ? list : ["Bodyweight"];
}

function inferMovementPattern(name, primaryMuscles) {
  const s = name.toLowerCase();
  const patterns = [];
  if (/squat|lunge|split squat|step[- ]?up|pistol|leg press/.test(s)) {
    patterns.push("Squat");
  }
  if (/deadlift|rdl|good morning|hip thrust|bridge|swing|hyperextension|hinge|clean|snatch/.test(s)) {
    patterns.push("Hinge");
  }
  if (/bench|push[- ]?up|press|dip|fly|pushdown|skullcrusher|extension/.test(s)) {
    patterns.push("Push");
  }
  if (/row|pull[- ]?up|chin[- ]?up|pulldown|curl|face pull|shrug|pullover/.test(s)) {
    patterns.push("Pull");
  }
  if (/carry|walk|march/.test(s)) patterns.push("Carry");
  if (/twist|woodchop|wood chop|rotation|pallof|oblique|windmill/.test(s)) {
    patterns.push("Rotation");
  }
  if (/plank|hold|dead bug|hollow|rollout|crunch|sit[- ]?up|leg raise/.test(s)) {
    patterns.push("Core");
  }
  if (/jump|hop|bound|landing|plyo|slam|throw|sprint|burpee|skater/.test(s)) {
    patterns.push("Plyometric");
  }
  if (/stretch|mobility|yoga|pose/.test(s)) patterns.push("Stretch");

  if (patterns.length === 0) {
    const first = primaryMuscles[0];
    if (first === "Core") patterns.push("Core");
    else if (first === "Chest" || first === "Shoulders" || first === "Triceps") patterns.push("Push");
    else if (first === "Back" || first === "Biceps") patterns.push("Pull");
    else patterns.push("Isolation");
  }
  return Array.from(new Set(patterns));
}

function inferMechanic(name, primaryMuscles, secondaryMuscles) {
  const s = name.toLowerCase();
  if (/curl|raise|fly|extension|kickback|shrug|adduction|abduction|calf|wrist|crunch|plank/.test(s)) {
    return "isolation";
  }
  if (primaryMuscles.length >= 2 || secondaryMuscles.length >= 2) {
    return "compound";
  }
  return "isolation";
}

function inferForceType(patterns) {
  if (patterns.includes("Push")) return "push";
  if (patterns.includes("Pull")) return "pull";
  if (patterns.includes("Core")) return "static";
  return null;
}

function mapTalktoFitMuscles(muscles = []) {
  const primary = [];
  const secondary = [];
  const seenPrimary = new Set();
  const seenSecondary = new Set();

  for (const m of muscles) {
    const mapped = TTF_TO_ANATOMICAL[m.name] || m.name;
    const share = typeof m.share === "number" ? m.share : 1;
    if (share >= 0.7 || primary.length === 0) {
      if (!seenPrimary.has(mapped)) {
        seenPrimary.add(mapped);
        primary.push(mapped);
      }
    } else if (!seenPrimary.has(mapped) && !seenSecondary.has(mapped)) {
      seenSecondary.add(mapped);
      secondary.push(mapped);
    }
  }
  return {
    primaryMuscles: primary.length > 0 ? primary : ["Core"],
    secondaryMuscles: secondary,
  };
}

// Concise Arabic fitness term translator for TalktoFit exercises not already in MoveKit i18n
const AR_TERM_REPLACEMENTS = [
  [/\bbarbell\b/gi, "بالبار"],
  [/\bdumbbell\b/gi, "بالدمبل"],
  [/\bkettlebell\b/gi, "بالكيتل بيل"],
  [/\bcable\b/gi, "بالكابل"],
  [/\bmachine\b/gi, "على الجهاز"],
  [/\bsmith machine\b/gi, "سميث"],
  [/\bband(?:ed)?\b/gi, "بحبل المقاومة"],
  [/\bbodyweight\b/gi, "بوزن الجسم"],
  [/\bsuspension\b/gi, "بحبال التعليق"],
  [/\bincline\b/gi, "مائل علوي"],
  [/\bdecline\b/gi, "مائل سفلي"],
  [/\bseated\b/gi, "جالساً"],
  [/\bstanding\b/gi, "واقفاً"],
  [/\bkneeling\b/gi, "راكعاً"],
  [/\blying\b/gi, "مستلقياً"],
  [/\bsingle[- ]arm\b/gi, "بذراع واحدة"],
  [/\bsingle[- ]leg\b/gi, "برجل واحدة"],
  [/\bbench press\b/gi, "ضغط صدر بنش"],
  [/\boverhead press\b/gi, "ضغط كتف علوي"],
  [/\bshoulder press\b/gi, "ضغط أكتاف"],
  [/\bchest press\b/gi, "ضغط صدر"],
  [/\bleg press\b/gi, "ضغط أرجل"],
  [/\bback squat\b/gi, "سكوات خلفي"],
  [/\bfront squat\b/gi, "سكوات أمامي"],
  [/\bsplit squat\b/gi, "سكوات منقسم"],
  [/\bsquat\b/gi, "سكوات"],
  [/\bdeadlift\b/gi, "رفعة ميتة"],
  [/\blunges?\b/gi, "لانجز"],
  [/\bstep[- ]up\b/gi, "صعود الصندوق"],
  [/\bhip thrust\b/gi, "دفع الورك"],
  [/\bglute bridge\b/gi, "جسر الأرداف"],
  [/\blat pulldown\b/gi, "سحب علوي"],
  [/\bpulldown\b/gi, "سحب علوي"],
  [/\bpull[- ]up\b/gi, "عقلة"],
  [/\bchin[- ]up\b/gi, "عقلة بقبضة مقلوبة"],
  [/\brow\b/gi, "تجديف"],
  [/\blateral raise\b/gi, "رفرفة جانبية"],
  [/\bfront raise\b/gi, "رفرفة أمامية"],
  [/\brear delt fly\b/gi, "رفرفة خلفية"],
  [/\bchest fly\b/gi, "تفتيح صدر"],
  [/\bfly\b/gi, "تفتيح"],
  [/\bshrug\b/gi, "ترابيس"],
  [/\bpush[- ]up\b/gi, "ضغط"],
  [/\bdips?\b/gi, "متوازي"],
  [/\bpushdown\b/gi, "ترايسبس كابل"],
  [/\btricep extension\b/gi, "تمديد ترايسبس"],
  [/\bskullcrusher\b/gi, "ترايسبس نائم"],
  [/\bcurl\b/gi, "ثني ذراعين"],
  [/\bcalf raise\b/gi, "سمانة"],
  [/\bplank\b/gi, "بلانك"],
  [/\bcrunch(?:es)?\b/gi, "طحن بطن"],
  [/\bleg raise\b/gi, "رفع أرجل"],
  [/\bcarry\b/gi, "مشي بالأوزان"],
  [/\bjump\b/gi, "قفز"],
  [/\blanding\b/gi, "هبوط"],
];

function inferArabicName(name) {
  let out = name;
  let hits = 0;
  for (const [re, ar] of AR_TERM_REPLACEMENTS) {
    if (re.test(out)) {
      out = out.replace(re, ar);
      hits++;
    }
  }
  // Only return translated string if mostly translated (no stray long English chunks)
  const latinChars = (out.match(/[a-zA-Z]/g) || []).length;
  if (hits > 0 && latinChars <= 4) {
    return out.replace(/[-/]+/g, " ").replace(/\s+/g, " ").trim();
  }
  return "";
}

async function loadTalktoFitRaw() {
  if (existsSync(LOCAL_CACHE_PATH)) {
    return JSON.parse(await readFile(LOCAL_CACHE_PATH, "utf8"));
  }
  const res = await fetch(LIVE_CATALOG_URL);
  if (!res.ok) {
    throw new Error(`Failed to fetch TalktoFit catalog: ${res.status}`);
  }
  return res.json();
}

async function main() {
  const [ttfRaw, movekitRaw] = await Promise.all([
    loadTalktoFitRaw(),
    readFile(MOVEKIT_PATH, "utf8").then(JSON.parse),
  ]);

  if (!Array.isArray(ttfRaw) || ttfRaw.length === 0) {
    throw new Error("TalktoFit catalog is empty or invalid.");
  }

  const ttfById = new Map(ttfRaw.map((e) => [e.id, e]));
  const movekitBySlug = new Map(
    (movekitRaw.exercises || []).map((e) => [e.slug, e]),
  );
  const movekitByNormName = new Map();
  for (const mk of movekitRaw.exercises || []) {
    movekitByNormName.set(normText(mk.name), mk);
    for (const alias of mk.aliases || []) {
      if (!movekitByNormName.has(normText(alias))) {
        movekitByNormName.set(normText(alias), mk);
      }
    }
  }

  // Match all 140 curated exercises -> TalktoFit IDs
  const curatedMatches = {};
  const mkCuratedMatches = movekitRaw.curatedMatches || {};

  // Pass 1: verified explicit overrides
  for (const builtIn of exercisesDatabase) {
    const override = CURATED_TTF_OVERRIDES[builtIn.id];
    if (override && ttfById.has(override)) {
      curatedMatches[builtIn.id] = override;
    }
  }

  // Pass 2: MoveKit slug direct match into TalktoFit ID
  for (const builtIn of exercisesDatabase) {
    if (curatedMatches[builtIn.id]) continue;
    const mkSlug = mkCuratedMatches[builtIn.id];
    if (mkSlug && ttfById.has(mkSlug)) {
      curatedMatches[builtIn.id] = mkSlug;
    }
  }

  // Pass 3: exact normalized name match
  for (const builtIn of exercisesDatabase) {
    if (curatedMatches[builtIn.id]) continue;
    const targetNorm = normText(builtIn.name);
    for (const ttf of ttfRaw) {
      if (normText(ttf.name) === targetNorm) {
        curatedMatches[builtIn.id] = ttf.id;
        break;
      }
    }
  }

  // Pass 4: high-overlap token match
  for (const builtIn of exercisesDatabase) {
    if (curatedMatches[builtIn.id]) continue;
    const targetTokens = tokenSet(builtIn.name);
    let bestId = null;
    let bestScore = 0;
    for (const ttf of ttfRaw) {
      const candTokens = tokenSet(ttf.name);
      let overlap = 0;
      for (const t of targetTokens) {
        if (candTokens.has(t)) overlap++;
      }
      const union = targetTokens.size + candTokens.size - overlap;
      const score = union > 0 ? overlap / union : 0;
      if (score >= 0.75 && score > bestScore) {
        bestScore = score;
        bestId = ttf.id;
      }
    }
    if (bestId) curatedMatches[builtIn.id] = bestId;
  }

  // Build compact TalktoFit catalog enriched with MoveKit Arabic/metadata where slugs match
  const compactExercises = ttfRaw.map((ttf) => {
    const mk =
      movekitBySlug.get(ttf.id) ||
      movekitByNormName.get(normText(ttf.name)) ||
      null;

    const mappedMuscles = mapTalktoFitMuscles(ttf.muscles);
    const primaryMuscles =
      mk?.primaryMuscles?.length > 0
        ? mk.primaryMuscles
        : mappedMuscles.primaryMuscles;
    const secondaryMuscles =
      mk?.secondaryMuscles?.length > 0
        ? mk.secondaryMuscles
        : mappedMuscles.secondaryMuscles;

    const equipment =
      mk?.equipment?.length > 0
        ? mk.equipment
        : inferEquipment(ttf.name, ttf.id);
    const movementPattern =
      mk?.movementPattern?.length > 0
        ? mk.movementPattern
        : inferMovementPattern(ttf.name, primaryMuscles);
    const mechanic =
      mk?.mechanic || inferMechanic(ttf.name, primaryMuscles, secondaryMuscles);
    const forceType = mk?.forceType || inferForceType(movementPattern);

    const entry = {
      id: ttf.id,
      slug: ttf.id,
      name: ttf.name,
      nameAr: mk?.nameAr || inferArabicName(ttf.name) || "",
      primaryMuscles,
      secondaryMuscles,
      equipment,
      movementPattern,
      difficulty: mk?.difficulty || "intermediate",
      mechanic,
      frames: ttf.frames,
      fps: ttf.fps || 30,
      muscles: ttf.muscles || [],
    };

    if (Array.isArray(ttf.mistakes) && ttf.mistakes.length > 0) {
      entry.mistakes = ttf.mistakes;
    }
    if (mk?.aliases?.length) entry.aliases = mk.aliases;
    if (mk?.aliasesAr?.length) entry.aliasesAr = mk.aliasesAr;
    if (mk?.descriptionAr) entry.descriptionAr = mk.descriptionAr;
    if (forceType) entry.forceType = forceType;
    if (mk?.isUnilateral || /\bsingle[- ]|\bone[- ]|unilateral\b/i.test(ttf.name)) {
      entry.isUnilateral = true;
    }
    if (typeof mk?.met === "number") entry.met = mk.met;
    if (typeof ttf.frames === "number" && ttf.fps) {
      entry.durationSeconds = Number((ttf.frames / ttf.fps).toFixed(2));
    }

    return entry;
  });

  const output = {
    meta: {
      source: "TalktoFit 3D Exercises",
      url: "https://cihataykas.github.io/talktofit-3d-exercises",
      license: "MIT",
      licenseUrl: "https://opensource.org/licenses/MIT",
      count: compactExercises.length,
      syncedAt: new Date().toISOString().slice(0, 10),
    },
    taxonomies: movekitRaw.taxonomies || {
      muscles: [],
      musclesAr: {},
      equipmentAr: {},
      patternsAr: {},
      difficultiesAr: {},
    },
    curatedMatches,
    exercises: compactExercises,
  };

  const json = JSON.stringify(output);
  await writeFile(OUT_PATH, json, "utf8");

  const matchedIds = new Set(Object.values(curatedMatches));
  const unmatchedCurated = exercisesDatabase
    .filter((e) => !curatedMatches[e.id])
    .map((e) => e.id);
  const withArabic = compactExercises.filter((e) => e.nameAr).length;
  const withMistakes = compactExercises.filter((e) => e.mistakes?.length).length;

  console.log(`Synced ${compactExercises.length} TalktoFit 3D exercises -> ${OUT_PATH}`);
  console.log(`File size: ${(Buffer.byteLength(json, "utf8") / 1024).toFixed(1)} KB`);
  console.log(`Curated matches: ${Object.keys(curatedMatches).length}/${exercisesDatabase.length}`);
  console.log(`Unmatched curated:`, unmatchedCurated);
  console.log(`Unique TalktoFit extras: ${compactExercises.length - matchedIds.size}`);
  console.log(`Arabic names: ${withArabic}/${compactExercises.length}, Mistakes clips: ${withMistakes}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
