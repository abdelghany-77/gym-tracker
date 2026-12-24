import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getExerciseDisplayImageUrl,
  getExerciseImageUrl,
  getImageUrl,
} from "./imageUtil";
import { exercisesDatabase } from "../data/exercises";

afterEach(() => vi.unstubAllEnvs());

describe("getImageUrl", () => {
  it.each([null, undefined, "", "  ", 0, {}])(
    "does not emit an image URL for %j",
    (value) => {
      expect(getImageUrl(value)).toBeUndefined();
    },
  );

  it("resolves local assets under the deployed base", () => {
    vi.stubEnv("BASE_URL", "/gym-tracker/");
    expect(getImageUrl("/media/anatomy/chest_bb_flat_bench.webp")).toBe(
      "/gym-tracker/media/anatomy/chest_bb_flat_bench.webp",
    );
    expect(getImageUrl("media/anatomy/chest_bb_flat_bench.webp")).toBe(
      "/gym-tracker/media/anatomy/chest_bb_flat_bench.webp",
    );
  });

  it("supports a root base and external images", () => {
    vi.stubEnv("BASE_URL", "/");
    expect(getImageUrl("media/anatomy/chest_bb_flat_bench.webp")).toBe(
      "/media/anatomy/chest_bb_flat_bench.webp",
    );
    expect(getImageUrl("https://example.com/image.png")).toBe(
      "https://example.com/image.png",
    );
    expect(getImageUrl("data:image/png;base64,test")).toBe(
      "data:image/png;base64,test",
    );
  });
});

describe("getExerciseImageUrl", () => {
  it("blocks retired legacy /exercises/*.png paths across all built-in exercises and stale localStorage entries", () => {
    for (const exercise of exercisesDatabase) {
      expect(getExerciseImageUrl(exercise)).toBeUndefined();
      expect(
        getExerciseImageUrl({
          id: exercise.id,
          image: `/exercises/${exercise.id}.png`,
          imageStatus: "available",
        }),
      ).toBeUndefined();
    }

    expect(
      getExerciseImageUrl({
        id: "stale-custom",
        image: "/exercises/example.png",
        imageStatus: "available",
      }),
    ).toBeUndefined();
  });

  it("never guesses an ID-based image or revives an unavailable image", () => {
    expect(
      getExerciseImageUrl({
        id: "missing",
        image: null,
        imageStatus: "unavailable",
      }),
    ).toBeUndefined();
    expect(
      getExerciseImageUrl({ image: "/stale.png", imageStatus: "unavailable" }),
    ).toBeUndefined();
    expect(getExerciseImageUrl({ id: "custom" })).toBeUndefined();
    expect(getExerciseImageUrl(null)).toBeUndefined();
  });

  it("preserves explicit custom user exercise images", () => {
    vi.stubEnv("BASE_URL", "/gym-tracker/");
    expect(
      getExerciseImageUrl({
        id: "custom-exercise",
        isCustom: true,
        image: "https://example.com/custom.png",
      }),
    ).toBe("https://example.com/custom.png");
    expect(
      getExerciseImageUrl({
        id: "unknown-exercise",
        image: "/uploads/custom.png",
      }),
    ).toBe("/gym-tracker/uploads/custom.png");
    expect(
      getExerciseImageUrl({
        id: "custom-data",
        image: "data:image/png;base64,test",
      }),
    ).toBe("data:image/png;base64,test");
  });
});

describe("getExerciseDisplayImageUrl", () => {
  it("prefers verified anatomy plate, then supplemental plate, then custom image (never external watermarked posters)", () => {
    vi.stubEnv("BASE_URL", "/");
    const verified = exercisesDatabase.find(
      (ex) => ex.id === "chest_bb_flat_bench",
    );
    expect(getExerciseDisplayImageUrl(verified)).toBe(
      "/media/anatomy/chest_bb_flat_bench.webp",
    );

    // Built-in exercises without raster anatomy plates return undefined so ExerciseImage renders vector SVG anatomy
    const with3DOnly = exercisesDatabase.find(
      (ex) => ex.id === "chest_bb_decline_press",
    );
    expect(getExerciseDisplayImageUrl(with3DOnly)).toBeUndefined();

    expect(
      getExerciseDisplayImageUrl({
        id: "custom_user_ex",
        isCustom: true,
        image: "https://example.com/my-exercise.webp",
      }),
    ).toBe("https://example.com/my-exercise.webp");
  });
});
