import { HashRouter, Routes, Route, Link } from "react-router-dom";
import Layout from "./components/Layout";
import NavigationController from "./components/NavigationController";
import Dashboard from "./pages/Dashboard";

import useWorkoutStore from "./store/workoutStore";
import Onboarding from "./pages/Onboarding";
import { lazyWithRetry } from "./utils/lazyWithRetry";

// ── Route-level code splitting with automatic chunk-reload recovery ──
const WorkoutSelect = lazyWithRetry(() => import("./pages/WorkoutSelect"));
const ActiveWorkout = lazyWithRetry(() => import("./pages/ActiveWorkout"));
const ExerciseLibrary = lazyWithRetry(() => import("./pages/ExerciseLibrary"));
const ManageExercises = lazyWithRetry(() => import("./pages/ManageExercises"));
const Profile = lazyWithRetry(() => import("./pages/Profile"));
const Nutrition = lazyWithRetry(() => import("./pages/Nutrition"));
const WorkoutHistory = lazyWithRetry(() => import("./pages/WorkoutHistory"));
const DesignSystem = lazyWithRetry(() => import("./pages/DesignSystem"));

const SHOW_DESIGN_ROUTE =
  import.meta.env.DEV ||
  (typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("design") === "1");

export default function App() {
  const onboardingComplete = useWorkoutStore((s) => s.onboardingComplete);

  if (!onboardingComplete) {
    return <Onboarding />;
  }

  return (
    <HashRouter>
      <NavigationController />
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/workout" element={<WorkoutSelect />} />
          <Route path="/workout/active" element={<ActiveWorkout />} />
          <Route path="/exercises" element={<ExerciseLibrary />} />
          <Route path="/exercises/:exerciseId" element={<ExerciseLibrary />} />
          <Route path="/exercises/manage" element={<ManageExercises />} />
          <Route path="/nutrition" element={<Nutrition />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/history" element={<WorkoutHistory />} />
          {SHOW_DESIGN_ROUTE && (
            <Route path="/design" element={<DesignSystem />} />
          )}
          <Route
            path="*"
            element={
              <div className="mx-auto max-w-md px-5 py-20 text-center space-y-4">
                <p className="type-label text-brand-text">404</p>
                <h1 className="type-title text-ink">Page not found</h1>
                <p className="type-body text-ink-muted">
                  This page may have moved. Your workout logs and saved data are
                  still right here.
                </p>
                <Link
                  to="/"
                  className="inline-flex min-h-12 items-center justify-center rounded-[12px] bg-brand-fill px-5 py-3 text-sm font-bold text-brand-ink hover:bg-brand-hover transition-colors active:scale-[0.98]"
                >
                  Back to dashboard
                </Link>
              </div>
            }
          />
        </Route>
      </Routes>
    </HashRouter>
  );
}
