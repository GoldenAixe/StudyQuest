// ============================================================================
// StudyQuest — Core Game Engine (js/core/engine.js)
// Central balance config, EXP/level math, study technique definitions,
// cosmetic catalog, unlock evaluation, and layered SVG character renderer.
// ============================================================================

export const GAME_BALANCE = {
  xpPerMinute: 10,
  minFocusSecondsForXP: 60, // Minimum 1 focused minute to credit EXP
  maxSingleSessionMinutes: 480, // Safety ceiling for runaway Flowtime tabs

  defaultMultiplier: 1.0,
  difficultyMultipliers: {
    easy: 1.0,
    medium: 1.25,
    hard: 1.5,
    epic: 2.0,
  },

  // Level curve: EXP required to advance from Level L to L+1
  // Formula: Math.round(baseLevelXP * (L ^ levelExponent))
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

  // Flowtime suggested break brackets (actual focused minutes -> suggested break minutes)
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

export const COSMETIC_CATALOG = [
  // Backgrounds
  {
    id: "bg-desk",
    category: "background",
    name: "Morning Desk",
    swatch: "#e6dcc8",
    unlock: { type: "starter" },
  },
  {
    id: "bg-library",
    category: "background",
    name: "Sunlit Archive",
    swatch: "#c9b18f",
    unlock: { type: "level", value: 2 },
  },
  {
    id: "bg-rain",
    category: "background",
    name: "Rainy Window",
    swatch: "#8ea3ad",
    unlock: { type: "level", value: 4 },
  },
  {
    id: "bg-observatory",
    category: "background",
    name: "Night Observatory",
    swatch: "#28364a",
    unlock: { type: "level", value: 7 },
  },

  // Hairstyles
  {
    id: "hair-classic",
    category: "hair",
    name: "Tousled Crop",
    swatch: "#3d2e26",
    unlock: { type: "starter" },
  },
  {
    id: "hair-bob",
    category: "hair",
    name: "Neat Bob",
    swatch: "#2c2523",
    unlock: { type: "starter" },
  },
  {
    id: "hair-bun",
    category: "hair",
    name: "High Study Bun",
    swatch: "#593b2b",
    unlock: { type: "exp", value: 300 },
  },
  {
    id: "hair-waves",
    category: "hair",
    name: "Long Waves",
    swatch: "#4a352a",
    unlock: { type: "level", value: 3 },
  },
  {
    id: "hair-spiky",
    category: "hair",
    name: "Windblown Spikes",
    swatch: "#252930",
    unlock: { type: "level", value: 5 },
  },

  // Headwear
  {
    id: "hat-none",
    category: "hat",
    name: "None",
    swatch: "#ece7dc",
    unlock: { type: "starter" },
  },
  {
    id: "hat-beanie",
    category: "hat",
    name: "Ribbed Beanie",
    swatch: "#2c5b4c",
    unlock: { type: "level", value: 2 },
  },
  {
    id: "hat-beret",
    category: "hat",
    name: "Terracotta Beret",
    swatch: "#b86432",
    unlock: { type: "level", value: 3 },
  },
  {
    id: "hat-headphones",
    category: "hat",
    name: "Studio Headphones",
    swatch: "#394246",
    unlock: { type: "exp", value: 1000 },
  },
  {
    id: "hat-laurel",
    category: "hat",
    name: "Scholar Laurel",
    swatch: "#b79238",
    unlock: { type: "level", value: 6 },
  },
  {
    id: "hat-wizard",
    category: "hat",
    name: "Midnight Hat",
    swatch: "#2c3654",
    unlock: { type: "level", value: 9 },
  },

  // Clothing
  {
    id: "outfit-sweater",
    category: "outfit",
    name: "Cream Knit Sweater",
    swatch: "#e5dfd1",
    unlock: { type: "starter" },
  },
  {
    id: "outfit-cardigan",
    category: "outfit",
    name: "Forest Cardigan",
    swatch: "#2f5a4b",
    unlock: { type: "exp", value: 200 },
  },
  {
    id: "outfit-blazer",
    category: "outfit",
    name: "Academy Blazer",
    swatch: "#2d3b4e",
    unlock: { type: "level", value: 4 },
  },
  {
    id: "outfit-cloak",
    category: "outfit",
    name: "Archivist Cloak",
    swatch: "#6b3e33",
    unlock: { type: "level", value: 8 },
  },

  // Face accessories
  {
    id: "face-none",
    category: "face",
    name: "None",
    swatch: "#ece7dc",
    unlock: { type: "starter" },
  },
  {
    id: "face-round-glasses",
    category: "face",
    name: "Wireframe Specs",
    swatch: "#8b7242",
    unlock: { type: "exp", value: 150 },
  },
  {
    id: "face-square-glasses",
    category: "face",
    name: "Tortoiseshell Frames",
    swatch: "#5e3d28",
    unlock: { type: "level", value: 3 },
  },
  {
    id: "face-bandage",
    category: "face",
    name: "Study Bandage",
    swatch: "#dfbe9d",
    unlock: { type: "level", value: 5 },
  },
  {
    id: "face-monocle",
    category: "face",
    name: "Brass Monocle",
    swatch: "#c49b3c",
    unlock: { type: "level", value: 7 },
  },

  // Desk Items / Decorative Companions
  {
    id: "comp-none",
    category: "companion",
    name: "Clear Desk",
    swatch: "#ece7dc",
    unlock: { type: "starter" },
  },
  {
    id: "comp-mug",
    category: "companion",
    name: "Steaming Tea Mug",
    swatch: "#c27042",
    unlock: { type: "level", value: 2 },
  },
  {
    id: "comp-plant",
    category: "companion",
    name: "Potted Fern",
    swatch: "#4a7c59",
    unlock: { type: "exp", value: 600 },
  },
  {
    id: "comp-lamp",
    category: "companion",
    name: "Brass Desk Lamp",
    swatch: "#b98f32",
    unlock: { type: "level", value: 4 },
  },
  {
    id: "comp-cat",
    category: "companion",
    name: "Sleeping Desk Cat",
    swatch: "#d18e54",
    unlock: { type: "level", value: 6 },
  },
  {
    id: "comp-lantern",
    category: "companion",
    name: "Starlight Lantern",
    swatch: "#e2b857",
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
// ORIGINAL LAYERED SVG CHARACTER RENDERER
// ============================================================================

export function renderCharacterSVG(equippedInput = {}) {
  const eq = { ...DEFAULT_EQUIPPED_COSMETICS, ...equippedInput };

  const bgLayer = renderBackgroundLayer(eq.background);
  const backHairLayer = renderBackHairLayer(eq.hair);
  const outfitLayer = renderOutfitLayer(eq.outfit);
  const headLayer = renderHeadLayer();
  const frontHairLayer = renderFrontHairLayer(eq.hair);
  const faceLayer = renderFaceAccessoryLayer(eq.face);
  const hatLayer = renderHatLayer(eq.hat);
  const companionLayer = renderCompanionLayer(eq.companion);

  return `
        <svg viewBox="0 0 240 240" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="StudyQuest Scholar Character">
            ${bgLayer}
            ${backHairLayer}
            ${outfitLayer}
            ${headLayer}
            ${frontHairLayer}
            ${faceLayer}
            ${hatLayer}
            <!-- Study Desk Foreground Surface -->
            <rect x="0" y="196" width="240" height="44" fill="#a87c54" />
            <rect x="0" y="196" width="240" height="5" fill="#8c633f" />
            <!-- Open Notebook on Desk -->
            <path d="M56 206 L116 202 L120 228 L52 230 Z" fill="#f7f3e8" stroke="#7d6d5a" stroke-width="1.5" />
            <path d="M124 202 L184 206 L188 230 L120 228 Z" fill="#efe9da" stroke="#7d6d5a" stroke-width="1.5" />
            <line x1="120" y1="202" x2="120" y2="228" stroke="#7d6d5a" stroke-width="1.5" />
            <line x1="68" y1="212" x2="108" y2="210" stroke="#b9b09e" stroke-width="1.5" />
            <line x1="68" y1="219" x2="104" y2="217" stroke="#b9b09e" stroke-width="1.5" />
            <line x1="132" y1="210" x2="172" y2="212" stroke="#b9b09e" stroke-width="1.5" />
            <line x1="132" y1="217" x2="168" y2="219" stroke="#b9b09e" stroke-width="1.5" />
            ${companionLayer}
        </svg>
    `;
}

function renderBackgroundLayer(id) {
  switch (id) {
    case "bg-library":
      return `
                <rect width="240" height="240" fill="#dfd2bc" />
                <rect x="14" y="18" width="66" height="178" fill="#c3ad8c" />
                <rect x="160" y="18" width="66" height="178" fill="#c3ad8c" />
                <rect x="20" y="34" width="12" height="32" fill="#7c4a38" />
                <rect x="34" y="40" width="10" height="26" fill="#2c5b4c" />
                <rect x="46" y="30" width="14" height="36" fill="#9a7424" />
                <rect x="62" y="38" width="10" height="28" fill="#46586e" />
                <rect x="14" y="66" width="66" height="6" fill="#8f7250" />
                <rect x="166" y="36" width="14" height="30" fill="#2c5b4c" />
                <rect x="182" y="28" width="12" height="38" fill="#8a4b38" />
                <rect x="196" y="40" width="12" height="26" fill="#5e5245" />
                <rect x="160" y="66" width="66" height="6" fill="#8f7250" />
                <polygon points="80,0 160,0 185,196 55,196" fill="#f7eed8" opacity="0.45" />
            `;
    case "bg-rain":
      return `
                <rect width="240" height="240" fill="#8b9fa8" />
                <rect x="24" y="18" width="192" height="146" fill="#a8bcc4" stroke="#5d6f78" stroke-width="4" />
                <line x1="120" y1="18" x2="120" y2="164" stroke="#5d6f78" stroke-width="4" />
                <line x1="24" y1="90" x2="216" y2="90" stroke="#5d6f78" stroke-width="4" />
                <g stroke="#dce7ec" stroke-width="1.6" stroke-linecap="round" opacity="0.75">
                    <line x1="48" y1="34" x2="40" y2="54" />
                    <line x1="78" y1="48" x2="70" y2="68" />
                    <line x1="102" y1="28" x2="94" y2="48" />
                    <line x1="150" y1="36" x2="142" y2="56" />
                    <line x1="186" y1="44" x2="178" y2="64" />
                    <line x1="64" y1="108" x2="56" y2="128" />
                    <line x1="168" y1="112" x2="160" y2="132" />
                    <line x1="194" y1="100" x2="186" y2="120" />
                </g>
            `;
    case "bg-observatory":
      return `
                <rect width="240" height="240" fill="#233044" />
                <path d="M22 196 A98 98 0 0 1 218 196 Z" fill="#1b2536" stroke="#3c4f6b" stroke-width="3" />
                <circle cx="176" cy="54" r="16" fill="#efe2b6" />
                <circle cx="182" cy="50" r="14" fill="#1b2536" />
                <g fill="#f5e9c6">
                    <circle cx="52" cy="56" r="1.8" />
                    <circle cx="84" cy="38" r="1.4" />
                    <circle cx="116" cy="28" r="2" />
                    <circle cx="146" cy="44" r="1.3" />
                    <circle cx="64" cy="94" r="1.5" />
                    <circle cx="192" cy="96" r="1.8" />
                    <circle cx="42" cy="126" r="1.2" />
                    <circle cx="198" cy="134" r="1.4" />
                </g>
            `;
    case "bg-desk":
    default:
      return `
                <rect width="240" height="240" fill="#ebe3d3" />
                <rect x="28" y="24" width="184" height="128" fill="#f7f2e7" stroke="#d1c7b4" stroke-width="2" />
                <polygon points="28,24 132,24 88,152 28,152" fill="#f2e6c9" opacity="0.65" />
                <line x1="18" y1="168" x2="222" y2="168" stroke="#d5ccb9" stroke-width="2" />
            `;
  }
}

function renderBackHairLayer(id) {
  switch (id) {
    case "hair-bun":
      return `
                <circle cx="120" cy="48" r="22" fill="#4f3426" />
                <path d="M102 52 Q120 44 138 52" fill="none" stroke="#b86432" stroke-width="4" stroke-linecap="round" />
            `;
    case "hair-waves":
      return `
                <path d="M76 92 C70 124 72 158 82 182 L158 182 C168 158 170 124 164 92 Z" fill="#4a352a" />
            `;
    case "hair-bob":
      return `
                <path d="M76 92 C74 118 76 138 86 150 L154 150 C164 138 166 118 164 92 Z" fill="#2c2523" />
            `;
    default:
      return "";
  }
}

function renderOutfitLayer(id) {
  switch (id) {
    case "outfit-cardigan":
      return `
                <path d="M62 200 C66 164 84 152 120 152 C156 152 174 164 178 200 Z" fill="#2f5a4b" />
                <polygon points="104,152 136,152 120,192" fill="#f2ede2" />
                <path d="M104 152 L119 194" stroke="#204035" stroke-width="2" />
                <path d="M136 152 L121 194" stroke="#204035" stroke-width="2" />
                <circle cx="114" cy="176" r="2" fill="#d8c392" />
                <circle cx="116" cy="187" r="2" fill="#d8c392" />
            `;
    case "outfit-blazer":
      return `
                <path d="M60 200 C65 162 84 150 120 150 C156 150 175 162 180 200 Z" fill="#2d3b4e" />
                <polygon points="104,151 136,151 120,188" fill="#f7f4ec" />
                <polygon points="116,158 124,158 122,188 118,188" fill="#a84934" />
                <polygon points="104,151 94,166 115,186" fill="#222e3d" />
                <polygon points="136,151 146,166 125,186" fill="#222e3d" />
                <rect x="138" y="172" width="12" height="3" fill="#c9a554" />
            `;
    case "outfit-cloak":
      return `
                <path d="M54 200 C60 158 82 148 120 148 C158 148 180 158 186 200 Z" fill="#6b3e33" />
                <path d="M76 154 Q120 172 164 154 L156 174 Q120 186 84 174 Z" fill="#522e25" />
                <circle cx="120" cy="166" r="6" fill="#c89f46" stroke="#856522" stroke-width="1.5" />
            `;
    case "outfit-sweater":
    default:
      return `
                <path d="M62 200 C66 164 84 152 120 152 C156 152 174 164 178 200 Z" fill="#e5dfd1" stroke="#cec5b3" stroke-width="1.5" />
                <path d="M102 153 Q120 166 138 153" fill="none" stroke="#c7bea9" stroke-width="4" stroke-linecap="round" />
            `;
  }
}

function renderHeadLayer() {
  return `
        <!-- Neck -->
        <rect x="109" y="136" width="22" height="22" rx="8" fill="#e0b592" />
        <path d="M109 144 Q120 150 131 144" fill="#d1a07b" opacity="0.55" />
        <!-- Ears -->
        <circle cx="80" cy="108" r="8" fill="#e6be9c" />
        <circle cx="160" cy="108" r="8" fill="#e6be9c" />
        <!-- Head -->
        <rect x="82" y="64" width="76" height="82" rx="34" fill="#f0cab0" />
        <!-- Soft Cheeks -->
        <ellipse cx="97" cy="117" rx="6.5" ry="3.5" fill="#d98b78" opacity="0.32" />
        <ellipse cx="143" cy="117" rx="6.5" ry="3.5" fill="#d98b78" opacity="0.32" />
        <!-- Eyes -->
        <circle cx="104" cy="106" r="3.8" fill="#232422" />
        <circle cx="136" cy="106" r="3.8" fill="#232422" />
        <circle cx="105.3" cy="104.7" r="1.2" fill="#ffffff" />
        <circle cx="137.3" cy="104.7" r="1.2" fill="#ffffff" />
        <!-- Eyebrows -->
        <path d="M97 97 Q104 94 111 97" fill="none" stroke="#4a382c" stroke-width="2" stroke-linecap="round" />
        <path d="M129 97 Q136 94 143 97" fill="none" stroke="#4a382c" stroke-width="2" stroke-linecap="round" />
        <!-- Calm Smile -->
        <path d="M113 123 Q120 128 127 123" fill="none" stroke="#78503c" stroke-width="2" stroke-linecap="round" />
    `;
}

function renderFrontHairLayer(id) {
  switch (id) {
    case "hair-bob":
      return `
                <path d="M78 96 C78 62 100 54 120 54 C140 54 162 62 162 96 C150 82 138 78 120 79 C102 78 90 82 78 96 Z" fill="#2c2523" />
                <path d="M84 78 L98 92 L110 80 L124 91 L142 79" fill="#2c2523" />
            `;
    case "hair-bun":
      return `
                <path d="M80 96 C80 62 100 56 120 56 C140 56 160 62 160 96 C148 80 135 76 120 76 C105 76 92 80 80 96 Z" fill="#593b2b" />
            `;
    case "hair-waves":
      return `
                <path d="M78 98 C78 60 100 54 120 54 C140 54 162 60 162 98 C150 84 142 76 126 76 C108 76 92 86 78 98 Z" fill="#4a352a" />
            `;
    case "hair-spiky":
      return `
                <path d="M78 96 C76 68 92 50 104 56 L114 44 L124 55 L138 45 L144 58 C156 58 164 72 162 96 C150 84 142 78 130 82 L120 75 L108 84 L94 78 Z" fill="#252930" />
            `;
    case "hair-classic":
    default:
      return `
                <path d="M79 98 C79 62 98 54 120 54 C142 54 161 62 161 98 C152 84 140 76 126 78 C114 79 102 88 94 82 C88 86 84 92 79 98 Z" fill="#3d2e26" />
            `;
  }
}

function renderFaceAccessoryLayer(id) {
  switch (id) {
    case "face-round-glasses":
      return `
                <g fill="rgba(255,255,255,0.22)" stroke="#7a6133" stroke-width="2">
                    <circle cx="104" cy="106" r="11" />
                    <circle cx="136" cy="106" r="11" />
                    <line x1="115" y1="106" x2="125" y2="106" />
                    <line x1="82" y1="104" x2="93" y2="106" />
                    <line x1="147" y1="106" x2="158" y2="104" />
                </g>
            `;
    case "face-square-glasses":
      return `
                <g fill="rgba(255,255,255,0.18)" stroke="#4f3322" stroke-width="2.4">
                    <rect x="92" y="97" width="24" height="17" rx="3" />
                    <rect x="124" y="97" width="24" height="17" rx="3" />
                    <line x1="116" y1="104" x2="124" y2="104" />
                    <line x1="82" y1="103" x2="92" y2="103" />
                    <line x1="148" y1="103" x2="158" y2="103" />
                </g>
            `;
    case "face-bandage":
      return `
                <g transform="rotate(-12 142 117)">
                    <rect x="134" y="114" width="16" height="6" rx="2" fill="#e8cfa9" stroke="#bfa077" stroke-width="1" />
                    <rect x="139" y="115" width="6" height="4" fill="#f4e6cf" />
                </g>
            `;
    case "face-monocle":
      return `
                <g fill="rgba(255,255,255,0.22)" stroke="#b58d34" stroke-width="2">
                    <circle cx="136" cy="106" r="11" />
                    <path d="M147 109 Q156 128 148 156" fill="none" stroke-dasharray="2 2" stroke-width="1.4" />
                </g>
            `;
    default:
      return "";
  }
}

function renderHatLayer(id) {
  switch (id) {
    case "hat-beanie":
      return `
                <path d="M77 78 C79 44 100 38 120 38 C140 38 161 44 163 78 Z" fill="#2c5b4c" />
                <rect x="74" y="68" width="92" height="14" rx="5" fill="#23493d" />
                <line x1="90" y1="69" x2="90" y2="81" stroke="#397260" stroke-width="1.5" />
                <line x1="105" y1="69" x2="105" y2="81" stroke="#397260" stroke-width="1.5" />
                <line x1="120" y1="69" x2="120" y2="81" stroke="#397260" stroke-width="1.5" />
                <line x1="135" y1="69" x2="135" y2="81" stroke="#397260" stroke-width="1.5" />
                <line x1="150" y1="69" x2="150" y2="81" stroke="#397260" stroke-width="1.5" />
            `;
    case "hat-beret":
      return `
                <ellipse cx="124" cy="57" rx="48" ry="18" fill="#b86432" transform="rotate(-6 124 57)" />
                <path d="M84 68 Q120 62 156 68" fill="none" stroke="#8e4a23" stroke-width="4" stroke-linecap="round" />
                <path d="M124 39 L126 32" stroke="#8e4a23" stroke-width="3" stroke-linecap="round" />
            `;
    case "hat-headphones":
      return `
                <path d="M76 104 C76 52 100 44 120 44 C140 44 164 52 164 104" fill="none" stroke="#394246" stroke-width="6" stroke-linecap="round" />
                <rect x="69" y="92" width="12" height="30" rx="5" fill="#2c3336" stroke="#b86432" stroke-width="1.5" />
                <rect x="159" y="92" width="12" height="30" rx="5" fill="#2c3336" stroke="#b86432" stroke-width="1.5" />
            `;
    case "hat-laurel":
      return `
                <g fill="#c29b38" stroke="#8f6f20" stroke-width="0.8">
                    <ellipse cx="86" cy="67" rx="7" ry="3.5" transform="rotate(-35 86 67)" />
                    <ellipse cx="98" cy="59" rx="7" ry="3.5" transform="rotate(-18 98 59)" />
                    <ellipse cx="112" cy="56" rx="7" ry="3.5" transform="rotate(-6 112 56)" />
                    <ellipse cx="128" cy="56" rx="7" ry="3.5" transform="rotate(6 128 56)" />
                    <ellipse cx="142" cy="59" rx="7" ry="3.5" transform="rotate(18 142 59)" />
                    <ellipse cx="154" cy="67" rx="7" ry="3.5" transform="rotate(35 154 67)" />
                </g>
            `;
    case "hat-wizard":
      return `
                <ellipse cx="120" cy="68" rx="56" ry="11" fill="#2c3654" />
                <path d="M84 68 L118 14 L154 68 Z" fill="#2c3654" />
                <path d="M88 64 Q120 70 152 64" fill="none" stroke="#cfa446" stroke-width="4" />
            `;
    default:
      return "";
  }
}

function renderCompanionLayer(id) {
  switch (id) {
    case "comp-mug":
      return `
                <g>
                    <path d="M24 190 Q26 184 23 179" fill="none" stroke="#fbf9f5" stroke-width="1.8" stroke-linecap="round" opacity="0.7" />
                    <path d="M32 188 Q35 182 32 176" fill="none" stroke="#fbf9f5" stroke-width="1.8" stroke-linecap="round" opacity="0.7" />
                    <rect x="16" y="194" width="24" height="24" rx="3" fill="#c27042" stroke="#8c4b28" stroke-width="1.5" />
                    <path d="M40 199 C47 199 47 211 40 211" fill="none" stroke="#8c4b28" stroke-width="2.5" />
                </g>
            `;
    case "comp-plant":
      return `
                <g>
                    <path d="M26 196 C18 182 14 176 20 170 C24 176 26 184 28 196 Z" fill="#4a7c59" />
                    <path d="M29 196 C27 180 30 170 36 168 C37 176 34 186 32 196 Z" fill="#3a6648" />
                    <path d="M32 196 C40 184 46 180 44 172 C38 176 34 184 31 196 Z" fill="#578c66" />
                    <polygon points="18,196 42,196 38,220 22,220" fill="#b86432" stroke="#8a4822" stroke-width="1.5" />
                </g>
            `;
    case "comp-lamp":
      return `
                <g>
                    <rect x="192" y="216" width="32" height="6" rx="2" fill="#9a7424" />
                    <path d="M208 216 L208 170 L190 158" fill="none" stroke="#9a7424" stroke-width="3.5" stroke-linecap="round" />
                    <polygon points="172,164 206,164 198,150 180,150" fill="#2c5b4c" stroke="#1e4035" stroke-width="1.5" />
                    <polygon points="174,164 204,164 216,204 162,204" fill="#f7e6a8" opacity="0.24" />
                </g>
            `;
    case "comp-cat":
      return `
                <g>
                    <ellipse cx="204" cy="212" rx="24" ry="13" fill="#d18e54" stroke="#965e30" stroke-width="1.5" />
                    <circle cx="187" cy="207" r="11" fill="#d18e54" stroke="#965e30" stroke-width="1.5" />
                    <polygon points="179,199 182,190 187,197" fill="#d18e54" stroke="#965e30" stroke-width="1.2" />
                    <polygon points="189,197 194,190 196,199" fill="#d18e54" stroke="#965e30" stroke-width="1.2" />
                    <path d="M182 207 Q184 209 186 207" fill="none" stroke="#4a311c" stroke-width="1.4" stroke-linecap="round" />
                    <path d="M189 207 Q191 209 193 207" fill="none" stroke="#4a311c" stroke-width="1.4" stroke-linecap="round" />
                    <path d="M224 216 Q234 212 230 202" fill="none" stroke="#965e30" stroke-width="3.5" stroke-linecap="round" />
                </g>
            `;
    case "comp-lantern":
      return `
                <g>
                    <circle cx="206" cy="196" r="24" fill="#f5d982" opacity="0.22" />
                    <rect x="195" y="182" width="22" height="28" rx="4" fill="#f2d479" stroke="#634f24" stroke-width="2" />
                    <rect x="192" y="178" width="28" height="5" rx="2" fill="#4f4124" />
                    <rect x="192" y="210" width="28" height="6" rx="2" fill="#4f4124" />
                    <path d="M198 178 Q206 168 214 178" fill="none" stroke="#4f4124" stroke-width="2" />
                    <circle cx="206" cy="196" r="5" fill="#fff7d6" />
                </g>
            `;
    default:
      return "";
  }
}
