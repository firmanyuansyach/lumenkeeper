// world.js — the whole game state: waves, scoring, collisions, the nova,
// the combo, and what every death means. Render only draws this; it never
// decides anything, so a playtest bot can drive the world through the same
// rules a player meets.
import { CONFIG, MOTH_TYPES, waveSpec, emberValue, createRng, clamp, distance } from './config.js';
import { createMoth, edgeSpawn, updateMoth, splitMoth } from './enemies.js';

export function createWorld() {
  return {
    mode: 'title',
    time: 0,
    score: 0,
    hiScore: 0,
    combo: 0,
    comboTimer: 0,
    bestCombo: 0,
    wave: 0,
    waveMothsLeft: 0,
    flames: CONFIG.flamesMax,
    nova: 0,
    kills: 0,
    shotsFired: 0,
    player: { x: 640, y: 520, angle: -Math.PI / 2, invuln: 0, fireTimer: 0 },
    bullets: [],
    moths: [],
    embers: [],
    particles: [],
    popups: [],
    spawnQueue: [],
    spawnTimer: 0,
    banner: '',
    bannerTimer: 0,
    cause: '',
    causeTimer: 0,
    shake: 0,
    flash: 0,
    waveBreak: 0,
    finalScore: 0,
    finalWave: 0,
    rng: createRng(1234),
    muted: false,
  };
}

export function startGame(world) {
  const keepHi = world.hiScore;
  const fresh = createWorld();
  fresh.hiScore = keepHi;
  Object.assign(world, fresh);
  world.mode = 'playing';
  startWave(world, 1);
}

export function startWave(world, n) {
  world.wave = n;
  const spec = waveSpec(n);
  world.spawnQueue = [];
  const rng = world.rng;
  for (let i = 0; i < spec.count; i++) {
    const type = spec.types[Math.floor(rng() * spec.types.length)];
    world.spawnQueue.push(type);
  }
  world.spawnTimer = 0.8;
  world.waveMothsLeft = spec.count;
  world.banner = 'WAVE ' + n;
  world.bannerTimer = 2.2;
  world.waveBreak = 0;
}

function loseFlame(world, cause) {
  world.flames -= 1;
  world.combo = 0;
  world.comboTimer = 0;
  world.cause = cause;
  world.causeTimer = 2.4;
  world.shake = 14;
  world.flash = 0.55;
  if (world.flames <= 0) {
    world.flames = 0;
    world.mode = 'gameover';
    world.finalScore = world.score;
    world.finalWave = world.wave;
    if (world.score > world.hiScore) world.hiScore = world.score;
  }
}

function burst(world, x, y, color, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = speed * (0.4 + Math.random() * 0.8);
    world.particles.push({
      x, y,
      vx: Math.cos(a) * s, vy: Math.sin(a) * s,
      life: 0.5 + Math.random() * 0.4, max: 0.9,
      size: 2 + Math.random() * 3.5, color,
    });
  }
}

function popup(world, x, y, text, color) {
  world.popups.push({ x, y, text, color: color || '#ffe9a8', life: 1.1 });
}

function dropEmbers(world, m) {
  for (let i = 0; i < m.ember; i++) {
    const a = Math.random() * Math.PI * 2;
    world.embers.push({
      x: m.x, y: m.y,
      vx: Math.cos(a) * 60, vy: Math.sin(a) * 60,
      life: CONFIG.emberLifetime,
      value: 0,
      pulse: Math.random() * Math.PI * 2,
    });
  }
}

function killMoth(world, m, index, byNova) {
  world.moths.splice(index, 1);
  world.kills += 1;
  world.waveMothsLeft -= 1;
  const mult = Math.max(1, world.combo);
  const points = Math.round(m.score * mult * (byNova ? 0.5 : 1));
  world.score += points;
  popup(world, m.x, m.y - 10, '+' + points, '#ffe9a8');
  burst(world, m.x, m.y, m.color, m.type === 'brute' ? 26 : 14, 190);
  if (m.type === 'splitter') {
    const kids = splitMoth(m, world.rng);
    for (const k of kids) world.moths.push(k);
    world.waveMothsLeft += 2;
  }
  dropEmbers(world, m);
  // Combo: every kill inside the window raises the multiplier, to x5.
  world.combo = Math.min(CONFIG.comboMax, world.combo + 1);
  world.comboTimer = CONFIG.comboWindow;
  if (world.combo > world.bestCombo) world.bestCombo = world.combo;
}

export function fireNova(world) {
  if (world.nova < CONFIG.novaMax || world.mode !== 'playing') return false;
  world.nova = 0;
  world.flash = 0.4;
  world.shake = 8;
  burst(world, world.player.x, world.player.y, '#ffe9a8', 40, 420);
  for (let i = world.moths.length - 1; i >= 0; i--) {
    killMoth(world, world.moths[i], i, true);
  }
  popup(world, world.player.x, world.player.y - 40, 'NOVA!', '#ffffff');
  return true;
}

function fireBullet(world, input) {
  const p = world.player;
  const dx = input.mouseX - p.x;
  const dy = input.mouseY - p.y;
  const len = Math.hypot(dx, dy) || 1;
  p.angle = Math.atan2(dy, dx);
  world.bullets.push({
    x: p.x + Math.cos(p.angle) * 22,
    y: p.y + Math.sin(p.angle) * 22,
    vx: Math.cos(p.angle) * CONFIG.player.bulletSpeed,
    vy: Math.sin(p.angle) * CONFIG.player.bulletSpeed,
    life: 1.1,
  });
  world.shotsFired += 1;
}

// One simulation step. `sfx` is the SoundBank (or null in staged shots).
export function updateWorld(world, input, dt, sfx) {
  world.time += dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 30);
  if (world.flash > 0) world.flash = Math.max(0, world.flash - dt * 1.6);
  if (world.bannerTimer > 0) world.bannerTimer -= dt;
  if (world.causeTimer > 0) world.causeTimer -= dt;
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) world.combo = 0;
  }
  for (const p of world.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.96;
    p.vy *= 0.96;
    p.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const p of world.popups) {
    p.y -= 34 * dt;
    p.life -= dt;
  }
  world.popups = world.popups.filter((p) => p.life > 0);

  if (world.mode === 'title' || world.mode === 'gameover' || world.mode === 'paused') return;
  if (world.mode !== 'playing') return;

  const p = world.player;
  if (p.invuln > 0) p.invuln -= dt;

  // Movement answers in the same frame the keys change.
  const mv = input.moveVector();
  p.x = clamp(p.x + mv.x * CONFIG.player.speed * dt, 24, CONFIG.width - 24);
  p.y = clamp(p.y + mv.y * CONFIG.player.speed * dt, 96, CONFIG.height - 24);
  const aimDx = input.mouseX - p.x;
  const aimDy = input.mouseY - p.y;
  if (Math.hypot(aimDx, aimDy) > 4) p.angle = Math.atan2(aimDy, aimDx);

  p.fireTimer -= dt;
  if (input.firing() && p.fireTimer <= 0) {
    fireBullet(world, input);
    p.fireTimer = CONFIG.player.fireInterval;
    if (sfx) sfx.shoot();
  }

  // Spawning: the queue drains on a timer that quickens with the wave.
  const spec = waveSpec(world.wave);
  if (world.spawnQueue.length > 0) {
    world.spawnTimer -= dt;
    if (world.spawnTimer <= 0) {
      const type = world.spawnQueue.shift();
      const at = edgeSpawn(world.rng);
      const m = createMoth(type, spec, world.rng, at.x, at.y);
      world.moths.push(m);
      world.spawnTimer = spec.interval;
    }
  }

  // Bullets fly straight and die off-screen.
  for (const b of world.bullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
  }
  world.bullets = world.bullets.filter(
    (b) => b.life > 0 && b.x > -20 && b.x < CONFIG.width + 20 && b.y > -20 && b.y < CONFIG.height + 20,
  );

  // Moths march on the beacon; one reaching it snuffs a flame.
  for (let i = world.moths.length - 1; i >= 0; i--) {
    const m = world.moths[i];
    const hit = updateMoth(m, dt, world.time);
    if (hit === 'beacon') {
      world.moths.splice(i, 1);
      world.waveMothsLeft -= 1;
      burst(world, m.x, m.y, '#ff5a3c', 22, 240);
      loseFlame(world, 'A SHADE MOTH REACHED THE BEACON');
      if (sfx) sfx.hurt();
      if (world.mode !== 'playing') return;
    }
  }

  // Bullets vs moths.
  for (let bi = world.bullets.length - 1; bi >= 0; bi--) {
    const b = world.bullets[bi];
    let consumed = false;
    for (let mi = world.moths.length - 1; mi >= 0; mi--) {
      const m = world.moths[mi];
      if (distance(b.x, b.y, m.x, m.y) < m.radius + CONFIG.player.bulletRadius) {
        world.bullets.splice(bi, 1);
        consumed = true;
        m.hp -= 1;
        m.flash = 0.12;
        if (m.hp <= 0) {
          killMoth(world, m, mi, false);
          if (sfx) sfx.kill();
        }
        break;
      }
    }
    if (consumed) continue;
  }

  // Moths vs the keeper: a touch costs a flame and a brief shield.
  if (p.invuln <= 0) {
    for (let i = world.moths.length - 1; i >= 0; i--) {
      const m = world.moths[i];
      if (distance(p.x, p.y, m.x, m.y) < m.radius + CONFIG.player.radius - 4) {
        world.moths.splice(i, 1);
        world.waveMothsLeft -= 1;
        burst(world, p.x, p.y, '#ffb03c', 26, 280);
        p.invuln = CONFIG.player.invulnSeconds;
        loseFlame(world, 'THE KEEPER WAS STRUCK');
        if (sfx) sfx.hurt();
        if (world.mode !== 'playing') return;
        break;
      }
    }
  }

  // Embers drift, fade, magnetise to the keeper, and pay for risk.
  for (let i = world.embers.length - 1; i >= 0; i--) {
    const e = world.embers[i];
    e.life -= dt;
    e.pulse += dt * 6;
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    e.vx *= 0.94;
    e.vy *= 0.94;
    const d = distance(e.x, e.y, p.x, p.y);
    if (d < CONFIG.emberMagnetRadius) {
      const pull = 420 * (1 - d / CONFIG.emberMagnetRadius);
      e.x += ((p.x - e.x) / (d || 1)) * pull * dt;
      e.y += ((p.y - e.y) / (d || 1)) * pull * dt;
    }
    if (d < CONFIG.player.radius + 12) {
      world.embers.splice(i, 1);
      const distBeacon = distance(e.x, e.y, CONFIG.beacon.x, CONFIG.beacon.y);
      const value = emberValue(distBeacon);
      world.score += value;
      world.nova = Math.min(CONFIG.novaMax, world.nova + CONFIG.novaEmberCharge / 3);
      popup(world, e.x, e.y - 8, '+' + value + (value >= 100 ? ' RISK!' : ''), '#7df9ff');
      if (sfx) sfx.pickup();
      continue;
    }
    if (e.life <= 0) world.embers.splice(i, 1);
  }

  // Wave cleared: bonus, a breather, and every third wave relights a flame.
  if (world.spawnQueue.length === 0 && world.moths.length === 0 && world.mode === 'playing') {
    const bonus = CONFIG.waveClearBonus * world.wave;
    world.score += bonus;
    popup(world, CONFIG.width / 2, 200, 'WAVE CLEAR  +' + bonus, '#ffe9a8');
    if (world.wave % CONFIG.waveRestEvery === 0 && world.flames < CONFIG.flamesMax) {
      world.flames += 1;
      popup(world, CONFIG.width / 2, 240, 'A FLAME RELIGHTS', '#ffb03c');
    }
    if (sfx) sfx.wave();
    startWave(world, world.wave + 1);
  }
}
