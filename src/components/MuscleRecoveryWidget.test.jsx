import { describe, it, expect, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import MuscleRecoveryWidget from "./MuscleRecoveryWidget";
import useWorkoutStore from "../store/workoutStore";
import exercisesDatabase from "../data/exercises";

describe("MuscleRecoveryWidget logical recovery & synergist tracking", () => {
  beforeEach(() => {
    useWorkoutStore.setState({
      exercises: exercisesDatabase,
      history: [],
    });
  });

  it("shows neutral 'No sets logged' instead of fake 'Fresh / Ready' when no workouts exist", () => {
    render(<MuscleRecoveryWidget />);

    expect(screen.getByText("No logs yet")).toBeInTheDocument();
    expect(screen.getAllByText("No sets logged")).toHaveLength(6);
    expect(screen.queryByText("Fresh")).toBeNull();
    expect(screen.queryByText("Ready")).toBeNull();
  });

  it("calculates primary fatigue, partial secondary synergist recovery, and recovered muscles accurately", () => {
    const now = Date.now();
    const twoHoursAgo = new Date(now - 2 * 60 * 60 * 1000).toISOString();
    const fourDaysAgo = new Date(now - 96 * 60 * 60 * 1000).toISOString();

    useWorkoutStore.setState({
      history: [
        {
          id: "sess_today",
          date: twoHoursAgo.slice(0, 10),
          completedAt: twoHoursAgo,
          exercises: [
            {
              exerciseId: "chest_bb_flat_bench",
              sets: [
                { weight: 80, reps: 10, type: "N", done: true },
                { weight: 80, reps: 10, type: "N", done: true },
                { weight: 80, reps: 10, type: "N", done: true },
                { weight: 80, reps: 10, type: "N", done: true },
              ],
            },
          ],
        },
        {
          id: "sess_legs",
          date: fourDaysAgo.slice(0, 10),
          completedAt: fourDaysAgo,
          exercises: [
            {
              exerciseId: "leg_bb_back_squat",
              sets: [
                { weight: 100, reps: 8, type: "N", done: true },
                { weight: 100, reps: 8, type: "N", done: true },
                { weight: 100, reps: 8, type: "N", done: true },
              ],
            },
          ],
        },
      ],
    });

    render(<MuscleRecoveryWidget />);

    // 4 bench sets + 3 squat sets = 7 total working sets in last 7 days
    expect(screen.getByText("Last 7d · 7 sets")).toBeInTheDocument();
    // Chest trained directly 2h ago -> Fatigued (matching card hours, excluding legend)
    expect(screen.getAllByText(/Fatigued · \d+h/i)).toHaveLength(1);
    // Synergist spillover (Arms & Shoulders from Bench) -> partial Recovering (NOT full Fatigued!)
    expect(
      screen.getAllByText(/Recovering · \d+h/i).length,
    ).toBeGreaterThanOrEqual(2);
    // Legs trained 4d ago -> Recovered
    expect(screen.getAllByText(/Recovered · 4d/i).length).toBeGreaterThanOrEqual(
      1,
    );
    // Synergist spillover from 4 bench sets -> 2 effective sets
    expect(screen.getAllByText("2 sets").length).toBeGreaterThanOrEqual(1);
  });
});
