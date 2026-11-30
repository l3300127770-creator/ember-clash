# Ember Clash — Two-Player Fighting Game

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/l3300127770-creator/ember-clash/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/l3300127770-creator/ember-clash/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

An original 2D two-player fighting game for desktop browsers. Two fighters
duel on a lantern-lit rooftop at night: Kaito, the Crimson Ronin with a
katana, against Mira, the Storm Dancer with twin war-fans. Light and heavy
attacks with distinct ranges, jump, crouch, hold-away block, and a super move
charged by a meter. Best of three rounds, 60-second timer, hitstop, screen
shake, spark and ember particles, damage numbers, and synthesized WebAudio
sound effects with a pentatonic music loop. Everything runs from plain static
files — no libraries, no network, just open the page and play.

## Run it

```
node serve.ts          # then open http://localhost:8080
```

Or serve the `game/` folder with any static file server and open
`game/index.html`.

## How to play

- **2P VERSUS** — two players, one keyboard. P1: A/D move, W jump, S crouch,
  F light, G heavy, H special. P2: arrow keys move, K light, L heavy,
  `;` special. Hold away to block.
- **1P vs CPU** — fight the computer opponent.
- First to 2 rounds wins. Enter starts, Esc/P pauses, M mutes.

## Structure

- `game/src/main.js` — game loop and state machine (title, intro, fight,
  round end, match end)
- `game/src/fighter.js` — fighter state, hitboxes, damage, knockback
- `game/src/moves.js` — move data: ranges, damage, startup, recovery
- `game/src/stage.js` — lantern-festival rooftop rendering
- `game/src/particles.js` — sparks, embers, damage numbers
- `game/src/hud.js` — health bars, timer, round pips, super meters
- `game/src/input.js` — keyboard handling for both players
- `game/src/ai.js` — CPU opponent brain
- `game/src/audio.js` — synthesized sound effects and music
- `game/src/demo.js` — staged demo director used for the screenshots
- `game/src/rng.js` — seeded random for deterministic demos

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>
