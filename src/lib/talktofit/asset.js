/**
 * TalktoFit 3D Exercise binary clip/rig/equipment loader (MIT License).
 * Adapted from https://github.com/cihataykas/talktofit-3d-exercises
 * Upgraded with permanent Cache Storage persistence so every viewed or
 * pre-downloaded 3D exercise works 100% offline with zero internet access.
 */

export const TALKTOFIT_DATA_BASE =
  "https://cihataykas.github.io/talktofit-3d-exercises";

export const TALKTOFIT_CACHE_NAME = "talktofit-3d-offline-v1";

export class Asset {
  constructor(header, bytes, start = 0) {
    this.header = header;
    this.bytes = bytes;
    this.start = start;
  }

  has(key) {
    return key in this.header.layout;
  }

  array(key, Type) {
    const span = this.header.layout[key];
    if (!span) throw new Error(`Missing section "${key}"`);
    const [offset, size] = span;
    const from = this.start + offset;
    if (
      offset < 0 ||
      from + size > this.bytes.byteLength ||
      size % Type.BYTES_PER_ELEMENT
    ) {
      throw new Error(`Damaged section "${key}"`);
    }
    return new Type(this.bytes, from, size / Type.BYTES_PER_ELEMENT);
  }

  floats(key) {
    return this.array(key, Float32Array);
  }
}

/** A clip is one file: "TTF1", the payload offset, a JSON header, the payload. */
export function readClip(bytes) {
  const view = new DataView(bytes);
  if (bytes.byteLength < 16 || view.getUint32(0) !== 0x54544631) {
    throw new Error("Not a TTF1 clip");
  }
  const start = view.getUint32(4, true);
  if (start < 16 || start % 16 || start >= bytes.byteLength) {
    throw new Error("Damaged TTF1 clip");
  }
  const header = JSON.parse(
    new TextDecoder().decode(new Uint8Array(bytes, 8, start - 8)),
  );
  return new Asset(header, bytes, start);
}

async function openOfflineCache() {
  if (typeof caches === "undefined") return null;
  try {
    return await caches.open(TALKTOFIT_CACHE_NAME);
  } catch {
    return null;
  }
}

/**
 * Cache-first fetch backed by permanent browser/WebView Cache Storage.
 * 1. Returns immediately from offline Cache Storage if saved (0 network calls).
 * 2. Otherwise fetches over CORS and permanently saves a clone into Cache Storage.
 */
export async function fetchCached(url, signal) {
  const cache = await openOfflineCache();
  if (cache) {
    try {
      const hit = await cache.match(url);
      if (hit && hit.ok) return hit;
    } catch {
      // fall through to network
    }
  }

  const response = await fetch(url, { signal, mode: "cors" });
  if (!response.ok) throw new Error(`${response.status} for ${url}`);

  if (cache) {
    try {
      await cache.put(url, response.clone());
    } catch {
      // ignore quota errors while still returning live response
    }
  }

  return response;
}

/** Fetches clips, rigs, equipment & skins with permanent offline Cache Storage. */
export class Library {
  constructor(base = TALKTOFIT_DATA_BASE) {
    this.base = base.replace(/\/$/, "");
    this.shared = new Map();
    this.clips = new Map();
  }

  clipUrl(id, sex) {
    return `${this.base}/clips/${id}-${sex}.bin`;
  }

  skin(sex) {
    return `${this.base}/skins/${sex}.jpg`;
  }

  /**
   * Loads the skin JPEG from offline Cache Storage (or fetches & caches it)
   * and returns an object Blob URL so THREE.TextureLoader works 100% offline.
   */
  async skinBlobUrl(sex, signal) {
    const url = this.skin(sex);
    const response = await fetchCached(url, signal);
    const blob = await response.blob();
    return URL.createObjectURL(blob);
  }

  async clip(id, sex, signal) {
    const key = `${id}-${sex}`;
    const cached = this.clips.get(key);
    if (cached) return cached;
    const buffer = await (
      await fetchCached(this.clipUrl(id, sex), signal)
    ).arrayBuffer();
    const asset = readClip(buffer);
    // Keep up to 24 recently viewed clips in memory for instant replay
    if (this.clips.size >= 24) {
      const oldest = this.clips.keys().next().value;
      if (oldest) this.clips.delete(oldest);
    }
    this.clips.set(key, asset);
    return asset;
  }

  rig(name) {
    return this.pair("rigs", name);
  }

  equipment(name) {
    return this.pair("equipment", name);
  }

  pair(folder, name) {
    const path = `${this.base}/${folder}/${name}`;
    let asset = this.shared.get(path);
    if (!asset) {
      asset = Promise.all([
        fetchCached(`${path}.json`).then((r) => r.json()),
        fetchCached(`${path}.bin`).then((r) => r.arrayBuffer()),
      ]).then(([header, bytes]) => new Asset(header, bytes));
      asset.catch(() => this.shared.delete(path));
      this.shared.set(path, asset);
    }
    return asset;
  }
}

export const sharedTalktoFitLibrary = new Library(TALKTOFIT_DATA_BASE);
