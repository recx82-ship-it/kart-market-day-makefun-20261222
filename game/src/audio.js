// Tiny WebAudio synth: engine hum, item chime, parcel pop, spin wobble,
// countdown beeps and a market-day marimba loop. No audio files.

let ctx = null, master = null, engineOsc = null, engineGain = null, muted = false;

export function initAudio() {
  if (ctx) return;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    engineOsc = ctx.createOscillator(); engineOsc.type = "sawtooth"; engineOsc.frequency.value = 70;
    const filter = ctx.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = 480;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engineOsc.connect(filter).connect(engineGain).connect(master);
    engineOsc.start();
  } catch { ctx = null; }
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

export function engineSound(speedRatio, boosting) {
  if (!ctx || !engineOsc) return;
  engineOsc.frequency.setTargetAtTime(65 + speedRatio * 165 + (boosting ? 40 : 0), ctx.currentTime, 0.06);
  engineGain.gain.setTargetAtTime(0.015 + speedRatio * 0.05, ctx.currentTime, 0.08);
}
export function engineStop() { if (engineGain) engineGain.gain.setTargetAtTime(0, ctx.currentTime, 0.1); }

function tone(freq, dur, type = "sine", vol = 0.16, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  count: () => tone(440, 0.16, "square", 0.12),
  go: () => { tone(880, 0.4, "square", 0.16); tone(1320, 0.4, "sine", 0.12, null, 0.05); },
  item: () => { tone(784, 0.12, "triangle", 0.18); tone(1175, 0.18, "triangle", 0.18, null, 0.09); },
  parcel: () => tone(523, 0.14, "sine", 0.2, 1046),
  boost: () => tone(300, 0.45, "sawtooth", 0.1, 900),
  spin: () => tone(700, 0.5, "square", 0.1, 140),
  bell: () => { tone(1568, 0.5, "sine", 0.2); tone(2093, 0.4, "sine", 0.12, null, 0.04); },
  lap: () => { tone(659, 0.14, "triangle", 0.18); tone(988, 0.22, "triangle", 0.18, null, 0.12); },
  fanfare: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.34, "triangle", 0.2, null, i * 0.16)),
};

// Cheerful pentatonic marimba loop, scheduled a bar at a time.
const SCALE = [523, 587, 659, 784, 880, 1046];
let nextBar = 0, barCount = 0;
export function musicTick(racing) {
  if (!ctx || !racing) return;
  if (ctx.currentTime < nextBar) return;
  nextBar = ctx.currentTime + 1.6;
  const pattern = [0, 2, 4, 2, 5, 4, 2, 1];
  pattern.forEach((step, i) => {
    const f = SCALE[(step + barCount) % SCALE.length];
    tone(f, 0.22, "triangle", 0.055, null, i * 0.2);
  });
  tone(262, 0.5, "sine", 0.07, null, 0);
  tone(330, 0.5, "sine", 0.06, null, 0.8);
  barCount++;
}
