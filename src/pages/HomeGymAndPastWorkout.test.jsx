import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ExerciseLibrary from "./ExerciseLibrary";
import WorkoutHistory from "./WorkoutHistory";
import useWorkoutStore from "../store/workoutStore";
import exercisesDatabase from "../data/exercises";
import {
  getUnifiedExercises,
  isHomeFriendlyExercise,
  getExerciseLocation,
} from "../data/exerciseCatalog";

describe("Home vs Gym filtering & Attribution removal", () => {
  beforeEach(() => {
    localStorage.clear();
    useWorkoutStore.setState({
      exercises: exercisesDatabase,
      favoriteExercises: [],
      activeWorkout: null,
      history: [],
      personalRecords: {},
    });
  });

  it("classifies home-friendly vs gym-only equipment accurately", () => {
    expect(isHomeFriendlyExercise({ equipment: "Bodyweight" })).toBe(true);
    expect(isHomeFriendlyExercise({ equipment: "Dumbbell" })).toBe(true);
    expect(isHomeFriendlyExercise({ equipment: "Resistance Band" })).toBe(true);
    expect(isHomeFriendlyExercise({ equipment: "Kettlebell" })).toBe(true);

    expect(isHomeFriendlyExercise({ equipment: "Barbell" })).toBe(false);
    expect(isHomeFriendlyExercise({ equipment: "Cable" })).toBe(false);
    expect(isHomeFriendlyExercise({ equipment: "Machine" })).toBe(false);
    expect(isHomeFriendlyExercise({ equipment: "Smith Machine" })).toBe(false);

    expect(getExerciseLocation({ equipment: "Dumbbell" })).toBe("home");
    expect(getExerciseLocation({ equipment: "Cable" })).toBe("gym");
  });

  it("filters ExerciseLibrary by Home and Gym and omits MoveKit attribution footer", () => {
    render(
      <MemoryRouter>
        <ExerciseLibrary />
      </MemoryRouter>,
    );

    expect(
      screen.queryByText(/MoveKit Open Exercise Database/i),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/CC BY 4\.0/i)).not.toBeInTheDocument();

    const homeBtn = screen.getByRole("button", { name: /Home · البيت/i });
    const gymBtn = screen.getByRole("button", { name: /Gym · الجيم/i });
    expect(homeBtn).toBeInTheDocument();
    expect(gymBtn).toBeInTheDocument();

    const enrichedCatalog = getUnifiedExercises(exercisesDatabase);
    const expectedHome = enrichedCatalog.filter(isHomeFriendlyExercise).length;
    const expectedGym = enrichedCatalog.length - expectedHome;

    fireEvent.click(homeBtn);
    expect(screen.getByRole("status")).toHaveTextContent(
      `${expectedHome} exercises found`,
    );

    fireEvent.click(gymBtn);
    expect(screen.getByRole("status")).toHaveTextContent(
      `${expectedGym} exercises found`,
    );
  }, 15000);
});

describe("Log Past Workout store actions & UI", () => {
  beforeEach(() => {
    localStorage.clear();
    useWorkoutStore.setState({
      exercises: exercisesDatabase,
      history: [],
      personalRecords: {},
      activeWorkout: null,
    });
  });

  it("logs workouts on any past date sorted chronologically, updates PRs, and deletes cleanly", () => {
    const store = useWorkoutStore.getState();

    const older = store.logPastWorkout({
      programId: "push",
      programName: "Push Day",
      date: "2026-04-02",
      durationMinutes: 45,
      exercises: [
        {
          exerciseId: "barbell_bench_press",
          sets: [
            { weight: 40, reps: 12, setType: "W" },
            { weight: 80, reps: 8, setType: "N" },
          ],
        },
      ],
    });
    expect(older).toBeTruthy();
    expect(older.date).toBe("2026-04-02");

    const newer = useWorkoutStore.getState().logPastWorkout({
      programId: "pull",
      programName: "Pull Day",
      date: "2026-04-05",
      durationMinutes: 50,
      exercises: [
        {
          exerciseId: "barbell_bench_press",
          sets: [{ weight: 85, reps: 6, setType: "N" }],
        },
      ],
    });
    expect(newer).toBeTruthy();

    // Chronological order: older first, newer second
    const stateAfter = useWorkoutStore.getState();
    expect(stateAfter.history.map((s) => s.date)).toEqual([
      "2026-04-02",
      "2026-04-05",
    ]);
    expect(stateAfter.personalRecords.barbell_bench_press).toBe(85);

    // Deleting the newer 85kg session recomputes PR back down to 80kg
    useWorkoutStore.getState().deleteHistorySession(newer.id);
    const stateAfterDelete = useWorkoutStore.getState();
    expect(stateAfterDelete.history).toHaveLength(1);
    expect(stateAfterDelete.personalRecords.barbell_bench_press).toBe(80);
  });

  it("opens Log Past Workout modal from WorkoutHistory and saves a missed day", () => {
    render(
      <MemoryRouter>
        <WorkoutHistory />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Log Past" }));

    expect(
      screen.getByRole("heading", { name: /Log Past Workout/i }),
    ).toBeInTheDocument();

    const dateInput = screen.getByLabelText(/Workout Date/i);
    fireEvent.change(dateInput, { target: { value: "2026-04-03" } });

    fireEvent.click(screen.getByRole("button", { name: /Save Workout/i }));

    const state = useWorkoutStore.getState();
    expect(state.history).toHaveLength(1);
    expect(state.history[0].date).toBe("2026-04-03");
  });
});
