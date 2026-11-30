// Emberfall — the game itself. One job: loop, input, day/night, states and screenshots.
// A top-down survival game: gather by day, build a fire, survive the wolves at night.
// Survive until the dawn of day 4 to win. Original art, names and sounds.
import { CONFIG } from './config.js';
import { makeWorld } from './world.js';
import { makePlayer, updatePlayer, eatBerry } from './player.js';
import { spawnNightWolves, updateWolves, swingAxe } from './creatures.js';
import { craft, restAtShelter } from './crafting.js';
import { render } from './render.js';
import { makeSfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const sfx = makeSfx();

const params = new URLSearchParams(location.search);
const SEED = parseInt(params.get('seed') || '20261130', 10);
const SHOT = params.get('shot') || '';

export const game = {
  world: makeWorld(SEED),
  player: null,
  wolves: [],
  fires: [],
  shelters: [],
  floats: [],
  logLines: [],
  state: 'title', // title | play | pause | over | win
  day: 1,
  dayFrac: 0.12,
  timeSec: 0,
  isNight: false,
  nightSpawned: false,
  raining: false,
  rainTimer: 40,
  shake: 0,
  resting: false,
  overReason: '',
  showBuild: true,
  sfx(name) { sfx.play(name); },
  log(msg) {
    this.logLines.push(msg);
    if (this.logLines.length > 6) this.logLines.shift();
  },
  addFloat(text, x, y, color) {
    this.floats.push({ text, x, y, color, life: 1.2, maxLife: 1.2 });
  },
};

game.player = makePlayer(CONFIG.worldWidth / 2, CONFIG.worldHeight / 2);

const input = { up: false, down: false, left: false, right: false, gather: false };

const KEYMAP = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  KeyE: 'gather',
};

window.addEventListener('keydown', (e) => {
  if (KEYMAP[e.code] !== undefined) { input[KEYMAP[e.code]] = true; e.preventDefault(); }
  if (e.repeat) return;
  if (e.code === 'KeyQ') eatBerry(game.player, game);
  if (e.code === 'Digit1') say(craft(game, 'campfire'));
  if (e.code === 'Digit2') say(craft(game, 'shelter'));
  if (e.code === 'Digit3') say(craft(game, 'torch'));
  if (e.code === 'Digit4') say(craft(game, 'meal'));
  if (e.code === 'KeyB') game.showBuild = !game.showBuild;
  if (e.code === 'KeyM') { const m = sfx.toggleMute(); game.log(m ? 'Sound muted.' : 'Sound on.'); }
  if (e.code === 'KeyP' || e.code === 'Escape') {
    if (game.state === 'play') { game.state = 'pause'; game.log('Paused.'); }
    else if (game.state === 'pause') game.state = 'play';
  }
  if (e.code === 'Enter' || e.code === 'Space') {
    if (game.state === 'title') startGame();
    else if (game.state === 'over' || game.state === 'win') resetGame();
    else if (game.state === 'play') swingAxe(game);
  }
  if (e.code === 'KeyR' && (game.state === 'over' || game.state === 'win')) resetGame();
});
window.addEventListener('keyup', (e) => {
  if (KEYMAP[e.code] !== undefined) input[KEYMAP[e.code]] = false;
});

canvas.addEventListener('mousedown', (e) => {
  if (game.state === 'title') { startGame(); return; }
  if (game.state === 'over' || game.state === 'win') { resetGame(); return; }
  if (game.state !== 'play') return;
  const rect = canvas.getBoundingClientRect();
  const wx = e.clientX - rect.left + camX();
  const wy = e.clientY - rect.top + camY();
  game.player.facing = Math.atan2(wy - game.player.y, wx - game.player.x);
  swingAxe(game);
});

function camX() {
  return clamp(game.player.x - canvas.width / 2, 0, CONFIG.worldWidth - canvas.width);
}
function camY() {
  return clamp(game.player.y - canvas.height / 2, 0, CONFIG.worldHeight - canvas.height);
}
function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

function say(msg) { if (msg) game.log(msg); }

function startGame() {
  game.state = 'play';
  game.log('Day 1 — gather wood, stone and berries before dark.');
  game.log('Build a campfire [1] before the wolves come.');
}

function resetGame() {
  const fresh = makeWorld(SEED);
  game.world = fresh;
  game.player = makePlayer(CONFIG.worldWidth / 2, CONFIG.worldHeight / 2);
  game.wolves = []; game.fires = []; game.shelters = []; game.floats = [];
  game.day = 1; game.dayFrac = 0.12; game.timeSec = 0;
  game.isNight = false; game.nightSpawned = false; game.raining = false;
  game.state = 'play';
  game.log('Day 1 — gather wood, stone and berries before dark.');
}

// ---- Screenshot presets: ?shot=day|build|night|dawn&seed=1 ----
// Each stages a real game state so the screenshots are renders of the game.
function applyShot() {
  if (!SHOT) return;
  const p = game.player;
  game.state = 'play';
  if (SHOT === 'day') {
    game.day = 1; game.dayFrac = 0.2; game.isNight = false;
    p.x = CONFIG.worldWidth / 2; p.y = CONFIG.worldHeight / 2;
    p.wood = 3; p.stone = 1; p.berry = 2;
    const t = game.world.trees[3];
    p.x = t.x + 40; p.y = t.y + 30;
    p.gatherTarget = { node: t, kind: 'tree' }; p.gatherProgress = 0.55;
    input.gather = true; // actually chop: the progress ring shows and wood ticks up
    game.log('Day 1 — gather wood, stone and berries before dark.');
    game.log('Chopping a pine… +1 wood each swing of the axe.');
  }
  if (SHOT === 'build') {
    game.day = 1; game.dayFrac = 0.42; game.isNight = false;
    p.wood = 9; p.stone = 4; p.berry = 3;
    game.fires.push({ x: p.x + 60, y: p.y + 20, born: 0 });
    game.shelters.push({ x: p.x - 90, y: p.y - 60 });
    p.built = 2;
    game.log('Campfire built — wolves will not cross its light.');
    game.log('Lean-to raised — rest near it at night to recover.');
  }
  if (SHOT === 'night') {
    game.day = 2; game.dayFrac = 0.72; game.isNight = true;
    p.wood = 2; p.stone = 0; p.berry = 1; p.health = 85; p.hunger = 54; p.torches = 1;
    game.fires.push({ x: p.x + 40, y: p.y - 10, born: 0 });
    game.wolves = [
      { x: p.x + 190, y: p.y - 110, health: 60, speed: 118, radius: 15, attackCd: 0, howl: 0, phase: 0 },
      { x: p.x + 230, y: p.y + 80, health: 42, speed: 118, radius: 15, attackCd: 0, howl: 0, phase: 1 },
      { x: p.x - 210, y: p.y + 130, health: 60, speed: 118, radius: 15, attackCd: 0, howl: 0, phase: 2 },
    ];
    game.log('Wolves howl in the dark…');
    game.log('Night 2 — hold the fire line until dawn.');
  }
  if (SHOT === 'dawn') {
    game.day = 4; game.dayFrac = 0.02; game.isNight = false;
    p.wood = 6; p.stone = 3; p.berry = 4; p.meal = 1; p.health = 88; p.hunger = 70;
    p.wolvesSlain = 3; p.gathered = 41; p.built = 3;
    game.fires.push({ x: p.x + 50, y: p.y + 10, born: 0 });
    game.shelters.push({ x: p.x - 100, y: p.y - 50 });
    game.state = 'win';
    game.log('Dawn of day 4 — you survived the long night.');
  }
}

function update(dt) {
  game.timeSec += dt;
  if (game.shake > 0) game.shake = Math.max(0, game.shake - dt * 20);
  for (const f of game.floats) f.life -= dt;
  game.floats = game.floats.filter((f) => f.life > 0);
  if (game.state !== 'play') return;

  // Day/night clock.
  game.dayFrac += dt / CONFIG.dayLengthSec;
  if (game.dayFrac >= 1) {
    game.dayFrac = 0;
    game.day += 1;
    game.nightSpawned = false;
    if (game.day >= CONFIG.winDay) {
      game.state = 'win';
      game.sfx('win');
      game.log('Dawn of day 4 — you survived the long night.');
      return;
    }
    game.log(`Day ${game.day} dawns. The island is quiet… for now.`);
    game.sfx('dawn');
  }
  const wasNight = game.isNight;
  game.isNight = game.dayFrac >= CONFIG.nightStart && game.dayFrac < CONFIG.nightEnd;
  if (game.isNight && !wasNight) {
    game.log('Night falls — the wolves are coming.');
    if (!game.nightSpawned) {
      game.nightSpawned = true;
      spawnNightWolves(game, CONFIG.wolfSpawnNight + Math.min(2, game.day - 1));
    }
  }
  if (!game.isNight && wasNight) {
    game.wolves = [];
    game.log('Dawn breaks. The wolves melt back into the trees.');
  }

  // Weather: occasional rain (daytime only, slows hunger drain a touch).
  game.rainTimer -= dt;
  if (game.rainTimer <= 0) {
    game.raining = !game.raining && game.dayFrac < 0.5;
    game.rainTimer = game.raining ? 12 : 40 + Math.random() * 30;
  }

  updatePlayer(game.player, input, game.world, dt, game);
  updateWolves(game, dt);
  restAtShelter(game, dt);
}

function drawTitle() {
  const W = canvas.width; const H = canvas.height;
  render(ctx, game, W, H);
  ctx.fillStyle = 'rgba(8, 12, 8, 0.62)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('EMBERFALL', W / 2, H / 2 - 90);
  ctx.fillStyle = '#ffe9b0';
  ctx.font = '22px Georgia, serif';
  ctx.fillText('Survive the long night on a wild island.', W / 2, H / 2 - 52);
  ctx.fillStyle = '#e8f5e0';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('Gather wood, stone and berries by day. Build a campfire before dark.', W / 2, H / 2 - 8);
  ctx.fillText('Wolves hunt at night — fire keeps them back, your axe keeps them honest.', W / 2, H / 2 + 20);
  ctx.fillText('Eat to stay alive. Survive until the dawn of Day 4.', W / 2, H / 2 + 48);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('Click or press Enter to begin', W / 2, H / 2 + 100);
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillStyle = '#b8c9b0';
  ctx.fillText('WASD move · E gather · Click axe · Q eat · 1–4 build · P pause', W / 2, H / 2 + 132);
}

function drawEnd(win) {
  const W = canvas.width; const H = canvas.height;
  render(ctx, game, W, H);
  ctx.fillStyle = 'rgba(8, 12, 8, 0.66)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = win ? '#b8e986' : '#ff8a80';
  ctx.font = 'bold 52px Georgia, serif';
  ctx.fillText(win ? 'YOU SURVIVED' : 'THE ISLAND CLAIMS YOU', W / 2, H / 2 - 70);
  ctx.fillStyle = '#ffe9b0';
  ctx.font = '20px Georgia, serif';
  ctx.fillText(win ? 'Dawn of Day 4 — the long night is over.' : game.overReason, W / 2, H / 2 - 30);
  const p = game.player;
  ctx.fillStyle = '#e8f5e0';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText(`Days survived: ${game.day}   ·   Gathered: ${p.gathered}   ·   Built: ${p.built}   ·   Wolves slain: ${p.wolvesSlain}`, W / 2, H / 2 + 12);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText('Press R or click to play again', W / 2, H / 2 + 62);
}

function frame(t) {
  const dt = Math.min(0.05, (t - (frame.last || t)) / 1000);
  frame.last = t;
  if (game.state === 'play') update(dt);
  else game.timeSec += dt; // keep fire flicker alive on menus
  if (game.state === 'title') drawTitle();
  else if (game.state === 'over') drawEnd(false);
  else if (game.state === 'win') drawEnd(true);
  else render(ctx, game, canvas.width, canvas.height);
  if (game.state === 'pause') {
    ctx.fillStyle = 'rgba(8, 12, 8, 0.55)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe9b0';
    ctx.font = 'bold 44px Georgia, serif';
    ctx.fillText('PAUSED', canvas.width / 2, canvas.height / 2);
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillText('Press P to keep surviving', canvas.width / 2, canvas.height / 2 + 40);
  }
  requestAnimationFrame(frame);
}

function resize() {
  canvas.width = 1280;
  canvas.height = 800;
}
resize();
applyShot();
window.__emberfall = game; // for headless tests and screenshots
requestAnimationFrame(frame);
