// Emberfall — crafting and building. One job: recipes, costs and placement.
import { CONFIG, RECIPES } from './config.js';

export function canAfford(p, recipe) {
  if (recipe.wood && p.wood < recipe.wood) return false;
  if (recipe.stone && p.stone < recipe.stone) return false;
  if (recipe.berry && p.berry < recipe.berry) return false;
  return true;
}

export function payCost(p, recipe) {
  if (recipe.wood) p.wood -= recipe.wood;
  if (recipe.stone) p.stone -= recipe.stone;
  if (recipe.berry) p.berry -= recipe.berry;
}

// Try to build/craft `key` ('campfire' | 'shelter' | 'torch' | 'meal').
// Returns a message for the log, or null when nothing happened.
export function craft(game, key) {
  const p = game.player;
  const recipe = RECIPES[key];
  if (!recipe || !p.alive) return null;
  if (key === 'meal') {
    if (!game.fires.length) return 'You need a campfire to cook.';
    if (!canAfford(p, recipe)) return 'Not enough berries (need 2).';
    payCost(p, recipe);
    p.meal += 1;
    game.sfx('craft');
    return 'Cooked a hearty meal. (Q to eat)';
  }
  if (key === 'torch') {
    if (!canAfford(p, recipe)) return 'Not enough wood (need 2).';
    payCost(p, recipe);
    p.torches += 1;
    game.sfx('craft');
    return 'Torch lit — the night feels smaller.';
  }
  if (key === 'campfire') {
    if (!canAfford(p, recipe)) return 'Need 5 wood + 3 stone for a campfire.';
    payCost(p, recipe);
    const fx = p.x + Math.cos(p.facing) * 56;
    const fy = p.y + Math.sin(p.facing) * 56;
    game.fires.push({ x: fx, y: fy, born: game.timeSec });
    p.built += 1;
    game.sfx('craft');
    game.addFloat('Campfire built!', fx, fy - 30, '#ffb347');
    return 'Campfire built — wolves will not cross its light.';
  }
  if (key === 'shelter') {
    if (game.shelters.length >= 2) return 'Two shelters are enough for one wanderer.';
    if (!canAfford(p, recipe)) return 'Need 8 wood + 2 stone for a shelter.';
    payCost(p, recipe);
    const sx = p.x + Math.cos(p.facing) * 70;
    const sy = p.y + Math.sin(p.facing) * 70;
    game.shelters.push({ x: sx, y: sy });
    p.built += 1;
    game.sfx('craft');
    game.addFloat('Shelter built!', sx, sy - 40, '#b8e986');
    return 'Lean-to raised — rest near it at night to recover.';
  }
  return null;
}

// Sleeping in a shelter at night restores health — the trade is a whole night spent still.
export function restAtShelter(game, dt) {
  const p = game.player;
  if (!game.isNight || !p.alive) return;
  const near = game.shelters.some((s) => Math.hypot(s.x - p.x, s.y - p.y) < 90);
  if (near && p.health < 100) {
    p.health = Math.min(100, p.health + 6 * dt);
    game.resting = true;
  } else game.resting = false;
}
