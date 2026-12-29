/**
 * Offline 3D Exercise Pack Manager.
 * Downloads and permanently stores TalktoFit 3D clips, rigs, equipment meshes,
 * and skin textures inside browser/WebView Cache Storage (`talktofit-3d-offline-v1`)
 * so workouts and the 3D exercise encyclopedia work 100% offline with zero internet.
 */

import {
  TALKTOFIT_DATA_BASE,
  TALKTOFIT_CACHE_NAME,
  fetchCached,
  readClip,
} from "./asset";

export const isOfflineCacheSupported = () =>
  typeof caches !== "undefined" && typeof caches.open === "function";

/** Request persistent device storage so the OS does not evict downloaded 3D exercises. */
export async function requestPersistentStorage() {
  try {
    if (typeof navigator !== "undefined" && navigator.storage?.persist) {
      return await navigator.storage.persist();
    }
  } catch {
    // ignore unsupported environments
  }
  return false;
}

/**
 * Inspects permanent Cache Storage to count how many exercises (for a given sex mode)
 * are already available offline on this device.
 */
export async function getOfflineCacheStats({
  coreIds = [],
  allIds = [],
  sexMode = "male",
} = {}) {
  const sexes = sexMode === "both" ? ["male", "female"] : [sexMode];
  if (!isOfflineCacheSupported()) {
    return {
      supported: false,
      totalFiles: 0,
      cachedCore: 0,
      totalCore: coreIds.length,
      cachedAll: 0,
      totalAll: allIds.length,
      skinsReady: false,
    };
  }

  try {
    const cache = await caches.open(TALKTOFIT_CACHE_NAME);
    const keys = await cache.keys();
    const urlSet = new Set(keys.map((req) => req.url));

    const hasExercise = (id) =>
      sexes.every((s) =>
        urlSet.has(`${TALKTOFIT_DATA_BASE}/clips/${id}-${s}.bin`),
      );

    const cachedCore = coreIds.filter(hasExercise).length;
    const cachedAll = allIds.filter(hasExercise).length;
    const skinsReady = sexes.every((s) =>
      urlSet.has(`${TALKTOFIT_DATA_BASE}/skins/${s}.jpg`),
    );

    return {
      supported: true,
      totalFiles: keys.length,
      cachedCore,
      totalCore: coreIds.length,
      cachedAll,
      totalAll: allIds.length,
      skinsReady,
    };
  } catch {
    return {
      supported: false,
      totalFiles: 0,
      cachedCore: 0,
      totalCore: coreIds.length,
      cachedAll: 0,
      totalAll: allIds.length,
      skinsReady: false,
    };
  }
}

/** Deletes all cached offline 3D exercise files and thumbnails from device storage. */
export async function clearOfflineExerciseCache() {
  if (!isOfflineCacheSupported()) return false;
  try {
    const [deletedData] = await Promise.all([
      caches.delete(TALKTOFIT_CACHE_NAME),
      caches.delete("talktofit-3d-thumbs-v1"),
    ]);
    return deletedData;
  } catch {
    return false;
  }
}

/**
 * Downloads a set of TalktoFit 3D exercise IDs plus every required rig, equipment mesh,
 * and skin texture into permanent Cache Storage.
 * - Automatically skips already-cached clips and shared rigs/equipment (resumable!).
 * - Runs up to `concurrency` parallel workers for fast Wi-Fi downloading.
 */
export async function downloadOfflineExercisePack({
  ids = [],
  sexMode = "male",
  concurrency = 6,
  signal,
  onProgress,
} = {}) {
  if (!isOfflineCacheSupported()) {
    throw new Error("Offline storage is not supported in this browser.");
  }

  await requestPersistentStorage();

  const uniqueIds = Array.from(new Set(ids.filter(Boolean)));
  const sexes = sexMode === "both" ? ["male", "female"] : [sexMode];
  const tasks = [];
  for (const id of uniqueIds) {
    for (const sex of sexes) {
      tasks.push({ id, sex });
    }
  }

  const cache = await caches.open(TALKTOFIT_CACHE_NAME);
  const existingKeys = new Set((await cache.keys()).map((r) => r.url));
  const sharedInFlight = new Map();

  const ensureAssetUrl = (url) => {
    if (existingKeys.has(url)) return Promise.resolve();
    let pending = sharedInFlight.get(url);
    if (!pending) {
      pending = fetchCached(url, signal)
        .then(() => {
          existingKeys.add(url);
        })
        .finally(() => {
          sharedInFlight.delete(url);
        });
      sharedInFlight.set(url, pending);
    }
    return pending;
  };

  const ensurePair = (folder, name) => {
    if (!name) return Promise.resolve();
    const base = `${TALKTOFIT_DATA_BASE}/${folder}/${name}`;
    return Promise.all([
      ensureAssetUrl(`${base}.json`),
      ensureAssetUrl(`${base}.bin`),
    ]);
  };

  // Always cache skin textures first
  for (const sex of sexes) {
    if (signal?.aborted) break;
    await ensureAssetUrl(`${TALKTOFIT_DATA_BASE}/skins/${sex}.jpg`);
  }

  let completed = 0;
  let failed = 0;
  let cursor = 0;
  const total = tasks.length;

  onProgress?.({ completed, total, failed });

  const worker = async () => {
    while (cursor < tasks.length) {
      if (signal?.aborted) return;
      const idx = cursor++;
      const { id, sex } = tasks[idx];
      const clipUrl = `${TALKTOFIT_DATA_BASE}/clips/${id}-${sex}.bin`;

      try {
        const res = await fetchCached(clipUrl, signal);
        existingKeys.add(clipUrl);
        const buf = await res.arrayBuffer();
        const clip = readClip(buf);
        const {
          rig,
          prop,
          stationary,
          pieces = [],
          rigid = [],
        } = clip.header;

        const equipmentNames = Array.from(
          new Set([
            prop,
            stationary,
            ...pieces.map(([name]) => name),
            ...rigid,
          ].filter(Boolean)),
        );

        await Promise.all([
          ensurePair("rigs", rig),
          ...equipmentNames.map((name) => ensurePair("equipment", name)),
        ]);
      } catch (err) {
        if (signal?.aborted || err?.name === "AbortError") return;
        failed += 1;
      }

      completed += 1;
      onProgress?.({ completed, total, failed, currentId: id });
    }
  };

  const workers = Array.from(
    { length: Math.min(concurrency, Math.max(1, tasks.length)) },
    () => worker(),
  );
  await Promise.all(workers);

  return {
    completed,
    total,
    failed,
    aborted: Boolean(signal?.aborted),
  };
}
