// Emberfall — tuning constants. One job: every number the game balances on.
export const CONFIG = {
  worldWidth: 2400,
  worldHeight: 1800,
  tileSize: 48,
  dayLengthSec: 75, // one full day+night cycle
  nightStart: 0.55, // fraction of the day cycle when night begins
  nightEnd: 0.95, // fraction when dawn breaks
  winDay: 4, // survive until the dawn of day 4
  playerSpeed: 170,
  playerRadius: 16,
  gatherRange: 64,
  gatherTimeSec: 0.55,
  axeDamage: 34,
  axeRange: 78,
  axeArc: 1.1,
  wolfSpeed: 118,
  wolfRadius: 15,
  wolfDamage: 9,
  wolfHealth: 60,
  wolfSpawnNight: 3,
  fireRadius: 150, // wolves will not enter a lit campfire's ring
  fireLight: 300,
  lanternLight: 210,
  hungerDrainPerSec: 0.55,
  hungerStarveDps: 2.5,
  healthRegenPerSec: 1.2, // only while well fed
  coldDps: 1.5, // at night, away from fire
  berryHunger: 18,
  mealHunger: 45,
  mealHeal: 12,
};

// Crafting recipes: what each build costs and what it does.
export const RECIPES = {
  campfire: { wood: 5, stone: 3, label: 'Campfire', key: '1', blurb: 'Light + warmth. Wolves keep away.' },
  shelter: { wood: 8, stone: 2, label: 'Lean-to shelter', key: '2', blurb: 'Sleep safe: restores health at night.' },
  torch: { wood: 2, label: 'Torch', key: '3', blurb: 'Carried light. Bigger sight radius.' },
  meal: { berry: 2, label: 'Cooked meal', key: '4', blurb: 'Cook 2 berries at a fire. +45 hunger, +12 health.' },
};
