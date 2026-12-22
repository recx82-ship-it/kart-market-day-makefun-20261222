// Parametric market circuits: a seeded loop of control points smoothed by a
// closed Catmull-Rom spline into ~720 centreline samples with tangents,
// normals and curvature. Stalls, item boxes and parcels hang off the line.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TAU = Math.PI * 2;

function controlPoints(district) {
  const rand = mulberry32(district.seed * 7919);
  const pts = [];
  const baseR = 620;
  for (let i = 0; i < district.turns; i++) {
    const ang = (i / district.turns) * TAU;
    const wob = 1 + (rand() * 2 - 1) * district.wobble;
    const squash = 0.78 + 0.22 * Math.cos(ang * 2 + district.seed);
    pts.push({
      x: Math.cos(ang) * baseR * wob * 1.25,
      y: Math.sin(ang) * baseR * wob * squash,
    });
  }
  return pts;
}

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return {
    x: 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    y: 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
  };
}

export function buildTrack(district) {
  const ctrl = controlPoints(district);
  const per = Math.max(48, Math.round(720 / district.turns));
  const raw = [];
  for (let i = 0; i < ctrl.length; i++) {
    const p0 = ctrl[(i - 1 + ctrl.length) % ctrl.length];
    const p1 = ctrl[i];
    const p2 = ctrl[(i + 1) % ctrl.length];
    const p3 = ctrl[(i + 2) % ctrl.length];
    for (let j = 0; j < per; j++) raw.push(catmull(p0, p1, p2, p3, j / per));
  }
  const n = raw.length;
  const samples = raw.map((p, i) => {
    const prev = raw[(i - 1 + n) % n], next = raw[(i + 1) % n];
    let tx = next.x - prev.x, ty = next.y - prev.y;
    const len = Math.hypot(tx, ty) || 1; tx /= len; ty /= len;
    return { x: p.x, y: p.y, tx, ty, nx: -ty, ny: tx, curve: 0, dist: 0 };
  });
  let total = 0;
  for (let i = 0; i < n; i++) {
    const a = samples[i], b = samples[(i + 1) % n];
    a.dist = total;
    total += Math.hypot(b.x - a.x, b.y - a.y);
    const c = samples[(i + 6) % n];
    const cross = a.tx * c.ty - a.ty * c.tx;
    a.curve = cross; // signed: + turning left, - turning right
  }
  const rand = mulberry32(district.seed * 104729);
  const width = 150;

  // Market stalls crowd both kerbs, awnings in the district palette.
  const stalls = [];
  for (let i = 0; i < n; i += 9) {
    for (const side of [-1, 1]) {
      if (rand() < 0.42) continue;
      const s = samples[i];
      const off = width / 2 + 46 + rand() * 70;
      stalls.push({
        x: s.x + s.nx * off * side, y: s.y + s.ny * off * side,
        angle: Math.atan2(s.ty, s.tx) + (side > 0 ? 0 : Math.PI),
        color: district.stalls[Math.floor(rand() * district.stalls.length)],
        w: 54 + rand() * 30, h: 40 + rand() * 18,
        goods: ["🍅", "🌶️", "🍌", "🧺", "🍯", "🧵", "🐟", "🍈"][Math.floor(rand() * 8)],
      });
    }
  }
  // Lanterns / bunting poles for night and dusk districts.
  const lanterns = [];
  if (district.sky === "night" || district.sky === "dusk") {
    for (let i = 0; i < n; i += 18) {
      const s = samples[i];
      lanterns.push({ x: s.x + s.nx * (width / 2 + 18), y: s.y + s.ny * (width / 2 + 18) });
      lanterns.push({ x: s.x - s.nx * (width / 2 + 18), y: s.y - s.ny * (width / 2 + 18) });
    }
  }
  // Item boxes in rows of four across the road, parcels on the racing line.
  const itemBoxes = [];
  for (let f = 0.08; f < 1; f += 0.115) {
    const s = samples[Math.floor(f * n) % n];
    for (const lat of [-0.32, -0.11, 0.11, 0.32]) {
      itemBoxes.push({ x: s.x + s.nx * lat * width, y: s.y + s.ny * lat * width, taken: 0, row: f });
    }
  }
  const parcels = [];
  for (let f = 0.03; f < 1; f += 0.055) {
    const s = samples[Math.floor(f * n) % n];
    const lat = Math.sin(f * 40 + district.seed) * 0.3;
    parcels.push({ x: s.x + s.nx * lat * width, y: s.y + s.ny * lat * width, taken: 0 });
  }
  // Named corners sit at the sharpest curvature peaks, spread round the lap.
  const cornerMarks = district.corners.map((name, k) => {
    const from = Math.floor((k / district.corners.length) * n);
    const to = Math.floor(((k + 1) / district.corners.length) * n);
    let best = from;
    for (let i = from; i < to; i++) if (Math.abs(samples[i].curve) > Math.abs(samples[best].curve)) best = i;
    return { name, index: best };
  });

  return { district, samples, length: total, width, stalls, lanterns, itemBoxes, parcels, cornerMarks };
}

export function sampleAt(track, index) {
  const n = track.samples.length;
  return track.samples[((index % n) + n) % n];
}

// Nearest centreline sample, searching outward from a hint for speed.
export function nearestIndex(track, x, y, hint = 0) {
  const s = track.samples, n = s.length;
  let best = ((hint % n) + n) % n, bestD = Infinity;
  for (let step = -40; step <= 40; step++) {
    const i = (((hint + step) % n) + n) % n;
    const d = (s[i].x - x) ** 2 + (s[i].y - y) ** 2;
    if (d < bestD) { bestD = d; best = i; }
  }
  if (bestD > 260 * 260) { // lost: full scan
    for (let i = 0; i < n; i++) {
      const d = (s[i].x - x) ** 2 + (s[i].y - y) ** 2;
      if (d < bestD) { bestD = d; best = i; }
    }
  }
  return { index: best, dist: Math.sqrt(bestD) };
}

// 16 grid slots behind the start line, two abreast, staggered.
export function gridSlot(track, slot) {
  const back = 26 + Math.floor(slot / 2) * 44;
  const s = sampleAt(track, -Math.round(back / (track.length / track.samples.length)));
  const lat = (slot % 2 === 0 ? -0.22 : 0.22) * track.width;
  return {
    x: s.x + s.nx * lat, y: s.y + s.ny * lat,
    angle: Math.atan2(s.ty, s.tx),
    index: ((track.samples.indexOf(s)) % track.samples.length),
  };
}

export function bounds(track) {
  let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
  for (const s of track.samples) {
    minX = Math.min(minX, s.x); maxX = Math.max(maxX, s.x);
    minY = Math.min(minY, s.y); maxY = Math.max(maxY, s.y);
  }
  return { minX, minY, maxX, maxY };
}
