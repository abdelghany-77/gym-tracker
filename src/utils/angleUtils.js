import { angleLabels } from "../data/exercises";

// Human-readable label for a targetAngle
export function getAngleLabel(angle) {
  return angleLabels[angle] || { en: angle, ar: "" };
}

const TONE_BRAND = {
  bg: "bg-brand-soft",
  text: "text-brand-text",
  border: "border-brand-border",
};
const TONE_INFO = {
  bg: "bg-info-soft",
  text: "text-info-text",
  border: "border-info/30",
};
const TONE_SUCCESS = {
  bg: "bg-success-soft",
  text: "text-success-text",
  border: "border-success-border",
};
const TONE_HIGHLIGHT = {
  bg: "bg-highlight-tint",
  text: "text-highlight-text",
  border: "border-highlight-soft",
};
const TONE_WARNING = {
  bg: "bg-warning-soft",
  text: "text-warning-text",
  border: "border-warning/30",
};
const TONE_NEUTRAL = {
  bg: "bg-surface-2",
  text: "text-ink-muted",
  border: "border-border-strong",
};

// Semantic token color mapping for angle badges (zero legacy neon/slate classes)
export const angleColors = {
  // Back
  vertical_pull: TONE_BRAND,
  horizontal_row: TONE_INFO,
  unilateral_row: TONE_SUCCESS,
  lat_isolation: TONE_HIGHLIGHT,
  upper_back_rear_delt: TONE_WARNING,
  lower_back_posterior: TONE_BRAND,
  // Chest
  upper_chest: TONE_BRAND,
  mid_chest: TONE_INFO,
  lower_chest: TONE_SUCCESS,
  inner_chest: TONE_HIGHLIGHT,
  machine_compound: TONE_WARNING,
  // Shoulders
  anterior_delt: TONE_BRAND,
  lateral_delt: TONE_INFO,
  posterior_delt: TONE_HIGHLIGHT,
  upper_traps: TONE_WARNING,
  // Legs
  quad_compound: TONE_BRAND,
  quad_isolation: TONE_INFO,
  hamstring_hinge: TONE_SUCCESS,
  hamstring_curl: TONE_HIGHLIGHT,
  calves: TONE_WARNING,
  // Arms
  bicep_long_head: TONE_BRAND,
  bicep_short_head: TONE_INFO,
  brachialis: TONE_SUCCESS,
  tricep_long_head: TONE_HIGHLIGHT,
  tricep_lateral_medial: TONE_WARNING,
  // Legs (extended)
  hip_adductors: TONE_NEUTRAL,
  // Glutes
  glutes_thrust: TONE_HIGHLIGHT,
  glutes_abduction: TONE_NEUTRAL,
  // Forearms
  forearms_flexors: TONE_NEUTRAL,
  forearms_extensors: TONE_NEUTRAL,
  // Core
  core_abs: TONE_SUCCESS,
  core_upper_flexion: TONE_NEUTRAL,
  core_lower_pelvic: TONE_NEUTRAL,
  core_obliques_rotation: TONE_NEUTRAL,
  core_anti_extension: TONE_NEUTRAL,
};
