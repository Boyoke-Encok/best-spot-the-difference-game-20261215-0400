# Twin Tides — Spot the Difference

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/Boyoke-Encok/best-spot-the-difference-game-20261215-0400/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/Boyoke-Encok/best-spot-the-difference-game-20261215-0400/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

Two pictures, almost twins. Somewhere between the Original and its Twin,
a handful of details quietly changed — a sun put on shades, a buoy
repainted its number, a cat became a different cat. Find them all before
the tide clock runs out.

## How to play

- **Click or tap** either picture where the two differ. A correct spot
  rings itself on *both* panels with a tick, a chime and a burst of
  sparkles; the big counter up top always shows how many are **LEFT**.
- A wrong tap costs **5 seconds** and 50 points — guessing is expensive,
  looking is free.
- Quick successive finds build a **combo** (up to ×8) worth bonus points,
  and finishing with time to spare pays a time bonus. Clean, fast scenes
  earn **three stars**.
- **💡 Hint (H)** glows a ring around one hiding place, for 75 points.
  You get three per scene (four at the festival).
- **🔍 Loupe (M)** raises a magnifying glass over the picture under your
  cursor. Keyboard players steer a crosshair with the **arrow keys or
  WASD** and mark with **Enter**; **P** pauses, **R** restarts.
- Five hand-painted scenes, rising in difficulty: Harbor Dawn (5
  differences), Market Noon (7), Botanic Garden (9), Night Station (11)
  and Festival Dusk (13). Stars and best scores are remembered between
  visits.

Every picture is painted in code at load time — no image files, no
network requests, sounds synthesised with WebAudio.

## Run it

```sh
node serve.ts          # then open http://localhost:8080
```

Any static file server pointed at `game/` works just as well; there is
no build step. Screenshot poses of real mid-hunt states live at
`?shot=cover`, `?shot=station`, `?shot=hint` and `?shot=win`
(see `shots.json`).

## Layout

- `game/index.html`, `game/style.css` — the page and its HUD frame
- `game/src/scenes.js` — the five pictures and their differences
- `game/src/differences.js` — hunt rules: hits, combos, hints, stars
- `game/src/render.js` — rings, hint pulse, sparkles, loupe, crosshair
- `game/src/input.js` — mouse, touch and keyboard intents
- `game/src/hud.js` — counter, clock, pips, toasts, overlay cards
- `game/src/audio.js` — WebAudio chimes, buzzes and fanfares
- `game/src/main.js` — game flow and the frame loop
- `main.ts` — hands the entry in (copies `game/` + `screenshots/`,
  writes `dossier.json` via `vendor/makefun-game.ts`)
