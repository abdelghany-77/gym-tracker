import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  TALKTOFIT_DATA_BASE,
  TALKTOFIT_CACHE_NAME,
  fetchCached,
} from "./asset";
import {
  downloadOfflineExercisePack,
  getOfflineCacheStats,
  clearOfflineExerciseCache,
} from "./offlineSync";

/** Builds a minimal valid TTF1 binary clip buffer with a JSON header. */
function makeFakeClipBuffer(headerObj) {
  const jsonBytes = new TextEncoder().encode(JSON.stringify(headerObj));
  const rawLen = 8 + jsonBytes.length;
  const start = Math.ceil(rawLen / 16) * 16;
  const buf = new ArrayBuffer(start + 16);
  const view = new DataView(buf);
  view.setUint32(0, 0x54544631, false); // "TTF1"
  view.setUint32(4, start, true);
  const bytes = new Uint8Array(buf);
  bytes.set(jsonBytes, 8);
  // Pad remaining header bytes with spaces so JSON.parse succeeds
  for (let i = 8 + jsonBytes.length; i < start; i++) {
    bytes[i] = 0x20;
  }
  return buf;
}

function createMemoryCaches() {
  const stores = new Map();
  return {
    async open(name) {
      if (!stores.has(name)) stores.set(name, new Map());
      const map = stores.get(name);
      return {
        async match(url) {
          const entry = map.get(String(url));
          return entry ? entry.clone() : undefined;
        },
        async put(url, response) {
          map.set(String(url), response.clone());
        },
        async keys() {
          return Array.from(map.keys()).map((u) => ({ url: u }));
        },
      };
    },
    async delete(name) {
      return stores.delete(name);
    },
    _stores: stores,
  };
}

describe("TalktoFit zero-internet offline Cache Storage engine", () => {
  let memCaches;

  beforeEach(() => {
    memCaches = createMemoryCaches();
    vi.stubGlobal("caches", memCaches);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("downloads clip + required rig, equipment (prop/stationary/pieces/rigid) & skin into Cache Storage, then serves 100% offline with zero fetch calls", async () => {
    const clipBuf = makeFakeClipBuffer({
      rig: "male",
      prop: "barbell",
      stationary: "bench",
      pieces: [["gym-olympic-flat-bench", 0, 0, -0.136, 0, 0, 0, 1]],
      rigid: ["lever-arm"],
      layout: {},
    });

    const fetchedUrls = [];
    const fetchMock = vi.fn(async (url) => {
      fetchedUrls.push(url);
      if (url.endsWith(".bin") && url.includes("/clips/")) {
        return new Response(clipBuf, { status: 200 });
      }
      if (url.endsWith(".json")) {
        return new Response(JSON.stringify({ layout: {} }), { status: 200 });
      }
      return new Response(new Uint8Array([1, 2, 3, 4]), { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);

    const progressEvents = [];
    const result = await downloadOfflineExercisePack({
      ids: ["barbell-bench-press"],
      sexMode: "male",
      onProgress: (p) => progressEvents.push(p),
    });

    expect(result).toMatchObject({
      completed: 1,
      total: 1,
      failed: 0,
      aborted: false,
    });
    expect(progressEvents.at(-1)?.completed).toBe(1);

    // Confirm skin + clip + rig (.json/.bin) + prop + stationary + piece + rigid = 12 files cached
    expect(fetchedUrls).toContain(`${TALKTOFIT_DATA_BASE}/skins/male.jpg`);
    expect(fetchedUrls).toContain(
      `${TALKTOFIT_DATA_BASE}/clips/barbell-bench-press-male.bin`,
    );
    expect(fetchedUrls).toContain(`${TALKTOFIT_DATA_BASE}/rigs/male.bin`);
    expect(fetchedUrls).toContain(
      `${TALKTOFIT_DATA_BASE}/equipment/barbell.bin`,
    );
    expect(fetchedUrls).toContain(`${TALKTOFIT_DATA_BASE}/equipment/bench.bin`);
    expect(fetchedUrls).toContain(
      `${TALKTOFIT_DATA_BASE}/equipment/gym-olympic-flat-bench.bin`,
    );
    expect(fetchedUrls).toContain(
      `${TALKTOFIT_DATA_BASE}/equipment/lever-arm.bin`,
    );

    const stats = await getOfflineCacheStats({
      coreIds: ["barbell-bench-press", "push-up"],
      allIds: ["barbell-bench-press", "push-up"],
      sexMode: "male",
    });
    expect(stats.cachedCore).toBe(1);
    expect(stats.totalCore).toBe(2);
    expect(stats.skinsReady).toBe(true);
    expect(stats.totalFiles).toBe(12);

    // Simulate TRUE airplane mode (fetch always rejects!)
    const offlineFetch = vi.fn(() =>
      Promise.reject(new TypeError("Failed to fetch (offline)")),
    );
    vi.stubGlobal("fetch", offlineFetch);

    // Cached clip & skin MUST resolve cleanly with 0 network calls!
    const cachedClipRes = await fetchCached(
      `${TALKTOFIT_DATA_BASE}/clips/barbell-bench-press-male.bin`,
    );
    expect(cachedClipRes.ok).toBe(true);
    expect((await cachedClipRes.arrayBuffer()).byteLength).toBe(
      clipBuf.byteLength,
    );
    expect(offlineFetch).not.toHaveBeenCalled();

    // Clear cache and confirm stats reset to 0
    await clearOfflineExerciseCache();
    expect(memCaches._stores.has(TALKTOFIT_CACHE_NAME)).toBe(false);
    const afterClear = await getOfflineCacheStats({
      coreIds: ["barbell-bench-press"],
      allIds: ["barbell-bench-press"],
      sexMode: "male",
    });
    expect(afterClear.cachedCore).toBe(0);
    expect(afterClear.totalFiles).toBe(0);
  });
});
