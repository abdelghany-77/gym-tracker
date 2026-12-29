import { useEffect, useRef, useState, Suspense } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import {
  Home,
  Dumbbell,
  Library,
  TrendingUp,
  User,
  Apple,
  ArrowRight,
  Palette,
  Activity,
} from "lucide-react";
import Confetti from "./Confetti";
import NotificationManager from "./NotificationManager";
import OfflineIndicator from "./OfflineIndicator";
import LoadingSkeleton from "./LoadingSkeleton";
import PWAInstallButton from "./PWAInstallButton";
import useWorkoutStore from "../store/workoutStore";

const desktopPrimaryItems = [
  { to: "/", icon: Home, label: "Home", match: (loc) => loc.pathname === "/" },
  {
    to: "/workout",
    icon: Dumbbell,
    label: "Programs",
    match: (loc) => loc.pathname.startsWith("/workout"),
  },
  {
    to: "/exercises",
    icon: Library,
    label: "Library",
    match: (loc) => loc.pathname.startsWith("/exercises"),
  },
  {
    to: "/history",
    icon: TrendingUp,
    label: "Progress",
    match: (loc) => loc.pathname.startsWith("/history"),
  },
];

const mobileNavItems = [
  ...desktopPrimaryItems,
  {
    to: "/profile",
    icon: User,
    label: "Profile",
    match: (loc) => loc.pathname.startsWith("/profile"),
  },
];

const desktopSecondaryItems = [
  {
    to: "/nutrition",
    icon: Apple,
    label: "Nutrition",
    match: (loc) => loc.pathname.startsWith("/nutrition"),
  },
  {
    to: "/profile",
    icon: User,
    label: "Profile",
    match: (loc) => loc.pathname.startsWith("/profile"),
  },
];

function formatMiniElapsed(startedAt, nowMs) {
  if (!startedAt) return "0:00";
  const sec = Math.max(
    0,
    Math.floor((nowMs - new Date(startedAt).getTime()) / 1000),
  );
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export default function Layout() {
  const location = useLocation();
  const mainRef = useRef(null);
  const previousPath = useRef(location.pathname);
  const activeWorkout = useWorkoutStore((state) => state.activeWorkout);
  const [miniNow, setMiniNow] = useState(() => Date.now());

  const showMobileResumeBar = Boolean(
    activeWorkout && location.pathname !== "/workout/active",
  );

  useEffect(() => {
    if (!showMobileResumeBar) return undefined;
    const id = setInterval(() => setMiniNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [showMobileResumeBar]);

  useEffect(() => {
    const allItems = [...mobileNavItems, ...desktopSecondaryItems];
    const section = allItems.find((item) => item.match(location));
    const titleLabel =
      location.pathname === "/design"
        ? "Design System"
        : section?.label || "GymTracker";
    document.title =
      titleLabel === "GymTracker" ? "GymTracker" : `${titleLabel} · GymTracker`;

    if (previousPath.current !== location.pathname) {
      window.scrollTo({ top: 0, behavior: "instant" });
      mainRef.current?.focus({ preventScroll: true });
      previousPath.current = location.pathname;
    }
  }, [location]);

  const activeProgress = activeWorkout
    ? (activeWorkout.exercises || []).reduce(
        (acc, ex) => {
          const sets = ex.sets || [];
          acc.total += sets.length;
          acc.done += sets.filter((s) => s.done).length;
          return acc;
        },
        { done: 0, total: 0 },
      )
    : null;

  return (
    <div className="min-h-dvh w-full overflow-x-hidden bg-base text-ink">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <OfflineIndicator />
      <Confetti />
      <NotificationManager />

      {/* ── Desktop Architectural Sidebar Rail (>= 1024px) ── */}
      <aside className="fixed inset-y-0 start-0 z-40 hidden w-60 flex-col border-e border-edge bg-surface-1 px-3.5 py-5 lg:flex">
        <NavLink
          to="/"
          className="mb-6 flex items-center gap-3 rounded-[12px] px-2 py-2 transition-colors duration-150 hover:bg-surface-2"
          aria-label="GymTracker home"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[11px] bg-brand-fill text-brand-ink">
            <Dumbbell size={19} strokeWidth={2.5} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <span className="font-display block text-[22px] font-extrabold leading-none tracking-wide uppercase text-ink">
              GymTracker
            </span>
            <span className="block text-[11px] font-medium text-ink-subtle mt-0.5">
              Strength &amp; Hypertrophy
            </span>
          </div>
        </NavLink>

        <nav aria-label="Main navigation" className="space-y-1">
          <p className="type-label px-3 pb-1.5 text-ink-subtle">Training</p>
          {desktopPrimaryItems.map(({ to, icon: Icon, label, match }) => {
            const active = match(location);
            return (
              <NavLink
                key={to}
                to={to}
                className={`relative flex min-h-11 items-center gap-3 rounded-[11px] px-3 py-2 text-[13.5px] font-semibold transition-colors duration-150 ${
                  active
                    ? "bg-brand-soft text-brand-text font-bold"
                    : "text-ink-muted hover:bg-surface-2 hover:text-ink"
                }`}
                aria-current={active ? "page" : undefined}
              >
                {active && (
                  <span
                    className="absolute start-0 top-2.5 bottom-2.5 w-[3px] rounded-full bg-brand"
                    aria-hidden="true"
                  />
                )}
                <Icon
                  size={18}
                  strokeWidth={active ? 2.3 : 1.85}
                  aria-hidden="true"
                />
                <span>{label}</span>
              </NavLink>
            );
          })}

          <p className="type-label px-3 pt-5 pb-1.5 text-ink-subtle">
            Account &amp; Fuel
          </p>
          {desktopSecondaryItems.map(({ to, icon: Icon, label, match }) => {
            const active = match(location);
            return (
              <NavLink
                key={to}
                to={to}
                className={`relative flex min-h-11 items-center gap-3 rounded-[11px] px-3 py-2 text-[13.5px] font-semibold transition-colors duration-150 ${
                  active
                    ? "bg-brand-soft text-brand-text font-bold"
                    : "text-ink-muted hover:bg-surface-2 hover:text-ink"
                }`}
                aria-current={active ? "page" : undefined}
              >
                {active && (
                  <span
                    className="absolute start-0 top-2.5 bottom-2.5 w-[3px] rounded-full bg-brand"
                    aria-hidden="true"
                  />
                )}
                <Icon
                  size={18}
                  strokeWidth={active ? 2.3 : 1.85}
                  aria-hidden="true"
                />
                <span>{label}</span>
              </NavLink>
            );
          })}

          {import.meta.env.DEV && (
            <NavLink
              to="/design"
              className={({ isActive }) =>
                `mt-2 flex min-h-10 items-center gap-3 rounded-[11px] px-3 py-2 text-xs font-semibold transition-colors ${
                  isActive
                    ? "bg-surface-3 text-ink"
                    : "text-ink-subtle hover:bg-surface-2 hover:text-ink-muted"
                }`
              }
            >
              <Palette size={15} aria-hidden="true" />
              <span>Design System</span>
            </NavLink>
          )}
        </nav>

        <div className="mt-auto space-y-3 pt-4">
          <PWAInstallButton compact />
          {activeWorkout && (
            <div className="rounded-[14px] border border-brand-border bg-brand-soft/60 p-3.5">
              <NavLink
                to="/workout/active"
                className="group block space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.06em] text-brand-text">
                    <Activity size={13} aria-hidden="true" />
                    Active Session
                  </span>
                  <span className="font-mono-num text-[11px] font-bold text-ink">
                    {formatMiniElapsed(activeWorkout.startedAt, miniNow)}
                  </span>
                </div>
                <p className="truncate text-xs font-bold text-ink">
                  {activeWorkout.programName}
                </p>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-text group-hover:underline">
                  Resume ({activeProgress?.done}/{activeProgress?.total} sets)
                  <ArrowRight size={12} aria-hidden="true" />
                </span>
              </NavLink>
            </div>
          )}
        </div>
      </aside>

      {/* ── Main Content Area ── */}
      {/* Fluid on mobile, generous tablet container (sm/md), full desktop pane beside rail (lg+) */}
      <main
        id="main-content"
        ref={mainRef}
        tabIndex={-1}
        className={`app-main min-h-dvh w-full min-w-0 lg:ps-60 lg:pb-10 ${
          showMobileResumeBar ? "pb-36" : ""
        }`}
      >
        <div className="mx-auto min-h-dvh w-full sm:max-w-3xl lg:max-w-none">
          <div key={location.pathname} className="w-full min-w-0 animate-pageEnter">
            <Suspense fallback={<LoadingSkeleton />}>
              <Outlet />
            </Suspense>
          </div>
        </div>
      </main>

      {/* ── Mobile Floating Active-Workout Resume Dock (< lg) ── */}
      {showMobileResumeBar && (
        <div
          className="pointer-events-none fixed inset-x-0 z-40 px-4 pb-2 lg:hidden"
          style={{
            bottom: "calc(4.1rem + env(safe-area-inset-bottom, 0px))",
          }}
        >
          <NavLink
            to="/workout/active"
            aria-label={`Resume ${activeWorkout.programName}`}
            className="pointer-events-auto mx-auto flex min-h-12 max-w-xl items-center justify-between gap-2.5 rounded-[14px] border border-brand-border bg-surface-1 px-3.5 shadow-[var(--shadow-popover)] transition-colors duration-150 hover:border-brand active:scale-[0.99]"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-brand-soft text-brand-text">
                <Dumbbell size={16} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <span className="block truncate text-xs font-bold text-ink">
                  {activeWorkout.programName}
                </span>
                <span className="font-mono-num block text-[11px] font-medium text-ink-muted">
                  {activeProgress?.done}/{activeProgress?.total} sets ·{" "}
                  {formatMiniElapsed(activeWorkout.startedAt, miniNow)}
                </span>
              </div>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-[9px] bg-brand-fill px-3 py-1.5 text-xs font-bold text-brand-ink">
              Resume <ArrowRight size={13} aria-hidden="true" />
            </span>
          </NavLink>
        </div>
      )}

      {/* ── Mobile & Tablet Bottom Navigation (< lg) ── */}
      <nav
        className="mobile-nav fixed inset-x-0 bottom-0 z-50 border-t border-edge bg-surface-1/96 backdrop-blur-md lg:hidden"
        aria-label="Mobile navigation"
      >
        <div className="mx-auto grid h-16 max-w-3xl grid-cols-5 items-center px-1.5">
          {mobileNavItems.map(({ to, icon: Icon, label, match }) => {
            const active = match(location);
            return (
              <NavLink
                key={to}
                to={to}
                aria-current={active ? "page" : undefined}
                className={`relative flex min-h-12 min-w-0 flex-col items-center justify-center gap-1 rounded-[10px] px-1 py-1.5 transition-colors duration-150 ${
                  active
                    ? "text-brand-text font-bold"
                    : "text-ink-subtle hover:text-ink-muted font-medium"
                }`}
              >
                {active && (
                  <span
                    className="absolute top-0 h-[2.5px] w-7 rounded-full bg-brand"
                    aria-hidden="true"
                  />
                )}
                <Icon
                  size={20}
                  strokeWidth={active ? 2.35 : 1.8}
                  aria-hidden="true"
                />
                <span className="max-w-full truncate text-[10.5px] leading-none">
                  {label}
                </span>
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
