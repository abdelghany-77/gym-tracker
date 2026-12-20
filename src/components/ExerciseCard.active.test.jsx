import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ExerciseCard from "./ExerciseCard";
import useWorkoutStore from "../store/workoutStore";
import exercisesDatabase from "../data/exercises";

describe("Active Workout ExerciseCard Hero 3D Video & Minimalist Logger", () => {
  beforeEach(() => {
    useWorkoutStore.setState({
      exercises: exercisesDatabase,
      history: [
        {
          id: "prev_1",
          date: "2026-11-18",
          exercises: [
            {
              exerciseId: "chest_bb_flat_bench",
              sets: [
                { weight: 80, reps: 10, type: "N" },
                { weight: 85, reps: 8, type: "N" },
              ],
            },
          ],
        },
      ],
      activeWorkout: {
        programId: "push_day",
        programName: "Push Day",
        startedAt: new Date().toISOString(),
        exercises: [
          {
            exerciseId: "chest_bb_flat_bench",
            sets: [
              { weight: "", reps: "", done: false, type: "N" },
              { weight: "", reps: "", done: false, type: "N" },
            ],
          },
        ],
      },
    });
  });

  it("renders full-bleed 3D Motion video by default and switches cleanly to Anatomy and Form pills", () => {
    const active = useWorkoutStore.getState().activeWorkout;
    render(
      <MemoryRouter>
        <ExerciseCard
          exerciseIndex={0}
          exerciseData={active.exercises[0]}
        />
      </MemoryRouter>,
    );

    expect(screen.getByTestId("exercise-motion-video")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Show Targeted Anatomy slide" }),
    );
    expect(screen.queryByTestId("exercise-motion-video")).toBeNull();
    expect(
      screen.getByRole("button", { name: "Zoom Targeted Anatomy" }),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Show Start / Peak Form slide" }),
    );
    expect(
      screen.getByRole("button", { name: "Zoom Start / Peak Form" }),
    ).toBeInTheDocument();
  });

  it("opens Full guide modal, nudges active weight, cycles active RPE, and adds warm-up ramp", () => {
    const active = useWorkoutStore.getState().activeWorkout;
    render(
      <MemoryRouter>
        <ExerciseCard
          exerciseIndex={0}
          exerciseData={active.exercises[0]}
        />
      </MemoryRouter>,
    );

    // Open full guide via compact header icon button
    fireEvent.click(screen.getByRole("button", { name: "Full guide" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "Escape" });

    fireEvent.click(
      screen.getByRole("button", { name: /Adjust set 1 weight by \+2\.5 kg/i }),
    );
    expect(
      useWorkoutStore.getState().activeWorkout.exercises[0].sets[0].weight,
    ).toBe("82.5");

    // Cycle RPE on active set from compact stepper bar
    fireEvent.click(
      screen.getByRole("button", { name: /Set 1 RPE unset/i }),
    );
    expect(
      useWorkoutStore.getState().activeWorkout.exercises[0].sets[0].rpe,
    ).toBe(7);

    // Prepend 3 warm-up ramp sets
    fireEvent.click(screen.getByRole("button", { name: /Warm-up/i }));
    expect(
      useWorkoutStore.getState().activeWorkout.exercises[0].sets,
    ).toHaveLength(5);
  });
});
