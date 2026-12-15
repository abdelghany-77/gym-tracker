import { useSyncExternalStore } from "react";

const UNIT_KEY = "gym_unit";
const DIR_KEY = "gym_dir";
const KG_TO_LB = 2.2046226218;

const listeners = new Set();
const notify = () => listeners.forEach((cb) => cb());

function subscribe(cb) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/* ── Theme (dark | light | system) ── */

export function resolveTheme(mode) {
  if (mode === "light" || mode === "dark") return mode;
  if (typeof window !== "undefined" && window.matchMedia) {
    return window.matchMedia("(prefers-color-scheme: light)").matches
      ? "light"
      : "dark";
  }
  return "dark";
}

export function applyTheme(mode = "dark") {
  if (typeof document === "undefined") return "dark";
  const resolved = resolveTheme(mode);
  const root = document.documentElement;
  root.setAttribute("data-theme", resolved);
  root.setAttribute("data-theme-mode", mode);

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute(
      "content",
      resolved === "light" ? "#F8FAFC" : "#0B0F17",
    );
  }
  return resolved;
}

export function readStoredTheme() {
  try {
    const raw = localStorage.getItem("gym_theme");
    if (!raw) return "dark";
    const parsed = JSON.parse(raw);
    return parsed === "light" || parsed === "dark" || parsed === "system"
      ? parsed
      : "dark";
  } catch {
    return "dark";
  }
}

export function initThemeSystem() {
  const mode = readStoredTheme();
  applyTheme(mode);

  if (typeof window !== "undefined" && window.matchMedia) {
    const mq = window.matchMedia("(prefers-color-scheme: light)");
    const onSystemChange = () => {
      if (readStoredTheme() === "system") {
        applyTheme("system");
      }
    };
    mq.addEventListener?.("change", onSystemChange);
  }
}

/* ── Weight Units (kg | lb — display only, persistence remains kg) ── */

export function getWeightUnit() {
  try {
    const raw = localStorage.getItem(UNIT_KEY);
    return raw === "lb" ? "lb" : "kg";
  } catch {
    return "kg";
  }
}

export function setWeightUnit(unit) {
  const next = unit === "lb" ? "lb" : "kg";
  try {
    localStorage.setItem(UNIT_KEY, next);
  } catch {
    /* ignore storage quota errors */
  }
  notify();
}

export function useWeightUnit() {
  const unit = useSyncExternalStore(subscribe, getWeightUnit, () => "kg");
  return [unit, setWeightUnit];
}

export function convertFromKg(kg, unit = "kg") {
  const num = Number(kg);
  if (!Number.isFinite(num)) return 0;
  if (unit === "lb") return Math.round(num * KG_TO_LB * 10) / 10;
  return Math.round(num * 10) / 10;
}

export function convertToKg(value, unit = "kg") {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  if (unit === "lb") return Math.round((num / KG_TO_LB) * 10) / 10;
  return Math.round(num * 10) / 10;
}

export function formatWeight(kg, unit = "kg") {
  const val = convertFromKg(kg, unit);
  return `${val.toLocaleString()} ${unit}`;
}

export function formatVolume(kg, unit = "kg") {
  const val = Math.round(convertFromKg(kg, unit));
  if (val >= 10000) {
    return `${(val / 1000).toFixed(1)}k ${unit}`;
  }
  return `${val.toLocaleString()} ${unit}`;
}

/* ── Text Direction (ltr | rtl) ── */

export function getDirection() {
  try {
    const raw = localStorage.getItem(DIR_KEY);
    return raw === "rtl" ? "rtl" : "ltr";
  } catch {
    return "ltr";
  }
}

export function setDirection(dir) {
  const next = dir === "rtl" ? "rtl" : "ltr";
  try {
    localStorage.setItem(DIR_KEY, next);
  } catch {
    /* ignore */
  }
  if (typeof document !== "undefined") {
    document.documentElement.dir = next;
  }
  notify();
}

export function initDirection() {
  if (typeof document !== "undefined") {
    document.documentElement.dir = getDirection();
  }
}

export function useDirection() {
  const dir = useSyncExternalStore(subscribe, getDirection, () => "ltr");
  return [dir, setDirection];
}
