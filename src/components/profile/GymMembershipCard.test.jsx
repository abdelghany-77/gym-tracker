import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import GymMembershipCard from "./GymMembershipCard";

describe("GymMembershipCard", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("renders compact upload dropzone when empty and persists uploaded image", async () => {
    render(<GymMembershipCard />);

    expect(screen.getByText("Gym Membership")).toBeInTheDocument();
    expect(screen.getByText("ارفع صورة اشتراك الجيم")).toBeInTheDocument();

    const fileInput = screen.getByLabelText("Upload gym membership image");
    const file = new File(["fake-image-bytes"], "pass.png", {
      type: "image/png",
    });

    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => {
      expect(screen.getByAltText("Gym membership card")).toBeInTheDocument();
    });
    expect(screen.queryByText(/zoom/i)).toBeNull();
    expect(localStorage.getItem("gym_membership_pass_v1")).toContain(
      "data:image/png;base64,",
    );

    // Open full-screen viewer without hint overlay text
    fireEvent.click(
      screen.getByRole("button", {
        name: "Open gym membership card full screen",
      }),
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.queryByText(/pinch or double-tap to zoom/i)).toBeNull();

    // Close lightbox and remove card
    fireEvent.click(screen.getByRole("button", { name: "Close image viewer" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Remove gym membership photo" }),
    );
    expect(screen.queryByAltText("Gym membership card")).toBeNull();
    expect(localStorage.getItem("gym_membership_pass_v1")).toBeNull();
  });
});
