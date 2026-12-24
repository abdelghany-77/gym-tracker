import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ExerciseCard from "./ExerciseCard";
import useWorkoutStore from "../store/workoutStore";
import exercisesDatabase from "../data/exercises";

describe("Active Workout ExerciseCard Hero 3D Video, Overload & Swap", () => {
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

  it("renders full-bleed interactive 3D stage by default and switches cleanly to Anatomy without retired Form slide", () => {
    const active = useWorkoutStore.getState().activeWorkout;
    render(
      <MemoryRouter>
        <ExerciseCard
          exerciseIndex={0}
          exerciseData={active.exercises[0]}
        />
      </MemoryRouter>,
    );

    const stage = screen.getByTestId("exercise-3d-stage");
    expect(stage).toBeInTheDocument();
    expect(stage).toHaveAttribute("data-talktofit-id", "barbell-bench-press");
    expect(
      screen.queryByRole("button", { name: "Show Start / Peak Form slide" }),
    ).toBeNull();

    fireEvent.click(
      screen.getByRole("button", { name: "Show Targeted Anatomy slide" }),
    );
    expect(screen.queryByTestId("exercise-3d-stage")).toBeNull();
    expect(
      screen.getByRole("button", { name: "Zoom Targeted Anatomy" }),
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

  it("shows Progressive Overload pill when all previous working sets hit target reps and applies +2.5 kg", () => {
    useWorkoutStore.setState({
      history: [
        {
          id: "prev_hit_target",
          date: "2026-11-20",
          exercises: [
            {
              exerciseId: "chest_bb_flat_bench",
              sets: [
                { weight: 85, reps: 12, type: "N" },
                { weight: 85, reps: 12, type: "N" },
              ],
            },
          ],
        },
      ],
    });

    const active = useWorkoutStore.getState().activeWorkout;
    render(
      <MemoryRouter>
        <ExerciseCard
          exerciseIndex={0}
          exerciseData={active.exercises[0]}
        />
      </MemoryRouter>,
    );

    const overloadBtn = screen.getByRole("button", {
      name: /Apply progressive overload suggestion: Try 87\.5 kg \(\+2\.5\)/i,
    });
    expect(overloadBtn).toBeInTheDocument();

    fireEvent.click(overloadBtn);

    const sets = useWorkoutStore.getState().activeWorkout.exercises[0].sets;
    expect(sets[0].weight).toBe("87.5");
    expect(sets[1].weight).toBe("87.5");
  });

  it("filters Swap Exercise alternatives by Home vs Gym location", () => {
    const active = useWorkoutStore.getState().activeWorkout;
    render(
      <MemoryRouter>
        <ExerciseCard
          exerciseIndex={0}
          exerciseData={active.exercises[0]}
        />
      </MemoryRouter>,
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: /Swap Barbell Bench Press for another exercise/i,
      }),
    );

    const dialog = screen.getByRole("dialog");
    const filterGroup = within(dialog).getByRole("group", {
      name: "Swap training location filter",
    });

    const homeBtn = within(filterGroup).getByRole("button", {
      name: /Home · البيت/i,
    });
    fireEvent.click(homeBtn);
    expect(homeBtn).toHaveAttribute("aria-pressed", "true");
    // Only the Gym filter button itself has the text "Gym" — zero Gym alternative rows
    expect(within(dialog).getAllByText("Gym")).toHaveLength(1);
    expect(within(dialog).getAllByText("Home").length).toBeGreaterThan(1);

    const gymBtn = within(filterGroup).getByRole("button", {
      name: /Gym · الجيم/i,
    });
    fireEvent.click(gymBtn);
    expect(gymBtn).toHaveAttribute("aria-pressed", "true");
    // Filter button + at least one Gym alternative row, and only the Home filter button says "Home"
    expect(within(dialog).getAllByText("Gym").length).toBeGreaterThan(1);
    expect(within(dialog).getAllByText("Home")).toHaveLength(1);
  });
});
