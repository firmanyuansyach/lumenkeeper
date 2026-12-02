// enemies.js — the shade moths and how each kind moves.
// Every moth wants the same thing (the beacon at the centre) but each kind
// gets there differently, so the player reads the threat from its motion
// and its colour: violet drifts, orange darts, teal weaves, pink splits,
// crimson brutes bulldoze straight in.
import { CONFIG, MOTH_TYPES, createRng } from './config.js';

// Spawn a moth of `type` at the arena edge, aimed roughly at the beacon.
export function createMoth(type, wave, rng, x, y) {
  const def = MOTH_TYPES[type];
  const spec = wave;
  const angle = Math.atan2(CONFIG.beacon.y - y, CONFIG.beacon.x - x);
  return {
    type,
    x, y,
    vx: 0, vy: 0,
    angle,
    hp: def.hp,
    radius: def.radius,
    speed: def.speed * spec.speedMul * (0.9 + rng() * 0.2),
    score: def.score,
    ember: def.ember,
    color: def.color,
    dark: def.dark,
    wobble: rng() * Math.PI * 2,
    wobbleSpeed: 2 + rng() * 2,
    state: 'approach',
    stateTimer: 0,
    lungeX: 0, lungeY: 0,
    flash: 0,
    born: 0,
  };
}

// Pick a spawn point just outside one of the four edges.
export function edgeSpawn(rng) {
  const side = Math.floor(rng() * 4);
  const m = 30;
  if (side === 0) return { x: rng() * CONFIG.width, y: -m };
  if (side === 1) return { x: CONFIG.width + m, y: rng() * CONFIG.height };
  if (side === 2) return { x: rng() * CONFIG.width, y: CONFIG.height + m };
  return { x: -m, y: rng() * CONFIG.height };
}

// One movement step. Returns 'beacon' when the moth reaches the beacon,
// which is the world's cue to snuff a flame.
export function updateMoth(m, dt, time) {
  const b = CONFIG.beacon;
  const dx = b.x - m.x;
  const dy = b.y - m.y;
  const dist = Math.hypot(dx, dy) || 1;
  const nx = dx / dist;
  const ny = dy / dist;
  if (m.flash > 0) m.flash -= dt;

  if (m.type === 'dart') {
    // Dart moths stalk, telegraph with a flash, then lunge in a straight line.
    m.stateTimer -= dt;
    if (m.state === 'approach') {
      m.x += nx * m.speed * 0.55 * dt;
      m.y += ny * m.speed * 0.55 * dt;
      if (m.stateTimer <= 0) {
        m.state = 'aim';
        m.stateTimer = 0.55;
        m.flash = 0.55;
        m.lungeX = nx;
        m.lungeY = ny;
      }
    } else if (m.state === 'aim') {
      if (m.stateTimer <= 0) {
        m.state = 'lunge';
        m.stateTimer = 0.6;
      }
    } else {
      m.x += m.lungeX * m.speed * 2.6 * dt;
      m.y += m.lungeY * m.speed * 2.6 * dt;
      if (m.stateTimer <= 0) {
        m.state = 'approach';
        m.stateTimer = 1.2 + Math.random() * 0.8;
      }
    }
  } else if (m.type === 'weaver') {
    // Weavers ride a sine wave across their approach, so leading them
    // takes a beat longer than a straight shot.
    const wob = Math.sin(time * m.wobbleSpeed + m.wobble) * 0.9;
    const px = -ny;
    const py = nx;
    m.x += (nx * m.speed + px * wob * m.speed * 0.55) * dt;
    m.y += (ny * m.speed + py * wob * m.speed * 0.55) * dt;
  } else {
    // Moths, splitters and brutes spiral in with a slow wobble.
    const wob = Math.sin(time * m.wobbleSpeed + m.wobble) * 0.35;
    const px = -ny;
    const py = nx;
    m.x += (nx * m.speed + px * wob * m.speed) * dt;
    m.y += (ny * m.speed + py * wob * m.speed) * dt;
  }

  m.angle = Math.atan2(dy, dx);
  if (dist < b.radius + m.radius * 0.4) return 'beacon';
  return null;
}

// A splitter bursts into two small moths where it died.
export function splitMoth(m, rng) {
  const kids = [];
  for (let i = 0; i < 2; i++) {
    const a = rng() * Math.PI * 2;
    kids.push({
      type: 'moth',
      x: m.x + Math.cos(a) * 14,
      y: m.y + Math.sin(a) * 14,
      vx: 0, vy: 0,
      angle: a,
      hp: 1,
      radius: 13,
      speed: m.speed * 1.25,
      score: 50,
      ember: 0,
      color: MOTH_TYPES.moth.color,
      dark: MOTH_TYPES.moth.dark,
      wobble: rng() * Math.PI * 2,
      wobbleSpeed: 3,
      state: 'approach',
      stateTimer: 0,
      lungeX: 0, lungeY: 0,
      flash: 0,
      born: 0,
    });
  }
  return kids;
}

export function makeRng(seed) {
  return createRng(seed);
}
