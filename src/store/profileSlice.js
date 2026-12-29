import { loadFromStorage, saveToStorage } from "./helpers";
import { calculateMacros } from "./nutritionSlice";

// ── Profile Slice ──
export const createProfileSlice = (set, get) => ({
  // State
  userProfile: loadFromStorage("gym_profile", {
    name: "",
    weight: 70,
    height: 175,
    age: 24,
  }),

  // Actions
  updateUserProfile: (profile) => {
    set((state) => {
      const validProfile = Object.fromEntries(
        Object.entries(profile).filter(([key, value]) =>
          key === "name"
            ? typeof value === "string"
            : ["weight", "height", "age"].includes(key) &&
              Number.isFinite(value) &&
              value >= 0 &&
              (key !== "age" || Number.isInteger(value)),
        ),
      );
      const updatedProfile = { ...state.userProfile, ...validProfile };
      saveToStorage("gym_profile", updatedProfile);

      // Auto-update nutrition targets based on new profile
      if (
        ["weight", "height", "age"].some(
          (key) => updatedProfile[key] !== state.userProfile[key],
        ) &&
        updatedProfile.weight > 0 &&
        updatedProfile.height > 0
      ) {
        const newTargets = calculateMacros(updatedProfile);
        saveToStorage("gym_nutrition", newTargets);
        return { userProfile: updatedProfile, nutritionTargets: newTargets };
      }

      return { userProfile: updatedProfile };
    });
  },

  // Getters
  getBMI: () => {
    const { userProfile } = get();
    if (
      ![userProfile.weight, userProfile.height].every(
        (value) => Number.isFinite(value) && value > 0,
      )
    )
      return null;
    const heightM = userProfile.height / 100;
    const value = parseFloat(
      (userProfile.weight / (heightM * heightM)).toFixed(1),
    );
    let category = "Normal";
    let color = "text-success-text";
    if (value < 18.5) {
      category = "Underweight";
      color = "text-warning-text";
    } else if (value >= 25 && value < 30) {
      category = "Overweight";
      color = "text-warning-text";
    } else if (value >= 30) {
      category = "Obese";
      color = "text-danger-text";
    }
    return { value, category, color };
  },

  getSuggestedCalories: () => {
    const { userProfile } = get();
    if (
      ![userProfile.weight, userProfile.height].every(
        (value) => Number.isFinite(value) && value > 0,
      )
    )
      return null;
    const age = userProfile.age || 24;
    const bmr =
      10 * userProfile.weight + 6.25 * userProfile.height - 5 * age + 5;
    const tdee = Math.round(bmr * 1.55);
    const surplus = Math.round(tdee + 500);
    return { bmr: Math.round(bmr), tdee, surplus };
  },
});
