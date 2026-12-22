import { describe, it, expect, beforeEach } from "vitest";
import { exercisesDatabase } from "../data/exercises";
import { enrichExercise } from "../data/exerciseCatalog";
import { getExerciseDisplayImageUrl } from "./imageUtil";
import {
  registerBackHandler,
  tryCloseTopOverlay,
  hasOpenOverlay,
} from "./navigationStack";
import useWorkoutStore from "../store/workoutStore";

describe("100% exercise visual clarity coverage", () => {
  it("resolves 3D/Anatomy visual or interactive SVG anatomy fallback for all 140 built-in exercises", () => {
    expect(exercisesDatabase).toHaveLength(140);
    const missing = exercisesDatabase.filter((ex) => {
      const displayUrl = getExerciseDisplayImageUrl(ex);
      if (displayUrl) {
        expect(displayUrl).not.toMatch(/\/exercises\/.+\.png$/i);
        return false;
      }
      const enriched = enrichExercise(ex);
      return !(enriched.anatomicalPrimary?.length > 0 || enriched.muscle);
    });
    expect(missing).toEqual([]);
  });
});

describe("overlay back-button stack (LIFO)", () => {
  it("closes nested overlays in LIFO order before falling through", () => {
    const order = [];
    const unreg1 = registerBackHandler(() => {
      order.push("modal");
      unreg1();
    });
    const unreg2 = registerBackHandler(() => {
      order.push("lightbox");
      unreg2();
    });

    expect(hasOpenOverlay()).toBe(true);
    expect(tryCloseTopOverlay()).toBe(true);
    expect(order).toEqual(["lightbox"]);
    expect(tryCloseTopOverlay()).toBe(true);
    expect(order).toEqual(["lightbox", "modal"]);
    expect(hasOpenOverlay()).toBe(false);
    expect(tryCloseTopOverlay()).toBe(false);
  });
});

describe("mid-session active workout exercise management", () => {
  beforeEach(() => {
    useWorkoutStore.setState({
      ...useWorkoutStore.getInitialState(),
      activeWorkout: null,
    });
  });

  it("supports adding, reordering, and removing exercises mid-session", () => {
    const store = useWorkoutStore.getState();
    store.startWorkout("push_day");
    const initialCount =
      useWorkoutStore.getState().activeWorkout.exercises.length;

    useWorkoutStore.getState().addExerciseToWorkout("core_weighted_plank");
    const afterAdd = useWorkoutStore.getState().activeWorkout.exercises;
    expect(afterAdd).toHaveLength(initialCount + 1);
    expect(afterAdd.at(-1).exerciseId).toBe("core_weighted_plank");

    const firstId = afterAdd[0].exerciseId;
    const secondId = afterAdd[1].exerciseId;
    useWorkoutStore.getState().reorderExerciseInWorkout(0, 1);
    const afterReorder = useWorkoutStore.getState().activeWorkout.exercises;
    expect(afterReorder[0].exerciseId).toBe(secondId);
    expect(afterReorder[1].exerciseId).toBe(firstId);

    useWorkoutStore
      .getState()
      .removeExerciseFromWorkout(afterReorder.length - 1);
    expect(useWorkoutStore.getState().activeWorkout.exercises).toHaveLength(
      initialCount,
    );
  });
});
