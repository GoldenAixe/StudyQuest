// ==========================================
// STUDY GAME - CORE ENGINE
// ==========================================

const GAME_BALANCE = {
  xpPerMinute: 10,
  difficultyMultipliers: {
    easy: 1.0,
    medium: 1.25,
    hard: 1.5,
    epic: 2.0,
  },
  baseLevelXP: 100,
  levelExponent: 1.5,
};

let currentXP = 0;
let currentLevel = 1;
let lifetimeXP = 0;

function getEngineState() {
  return { currentXP, currentLevel, lifetimeXP };
}

function setEngineState(level = 1, xp = 0, lifetime = 0) {
  currentLevel = Math.max(1, parseInt(level) || 1);
  currentXP = Math.max(0, parseInt(xp) || 0);
  lifetimeXP = Math.max(0, parseInt(lifetime) || 0);
}

function calculateTaskXP(minutes, difficulty) {
  const key = (difficulty || "").toLowerCase();
  const multiplier = GAME_BALANCE.difficultyMultipliers[key] || 1.0;
  return Math.round(minutes * GAME_BALANCE.xpPerMinute * multiplier);
}

function getXPRequiredForNextLevel(level = currentLevel) {
  return Math.round(
    GAME_BALANCE.baseLevelXP * Math.pow(level, GAME_BALANCE.levelExponent),
  );
}

function checkLevelUp() {
  let leveledUp = false;
  while (currentXP >= getXPRequiredForNextLevel()) {
    currentXP -= getXPRequiredForNextLevel();
    currentLevel++;
    leveledUp = true;
  }
  return leveledUp;
}

function addXP(amount) {
  currentXP += amount;
  lifetimeXP += amount;
  const leveledUp = checkLevelUp();

  return {
    earnedXP: amount,
    leveledUp: leveledUp,
    newLevel: currentLevel,
    newXP: currentXP,
    requiredXP: getXPRequiredForNextLevel(),
  };
}

function completeTask(task) {
  const earnedXP = calculateTaskXP(task.minutes, task.difficulty);
  return addXP(earnedXP);
}
