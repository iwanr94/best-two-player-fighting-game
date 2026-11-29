# Twin Sparks — a two-player fighting game

[![Make the best two-player fighting game](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![Rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/iwanr94/best-two-player-fighting-game/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![Reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/iwanr94/best-two-player-fighting-game/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

A complete two-player fighting game on one screen, played with keyboard and
mouse, running offline from static files. Kala the Ember Knight faces Tira
the Tide Warden on the Cinder Reef at dusk. Best of 3 rounds, 60-second
timer, health bars, and a round that ends with a winner.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any
static server). Click or press Enter on the title screen to fight, D for a
demo match between two AI fighters.

| | Move | Jump | Block | Jab | Kick | Bolt |
|---|------|------|-------|-----|------|------|
| **P1 — Kala** | A / D | W | S | F | G | H |
| **P2 — Tira** | ← / → | ↑ | ↓ | , | . | / |

Jabs are fast with short reach, kicks are slower with long reach and more
damage, bolts are projectiles with a cooldown. Blocking stops almost all
damage (1 chip). Hits freeze the action for a frame and shake the screen.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  the output directory and writes `dossier.json` with the kit library.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `game/index.html` — the page; loads the game scripts.
- `game/src/config.js` — constants, fighter definitions, controls.
- `game/src/fighter.js` — one fighter: physics, states, attacks.
- `game/src/ai.js` — the demo brain that plays a fighter.
- `game/src/stage.js` — the arena, the fighters and the sparks (drawing).
- `game/src/game.js` — the match: rounds, timer, hits, HUD, banners.
- `game/src/audio.js` — sound effects, synthesized live with WebAudio.
- `game/src/main.js` — boot, keyboard/mouse input, the frame loop.
- `screenshots/` — 4 renders of the game itself (fight, title, special, KO).

## Sounds

All sound is synthesized at runtime with the WebAudio API. No audio files,
no network requests: the game loads nothing from outside `game/`.
