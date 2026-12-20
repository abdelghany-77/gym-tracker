import {
  loadFromStorage,
  loadProgramOverrides,
  saveToStorage,
  todayKey,
} from "./helpers";
import { parseLocalDate } from "../utils/dateUtils";

// ── Workout Slice ──
export const createWorkoutSlice = (set, get) => ({
  // State
  history: loadFromStorage("gym_history", []),
  activeWorkout: null,
  restTimerTrigger: 0,
  restTimerExerciseId: null,
  restTimerSetType: null,
  personalRecords: loadFromStorage("gym_prs", {}),
  showConfetti: false,
  customProgramOverrides: loadProgramOverrides(),
  exerciseNotes: loadFromStorage("gym_exercise_notes", {}),

  // Getters
  getAchievements: () => {
    const { history, personalRecords } = get();
    const achievements = [];
    const total = history.length;
    const prCount = Object.keys(personalRecords).length;
    const totalSets = history.reduce(
      (acc, s) => acc + s.exercises.reduce((a, e) => a + e.sets.length, 0),
      0,
    );

    const addAchievement = (id, label, desc, icon, earned, progress) => {
      achievements.push({ id, label, desc, icon, earned, progress });
    };

    if (total >= 1)
      addAchievement(
        "first_workout",
        "First Step",
        "Completed your first workout",
        "flag",
        true,
      );
    else
      addAchievement(
        "first_workout",
        "First Step",
        "Complete your first workout",
        "flag",
        false,
        `${total}/1`,
      );

    if (total >= 10)
      addAchievement(
        "ten_workouts",
        "Dedicated",
        "Completed 10 workouts",
        "dumbbell",
        true,
      );
    else
      addAchievement(
        "ten_workouts",
        "Dedicated",
        `Complete 10 workouts (${total}/10)`,
        "dumbbell",
        false,
        `${total}/10`,
      );

    if (total >= 25)
      addAchievement(
        "25_workouts",
        "Consistent",
        "Completed 25 workouts",
        "flame",
        true,
      );
    else
      addAchievement(
        "25_workouts",
        "Consistent",
        `Complete 25 workouts (${total}/25)`,
        "flame",
        false,
        `${total}/25`,
      );

    if (total >= 50)
      addAchievement(
        "50_workouts",
        "Iron Will",
        "Completed 50 workouts",
        "zap",
        true,
      );
    else
      addAchievement(
        "50_workouts",
        "Iron Will",
        `Complete 50 workouts (${total}/50)`,
        "zap",
        false,
        `${total}/50`,
      );

    if (total >= 100)
      addAchievement(
        "100_workouts",
        "Legend",
        "Completed 100 workouts",
        "crown",
        true,
      );
    else
      addAchievement(
        "100_workouts",
        "Legend",
        `Complete 100 workouts (${total}/100)`,
        "crown",
        false,
        `${total}/100`,
      );

    if (prCount >= 1)
      addAchievement(
        "first_pr",
        "Record Breaker",
        "Set your first personal record",
        "trophy",
        true,
      );
    else
      addAchievement(
        "first_pr",
        "Record Breaker",
        "Set your first personal record",
        "trophy",
        false,
        `${prCount}/1`,
      );

    if (prCount >= 10)
      addAchievement(
        "ten_prs",
        "PR Machine",
        "Set 10 personal records",
        "target",
        true,
      );
    else
      addAchievement(
        "ten_prs",
        "PR Machine",
        `Set 10 personal records (${prCount}/10)`,
        "target",
        false,
        `${prCount}/10`,
      );

    if (totalSets >= 100)
      addAchievement(
        "100_sets",
        "Volume King",
        "Completed 100 total sets",
        "bar-chart",
        true,
      );
    else
      addAchievement(
        "100_sets",
        "Volume King",
        `Complete 100 sets (${totalSets}/100)`,
        "bar-chart",
        false,
        `${totalSets}/100`,
      );

    if (totalSets >= 500)
      addAchievement(
        "500_sets",
        "Unstoppable",
        "Completed 500 total sets",
        "rocket",
        true,
      );
    else
      addAchievement(
        "500_sets",
        "Unstoppable",
        `Complete 500 sets (${totalSets}/500)`,
        "rocket",
        false,
        `${totalSets}/500`,
      );

    return achievements;
  },

  getWeeklyTrend: () => {
    const { history } = get();
    const weeks = [];
    const now = new Date();
    for (let w = 7; w >= 0; w--) {
      const weekStart = new Date(now);
      weekStart.setDate(now.getDate() - ((now.getDay() + 6) % 7) - w * 7);
      weekStart.setHours(0, 0, 0, 0);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekStart.getDate() + 7);
      const count = history.filter((s) => {
        const d = parseLocalDate(s.date);
        return d >= weekStart && d < weekEnd;
      }).length;
      const label = w === 0 ? "This" : w === 1 ? "Last" : `${w}w`;
      weeks.push({ label, count });
    }
    return weeks;
  },

  getNextWorkout: () => {
    const { weeklySchedule, programs } = get();
    const today = new Date().getDay();
    const scheduleMap = [6, 0, 1, 2, 3, 4, 5];

    for (let offset = 0; offset < 7; offset++) {
      const jsDay = (today + offset) % 7;
      const schedIdx = scheduleMap[jsDay];
      const programId = weeklySchedule[schedIdx];

      if (programId === "rest") {
        return { isRest: true, daysUntil: offset, dayIndex: schedIdx };
      }

      if (programId && programId !== "rest") {
        return {
          program: programs[programId],
          daysUntil: offset,
          dayIndex: schedIdx,
        };
      }
    }
    return null;
  },

  getLastSession: () => {
    const { history } = get();
    if (history.length === 0) return null;
    return history[history.length - 1];
  },

  getGhostData: (exerciseId) => {
    const { history } = get();
    for (let i = history.length - 1; i >= 0; i--) {
      const session = history[i];
      const exerciseData = session.exercises?.find(
        (e) => e.exerciseId === exerciseId && e.sets?.length > 0,
      );
      if (exerciseData) {
        return { date: session.date, sets: exerciseData.sets };
      }
    }
    return null;
  },

  getHeatmapData: () => {
    const { history } = get();
    const map = {};
    history.forEach((session) => {
      const date = session.date;
      map[date] = (map[date] || 0) + 1;
    });
    return map;
  },

  // ── Apply custom overrides to a program's exercise list ──
  getResolvedExercises: (programId) => {
    const { programs, customProgramOverrides } = get();
    const program = programs[programId];
    if (!program) return [];
    const overrides = customProgramOverrides[programId] || {};
    return program.exercises.map((exId) => overrides[exId] || exId);
  },

  // Workout lifecycle
  startWorkout: (programId) => {
    const {
      programs,
      customProgramOverrides,
      activeWorkout,
      activeProgram,
      getExerciseById,
    } = get();
    if (activeWorkout) return;
    const program = programs[programId];
    if (!program) return;

    // Apply any custom overrides to the exercise list
    const overrides = customProgramOverrides[programId] || {};
    const resolvedExerciseIds = program.exercises.map(
      (exId) => overrides[exId] || exId,
    );

    const workoutExercises = resolvedExerciseIds.map((exId, index) => {
      const ex = getExerciseById?.(exId);
      const sets = Array.from({ length: ex?.default_sets || 3 }, () => ({
        weight: "",
        reps: "",
        done: false,
        type: "N",
      }));
      return {
        exerciseId: exId,
        originalExerciseId: program.exercises[index],
        sets,
      };
    });

    set({
      restTimerExerciseId: null,
      activeWorkout: {
        programId,
        programName: program.name,
        trainingPlan: activeProgram || "ppl_upper",
        startedAt: new Date().toISOString(),
        exercises: workoutExercises,
      },
    });
  },

  // Start an ad-hoc freestyle workout (optionally seeded with any catalog exercise IDs)
  startQuickWorkout: ({ name = "Freestyle Workout", exerciseIds = [] } = {}) => {
    const { activeWorkout, activeProgram, getExerciseById } = get();
    if (activeWorkout) return;

    const validExercises = (Array.isArray(exerciseIds) ? exerciseIds : [])
      .map((exId) => {
        const ex = getExerciseById?.(exId);
        if (!ex || ex.isFallback) return null;
        return {
          exerciseId: ex.id,
          originalExerciseId: ex.id,
          sets: Array.from({ length: ex.default_sets || 3 }, () => ({
            weight: "",
            reps: "",
            done: false,
            type: "N",
          })),
        };
      })
      .filter(Boolean);

    set({
      restTimerExerciseId: null,
      activeWorkout: {
        programId: `freestyle_${Date.now()}`,
        programName: name,
        trainingPlan: activeProgram || "ppl_upper",
        startedAt: new Date().toISOString(),
        isFreestyle: true,
        exercises: validExercises,
      },
    });
  },

  updateSet: (exerciseIndex, setIndex, field, value) => {
    set((state) => {
      if (!state.activeWorkout) return state;
      const exercises = [...state.activeWorkout.exercises];
      const sets = [...exercises[exerciseIndex].sets];
      sets[setIndex] = { ...sets[setIndex], [field]: value };
      exercises[exerciseIndex] = { ...exercises[exerciseIndex], sets };
      return {
        activeWorkout: { ...state.activeWorkout, exercises },
      };
    });
  },

  toggleSetDone: (exerciseIndex, setIndex) => {
    set((state) => {
      if (!state.activeWorkout) return state;
      const exercises = [...state.activeWorkout.exercises];
      const sets = [...exercises[exerciseIndex].sets];
      const newDoneState = !sets[setIndex].done;
      sets[setIndex] = { ...sets[setIndex], done: newDoneState };
      exercises[exerciseIndex] = { ...exercises[exerciseIndex], sets };
      return {
        activeWorkout: { ...state.activeWorkout, exercises },
        restTimerTrigger: newDoneState
          ? state.restTimerTrigger + 1
          : state.restTimerTrigger,
        restTimerExerciseId: newDoneState
          ? exercises[exerciseIndex].exerciseId
          : state.restTimerExerciseId,
        restTimerSetType: newDoneState
          ? sets[setIndex].type || "N"
          : state.restTimerSetType,
      };
    });
  },

  // Set-type tagging: N (normal working set) → W (warm-up) → D (drop set) → F (failure) → N
  cycleSetType: (exerciseIndex, setIndex) => {
    set((state) => {
      if (!state.activeWorkout) return state;
      const exercises = [...state.activeWorkout.exercises];
      const sets = [...exercises[exerciseIndex].sets];
      const cycle = { N: "W", W: "D", D: "F", F: "N" };
      const nextType = cycle[sets[setIndex].type || "N"] || "N";
      sets[setIndex] = { ...sets[setIndex], type: nextType };
      exercises[exerciseIndex] = { ...exercises[exerciseIndex], sets };
      return {
        activeWorkout: { ...state.activeWorkout, exercises },
      };
    });
  },

  // Prepend smart warm-up ramp sets (50%×8, 70%×5, 85%×2 rounded to 2.5 kg)
  addWarmupSets: (exerciseIndex, targetWeight) => {
    const base = Number(targetWeight);
    if (!Number.isFinite(base) || base < 10) return;
    const round25 = (v) => Math.max(2.5, Math.round(v / 2.5) * 2.5);
    const warmups = [
      { weight: String(round25(base * 0.5)), reps: "8", done: false, type: "W" },
      { weight: String(round25(base * 0.7)), reps: "5", done: false, type: "W" },
      { weight: String(round25(base * 0.85)), reps: "2", done: false, type: "W" },
    ];
    set((state) => {
      if (!state.activeWorkout) return state;
      const exercises = [...state.activeWorkout.exercises];
      if (!exercises[exerciseIndex]) return state;
      const sets = [...warmups, ...exercises[exerciseIndex].sets];
      exercises[exerciseIndex] = { ...exercises[exerciseIndex], sets };
      return {
        activeWorkout: { ...state.activeWorkout, exercises },
      };
    });
  },

  addSet: (exerciseIndex) => {
    set((state) => {
      if (!state.activeWorkout) return state;
      const exercises = [...state.activeWorkout.exercises];
      const sets = [
        ...exercises[exerciseIndex].sets,
        { weight: "", reps: "", done: false, type: "N" },
      ];
      exercises[exerciseIndex] = { ...exercises[exerciseIndex], sets };
      return {
        activeWorkout: { ...state.activeWorkout, exercises },
      };
    });
  },

  removeSet: (exerciseIndex, setIndex) => {
    set((state) => {
      if (!state.activeWorkout) return state;
      const exercises = [...state.activeWorkout.exercises];
      const sets = exercises[exerciseIndex].sets.filter(
        (_, i) => i !== setIndex,
      );
      if (sets.length === 0) return state;
      exercises[exerciseIndex] = { ...exercises[exerciseIndex], sets };
      return {
        activeWorkout: { ...state.activeWorkout, exercises },
      };
    });
  },

  swapExercise: (exerciseIndex, newExerciseId, permanent = false) => {
    set((state) => {
      if (!state.activeWorkout) return state;

      const exercises = [...state.activeWorkout.exercises];
      const originalExerciseId =
        exercises[exerciseIndex].originalExerciseId ||
        exercises[exerciseIndex].exerciseId;
      const newExercise = state.getExerciseById?.(newExerciseId);
      if (!newExercise || newExercise.isFallback) return state;

      exercises[exerciseIndex] = {
        exerciseId: newExerciseId,
        originalExerciseId,
        sets: Array.from({ length: newExercise.default_sets || 3 }, () => ({
          weight: "",
          reps: "",
          done: false,
          type: "N",
        })),
      };

      const result = {
        activeWorkout: { ...state.activeWorkout, exercises },
      };

      // Permanent swap: store in customProgramOverrides (not mutating base programs)
      if (permanent && state.activeWorkout.programId) {
        const programId = state.activeWorkout.programId;
        const updatedOverrides = { ...state.customProgramOverrides };
        const programOverrides = { ...(updatedOverrides[programId] || {}) };
        programOverrides[originalExerciseId] = newExerciseId;
        updatedOverrides[programId] = programOverrides;
        saveToStorage("gym_custom_program_overrides", updatedOverrides);
        result.customProgramOverrides = updatedOverrides;
      }

      return result;
    });
  },

  reorderExerciseInWorkout: (fromIndex, toIndex) => {
    set((state) => {
      if (!state.activeWorkout) return state;
      const exercises = [...state.activeWorkout.exercises];
      if (
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= exercises.length ||
        toIndex >= exercises.length
      ) {
        return state;
      }
      const [moved] = exercises.splice(fromIndex, 1);
      exercises.splice(toIndex, 0, moved);
      return {
        activeWorkout: { ...state.activeWorkout, exercises },
      };
    });
  },

  addExerciseToWorkout: (exerciseId) => {
    set((state) => {
      if (!state.activeWorkout) return state;
      const target = state.getExerciseById?.(exerciseId);
      if (!target || target.isFallback) return state;
      const sets = Array.from({ length: target.default_sets || 3 }, () => ({
        weight: "",
        reps: "",
        done: false,
        type: "N",
      }));
      return {
        activeWorkout: {
          ...state.activeWorkout,
          exercises: [
            ...state.activeWorkout.exercises,
            {
              exerciseId: target.id,
              originalExerciseId: target.id,
              sets,
            },
          ],
        },
      };
    });
  },

  removeExerciseFromWorkout: (exerciseIndex) => {
    set((state) => {
      if (!state.activeWorkout) return state;
      if (state.activeWorkout.exercises.length <= 1) return state;
      const exercises = state.activeWorkout.exercises.filter(
        (_, i) => i !== exerciseIndex,
      );
      return {
        activeWorkout: { ...state.activeWorkout, exercises },
      };
    });
  },

  finishWorkout: () => {
    const { activeWorkout, history, personalRecords } = get();
    if (!activeWorkout) return;

    const session = {
      id: Date.now().toString(),
      date: todayKey(),
      programId: activeWorkout.programId,
      programName: activeWorkout.programName,
      trainingPlan:
        activeWorkout.trainingPlan || get().activeProgram || "ppl_upper",
      startedAt: activeWorkout.startedAt,
      finishedAt: new Date().toISOString(),
      exercises: activeWorkout.exercises.map((ex) => ({
        exerciseId: ex.exerciseId,
        sets: ex.sets
          .filter((s) => s.done)
          .map((s) => {
            const base = {
              weight: Number(s.weight) || 0,
              reps: Number(s.reps) || 0,
            };
            const hasSpecialType = s.type && s.type !== "N";
            const hasRpe = s.rpe !== undefined && s.rpe !== "" && s.rpe !== null;
            if (!hasSpecialType && !hasRpe) return base;
            return {
              ...base,
              ...(hasSpecialType ? { type: s.type } : {}),
              ...(hasRpe ? { rpe: Number(s.rpe) } : {}),
            };
          }),
      })),
    };

    const updatedPRs = { ...personalRecords };
    session.exercises.forEach((ex) => {
      // Warm-up sets never set personal records.
      ex.sets
        .filter((s) => s.type !== "W")
        .forEach((s) => {
          const currentPR = updatedPRs[ex.exerciseId] || 0;
          if (s.weight > currentPR) {
            updatedPRs[ex.exerciseId] = s.weight;
          }
        });
    });

    const updatedHistory = [...history, session];
    saveToStorage("gym_history", updatedHistory);
    saveToStorage("gym_prs", updatedPRs);

    set({
      history: updatedHistory,
      personalRecords: updatedPRs,
      activeWorkout: null,
      restTimerExerciseId: null,
      showConfetti: true,
    });

    setTimeout(() => set({ showConfetti: false }), 4000);
    return session;
  },

  cancelWorkout: () => {
    set({ activeWorkout: null, restTimerExerciseId: null, restTimerSetType: null });
  },

  // Log a completed workout for any past or current date (YYYY-MM-DD)
  logPastWorkout: ({
    programId = "custom",
    programName = "Logged Workout",
    date,
    durationMinutes = 45,
    exercises = [],
  } = {}) => {
    const { history, personalRecords, activeProgram } = get();
    const safeDate =
      typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)
        ? date
        : todayKey();
    const mins = Math.max(5, Math.min(360, Number(durationMinutes) || 45));

    const startLocal = parseLocalDate(safeDate);
    startLocal.setHours(12, 0, 0, 0);
    const endLocal = new Date(startLocal.getTime() + mins * 60_000);

    const sanitizedExercises = (Array.isArray(exercises) ? exercises : [])
      .map((ex) => {
        const cleanSets = (Array.isArray(ex.sets) ? ex.sets : [])
          .map((s) => {
            const weight = Math.max(0, Number(s.weight) || 0);
            const reps = Math.max(0, Number(s.reps) || 0);
            if (weight === 0 && reps === 0) return null;
            const base = { weight, reps };
            const hasSpecialType = s.type && s.type !== "N";
            const hasRpe =
              s.rpe !== undefined && s.rpe !== "" && s.rpe !== null;
            if (!hasSpecialType && !hasRpe) return base;
            return {
              ...base,
              ...(hasSpecialType ? { type: s.type } : {}),
              ...(hasRpe ? { rpe: Number(s.rpe) } : {}),
            };
          })
          .filter(Boolean);
        if (!ex.exerciseId || cleanSets.length === 0) return null;
        return {
          exerciseId: ex.exerciseId,
          sets: cleanSets,
        };
      })
      .filter(Boolean);

    if (sanitizedExercises.length === 0) return null;

    const session = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      date: safeDate,
      programId: programId || "custom",
      programName: String(programName || "Logged Workout").trim() || "Logged Workout",
      trainingPlan: activeProgram || "ppl_upper",
      startedAt: startLocal.toISOString(),
      finishedAt: endLocal.toISOString(),
      manualLog: true,
      exercises: sanitizedExercises,
    };

    const updatedPRs = { ...personalRecords };
    session.exercises.forEach((ex) => {
      ex.sets
        .filter((s) => s.type !== "W")
        .forEach((s) => {
          const currentPR = updatedPRs[ex.exerciseId] || 0;
          if (s.weight > currentPR) {
            updatedPRs[ex.exerciseId] = s.weight;
          }
        });
    });

    const updatedHistory = [...history, session].sort((a, b) =>
      String(a.date || "").localeCompare(String(b.date || "")),
    );
    saveToStorage("gym_history", updatedHistory);
    saveToStorage("gym_prs", updatedPRs);

    set({
      history: updatedHistory,
      personalRecords: updatedPRs,
    });
    return session;
  },

  deleteHistorySession: (sessionId) => {
    const { history } = get();
    const updatedHistory = history.filter((s) => s.id !== sessionId);
    const recomputedPRs = {};
    updatedHistory.forEach((session) => {
      (session.exercises || []).forEach((ex) => {
        (ex.sets || [])
          .filter((s) => s.type !== "W")
          .forEach((s) => {
            const w = Number(s.weight) || 0;
            if (w > (recomputedPRs[ex.exerciseId] || 0)) {
              recomputedPRs[ex.exerciseId] = w;
            }
          });
      });
    });
    saveToStorage("gym_history", updatedHistory);
    saveToStorage("gym_prs", recomputedPRs);
    set({
      history: updatedHistory,
      personalRecords: recomputedPRs,
    });
  },

  clearHistory: () => {
    saveToStorage("gym_history", []);
    saveToStorage("gym_prs", {});
    set({ history: [], personalRecords: {} });
  },

  setExerciseNote: (exerciseId, note) => {
    if (!exerciseId) return;
    set((state) => {
      const trimmed = String(note ?? "");
      const updated = { ...state.exerciseNotes };
      if (trimmed.trim()) {
        updated[exerciseId] = trimmed;
      } else {
        delete updated[exerciseId];
      }
      saveToStorage("gym_exercise_notes", updated);
      return { exerciseNotes: updated };
    });
  },
});
