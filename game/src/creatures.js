// Emberfall — night creatures. One job: wolves that hunt at night and fear fire.
import { CONFIG } from './config.js';

export function makeWolf(x, y) {
  return { x, y, health: CONFIG.wolfHealth, speed: CONFIG.wolfSpeed, radius: CONFIG.wolfRadius, attackCd: 0, howl: 0, phase: Math.random() * Math.PI * 2 };
}

export function spawnNightWolves(game, count) {
  const p = game.player;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + 0.6;
    const d = 520;
    game.wolves.push(makeWolf(
      clamp(p.x + Math.cos(a) * d, 40, CONFIG.worldWidth - 40),
      clamp(p.y + Math.sin(a) * d, 40, CONFIG.worldHeight - 40),
    ));
  }
  game.log('Wolves howl in the dark…');
  game.sfx('howl');
}

export function updateWolves(game, dt) {
  const p = game.player;
  for (const w of game.wolves) {
    if (w.attackCd > 0) w.attackCd -= dt;
    if (w.howl > 0) w.howl -= dt;
    const dFire = nearestFireDist(game, w.x, w.y);
    const dPlayer = Math.hypot(p.x - w.x, p.y - w.y);
    // A wolf will not step inside a lit campfire's ring; it circles instead.
    let tx = p.x; let ty = p.y;
    if (dFire < CONFIG.fireRadius && dPlayer > 130) {
      // Circle the fire at its edge, looking for a gap.
      const f = nearestFire(game, w.x, w.y);
      const a = Math.atan2(w.y - f.y, w.x - f.x) + dt * 0.5;
      tx = f.x + Math.cos(a) * (CONFIG.fireRadius + 10);
      ty = f.y + Math.sin(a) * (CONFIG.fireRadius + 10);
    }
    const d = Math.hypot(tx - w.x, ty - w.y);
    if (d > 4) {
      const sp = w.speed * (game.isNight ? 1 : 0.75);
      w.x += ((tx - w.x) / d) * sp * dt;
      w.y += ((ty - w.y) / d) * sp * dt;
    }
    // Bite when close.
    if (dPlayer < CONFIG.wolfRadius + CONFIG.playerRadius + 6 && w.attackCd <= 0 && p.alive) {
      w.attackCd = 1.1;
      p.health -= CONFIG.wolfDamage;
      p.hurtTimer = 0.5;
      game.addFloat(`-${CONFIG.wolfDamage} HP`, p.x, p.y - 34, '#ff6b6b');
      game.log('A wolf bites you!');
      game.sfx('hurt');
      game.shake = 6;
      if (p.health <= 0) { p.health = 0; p.alive = false; game.state = 'over'; game.overReason = 'Torn apart by wolves under the moon.'; }
    }
  }
  game.wolves = game.wolves.filter((w) => w.health > 0);
}

// The player's axe swing: hits wolves in front of the player.
export function swingAxe(game) {
  const p = game.player;
  if (!p.alive || p.swingTimer > 0) return;
  p.swingTimer = 0.32;
  p.swingAngle = p.facing;
  game.sfx('swing');
  let hitAny = false;
  for (const w of game.wolves) {
    const d = Math.hypot(w.x - p.x, w.y - p.y);
    if (d > CONFIG.axeRange + w.radius) continue;
    const a = Math.atan2(w.y - p.y, w.x - p.x);
    let diff = Math.abs(a - p.facing);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff > CONFIG.axeArc) continue;
    w.health -= CONFIG.axeDamage;
    hitAny = true;
    game.addFloat(`-${CONFIG.axeDamage}`, w.x, w.y - 20, '#ffd166');
    game.shake = 3;
    if (w.health <= 0) {
      p.wolvesSlain += 1;
      p.berry += 1; // the wolf drops a scrap of meat — spend a fight, gain food
      game.addFloat('+1 meat', w.x, w.y - 40, '#ff9f9f');
      game.log('Wolf slain — you take its meat.');
    }
  }
  if (hitAny) game.sfx('hit');
}

function nearestFire(game, x, y) {
  let best = null; let bd = Infinity;
  for (const f of game.fires) { const d = Math.hypot(f.x - x, f.y - y); if (d < bd) { bd = d; best = f; } }
  return best;
}
function nearestFireDist(game, x, y) {
  const f = nearestFire(game, x, y);
  return f ? Math.hypot(f.x - x, f.y - y) : Infinity;
}
function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
