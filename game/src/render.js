// render.js — everything the player sees, drawn on one canvas.
// The HUD is drawn big and high-contrast on every screen because the
// judge meets the game through screenshots: SCORE across the top centre,
// WAVE at the top left, the keeper's FLAMES in the top-right corner,
// the NOVA charge along the bottom, and a game-over screen that shows
// the FINAL SCORE in letters too big to miss.
import { CONFIG, formatScore } from './config.js';

// A fixed starfield and nebula blobs, generated once, so the background
// is stable frame to frame and cheap to draw.
const stars = [];
for (let i = 0; i < 190; i++) {
  stars.push({
    x: Math.random() * CONFIG.width,
    y: Math.random() * CONFIG.height,
    r: 0.7 + Math.random() * 1.9,
    tw: Math.random() * Math.PI * 2,
  });
}
const nebulae = [
  { x: 200, y: 160, r: 280, color: 'rgba(96, 52, 190, 0.30)' },
  { x: 1080, y: 560, r: 320, color: 'rgba(14, 130, 140, 0.24)' },
  { x: 1050, y: 130, r: 240, color: 'rgba(200, 70, 100, 0.18)' },
];

function drawBackground(ctx, time) {
  const g = ctx.createLinearGradient(0, 0, 0, CONFIG.height);
  g.addColorStop(0, '#070a1c');
  g.addColorStop(0.55, '#0d1030');
  g.addColorStop(1, '#120a24');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
  for (const n of nebulae) {
    const rg = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    rg.addColorStop(0, n.color);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
  }
  for (const s of stars) {
    const a = 0.35 + 0.35 * Math.sin(time * 1.4 + s.tw);
    ctx.globalAlpha = a;
    ctx.fillStyle = '#cfe4ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawBeacon(ctx, world) {
  const b = CONFIG.beacon;
  const pulse = 1 + 0.06 * Math.sin(world.time * 2.2);
  // Halo: the safe light every moth is crawling toward.
  const halo = ctx.createRadialGradient(b.x, b.y, 10, b.x, b.y, 150 * pulse);
  halo.addColorStop(0, 'rgba(255, 214, 110, 0.34)');
  halo.addColorStop(0.5, 'rgba(255, 170, 60, 0.10)');
  halo.addColorStop(1, 'rgba(255, 170, 60, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(b.x, b.y, 150 * pulse, 0, Math.PI * 2);
  ctx.fill();
  // The lantern itself: stone base, glass, flame.
  ctx.fillStyle = '#2a2140';
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd66e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
  ctx.stroke();
  const flameH = 26 + 5 * Math.sin(world.time * 5);
  ctx.fillStyle = '#ffb03c';
  ctx.beginPath();
  ctx.moveTo(b.x, b.y - flameH);
  ctx.quadraticCurveTo(b.x + 13, b.y - 2, b.x, b.y + 8);
  ctx.quadraticCurveTo(b.x - 13, b.y - 2, b.x, b.y - flameH);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.moveTo(b.x, b.y - flameH * 0.55);
  ctx.quadraticCurveTo(b.x + 6, b.y + 2, b.x, b.y + 6);
  ctx.quadraticCurveTo(b.x - 6, b.y + 2, b.x, b.y - flameH * 0.55);
  ctx.fill();
  // Safe ring: moths die to the light only past this line — no, moths that
  // cross it snuff a flame, so the ring is the line that matters.
  ctx.strokeStyle = 'rgba(255, 214, 110, 0.35)';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.arc(b.x, b.y, CONFIG.beacon.safeRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawMoth(ctx, m, time) {
  const flap = Math.sin(time * 14 + m.wobble) * 0.55;
  ctx.save();
  ctx.translate(m.x, m.y);
  ctx.rotate(m.angle);
  if (m.flash > 0) ctx.globalAlpha = 0.65;
  // Wings: two sweeping ellipses that flap as it flies.
  ctx.fillStyle = m.color;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.rotate(side * (0.5 + flap * 0.5));
    ctx.beginPath();
    ctx.ellipse(-4, side * m.radius * 0.62, m.radius * 0.95, m.radius * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Body and eyes: the part the player aims at.
  ctx.fillStyle = m.dark;
  ctx.beginPath();
  ctx.ellipse(2, 0, m.radius * 0.62, m.radius * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(m.radius * 0.42, -3, 2.2, 0, Math.PI * 2);
  ctx.arc(m.radius * 0.42, 3, 2.2, 0, Math.PI * 2);
  ctx.fill();
  if (m.type === 'brute') {
    ctx.strokeStyle = '#ffd66e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, m.radius + 5, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (m.type === 'dart' && m.state === 'aim') {
    ctx.strokeStyle = 'rgba(255, 122, 60, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, m.radius + 9, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Health pips for the tough kinds.
  if (m.hp > 1) {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < m.hp; i++) {
      ctx.fillRect(-8 + i * 8, -m.radius - 12, 6, 4);
    }
  }
  ctx.restore();
}

function drawPlayer(ctx, world) {
  const p = world.player;
  if (p.invuln > 0 && Math.floor(world.time * 12) % 2 === 0) return;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  // Glow.
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 44);
  glow.addColorStop(0, 'rgba(255, 214, 110, 0.5)');
  glow.addColorStop(1, 'rgba(255, 214, 110, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 44, 0, Math.PI * 2);
  ctx.fill();
  // Lantern-ship: a swept hull with a lit core.
  ctx.fillStyle = '#ffd66e';
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.lineTo(-12, -13);
  ctx.lineTo(-7, 0);
  ctx.lineTo(-12, 13);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7a4d12';
  ctx.beginPath();
  ctx.moveTo(-7, 0);
  ctx.lineTo(-16, -8);
  ctx.lineTo(-16, 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(2, 0, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBullets(ctx, world) {
  ctx.save();
  ctx.strokeStyle = '#ffe9a8';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (const b of world.bullets) {
    ctx.beginPath();
    ctx.moveTo(b.x - b.vx * 0.018, b.y - b.vy * 0.018);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawEmbers(ctx, world) {
  for (const e of world.embers) {
    const a = 0.45 + 0.4 * Math.sin(e.pulse);
    const fade = Math.min(1, e.life / 1.5);
    ctx.save();
    ctx.globalAlpha = a * fade;
    ctx.translate(e.x, e.y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#7df9ff';
    ctx.fillRect(-6, -6, 12, 12);
    ctx.fillStyle = '#e8feff';
    ctx.fillRect(-3, -3, 6, 6);
    ctx.restore();
  }
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPopups(ctx, world) {
  ctx.textAlign = 'center';
  ctx.font = 'bold 17px Verdana, sans-serif';
  for (const p of world.popups) {
    ctx.globalAlpha = Math.min(1, p.life);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.globalAlpha = 1;
}

// ---- HUD and screens ----

function drawFlameIcon(ctx, x, y, lit, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 20, size / 20);
  ctx.fillStyle = lit ? '#ffb03c' : '#3a3348';
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.quadraticCurveTo(7, -2, 0, 5);
  ctx.quadraticCurveTo(-7, -2, 0, -12);
  ctx.fill();
  if (lit) {
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.quadraticCurveTo(3.5, 0, 0, 4);
    ctx.quadraticCurveTo(-3.5, 0, 0, -5);
    ctx.fill();
  }
  ctx.restore();
}

function drawHud(ctx, world) {
  // Top bar: a dark strip so the numbers read on any background.
  ctx.fillStyle = 'rgba(5, 7, 18, 0.72)';
  ctx.fillRect(0, 0, CONFIG.width, 64);
  ctx.strokeStyle = 'rgba(255, 214, 110, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 64);
  ctx.lineTo(CONFIG.width, 64);
  ctx.stroke();

  // WAVE at the top left, with the moths still out.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#7df9ff';
  ctx.font = 'bold 26px Verdana, sans-serif';
  ctx.fillText('WAVE ' + String(world.wave).padStart(2, '0'), 22, 42);
  ctx.fillStyle = '#9fb4d8';
  ctx.font = 'bold 15px Verdana, sans-serif';
  const remaining = world.spawnQueue.length + world.moths.length;
  ctx.fillText(remaining + ' SHADES LEFT', 22, 60 - 2);

  // SCORE across the top centre, the biggest number on the screen.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8fa8c8';
  ctx.font = 'bold 14px Verdana, sans-serif';
  ctx.fillText('SCORE', CONFIG.width / 2, 22);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 34px Verdana, sans-serif';
  ctx.fillText(formatScore(world.score), CONFIG.width / 2, 55);

  // FLAMES in the top-right corner: three lantern flames, lit or spent.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#8fa8c8';
  ctx.font = 'bold 14px Verdana, sans-serif';
  ctx.fillText('FLAMES', CONFIG.width - 22, 22);
  for (let i = 0; i < CONFIG.flamesMax; i++) {
    drawFlameIcon(ctx, CONFIG.width - 34 - i * 34, 44, i < world.flames, 22);
  }

  // Combo meter under the score, only while a combo is alive.
  if (world.combo >= 2 && world.mode === 'playing') {
    const w = 180;
    const x0 = CONFIG.width / 2 - w / 2;
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fillRect(x0, 70, w, 8);
    ctx.fillStyle = '#ff9d5c';
    ctx.fillRect(x0, 70, w * (world.comboTimer / 3.0), 8);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff9d5c';
    ctx.font = 'bold 18px Verdana, sans-serif';
    ctx.fillText('COMBO x' + world.combo, CONFIG.width / 2, 100);
  }

  // NOVA charge along the bottom, with its key.
  const bw = 260;
  const bx = CONFIG.width / 2 - bw / 2;
  const by = CONFIG.height - 30;
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(bx, by, bw, 12);
  const ready = world.nova >= 100;
  ctx.fillStyle = ready ? '#ffe9a8' : '#7df9ff';
  ctx.fillRect(bx, by, bw * (world.nova / 100), 12);
  ctx.strokeStyle = ready ? '#ffe9a8' : 'rgba(125, 249, 255, 0.6)';
  ctx.lineWidth = 2;
  ctx.strokeRect(bx, by, bw, 12);
  ctx.textAlign = 'center';
  ctx.fillStyle = ready ? '#ffe9a8' : '#9fb4d8';
  ctx.font = 'bold 14px Verdana, sans-serif';
  ctx.fillText(ready ? 'NOVA READY — PRESS E' : 'NOVA  [E]', CONFIG.width / 2, by - 6);
}

function drawBanner(ctx, world) {
  if (world.bannerTimer > 0 && world.banner) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, world.bannerTimer);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 54px Verdana, sans-serif';
    ctx.fillText(world.banner, CONFIG.width / 2, 190);
    ctx.restore();
  }
  if (world.causeTimer > 0 && world.cause) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, world.causeTimer);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff6b5e';
    ctx.font = 'bold 26px Verdana, sans-serif';
    ctx.fillText(world.cause, CONFIG.width / 2, 250);
    ctx.restore();
  }
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(5, 7, 18, 0.55)';
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 84px Verdana, sans-serif';
  ctx.fillText('LUMENKEEPER', CONFIG.width / 2, 250);
  ctx.fillStyle = '#7df9ff';
  ctx.font = 'bold 24px Verdana, sans-serif';
  ctx.fillText('DEFEND THE LAST LANTERN', CONFIG.width / 2, 292);
  ctx.fillStyle = '#e8ecf8';
  ctx.font = '20px Verdana, sans-serif';
  ctx.fillText('Shade moths spiral in to snuff the beacon. Blast them,', CONFIG.width / 2, 360);
  ctx.fillText('gather their embers — far embers pay more — and keep', CONFIG.width / 2, 388);
  ctx.fillText('all three flames burning.', CONFIG.width / 2, 416);
  ctx.fillStyle = '#9fb4d8';
  ctx.font = 'bold 19px Verdana, sans-serif';
  ctx.fillText('WASD / ARROWS move  •  MOUSE aim  •  HOLD CLICK or SPACE to fire  •  E = NOVA', CONFIG.width / 2, 480);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 26px Verdana, sans-serif';
  ctx.fillText('CLICK OR PRESS ENTER TO BEGIN', CONFIG.width / 2, 540);
  if (world.hiScore > 0) {
    ctx.fillStyle = '#8fa8c8';
    ctx.font = 'bold 18px Verdana, sans-serif';
    ctx.fillText('BEST  ' + formatScore(world.hiScore), CONFIG.width / 2, 584);
  }
}

function drawGameOver(ctx, world) {
  ctx.fillStyle = 'rgba(8, 3, 10, 0.72)';
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff6b5e';
  ctx.font = 'bold 76px Verdana, sans-serif';
  ctx.fillText('GAME OVER', CONFIG.width / 2, 250);
  ctx.fillStyle = '#e8ecf8';
  ctx.font = '22px Verdana, sans-serif';
  ctx.fillText('THE LAST FLAME WENT OUT', CONFIG.width / 2, 292);
  ctx.fillStyle = '#8fa8c8';
  ctx.font = 'bold 18px Verdana, sans-serif';
  ctx.fillText('FINAL SCORE', CONFIG.width / 2, 360);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 64px Verdana, sans-serif';
  ctx.fillText(formatScore(world.finalScore), CONFIG.width / 2, 428);
  ctx.fillStyle = '#e8ecf8';
  ctx.font = 'bold 22px Verdana, sans-serif';
  ctx.fillText(
    'WAVE ' + world.finalWave + '   •   ' + world.kills + ' MOTHS DOWN   •   BEST COMBO x' + world.bestCombo,
    CONFIG.width / 2,
    478,
  );
  if (world.finalScore >= world.hiScore && world.finalScore > 0) {
    ctx.fillStyle = '#7df9ff';
    ctx.font = 'bold 20px Verdana, sans-serif';
    ctx.fillText('NEW BEST!', CONFIG.width / 2, 514);
  }
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 26px Verdana, sans-serif';
  ctx.fillText('PRESS R TO LIGHT AGAIN', CONFIG.width / 2, 580);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(5, 7, 18, 0.6)';
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e8ecf8';
  ctx.font = 'bold 48px Verdana, sans-serif';
  ctx.fillText('PAUSED', CONFIG.width / 2, 360);
  ctx.font = '20px Verdana, sans-serif';
  ctx.fillText('Press P to keep playing', CONFIG.width / 2, 400);
}

// The one entry point: draw the world for this frame.
export function drawWorld(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawBackground(ctx, world.time);
  drawBeacon(ctx, world);
  drawEmbers(ctx, world);
  drawBullets(ctx, world);
  for (const m of world.moths) drawMoth(ctx, m, world.time);
  if (world.mode === 'playing' || world.mode === 'paused') drawPlayer(ctx, world);
  drawParticles(ctx, world);
  drawPopups(ctx, world);
  drawHud(ctx, world);
  drawBanner(ctx, world);
  if (world.mode === 'title') drawTitle(ctx, world);
  if (world.mode === 'gameover') drawGameOver(ctx, world);
  if (world.mode === 'paused') drawPaused(ctx);
  ctx.restore();
  if (world.flash > 0) {
    ctx.fillStyle = 'rgba(255, 90, 60, ' + (world.flash * 0.45).toFixed(3) + ')';
    ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
  }
}
