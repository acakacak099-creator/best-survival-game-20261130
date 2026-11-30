// Emberfall — the island. One job: generate terrain, trees, rocks, bushes and ponds.
import { CONFIG } from './config.js';
import { mulberry32, range, intRange } from './random.js';

export function makeWorld(seed) {
  const rng = mulberry32(seed);
  const w = CONFIG.worldWidth;
  const h = CONFIG.worldHeight;
  const trees = [];
  const rocks = [];
  const bushes = [];
  const ponds = [];
  const flowers = [];

  // Ponds first, so nothing else spawns inside them.
  for (let i = 0; i < 5; i++) {
    ponds.push({ x: range(rng, 200, w - 200), y: range(rng, 200, h - 200), r: range(rng, 70, 130) });
  }
  const inPond = (x, y, pad) => ponds.some((p) => Math.hypot(x - p.x, y - p.y) < p.r + pad);

  for (let i = 0; i < 90; i++) {
    const x = range(rng, 60, w - 60);
    const y = range(rng, 60, h - 60);
    if (inPond(x, y, 40)) continue;
    trees.push({ x, y, kind: rng() < 0.7 ? 'pine' : 'oak', size: range(rng, 0.85, 1.25), wood: 3, sway: rng() * Math.PI * 2 });
  }
  for (let i = 0; i < 46; i++) {
    const x = range(rng, 60, w - 60);
    const y = range(rng, 60, h - 60);
    if (inPond(x, y, 30)) continue;
    rocks.push({ x, y, size: range(rng, 0.7, 1.3), stone: 2 });
  }
  for (let i = 0; i < 34; i++) {
    const x = range(rng, 60, w - 60);
    const y = range(rng, 60, h - 60);
    if (inPond(x, y, 30)) continue;
    bushes.push({ x, y, berries: intRange(rng, 2, 4), size: range(rng, 0.9, 1.2) });
  }
  for (let i = 0; i < 160; i++) {
    flowers.push({ x: range(rng, 40, w - 40), y: range(rng, 40, h - 40), color: ['#e8a0bf', '#f2d16b', '#ffffff'][Math.floor(rng() * 3)] });
  }
  return { seed, trees, rocks, bushes, ponds, flowers };
}

// Nearest gatherable node within range of a point, or null.
export function nearestNode(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  const consider = (list, kind) => {
    for (const n of list) {
      if (kind === 'tree' && n.wood <= 0) continue;
      if (kind === 'rock' && n.stone <= 0) continue;
      if (kind === 'bush' && n.berries <= 0) continue;
      const d = Math.hypot(n.x - x, n.y - y);
      if (d < bestD) { bestD = d; best = { node: n, kind }; }
    }
  };
  consider(world.trees, 'tree');
  consider(world.rocks, 'rock');
  consider(world.bushes, 'bush');
  return best;
}
