// @vitest-environment node
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { exercisesDatabase } from "../data/exercises.js";
import { PILOT_MEDIA_REGISTRY } from "../data/pilotMediaData.js";
import { getExerciseMediaInfo } from "./imageUtil.js";

const root = new URL("../../", import.meta.url);
const pilotManifest = JSON.parse(
  await readFile(new URL("public/media/pilot-manifest.json", root), "utf8"),
);
const catalogById = new Map(exercisesDatabase.map((ex) => [ex.id, ex]));

function hammingDistanceHex(hexA, hexB) {
  let a = BigInt(`0x${hexA}`);
  let b = BigInt(`0x${hexB}`);
  let x = a ^ b;
  let count = 0;
  while (x > 0n) {
    count += Number(x & 1n);
    x >>= 1n;
  }
  return count;
}

describe("41-exercise verified anatomy media integrity", () => {
  it("contains all 41 verified anatomy entries synchronized with PILOT_MEDIA_REGISTRY", () => {
    expect(pilotManifest.schemaVersion).toBe(2);
    expect(pilotManifest.exercises).toHaveLength(41);
    expect(Object.keys(PILOT_MEDIA_REGISTRY)).toHaveLength(41);

    for (const entry of pilotManifest.exercises) {
      expect(catalogById.has(entry.id)).toBe(true);
      expect(PILOT_MEDIA_REGISTRY[entry.id]).toBeDefined();
      expect(entry.completionStatus).toBe("verified_anatomy");
      expect(entry.anatomy.status).toBe("verified");
      expect(entry.video).toBeUndefined();
    }
  });

  it.each(pilotManifest.exercises)(
    "$id has verified anatomy WebP within strict byte budgets and provenance",
    async (entry) => {
      expect(entry.anatomy.path).toBe(`/media/anatomy/${entry.id}.webp`);
      expect(entry.anatomy.redistributionVerified).toBe(true);
      expect(entry.anatomy.license.length).toBeGreaterThan(3);
      expect(entry.anatomy.sha256).toMatch(/^[a-f0-9]{64}$/);
      expect(entry.anatomy.perceptualHash).toMatch(/^[a-f0-9]{16}$/);

      const anatomyBytes = await readFile(
        new URL(`public${entry.anatomy.path}`, root),
      );
      expect(anatomyBytes.length).toBe(entry.anatomy.bytes);
      expect(anatomyBytes.length).toBeLessThanOrEqual(60 * 1024);
      expect(createHash("sha256").update(anatomyBytes).digest("hex")).toBe(
        entry.anatomy.sha256,
      );

      const meta = await sharp(anatomyBytes).metadata();
      expect(meta.format).toBe("webp");
      expect(meta.width).toBe(640);
      expect(meta.height).toBe(480);
    },
  );

  it("enforces zero exact duplicates and zero visually duplicate anatomy assets", () => {
    const entries = pilotManifest.exercises;
    expect(new Set(entries.map((e) => e.anatomy.sha256)).size).toBe(41);

    for (let i = 0; i < entries.length; i++) {
      for (let j = i + 1; j < entries.length; j++) {
        const anatDist = hammingDistanceHex(
          entries[i].anatomy.perceptualHash,
          entries[j].anatomy.perceptualHash,
        );
        expect(
          anatDist,
          `Anatomy visual similarity too close: ${entries[i].id} vs ${entries[j].id}`,
        ).toBeGreaterThanOrEqual(6);
      }
    }
  });

  it("keeps total anatomy media compact and under 2 MB", () => {
    const totalBytes = pilotManifest.exercises.reduce(
      (sum, entry) => sum + entry.anatomy.bytes,
      0,
    );
    expect(totalBytes).toBeLessThanOrEqual(2 * 1024 * 1024);
    expect(pilotManifest.measurements.totalAnatomyBytes).toBe(totalBytes);
  });

  it("marks verified anatomy entries accurately without video dependencies", () => {
    const verifiedEx = catalogById.get("chest_bb_flat_bench");
    const verifiedInfo = getExerciseMediaInfo(verifiedEx);
    expect(verifiedInfo.completionStatus).toBe("verified_anatomy");
    expect(verifiedInfo.hasVerifiedAnatomy).toBe(true);
    expect(verifiedInfo.anatomyUrl).toContain(
      "/media/anatomy/chest_bb_flat_bench.webp",
    );
    expect(verifiedInfo.videoUrl).toBeUndefined();

    const legacyEx = catalogById.get("chest_bb_decline_press");
    const legacyInfo = getExerciseMediaInfo(legacyEx);
    expect(legacyInfo.completionStatus).toBe("standard");
    expect(legacyInfo.hasVerifiedAnatomy).toBe(false);
    expect(legacyInfo.anatomyUrl).toBeUndefined();
    expect(legacyInfo.fallbackImageUrl).toBeUndefined();
    expect(legacyInfo.has3DAnimation).toBe(true);
    expect(legacyInfo.talktofitId).toBe("decline-barbell-bench-press");
  });
});
