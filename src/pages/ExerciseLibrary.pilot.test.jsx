import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ExerciseLibrary from "./ExerciseLibrary";
import useWorkoutStore from "../store/workoutStore";
import exercisesDatabase from "../data/exercises";

describe("ExerciseLibrary 700+ 3D & Verified Anatomy UX", () => {
  beforeEach(() => {
    localStorage.clear();
    useWorkoutStore.setState({
      exercises: exercisesDatabase,
      favoriteExercises: [],
      activeWorkout: null,
    });
  });

  it("filters to the 41 verified anatomy exercises, shows 3D Motion and switches to Human Anatomy", () => {
    render(
      <MemoryRouter>
        <ExerciseLibrary />
      </MemoryRouter>,
    );

    const verifiedBtn = screen.getByRole("button", {
      name: /Verified Anatomy \(41\)/i,
    });
    fireEvent.click(verifiedBtn);

    expect(screen.getByRole("status")).toHaveTextContent("41 exercises found");

    // Open Barbell Bench Press details
    fireEvent.click(
      screen.getByRole("button", { name: /View Barbell Bench Press details/i }),
    );

    // Interactive 3D Motion tab is active by default for matched TalktoFit exercises
    expect(screen.getByTestId("exercise-3d-stage")).toBeInTheDocument();
    expect(screen.getByText(/Targeted Muscles/i)).toBeInTheDocument();

    // Switch to full Anatomy tab to inspect verified plate & SVG atlas
    const viewGroup = screen.getByRole("group", {
      name: "Exercise visual view",
    });
    fireEvent.click(within(viewGroup).getByRole("button", { name: "Anatomy" }));

    expect(screen.getByText("Targeted Anatomy")).toBeInTheDocument();
    expect(
      screen.getByAltText(/Barbell Bench Press anatomical illustration/i),
    ).toBeInTheDocument();
    expect(screen.getByText("Primary:")).toBeInTheDocument();
    expect(screen.getByText("Secondary:")).toBeInTheDocument();
  }, 15000);

  it("shows 3D Motion and interactive Anatomy tab (without legacy static Form tab) for non-verified exercises", () => {
    render(
      <MemoryRouter>
        <ExerciseLibrary />
      </MemoryRouter>,
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: /View Decline Barbell Press details/i,
      }),
    );

    expect(screen.getByTestId("exercise-3d-stage")).toBeInTheDocument();

    const viewGroup = screen.getByRole("group", {
      name: "Exercise visual view",
    });
    expect(within(viewGroup).queryByRole("button", { name: "Form" })).toBeNull();
    fireEvent.click(within(viewGroup).getByRole("button", { name: "Anatomy" }));
    expect(screen.getByText(/Targeted Anatomy/i)).toBeInTheDocument();
  });

  it("filters via 16-muscle interactive body map and opens side-by-side comparison modal", () => {
    render(
      <MemoryRouter>
        <ExerciseLibrary />
      </MemoryRouter>,
    );

    const orientationGroup = screen.getByRole("group", {
      name: "Body map orientation",
    });
    fireEvent.click(
      within(orientationGroup).getByRole("button", { name: "Back" }),
    );

    const gluteButtons = screen.getAllByRole("button", { name: /Glutes/i });
    fireEvent.click(gluteButtons[0]);

    // Full encyclopedia now has far more than 8 Glutes exercises
    const statusText = screen.getByRole("status").textContent || "";
    const matchedCount = Number(statusText.match(/(\d+)\s+exercises?/i)?.[1] || 0);
    expect(matchedCount).toBeGreaterThan(20);

    fireEvent.click(screen.getByRole("button", { name: /Reset filters/i }));
    fireEvent.click(
      screen.getByRole("button", {
        name: /Add Barbell Bench Press to comparison/i,
      }),
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: /Add Flat Dumbbell Press to comparison/i,
      }),
    );

    fireEvent.click(screen.getByRole("button", { name: /Compare now/i }));
    expect(screen.getByText("Compare Alternatives")).toBeInTheDocument();
  });
});
