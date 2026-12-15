import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ExerciseLibrary from "./ExerciseLibrary";
import useWorkoutStore from "../store/workoutStore";
import exercisesDatabase from "../data/exercises";

describe("ExerciseLibrary Verified Anatomy UX", () => {
  beforeEach(() => {
    useWorkoutStore.setState({ exercises: exercisesDatabase });
  });

  it("filters to the 41 verified anatomy exercises and opens anatomy without video", () => {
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

    expect(screen.getByText("Targeted Anatomy")).toBeInTheDocument();
    expect(document.querySelector("video")).toBeNull();
    expect(
      screen.getByAltText(/Barbell Bench Press anatomical illustration/i),
    ).toBeInTheDocument();
    expect(screen.getByText("Primary:")).toBeInTheDocument();
    expect(screen.getByText("Secondary:")).toBeInTheDocument();
  });

  it("shows static reference preview for non-verified exercises without video", () => {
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

    expect(document.querySelector("video")).toBeNull();
    expect(screen.getByText(/Static reference preview/i)).toBeInTheDocument();
  });

  it("filters via interactive body map and opens side-by-side comparison modal", () => {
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

    expect(screen.getByRole("status")).toHaveTextContent("8 exercises found");
    expect(screen.getByText("Barbell Hip Thrust")).toBeInTheDocument();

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
