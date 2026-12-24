/**
 * TalktoFit 3D Exercise binary clip/rig/equipment loader (MIT License).
 * Adapted from https://github.com/cihataykas/talktofit-3d-exercises
 */

export const TALKTOFIT_DATA_BASE =
  "https://cihataykas.github.io/talktofit-3d-exercises";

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

async function get(url, signal) {
  const response = await fetch(url, { signal, mode: "cors" });
  if (!response.ok) throw new Error(`${response.status} for ${url}`);
  return response;
}

/** Fetches clips, and caches the rigs, equipment, and recent clips shared across exercises. */
export class Library {
  constructor(base = TALKTOFIT_DATA_BASE) {
    this.base = base.replace(/\/$/, "");
    this.shared = new Map();
    this.clips = new Map();
  }

  async clip(id, sex, signal) {
    const key = `${id}-${sex}`;
    const cached = this.clips.get(key);
    if (cached) return cached;
    const buffer = await (
      await get(`${this.base}/clips/${key}.bin`, signal)
    ).arrayBuffer();
    const asset = readClip(buffer);
    // Keep up to 16 recently viewed clips in memory for instant replay
    if (this.clips.size >= 16) {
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

  skin(sex) {
    return `${this.base}/skins/${sex}.jpg`;
  }

  pair(folder, name) {
    const path = `${this.base}/${folder}/${name}`;
    let asset = this.shared.get(path);
    if (!asset) {
      asset = Promise.all([
        get(`${path}.json`).then((r) => r.json()),
        get(`${path}.bin`).then((r) => r.arrayBuffer()),
      ]).then(([header, bytes]) => new Asset(header, bytes));
      asset.catch(() => this.shared.delete(path));
      this.shared.set(path, asset);
    }
    return asset;
  }
}

export const sharedTalktoFitLibrary = new Library(TALKTOFIT_DATA_BASE);
