// ==========================================
// MAIN INITIALIZATION & UI UPDATES
// ==========================================

// Target the new UI elements
const levelDisplay = document.querySelector(".level-indicator .num");
const xpTextDisplay = document.querySelector(".xp-labels .xp-numbers");
const xpBarFill = document.querySelector(".xp-track .xp-fill");
const titleBadge = document.querySelector(".top-brand .title-badge");

function getTitleForLevel(level) {
  if (level >= 50) return "Master Scholar";
  if (level >= 20) return "Expert Researcher";
  if (level >= 10) return "Scholar";
  if (level >= 5) return "Learner";
  return "Novice Scholar";
}

document.addEventListener("DOMContentLoaded", () => {
  const savedData = loadGameState();

  if (savedData) {
    setEngineState(savedData.level, savedData.xp, savedData.lifetime);
    // activeTasks is a global variable from tasks.js
    if (typeof activeTasks !== "undefined") {
      activeTasks = savedData.tasks || [];
    }
  }

  if (typeof renderTasks === "function") renderTasks();

  const state = getEngineState();
  updatePlayerUI({
    earnedXP: 0,
    leveledUp: false,
    newLevel: state.currentLevel,
    newXP: state.currentXP,
    requiredXP: getXPRequiredForNextLevel(state.currentLevel),
  });
});

function updatePlayerUI(result) {
  levelDisplay.textContent = result.newLevel;
  xpTextDisplay.textContent = `${result.newXP} / ${result.requiredXP} XP`;
  titleBadge.textContent = getTitleForLevel(result.newLevel);

  let fillPercentage = (result.newXP / result.requiredXP) * 100;
  if (fillPercentage > 100) fillPercentage = 100;
  xpBarFill.style.width = `${fillPercentage}%`;
}
