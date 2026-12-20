import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ExerciseCard from "./ExerciseCard";
import useWorkoutStore from "../store/workoutStore";
import exercisesDatabase from "../data/exercises";

describe("Active Workout ExerciseCard 3D Motion, Anatomy Slider & UX Helpers", () => {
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

  it("renders 3-slide media panel (3D Motion + Targeted Anatomy + Form slides)", () => {
    const active = useWorkoutStore.getState().activeWorkout;
    render(
      <MemoryRouter>
        <ExerciseCard
          exerciseIndex={0}
          exerciseData={active.exercises[0]}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText(/1\/3 · 3D Motion/i)).toBeInTheDocument();
    expect(screen.getByTestId("exercise-motion-video")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Next image slide" }));
    expect(screen.getByText(/2\/3 · Targeted Anatomy/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Next image slide" }));
    expect(screen.getByText(/3\/3 · Start \/ Peak Form/i)).toBeInTheDocument();
  });

  it("toggles inline Quick Cues, nudges active weight, adds warm-up ramp, and cycles RPE", () => {
    const active = useWorkoutStore.getState().activeWorkout;
    render(
      <MemoryRouter>
        <ExerciseCard
          exerciseIndex={0}
          exerciseData={active.exercises[0]}
        />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: /Quick cues/i }));
    expect(screen.getByText(/Setup:/i)).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /Adjust set 1 weight by \+2\.5 kg/i }),
    );
    expect(
      useWorkoutStore.getState().activeWorkout.exercises[0].sets[0].weight,
    ).toBe("82.5");

    // Cycle RPE on set 1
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
