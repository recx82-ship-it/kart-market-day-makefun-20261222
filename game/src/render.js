// Canvas rendering: market world, karts, HUD, track-select and results.
// North-up camera follows the player; menus are drawn on the same canvas
// so screenshots are pure renders of the game's own code.

import { DISTRICTS, CUPS, ITEMS, SURFACES, SKIES, POINTS, MEDALS } from "./config.js";
import { bounds } from "./track.js";

export const W = 1280, H = 720;
const TAU = Math.PI * 2;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function text(ctx, str, x, y, size, color = "#fff", align = "center", weight = 800) {
  ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = "middle";
  ctx.lineWidth = Math.max(3, size / 7); ctx.strokeStyle = "rgba(20,16,8,0.75)";
  ctx.strokeText(str, x, y); ctx.fillStyle = color; ctx.fillText(str, x, y);
}

export function drawWorld(ctx, game) {
  const { track, race } = game;
  const sky = SKIES[track.district.sky];
  const surf = SURFACES[track.district.surface];
  const cam = game.camera;
  ctx.fillStyle = sky.ground; ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W / 2 - cam.x, H / 2 - cam.y);

  // Ground speckle (deterministic grid dots).
  ctx.fillStyle = "rgba(0,0,0,0.08)";
  const gx0 = Math.floor((cam.x - W / 2) / 90) * 90, gy0 = Math.floor((cam.y - H / 2) / 90) * 90;
  for (let x = gx0; x < cam.x + W / 2 + 90; x += 90)
    for (let y = gy0; y < cam.y + H / 2 + 90; y += 90)
      if (((x * 31 + y * 17) % 7 + 7) % 7 < 3) { ctx.beginPath(); ctx.arc(x + 20, y + 30, 7, 0, TAU); ctx.fill(); }

  // Stalls first (under the road edge glow), then the road ribbon.
  for (const stall of track.stalls) drawStall(ctx, stall);
  drawRoad(ctx, track, surf);

  // Item boxes and parcels.
  const t = race.time;
  for (const box of track.itemBoxes) {
    if (box.taken > t) continue;
    const bob = Math.sin(t * 3 + box.x * 0.01) * 4;
    ctx.save(); ctx.translate(box.x, box.y + bob); ctx.rotate(Math.sin(t * 2 + box.y) * 0.25);
    const grad = ctx.createLinearGradient(-16, -16, 16, 16);
    grad.addColorStop(0, "#ffe066"); grad.addColorStop(1, "#f46036");
    ctx.fillStyle = grad; rr(ctx, -17, -17, 34, 34, 8); ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = "#fff7e0"; ctx.stroke();
    text(ctx, "?", 0, 1, 24, "#7a2d0e");
    ctx.restore();
  }
  for (const p of track.parcels) {
    if (p.taken > t) continue;
    const bob = Math.sin(t * 4 + p.x * 0.02) * 3;
    ctx.font = "26px serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("📦", p.x, p.y + bob);
  }
  for (const peel of race.peels) { ctx.font = "24px serif"; ctx.textAlign = "center"; ctx.fillText("🍌", peel.x, peel.y); }
  for (const tom of race.tomatoes) { ctx.font = "24px serif"; ctx.textAlign = "center"; ctx.fillText("🍅", tom.x, tom.y); }

  // Lantern glow for night/dusk.
  for (const l of track.lanterns) {
    const g = ctx.createRadialGradient(l.x, l.y, 2, l.x, l.y, 70);
    g.addColorStop(0, "rgba(255,205,90,0.55)"); g.addColorStop(1, "rgba(255,205,90,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(l.x, l.y, 70, 0, TAU); ctx.fill();
    ctx.font = "20px serif"; ctx.textAlign = "center"; ctx.fillText("🏮", l.x, l.y);
  }

  const order = [...race.karts].sort((a, b) => a.y - b.y);
  for (const kart of order) drawKart(ctx, kart, race);
  ctx.restore();

  // Sky tint + rain streaks.
  ctx.fillStyle = sky.tint; ctx.fillRect(0, 0, W, H);
  if (track.district.sky === "rain") {
    ctx.strokeStyle = "rgba(200,225,255,0.5)"; ctx.lineWidth = 2; ctx.beginPath();
    for (let i = 0; i < 90; i++) {
      const x = ((i * 173 + t * 620) % (W + 60)) - 30;
      const y = ((i * 271 + t * 900) % (H + 40)) - 20;
      ctx.moveTo(x, y); ctx.lineTo(x - 6, y + 18);
    }
    ctx.stroke();
  }
}

function drawRoad(ctx, track, surf) {
  const s = track.samples, n = s.length, half = track.width / 2;
  const ribbon = (offset, width, style) => {
    ctx.fillStyle = style; ctx.beginPath();
    for (let i = 0; i <= n; i++) {
      const p = s[i % n];
      const x = p.x + p.nx * (offset + width / 2), y = p.y + p.ny * (offset + width / 2);
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    for (let i = n; i >= 0; i--) {
      const p = s[i % n];
      ctx.lineTo(p.x + p.nx * (offset - width / 2), p.y + p.ny * (offset - width / 2));
    }
    ctx.closePath(); ctx.fill();
  };
  ribbon(0, track.width + 26, "rgba(0,0,0,0.18)");       // soft shadow
  ribbon(0, track.width + 14, surf.edge);                 // kerb
  // Red/white kerb dashes.
  for (let i = 0; i < n; i += 8) {
    const p = s[i];
    ctx.fillStyle = (i / 8) % 2 ? "#e2483d" : "#f6f0e6";
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(p.x + p.nx * (half + 4) * side, p.y + p.ny * (half + 4) * side);
      ctx.rotate(Math.atan2(p.ty, p.tx));
      ctx.fillRect(-14, -5, 28, 10);
      ctx.restore();
    }
  }
  ribbon(0, track.width, surf.road);
  // Centre dashes.
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  for (let i = 0; i < n; i += 12) {
    const p = s[i];
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.atan2(p.ty, p.tx));
    ctx.fillRect(-13, -3, 26, 6); ctx.restore();
  }
  // Start/finish chequer line + gantry banner.
  const s0 = s[0];
  ctx.save(); ctx.translate(s0.x, s0.y); ctx.rotate(Math.atan2(s0.ty, s0.tx));
  for (let r = 0; r < 2; r++) for (let c = 0; c < 10; c++) {
    ctx.fillStyle = (r + c) % 2 ? "#222" : "#fff";
    ctx.fillRect(-9 + r * 9, -half + c * (track.width / 10), 9, track.width / 10);
  }
  ctx.restore();
  const gx = s0.x, gy = s0.y;
  ctx.save(); ctx.translate(gx, gy); ctx.rotate(Math.atan2(s0.ty, s0.tx) + Math.PI / 2);
  ctx.fillStyle = "#7a4a21"; ctx.fillRect(-half - 26, -6, 10, 12); ctx.fillRect(half + 16, -6, 10, 12);
  ctx.fillStyle = "#e2483d"; rr(ctx, -half - 20, -30, track.width + 40, 34, 8); ctx.fill();
  text(ctx, "🏁 MARKET DAY GRAND PRIX 🏁", 0, -12, 21, "#fff7e0");
  ctx.restore();
}

function drawStall(ctx, stall) {
  ctx.save(); ctx.translate(stall.x, stall.y); ctx.rotate(stall.angle);
  ctx.fillStyle = "rgba(0,0,0,0.20)"; rr(ctx, -stall.w / 2 + 4, -stall.h / 2 + 6, stall.w, stall.h, 6); ctx.fill();
  ctx.fillStyle = "#8a5a2b"; rr(ctx, -stall.w / 2, -stall.h / 2, stall.w, stall.h, 6); ctx.fill();
  // Striped awning.
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? "#f6f0e6" : stall.color;
    ctx.fillRect(-stall.w / 2 + (stall.w / 6) * i, -stall.h / 2, stall.w / 6, stall.h * 0.52);
  }
  ctx.font = "20px serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(stall.goods, 0, stall.h * 0.24);
  ctx.restore();
}

function drawKart(ctx, kart, race) {
  ctx.save(); ctx.translate(kart.x, kart.y);
  // Shadow + boost flames + drift sparks.
  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.beginPath(); ctx.ellipse(3, 8, 26, 15, kart.angle, 0, TAU); ctx.fill();
  ctx.rotate(kart.angle);
  if (kart.boost > 0) {
    const flick = 26 + Math.sin(race.time * 40 + kart.slot) * 9;
    const g = ctx.createLinearGradient(-20, 0, -20 - flick, 0);
    g.addColorStop(0, "#fff3b0"); g.addColorStop(0.5, "#f46036"); g.addColorStop(1, "rgba(244,96,54,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(-18, -8); ctx.lineTo(-20 - flick, 0); ctx.lineTo(-18, 8); ctx.closePath(); ctx.fill();
  }
  if (kart.drifting) {
    ctx.fillStyle = kart.driftCharge > 1.15 ? "#ff9f1c" : kart.driftCharge > 0.55 ? "#4cc9f0" : "#e8f6ff";
    for (const side of [-1, 1]) for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(-16 - i * 6, side * 15 + Math.sin(race.time * 30 + i) * 3, 3.4 - i * 0.5, 0, TAU);
      ctx.fill();
    }
  }
  // Wheels, body, nose, seat, driver.
  ctx.fillStyle = "#22252a";
  for (const [wx, wy] of [[13, -15], [13, 15], [-13, -16], [-13, 16]]) { rr(ctx, wx - 7, wy - 5, 14, 10, 4); ctx.fill(); }
  ctx.fillStyle = kart.racer.kart; rr(ctx, -20, -14, 42, 28, 10); ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.85)"; rr(ctx, 8, -9, 13, 18, 6); ctx.fill(); // nose stripe
  ctx.fillStyle = "#333"; rr(ctx, -17, -10, 15, 20, 5); ctx.fill();               // seat
  ctx.fillStyle = kart.racer.suit; ctx.beginPath(); ctx.arc(-6, 0, 9.5, 0, TAU); ctx.fill(); // helmet
  ctx.fillStyle = "rgba(20,30,50,0.9)"; rr(ctx, -2, -7, 7, 14, 3); ctx.fill();   // visor
  ctx.restore();

  if (kart.shield > 0) {
    ctx.strokeStyle = "rgba(120,220,255,0.85)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(kart.x, kart.y, 32 + Math.sin(race.time * 6) * 2, 0, TAU); ctx.stroke();
  }
  if (kart.spin > 0) { ctx.font = "22px serif"; ctx.textAlign = "center"; ctx.fillText("💫", kart.x, kart.y - 30); }
  // Name tag for the player and nearby rivals.
  const player = race.karts[0];
  if (kart.isPlayer || Math.hypot(kart.x - player.x, kart.y - player.y) < 330) {
    text(ctx, kart.isPlayer ? "▼ YOU" : kart.racer.name, kart.x, kart.y - 34, kart.isPlayer ? 17 : 14,
      kart.isPlayer ? "#ffe066" : "#ffffff");
  }
}

export function drawHUD(ctx, game) {
  const { race, track } = game;
  const player = race.karts[0];
  // Top-left: position + lap.
  ctx.fillStyle = "rgba(24,20,12,0.62)"; rr(ctx, 18, 16, 252, 104, 16); ctx.fill();
  text(ctx, `${ordinal(player.position)}`, 78, 58, 52, "#ffe066");
  text(ctx, `/ ${race.karts.length}`, 140, 66, 24, "#fff", "left");
  text(ctx, `LAP ${Math.min(player.lap, race.laps)}/${race.laps}`, 78, 102, 24, "#fff");
  text(ctx, track.district.name, 150, 102, 15, "#ffd9a0", "left", 700);
  // Top-right: item slot + parcels + timer.
  ctx.fillStyle = "rgba(24,20,12,0.62)"; rr(ctx, W - 270, 16, 252, 104, 16); ctx.fill();
  if (player.item) {
    ctx.font = "44px serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(ITEMS[player.item].icon, W - 222, 56);
    text(ctx, ITEMS[player.item].name, W - 150, 48, 19, "#fff", "left");
    text(ctx, "SPACE to use", W - 150, 74, 14, "#ffd9a0", "left", 700);
  } else {
    text(ctx, "ITEM  —", W - 222, 56, 22, "rgba(255,255,255,0.6)");
    text(ctx, "grab a ? box", W - 150, 56, 15, "#ffd9a0", "left", 700);
  }
  text(ctx, `📦 × ${player.parcels}`, W - 222, 100, 20, "#ffe066");
  text(ctx, fmtTime(race.time), W - 120, 100, 20, "#fff", "left");
  // Bottom-right speedometer.
  const kmh = Math.round(Math.abs(player.speed) * 0.36);
  ctx.fillStyle = "rgba(24,20,12,0.62)"; rr(ctx, W - 196, H - 92, 178, 76, 16); ctx.fill();
  text(ctx, `${kmh}`, W - 128, H - 58, 44, player.boost > 0 ? "#ff9f1c" : "#fff");
  text(ctx, "km/h", W - 62, H - 46, 17, "#ffd9a0", "left");
  // Drift charge bar.
  if (player.drifting || player.driftCharge > 0) {
    ctx.fillStyle = "rgba(0,0,0,0.55)"; rr(ctx, W / 2 - 130, H - 58, 260, 20, 10); ctx.fill();
    ctx.fillStyle = player.driftCharge > 1.15 ? "#ff9f1c" : player.driftCharge > 0.55 ? "#4cc9f0" : "#e8f6ff";
    rr(ctx, W / 2 - 126, H - 54, 252 * Math.min(1, player.driftCharge / 1.6), 12, 6); ctx.fill();
    text(ctx, "DRIFT!", W / 2, H - 78, 19, "#ffe066");
  }
  // Corner grade popup.
  if (player.cornerGrade && player.cornerTimer > 3.4) {
    const g = player.cornerGrade;
    text(ctx, `${g.name}`, W / 2, 74, 26, "#fff");
    text(ctx, `${g.grade}  corner!`, W / 2, 112, 34, g.grade === "S" ? "#ffe066" : g.grade === "A" ? "#7bf1a8" : "#fff");
  }
  drawMinimap(ctx, game);
  // Live standings, left edge.
  const sorted = game.standings;
  ctx.fillStyle = "rgba(24,20,12,0.5)"; rr(ctx, 18, 136, 168, 24 + sorted.length * 21, 12); ctx.fill();
  sorted.forEach((k, i) => {
    ctx.fillStyle = k.racer.kart; rr(ctx, 28, 148 + i * 21, 12, 12, 3); ctx.fill();
    text(ctx, `${i + 1}. ${k.isPlayer ? "YOU" : k.racer.name}`, 48, 155 + i * 21, 14,
      k.isPlayer ? "#ffe066" : "#fff", "left", k.isPlayer ? 800 : 600);
  });
}

function drawMinimap(ctx, game) {
  const { track, race } = game;
  const b = bounds(track);
  const mw = 190, mh = 150, mx = 18, my = H - mh - 18;
  ctx.fillStyle = "rgba(24,20,12,0.55)"; rr(ctx, mx, my, mw, mh, 14); ctx.fill();
  const sx = (mw - 24) / (b.maxX - b.minX), sy = (mh - 24) / (b.maxY - b.minY);
  const s = Math.min(sx, sy);
  const px = (x) => mx + mw / 2 + (x - (b.minX + b.maxX) / 2) * s;
  const py = (y) => my + mh / 2 + (y - (b.minY + b.maxY) / 2) * s;
  ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 5; ctx.beginPath();
  track.samples.forEach((p, i) => i === 0 ? ctx.moveTo(px(p.x), py(p.y)) : ctx.lineTo(px(p.x), py(p.y)));
  ctx.closePath(); ctx.stroke();
  for (const k of race.karts) {
    ctx.fillStyle = k.isPlayer ? "#ffe066" : k.racer.kart;
    ctx.beginPath(); ctx.arc(px(k.x), py(k.y), k.isPlayer ? 5 : 3.4, 0, TAU); ctx.fill();
    if (k.isPlayer) { ctx.strokeStyle = "#222"; ctx.lineWidth = 1.6; ctx.stroke(); }
  }
}

export function ordinal(n) {
  return n + (["th", "st", "nd", "rd"][(n % 100 > 10 && n % 100 < 14) ? 0 : Math.min(n % 10, 4)] || "th");
}
export function fmtTime(t) {
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, "0")}`;
}

// ---------- Menus ----------
export function drawTitle(ctx, game) {
  drawWorld(ctx, game);
  ctx.fillStyle = "rgba(20,14,6,0.42)"; ctx.fillRect(0, 0, W, H);
  text(ctx, "🏁 MARKET DAY 🏁", W / 2, 150, 84, "#ffe066");
  text(ctx, "GRAND PRIX", W / 2, 228, 84, "#ffffff");
  text(ctx, "16 market districts · 4 cups · 16 racers · parcel-boost racing", W / 2, 292, 26, "#ffd9a0");
  button(ctx, W / 2 - 170, 350, 340, 66, "▶  RACE — pick a district", "#e2483d");
  button(ctx, W / 2 - 170, 434, 340, 56, "🏆  Cup mode (4 races)", "#2a9d8f");
  text(ctx, "Drive WASD / arrows · SHIFT drift for mini-turbo · SPACE use item · M mute", W / 2, 556, 21, "#fff");
  text(ctx, "Grab 📦 parcels on the racing line for a boost. Deliver, drift, win the market!", W / 2, 592, 20, "#ffd9a0");
  return [
    { x: W / 2 - 170, y: 350, w: 340, h: 66, action: "select" },
    { x: W / 2 - 170, y: 434, w: 340, h: 56, action: "cup" },
  ];
}

function button(ctx, x, y, w, h, label, color) {
  ctx.fillStyle = "rgba(0,0,0,0.35)"; rr(ctx, x + 4, y + 5, w, h, 16); ctx.fill();
  ctx.fillStyle = color; rr(ctx, x, y, w, h, 16); ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, 25, "#fff");
}

export function drawSelect(ctx, game) {
  ctx.fillStyle = "#2e4a2a"; ctx.fillRect(0, 0, W, H);
  // Bunting.
  for (let i = 0; i < 24; i++) {
    ctx.fillStyle = ["#e2483d", "#f2c14e", "#2a9d8f", "#ef476f"][i % 4];
    const x = i * (W / 24);
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + W / 24, 0); ctx.lineTo(x + W / 48, 34 + Math.sin(i) * 6); ctx.closePath(); ctx.fill();
  }
  text(ctx, "CHOOSE YOUR DISTRICT", W / 2, 66, 46, "#ffe066");
  text(ctx, "16 circuits · 4 cups · every district drives differently — surface, sky and corners", W / 2, 104, 20, "#e8f5e9");
  const hits = [];
  CUPS.forEach((cup, ci) => {
    const colX = 36 + ci * 312;
    text(ctx, `${cup.icon} ${cup.name}`, colX + 140, 142, 23, "#fff");
    text(ctx, cup.blurb, colX + 140, 166, 13.5, "#cfe3c0", "center", 600);
    DISTRICTS.filter((d) => d.cup === ci).forEach((d, ri) => {
      const x = colX, y = 186 + ri * 122, w = 280, h = 110;
      const hover = game.hover === d.id;
      ctx.fillStyle = hover ? "#fff7e0" : "rgba(255,250,238,0.94)";
      rr(ctx, x, y, w, h, 14); ctx.fill();
      if (hover) { ctx.lineWidth = 4; ctx.strokeStyle = "#ffe066"; ctx.stroke(); }
      drawMiniTrack(ctx, game.trackPreviews[d.id], x + 8, y + 8, 96, 94, d);
      text(ctx, d.name, x + 112, y + 24, d.name.length > 17 ? 14.5 : 17, "#33241a", "left");
      const surf = SURFACES[d.surface], sky = SKIES[d.sky];
      text(ctx, `${surf.name} · ${sky.name}`, x + 112, y + 48, 11.5, "#6b5844", "left", 600);
      text(ctx, `★ ${d.corners[0]}`, x + 112, y + 70, 13.5, "#a3542c", "left", 600);
      const medal = game.medals[d.id];
      text(ctx, medal ? `${medal} medal won` : "3 laps · 16 racers", x + 112, y + 92, 13.5, medal ? "#b8860b" : "#8a7a66", "left", 700);
      hits.push({ x, y, w, h, action: "race", district: d });
    });
  });
  text(ctx, "Click a district to race · ESC back", W / 2, H - 22, 17, "#e8f5e9");
  return hits;
}

function drawMiniTrack(ctx, track, x, y, w, h, district) {
  if (!track) return;
  const b = bounds(track);
  const s = Math.min((w - 10) / (b.maxX - b.minX), (h - 10) / (b.maxY - b.minY));
  const px = (v) => x + w / 2 + (v - (b.minX + b.maxX) / 2) * s;
  const py = (v) => y + h / 2 + (v - (b.minY + b.maxY) / 2) * s;
  ctx.fillStyle = SKIES[district.sky].ground; rr(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = SURFACES[district.surface].road; ctx.lineWidth = 9; ctx.lineJoin = "round"; ctx.beginPath();
  track.samples.forEach((p, i) => i === 0 ? ctx.moveTo(px(p.x), py(p.y)) : ctx.lineTo(px(p.x), py(p.y)));
  ctx.closePath(); ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = "#e2483d";
  ctx.beginPath(); ctx.arc(px(track.samples[0].x), py(track.samples[0].y), 4, 0, TAU); ctx.fill();
}

export function drawResults(ctx, game) {
  drawWorld(ctx, game);
  ctx.fillStyle = "rgba(20,14,6,0.55)"; ctx.fillRect(0, 0, W, H);
  const sorted = game.standings;
  const player = race0(game);
  text(ctx, player.position === 1 ? "🏆 YOU WIN THE MARKET!" : `FINISH — ${ordinal(player.position)} of ${sorted.length}`,
    W / 2, 62, 48, "#ffe066");
  text(ctx, `${game.track.district.name} · ${SURFACES[game.track.district.surface].name} · best lap ${player.bestLap ? fmtTime(player.bestLap) : "—"} · 📦 × ${player.parcels}`,
    W / 2, 104, 20, "#ffd9a0");
  // Podium top 3.
  const podium = [sorted[1], sorted[0], sorted[2]];
  const heights = [86, 128, 64];
  podium.forEach((k, i) => {
    if (!k) return;
    const x = W / 2 + (i - 1) * 190, base = 392, h = heights[i];
    ctx.fillStyle = ["#c0c0c0", "#f2c14e", "#cd7f32"][i];
    rr(ctx, x - 78, base - h, 156, h, 10); ctx.fill();
    text(ctx, `${i === 1 ? 1 : i === 0 ? 2 : 3}`, x, base - h / 2, 44, "#33241a");
    // Kart + driver above the step.
    ctx.save(); ctx.translate(x, base - h - 34); ctx.scale(1.5, 1.5);
    ctx.fillStyle = "#22252a";
    for (const [wx, wy] of [[13, -15], [13, 15], [-13, -16], [-13, 16]]) { rr(ctx, wx - 7, wy - 5, 14, 10, 4); ctx.fill(); }
    ctx.fillStyle = k.racer.kart; rr(ctx, -20, -14, 42, 28, 10); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.85)"; rr(ctx, 8, -9, 13, 18, 6); ctx.fill();
    ctx.fillStyle = k.racer.suit; ctx.beginPath(); ctx.arc(-6, 0, 9.5, 0, TAU); ctx.fill();
    ctx.fillStyle = "rgba(20,30,50,0.9)"; rr(ctx, -2, -7, 7, 14, 3); ctx.fill();
    ctx.restore();
    text(ctx, `${MEDALS[k.position - 1]?.icon || ""} ${k.isPlayer ? "YOU" : k.racer.name}`, x, base - h - 84, 24, "#fff");
  });
  // Full table 4th..16th in two columns + points.
  ctx.fillStyle = "rgba(24,20,12,0.72)"; rr(ctx, W / 2 - 430, 420, 860, 196, 16); ctx.fill();
  sorted.forEach((k, i) => {
    const col = i < 8 ? 0 : 1, row = i % 8;
    const x = W / 2 - 400 + col * 430, y = 446 + row * 22;
    ctx.fillStyle = k.racer.kart; rr(ctx, x, y - 7, 14, 14, 4); ctx.fill();
    text(ctx, `${i + 1}. ${k.isPlayer ? "YOU" : k.racer.name}`, x + 24, y, 16, k.isPlayer ? "#ffe066" : "#fff", "left", k.isPlayer ? 800 : 600);
    text(ctx, k.finished ? fmtTime(k.finishTime) : "racing…", x + 250, y, 15, "#ffd9a0", "left", 600);
    text(ctx, `+${POINTS[i]} pts`, x + 340, y, 15, "#7bf1a8", "left", 700);
  });
  const cupNote = game.cup ? `Cup race ${game.cup.raceIndex + 1}/4 · your cup points ${game.cup.points[0]}` : "Single race";
  text(ctx, cupNote, W / 2, 640, 19, "#e8f5e9");
  button(ctx, W / 2 - 350, 656, 320, 52, game.cup && game.cup.raceIndex < 3 ? "▶ Next cup race" : "▶ Race again", "#e2483d");
  button(ctx, W / 2 + 30, 656, 320, 52, "🗺️ Districts", "#2a9d8f");
  return [
    { x: W / 2 - 350, y: 656, w: 320, h: 52, action: "again" },
    { x: W / 2 + 30, y: 656, w: 320, h: 52, action: "select" },
  ];
}
function race0(game) { return game.race.karts[0]; }

export function drawCountdown(ctx, game) {
  const t = game.countdown;
  const label = t > 0.4 ? String(Math.ceil(t - 0.4)) : "GO!";
  text(ctx, game.track.district.name.toUpperCase(), W / 2, 120, 44, "#ffe066");
  text(ctx, `${CUPS[game.track.district.cup].icon} ${CUPS[game.track.district.cup].name} · ${SURFACES[game.track.district.surface].name} · ${SKIES[game.track.district.sky].name} · 3 laps · 16 racers`,
    W / 2, 162, 22, "#fff");
  // Start lights.
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = t <= 0.4 ? "#2ecc71" : (4 - Math.ceil(t - 0.4)) > i ? "#e2483d" : "rgba(0,0,0,0.55)";
    ctx.beginPath(); ctx.arc(W / 2 + (i - 1) * 74, 240, 27, 0, TAU); ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = "#fff7e0"; ctx.stroke();
  }
  text(ctx, label, W / 2, 330, 92, t <= 0.4 ? "#2ecc71" : "#ffffff");
}
