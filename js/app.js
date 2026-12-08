// ============================================================================
// StudyQuest — Application Entry & Coordinator (js/app.js)
// Connects storage, game engine, timer, tasks, wardrobe, theme, and toasts.
// ============================================================================

import {
  COSMETIC_CATALOG,
  COSMETIC_CATEGORIES,
  DEFAULT_EQUIPPED_COSMETICS,
  GAME_BALANCE,
  calculateFocusEXP,
  calculateQuestCompletionBonus,
  evaluateUnlocks,
  getCosmeticById,
  getCosmeticRequirementLabel,
  getDifficultyMultiplier,
  getLevelProgress,
  renderCharacterSVG,
} from "./core/engine.js";
import { loadState, saveState } from "./core/storage.js";
import { StudyTimer } from "./components/timer.js";
import { TaskManager } from "./components/tasks.js";

let appState = loadState();
let activeView = "desk";
let activeWardrobeCategory = "all";
let previewItemId = null;
let hasUnseenUnlock = false;
let pendingSwitchHandlers = null;
let isSanctuaryMode = false;

const dom = {
  navDesk: document.getElementById("nav-desk"),
  navWardrobe: document.getElementById("nav-wardrobe"),
  wardrobeDot: document.getElementById("wardrobe-dot"),
  viewDesk: document.getElementById("view-desk"),
  viewWardrobe: document.getElementById("view-wardrobe"),

  headerLevel: document.getElementById("header-level"),
  headerRank: document.getElementById("header-rank"),
  headerExpText: document.getElementById("header-exp-text"),
  headerExpFill: document.getElementById("header-exp-fill"),
  headerExpBar: document.getElementById("header-exp-progressbar"),
  btnSoundToggle: document.getElementById("btn-sound-toggle"),
  btnThemeToggle: document.getElementById("btn-theme-toggle"),
  btnThemeToggle: document.getElementById("btn-theme-toggle"),
  btnSanctuaryToggle: document.getElementById("btn-sanctuary-toggle"),
  btnExitSanctuary: document.getElementById("btn-exit-sanctuary"),

  deskAvatarBtn: document.getElementById("desk-avatar-btn"),
  deskAvatarStage: document.getElementById("desk-avatar-stage"),
  deskLevelNum: document.getElementById("desk-level-num"),
  deskRankTitle: document.getElementById("desk-rank-title"),
  deskExpDetail: document.getElementById("desk-exp-detail"),
  deskTotalExp: document.getElementById("desk-total-exp"),
  deskExpBarFill: document.getElementById("desk-exp-bar-fill"),
  deskTotalFocus: document.getElementById("desk-total-focus"),
  deskUnlockCount: document.getElementById("desk-unlock-count"),
  btnOpenWardrobe: document.getElementById("btn-open-wardrobe"),

  btnBackToDesk: document.getElementById("btn-back-to-desk"),
  wardrobeAvatarStage: document.getElementById("wardrobe-avatar-stage"),
  wardrobePreviewBanner: document.getElementById("wardrobe-preview-banner"),
  wardrobePreviewText: document.getElementById("wardrobe-preview-text"),
  btnPreviewEquip: document.getElementById("btn-preview-equip"),
  btnPreviewClear: document.getElementById("btn-preview-clear"),
  wardrobeEquippedList: document.getElementById("wardrobe-equipped-list"),
  wardrobeCategories: document.getElementById("wardrobe-categories"),
  wardrobeGrid: document.getElementById("wardrobe-grid"),

  switchModal: document.getElementById("switch-modal"),
  switchModalTitle: document.getElementById("switch-modal-title"),
  switchModalBody: document.getElementById("switch-modal-body"),
  btnModalCredit: document.getElementById("btn-modal-credit"),
  btnModalDiscard: document.getElementById("btn-modal-discard"),
  btnModalCancel: document.getElementById("btn-modal-cancel"),

  toastStack: document.getElementById("toast-stack"),
};

// ============================================================================
// COMPONENT INITIALIZATION
// ============================================================================

function getActiveTask() {
  return appState.tasks.find((t) => !t.completed) || null;
}

const taskManager = new TaskManager({
  getState: () => appState,
  onTasksChanged: (tasks) => {
    appState.tasks = tasks;
    persist();
    timer.handlePriorityChanged();
  },
});

const timer = new StudyTimer({
  getState: () => appState,
  getActiveTask,
  onCreditFocusSession: handleCreditFocusSession,
  onQuestCompletedLive: handleQuestCompletedLive,
  onSettingsChanged: handleSettingsChanged,
  onRequestTechniqueSwitch: openSwitchModal,
  onNotify: (title, desc, tone = "default") => showToast({ title, desc, tone }),
  onTickFocus: (pendingSecondsMap, activeTaskId, isRunning) => {
    taskManager.updateLiveCountdowns(
      pendingSecondsMap,
      activeTaskId,
      isRunning,
    );
  },
});

// ============================================================================
// CORE PROGRESSION & SESSION CREDITING
// ============================================================================

function calculateSegmentEXP(seconds, difficulty = null) {
  const safeSeconds = Math.max(0, Number(seconds) || 0);
  if (safeSeconds <= 0) return 0;
  const multiplier = getDifficultyMultiplier(difficulty);
  return Math.round((safeSeconds / 60) * GAME_BALANCE.xpPerMinute * multiplier);
}

function applyUnlocksAndNotifyLevelUp(previousProgress) {
  const { unlockedIds, newlyUnlocked } = evaluateUnlocks(
    appState.player.unlockedCosmetics,
    appState.player.totalEXP,
  );
  appState.player.unlockedCosmetics = unlockedIds;

  const nextProgress = getLevelProgress(appState.player.totalEXP);

  if (nextProgress.level > previousProgress.level || newlyUnlocked.length > 0) {
    if (newlyUnlocked.length > 0) {
      hasUnseenUnlock = true;
      dom.wardrobeDot.hidden = false;
    }

    const unlockNames = newlyUnlocked.map((item) => item.name).join(", ");
    const title =
      nextProgress.level > previousProgress.level
        ? `Level Up — Level ${nextProgress.level} (${nextProgress.rankTitle})`
        : "New Cosmetic Unlocked";

    const desc =
      newlyUnlocked.length > 0
        ? `Unlocked: ${unlockNames}`
        : "Keep building your focus streak to unlock new wardrobe items.";

    showToast({
      title,
      desc,
      tone: "levelup",
      actionLabel: newlyUnlocked.length > 0 ? "Open Wardrobe" : null,
      onAction: () => switchView("wardrobe"),
    });
  }
}

function handleQuestCompletedLive({ taskId, elapsedSeconds }) {
  const targetTask = appState.tasks.find(
    (t) => t.id === taskId && !t.completed,
  );
  if (!targetTask) return;

  const previousProgress = getLevelProgress(appState.player.totalEXP);
  const focusEXP = calculateSegmentEXP(elapsedSeconds, targetTask.difficulty);
  const bonusEXP = calculateQuestCompletionBonus(
    targetTask.targetSeconds,
    targetTask.difficulty,
  );
  const totalAwarded = focusEXP + bonusEXP;
  const focusedMinutes = Math.round((elapsedSeconds / 60) * 10) / 10;

  appState.player.totalEXP += totalAwarded;
  appState.player.totalFocusMinutes =
    Math.round((appState.player.totalFocusMinutes + focusedMinutes) * 10) / 10;

  appState.tasks = appState.tasks.map((task) =>
    task.id === taskId
      ? { ...task, focusedSeconds: task.targetSeconds, completed: true }
      : task,
  );

  applyUnlocksAndNotifyLevelUp(previousProgress);
  persist();

  renderProgressionUI();
  taskManager.render();
  timer.renderActiveQuestStrip();
  if (activeView === "wardrobe") {
    renderWardrobe();
  }

  const nextP1 = getActiveTask();
  showToast({
    title: `Quest Completed — ${targetTask.title}`,
    desc: `+${focusEXP.toLocaleString()} EXP + ${bonusEXP.toLocaleString()} finish bonus${nextP1 ? ` · Next P1: ${nextP1.title}` : ""}`,
    tone: "levelup",
  });
}

function handleCreditFocusSession({ sessionId, segments = [] }) {
  if (
    !sessionId ||
    appState.sessionMeta.creditedSessionIds.includes(sessionId)
  ) {
    return;
  }

  const previousProgress = getLevelProgress(appState.player.totalEXP);
  let totalEarnedEXP = 0;
  let totalBonusEXP = 0;
  let totalCreditedSeconds = 0;
  const completedQuests = [];
  const creditedTaskLabels = [];

  for (const seg of segments) {
    if (!seg || seg.seconds <= 0) continue;
    totalCreditedSeconds += seg.seconds;

    if (seg.taskId) {
      const task = appState.tasks.find((t) => t.id === seg.taskId);
      const difficulty = task ? task.difficulty : null;
      totalEarnedEXP += calculateSegmentEXP(seg.seconds, difficulty);

      if (task && !task.completed) {
        creditedTaskLabels.push(task.title);
        appState.tasks = appState.tasks.map((t) => {
          if (t.id !== task.id) return t;
          const nextFocused = Math.min(
            t.targetSeconds,
            (t.focusedSeconds || 0) + seg.seconds,
          );
          const isNowComplete = nextFocused >= t.targetSeconds;
          if (isNowComplete) {
            const bonusEXP = calculateQuestCompletionBonus(
              t.targetSeconds,
              t.difficulty,
            );
            totalBonusEXP += bonusEXP;
            completedQuests.push({ title: t.title, bonusEXP });
          }
          return {
            ...t,
            focusedSeconds: nextFocused,
            completed: isNowComplete,
          };
        });
      }
    } else {
      totalEarnedEXP += calculateSegmentEXP(seg.seconds, null);
    }
  }

  const focusedMinutes = Math.round((totalCreditedSeconds / 60) * 10) / 10;

  appState.sessionMeta.creditedSessionIds.push(sessionId);
  appState.player.totalEXP += totalEarnedEXP + totalBonusEXP;
  appState.player.totalFocusMinutes =
    Math.round((appState.player.totalFocusMinutes + focusedMinutes) * 10) / 10;
  appState.player.completedSessions += 1;

  applyUnlocksAndNotifyLevelUp(previousProgress);
  persist();

  renderProgressionUI();
  taskManager.updateLiveCountdowns(new Map(), null, false);
  taskManager.render();
  timer.renderActiveQuestStrip();
  if (activeView === "wardrobe") {
    renderWardrobe();
  }

  if (totalEarnedEXP > 0) {
    const minsDisplay = formatStudyDuration(focusedMinutes);
    const uniqueTitles = [...new Set(creditedTaskLabels)];
    const desc =
      uniqueTitles.length === 1
        ? `${minsDisplay} on "${uniqueTitles[0]}"`
        : uniqueTitles.length > 1
          ? `${minsDisplay} across ${uniqueTitles.length} quests`
          : `${minsDisplay} open study (${GAME_BALANCE.defaultMultiplier}x)`;

    showToast({
      title: `+${totalEarnedEXP.toLocaleString()} EXP earned`,
      desc,
    });
  }

  for (const quest of completedQuests) {
    const nextP1 = getActiveTask();
    showToast({
      title: `Quest Completed — ${quest.title} (+${quest.bonusEXP.toLocaleString()} bonus EXP)`,
      desc: nextP1
        ? `Up next as P1: ${nextP1.title}`
        : "All active quests are done!",
      tone: "levelup",
    });
  }
}

function handleSettingsChanged(patch) {
  if (patch.selectedTechnique !== undefined) {
    appState.settings.selectedTechnique = patch.selectedTechnique;
  }
  if (patch.autoAdvance !== undefined) {
    appState.settings.autoAdvance = patch.autoAdvance;
  }
  if (patch.soundEnabled !== undefined) {
    appState.settings.soundEnabled = patch.soundEnabled;
  }
  if (patch.customTimer) {
    appState.settings.customTimer = {
      ...appState.settings.customTimer,
      ...patch.customTimer,
    };
  }
  if (patch.sessionMeta) {
    appState.sessionMeta = { ...appState.sessionMeta, ...patch.sessionMeta };
  }
  persist();
}

function persist() {
  saveState(appState);
}

// ============================================================================
// PROGRESSION, CHARACTER, SOUND & THEME UI
// ============================================================================

function renderProgressionUI() {
  const progress = getLevelProgress(appState.player.totalEXP);

  dom.headerLevel.textContent = `Lv. ${progress.level}`;
  dom.headerRank.textContent = progress.rankTitle;
  dom.headerExpText.textContent = `${progress.currentEXP.toLocaleString()} / ${progress.requiredEXP.toLocaleString()} EXP`;
  dom.headerExpFill.style.width = `${progress.progressPercent}%`;
  dom.headerExpBar.setAttribute(
    "aria-valuenow",
    String(Math.round(progress.progressPercent)),
  );

  dom.deskLevelNum.textContent = `Level ${progress.level}`;
  dom.deskRankTitle.textContent = progress.rankTitle;
  dom.deskExpDetail.textContent = `${progress.currentEXP.toLocaleString()} / ${progress.requiredEXP.toLocaleString()} EXP`;
  dom.deskTotalExp.textContent = `${progress.totalEXP.toLocaleString()} total`;
  dom.deskExpBarFill.style.width = `${progress.progressPercent}%`;
  dom.deskTotalFocus.textContent = `${formatStudyDuration(appState.player.totalFocusMinutes)} studied`;
  dom.deskUnlockCount.textContent = `${appState.player.unlockedCosmetics.length} / ${COSMETIC_CATALOG.length} unlocked`;

  dom.deskAvatarStage.innerHTML = renderCharacterSVG(
    appState.player.equippedCosmetics,
  );
}

function renderSoundToggle() {
  const enabled = appState.settings.soundEnabled;
  dom.btnSoundToggle.setAttribute("aria-pressed", String(enabled));
  dom.btnSoundToggle.querySelector(".icon-sound-on").hidden = !enabled;
  dom.btnSoundToggle.querySelector(".icon-sound-off").hidden = enabled;
}

function applyTheme() {
  const isDark = appState.settings.theme === "dark";
  document.documentElement.dataset.theme = isDark ? "dark" : "light";
  dom.btnThemeToggle.setAttribute("aria-pressed", String(isDark));
  dom.btnThemeToggle.title = isDark
    ? "Switch to light mode"
    : "Switch to dark mode";
  dom.btnThemeToggle.querySelector(".icon-theme-moon").hidden = isDark;
  dom.btnThemeToggle.querySelector(".icon-theme-sun").hidden = !isDark;
}

function setSanctuaryState(active) {
  isSanctuaryMode = Boolean(active);

  if (isSanctuaryMode) {
    if (activeView !== "desk") {
      switchView("desk");
    }
    document.documentElement.dataset.sanctuary = "true";
  } else {
    delete document.documentElement.dataset.sanctuary;
  }

  dom.btnExitSanctuary.hidden = !isSanctuaryMode;
  dom.btnSanctuaryToggle.setAttribute("aria-pressed", String(isSanctuaryMode));
  dom.btnSanctuaryToggle.title = isSanctuaryMode
    ? "Exit Sanctuary Mode"
    : "Enter Sanctuary Mode";
  dom.btnSanctuaryToggle.querySelector(".icon-sanctuary-enter").hidden =
    isSanctuaryMode;
  dom.btnSanctuaryToggle.querySelector(".icon-sanctuary-exit").hidden =
    !isSanctuaryMode;
}

async function enterSanctuaryMode() {
  setSanctuaryState(true);

  const rootEl = document.documentElement;
  const requestFS = rootEl.requestFullscreen || rootEl.webkitRequestFullscreen;
  if (
    requestFS &&
    !document.fullscreenElement &&
    !document.webkitFullscreenElement
  ) {
    try {
      await requestFS.call(rootEl);
    } catch {
      // Keep full-viewport Sanctuary Mode active if iframe/browser blocks native fullscreen
    }
  }
}

async function exitSanctuaryMode() {
  setSanctuaryState(false);

  const exitFS = document.exitFullscreen || document.webkitExitFullscreen;
  if (
    exitFS &&
    (document.fullscreenElement || document.webkitFullscreenElement)
  ) {
    try {
      await exitFS.call(document);
    } catch {
      // Ignore if fullscreen was already exited
    }
  }
}

function toggleSanctuaryMode() {
  if (isSanctuaryMode) {
    exitSanctuaryMode();
  } else {
    enterSanctuaryMode();
  }
}
// ============================================================================
// WARDROBE SYSTEM
// ============================================================================

function getEffectiveWardrobeEquipped() {
  const base = { ...appState.player.equippedCosmetics };
  if (previewItemId) {
    const previewItem = getCosmeticById(previewItemId);
    if (previewItem) {
      base[previewItem.category] = previewItem.id;
    }
  }
  return base;
}
function renderCosmeticThumbnail(item, isUnlocked) {
  let mediaHTML = "";

  if (item.thumbnail) {
    // Optional standalone thumbnail photo (e.g., PNG/JPG)
    mediaHTML = `<img class="cosmetic-thumb-img" src="${item.thumbnail}" alt="" draggable="false">`;
  } else if (!item.asset) {
    // "None" / "Clear Desk" options
    mediaHTML = `
            <svg class="cosmetic-none-icon" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="9"></circle>
                <line x1="5.6" y1="5.6" x2="18.4" y2="18.4"></line>
            </svg>
        `;
  } else if (item.category === "background") {
    // Show the full background image cleanly
    mediaHTML = `<img class="cosmetic-thumb-img" src="${item.asset}" alt="" draggable="false">`;
  } else {
    // Show wearable / desk items cleanly on the neutral base character
    mediaHTML = renderCharacterSVG({
      ...DEFAULT_EQUIPPED_COSMETICS,
      [item.category]: item.id,
    });
  }

  const lockBadge = !isUnlocked
    ? `
            <span class="cosmetic-lock-badge" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                    <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                </svg>
            </span>
        `
    : "";

  return `${mediaHTML}${lockBadge}`;
}

function renderWardrobe() {
  const progress = getLevelProgress(appState.player.totalEXP);
  const unlockedSet = new Set(appState.player.unlockedCosmetics);
  const effectiveEquipped = getEffectiveWardrobeEquipped();

  dom.wardrobeAvatarStage.innerHTML = renderCharacterSVG(effectiveEquipped);

  if (previewItemId) {
    const item = getCosmeticById(previewItemId);
    if (item) {
      const isUnlocked = unlockedSet.has(item.id);
      const isAlreadyEquipped =
        appState.player.equippedCosmetics[item.category] === item.id;
      dom.wardrobePreviewBanner.hidden = false;
      dom.wardrobePreviewText.textContent = isUnlocked
        ? `Previewing "${item.name}".`
        : `Previewing "${item.name}" — ${getCosmeticRequirementLabel(item, progress.level, progress.totalEXP)}.`;
      dom.btnPreviewEquip.hidden = !isUnlocked || isAlreadyEquipped;
    }
  } else {
    dom.wardrobePreviewBanner.hidden = true;
  }

  dom.wardrobeEquippedList.innerHTML = "";
  for (const cat of COSMETIC_CATEGORIES) {
    if (cat.id === "all") continue;
    const equippedId = appState.player.equippedCosmetics[cat.id];
    const equippedItem = getCosmeticById(equippedId);
    const defaultId = DEFAULT_EQUIPPED_COSMETICS[cat.id];

    const row = document.createElement("div");
    row.className = "equipped-row";

    const dt = document.createElement("dt");
    dt.textContent = cat.label;

    const dd = document.createElement("dd");
    const nameSpan = document.createElement("span");
    nameSpan.textContent = equippedItem ? equippedItem.name : "None";
    dd.appendChild(nameSpan);

    if (cat.optional && equippedId !== defaultId) {
      const unequipBtn = document.createElement("button");
      unequipBtn.type = "button";
      unequipBtn.className = "text-btn";
      unequipBtn.dataset.unequipCategory = cat.id;
      unequipBtn.textContent = "Unequip";
      dd.appendChild(unequipBtn);
    }

    row.appendChild(dt);
    row.appendChild(dd);
    dom.wardrobeEquippedList.appendChild(row);
  }

  dom.wardrobeCategories.innerHTML = "";
  for (const cat of COSMETIC_CATEGORIES) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.role = "tab";
    btn.className = `category-tab${activeWardrobeCategory === cat.id ? " is-active" : ""}`;
    btn.dataset.category = cat.id;
    btn.setAttribute(
      "aria-selected",
      String(activeWardrobeCategory === cat.id),
    );
    btn.textContent = cat.label;
    dom.wardrobeCategories.appendChild(btn);
  }

  const items =
    activeWardrobeCategory === "all"
      ? COSMETIC_CATALOG
      : COSMETIC_CATALOG.filter(
          (item) => item.category === activeWardrobeCategory,
        );

  dom.wardrobeGrid.innerHTML = "";
  const fragment = document.createDocumentFragment();

  for (const item of items) {
    const isUnlocked = unlockedSet.has(item.id);
    const isEquipped =
      appState.player.equippedCosmetics[item.category] === item.id;
    const isPreviewing = previewItemId === item.id;
    const catMeta = COSMETIC_CATEGORIES.find((c) => c.id === item.category);

    const card = document.createElement("article");
    card.className = `cosmetic-item${isEquipped ? " is-equipped" : ""}${isPreviewing ? " is-previewing" : ""}${!isUnlocked ? " is-locked" : ""}`;

    const top = document.createElement("div");
    top.className = "cosmetic-top";

    const swatch = document.createElement("div");
    swatch.className = `cosmetic-swatch${!isUnlocked ? " is-locked-thumb" : ""}`;
    swatch.innerHTML = renderCosmeticThumbnail(item, isUnlocked);

    const info = document.createElement("div");
    info.className = "cosmetic-info";

    const nameEl = document.createElement("div");
    nameEl.className = "cosmetic-name";
    nameEl.textContent = item.name;

    const catEl = document.createElement("div");
    catEl.className = "cosmetic-cat";
    catEl.textContent = catMeta ? catMeta.label : item.category;

    info.appendChild(nameEl);
    info.appendChild(catEl);
    top.appendChild(swatch);
    top.appendChild(info);

    const status = document.createElement("p");
    status.className = "cosmetic-status";
    if (isEquipped) {
      status.textContent = "Equipped";
    } else if (isUnlocked) {
      status.textContent =
        item.unlock.type === "starter" ? "Starter item" : "Unlocked";
    } else {
      status.textContent = getCosmeticRequirementLabel(
        item,
        progress.level,
        progress.totalEXP,
      );
    }

    const actions = document.createElement("div");
    actions.className = "cosmetic-actions";

    const previewBtn = document.createElement("button");
    previewBtn.type = "button";
    previewBtn.className = "btn btn--ghost btn--sm";
    previewBtn.dataset.wardrobeAction = "preview";
    previewBtn.dataset.itemId = item.id;
    previewBtn.textContent = isPreviewing ? "Previewing" : "Preview";
    actions.appendChild(previewBtn);

    if (isUnlocked) {
      const equipBtn = document.createElement("button");
      equipBtn.type = "button";
      equipBtn.className = isEquipped
        ? "btn btn--secondary btn--sm"
        : "btn btn--primary btn--sm";
      equipBtn.dataset.wardrobeAction =
        isEquipped && catMeta?.optional ? "unequip" : "equip";
      equipBtn.dataset.itemId = item.id;

      if (
        isEquipped &&
        catMeta?.optional &&
        item.id !== DEFAULT_EQUIPPED_COSMETICS[item.category]
      ) {
        equipBtn.textContent = "Unequip";
      } else if (isEquipped) {
        equipBtn.textContent = "Equipped";
        equipBtn.disabled = true;
      } else {
        equipBtn.textContent = "Equip";
      }
      actions.appendChild(equipBtn);
    }

    card.appendChild(top);
    card.appendChild(status);
    card.appendChild(actions);
    fragment.appendChild(card);
  }

  dom.wardrobeGrid.appendChild(fragment);
}

function equipCosmetic(itemId) {
  const item = getCosmeticById(itemId);
  if (!item) return;
  if (!appState.player.unlockedCosmetics.includes(item.id)) return;

  appState.player.equippedCosmetics[item.category] = item.id;
  previewItemId = null;
  persist();
  renderProgressionUI();
  renderWardrobe();
}

function unequipCategory(category) {
  if (
    !Object.prototype.hasOwnProperty.call(DEFAULT_EQUIPPED_COSMETICS, category)
  )
    return;
  appState.player.equippedCosmetics[category] =
    DEFAULT_EQUIPPED_COSMETICS[category];
  if (previewItemId) {
    const previewItem = getCosmeticById(previewItemId);
    if (previewItem && previewItem.category === category) {
      previewItemId = null;
    }
  }
  persist();
  renderProgressionUI();
  renderWardrobe();
}

// ============================================================================
// NAVIGATION, MODAL & TOASTS
// ============================================================================

function switchView(targetView) {
  activeView = targetView;
  const isDesk = targetView === "desk";

  dom.viewDesk.hidden = !isDesk;
  dom.viewWardrobe.hidden = isDesk;

  dom.navDesk.classList.toggle("is-active", isDesk);
  dom.navWardrobe.classList.toggle("is-active", !isDesk);

  if (isDesk) {
    dom.navDesk.setAttribute("aria-current", "page");
    dom.navWardrobe.removeAttribute("aria-current");
    previewItemId = null;
  } else {
    dom.navWardrobe.setAttribute("aria-current", "page");
    dom.navDesk.removeAttribute("aria-current");
    hasUnseenUnlock = false;
    dom.wardrobeDot.hidden = true;
    renderWardrobe();
  }
}

function openSwitchModal(context) {
  pendingSwitchHandlers = context;
  dom.switchModalTitle.textContent = `Switch to ${context.toTechnique}?`;

  if (context.canCreditFocus) {
    const mins = formatStudyDuration(context.elapsedSeconds / 60);
    const activeTask = getActiveTask();
    const estEXP = calculateFocusEXP(
      context.elapsedSeconds,
      activeTask?.difficulty,
    );
    dom.switchModalBody.textContent = `You have ${mins} of active ${context.fromTechnique} focus time (~${estEXP} EXP). Would you like to credit this focus time before switching?`;
    dom.btnModalCredit.hidden = false;
  } else {
    dom.switchModalBody.textContent = `Your current ${context.fromTechnique} phase is still in progress. Switching now will reset the current phase without awarding EXP.`;
    dom.btnModalCredit.hidden = true;
  }

  dom.switchModal.hidden = false;
  (context.canCreditFocus ? dom.btnModalCredit : dom.btnModalDiscard).focus();
}

function closeSwitchModal() {
  dom.switchModal.hidden = true;
  pendingSwitchHandlers = null;
}

function showToast({
  title,
  desc = "",
  tone = "default",
  actionLabel = null,
  onAction = null,
}) {
  const toast = document.createElement("div");
  toast.className = `toast${tone === "levelup" ? " toast--levelup" : ""}${tone === "warn" ? " toast--warn" : ""}`;

  const titleEl = document.createElement("div");
  titleEl.className = "toast-title";
  titleEl.textContent = title;
  toast.appendChild(titleEl);

  if (desc) {
    const descEl = document.createElement("div");
    descEl.className = "toast-desc";
    descEl.textContent = desc;
    toast.appendChild(descEl);
  }

  if (actionLabel && typeof onAction === "function") {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "toast-action";
    btn.textContent = actionLabel;
    btn.addEventListener("click", () => {
      onAction();
      toast.remove();
    });
    toast.appendChild(btn);
  }

  dom.toastStack.appendChild(toast);

  const lifetime = tone === "levelup" ? 6500 : 4200;
  window.setTimeout(() => {
    toast.remove();
  }, lifetime);
}

function formatStudyDuration(totalMinutes) {
  const rounded = Math.round(totalMinutes);
  if (rounded < 60) return `${rounded}m`;
  const hours = Math.floor(rounded / 60);
  const mins = rounded % 60;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}

// ============================================================================
// GLOBAL EVENT WIRING
// ============================================================================

function bindAppEvents() {
  dom.navDesk.addEventListener("click", () => switchView("desk"));
  dom.navWardrobe.addEventListener("click", () => switchView("wardrobe"));
  dom.btnOpenWardrobe.addEventListener("click", () => switchView("wardrobe"));
  dom.deskAvatarBtn.addEventListener("click", () => switchView("wardrobe"));
  dom.btnBackToDesk.addEventListener("click", () => switchView("desk"));

  dom.btnSoundToggle.addEventListener("click", () => {
    appState.settings.soundEnabled = !appState.settings.soundEnabled;
    persist();
    renderSoundToggle();
  });

  dom.btnThemeToggle.addEventListener("click", () => {
    appState.settings.theme =
      appState.settings.theme === "dark" ? "light" : "dark";
    persist();
    applyTheme();
  });

  dom.btnSanctuaryToggle.addEventListener("click", toggleSanctuaryMode);
  dom.btnExitSanctuary.addEventListener("click", exitSanctuaryMode);

  const handleFullscreenChange = () => {
    const inNativeFullscreen = Boolean(
      document.fullscreenElement || document.webkitFullscreenElement,
    );
    if (!inNativeFullscreen && isSanctuaryMode) {
      setSanctuaryState(false);
    }
  };
  document.addEventListener("fullscreenchange", handleFullscreenChange);
  document.addEventListener("webkitfullscreenchange", handleFullscreenChange);

  dom.wardrobeCategories.addEventListener("click", (event) => {
    const tab = event.target.closest("[data-category]");
    if (!tab) return;
    activeWardrobeCategory = tab.dataset.category;
    renderWardrobe();
  });

  dom.wardrobeGrid.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-wardrobe-action]");
    if (!btn) return;
    const action = btn.dataset.wardrobeAction;
    const itemId = btn.dataset.itemId;

    if (action === "preview") {
      previewItemId = previewItemId === itemId ? null : itemId;
      renderWardrobe();
    } else if (action === "equip") {
      equipCosmetic(itemId);
    } else if (action === "unequip") {
      const item = getCosmeticById(itemId);
      if (item) unequipCategory(item.category);
    }
  });

  dom.wardrobeEquippedList.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-unequip-category]");
    if (!btn) return;
    unequipCategory(btn.dataset.unequipCategory);
  });

  dom.btnPreviewEquip.addEventListener("click", () => {
    if (previewItemId) equipCosmetic(previewItemId);
  });

  dom.btnPreviewClear.addEventListener("click", () => {
    previewItemId = null;
    renderWardrobe();
  });

  dom.btnModalCredit.addEventListener("click", () => {
    const handlers = pendingSwitchHandlers;
    closeSwitchModal();
    if (handlers?.onCreditAndSwitch) handlers.onCreditAndSwitch();
  });

  dom.btnModalDiscard.addEventListener("click", () => {
    const handlers = pendingSwitchHandlers;
    closeSwitchModal();
    if (handlers?.onDiscardAndSwitch) handlers.onDiscardAndSwitch();
  });

  dom.btnModalCancel.addEventListener("click", closeSwitchModal);

  dom.switchModal.addEventListener("click", (event) => {
    if (event.target === dom.switchModal) closeSwitchModal();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (!dom.switchModal.hidden) {
      closeSwitchModal();
    } else if (isSanctuaryMode) {
      exitSanctuaryMode();
    }
  });
}

// Initial render
bindAppEvents();
renderProgressionUI();
renderSoundToggle();
applyTheme();
