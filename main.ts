// Market Day Grand Prix — a 16-district kart racer (Node 22, stdlib only).
// The game is this directory's game/ folder: plain static files a desktop
// browser loads offline (game/index.html plus ES modules in game/src/, no
// library, no network request). This program hands it in: it copies game/
// and screenshots/ beside this file to /output and writes /output/dossier.json
// with the vendored make.fun library (buildDossier).
//
// The game: 16 market districts in 4 cups (Morning, Midday, Lantern,
// Midnight), each a parametric circuit with its own surface (cobble, clay,
// wet stone, sand, boardwalk, packed dirt), sky (dawn to lantern night and
// rain), named corners and stall palette. 16 racers on the grid, 3 laps,
// drift mini-turbo (blue then orange sparks), parcel pickups on the racing
// line for a delivery boost, and six items (Parcel Boost, Chili Turbo,
// Tomato Toss, Plantain Peel, Crate Shield, Market Bell) whose odds favour
// comebacks. Corner grading (S/A/B/C), live standings, minimap, medals per
// district and cup points complete the loop.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// To play, open game/index.html in desktop Chrome — it works offline.

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError, type DossierCaps } from "./vendor/makefun-game.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

mkdirSync(out, { recursive: true });
cpSync(join(here, "game"), join(out, "game"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
if (existsSync(join(here, "screenshots"))) {
  cpSync(join(here, "screenshots"), join(out, "screenshots"), { recursive: true });
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, "dossier.json"), buildDossier(out, caps));
  console.log("Market Day Grand Prix dossier written to " + join(out, "dossier.json"));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error("dossier refused: " + err.message);
  process.exitCode = 1;
}
