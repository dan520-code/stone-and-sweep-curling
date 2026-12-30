# Stone & Sweep — Curling

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/dan520-code/stone-and-sweep-curling/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/dan520-code/stone-and-sweep-curling/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

A complete curling game in the browser: you (red) against the Rival (yellow)
over 4 ends, 6 stones each per end. Draw to the button, hide behind guards,
play the takeout, and sweep your stone straighter and farther. The team
closest to the button scores; the scoring team throws first next end, so the
hammer — last stone — keeps changing hands. A tied match goes to an extra end.

Built for the make.fun "Make the best curling game" bounty. Plain static
files, no build step, no network requests, no libraries.

## Play locally

```sh
node serve.ts          # then open http://localhost:8080/
```

Any static file server pointed at `game/` works just as well.

## Controls

| Action | Input |
| --- | --- |
| Aim | Mouse move, or ← / → (A / D) |
| Weight (power) | Mouse wheel, or W / S (↑ / ↓) |
| Curl left / straight / right | Q / E, or the Curl buttons |
| Throw | Space, or the Throw button |
| Sweep | Hold Space or mouse button while your stone slides |
| Pause | P or Esc |
| Camera (full sheet / follow stone) | C |
| Sound on/off | M |
| Restart match | R |

The weight meter is marked with Guard / Draw / Takeout reference weights.
The dotted preview shows the opening line and curl of your shot — the rest
is judgement, and sweeping.

## Rules implemented

- 4 ends, 6 stones per team per end, alternating deliveries, hammer throws last.
- Real scoring: closest stone to the button scores one per stone in the house
  closer than the opponent's best; blank ends keep the hammer.
- Ice friction, late curl that grows as the stone slows, elastic stone
  collisions with roll-out, hog-line and out-of-bounds removal.
- Sweeping warms the ice: less friction and a straighter line, with a visible
  brush trail. Sweep too much on a heavy stone and you carry it through.
- The Rival reads the house and chooses draws, guards and takeouts; difficulty
  (Easy / Normal / Hard) changes its execution error, and its sweepers work
  when its weight comes out light.
- Synthesized WebAudio sound (rumble, granite clicks, brush swish, chimes),
  pause, restart, full-sheet / follow camera, scoreboard with hammer marker.

## Layout

```
main.ts                 hand-in program: copies game/ + screenshots/, writes dossier.json
serve.ts                local static preview server
vendor/makefun-game.ts  make.fun kit library (unchanged)
game/index.html         page shell: scoreboard, stage, controls
game/src/config.js      sheet geometry, physics tuning, teams, difficulty
game/src/physics.js     friction, curl, sweeping, collisions, scoring
game/src/ai.js          the Rival's shot selection
game/src/render.js      canvas rendering: ice, house, stones, brush trail
game/src/input.js       keyboard and mouse controls
game/src/audio.js       synthesized sound effects
game/src/main.js        match state machine and HUD wiring
screenshots/            cover, sweeping, scoring and menu shots
```

Screenshot scenes are staged with `?shot=cover|sweep|scoring|menu`
(see `shots.json`) and rendered by the game's own code.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This writes `out/game/`, `out/screenshots/` and `out/dossier.json`.
