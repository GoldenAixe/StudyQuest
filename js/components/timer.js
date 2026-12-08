// ============================================================================
// StudyQuest — Study Timer Component (js/components/timer.js)
// Drift-free timestamp timer with per-quest mid-session checkpointing
// and live auto-completion when P1 reaches 00:00 remaining.
// ============================================================================

import {
  GAME_BALANCE,
  STUDY_TECHNIQUES,
  calculateFlowtimeBreakMinutes,
  getDifficultyMultiplier,
} from "../core/engine.js";

export class StudyTimer {
  constructor(options) {
    this.getState = options.getState;
    this.getActiveTask = options.getActiveTask;
    this.onCreditFocusSession = options.onCreditFocusSession;
    this.onQuestCompletedLive = options.onQuestCompletedLive;
    this.onSettingsChanged = options.onSettingsChanged;
    this.onRequestTechniqueSwitch = options.onRequestTechniqueSwitch;
    this.onNotify = options.onNotify;
    this.onTickFocus = options.onTickFocus;

    this.el = {
      tabs: document.getElementById("technique-tabs"),
      desc: document.getElementById("technique-desc"),
      customForm: document.getElementById("custom-timer-config"),
      customFocus: document.getElementById("custom-focus-mins"),
      customBreak: document.getElementById("custom-break-mins"),
      customLongBreak: document.getElementById("custom-long-break-mins"),
      customRounds: document.getElementById("custom-rounds"),
      customError: document.getElementById("custom-config-error"),

      stage: document.getElementById("timer-stage"),
      phaseLabel: document.getElementById("timer-phase-label"),
      roundIndicator: document.getElementById("timer-round-indicator"),
      digits: document.getElementById("timer-digits"),
      progressFill: document.getElementById("timer-progress-fill"),
      nextLabel: document.getElementById("timer-next-label"),
      autoToggle: document.getElementById("toggle-auto-advance"),

      flowBox: document.getElementById("flowtime-suggestion"),
      flowText: document.getElementById("flowtime-suggestion-text"),
      btnFlowStart: document.getElementById("btn-flow-start-break"),
      btnFlowSkip: document.getElementById("btn-flow-skip-break"),

      btnPrimary: document.getElementById("btn-timer-primary"),
      btnEnd: document.getElementById("btn-timer-end"),
      btnSkip: document.getElementById("btn-timer-skip"),
      btnReset: document.getElementById("btn-timer-reset"),

      activeQuestTitle: document.getElementById("active-quest-title"),
      activeQuestMult: document.getElementById("active-quest-multiplier"),
    };

    const initialState = this.getState();
    this.techniqueId = initialState.settings.selectedTechnique;
    this.phase = "focus";
    this.isRunning = false;
    this.accumulatedMs = 0;
    this.segmentStartMs = null;
    this.targetDurationMs = 0;
    this.flowSuggestedBreakMins = 5;

    this.pomodoroRound = initialState.sessionMeta.pomodoroRound || 1;
    this.cycleCount = initialState.sessionMeta.cycleCount || 1;

    this.currentSessionId = null;
    this.currentSessionCredited = false;
    this.liveCreditedAnyInSession = false;

    // Per-quest time tracking inside the active focus session
    this.activeFocusTaskId = null;
    this.lastCheckpointMs = 0;
    this.pendingTaskMs = new Map();
    this.pendingOpenMs = 0;

    this.tickHandle = null;
    this.audioContext = null;

    this.syncCustomInputs();
    this.el.autoToggle.checked = Boolean(initialState.settings.autoAdvance);
    this.loadPhase("focus", { autoStart: false });
    this.bindEvents();
    this.render();
  }

  bindEvents() {
    this.el.tabs.addEventListener("click", (event) => {
      const tab = event.target.closest("[data-technique]");
      if (!tab) return;
      const targetId = tab.dataset.technique;
      if (targetId === this.techniqueId) return;
      this.requestTechniqueChange(targetId);
    });

    this.el.btnPrimary.addEventListener("click", () => {
      if (this.isRunning) {
        this.pause();
      } else {
        this.startOrResume();
      }
    });

    this.el.btnReset.addEventListener("click", () => this.resetCurrentPhase());
    this.el.btnEnd.addEventListener("click", () => this.endFocusEarly());
    this.el.btnSkip.addEventListener("click", () => this.skipBreak());

    this.el.btnFlowStart.addEventListener("click", () =>
      this.startFlowtimeBreak(),
    );
    this.el.btnFlowSkip.addEventListener("click", () => this.skipBreak());

    this.el.autoToggle.addEventListener("change", () => {
      this.onSettingsChanged({ autoAdvance: this.el.autoToggle.checked });
    });

    this.el.customForm.addEventListener("submit", (event) => {
      event.preventDefault();
      this.handleSaveCustomSettings();
    });

    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && this.isRunning) {
        this.tick();
      }
    });
  }

  // ------------------------------------------------------------------------
  // Technique Configuration Helpers
  // ------------------------------------------------------------------------

  getActiveConfig() {
    const base =
      STUDY_TECHNIQUES[this.techniqueId] || STUDY_TECHNIQUES.pomodoro;
    if (this.techniqueId !== "custom") return base;

    const custom = this.getState().settings.customTimer;
    return {
      ...base,
      focusMinutes: custom.focusMinutes,
      breakMinutes: custom.breakMinutes,
      longBreakMinutes: custom.longBreakMinutes,
      roundsBeforeLongBreak: custom.roundsBeforeLongBreak,
      description:
        custom.roundsBeforeLongBreak > 0 && custom.longBreakMinutes > 0
          ? `${custom.focusMinutes}m focus, ${custom.breakMinutes}m break, and a ${custom.longBreakMinutes}m long break every ${custom.roundsBeforeLongBreak} rounds.`
          : `${custom.focusMinutes}m focus paired with a ${custom.breakMinutes}m break.`,
    };
  }

  syncCustomInputs() {
    const custom = this.getState().settings.customTimer;
    this.el.customFocus.value = custom.focusMinutes;
    this.el.customBreak.value = custom.breakMinutes;
    this.el.customLongBreak.value = custom.longBreakMinutes;
    this.el.customRounds.value = custom.roundsBeforeLongBreak;
  }

  handleSaveCustomSettings() {
    const focusMinutes = Number(this.el.customFocus.value);
    const breakMinutes = Number(this.el.customBreak.value);
    const longBreakMinutes = Number(this.el.customLongBreak.value);
    const roundsBeforeLongBreak = Number(this.el.customRounds.value);

    if (
      !Number.isInteger(focusMinutes) ||
      focusMinutes < 1 ||
      focusMinutes > 240
    ) {
      this.el.customError.textContent =
        "Focus duration must be a whole number between 1 and 240 minutes.";
      return;
    }
    if (
      !Number.isInteger(breakMinutes) ||
      breakMinutes < 1 ||
      breakMinutes > 60
    ) {
      this.el.customError.textContent =
        "Break duration must be between 1 and 60 minutes.";
      return;
    }
    if (
      !Number.isInteger(longBreakMinutes) ||
      longBreakMinutes < 0 ||
      longBreakMinutes > 90
    ) {
      this.el.customError.textContent =
        "Long break must be between 0 and 90 minutes.";
      return;
    }
    if (
      !Number.isInteger(roundsBeforeLongBreak) ||
      roundsBeforeLongBreak < 0 ||
      roundsBeforeLongBreak > 8
    ) {
      this.el.customError.textContent =
        "Rounds before long break must be between 0 and 8.";
      return;
    }

    this.el.customError.textContent = "";
    this.onSettingsChanged({
      customTimer: {
        focusMinutes,
        breakMinutes,
        longBreakMinutes,
        roundsBeforeLongBreak,
      },
    });

    if (!this.isRunning && this.accumulatedMs === 0) {
      this.loadPhase(this.phase, { autoStart: false });
      this.onNotify(
        "Custom preset saved",
        `${focusMinutes}m focus / ${breakMinutes}m break applied.`,
      );
    } else {
      this.onNotify(
        "Custom preset saved",
        "New durations will apply on your next phase.",
      );
    }
    this.render();
  }

  // ------------------------------------------------------------------------
  // Timestamp Core & Per-Quest Checkpointing
  // ------------------------------------------------------------------------

  getElapsedMs() {
    if (this.isRunning && this.segmentStartMs !== null) {
      return this.accumulatedMs + Math.max(0, Date.now() - this.segmentStartMs);
    }
    return this.accumulatedMs;
  }

  getEffectiveFocusElapsedMs() {
    const cfg = this.getActiveConfig();
    const raw = this.getElapsedMs();
    if (cfg.mode === "countdown" && this.targetDurationMs > 0) {
      return Math.min(raw, this.targetDurationMs);
    }
    return raw;
  }

  getRemainingMs() {
    return Math.max(0, this.targetDurationMs - this.getElapsedMs());
  }

  hasActiveSessionProgress() {
    return (
      this.isRunning || this.accumulatedMs > 0 || this.phase === "suggestion"
    );
  }

  flushCurrentSegment() {
    if (this.phase !== "focus") return;
    const nowElapsedMs = this.getEffectiveFocusElapsedMs();
    const deltaMs = Math.max(0, nowElapsedMs - this.lastCheckpointMs);
    this.lastCheckpointMs = nowElapsedMs;

    if (deltaMs <= 0) return;

    if (this.activeFocusTaskId) {
      const prev = this.pendingTaskMs.get(this.activeFocusTaskId) || 0;
      this.pendingTaskMs.set(this.activeFocusTaskId, prev + deltaMs);
    } else {
      this.pendingOpenMs += deltaMs;
    }
  }

  getLivePendingSecondsMap() {
    const result = new Map();
    if (this.phase !== "focus") return result;

    for (const [taskId, ms] of this.pendingTaskMs.entries()) {
      result.set(taskId, ms);
    }

    const nowElapsedMs = this.getEffectiveFocusElapsedMs();
    const deltaMs = Math.max(0, nowElapsedMs - this.lastCheckpointMs);
    if (deltaMs > 0 && this.activeFocusTaskId) {
      result.set(
        this.activeFocusTaskId,
        (result.get(this.activeFocusTaskId) || 0) + deltaMs,
      );
    }

    const secondsMap = new Map();
    for (const [taskId, ms] of result.entries()) {
      secondsMap.set(taskId, Math.floor(ms / 1000));
    }
    return secondsMap;
  }

  handlePriorityChanged() {
    if (this.phase === "focus" && (this.isRunning || this.getElapsedMs() > 0)) {
      this.flushCurrentSegment();
    }
    this.activeFocusTaskId = this.getActiveTask()?.id || null;
    this.renderActiveQuestStrip();
    this.emitLiveTaskState();
  }

  emitLiveTaskState() {
    if (typeof this.onTickFocus !== "function") return;
    const pendingMap = this.getLivePendingSecondsMap();
    const activeId =
      this.phase === "focus"
        ? this.activeFocusTaskId || this.getActiveTask()?.id || null
        : null;
    this.onTickFocus(
      pendingMap,
      activeId,
      this.phase === "focus" && this.isRunning,
    );
  }

  checkLiveQuestCompletion() {
    if (this.phase !== "focus" || !this.isRunning) return;

    while (true) {
      const activeTask = this.getActiveTask();
      if (!activeTask) {
        this.activeFocusTaskId = null;
        break;
      }

      if (this.activeFocusTaskId !== activeTask.id) {
        this.flushCurrentSegment();
        this.activeFocusTaskId = activeTask.id;
      }

      const nowElapsedMs = this.getEffectiveFocusElapsedMs();
      const uncheckpointedMs = Math.max(
        0,
        nowElapsedMs - this.lastCheckpointMs,
      );
      const alreadyPendingMs = this.pendingTaskMs.get(activeTask.id) || 0;
      const totalForTaskMs = alreadyPendingMs + uncheckpointedMs;
      const neededMs = Math.max(
        0,
        (activeTask.targetSeconds - activeTask.focusedSeconds) * 1000,
      );

      if (totalForTaskMs < neededMs) {
        break;
      }

      // Credit only the exact remaining time this quest needed; roll any overflow into P2
      const consumedFromCurrentMs = Math.max(0, neededMs - alreadyPendingMs);
      this.lastCheckpointMs += consumedFromCurrentMs;
      this.pendingTaskMs.delete(activeTask.id);
      this.liveCreditedAnyInSession = true;

      const completedTaskId = activeTask.id;
      const creditedSeconds = Math.max(1, Math.round(neededMs / 1000));
      this.playChime();

      if (typeof this.onQuestCompletedLive === "function") {
        this.onQuestCompletedLive({
          taskId: completedTaskId,
          elapsedSeconds: creditedSeconds,
        });
      }

      const nextTask = this.getActiveTask();
      this.activeFocusTaskId = nextTask?.id || null;
      this.renderActiveQuestStrip();

      // Safety guard so the loop never repeats on the same task
      if (nextTask && nextTask.id === completedTaskId) {
        break;
      }
    }
  }

  // ------------------------------------------------------------------------
  // Safe Technique Switching
  // ------------------------------------------------------------------------

  requestTechniqueChange(targetTechniqueId) {
    if (!this.hasActiveSessionProgress()) {
      this.applyTechnique(targetTechniqueId);
      return;
    }

    const elapsedSeconds = Math.floor(this.getEffectiveFocusElapsedMs() / 1000);
    const isFocusWithProgress = this.phase === "focus" && elapsedSeconds > 0;

    this.onRequestTechniqueSwitch({
      fromTechnique: this.getActiveConfig().name,
      toTechnique: STUDY_TECHNIQUES[targetTechniqueId].name,
      phase: this.phase,
      elapsedSeconds,
      canCreditFocus:
        isFocusWithProgress &&
        (this.liveCreditedAnyInSession ||
          elapsedSeconds >= this.getMinSecondsToCredit()),
      onCreditAndSwitch: () => {
        this.creditCurrentFocusIfEligible();
        this.applyTechnique(targetTechniqueId);
      },
      onDiscardAndSwitch: () => {
        this.applyTechnique(targetTechniqueId);
      },
    });
  }

  applyTechnique(targetTechniqueId) {
    this.stopTicking();
    this.techniqueId = targetTechniqueId;
    this.isRunning = false;
    this.accumulatedMs = 0;
    this.segmentStartMs = null;
    this.currentSessionId = null;
    this.currentSessionCredited = false;
    this.liveCreditedAnyInSession = false;
    this.pendingTaskMs.clear();
    this.pendingOpenMs = 0;
    this.lastCheckpointMs = 0;
    this.activeFocusTaskId = null;

    if (targetTechniqueId === "pomodoro" || targetTechniqueId === "custom") {
      const cfg = this.getActiveConfig();
      if (
        cfg.roundsBeforeLongBreak > 0 &&
        this.pomodoroRound > cfg.roundsBeforeLongBreak
      ) {
        this.pomodoroRound = 1;
      }
    }

    this.onSettingsChanged({ selectedTechnique: targetTechniqueId });
    this.loadPhase("focus", { autoStart: false });
    this.render();
  }

  // ------------------------------------------------------------------------
  // Phase Lifecycle
  // ------------------------------------------------------------------------

  loadPhase(phase, { autoStart = false, breakMinutesOverride = null } = {}) {
    this.stopTicking();
    this.phase = phase;
    this.isRunning = false;
    this.accumulatedMs = 0;
    this.segmentStartMs = null;
    this.currentSessionId = null;
    this.currentSessionCredited = false;
    this.liveCreditedAnyInSession = false;
    this.pendingTaskMs.clear();
    this.pendingOpenMs = 0;
    this.lastCheckpointMs = 0;
    this.activeFocusTaskId = null;

    const cfg = this.getActiveConfig();

    if (phase === "focus") {
      this.targetDurationMs =
        cfg.mode === "stopwatch" ? 0 : cfg.focusMinutes * 60 * 1000;
    } else if (phase === "break") {
      const mins = breakMinutesOverride ?? cfg.breakMinutes;
      this.targetDurationMs = mins * 60 * 1000;
    } else if (phase === "long-break") {
      const mins =
        breakMinutesOverride ?? (cfg.longBreakMinutes || cfg.breakMinutes);
      this.targetDurationMs = mins * 60 * 1000;
    } else if (phase === "suggestion") {
      this.targetDurationMs = this.flowSuggestedBreakMins * 60 * 1000;
    }

    if (autoStart && phase !== "suggestion") {
      this.startOrResume();
    } else {
      this.render();
    }
  }

  startOrResume() {
    if (this.isRunning || this.phase === "suggestion") return;

    if (this.phase === "focus") {
      if (!this.currentSessionId) {
        this.currentSessionId = this.generateSessionId();
        this.currentSessionCredited = false;
        this.liveCreditedAnyInSession = false;
        this.pendingTaskMs.clear();
        this.pendingOpenMs = 0;
        this.lastCheckpointMs = 0;
      }
      this.activeFocusTaskId = this.getActiveTask()?.id || null;
    }

    this.isRunning = true;
    this.segmentStartMs = Date.now();
    this.startTicking();
    this.render();
  }

  pause() {
    if (!this.isRunning) return;
    if (this.phase === "focus") {
      this.flushCurrentSegment();
    }
    this.accumulatedMs = this.getElapsedMs();
    this.segmentStartMs = null;
    this.isRunning = false;
    this.stopTicking();
    this.render();
  }

  resetCurrentPhase() {
    const targetPhase = this.phase === "suggestion" ? "focus" : this.phase;
    this.loadPhase(targetPhase, { autoStart: false });
  }

  endFocusEarly() {
    if (this.phase !== "focus") return;

    const elapsedMs = this.getEffectiveFocusElapsedMs();
    const elapsedSeconds = Math.floor(elapsedMs / 1000);
    if (elapsedSeconds <= 0) return;

    this.pause();

    const cfg = this.getActiveConfig();
    const credited = this.creditCurrentFocusIfEligible(elapsedSeconds);
    const minSecs = this.getMinSecondsToCredit();

    if (cfg.mode === "stopwatch") {
      if (!credited) {
        this.onNotify(
          "No progress saved",
          `Focus for at least ${minSecs}s to earn EXP and quest progress.`,
          "warn",
        );
      }
      this.flowSuggestedBreakMins =
        calculateFlowtimeBreakMinutes(elapsedSeconds);
      this.loadPhase("suggestion", { autoStart: false });
      this.playChime();
      return;
    }

    if (credited) {
      this.advanceAfterFocusCompletion();
    } else {
      this.onNotify(
        "Session ended early",
        `Focus for at least ${minSecs}s to earn EXP and quest progress.`,
        "warn",
      );
      this.loadPhase("focus", { autoStart: false });
    }
  }

  skipBreak() {
    if (this.phase === "focus") return;
    const wasLongBreak = this.phase === "long-break";
    if (wasLongBreak) {
      this.pomodoroRound = 1;
      this.persistSessionMeta();
    }
    this.loadPhase("focus", { autoStart: false });
  }

  startFlowtimeBreak() {
    if (this.phase !== "suggestion") return;
    this.loadPhase("break", {
      autoStart: true,
      breakMinutesOverride: this.flowSuggestedBreakMins,
    });
  }

  // ------------------------------------------------------------------------
  // Tick & Completion Handling
  // ------------------------------------------------------------------------

  startTicking() {
    this.stopTicking();
    this.tickHandle = window.setInterval(() => this.tick(), 250);
  }

  stopTicking() {
    if (this.tickHandle !== null) {
      window.clearInterval(this.tickHandle);
      this.tickHandle = null;
    }
  }

  tick() {
    if (!this.isRunning) return;

    const cfg = this.getActiveConfig();
    if (cfg.mode === "countdown" || this.phase !== "focus") {
      const remaining = this.getRemainingMs();
      if (remaining <= 0) {
        this.handleCountdownComplete();
        return;
      }
    }

    if (this.phase === "focus") {
      this.checkLiveQuestCompletion();
    }

    this.renderClockAndProgress();
  }

  handleCountdownComplete() {
    this.stopTicking();
    this.flushCurrentSegment();
    const actualSeconds = Math.floor(this.getEffectiveFocusElapsedMs() / 1000);
    this.isRunning = false;
    this.segmentStartMs = null;

    this.playChime();

    if (this.phase === "focus") {
      this.creditCurrentFocusIfEligible(actualSeconds);
      this.advanceAfterFocusCompletion();
    } else {
      const autoStart = this.getState().settings.autoAdvance;
      if (this.phase === "long-break") {
        this.pomodoroRound = 1;
      } else if (this.techniqueId === "52-17" || this.techniqueId === "90-20") {
        this.cycleCount += 1;
      }
      this.persistSessionMeta();
      this.onNotify("Break complete", "Ready for your next focus session.");
      this.loadPhase("focus", { autoStart });
    }
  }

  advanceAfterFocusCompletion() {
    const cfg = this.getActiveConfig();
    const autoStart = this.getState().settings.autoAdvance;
    const usesRounds =
      cfg.roundsBeforeLongBreak > 0 && cfg.longBreakMinutes > 0;

    if (usesRounds) {
      if (this.pomodoroRound >= cfg.roundsBeforeLongBreak) {
        this.persistSessionMeta();
        this.loadPhase("long-break", { autoStart });
      } else {
        this.pomodoroRound += 1;
        this.persistSessionMeta();
        this.loadPhase("break", { autoStart });
      }
    } else {
      this.loadPhase("break", { autoStart });
    }
  }

  getMinSecondsToCredit() {
    const activeTask = this.getActiveTask();
    if (activeTask) {
      const remaining = Math.max(
        0,
        activeTask.targetSeconds - activeTask.focusedSeconds,
      );
      if (remaining > 0 && remaining < GAME_BALANCE.minFocusSecondsForXP) {
        return remaining;
      }
    }
    return GAME_BALANCE.minFocusSecondsForXP;
  }

  creditCurrentFocusIfEligible(overrideSeconds = null) {
    if (this.phase !== "focus") return false;
    if (!this.currentSessionId || this.currentSessionCredited) return false;

    this.flushCurrentSegment();

    const elapsedSeconds =
      overrideSeconds !== null
        ? overrideSeconds
        : Math.floor(this.getEffectiveFocusElapsedMs() / 1000);

    if (
      !this.liveCreditedAnyInSession &&
      elapsedSeconds < this.getMinSecondsToCredit()
    ) {
      return false;
    }

    const segments = [];
    for (const [taskId, ms] of this.pendingTaskMs.entries()) {
      const seconds = Math.floor(ms / 1000);
      if (seconds > 0) {
        segments.push({ taskId, seconds });
      }
    }
    const openSeconds = Math.floor(this.pendingOpenMs / 1000);
    if (openSeconds > 0) {
      segments.push({ taskId: null, seconds: openSeconds });
    }

    this.currentSessionCredited = true;
    this.pendingTaskMs.clear();
    this.pendingOpenMs = 0;

    if (segments.length === 0) {
      return this.liveCreditedAnyInSession;
    }

    this.onCreditFocusSession({
      sessionId: this.currentSessionId,
      elapsedSeconds,
      segments,
      techniqueId: this.techniqueId,
    });
    return true;
  }

  persistSessionMeta() {
    this.onSettingsChanged({
      sessionMeta: {
        pomodoroRound: this.pomodoroRound,
        cycleCount: this.cycleCount,
      },
    });
  }

  // ------------------------------------------------------------------------
  // Rendering
  // ------------------------------------------------------------------------

  render() {
    const cfg = this.getActiveConfig();

    for (const tab of this.el.tabs.querySelectorAll("[data-technique]")) {
      const active = tab.dataset.technique === this.techniqueId;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", String(active));
    }

    this.el.desc.textContent = cfg.description;
    this.el.customForm.hidden = this.techniqueId !== "custom";

    this.el.stage.dataset.phase = this.phase;
    this.el.stage.dataset.running = String(this.isRunning);
    this.el.phaseLabel.textContent = this.getPhaseDisplayName(cfg);

    this.renderRoundIndicator(cfg);
    this.renderActiveQuestStrip();

    const isSuggestion = this.phase === "suggestion";
    this.el.flowBox.hidden = !isSuggestion;
    if (isSuggestion) {
      this.el.flowText.textContent = `Focus session complete. Recommended break: ${this.flowSuggestedBreakMins} minutes.`;
      this.el.btnFlowStart.textContent = `Start ${this.flowSuggestedBreakMins}m Break`;
    }

    this.el.nextLabel.textContent = this.getUpNextText(cfg);

    const hasProgress = this.getElapsedMs() > 0;
    const isBreak = this.phase === "break" || this.phase === "long-break";

    this.el.btnPrimary.hidden = isSuggestion;
    if (this.isRunning) {
      this.el.btnPrimary.textContent = "Pause";
    } else if (hasProgress) {
      this.el.btnPrimary.textContent = "Resume";
    } else {
      this.el.btnPrimary.textContent = isBreak ? "Start Break" : "Start Focus";
    }

    this.el.btnEnd.hidden = isBreak || isSuggestion;
    this.el.btnEnd.disabled = !hasProgress;
    this.el.btnSkip.hidden = !isBreak;
    this.el.btnReset.hidden = isSuggestion;

    this.renderClockAndProgress();
  }

  renderClockAndProgress() {
    const cfg = this.getActiveConfig();
    let displayMs = 0;
    let progressPercent = 0;

    if (this.phase === "suggestion") {
      displayMs = this.flowSuggestedBreakMins * 60 * 1000;
      progressPercent = 100;
    } else if (cfg.mode === "stopwatch" && this.phase === "focus") {
      displayMs = this.getElapsedMs();
      progressPercent = Math.min(100, ((displayMs / 1000) % 3600) / 36);
      if (displayMs >= 3600 * 1000) progressPercent = 100;
    } else {
      displayMs = this.getRemainingMs();
      const elapsed = this.getElapsedMs();
      progressPercent =
        this.targetDurationMs > 0
          ? Math.min(100, (elapsed / this.targetDurationMs) * 100)
          : 0;
    }

    const formatted = this.formatClock(
      displayMs,
      cfg.mode === "stopwatch" && this.phase === "focus",
    );
    this.el.digits.textContent = formatted;
    this.el.progressFill.style.width = `${progressPercent}%`;

    if (
      this.phase === "focus" &&
      this.isRunning &&
      this.el.btnEnd.disabled &&
      this.getElapsedMs() >= 1000
    ) {
      this.el.btnEnd.disabled = false;
    }

    this.emitLiveTaskState();

    if (this.isRunning) {
      const shortPhase = this.phase === "focus" ? "Focus" : "Break";
      document.title = `${formatted} · ${shortPhase} — StudyQuest`;
    } else {
      document.title = "StudyQuest — Focused Study & Progression";
    }
  }

  renderRoundIndicator(cfg) {
    const usesRounds =
      cfg.roundsBeforeLongBreak > 0 && cfg.longBreakMinutes > 0;
    if (usesRounds) {
      const total = cfg.roundsBeforeLongBreak;
      const completedBeforeNow =
        this.phase === "long-break" ? total : this.pomodoroRound - 1;

      const pips = [];
      for (let i = 1; i <= total; i += 1) {
        const isDone = i <= completedBeforeNow;
        const isCurrent = this.phase === "focus" && i === this.pomodoroRound;
        pips.push(
          `<span class="round-pip ${isDone ? "is-done" : ""} ${isCurrent ? "is-current" : ""}"></span>`,
        );
      }

      const label =
        this.phase === "long-break"
          ? `Round ${total} of ${total} complete`
          : `Round ${Math.min(this.pomodoroRound, total)} of ${total}`;

      this.el.roundIndicator.innerHTML = `<span>${label}</span><span class="round-pips" aria-hidden="true">${pips.join("")}</span>`;
      return;
    }

    if (this.techniqueId === "52-17" || this.techniqueId === "90-20") {
      this.el.roundIndicator.textContent = `Cycle ${this.cycleCount}`;
      return;
    }

    if (this.techniqueId === "flowtime") {
      this.el.roundIndicator.textContent =
        this.phase === "focus" ? "Open Stopwatch" : "Tailored Rest";
      return;
    }

    this.el.roundIndicator.textContent = "Custom Cycle";
  }

  renderActiveQuestStrip() {
    const task = this.getActiveTask();
    if (task) {
      const mult = getDifficultyMultiplier(task.difficulty);
      this.el.activeQuestTitle.textContent = task.title;
      this.el.activeQuestTitle.classList.remove("is-unlinked");
      this.el.activeQuestMult.textContent = `${this.formatMultiplier(mult)}x EXP`;
    } else {
      const openMult = getDifficultyMultiplier(null);
      this.el.activeQuestTitle.textContent = "Open Study Session";
      this.el.activeQuestTitle.classList.add("is-unlinked");
      this.el.activeQuestMult.textContent = `${this.formatMultiplier(openMult)}x EXP`;
    }
  }

  formatMultiplier(mult) {
    return Number.isInteger(mult) ? mult.toFixed(1) : String(mult);
  }

  getPhaseDisplayName(cfg) {
    if (this.phase === "suggestion") return "Break Suggested";
    if (this.phase === "long-break") return "Long Break";
    if (this.phase === "break") {
      if (this.techniqueId === "52-17" || this.techniqueId === "90-20")
        return "Rest Phase";
      return "Short Break";
    }
    if (this.techniqueId === "flowtime") return "Flowtime Focus";
    if (this.techniqueId === "90-20") return "Deep Focus";
    return `${cfg.name} Focus`;
  }

  getUpNextText(cfg) {
    if (this.phase === "suggestion") {
      return "Choose whether to take the suggested break or return to focus.";
    }
    if (this.phase === "break") {
      const usesRounds =
        cfg.roundsBeforeLongBreak > 0 && cfg.longBreakMinutes > 0;
      if (usesRounds)
        return `Up next: Focus Round ${this.pomodoroRound} (${cfg.focusMinutes}m)`;
      if (cfg.mode === "stopwatch")
        return "Up next: Flowtime Focus (open stopwatch)";
      return `Up next: Focus Session (${cfg.focusMinutes}m)`;
    }
    if (this.phase === "long-break") {
      return `Up next: Fresh Cycle — Round 1 (${cfg.focusMinutes}m)`;
    }
    if (cfg.mode === "stopwatch") {
      return "Up next: Break duration calculated when you end focus";
    }
    const usesRounds =
      cfg.roundsBeforeLongBreak > 0 && cfg.longBreakMinutes > 0;
    if (usesRounds && this.pomodoroRound >= cfg.roundsBeforeLongBreak) {
      return `Up next: Long Break (${cfg.longBreakMinutes}m)`;
    }
    return `Up next: ${this.techniqueId === "pomodoro" ? "Short Break" : "Rest"} (${cfg.breakMinutes}m)`;
  }

  formatClock(ms, countUp = false) {
    const totalSeconds = countUp ? Math.floor(ms / 1000) : Math.ceil(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    if (hours > 0) {
      return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
    }
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }

  generateSessionId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return `sess_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }

  playChime() {
    if (!this.getState().settings.soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!this.audioContext) {
        this.audioContext = new AudioCtx();
      }
      if (this.audioContext.state === "suspended") {
        this.audioContext.resume();
      }

      const now = this.audioContext.currentTime;
      const notes = [523.25, 659.25];

      notes.forEach((freq, idx) => {
        const osc = this.audioContext.createOscillator();
        const gain = this.audioContext.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.18);

        gain.gain.setValueAtTime(0.001, now + idx * 0.18);
        gain.gain.exponentialRampToValueAtTime(0.11, now + idx * 0.18 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.18 + 0.55);

        osc.connect(gain);
        gain.connect(this.audioContext.destination);
        osc.start(now + idx * 0.18);
        osc.stop(now + idx * 0.18 + 0.6);
      });
    } catch {
      // Ignore audio restrictions silently
    }
  }
}
