// main.js — the game loop and the wiring between input, world and render.
// One requestAnimationFrame loop, delta-time clamped so a slow frame never
// teleports anything. In ?shot= mode the loop never runs: the staged scene
// is drawn once and frozen, so a screenshot is the same picture every time.
import { CONFIG } from './config.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { createWorld, startGame, updateWorld, fireNova } from './world.js';
import { drawWorld } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = new Input(canvas);
const sfx = new SoundBank();
const world = createWorld();

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');

// Test handle for the playtest bot: the same probe a player would read
// from the screen, as numbers. Nothing here changes the game.
window.__lumenkeeper = {
  world,
  probe() {
    return {
      state: world.mode,
      score: world.score,
      wave: world.wave,
      flames: world.flames,
      nova: world.nova,
      moths: world.moths.length,
      queued: world.spawnQueue.length,
      bullets: world.bullets.length,
      embers: world.embers.length,
      kills: world.kills,
      combo: world.combo,
      playerX: world.player.x,
      playerY: world.player.y,
      finalScore: world.finalScore,
    };
  },
};

function beginFromTitle() {
  sfx.ensure();
  startGame(world);
  if (sfx.ctx) sfx.wave();
}

function restartFromGameOver() {
  sfx.ensure();
  startGame(world);
}

canvas.addEventListener('mousedown', () => {
  sfx.ensure();
  if (world.mode === 'title') beginFromTitle();
});
window.addEventListener('keydown', (e) => {
  if (e.code === 'Enter' || e.code === 'Space') {
    if (world.mode === 'title') beginFromTitle();
    else if (world.mode === 'gameover') restartFromGameOver();
  }
});

if (shotName && stageShot(world, shotName)) {
  // Staged screenshot: draw once, frozen. No loop, no audio, no input.
  drawWorld(ctx, world);
} else {
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (input.anyGesture) sfx.ensure();

    // Edge-triggered keys, consumed once per press.
    if (input.consume('KeyR')) {
      if (world.mode === 'gameover' || world.mode === 'playing' || world.mode === 'paused') {
        restartFromGameOver();
      }
    }
    if (input.consume('KeyP')) {
      if (world.mode === 'playing') world.mode = 'paused';
      else if (world.mode === 'paused') world.mode = 'playing';
    }
    if (input.consume('KeyM')) {
      world.muted = sfx.toggleMute();
    }
    if (input.consume('KeyE')) {
      if (world.mode === 'playing' && fireNova(world) && sfx.ctx) sfx.nova();
    }
    if (world.mode === 'title' && input.consume('Enter')) beginFromTitle();
    if (world.mode === 'gameover' && input.consume('Enter')) restartFromGameOver();

    updateWorld(world, input, dt, sfx.ctx ? sfx : null);
    drawWorld(ctx, world);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
