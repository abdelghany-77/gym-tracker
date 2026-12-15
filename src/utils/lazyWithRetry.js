import { lazy } from "react";

const RELOAD_GUARD_KEY = "gym_chunk_reload_ts";
const RELOAD_COOLDOWN_MS = 15_000;

export function isDynamicImportError(error) {
  if (!error) return false;
  const message = String(error?.message || error || "");
  return (
    /Failed to fetch dynamically imported module/i.test(message) ||
    /Importing a module script failed/i.test(message) ||
    /error loading dynamically imported module/i.test(message) ||
    /Loading chunk [\w-]+ failed/i.test(message) ||
    error?.name === "ChunkLoadError"
  );
}

/**
 * Triggers at most one page reload within RELOAD_COOLDOWN_MS to recover from
 * stale lazy-chunk hashes after a deploy or Vite dev-server restart.
 * Returns true if a reload was initiated, false if cooldown prevented looping.
 */
export function triggerGuardedChunkReload() {
  if (typeof window === "undefined") return false;
  try {
    const now = Date.now();
    const last = Number(window.sessionStorage.getItem(RELOAD_GUARD_KEY) || "0");
    if (Number.isFinite(last) && now - last < RELOAD_COOLDOWN_MS) {
      return false;
    }
    window.sessionStorage.setItem(RELOAD_GUARD_KEY, String(now));
    window.location.reload();
    return true;
  } catch {
    return false;
  }
}

/**
 * Resilient React.lazy wrapper:
 * 1. Attempts the dynamic import.
 * 2. On transient fetch/chunk errors, retries once after a brief delay.
 * 3. If retry fails, triggers a single guarded reload to pick up fresh chunks.
 */
export function lazyWithRetry(importer) {
  return lazy(async () => {
    try {
      const mod = await importer();
      return mod;
    } catch (firstError) {
      if (!isDynamicImportError(firstError)) {
        throw firstError;
      }

      // Brief pause to ride out transient dev-server restarts or network blips
      await new Promise((resolve) => setTimeout(resolve, 350));

      try {
        return await importer();
      } catch (secondError) {
        if (isDynamicImportError(secondError) && triggerGuardedChunkReload()) {
          // Keep Suspense fallback visible while the browser reloads
          return new Promise(() => {});
        }
        throw secondError;
      }
    }
  });
}
