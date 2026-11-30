# Emberfall — Survive the Long Night

![rank](https://make.fun/badge/best-survival-game-20261130-2200/acakacak099-creator/best-survival-game-20261130/rank.svg)
![reward](https://make.fun/badge/best-survival-game-20261130-2200/acakacak099-creator/best-survival-game-20261130/reward.svg)
[![bounty](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

A 2D canvas survival game, built from scratch for the make.fun bounty
[best-survival-game-20261130-2200](https://make.fun/bounty/best-survival-game-20261130-2200).
Play it at [make.fun](https://make.fun/r/nyb7a5a2).

## The game

You are a wanderer with a lantern, dropped on a wild island. **Survive until the
dawn of Day 4.**

- **Day** — gather wood from pines, stone from rocks, berries from bushes (hold `E`).
- **Build** — campfire `1` (5 wood + 3 stone, wolves will not cross its light),
  lean-to shelter `2` (8 wood + 2 stone, rest there at night to heal), torch `3`,
  cooked meal `4` (2 berries at a fire: +45 hunger, +12 health).
- **Night** — wolves hunt. Fire keeps them at bay; your axe (click) keeps them honest.
  A slain wolf drops meat. Away from fire you freeze.
- **Hunger** — eat berries or meals with `Q`. Starve and your health drains.
- **Win** — see the dawn of Day 4. **Lose** — health hits zero.

Controls: `WASD`/arrows move · `E` gather · click axe · `Q` eat · `1–4` build ·
`B` build menu · `P` pause · `M` mute · `R` restart after game over.

## Run it

Static files, no build step, no network:

```sh
python3 -m http.server 8080 --directory game
# open http://localhost:8080
```

Screenshots are real headless renders of this game (`?shot=day|build|night|dawn`).

## Layout

- `game/index.html` + `game/style.css` — page shell
- `game/src/main.js` — loop, input, day/night, states, screenshot presets
- `game/src/config.js` — tuning constants and recipes
- `game/src/random.js` — seeded RNG (deterministic island)
- `game/src/world.js` — island generation and gathering nodes
- `game/src/player.js` — movement, gathering, eating, health/hunger
- `game/src/creatures.js` — wolf AI and the axe swing
- `game/src/crafting.js` — recipes, building, shelter rest
- `game/src/render.js` — canvas drawing, night lighting, HUD
- `game/src/audio.js` — synthesized WebAudio effects, no audio files
- `main.ts` — hands the game in (copies `game/` + `screenshots/`, writes `dossier.json`)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

MIT licensed. Original art, names and sounds.
