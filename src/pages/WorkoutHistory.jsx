import { useState, useMemo, useCallback } from "react";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Dumbbell,
  TrendingUp,
  X,
  Share2,
  PieChart,
  List,
  Search,
  Trophy,
  Plus,
  Trash2,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import useWorkoutStore from "../store/workoutStore";
import WorkoutReceiptModal from "../components/WorkoutReceiptModal";
import LogPastWorkoutModal from "../components/LogPastWorkoutModal";
import AngleRadarChart from "../components/AngleRadarChart";
import ExerciseProgressionChart from "../components/ExerciseProgressionChart";
import { parseLocalDate } from "../utils/dateUtils";
import { todayKey } from "../store/helpers";
import { getCatalogExerciseById } from "../data/exerciseCatalog";
import {
  useSafeTabParam,
  useOverlayBackHandler,
} from "../utils/navigationStack";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  IconButton,
} from "../components/ui";
import { formatVolume, useWeightUnit } from "../utils/uiPreferences";

const HISTORY_TABS = ["sessions", "progression", "calendar", "angles"];

function getSessionVolume(session) {
  return Math.round(
    (session.exercises || []).reduce(
      (sum, ex) =>
        sum +
        (ex.sets || []).reduce(
          (setSum, s) =>
            s.type === "W"
              ? setSum
              : setSum + (Number(s.weight) || 0) * (Number(s.reps) || 0),
          0,
        ),
      0,
    ),
  );
}

export default function WorkoutHistory() {
  const navigate = useNavigate();
  const [unit] = useWeightUnit();
  const history = useWorkoutStore((s) => s.history);
  const exercises = useWorkoutStore((s) => s.exercises);
  const personalRecords = useWorkoutStore((s) => s.personalRecords);
  const deleteHistorySession = useWorkoutStore((s) => s.deleteHistorySession);

  const [activeTab, setActiveTab] = useSafeTabParam(
    "tab",
    "sessions",
    HISTORY_TABS,
  );
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedSession, setSelectedSession] = useState(null);
  const [expandedSessionId, setExpandedSessionId] = useState(null);
  const [selectedCalendarDate, setSelectedCalendarDate] = useState(null);
  const [receiptSession, setReceiptSession] = useState(null);
  const [logModalDate, setLogModalDate] = useState(null);
  const [showLogModal, setShowLogModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [programFilter, setProgramFilter] = useState("all");

  const todayStr = todayKey();

  const closeSelectedSession = useCallback(() => setSelectedSession(null), []);
  useOverlayBackHandler(Boolean(selectedSession), closeSelectedSession);

  const openLogModal = (dateStr = null) => {
    setLogModalDate(dateStr || todayStr);
    setShowLogModal(true);
  };

  const exerciseById = useMemo(
    () => new Map(exercises.map((e) => [e.id, e])),
    [exercises],
  );

  const getExerciseName = (id) =>
    exerciseById.get(id)?.name ||
    getCatalogExerciseById(id)?.name ||
    String(id || "")
      .replace(/^mk_/, "")
      .replace(/[-_]+/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());

  const prsByDate = useMemo(() => {
    const map = {};
    for (const pr of Object.values(personalRecords || {})) {
      if (pr?.date) {
        map[pr.date] = (map[pr.date] || 0) + 1;
      }
    }
    return map;
  }, [personalRecords]);

  const programNames = useMemo(() => {
    const set = new Set();
    for (const s of history) {
      if (s.programName) set.add(s.programName);
    }
    return Array.from(set).sort();
  }, [history]);

  const filteredSessions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...history].reverse().filter((session) => {
      if (programFilter !== "all" && session.programName !== programFilter) {
        return false;
      }
      if (!q) return true;
      if (session.programName?.toLowerCase().includes(q)) return true;
      return (session.exercises || []).some((ex) =>
        getExerciseName(ex.exerciseId).toLowerCase().includes(q),
      );
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [history, searchQuery, programFilter, exerciseById]);

  const calendarData = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startPad = (firstDay.getDay() + 6) % 7;

    const sessionsByDate = {};
    history.forEach((s) => {
      if (!sessionsByDate[s.date]) sessionsByDate[s.date] = [];
      sessionsByDate[s.date].push(s);
    });

    const days = [];
    for (let i = 0; i < startPad; i++) days.push(null);
    for (let d = 1; d <= lastDay.getDate(); d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      days.push({
        day: d,
        date: dateStr,
        sessions: sessionsByDate[dateStr] || [],
        isToday: dateStr === todayStr,
        isFuture: dateStr > todayStr,
      });
    }
    return days;
  }, [currentDate, history, todayStr]);

  const selectedDaySessions = useMemo(() => {
    if (!selectedCalendarDate) return [];
    return history.filter((s) => s.date === selectedCalendarDate);
  }, [history, selectedCalendarDate]);

  const prevMonth = () => {
    setSelectedCalendarDate(null);
    setCurrentDate(
      new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1),
    );
  };
  const nextMonth = () => {
    setSelectedCalendarDate(null);
    setCurrentDate(
      new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1),
    );
  };

  const formatDuration = (s) => {
    if (!s.startedAt || !s.finishedAt) return null;
    const ms = new Date(s.finishedAt) - new Date(s.startedAt);
    const mins = Math.round(ms / 60000);
    return mins > 0 ? `${mins}m` : "<1m";
  };

  const totalSessions = history.length;
  const totalSets = history.reduce(
    (acc, s) =>
      acc + (s.exercises || []).reduce((a, e) => a + (e.sets || []).length, 0),
    0,
  );
  const totalVolume = useMemo(
    () => history.reduce((acc, s) => acc + getSessionVolume(s), 0),
    [history],
  );

  return (
    <div className="px-4 sm:px-5 lg:px-8 pt-4 sm:pt-5 pb-20 lg:pb-8 max-w-6xl mx-auto space-y-4">
      {/* ── Athletic Progress Header with Log Past Workout CTA ── */}
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="type-label text-ink-subtle">Analytics &amp; Log</p>
          <h1 className="type-display text-ink truncate mt-0.5">
            Progress &amp; History
          </h1>
          <p className="font-mono-num text-xs text-ink-muted mt-1">
            {totalSessions} sessions · {totalSets} sets
            {totalVolume > 0 ? ` · ${formatVolume(totalVolume, unit)}` : ""}
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          iconLeft={Plus}
          onClick={() => openLogModal(todayStr)}
          className="shrink-0 whitespace-nowrap"
        >
          Log Past
        </Button>
      </header>

      {/* ── 4-Tab Segmented Navigation ── */}
      <div className="grid grid-cols-4 bg-surface-2 p-1 rounded-[12px] border border-edge gap-1">
        {[
          { id: "sessions", label: "Sessions", icon: List },
          { id: "progression", label: "Strength", icon: TrendingUp },
          { id: "calendar", label: "Calendar", icon: Calendar },
          { id: "angles", label: "Angles", icon: PieChart },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              aria-pressed={isActive}
              className={`h-10 px-1.5 sm:px-2 text-[11px] sm:text-xs font-bold rounded-[9px] flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                isActive
                  ? "bg-brand-fill text-brand-ink"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              <Icon size={13} className="shrink-0" aria-hidden="true" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ── TAB 1: SESSIONS LIST ── */}
      {activeTab === "sessions" && (
        <div className="space-y-2.5 animate-fadeIn">
          {history.length > 0 && (
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search
                  size={14}
                  className="absolute start-3 top-1/2 -translate-y-1/2 text-ink-subtle pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search workout or exercise..."
                  aria-label="Search workout history"
                  className="h-10 w-full rounded-input border border-edge bg-surface-1 ps-9 pe-3 text-xs sm:text-sm text-ink placeholder:text-ink-subtle"
                />
              </div>
              {programNames.length > 1 && (
                <select
                  value={programFilter}
                  onChange={(e) => setProgramFilter(e.target.value)}
                  aria-label="Filter by workout program"
                  className="h-10 rounded-input border border-edge bg-surface-1 px-2.5 text-xs font-semibold text-ink max-w-[140px]"
                >
                  <option value="all">All days</option>
                  {programNames.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          {history.length === 0 ? (
            <EmptyState
              icon={Dumbbell}
              title="No workouts logged yet"
              description="Start a live workout or log a past session so your progress and streaks stay up to date."
              action={
                <div className="flex items-center justify-center gap-2 flex-wrap">
                  <Button variant="primary" size="sm" onClick={() => navigate("/workout")}>
                    Start workout
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => openLogModal(todayStr)}>
                    Log past workout
                  </Button>
                </div>
              }
            />
          ) : filteredSessions.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No matching sessions"
              description="Try clearing your search or day filter."
              action={
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSearchQuery("");
                    setProgramFilter("all");
                  }}
                >
                  Clear filters
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 items-start">
              {filteredSessions.map((session) => {
                const volume = getSessionVolume(session);
                const setsCount = (session.exercises || []).reduce(
                  (acc, e) => acc + (e.sets || []).length,
                  0,
                );
                const prCount = prsByDate[session.date] || 0;
                const duration = formatDuration(session);
                const isExpanded = expandedSessionId === session.id;

                return (
                  <Card
                    key={session.id}
                    padding="none"
                    className="overflow-hidden"
                  >
                    <div className="px-3.5 py-2.5 flex items-center justify-between gap-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedSessionId(isExpanded ? null : session.id)
                        }
                        aria-expanded={isExpanded}
                        className="flex items-center gap-2.5 min-w-0 flex-1 text-start"
                      >
                        <div className="w-9 h-9 rounded-input bg-surface-2 border border-edge flex items-center justify-center shrink-0">
                          <Dumbbell
                            size={15}
                            className="text-brand"
                            aria-hidden="true"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <p className="text-sm font-bold text-ink truncate">
                              {session.programName}
                            </p>
                            {prCount > 0 && (
                              <Badge tone="highlight">
                                <Trophy size={10} aria-hidden="true" />
                                {prCount} PR
                              </Badge>
                            )}
                          </div>
                          <p className="text-[11px] text-ink-muted flex flex-wrap items-center gap-x-1.5 mt-0.5 tabular-nums">
                            <span>
                              {parseLocalDate(session.date).toLocaleDateString(
                                "en-US",
                                { month: "short", day: "numeric" },
                              )}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{setsCount} sets</span>
                            {volume > 0 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-ink font-semibold">
                                  {formatVolume(volume, unit)}
                                </span>
                              </>
                            )}
                            {duration && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>{duration}</span>
                              </>
                            )}
                          </p>
                        </div>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => setSelectedSession(session)}
                          className="min-h-8 px-2 rounded-lg text-[11px] font-semibold text-brand hover:bg-brand/10 transition-colors"
                        >
                          Details
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedSessionId(isExpanded ? null : session.id)
                          }
                          aria-label={isExpanded ? "Hide session details" : "Show session details"}
                          aria-expanded={isExpanded}
                          className="w-8 h-8 rounded-input flex items-center justify-center text-ink-muted hover:text-ink hover:bg-surface-2 transition-colors"
                        >
                          <ChevronDown
                            size={15}
                            className={`transition-transform duration-150 ${
                              isExpanded ? "rotate-180" : ""
                            }`}
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="border-t border-edge bg-surface-2/40 px-3.5 py-2.5 space-y-1.5 animate-fadeIn">
                        {(session.exercises || []).map((ex, i) => (
                          <div
                            key={i}
                            className="flex items-baseline justify-between gap-2 text-xs py-1 border-b border-edge/60 last:border-b-0"
                          >
                            <span className="font-semibold text-ink truncate">
                              {getExerciseName(ex.exerciseId)}
                            </span>
                            <span className="text-[11px] text-ink-muted tabular-nums shrink-0 text-end">
                              {(ex.sets || [])
                                .map((s) => `${s.weight}×${s.reps}`)
                                .join(" · ")}
                            </span>
                          </div>
                        ))}
                        <div className="pt-1 flex items-center justify-end">
                          <button
                            type="button"
                            onClick={() => deleteHistorySession(session.id)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink-subtle hover:text-danger transition-colors py-1"
                          >
                            <Trash2 size={12} aria-hidden="true" />
                            Delete session
                          </button>
                        </div>
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── TAB 2: STRENGTH PROGRESSION ── */}
      {activeTab === "progression" && (
        <div className="animate-fadeIn">
          <ExerciseProgressionChart />
        </div>
      )}

      {/* ── TAB 3: COMPACT INTERACTIVE CALENDAR ── */}
      {activeTab === "calendar" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start animate-fadeIn">
          <Card padding="sm" className="lg:col-span-7 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <IconButton
                icon={ChevronLeft}
                label="Previous month"
                variant="secondary"
                size="sm"
                onClick={prevMonth}
              />
              <h2 className="type-section text-ink">
                {currentDate.toLocaleDateString("en-US", {
                  month: "long",
                  year: "numeric",
                })}
              </h2>
              <IconButton
                icon={ChevronRight}
                label="Next month"
                variant="secondary"
                size="sm"
                onClick={nextMonth}
              />
            </div>

            <div className="grid grid-cols-7 gap-1">
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
                <div
                  key={d}
                  className="text-[11px] text-ink-subtle text-center font-semibold py-0.5"
                >
                  {d}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {calendarData.map((cell, i) =>
                cell === null ? (
                  <div key={`empty-${i}`} className="h-10 sm:h-11" />
                ) : (
                  <button
                    key={cell.date}
                    type="button"
                    disabled={cell.isFuture}
                    onClick={() => {
                      if (cell.sessions.length === 1) {
                        setSelectedCalendarDate(cell.date);
                        setSelectedSession(cell.sessions[0]);
                      } else if (cell.sessions.length > 1) {
                        setSelectedCalendarDate(cell.date);
                      } else if (!cell.isFuture) {
                        setSelectedCalendarDate(cell.date);
                      }
                    }}
                    className={`h-10 sm:h-11 rounded-input flex flex-col items-center justify-center text-xs tabular-nums transition-colors relative ${
                      selectedCalendarDate === cell.date
                        ? "bg-brand text-brand-ink font-extrabold"
                        : cell.sessions.length > 0
                          ? "bg-brand/15 text-brand font-bold hover:bg-brand/25 border border-brand/35"
                          : cell.isToday
                            ? "bg-surface-2 text-ink font-bold ring-1 ring-edge-strong hover:bg-surface-3"
                            : cell.isFuture
                              ? "text-ink-subtle/35 cursor-not-allowed"
                              : "text-ink-muted hover:bg-surface-2 hover:text-ink"
                    }`}
                    aria-label={`${cell.date}${cell.sessions.length > 0 ? `, ${cell.sessions.length} workout(s)` : ", log workout"}`}
                  >
                    <span>{cell.day}</span>
                    {cell.sessions.length > 0 && (
                      <div className="absolute bottom-1 flex items-center gap-0.5">
                        {cell.sessions.slice(0, 3).map((s) => (
                          <span
                            key={s.id}
                            className={`w-1 h-1 rounded-chip ${
                              selectedCalendarDate === cell.date
                                ? "bg-brand-ink"
                                : "bg-brand"
                            }`}
                          />
                        ))}
                      </div>
                    )}
                  </button>
                ),
              )}
            </div>

            <p className="text-[11px] text-ink-subtle text-center pt-0.5">
              Tap any day to view workouts or log a missed session
            </p>
          </Card>

          {selectedCalendarDate && (
            <Card padding="sm" className="lg:col-span-5 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-ink">
                  {parseLocalDate(selectedCalendarDate).toLocaleDateString(
                    "en-US",
                    { weekday: "short", month: "short", day: "numeric" },
                  )}
                  {selectedDaySessions.length > 0
                    ? ` · ${selectedDaySessions.length} session${selectedDaySessions.length > 1 ? "s" : ""}`
                    : " · Rest / Unlogged"}
                </h3>
                <button
                  type="button"
                  onClick={() => openLogModal(selectedCalendarDate)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-brand hover:underline"
                >
                  <Plus size={13} aria-hidden="true" />
                  Log Workout
                </button>
              </div>

              {selectedDaySessions.length > 0 ? (
                <div className="space-y-1.5">
                  {selectedDaySessions.map((session) => (
                    <button
                      key={session.id}
                      type="button"
                      onClick={() => setSelectedSession(session)}
                      className="w-full min-h-11 flex items-center justify-between rounded-input border border-edge bg-surface-2 px-3 py-2 text-start hover:border-brand/50 transition-colors"
                    >
                      <div>
                        <p className="text-xs font-bold text-ink">
                          {session.programName}
                        </p>
                        <p className="text-[11px] text-ink-muted tabular-nums">
                          {(session.exercises || []).length} exercises ·{" "}
                          {formatVolume(getSessionVolume(session), unit)}
                        </p>
                      </div>
                      <ChevronRight
                        size={14}
                        className="text-ink-subtle"
                        aria-hidden="true"
                      />
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-ink-muted">
                  Forgot to track on this day? Tap &ldquo;Log Workout&rdquo; to add it to your history.
                </p>
              )}
            </Card>
          )}
        </div>
      )}

      {/* ── TAB 4: BIOMECHANICAL ANGLES ── */}
      {activeTab === "angles" && (
        <div className="animate-fadeIn">
          <AngleRadarChart />
        </div>
      )}

      {/* ── Selected Session Modal (from Calendar) ── */}
      {selectedSession && (
        <div
          className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm sm:p-4 animate-fadeIn"
          onClick={() => setSelectedSession(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="bg-surface-1 rounded-t-sheet sm:rounded-card w-full max-w-md border border-edge-strong overflow-hidden shadow-elevated p-4 space-y-3 animate-slideUp"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2.5 border-b border-edge">
              <div>
                <h3 className="type-section text-ink">
                  {selectedSession.programName}
                </h3>
                <p className="type-caption text-ink-muted mt-0.5 tabular-nums">
                  {parseLocalDate(selectedSession.date).toLocaleDateString(
                    "en-US",
                    { weekday: "short", month: "short", day: "numeric" },
                  )}
                  {formatDuration(selectedSession) &&
                    ` · ${formatDuration(selectedSession)}`}
                  {getSessionVolume(selectedSession) > 0 &&
                    ` · ${formatVolume(getSessionVolume(selectedSession), unit)}`}
                </p>
              </div>
              <IconButton
                icon={X}
                label="Close session details"
                variant="ghost"
                size="sm"
                onClick={() => setSelectedSession(null)}
              />
            </div>

            <div className="max-h-[45vh] overflow-y-auto divide-y divide-edge pe-1 custom-scrollbar">
              {(selectedSession.exercises || []).map((ex, i) => (
                <div key={i} className="py-2 flex items-baseline justify-between gap-2 text-xs">
                  <p className="font-bold text-ink truncate">
                    {getExerciseName(ex.exerciseId)}
                  </p>
                  <span className="text-[11px] text-ink-muted tabular-nums shrink-0">
                    {(ex.sets || []).map((s) => `${s.weight}×${s.reps}`).join(" · ")}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  const id = selectedSession.id;
                  setSelectedSession(null);
                  deleteHistorySession(id);
                }}
              >
                <Trash2 size={14} aria-hidden="true" />
              </Button>
              <Button
                variant="primary"
                size="sm"
                fullWidth
                iconLeft={Share2}
                onClick={() => {
                  const s = selectedSession;
                  setSelectedSession(null);
                  setReceiptSession(s);
                }}
              >
                View Workout Summary
              </Button>
            </div>
          </div>
        </div>
      )}

      {receiptSession && (
        <WorkoutReceiptModal
          isOpen={Boolean(receiptSession)}
          session={receiptSession}
          onClose={() => setReceiptSession(null)}
        />
      )}

      <LogPastWorkoutModal
        isOpen={showLogModal}
        initialDate={logModalDate}
        onClose={() => setShowLogModal(false)}
        onSaved={(session) => {
          setSelectedCalendarDate(session.date);
        }}
      />
    </div>
  );
}
