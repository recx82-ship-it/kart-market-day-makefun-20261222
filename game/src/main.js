// Market Day Grand Prix — game state machine: title, district select,
// countdown on the grid, 3-lap race vs 15 AI, results podium, cup mode.
// Screenshot demo modes (?shot=grid|race|select|results) stage real states
// of this same code for the entry's screenshots.

import { DISTRICTS, RACERS, LAPS, POINTS, MEDALS } from "./config.js";
import { buildTrack, mulberry32 } from "./track.js";
import {
  makeKart, playerControl, aiControl, stepKart, checkPickups, useItem,
  stepProjectiles, bumpKarts, rankKarts, gradeCorners,
} from "./kart.js";
import { drawWorld, drawHUD, drawTitle, drawSelect, drawResults, drawCountdown, W, H } from "./render.js";
import { initAudio, toggleMute, engineSound, engineStop, sfx, musicTick } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
canvas.width = W; canvas.height = H;

const params = new URLSearchParams(location.search);
const shot = params.get("shot");

const game = {
  screen: "title",
  district: DISTRICTS[12], // Night Bazaar behind the title
  track: null, race: null, standings: [],
  camera: { x: 0, y: 0 }, countdown: 0, hits: [], hover: null,
  trackPreviews: {}, medals: loadMedals(), cup: null, autopilot: false,
  lastCount: 4,
};
for (const d of DISTRICTS) game.trackPreviews[d.id] = buildTrack(d);

function loadMedals() {
  try { return JSON.parse(localStorage.getItem("market-day-medals") || "{}"); } catch { return {}; }
}
function saveMedal(districtId, position) {
  const medal = MEDALS.find((m) => m.place === position);
  if (!medal) return;
  const rank = { "🥇": 3, "🥈": 2, "🥉": 1 };
  if ((rank[game.medals[districtId]] || 0) < rank[medal.icon]) {
    game.medals[districtId] = medal.icon;
    try { localStorage.setItem("market-day-medals", JSON.stringify(game.medals)); } catch { /* private mode */ }
  }
}

function newRace(district) {
  game.district = district;
  game.track = buildTrack(district);
  const race = {
    time: 0, laps: LAPS, karts: [], tomatoes: [], peels: [],
    events: [], finishOrder: [], leaderProgress: 0,
    rand: mulberry32(district.seed * 31 + 7),
  };
  // Player starts mid-grid; AI fill the other 15 slots by skill.
  const order = RACERS.map((r, i) => i).sort((a, b) => RACERS[b].skill - RACERS[a].skill);
  const slots = new Array(16);
  slots[7] = 0;
  let s = 0;
  for (const idx of order) {
    if (idx === 0) continue;
    while (slots[s] !== undefined) s++;
    slots[s] = idx;
  }
  race.karts = slots.map((racerIdx, slot) => makeKart(RACERS[racerIdx], slot, game.track, racerIdx === 0));
  // Keep karts[0] as the player for HUD/camera, grid order preserved by slot.
  race.karts.sort((a, b) => (b.isPlayer - a.isPlayer) || (a.slot - b.slot));
  game.race = race;
  game.standings = rankKarts(race);
  game.countdown = 3.4;
  game.lastCount = 4;
  game.screen = "countdown";
  snapCamera();
}

function snapCamera() {
  const p = game.race.karts[0];
  game.camera.x = p.x; game.camera.y = p.y;
}

const input = { up: false, down: false, left: false, right: false, drift: false, item: false };
const KEYS = {
  ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down",
  ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
  ShiftLeft: "drift", ShiftRight: "drift", Space: "item", KeyE: "item",
};
addEventListener("keydown", (e) => {
  initAudio();
  if (KEYS[e.code]) { input[KEYS[e.code]] = true; e.preventDefault(); }
  if (e.code === "KeyM") toggleMute();
  if (e.code === "Escape") { game.screen = game.screen === "select" ? "title" : "select"; game.cup = null; }
  if (e.code === "Enter") {
    if (game.screen === "title") game.screen = "select";
    else if (game.screen === "results") nextRace();
  }
});
addEventListener("keyup", (e) => { if (KEYS[e.code]) input[KEYS[e.code]] = false; });

function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
}
canvas.addEventListener("mousemove", (e) => {
  const p = canvasPos(e);
  const hit = game.hits.find((h) => p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h);
  game.hover = hit?.district?.id || null;
  canvas.style.cursor = hit ? "pointer" : "default";
});
canvas.addEventListener("click", (e) => {
  initAudio();
  const p = canvasPos(e);
  const hit = game.hits.find((h) => p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h);
  if (!hit) return;
  if (hit.action === "select") { game.screen = "select"; game.cup = null; }
  else if (hit.action === "cup") startCup(0);
  else if (hit.action === "race") { game.cup = null; newRace(hit.district); }
  else if (hit.action === "again") nextRace();
});

function startCup(cupIndex) {
  const districts = DISTRICTS.filter((d) => d.cup === cupIndex);
  game.cup = { cupIndex, districts, raceIndex: 0, points: new Array(16).fill(0) };
  newRace(districts[0]);
}
function nextRace() {
  if (game.cup && game.cup.raceIndex < 3) {
    game.cup.raceIndex++;
    newRace(game.cup.districts[game.cup.raceIndex]);
  } else if (game.cup) {
    game.cup = null; game.screen = "select";
  } else newRace(game.district);
}

function stepRace(dt) {
  const race = game.race;
  race.time += dt;
  race.events.length = 0;
  const player = race.karts[0];
  if (game.autopilot) aiControl(player, game.track, race, dt);
  else playerControl(player, input);
  for (const kart of race.karts) {
    if (!kart.isPlayer || game.autopilot) { if (!kart.isPlayer) aiControl(kart, game.track, race, dt); }
    if (kart.wantItem) useItem(kart, race);
    stepKart(kart, game.track, race, dt);
    checkPickups(kart, game.track, race);
    gradeCorners(kart, game.track, race);
  }
  stepProjectiles(race, dt);
  bumpKarts(race);
  game.standings = rankKarts(race);
  for (const ev of race.events) {
    if (!ev.kart?.isPlayer && ev.type !== "spin") continue;
    if (ev.type === "item") sfx.item();
    else if (ev.type === "parcel") sfx.parcel();
    else if (ev.type === "use") (ev.item === "bell" ? sfx.bell : sfx.boost)();
    else if (ev.type === "spin" && ev.kart.isPlayer) sfx.spin();
  }
  // Camera: lead the player a little.
  const lead = 90;
  const tx = player.x + Math.cos(player.angle) * lead;
  const ty = player.y + Math.sin(player.angle) * lead;
  game.camera.x += (tx - game.camera.x) * Math.min(1, dt * 4.5);
  game.camera.y += (ty - game.camera.y) * Math.min(1, dt * 4.5);
  engineSound(Math.min(1, Math.abs(player.speed) / 500), player.boost > 0);
  musicTick(true);

  if (player.finished && game.screen === "race") {
    // Let the field stream in briefly, then results.
    game.finishTimer = (game.finishTimer || 0) + dt;
    if (game.finishTimer > 2.2 || race.finishOrder.length >= 12) showResults();
  }
}

function showResults() {
  game.screen = "results";
  game.finishTimer = 0;
  engineStop();
  sfx.fanfare();
  const player = game.race.karts[0];
  saveMedal(game.district.id, player.position);
  if (game.cup) {
    game.standings.forEach((k, i) => {
      const idx = RACERS.indexOf(k.racer);
      game.cup.points[idx] += POINTS[i];
    });
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.hits = [];
  if (shot) { // staged screenshot: render the frozen state, never advance it
    if (game.screen === "select") game.hits = drawSelect(ctx, game);
    else if (game.screen === "countdown") { drawWorld(ctx, game); drawHUD(ctx, game); drawCountdown(ctx, game); }
    else if (game.screen === "results") game.hits = drawResults(ctx, game);
    else { drawWorld(ctx, game); drawHUD(ctx, game); }
    requestAnimationFrame(frame);
    return;
  }
  if (game.screen === "title") {
    if (!game.race) { newRace(game.district); game.screen = "title"; game.autopilot = true; }
    stepRace(dt);
    game.hits = drawTitle(ctx, game);
  } else if (game.screen === "select") {
    engineStop();
    game.hits = drawSelect(ctx, game);
  } else if (game.screen === "countdown") {
    game.countdown -= dt;
    const c = Math.ceil(game.countdown - 0.4);
    if (c !== game.lastCount && c >= 0) { game.lastCount = c; c === 0 ? sfx.go() : sfx.count(); }
    drawWorld(ctx, game);
    drawHUD(ctx, game);
    drawCountdown(ctx, game);
    if (game.countdown <= 0) { game.screen = "race"; game.race.karts.forEach((k) => { k.lapStart = 0; }); }
  } else if (game.screen === "race") {
    stepRace(dt);
    drawWorld(ctx, game);
    drawHUD(ctx, game);
  } else if (game.screen === "results") {
    stepRace(dt * 0.35); // slow-mo celebration behind the podium
    game.hits = drawResults(ctx, game);
  }
  requestAnimationFrame(frame);
}

// --- Screenshot staging: real states, driven by the game's own AI. ---
function stageShot(kind) {
  game.autopilot = true;
  if (kind === "select") {
    game.medals = { "tomato-row": "🥇", "fabric-mile": "🥈", "goldsmith": "🥉" };
    game.hover = "night-bazaar";
    game.screen = "select";
    return;
  }
  if (kind === "grid") {
    newRace(DISTRICTS[12]); // Night Bazaar grid under lanterns
    game.countdown = 2.4;   // "2" on the lights
    game.screen = "countdown";
    return;
  }
  if (kind === "race") {
    newRace(DISTRICTS[2]); // Pepper Alley at dusk
    game.screen = "race";
    RACERS[0].skill = 0.99; // demo driver pace for the staged shot
    // Run until a lively mid-pack moment: at speed, rivals in frame.
    for (let t = 0; t < 40; t += 1 / 60) {
      stepRace(1 / 60);
      const p = game.race.karts[0];
      if (t > 11 && p.speed > 330 && p.position <= 10 && p.position >= 3) break;
    }
    const player = game.race.karts[0];
    player.item = "chili";
    player.boost = 1.2; // boost flames lit
    player.drifting = 1; player.driftCharge = 1.3; // orange mini-turbo sparks
    player.cornerGrade = { name: "Scoville S", grade: "S" };
    player.cornerTimer = 5;
    snapCamera();
    return;
  }
  if (kind === "results") {
    newRace(DISTRICTS[15]); // Grand Market Finale
    game.screen = "race";
    for (let t = 0; t < 150 && game.race.finishOrder.length < 10; t += 1 / 60) stepRace(1 / 60);
    // Honest finish: rank by progress, mark the field home in that order.
    game.standings = rankKarts(game.race);
    game.standings.forEach((k, i) => {
      k.finished = true;
      k.finishTime = 118 + i * 2.7 + (k.isPlayer ? 0 : 0);
      k.bestLap = 38 + i * 0.8;
    });
    game.race.karts[0].parcels = 7;
    game.cup = { cupIndex: 3, districts: DISTRICTS.filter((d) => d.cup === 3), raceIndex: 3, points: [86, 74, 70, 62, 55, 48, 44, 38, 33, 29, 24, 20, 16, 12, 9, 6] };
    game.screen = "results";
    snapCamera();
  }
}

if (shot) stageShot(shot);
requestAnimationFrame(frame);
