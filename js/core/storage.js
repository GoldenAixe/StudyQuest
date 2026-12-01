// ============================================================================
// StudyQuest — Versioned Persistence Layer (js/core/storage.js)
// Handles localStorage saving, loading, sanitization, and schema migrations.
// ============================================================================

import {
  COSMETIC_CATALOG,
  DEFAULT_EQUIPPED_COSMETICS,
  STUDY_TECHNIQUES,
  evaluateUnlocks,
  getStarterCosmeticIds,
} from "./engine.js";

export const STORAGE_KEY = "studyquest_save_v1";
export const SCHEMA_VERSION = 1;
const MAX_CREDITED_SESSIONS = 200;

export function createDefaultState() {
  return {
    version: SCHEMA_VERSION,
    player: {
      totalEXP: 0,
      unlockedCosmetics: getStarterCosmeticIds(),
      equippedCosmetics: { ...DEFAULT_EQUIPPED_COSMETICS },
      totalFocusMinutes: 0,
      completedSessions: 0,
    },
    settings: {
      selectedTechnique: "pomodoro",
      autoAdvance: false,
      soundEnabled: true,
      customTimer: {
        focusMinutes: 30,
        breakMinutes: 10,
        longBreakMinutes: 20,
        roundsBeforeLongBreak: 4,
      },
    },
    tasks: [],
    selectedTaskId: null,
    sessionMeta: {
      pomodoroRound: 1,
      cycleCount: 1,
      creditedSessionIds: [],
    },
  };
}

function clampInt(value, min, max, fallback) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.round(num)));
}

function sanitizeTasks(rawTasks) {
  if (!Array.isArray(rawTasks)) return [];
  const validDifficulties = new Set(["easy", "medium", "hard", "epic"]);

  return rawTasks
    .filter(
      (t) =>
        t &&
        typeof t === "object" &&
        typeof t.title === "string" &&
        t.title.trim().length > 0,
    )
    .map((t) => ({
      id:
        typeof t.id === "string" && t.id.trim()
          ? t.id
          : `task_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      title: t.title.trim().slice(0, 80),
      description:
        typeof t.description === "string"
          ? t.description.trim().slice(0, 140)
          : "",
      difficulty: validDifficulties.has(t.difficulty) ? t.difficulty : "medium",
      completed: Boolean(t.completed),
      focusedMinutes: Math.max(0, Number(t.focusedMinutes) || 0),
      createdAt: Number.isFinite(Number(t.createdAt))
        ? Number(t.createdAt)
        : Date.now(),
    }));
}

function sanitizeState(raw) {
  const defaults = createDefaultState();
  if (!raw || typeof raw !== "object") return defaults;

  // Future schema migrations can be applied here based on raw.version
  const validCosmeticIds = new Set(COSMETIC_CATALOG.map((c) => c.id));
  const totalEXP = clampInt(raw.player?.totalEXP, 0, 100_000_000, 0);

  const savedUnlocked = Array.isArray(raw.player?.unlockedCosmetics)
    ? raw.player.unlockedCosmetics.filter((id) => validCosmeticIds.has(id))
    : [];
  const { unlockedIds } = evaluateUnlocks(savedUnlocked, totalEXP);
  const unlockedSet = new Set(unlockedIds);

  const equippedCosmetics = { ...DEFAULT_EQUIPPED_COSMETICS };
  if (
    raw.player?.equippedCosmetics &&
    typeof raw.player.equippedCosmetics === "object"
  ) {
    for (const [category, itemId] of Object.entries(
      DEFAULT_EQUIPPED_COSMETICS,
    )) {
      const candidate = raw.player.equippedCosmetics[category];
      if (typeof candidate === "string" && unlockedSet.has(candidate)) {
        equippedCosmetics[category] = candidate;
      } else {
        equippedCosmetics[category] = itemId;
      }
    }
  }

  const techniqueCandidate = raw.settings?.selectedTechnique;
  const selectedTechnique = Object.prototype.hasOwnProperty.call(
    STUDY_TECHNIQUES,
    techniqueCandidate,
  )
    ? techniqueCandidate
    : defaults.settings.selectedTechnique;

  const rawCustom = raw.settings?.customTimer || {};
  const customTimer = {
    focusMinutes: clampInt(
      rawCustom.focusMinutes,
      1,
      240,
      defaults.settings.customTimer.focusMinutes,
    ),
    breakMinutes: clampInt(
      rawCustom.breakMinutes,
      1,
      60,
      defaults.settings.customTimer.breakMinutes,
    ),
    longBreakMinutes: clampInt(
      rawCustom.longBreakMinutes,
      0,
      90,
      defaults.settings.customTimer.longBreakMinutes,
    ),
    roundsBeforeLongBreak: clampInt(
      rawCustom.roundsBeforeLongBreak,
      0,
      8,
      defaults.settings.customTimer.roundsBeforeLongBreak,
    ),
  };

  const tasks = sanitizeTasks(raw.tasks);
  const selectedTaskId = tasks.some(
    (t) => t.id === raw.selectedTaskId && !t.completed,
  )
    ? raw.selectedTaskId
    : null;

  const creditedSessionIds = Array.isArray(raw.sessionMeta?.creditedSessionIds)
    ? raw.sessionMeta.creditedSessionIds
        .filter((id) => typeof id === "string")
        .slice(-MAX_CREDITED_SESSIONS)
    : [];

  return {
    version: SCHEMA_VERSION,
    player: {
      totalEXP,
      unlockedCosmetics: unlockedIds,
      equippedCosmetics,
      totalFocusMinutes: Math.max(
        0,
        Number(raw.player?.totalFocusMinutes) || 0,
      ),
      completedSessions: clampInt(
        raw.player?.completedSessions,
        0,
        1_000_000,
        0,
      ),
    },
    settings: {
      selectedTechnique,
      autoAdvance: Boolean(raw.settings?.autoAdvance),
      soundEnabled:
        raw.settings?.soundEnabled !== undefined
          ? Boolean(raw.settings.soundEnabled)
          : true,
      customTimer,
    },
    tasks,
    selectedTaskId,
    sessionMeta: {
      pomodoroRound: clampInt(raw.sessionMeta?.pomodoroRound, 1, 8, 1),
      cycleCount: clampInt(raw.sessionMeta?.cycleCount, 1, 999, 1),
      creditedSessionIds,
    },
  };
}

export function loadState() {
  try {
    const rawText = window.localStorage.getItem(STORAGE_KEY);
    if (!rawText) return createDefaultState();
    const parsed = JSON.parse(rawText);
    return sanitizeState(parsed);
  } catch (error) {
    console.warn(
      "StudyQuest: Saved data could not be read. Loading default state.",
      error,
    );
    return createDefaultState();
  }
}

export function saveState(state) {
  try {
    const payload = {
      ...state,
      version: SCHEMA_VERSION,
      sessionMeta: {
        ...state.sessionMeta,
        creditedSessionIds: (state.sessionMeta?.creditedSessionIds || []).slice(
          -MAX_CREDITED_SESSIONS,
        ),
      },
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch (error) {
    console.error(
      "StudyQuest: Failed to persist state to localStorage.",
      error,
    );
    return false;
  }
}
