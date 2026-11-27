# Gobble Run — The Great Turkey Escape

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/gibalers-rgb/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/gibalers-rgb/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Thanksgiving is coming, and one turkey refuses to be dinner. **Gobble Run** is a complete, original, offline 2D escape game that plays in desktop Chrome from its own static files — no network, no build step, no library.

You are the turkey. The farmer is right behind you with his lantern, and the road to the woods runs through the farmyard, the barn, and the kitchen — past fences, hay bales, mud, swinging cleavers, falling carving knives, and the oven itself. Run 1,800 metres and you are free. Get caught and you are Thanksgiving dinner.

## How to play

- **SPACE / ↑ / click** — jump (over fences, bales, ovens, stuck knives)
- **↓ / S (hold)** — slide under the swinging cleaver, and hide in a haystack when the farmer's lantern sweeps the yard
- **P** — pause, **M** — mute, **R** — restart
- Grab **corn** (+50), **pumpkins** (+150) and rare **golden feathers** (+500). Every clean stretch of running shakes the farmer off your tail; every stumble brings him closer. Three hearts — and the farmer's patience — stand between you and the table.

## What's inside

- `game/index.html` + `game/src/` — the game: `config.js` (tuning and stages), `world.js` (physics, spawning, collisions, the farmer's chase and lantern sweep), `render.js` (all the art, drawn on canvas), `input.js` (keyboard and mouse), `audio.js` (synthesised WebAudio sounds, no files), `shots.js` (deterministic screenshot scenes driven by an autopilot), `main.js` (loop and screens)
- `main.ts` (Node 22, standard library only) — copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored make.fun library
- `screenshots/` — 4 real renders of the game's own code: title, farmyard run, kitchen run, and caught

Play it locally: serve `game/` with any static server and open `index.html`, or run `node serve.ts` if present. Screenshot scenes: `index.html?shot=start|play|kitchen|end&seed=1`.
