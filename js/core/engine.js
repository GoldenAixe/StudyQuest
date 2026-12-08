// ============================================================================
// StudyQuest — Core Game Engine (js/core/engine.js)
// ============================================================================

export const GAME_BALANCE = {
  xpPerMinute: 10,
  minFocusSecondsForXP: 60, // Set lower (e.g., 5) while testing
  maxSingleSessionMinutes: 480,

  defaultMultiplier: 0.75,
  questCompletionBonusRate: 0.2,
  difficultyMultipliers: {
    easy: 1.0,
    medium: 1.25,
    hard: 1.5,
    epic: 2.0,
  },

  baseLevelXP: 150,
  levelExponent: 1.45,

  rankTitles: [
    { minLevel: 1, title: "Apprentice" },
    { minLevel: 3, title: "Note-Taker" },
    { minLevel: 5, title: "Scholar" },
    { minLevel: 8, title: "Archivist" },
    { minLevel: 12, title: "Fellow" },
    { minLevel: 16, title: "Sage" },
    { minLevel: 22, title: "Luminary" },
  ],

  flowtimeBreakBrackets: [
    { maxFocusMinutes: 25, breakMinutes: 5 },
    { maxFocusMinutes: 50, breakMinutes: 8 },
    { maxFocusMinutes: 90, breakMinutes: 10 },
    { maxFocusMinutes: Infinity, breakMinutes: 15 },
  ],
};

export const STUDY_TECHNIQUES = {
  pomodoro: {
    id: "pomodoro",
    name: "Pomodoro",
    mode: "countdown",
    focusMinutes: 25,
    breakMinutes: 5,
    longBreakMinutes: 15,
    roundsBeforeLongBreak: 4,
    description:
      "25m focus, 5m short break, and a 15m long break after 4 completed rounds.",
  },
  "52-17": {
    id: "52-17",
    name: "52 / 17",
    mode: "countdown",
    focusMinutes: 52,
    breakMinutes: 17,
    longBreakMinutes: 0,
    roundsBeforeLongBreak: 0,
    description:
      "52m of dedicated study paired with a full 17m restorative rest.",
  },
  "90-20": {
    id: "90-20",
    name: "90 / 20",
    mode: "countdown",
    focusMinutes: 90,
    breakMinutes: 20,
    longBreakMinutes: 0,
    roundsBeforeLongBreak: 0,
    description:
      "90m deep-focus block aligned with ultradian rhythms, followed by a 20m recovery.",
  },
  flowtime: {
    id: "flowtime",
    name: "Flowtime",
    mode: "stopwatch",
    focusMinutes: 0,
    breakMinutes: 5,
    longBreakMinutes: 0,
    roundsBeforeLongBreak: 0,
    description:
      "Open-ended stopwatch. End when your focus dips to receive a tailored break duration.",
  },
  custom: {
    id: "custom",
    name: "Custom",
    mode: "countdown",
    focusMinutes: 30,
    breakMinutes: 10,
    longBreakMinutes: 20,
    roundsBeforeLongBreak: 4,
    description:
      "Set your own focus, break, and optional long-break intervals.",
  },
};

export const COSMETIC_CATEGORIES = [
  { id: "all", label: "All" },
  { id: "background", label: "Backgrounds", optional: false },
  { id: "hair", label: "Hairstyles", optional: false },
  { id: "hat", label: "Headwear", optional: true },
  { id: "outfit", label: "Clothing", optional: false },
  { id: "face", label: "Face", optional: true },
  { id: "companion", label: "Desk Items", optional: true },
];

export const DEFAULT_EQUIPPED_COSMETICS = {
  background: "bg-desk",
  hair: "hair-classic",
  hat: "hat-none",
  outfit: "outfit-sweater",
  face: "face-none",
  companion: "comp-none",
};

export const BASE_CHARACTER_ASSETS = {
  head: "assets/wardrobe/base-head.svg",
  desk: "assets/wardrobe/base-desk.svg",
};

export const COSMETIC_CATALOG = [
  // Backgrounds
  {
    id: "bg-desk",
    category: "background",
    name: "Morning Desk",
    swatch: "#e6dcc8",
    asset: "assets/wardrobe/bg-desk.svg",
    unlock: { type: "starter" },
  },
  {
    id: "bg-library",
    category: "background",
    name: "Sunlit Archive",
    swatch: "#c9b18f",
    asset: "assets/wardrobe/bg-library.svg",
    unlock: { type: "level", value: 2 },
  },
  {
    id: "bg-rain",
    category: "background",
    name: "Rainy Window",
    swatch: "#8ea3ad",
    asset: "assets/wardrobe/bg-rain.svg",
    unlock: { type: "level", value: 4 },
  },
  {
    id: "bg-observatory",
    category: "background",
    name: "Night Observatory",
    swatch: "#28364a",
    asset: "assets/wardrobe/bg-observatory.svg",
    unlock: { type: "level", value: 7 },
  },

  // Hairstyles
  {
    id: "hair-classic",
    category: "hair",
    name: "Tousled Crop",
    swatch: "#3d2e26",
    asset: "assets/wardrobe/hair-classic.svg",
    backAsset: null,
    unlock: { type: "starter" },
  },
  {
    id: "hair-bob",
    category: "hair",
    name: "Neat Bob",
    swatch: "#2c2523",
    asset: "assets/wardrobe/hair-bob.svg",
    backAsset: "assets/wardrobe/hair-bob-back.svg",
    unlock: { type: "starter" },
  },
  {
    id: "hair-bun",
    category: "hair",
    name: "High Study Bun",
    swatch: "#593b2b",
    asset: "assets/wardrobe/hair-bun.svg",
    backAsset: "assets/wardrobe/hair-bun-back.svg",
    unlock: { type: "exp", value: 300 },
  },
  {
    id: "hair-waves",
    category: "hair",
    name: "Long Waves",
    swatch: "#4a352a",
    asset: "assets/wardrobe/hair-waves.svg",
    backAsset: "assets/wardrobe/hair-waves-back.svg",
    unlock: { type: "level", value: 3 },
  },
  {
    id: "hair-spiky",
    category: "hair",
    name: "Windblown Spikes",
    swatch: "#252930",
    asset: "assets/wardrobe/hair-spiky.svg",
    backAsset: null,
    unlock: { type: "level", value: 5 },
  },

  // Headwear
  {
    id: "hat-none",
    category: "hat",
    name: "None",
    swatch: "#ece7dc",
    asset: null,
    unlock: { type: "starter" },
  },
  {
    id: "hat-beanie",
    category: "hat",
    name: "Ribbed Beanie",
    swatch: "#2c5b4c",
    asset: "assets/wardrobe/hat-beanie.svg",
    unlock: { type: "level", value: 2 },
  },
  {
    id: "hat-beret",
    category: "hat",
    name: "Terracotta Beret",
    swatch: "#b86432",
    asset: "assets/wardrobe/hat-beret.svg",
    unlock: { type: "level", value: 3 },
  },
  {
    id: "hat-headphones",
    category: "hat",
    name: "Studio Headphones",
    swatch: "#394246",
    asset: "assets/wardrobe/hat-headphones.svg",
    unlock: { type: "exp", value: 1000 },
  },
  {
    id: "hat-laurel",
    category: "hat",
    name: "Scholar Laurel",
    swatch: "#b79238",
    asset: "assets/wardrobe/hat-laurel.svg",
    unlock: { type: "level", value: 6 },
  },
  {
    id: "hat-wizard",
    category: "hat",
    name: "Midnight Hat",
    swatch: "#2c3654",
    asset: "assets/wardrobe/hat-wizard.svg",
    unlock: { type: "level", value: 9 },
  },

  // Clothing
  {
    id: "outfit-sweater",
    category: "outfit",
    name: "Cream Knit Sweater",
    swatch: "#e5dfd1",
    asset: "assets/wardrobe/outfit-sweater.svg",
    unlock: { type: "starter" },
  },
  {
    id: "outfit-cardigan",
    category: "outfit",
    name: "Forest Cardigan",
    swatch: "#2f5a4b",
    asset: "assets/wardrobe/outfit-cardigan.svg",
    unlock: { type: "exp", value: 200 },
  },
  {
    id: "outfit-blazer",
    category: "outfit",
    name: "Academy Blazer",
    swatch: "#2d3b4e",
    asset: "assets/wardrobe/outfit-blazer.svg",
    unlock: { type: "level", value: 4 },
  },
  {
    id: "outfit-cloak",
    category: "outfit",
    name: "Archivist Cloak",
    swatch: "#6b3e33",
    asset: "assets/wardrobe/outfit-cloak.svg",
    unlock: { type: "level", value: 8 },
  },

  // Face accessories
  {
    id: "face-none",
    category: "face",
    name: "None",
    swatch: "#ece7dc",
    asset: null,
    unlock: { type: "starter" },
  },
  {
    id: "face-round-glasses",
    category: "face",
    name: "Wireframe Specs",
    swatch: "#8b7242",
    asset: "assets/wardrobe/face-round-glasses.svg",
    unlock: { type: "exp", value: 150 },
  },
  {
    id: "face-square-glasses",
    category: "face",
    name: "Tortoiseshell Frames",
    swatch: "#5e3d28",
    asset: "assets/wardrobe/face-square-glasses.svg",
    unlock: { type: "level", value: 3 },
  },
  {
    id: "face-bandage",
    category: "face",
    name: "Study Bandage",
    swatch: "#dfbe9d",
    asset: "assets/wardrobe/face-bandage.svg",
    unlock: { type: "level", value: 5 },
  },
  {
    id: "face-monocle",
    category: "face",
    name: "Brass Monocle",
    swatch: "#c49b3c",
    asset: "assets/wardrobe/face-monocle.svg",
    unlock: { type: "level", value: 7 },
  },

  // Desk Items
  {
    id: "comp-none",
    category: "companion",
    name: "Clear Desk",
    swatch: "#ece7dc",
    asset: null,
    unlock: { type: "starter" },
  },
  {
    id: "comp-mug",
    category: "companion",
    name: "Steaming Tea Mug",
    swatch: "#c27042",
    asset: "assets/wardrobe/comp-mug.svg",
    unlock: { type: "level", value: 2 },
  },
  {
    id: "comp-plant",
    category: "companion",
    name: "Potted Fern",
    swatch: "#4a7c59",
    asset: "assets/wardrobe/comp-plant.svg",
    unlock: { type: "exp", value: 600 },
  },
  {
    id: "comp-lamp",
    category: "companion",
    name: "Brass Desk Lamp",
    swatch: "#b98f32",
    asset: "assets/wardrobe/comp-lamp.svg",
    unlock: { type: "level", value: 4 },
  },
  {
    id: "comp-cat",
    category: "companion",
    name: "Sleeping Desk Cat",
    swatch: "#d18e54",
    asset: "assets/wardrobe/comp-cat.svg",
    unlock: { type: "level", value: 6 },
  },
  {
    id: "comp-lantern",
    category: "companion",
    name: "Starlight Lantern",
    swatch: "#e2b857",
    asset: "assets/wardrobe/comp-lantern.svg",
    unlock: { type: "level", value: 10 },
  },
];

// ============================================================================
// EXP & LEVEL CALCULATIONS
// ============================================================================

export function getDifficultyMultiplier(difficulty) {
  if (!difficulty) return GAME_BALANCE.defaultMultiplier;
  const key = String(difficulty).toLowerCase();
  return (
    GAME_BALANCE.difficultyMultipliers[key] ?? GAME_BALANCE.defaultMultiplier
  );
}

export function calculateFocusEXP(elapsedSeconds, difficulty = null) {
  const safeSeconds = Math.max(0, Number(elapsedSeconds) || 0);
  if (safeSeconds < GAME_BALANCE.minFocusSecondsForXP) {
    return 0;
  }

  const cappedSeconds = Math.min(
    safeSeconds,
    GAME_BALANCE.maxSingleSessionMinutes * 60,
  );
  const actualMinutes = cappedSeconds / 60;
  const multiplier = getDifficultyMultiplier(difficulty);
  return Math.round(actualMinutes * GAME_BALANCE.xpPerMinute * multiplier);
}

export function calculateQuestCompletionBonus(
  targetSeconds,
  difficulty = "easy",
) {
  const safeSeconds = Math.max(0, Number(targetSeconds) || 0);
  if (safeSeconds <= 0) return 0;

  const multiplier = getDifficultyMultiplier(difficulty);
  const fullQuestEXP =
    (safeSeconds / 60) * GAME_BALANCE.xpPerMinute * multiplier;
  return Math.round(fullQuestEXP * GAME_BALANCE.questCompletionBonusRate);
}

export function getEXPRequiredForLevel(level) {
  const safeLevel = Math.max(1, Math.floor(level));
  return Math.round(
    GAME_BALANCE.baseLevelXP * Math.pow(safeLevel, GAME_BALANCE.levelExponent),
  );
}

export function getLevelProgress(totalEXP) {
  const safeTotal = Math.max(0, Math.floor(Number(totalEXP) || 0));
  let level = 1;
  let remaining = safeTotal;
  let required = getEXPRequiredForLevel(level);

  while (remaining >= required) {
    remaining -= required;
    level += 1;
    required = getEXPRequiredForLevel(level);
  }

  return {
    level,
    totalEXP: safeTotal,
    currentEXP: remaining,
    requiredEXP: required,
    progressPercent: Math.min(
      100,
      Math.round((remaining / required) * 1000) / 10,
    ),
    rankTitle: getRankTitle(level),
  };
}

export function getRankTitle(level) {
  let title = GAME_BALANCE.rankTitles[0].title;
  for (const rank of GAME_BALANCE.rankTitles) {
    if (level >= rank.minLevel) {
      title = rank.title;
    }
  }
  return title;
}

export function calculateFlowtimeBreakMinutes(elapsedSeconds) {
  const minutes = Math.max(0, (Number(elapsedSeconds) || 0) / 60);
  for (const bracket of GAME_BALANCE.flowtimeBreakBrackets) {
    if (minutes <= bracket.maxFocusMinutes) {
      return bracket.breakMinutes;
    }
  }
  return 15;
}

// ============================================================================
// COSMETIC UNLOCKS
// ============================================================================

export function getStarterCosmeticIds() {
  return COSMETIC_CATALOG.filter((item) => item.unlock.type === "starter").map(
    (item) => item.id,
  );
}

export function isCosmeticConditionMet(item, level, totalEXP) {
  if (!item || !item.unlock) return false;
  if (item.unlock.type === "starter") return true;
  if (item.unlock.type === "level") return level >= item.unlock.value;
  if (item.unlock.type === "exp") return totalEXP >= item.unlock.value;
  return false;
}

export function getCosmeticRequirementLabel(item, level, totalEXP) {
  if (item.unlock.type === "starter") return "Starter item";
  if (item.unlock.type === "level") {
    const diff = Math.max(0, item.unlock.value - level);
    return diff === 0
      ? `Unlocked (Lv. ${item.unlock.value})`
      : `Requires Level ${item.unlock.value}`;
  }
  if (item.unlock.type === "exp") {
    const diff = Math.max(0, item.unlock.value - totalEXP);
    return diff === 0
      ? `Unlocked (${item.unlock.value.toLocaleString()} EXP)`
      : `Requires ${item.unlock.value.toLocaleString()} Total EXP (${diff.toLocaleString()} left)`;
  }
  return "";
}

export function evaluateUnlocks(currentUnlockedIds, totalEXP) {
  const { level } = getLevelProgress(totalEXP);
  const unlockedSet = new Set([
    ...getStarterCosmeticIds(),
    ...(currentUnlockedIds || []),
  ]);
  const newlyUnlocked = [];

  for (const item of COSMETIC_CATALOG) {
    if (
      !unlockedSet.has(item.id) &&
      isCosmeticConditionMet(item, level, totalEXP)
    ) {
      unlockedSet.add(item.id);
      newlyUnlocked.push(item);
    }
  }

  return {
    unlockedIds: Array.from(unlockedSet),
    newlyUnlocked,
  };
}

export function getCosmeticById(id) {
  return COSMETIC_CATALOG.find((item) => item.id === id) || null;
}

// ============================================================================
// LAYERED ASSET CHARACTER RENDERER (reads files from assets/wardrobe/)
// ============================================================================

export function renderCharacterSVG(equippedInput = {}) {
  const eq = { ...DEFAULT_EQUIPPED_COSMETICS, ...equippedInput };

  const bg = getCosmeticById(eq.background);
  const hair = getCosmeticById(eq.hair);
  const outfit = getCosmeticById(eq.outfit);
  const face = getCosmeticById(eq.face);
  const hat = getCosmeticById(eq.hat);
  const companion = getCosmeticById(eq.companion);

  // Ordered from back to front
  const layerSources = [
    bg?.asset,
    hair?.backAsset,
    outfit?.asset,
    BASE_CHARACTER_ASSETS.head,
    hair?.asset,
    face?.asset,
    hat?.asset,
    BASE_CHARACTER_ASSETS.desk,
    companion?.asset,
  ].filter(Boolean);

  const imgs = layerSources
    .map(
      (src) =>
        `<img class="avatar-layer" src="${src}" alt="" draggable="false">`,
    )
    .join("");

  return `<div class="avatar-layers" role="img" aria-label="StudyQuest Scholar Character">${imgs}</div>`;
}
