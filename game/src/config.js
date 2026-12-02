// config.js — every tuning number for LUMENKEEPER lives here, in one place.
// The arena is a fixed 1280x720 stage; the page scales the canvas to fit.
export const CONFIG = {
  width: 1280,
  height: 720,
  beacon: { x: 640, y: 360, radius: 46, safeRadius: 78 },
  player: {
    radius: 16,
    speed: 360,
    fireInterval: 0.14,
    bulletSpeed: 760,
    bulletRadius: 5,
    invulnSeconds: 2.0,
  },
  flamesMax: 3,
  novaMax: 100,
  novaEmberCharge: 34,
  comboWindow: 3.0,
  comboMax: 5,
  emberLifetime: 6.0,
  emberMagnetRadius: 130,
  waveClearBonus: 250,
  waveRestEvery: 3,
};

// Moth types: colour, size, health, speed and score are the whole identity
// of each enemy. Nothing here copies another game: these are shade moths,
// drawn as glowing winged silhouettes that spiral toward the beacon.
export const MOTH_TYPES = {
  moth:     { color: '#b78cff', dark: '#6d3fd4', radius: 17, hp: 1, speed: 62,  score: 100, ember: 1 },
  dart:     { color: '#ff7a3c', dark: '#c23d00', radius: 14, hp: 1, speed: 150, score: 150, ember: 1 },
  weaver:   { color: '#3ce8c8', dark: '#0e8f7d', radius: 16, hp: 2, speed: 88,  score: 200, ember: 2 },
  splitter: { color: '#ff5fa2', dark: '#b3125e', radius: 20, hp: 2, speed: 70,  score: 250, ember: 2 },
  brute:    { color: '#ff3b4e', dark: '#8f0f1d', radius: 30, hp: 4, speed: 42,  score: 400, ember: 3 },
};

// What wave N throws at the keeper: how many moths, how fast they arrive,
// how fast they move, and which types are unlocked.
export function waveSpec(n) {
  const count = 6 + 3 * n;
  const interval = Math.max(0.45, 1.15 - n * 0.07);
  const speedMul = 1 + (n - 1) * 0.06;
  const types = ['moth'];
  if (n >= 2) types.push('dart');
  if (n >= 3) types.push('weaver');
  if (n >= 4) types.push('splitter');
  if (n >= 5) types.push('brute');
  return { count, interval, speedMul, types };
}

// Ember value pays for risk: an ember picked up far from the beacon, out
// where the moths are thickest, is worth four times one grabbed at home.
export function emberValue(distanceFromBeacon) {
  if (distanceFromBeacon > 340) return 100;
  if (distanceFromBeacon > 220) return 50;
  return 25;
}

// Small deterministic RNG so the ?shot= staging scenes render the same
// picture every time a screenshot is taken.
export function createRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function distance(x1, y1, x2, y2) {
  return Math.hypot(x2 - x1, y2 - y1);
}

export function formatScore(n) {
  return n.toLocaleString('en-US');
}
