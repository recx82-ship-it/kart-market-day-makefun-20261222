// Kart physics, AI drivers, drift mini-turbo and item effects.
// A kart is a point with heading + velocity; grip blends velocity toward
// heading, drifting loosens that blend and charges a boost.

import { SURFACES, rollItem } from "./config.js";
import { nearestIndex, sampleAt, gridSlot } from "./track.js";

export const TOP_SPEED = 430;      // px/s on the road
export const BOOST_SPEED = 610;

export function makeKart(racer, slot, track, isPlayer) {
  const g = gridSlot(track, slot);
  return {
    racer, slot, isPlayer,
    x: g.x, y: g.y, angle: g.angle, vx: 0, vy: 0,
    steer: 0, throttle: 0,
    lap: 1, progress: -slot * 0.001, index: g.index, lastIndex: g.index,
    position: slot + 1, finished: false, finishTime: 0,
    item: null, shield: 0, boost: 0, spin: 0, slow: 0,
    drifting: 0, driftCharge: 0, driftDir: 0,
    parcels: 0, bestLap: 0, lapStart: 0, cornerGrade: null, cornerTimer: 0,
    aiOffset: (slot % 5 - 2) * 0.16, aiSeed: slot * 37.7,
    speed: 0, offRoad: false,
  };
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function angleWrap(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

// Player input -> steer/throttle/drift/item intents.
export function playerControl(kart, input) {
  kart.steer = (input.left ? -1 : 0) + (input.right ? 1 : 0);
  kart.throttle = input.up ? 1 : input.down ? -0.55 : 0;
  kart.wantDrift = !!input.drift;
  kart.wantItem = !!input.item;
}

// AI: aim at a point ahead on the centreline, brake for curvature,
// wander their line, use items with flair, drift the sharp corners.
export function aiControl(kart, track, race, dt) {
  const n = track.samples.length;
  const look = Math.round(14 + kart.speed * 0.055);
  const wob = Math.sin(race.time * 0.35 + kart.aiSeed) * 0.14;
  const target = sampleAt(track, kart.index + look);
  const lat = clamp(kart.aiOffset + wob, -0.36, 0.36) * track.width;
  const tx = target.x + target.nx * lat, ty = target.y + target.ny * lat;
  const want = Math.atan2(ty - kart.y, tx - kart.x);
  const diff = angleWrap(want - kart.angle);
  kart.steer = clamp(diff * 2.4, -1, 1);

  // Brake by the sharpest curvature in the next stretch.
  let sharp = 0;
  for (let i = 4; i < 42; i += 4) sharp = Math.max(sharp, Math.abs(sampleAt(track, kart.index + i).curve));
  const brakePoint = 0.16 + kart.racer.nerve * 0.14;
  kart.throttle = sharp > brakePoint && kart.speed > TOP_SPEED * (0.62 + kart.racer.nerve * 0.2) ? 0.25 : 1;
  if (Math.abs(diff) > 1.9) kart.throttle = -0.4; // facing backwards: reverse out

  kart.wantDrift = sharp > 0.17 && kart.speed > 300 && kart.racer.flair > 0.62 && Math.abs(kart.steer) > 0.45;
  // Rubber-band, gently: trailers press, leaders ease.
  const gap = race.leaderProgress - kart.progress;
  kart.pace = clamp(0.94 + gap * 0.10, 0.93, 1.045) * (0.90 + kart.racer.skill * 0.13);

  if (kart.item && race.time > (kart.itemAt || 0)) {
    kart.wantItem = race.rand() < 0.012 + kart.racer.flair * 0.02;
  } else kart.wantItem = false;
  void dt; void n;
}

export function stepKart(kart, track, race, dt) {
  const surf = SURFACES[track.district.surface];
  const near = nearestIndex(track, kart.x, kart.y, kart.index);
  kart.index = near.index;
  kart.offRoad = near.dist > track.width / 2;
  const grip = surf.grip * (kart.offRoad ? 0.8 : 1);

  // Lap / progress bookkeeping from centreline index wrap.
  const n = track.samples.length;
  let delta = kart.index - kart.lastIndex;
  if (delta < -n / 2) { kart.lap++; onLap(kart, race); }
  if (delta > n / 2) kart.lap = Math.max(1, kart.lap - 1);
  kart.lastIndex = kart.index;
  kart.progress = (kart.lap - 1) + kart.index / n;

  if (kart.spin > 0) {
    kart.spin -= dt;
    kart.angle += dt * 11;
    kart.vx *= Math.pow(0.12, dt); kart.vy *= Math.pow(0.12, dt);
    move(kart, dt);
    return;
  }

  const fwdX = Math.cos(kart.angle), fwdY = Math.sin(kart.angle);
  kart.speed = kart.vx * fwdX + kart.vy * fwdY;

  // Drift: hold steer + drift at speed; charge blue -> orange mini-turbo.
  const canDrift = kart.speed > 250 && Math.abs(kart.steer) > 0.3;
  if (kart.wantDrift && canDrift) {
    if (!kart.drifting) { kart.drifting = 1; kart.driftDir = Math.sign(kart.steer); kart.driftCharge = 0; }
    kart.driftCharge = Math.min(1.6, kart.driftCharge + dt);
  } else if (kart.drifting) {
    if (kart.driftCharge > 0.55) kart.boost = Math.max(kart.boost, kart.driftCharge > 1.15 ? 1.15 : 0.65);
    kart.drifting = 0; kart.driftCharge = 0;
  }

  const turnRate = (kart.drifting ? 2.65 : 2.05) * grip;
  const speedFactor = clamp(Math.abs(kart.speed) / 190, 0, 1) * (kart.speed < 0 ? -1 : 1);
  kart.angle += kart.steer * turnRate * speedFactor * dt;
  if (kart.drifting) kart.angle += kart.driftDir * 0.55 * dt;

  let top = TOP_SPEED * (kart.pace || 1);
  if (kart.offRoad) top *= surf.offRoad + 0.25;
  if (kart.slow > 0) { kart.slow -= dt; top *= 0.55; }
  if (kart.boost > 0) { kart.boost -= dt; top = BOOST_SPEED; }
  const accel = kart.boost > 0 ? 520 : 330;
  if (kart.throttle > 0) {
    kart.vx += Math.cos(kart.angle) * accel * kart.throttle * dt;
    kart.vy += Math.sin(kart.angle) * accel * kart.throttle * dt;
  } else if (kart.throttle < 0) {
    kart.vx += Math.cos(kart.angle) * 260 * kart.throttle * dt;
    kart.vy += Math.sin(kart.angle) * 260 * kart.throttle * dt;
  }
  // Grip: kill sideways velocity, harder when not drifting.
  const fx = Math.cos(kart.angle), fy = Math.sin(kart.angle);
  const fwd = kart.vx * fx + kart.vy * fy;
  const side = -kart.vx * fy + kart.vy * fx;
  const sideKeep = Math.pow(kart.drifting ? 0.32 : 0.015, dt * grip);
  const capped = clamp(fwd, -150, top);
  const drag = kart.throttle === 0 ? Math.pow(0.45, dt) : 1;
  kart.vx = (fx * capped - fy * side * sideKeep) * drag;
  kart.vy = (fy * capped + fx * side * sideKeep) * drag;
  kart.speed = capped;
  move(kart, dt);
  if (kart.shield > 0) kart.shield -= dt;
  if (kart.cornerTimer > 0) kart.cornerTimer -= dt;
}

function move(kart, dt) { kart.x += kart.vx * dt; kart.y += kart.vy * dt; }

function onLap(kart, race) {
  const t = race.time - kart.lapStart;
  if (kart.lapStart > 0 && t > 5 && (!kart.bestLap || t < kart.bestLap)) kart.bestLap = t;
  kart.lapStart = race.time;
  if (kart.lap > race.laps && !kart.finished) {
    kart.finished = true;
    kart.finishTime = race.time;
    race.finishOrder.push(kart);
  }
}

// Pickups: item boxes grant an item, parcels grant a small boost + count.
export function checkPickups(kart, track, race) {
  if (!kart.item) {
    for (const box of track.itemBoxes) {
      if (box.taken > race.time) continue;
      if ((box.x - kart.x) ** 2 + (box.y - kart.y) ** 2 < 34 * 34) {
        box.taken = race.time + 6;
        kart.item = rollItem(kart.position, race.karts.length, race.rand);
        kart.itemAt = race.time + 1.2;
        if (kart.isPlayer) race.events.push({ type: "item", kart, item: kart.item });
        break;
      }
    }
  }
  for (const p of track.parcels) {
    if (p.taken > race.time) continue;
    if ((p.x - kart.x) ** 2 + (p.y - kart.y) ** 2 < 30 * 30) {
      p.taken = race.time + 9;
      kart.parcels++;
      kart.boost = Math.max(kart.boost, 0.45); // parcel delivery boost
      if (kart.isPlayer) race.events.push({ type: "parcel", kart });
    }
  }
}

// Use the held item. Projectiles and peels live on the race object.
export function useItem(kart, race) {
  if (!kart.item || kart.spin > 0) return;
  const item = kart.item; kart.item = null;
  const fx = Math.cos(kart.angle), fy = Math.sin(kart.angle);
  if (item === "parcel") kart.boost = Math.max(kart.boost, 0.9);
  else if (item === "chili") kart.boost = Math.max(kart.boost, 1.9);
  else if (item === "crate") kart.shield = 9;
  else if (item === "peel") race.peels.push({ x: kart.x - fx * 34, y: kart.y - fy * 34, owner: kart, born: race.time });
  else if (item === "tomato") race.tomatoes.push({ x: kart.x + fx * 30, y: kart.y + fy * 30, vx: fx * 640 + kart.vx, vy: fy * 640 + kart.vy, owner: kart, life: 2.2 });
  else if (item === "bell") {
    race.events.push({ type: "bell", kart });
    for (const other of race.karts) {
      if (other === kart) continue;
      const d = Math.hypot(other.x - kart.x, other.y - kart.y);
      if (d < 240) hitKart(other, race, "slow");
    }
  }
  if (kart.isPlayer) race.events.push({ type: "use", kart, item });
}

export function hitKart(kart, race, kind) {
  if (kart.shield > 0) {
    kart.shield = 0;
    race.events.push({ type: "blocked", kart });
    return;
  }
  if (kind === "spin" && kart.spin <= 0) {
    kart.spin = 1.15; // spin exactly once
    kart.drifting = 0; kart.driftCharge = 0;
    race.events.push({ type: "spin", kart });
  } else if (kind === "slow") {
    kart.slow = Math.max(kart.slow, 1.4);
  }
}

export function stepProjectiles(race, dt) {
  for (const t of race.tomatoes) {
    t.x += t.vx * dt; t.y += t.vy * dt; t.life -= dt;
    for (const kart of race.karts) {
      if (kart === t.owner || kart.finished) continue;
      if ((kart.x - t.x) ** 2 + (kart.y - t.y) ** 2 < 30 * 30) {
        hitKart(kart, race, "spin");
        t.life = 0;
        break;
      }
    }
  }
  race.tomatoes = race.tomatoes.filter((t) => t.life > 0);
  for (const peel of race.peels) {
    if (race.time - peel.born < 0.8) continue;
    for (const kart of race.karts) {
      if (kart.finished) continue;
      if ((kart.x - peel.x) ** 2 + (kart.y - peel.y) ** 2 < 26 * 26) {
        hitKart(kart, race, "spin");
        peel.born = -999;
        break;
      }
    }
  }
  race.peels = race.peels.filter((p) => p.born > -100 && race.time - p.born < 45);
}

// Kart-to-kart bumps: soft separation, faster kart keeps its line.
export function bumpKarts(race) {
  const ks = race.karts;
  for (let i = 0; i < ks.length; i++) {
    for (let j = i + 1; j < ks.length; j++) {
      const a = ks[i], b = ks[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const d2 = dx * dx + dy * dy;
      if (d2 > 44 * 44 || d2 === 0) continue;
      const d = Math.sqrt(d2), push = (44 - d) / 2;
      const ux = dx / d, uy = dy / d;
      a.x -= ux * push; a.y -= uy * push;
      b.x += ux * push; b.y += uy * push;
    }
  }
}

export function rankKarts(race) {
  const sorted = [...race.karts].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.progress - a.progress;
  });
  sorted.forEach((k, i) => { k.position = i + 1; });
  race.leaderProgress = sorted[0] ? sorted[0].progress : 0;
  return sorted;
}

// Corner grading: speed carried through a named corner earns S/A/B/C.
export function gradeCorners(kart, track, race) {
  for (const mark of track.cornerMarks) {
    const n = track.samples.length;
    const nearMark = Math.abs(((kart.index - mark.index + n * 1.5) % n) - n / 2) > n / 2 - 4;
    if (nearMark && kart.cornerTimer <= 0 && race.time > 4) {
      const ratio = kart.speed / TOP_SPEED;
      const grade = ratio > 0.86 ? "S" : ratio > 0.72 ? "A" : ratio > 0.55 ? "B" : "C";
      kart.cornerGrade = { name: mark.name, grade };
      kart.cornerTimer = 6;
      if (kart.isPlayer) race.events.push({ type: "corner", kart, ...kart.cornerGrade });
    }
  }
}
