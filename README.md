# kart-market-day-makefun-20261222

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/recx82-ship-it/kart-market-day-makefun-20261222/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/recx82-ship-it/kart-market-day-makefun-20261222/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

**Market Day Grand Prix** — kart racing through 16 market districts.
Static files only, no build step, no network: open `game/index.html` in
desktop Chrome and race. Entry for the make.fun bounty
[Make the best kart racer game](https://make.fun/bounty/best-kart-racer-game-20261222-1600).

## The game

- **16 districts, 4 cups** — Morning, Midday, Lantern and Midnight cups,
  four circuits each: Tomato Row, Yam Barn, Pepper Alley, Fish Quay,
  Fabric Mile, Spice Steps, Melon Yard, Rain Gutter, Goldsmith Quarter,
  Palm Sugar Sands, Herb Garden, Ironmonger Ring, Night Bazaar, River
  Ferry, Honey Hive and the Grand Market Finale.
- **Every district drives differently** — six surfaces (cobblestone, red
  clay, wet stone, sand, boardwalk, packed dirt) change grip and off-road
  speed; five skies (dawn, midday, dusk, lantern night, rain) change the
  light; each circuit has four named corners that grade your line S/A/B/C.
- **16 racers, 3 laps** — you start mid-grid against 15 AI drivers with
  their own pace, nerve and flair, live standings, minimap and lap counter.
- **Parcel-boost racing** — 📦 parcels sit on the racing line; grabbing one
  is a delivery boost, so the fastest line is also the busiest.
- **Drift mini-turbo** — hold SHIFT through a corner: blue sparks, then
  orange, release for the boost.
- **Six items** from ? boxes, odds tilted for comebacks: Parcel Boost,
  Chili Turbo, Tomato Toss (spins a rival exactly once), Plantain Peel,
  Crate Shield and the Market Bell shockwave.
- **Medals and cups** — gold/silver/bronze per district (saved), cup points
  across four races, podium finish with full 16-racer table.

## Controls

WASD / arrows drive · SHIFT drift · SPACE (or E) use item · M mute ·
ESC back · mouse clicks menus.

## Layout

- `game/index.html` + `game/src/` — `config.js` (districts, racers, items),
  `track.js` (parametric circuits), `kart.js` (physics, AI, items),
  `render.js` (world, HUD, menus), `audio.js` (synth engine/music/SFX),
  `main.js` (state machine, cup mode, screenshot staging).
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` via `vendor/makefun-game.ts`.
- `screenshots/` — grid, racing, district select and podium, all real
  renders of the game's own code (`?shot=grid|race|select|results`).

MIT licensed. Original idea, art, names and sounds; no commercial game
assets or likenesses.
