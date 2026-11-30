// Emberfall — the player. One job: movement, gathering, eating, health and hunger.
import { CONFIG } from './config.js';
import { nearestNode } from './world.js';

export function makePlayer(x, y) {
  return {
    x, y, vx: 0, vy: 0, facing: 0, // facing angle in radians
    health: 100, hunger: 100,
    wood: 0, stone: 0, berry: 0, meal: 0,
    torches: 0,
    gatherTarget: null, gatherProgress: 0,
    swingTimer: 0, swingAngle: 0,
    hurtTimer: 0, eatTimer: 0,
    steps: 0, gathered: 0, built: 0, wolvesSlain: 0,
    alive: true,
  };
}

export function updatePlayer(p, input, world, dt, game) {
  if (!p.alive) return;
  // Movement (WASD / arrows).
  let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const len = Math.hypot(mx, my);
  if (len > 0) { mx /= len; my /= len; p.facing = Math.atan2(my, mx); p.steps += dt * 4; }
  const speed = CONFIG.playerSpeed * (p.gatherTarget ? 0.4 : 1);
  p.x = clamp(p.x + mx * speed * dt, 30, CONFIG.worldWidth - 30);
  p.y = clamp(p.y + my * speed * dt, 30, CONFIG.worldHeight - 30);

  // Hunger drains; starving drains health; well fed slowly heals.
  p.hunger = Math.max(0, p.hunger - CONFIG.hungerDrainPerSec * dt);
  if (p.hunger <= 0) p.health -= CONFIG.hungerStarveDps * dt;
  else if (p.hunger > 60 && p.health < 100) p.health = Math.min(100, p.health + CONFIG.healthRegenPerSec * dt);

  // Cold at night when far from any lit fire.
  if (game.isNight && !nearFire(game, p.x, p.y)) {
    p.health -= CONFIG.coldDps * dt * (game.hasShelter ? 0.35 : 1);
  }
  if (p.health <= 0) { p.health = 0; p.alive = false; game.state = 'over'; game.overReason = 'The cold and the dark took you.'; }

  // Gathering: hold E near a node, or hold mouse on it.
  if (input.gather) {
    const hit = nearestNode(world, p.x, p.y, CONFIG.gatherRange);
    if (hit) {
      if (!p.gatherTarget || p.gatherTarget.node !== hit.node) { p.gatherTarget = hit; p.gatherProgress = 0; }
      p.gatherProgress += dt / CONFIG.gatherTimeSec;
      if (p.gatherProgress >= 1) {
        if (hit.kind === 'tree') { hit.node.wood -= 1; p.wood += 1; }
        if (hit.kind === 'rock') { hit.node.stone -= 1; p.stone += 1; }
        if (hit.kind === 'bush') { hit.node.berries -= 1; p.berry += 1; }
        p.gathered += 1;
        game.addFloat(`+1 ${hit.kind === 'tree' ? 'wood' : hit.kind === 'rock' ? 'stone' : 'berry'}`, hit.node.x, hit.node.y, '#ffe08a');
        game.sfx('pickup');
        p.gatherProgress = 0;
        p.gatherTarget = null;
      }
    } else { p.gatherTarget = null; p.gatherProgress = 0; }
  } else { p.gatherTarget = null; p.gatherProgress = 0; }

  if (p.swingTimer > 0) p.swingTimer -= dt;
  if (p.hurtTimer > 0) p.hurtTimer -= dt;
  if (p.eatTimer > 0) p.eatTimer -= dt;
}

export function eatBerry(p, game) {
  if (!p.alive || p.eatTimer > 0) return false;
  if (p.berry > 0) { p.berry -= 1; p.hunger = Math.min(100, p.hunger + CONFIG.berryHunger); p.eatTimer = 0.6; game.addFloat(`+${CONFIG.berryHunger} hunger`, p.x, p.y - 30, '#9fe870'); game.sfx('eat'); return true; }
  if (p.meal > 0) { p.meal -= 1; p.hunger = Math.min(100, p.hunger + CONFIG.mealHunger); p.health = Math.min(100, p.health + CONFIG.mealHeal); p.eatTimer = 0.6; game.addFloat(`+${CONFIG.mealHunger} hunger  +${CONFIG.mealHeal} HP`, p.x, p.y - 30, '#ffb347'); game.sfx('eat'); return true; }
  return false;
}

export function nearFire(game, x, y) {
  return game.fires.some((f) => Math.hypot(f.x - x, f.y - y) < CONFIG.fireRadius + 40);
}

export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
