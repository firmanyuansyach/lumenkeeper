// shots.js — staged scenes for the screenshots, driven by ?shot=.
// Each scene is a fixed, seeded slice of real play: the same code path
// the player meets, with the numbers set so the picture reads at a
// glance — score up top, flames in the corner, wave number, and (for
// the end scene) the final score. Nothing here is faked art: every moth,
// ember and bullet is a live entity the game itself drew.
import { CONFIG, createRng } from './config.js';
import { createMoth } from './enemies.js';
import { waveSpec } from './config.js';

function scatterMoths(world, types, count, seed, minR, maxR) {
  const rng = createRng(seed);
  const spec = waveSpec(world.wave);
  for (let i = 0; i < count; i++) {
    const type = types[i % types.length];
    const a = rng() * Math.PI * 2;
    const r = minR + rng() * (maxR - minR);
    // Keep staged moths inside the playfield, clear of the HUD bar.
    const x = Math.min(1240, Math.max(40, CONFIG.beacon.x + Math.cos(a) * r));
    const y = Math.min(690, Math.max(110, CONFIG.beacon.y + Math.sin(a) * r));
    const m = createMoth(type, spec, rng, x, y);
    m.wobble = rng() * Math.PI * 2;
    world.moths.push(m);
  }
}

function scatterEmbers(world, count, seed) {
  const rng = createRng(seed);
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2;
    const r = 130 + rng() * 320;
    world.embers.push({
      x: Math.min(1240, Math.max(40, CONFIG.beacon.x + Math.cos(a) * r)),
      y: Math.min(690, Math.max(110, CONFIG.beacon.y + Math.sin(a) * r)),
      vx: 0, vy: 0,
      life: 5,
      value: 0,
      pulse: rng() * Math.PI * 2,
    });
  }
}

function scatterBullets(world, count, seed) {
  const rng = createRng(seed);
  for (let i = 0; i < count; i++) {
    const a = -Math.PI / 2 + (rng() - 0.5) * 1.6;
    const d = 60 + rng() * 260;
    world.bullets.push({
      x: world.player.x + Math.cos(a) * d,
      y: world.player.y + Math.sin(a) * d,
      vx: Math.cos(a) * CONFIG.player.bulletSpeed,
      vy: Math.sin(a) * CONFIG.player.bulletSpeed,
      life: 0.8,
    });
  }
}

// Stage one named scene into a live world. Returns true when the name
// is known. The caller freezes the scene (no simulation step) so the
// screenshot is the same picture every time.
export function stageShot(world, name) {
  world.time = 12.0;
  world.bannerTimer = 0;
  world.causeTimer = 0;
  if (name === 'start') {
    world.mode = 'title';
    world.wave = 1;
    world.score = 0;
    world.flames = 3;
    world.nova = 0;
    scatterMoths(world, ['moth', 'weaver'], 5, 11, 220, 420);
    return true;
  }
  if (name === 'play') {
    world.mode = 'playing';
    world.wave = 3;
    world.score = 4850;
    world.combo = 3;
    world.comboTimer = 2.1;
    world.bestCombo = 3;
    world.flames = 3;
    world.nova = 62;
    world.kills = 41;
    world.player.x = 620;
    world.player.y = 540;
    world.player.angle = -Math.PI / 2;
    scatterMoths(world, ['moth', 'dart', 'weaver'], 14, 22, 150, 430);
    scatterEmbers(world, 7, 33);
    scatterBullets(world, 6, 44);
    world.popups.push({ x: 700, y: 300, text: '+300', color: '#ffe9a8', life: 1.0 });
    world.popups.push({ x: 480, y: 420, text: '+100 RISK!', color: '#7df9ff', life: 1.0 });
    world.spawnQueue = ['moth', 'dart', 'moth'];
    return true;
  }
  if (name === 'wave') {
    world.mode = 'playing';
    world.wave = 5;
    world.score = 12400;
    world.combo = 5;
    world.comboTimer = 2.6;
    world.bestCombo = 5;
    world.flames = 2;
    world.nova = 100;
    world.kills = 88;
    world.player.x = 700;
    world.player.y = 500;
    world.player.angle = -0.9;
    world.banner = 'WAVE 05';
    world.bannerTimer = 1.6;
    scatterMoths(world, ['brute', 'splitter', 'dart', 'weaver', 'moth'], 18, 55, 130, 440);
    scatterEmbers(world, 9, 66);
    scatterBullets(world, 9, 77);
    world.popups.push({ x: 640, y: 280, text: '+2000', color: '#ffe9a8', life: 1.0 });
    world.spawnQueue = ['brute', 'splitter', 'dart', 'moth'];
    return true;
  }
  if (name === 'end') {
    world.mode = 'gameover';
    world.wave = 7;
    world.score = 18750;
    world.finalScore = 18750;
    world.finalWave = 7;
    world.kills = 96;
    world.bestCombo = 4;
    world.flames = 0;
    world.nova = 40;
    world.hiScore = 18750;
    scatterMoths(world, ['moth', 'dart'], 6, 88, 240, 430);
    scatterEmbers(world, 4, 99);
    return true;
  }
  return false;
}
