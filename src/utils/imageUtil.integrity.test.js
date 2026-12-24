// @vitest-environment node
import { access } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { exercisesDatabase } from "../data/exercises.js";
import { getUnifiedExercises } from "../data/exerciseCatalog.js";
import { PILOT_MEDIA_REGISTRY } from "../data/pilotMediaData.js";
import { SUPPLEMENTAL_MEDIA_REGISTRY } from "../data/supplementalMediaData.js";
import {
  getExerciseDisplayImageUrl,
  getExerciseImageUrl,
  getExerciseMediaInfo,
} from "./imageUtil.js";

const root = new URL("../../", import.meta.url);

describe("unified 3D & anatomy media integrity", () => {
  it("retires the legacy public/exercises PNG directory completely", async () => {
    await expect(
      access(fileURLToPath(new URL("public/exercises", root))),
    ).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("never emits legacy /exercises/*.png URLs for any built-in or catalog exercise", () => {
    const unified = getUnifiedExercises(exercisesDatabase);
    expect(unified.length).toBeGreaterThanOrEqual(680);

    for (const exercise of unified) {
      const legacyUrl = getExerciseImageUrl(exercise);
      const displayUrl = getExerciseDisplayImageUrl(exercise);
      expect(legacyUrl).toBeUndefined();
      if (displayUrl) {
        expect(displayUrl).not.toMatch(/\/exercises\/.+\.png$/i);
      }
    }
  });

  it("ensures every exercise has 3D motion, verified/supplemental anatomy, or SVG anatomical muscles", () => {
    const unified = getUnifiedExercises(exercisesDatabase);
    let with3D = 0;

    for (const exercise of unified) {
      const info = getExerciseMediaInfo(exercise);
      if (info.has3DAnimation) with3D += 1;
      const hasVisual =
        info.has3DAnimation ||
        info.hasVerifiedAnatomy ||
        Boolean(info.supplementalUrl) ||
        Boolean(exercise.anatomicalPrimary?.length) ||
        Boolean(exercise.muscle);
      expect(hasVisual, `Missing visual/anatomy for ${exercise.id}`).toBe(true);
    }

    expect(with3D).toBeGreaterThanOrEqual(680);
  });

  it("verifies all verified anatomy and supplemental plates exist under public/media", async () => {
    for (const [id, entry] of Object.entries(PILOT_MEDIA_REGISTRY)) {
      if (entry.anatomy?.status === "verified" && entry.anatomy?.path) {
        await expect(
          access(fileURLToPath(new URL(`public${entry.anatomy.path}`, root))),
          `Missing verified anatomy plate for ${id}`,
        ).resolves.toBeUndefined();
      }
    }

    for (const [id, entry] of Object.entries(SUPPLEMENTAL_MEDIA_REGISTRY)) {
      if (entry?.path) {
        await expect(
          access(fileURLToPath(new URL(`public${entry.path}`, root))),
          `Missing supplemental plate for ${id}`,
        ).resolves.toBeUndefined();
      }
    }
  });
});
