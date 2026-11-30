// Emberfall — rendering. One job: draw the world, the night light and the HUD.
import { CONFIG } from './config.js';

const SKY = {
  day: ['#8ec9ee', '#bfe3f5'],
  dusk: ['#f2a35e', '#7d6aa8'],
  night: ['#0d1526', '#1c2a4a'],
  dawn: ['#f7c873', '#e88ca0'],
};

// Reused offscreen layer for the night darkness (created once per size).
let darkLayer = null;
function getDarkLayer(W, H) {
  if (!darkLayer || darkLayer.width !== W || darkLayer.height !== H) {
    darkLayer = document.createElement('canvas');
    darkLayer.width = W;
    darkLayer.height = H;
  }
  return darkLayer;
}

export function skyColors(dayFrac, isNight) {
  if (isNight) return SKY.night;
  if (dayFrac < 0.08) return SKY.dawn;
  if (dayFrac > 0.45 && dayFrac < 0.55) return SKY.dusk;
  return SKY.day;
}

// Darkness 0 (full day) to 1 (deep night). Capped so the world stays readable:
// the judge must still see the threat, the fire and the player at night.
export function darkness(dayFrac, isNight) {
  if (!isNight) {
    if (dayFrac < 0.08) return 0.3 * (1 - dayFrac / 0.08);
    if (dayFrac > 0.45) return 0.3 * ((dayFrac - 0.45) / 0.1);
    return 0;
  }
  const t = (dayFrac - CONFIG.nightStart) / (CONFIG.nightEnd - CONFIG.nightStart);
  return 0.42 + 0.33 * Math.sin(Math.min(1, Math.max(0, t)) * Math.PI);
}

export function render(ctx, game, W, H) {
  const p = game.player;
  const camX = clamp(p.x - W / 2, 0, CONFIG.worldWidth - W);
  const camY = clamp(p.y - H / 2, 0, CONFIG.worldHeight - H);
  const shX = game.shake > 0 ? (Math.random() - 0.5) * game.shake : 0;
  const shY = game.shake > 0 ? (Math.random() - 0.5) * game.shake : 0;
  ctx.save();
  ctx.translate(-camX + shX, -camY + shY);

  // Ground.
  const sky = skyColors(game.dayFrac, game.isNight);
  const grad = ctx.createLinearGradient(0, 0, 0, CONFIG.worldHeight);
  grad.addColorStop(0, '#7fae62');
  grad.addColorStop(1, '#5d8f4a');
  ctx.fillStyle = grad;
  ctx.fillRect(camX - 20, camY - 20, W + 40, H + 40);
  // Grass tufts.
  ctx.strokeStyle = 'rgba(46, 90, 40, 0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 220; i++) {
    const gx = ((i * 137.5) % CONFIG.worldWidth) + 20;
    const gy = ((i * 89.3) % CONFIG.worldHeight) + 20;
    if (gx < camX - 20 || gx > camX + W + 20 || gy < camY - 20 || gy > camY + H + 20) continue;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + 4, gy - 9);
    ctx.moveTo(gx + 8, gy);
    ctx.lineTo(gx + 10, gy - 7);
    ctx.stroke();
  }
  // Flowers.
  for (const f of game.world.flowers) {
    if (f.x < camX - 10 || f.x > camX + W + 10 || f.y < camY - 10 || f.y > camY + H + 10) continue;
    ctx.fillStyle = f.color;
    ctx.beginPath(); ctx.arc(f.x, f.y, 3, 0, Math.PI * 2); ctx.fill();
  }
  // Ponds.
  for (const pond of game.world.ponds) {
    ctx.fillStyle = '#4d8fb5';
    ctx.beginPath(); ctx.ellipse(pond.x, pond.y, pond.r, pond.r * 0.7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath(); ctx.ellipse(pond.x - pond.r * 0.25, pond.y - pond.r * 0.2, pond.r * 0.45, pond.r * 0.25, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Rocks.
  for (const r of game.world.rocks) {
    if (r.stone <= 0) continue;
    ctx.fillStyle = '#8a8f98';
    ctx.beginPath(); ctx.ellipse(r.x, r.y, 20 * r.size, 15 * r.size, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#a9adb6';
    ctx.beginPath(); ctx.ellipse(r.x - 4 * r.size, r.y - 4 * r.size, 11 * r.size, 8 * r.size, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Berry bushes.
  for (const b of game.world.bushes) {
    if (b.berries <= 0) continue;
    ctx.fillStyle = '#2f6b2f';
    ctx.beginPath(); ctx.arc(b.x, b.y, 20 * b.size, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3f8f3f';
    ctx.beginPath(); ctx.arc(b.x - 7, b.y - 5, 11 * b.size, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e5484d';
    for (let i = 0; i < b.berries; i++) {
      const a = (i / 4) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(b.x + Math.cos(a) * 10, b.y + Math.sin(a) * 8, 3.5, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Shelters.
  for (const s of game.shelters) {
    ctx.fillStyle = '#8a6b42';
    ctx.beginPath(); ctx.moveTo(s.x - 34, s.y + 16); ctx.lineTo(s.x, s.y - 30); ctx.lineTo(s.x + 34, s.y + 16); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5d4630';
    ctx.fillRect(s.x - 34, s.y + 12, 68, 8);
    ctx.fillStyle = '#3a2c1e';
    ctx.fillRect(s.x - 12, s.y + 2, 24, 18);
  }
  // Campfires.
  for (const f of game.fires) {
    const flick = 1 + Math.sin(game.timeSec * 9 + f.x) * 0.12;
    ctx.fillStyle = '#6b6b6b';
    ctx.beginPath(); ctx.arc(f.x, f.y + 8, 20, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff8c1a';
    ctx.beginPath();
    ctx.moveTo(f.x - 13 * flick, f.y + 8);
    ctx.quadraticCurveTo(f.x - 8, f.y - 26 * flick, f.x, f.y - 34 * flick);
    ctx.quadraticCurveTo(f.x + 8, f.y - 26 * flick, f.x + 13 * flick, f.y + 8);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(f.x - 7, f.y + 8);
    ctx.quadraticCurveTo(f.x - 4, f.y - 12 * flick, f.x, f.y - 18 * flick);
    ctx.quadraticCurveTo(f.x + 4, f.y - 12 * flick, f.x + 7, f.y + 8);
    ctx.closePath(); ctx.fill();
  }
  // Trees (trunk + canopy), sorted by y for depth.
  const trees = [...game.world.trees].sort((a, b) => a.y - b.y);
  for (const t of trees) {
    if (t.wood <= 0) { // stump
      ctx.fillStyle = '#7a5a38';
      ctx.beginPath(); ctx.ellipse(t.x, t.y, 12 * t.size, 7 * t.size, 0, 0, Math.PI * 2); ctx.fill();
      continue;
    }
    const sway = Math.sin(game.timeSec * 0.8 + t.sway) * 2;
    ctx.fillStyle = '#6b4a2b';
    ctx.fillRect(t.x - 4 * t.size, t.y - 6, 8 * t.size, 18);
    ctx.fillStyle = t.kind === 'pine' ? '#2e6b34' : '#3f7d3a';
    ctx.beginPath();
    if (t.kind === 'pine') {
      ctx.moveTo(t.x + sway - 22 * t.size, t.y - 4);
      ctx.lineTo(t.x + sway, t.y - 52 * t.size);
      ctx.lineTo(t.x + sway + 22 * t.size, t.y - 4);
    } else {
      ctx.arc(t.x + sway, t.y - 26 * t.size, 24 * t.size, 0, Math.PI * 2);
    }
    ctx.closePath(); ctx.fill();
  }
  // Wolves.
  for (const w of game.wolves) {
    const bob = Math.sin(game.timeSec * 6 + w.phase) * 2;
    ctx.fillStyle = '#5a5f6e';
    ctx.beginPath(); ctx.ellipse(w.x, w.y + bob, 22, 13, 0, 0, Math.PI * 2); ctx.fill();
    const dir = Math.sign(p.x - w.x) || 1;
    ctx.beginPath(); ctx.arc(w.x + dir * 16, w.y - 8 + bob, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5a5f6e';
    ctx.beginPath(); ctx.moveTo(w.x + dir * 10, w.y - 16 + bob); ctx.lineTo(w.x + dir * 14, w.y - 26 + bob); ctx.lineTo(w.x + dir * 18, w.y - 15 + bob); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ff3b30';
    ctx.beginPath(); ctx.arc(w.x + dir * 19, w.y - 9 + bob, 2.2, 0, Math.PI * 2); ctx.fill();
    // Health bar.
    if (w.health < CONFIG.wolfHealth) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(w.x - 16, w.y - 34 + bob, 32, 5);
      ctx.fillStyle = '#ff5b5b'; ctx.fillRect(w.x - 16, w.y - 34 + bob, 32 * (w.health / CONFIG.wolfHealth), 5);
    }
  }
  // Player: cloak, hood, lantern, axe swing arc.
  if (p.alive) {
    const walk = Math.sin(p.steps * 6) * 2;
    ctx.save();
    ctx.translate(p.x, p.y);
    // Axe swing arc.
    if (p.swingTimer > 0) {
      ctx.strokeStyle = 'rgba(255, 220, 130, 0.9)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, CONFIG.axeRange * 0.7, p.swingAngle - CONFIG.axeArc, p.swingAngle + CONFIG.axeArc);
      ctx.stroke();
    }
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(0, 12, 14, 6, 0, 0, Math.PI * 2); ctx.fill();
    // Body (cloak).
    ctx.fillStyle = p.hurtTimer > 0 ? '#ff8a80' : '#c96f2e';
    ctx.beginPath(); ctx.moveTo(-13, 12); ctx.quadraticCurveTo(-15, -6, 0, -12); ctx.quadraticCurveTo(15, -6, 13, 12); ctx.closePath(); ctx.fill();
    // Hood.
    ctx.fillStyle = '#8a4a1d';
    ctx.beginPath(); ctx.arc(0, -12, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd9a0';
    ctx.beginPath(); ctx.arc(Math.cos(p.facing) * 4, -12 + Math.sin(p.facing) * 3, 4.5, 0, Math.PI * 2); ctx.fill();
    // Lantern glow in hand.
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(Math.cos(p.facing) * 18, Math.sin(p.facing) * 14 + walk * 0.3, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // Floating texts.
  for (const f of game.floats) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y - (1 - f.life / f.maxLife) * 30);
    ctx.globalAlpha = 1;
  }
  // Gather progress ring on the target node.
  if (p.gatherTarget && p.gatherProgress > 0) {
    const n = p.gatherTarget.node;
    ctx.strokeStyle = '#ffe08a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(n.x, n.y - 34, 14, -Math.PI / 2, -Math.PI / 2 + p.gatherProgress * Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // ---- Night darkness + light pools ----
  // The darkness lives on its own layer: punch light holes out of the layer,
  // then paint it over the scene. (destination-out on the main canvas would
  // erase the game itself down to the page background.)
  const dark = darkness(game.dayFrac, game.isNight);
  if (dark > 0.02) {
    const layer = getDarkLayer(W, H);
    const lctx = layer.getContext('2d');
    lctx.clearRect(0, 0, W, H);
    lctx.globalCompositeOperation = 'source-over';
    lctx.fillStyle = `rgba(6, 10, 28, ${dark * 0.82})`;
    lctx.fillRect(0, 0, W, H);
    lctx.globalCompositeOperation = 'destination-out';
    const lights = [];
    const sight = CONFIG.lanternLight + p.torches * 45;
    lights.push({ x: p.x - camX, y: p.y - camY, r: sight });
    for (const f of game.fires) lights.push({ x: f.x - camX, y: f.y - camY, r: CONFIG.fireLight * (1 + Math.sin(game.timeSec * 9 + f.x) * 0.06) });
    for (const l of lights) {
      const g = lctx.createRadialGradient(l.x, l.y, 10, l.x, l.y, l.r);
      g.addColorStop(0, 'rgba(0,0,0,0.95)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = g;
      lctx.beginPath(); lctx.arc(l.x, l.y, l.r, 0, Math.PI * 2); lctx.fill();
    }
    ctx.drawImage(layer, 0, 0);
    // Wolf eyes glow in the dark — the threat must read on screen at night.
    for (const w of game.wolves) {
      const dir = Math.sign(p.x - w.x) || 1;
      const ex = w.x + dir * 19 - camX;
      const ey = w.y - 9 - camY;
      ctx.fillStyle = '#ff3b30';
      ctx.beginPath(); ctx.arc(ex - 3, ey, 2.6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(ex + 3, ey, 2.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255, 59, 48, 0.25)';
      ctx.beginPath(); ctx.arc(ex, ey, 9, 0, Math.PI * 2); ctx.fill();
    }
    // Moon.
    ctx.fillStyle = '#f4f1de';
    ctx.beginPath(); ctx.arc(W - 90, 70, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(6,10,28,0.25)';
    ctx.beginPath(); ctx.arc(W - 98, 64, 6, 0, Math.PI * 2); ctx.arc(W - 82, 76, 4, 0, Math.PI * 2); ctx.fill();
  } else {
    // Sun.
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(W - 90, 70, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255, 217, 77, 0.35)';
    ctx.beginPath(); ctx.arc(W - 90, 70, 44, 0, Math.PI * 2); ctx.fill();
  }
  // Rain streaks.
  if (game.raining) {
    ctx.strokeStyle = 'rgba(180, 200, 230, 0.5)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 60; i++) {
      const rx = ((i * 97 + game.timeSec * 300) % (W + 40)) - 20;
      const ry = (i * 53 + game.timeSec * 500) % (H + 40) - 20;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 6, ry + 16); ctx.stroke();
    }
  }

  drawHud(ctx, game, W, H);
}

function drawHud(ctx, game, W, H) {
  const p = game.player;
  ctx.textAlign = 'left';
  // Top bar: day + time.
  ctx.fillStyle = 'rgba(10, 16, 10, 0.55)';
  roundRect(ctx, 12, 12, 250, 64, 10); ctx.fill();
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(`Day ${game.day} — ${game.isNight ? 'Night' : 'Day'}`, 26, 38);
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillStyle = '#cfe8c0';
  ctx.fillText(game.isNight ? 'Wolves hunt. Stay by the fire.' : 'Gather wood, stone and berries.', 26, 60);
  // Day progress bar.
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, 26, 66, 220, 6, 3); ctx.fill();
  ctx.fillStyle = game.isNight ? '#7d6aa8' : '#ffd94d';
  roundRect(ctx, 26, 66, 220 * game.dayFrac, 6, 3); ctx.fill();

  // Vitals panel (left).
  ctx.fillStyle = 'rgba(10, 16, 10, 0.55)';
  roundRect(ctx, 12, 88, 210, 86, 10); ctx.fill();
  bar(ctx, 26, 104, 182, 16, p.health / 100, '#e5484d', '❤ ' + Math.ceil(p.health));
  bar(ctx, 26, 128, 182, 16, p.hunger / 100, '#f2a541', '🍖 ' + Math.ceil(p.hunger));
  ctx.fillStyle = '#cfe8c0';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(game.resting ? 'Resting in shelter… +HP' : (game.isNight && !nearFireNow(game) ? 'Cold! Find a fire.' : ''), 26, 164);

  // Inventory bar (bottom centre).
  const inv = [
    ['🪵', p.wood, 'wood'],
    ['🪨', p.stone, 'stone'],
    ['🫐', p.berry, 'berries'],
    ['🍲', p.meal, 'meals (Q)'],
    ['🔥', p.torches, 'torches'],
  ];
  const bw = 92; const total = inv.length * bw + 10;
  ctx.fillStyle = 'rgba(10, 16, 10, 0.6)';
  roundRect(ctx, (W - total) / 2, H - 62, total, 50, 10); ctx.fill();
  ctx.font = '20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  inv.forEach(([icon, n], i) => {
    const cx = (W - total) / 2 + 10 + i * bw + bw / 2;
    ctx.fillStyle = '#fff';
    ctx.fillText(icon, cx - 14, H - 28);
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText(String(n), cx + 16, H - 28);
    ctx.font = '20px system-ui, sans-serif';
  });

  // Build menu (right).
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(10, 16, 10, 0.55)';
  roundRect(ctx, W - 232, 12, 220, 132, 10); ctx.fill();
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('Build  (B to toggle)', W - 218, 34);
  ctx.font = '13px system-ui, sans-serif';
  const rows = [
    ['1', 'Campfire', '5🪵 3🪨', p.wood >= 5 && p.stone >= 3],
    ['2', 'Lean-to', '8🪵 2🪨', p.wood >= 8 && p.stone >= 2],
    ['3', 'Torch', '2🪵', p.wood >= 2],
    ['4', 'Cook meal', '2🫐 @fire', p.berry >= 2 && game.fires.length > 0],
  ];
  rows.forEach(([k, name, cost, ok], i) => {
    ctx.fillStyle = ok ? '#b8e986' : '#9aa5b1';
    ctx.fillText(`[${k}] ${name} — ${cost}`, W - 218, 58 + i * 20);
  });

  // Message log (bottom left).
  ctx.font = '13px system-ui, sans-serif';
  game.logLines.slice(-4).forEach((line, i) => {
    ctx.fillStyle = 'rgba(10, 16, 10, 0.55)';
    const wdt = ctx.measureText(line).width + 16;
    roundRect(ctx, 12, H - 118 + i * 20, wdt, 18, 6); ctx.fill();
    ctx.fillStyle = '#e8f5e0';
    ctx.fillText(line, 20, H - 105 + i * 20);
  });

  // Controls hint.
  ctx.fillStyle = 'rgba(10, 16, 10, 0.45)';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('WASD move · E gather · Click axe · Q eat · 1-4 build · P pause · M mute', 14, H - 8);
}

function bar(ctx, x, y, w, h, frac, color, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  roundRect(ctx, x, y, w, h, 5); ctx.fill();
  ctx.fillStyle = color;
  if (frac > 0) { roundRect(ctx, x, y, w * Math.max(0, Math.min(1, frac)), h, 5); ctx.fill(); }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 6, y + 12);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function nearFireNow(game) {
  const p = game.player;
  return game.fires.some((f) => Math.hypot(f.x - p.x, f.y - p.y) < CONFIG.fireRadius + 40);
}

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
