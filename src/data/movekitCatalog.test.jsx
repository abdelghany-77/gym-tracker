import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import talktofitData from "./talktofitCatalog.json";
import { exercisesDatabase, trainingPlans } from "./exercises";
import {
  fullExerciseCatalog,
  talktofitExtraExercises,
  ANATOMICAL_MUSCLE_MAP,
  normalizeSearchText,
  buildExerciseSearchText,
  getUnifiedExercises,
} from "./exerciseCatalog";
import AnatomyMuscleDiagram from "../components/AnatomyMuscleDiagram";
import useWorkoutStore from "../store/workoutStore";

describe("TalktoFit 680+ Interactive 3D Encyclopedia & Anatomy Integrity", () => {
  beforeEach(() => {
    localStorage.clear();
    useWorkoutStore.setState({
      activeWorkout: null,
      history: [],
      personalRecords: {},
      favoriteExercises: [],
      exercises: exercisesDatabase,
    });
  });

  it("ships all 680 TalktoFit interactive 3D exercises with Arabic names, mistakes clips, and MIT metadata", () => {
    expect(talktofitData.meta.license).toBe("MIT");
    expect(talktofitData.exercises).toHaveLength(680);
    expect(Object.keys(talktofitData.curatedMatches).length).toBeGreaterThanOrEqual(138);
    const withArabic = talktofitData.exercises.filter((e) => e.nameAr && e.nameAr.length > 0);
    expect(withArabic.length).toBeGreaterThan(600);
    const withMistakes = talktofitData.exercises.filter(
      (e) => Array.isArray(e.mistakes) && e.mistakes.length > 0,
    );
    expect(withMistakes.length).toBe(680);
  });

  it("keeps legacy 140-item exercisesDatabase intact while expanding fullExerciseCatalog > 650 unique entries", () => {
    expect(exercisesDatabase).toHaveLength(140);
    expect(fullExerciseCatalog.length).toBeGreaterThan(650);
    expect(talktofitExtraExercises.length).toBeGreaterThan(500);

    const ids = fullExerciseCatalog.map((e) => e.id);
    expect(new Set(ids).size).toBe(fullExerciseCatalog.length);

    for (const ex of fullExerciseCatalog) {
      expect(ex.anatomicalPrimary.length).toBeGreaterThan(0);
      for (const m of ex.anatomicalPrimary) {
        expect(ANATOMICAL_MUSCLE_MAP.has(m), `Unknown muscle ${m} on ${ex.id}`).toBe(true);
      }
    }
  });

  it("includes upper_lower and full_body pro training plans", () => {
    expect(trainingPlans.upper_lower).toBeDefined();
    expect(Object.keys(trainingPlans.upper_lower.programs)).toHaveLength(4);
    expect(trainingPlans.full_body).toBeDefined();
    expect(Object.keys(trainingPlans.full_body.programs)).toHaveLength(3);
  });

  it("supports normalized Arabic & English bilingual search", () => {
    const unified = getUnifiedExercises(exercisesDatabase);
    const sample = unified.find((e) => e.id === "chest_bb_flat_bench");
    const hay = buildExerciseSearchText(sample);
    expect(hay).toContain(normalizeSearchText("bench"));
    expect(hay).toContain(normalizeSearchText("بنش"));
    expect(hay).toContain(normalizeSearchText("الصدر"));
  });

  it("highlights primary and secondary muscles in AnatomyMuscleDiagram with interactive callout", () => {
    render(
      <AnatomyMuscleDiagram
        primaryMuscles={["Chest"]}
        secondaryMuscles={["Triceps", "Shoulders"]}
        mode="target"
        interactive
      />,
    );

    const chestPaths = document.querySelectorAll('[data-muscle="Chest"]');
    expect(chestPaths.length).toBeGreaterThan(0);
    expect(chestPaths[0].getAttribute("data-role")).toBe("primary");

    const tricepsPaths = document.querySelectorAll('[data-muscle="Triceps"]');
    expect(tricepsPaths.length).toBeGreaterThan(0);
    expect(tricepsPaths[0].getAttribute("data-role")).toBe("secondary");

    fireEvent.click(chestPaths[0]);
    expect(screen.getByRole("status")).toHaveTextContent(/Chest/i);
    expect(screen.getByRole("status")).toHaveTextContent(/الصدر/);
  });

  it("runs a full quick freestyle workout lifecycle with a TalktoFit 3D exercise, warm-ups, drop set, RPE, favorites, and PR tracking", () => {
    const mkEx = talktofitExtraExercises[0];
    expect(mkEx.id.startsWith("mk_")).toBe(true);

    const store = useWorkoutStore.getState();

    // Favorites persistence
    store.toggleFavoriteExercise(mkEx.id);
    expect(useWorkoutStore.getState().favoriteExercises).toContain(mkEx.id);
    expect(JSON.parse(localStorage.getItem("gym_favorite_exercises"))).toContain(mkEx.id);

    // Quick freestyle workout seeded with MoveKit exercise
    store.startQuickWorkout({ name: "Test Freestyle", exerciseIds: [mkEx.id] });
    const active = useWorkoutStore.getState().activeWorkout;
    expect(active).not.toBeNull();
    expect(active.exercises).toHaveLength(1);
    expect(active.exercises[0].exerciseId).toBe(mkEx.id);

    // Smart warm-up ramp sets (prepend 3 W sets)
    store.addWarmupSets(0, 100);
    expect(useWorkoutStore.getState().activeWorkout.exercises[0].sets).toHaveLength(6);
    expect(useWorkoutStore.getState().activeWorkout.exercises[0].sets[0].type).toBe("W");
    expect(useWorkoutStore.getState().activeWorkout.exercises[0].sets[0].weight).toBe("50");

    // Set type cycle: N -> W -> D -> F -> N
    store.cycleSetType(0, 3);
    expect(useWorkoutStore.getState().activeWorkout.exercises[0].sets[3].type).toBe("W");
    store.cycleSetType(0, 3);
    expect(useWorkoutStore.getState().activeWorkout.exercises[0].sets[3].type).toBe("D");
    store.cycleSetType(0, 3);
    expect(useWorkoutStore.getState().activeWorkout.exercises[0].sets[3].type).toBe("F");

    // Log working set with RPE and finish
    store.updateSet(0, 3, "weight", "100");
    store.updateSet(0, 3, "reps", "8");
    store.updateSet(0, 3, "rpe", 9);
    store.toggleSetDone(0, 3);

    const session = store.finishWorkout();
    expect(session.exercises[0].sets[0]).toEqual({
      weight: 100,
      reps: 8,
      type: "F",
      rpe: 9,
    });
    expect(useWorkoutStore.getState().personalRecords[mkEx.id]).toBe(100);

    // Verify localStorage gym_exercises was never polluted with MoveKit extra rows
    const storedEx = JSON.parse(localStorage.getItem("gym_exercises") || "[]");
    expect(storedEx.some((e) => e.id.startsWith("mk_"))).toBe(false);
  });
});
