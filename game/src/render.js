// render.js — draws the world: terrain, water sparkle, buildings, trees,
// characters, horse, boat, enemies, particles and the day/night light.

import { WORLD, TREES, ROCKS, FLOWERS, HOUSES, LAMPS, LAKE } from './world.js';

function shadow(ctx, x, y, rx, ry) {
  ctx.fillStyle = 'rgba(30,45,25,.28)';
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 6.283); ctx.fill();
}
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

export function drawTree(ctx, t, time) {
  const sway = Math.sin(time * 1.3 + t.sway) * 2.2;
  shadow(ctx, t.x + 8, t.y + 10, t.r * 1.05, t.r * 0.4);
  ctx.fillStyle = '#6b4a2c';
  ctx.fillRect(t.x - 4, t.y - 6, 8, 18);
  if (t.kind === 'palm') {
    ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(t.x, t.y + 8);
    ctx.quadraticCurveTo(t.x + 8, t.y - 26, t.x + 18 + sway, t.y - 48); ctx.stroke();
    ctx.strokeStyle = '#4a9a4f'; ctx.lineWidth = 6;
    for (let i = 0; i < 7; i++) {
      const a = -0.4 - i * 0.42;
      ctx.beginPath(); ctx.moveTo(t.x + 18 + sway, t.y - 48);
      ctx.quadraticCurveTo(t.x + 18 + Math.cos(a) * 34, t.y - 48 + Math.sin(a) * 30 - 14,
                           t.x + 18 + Math.cos(a) * 52, t.y - 48 + Math.sin(a) * 44 + 8);
      ctx.stroke();
    }
    return;
  }
  if (t.kind === 'oak') {
    const cols = ['#4e7d3a', '#5d9046', '#6da352'];
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = cols[i];
      ctx.beginPath();
      ctx.arc(t.x + sway + (i - 1) * t.r * 0.55, t.y - 26 - (i === 1 ? 14 : 0),
              t.r * (i === 1 ? 1.05 : 0.8), 0, 6.283);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,220,120,.5)';
    ctx.beginPath(); ctx.arc(t.x - t.r * 0.4 + sway, t.y - 44, t.r * 0.34, 0, 6.283); ctx.fill();
    return;
  }
  // Pine (snowy variant gets white tips).
  const greens = t.kind === 'pine-snow' ? ['#3d6b52', '#4a7d60', '#578f6e'] : ['#2f6138', '#397347', '#448554'];
  for (let i = 0; i < 3; i++) {
    const w = t.r * (1.5 - i * 0.36), top = t.y - 18 - i * 26, bot = top + 40;
    ctx.fillStyle = greens[i];
    ctx.beginPath();
    ctx.moveTo(t.x - w + sway * (i * 0.4), bot);
    ctx.lineTo(t.x + sway * (i * 0.4 + 0.3), top - 22);
    ctx.lineTo(t.x + w + sway * (i * 0.4), bot);
    ctx.closePath(); ctx.fill();
    if (t.kind === 'pine-snow') {
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      ctx.beginPath();
      ctx.moveTo(t.x - w * 0.4, top + 2); ctx.lineTo(t.x, top - 22);
      ctx.lineTo(t.x + w * 0.4, top + 2); ctx.closePath(); ctx.fill();
    }
  }
}

export function drawHouse(ctx, h, time) {
  shadow(ctx, h.x + 10, h.y + h.h / 2 + 8, h.w * 0.62, 16);
  ctx.fillStyle = '#f2e4c8'; rr(ctx, h.x - h.w / 2, h.y - h.h / 2, h.w, h.h, 6); ctx.fill();
  ctx.strokeStyle = '#c9b18a'; ctx.lineWidth = 3; ctx.stroke();
  // Roof with ridge and chimney smoke.
  ctx.fillStyle = h.roof;
  ctx.beginPath();
  ctx.moveTo(h.x - h.w / 2 - 14, h.y - h.h / 2 + 8);
  ctx.lineTo(h.x, h.y - h.h / 2 - 52);
  ctx.lineTo(h.x + h.w / 2 + 14, h.y - h.h / 2 + 8);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.18)';
  ctx.beginPath();
  ctx.moveTo(h.x, h.y - h.h / 2 - 52);
  ctx.lineTo(h.x + h.w / 2 + 14, h.y - h.h / 2 + 8);
  ctx.lineTo(h.x, h.y - h.h / 2 + 8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a8f94'; ctx.fillRect(h.x + 26, h.y - h.h / 2 - 44, 16, 30);
  ctx.fillStyle = 'rgba(255,255,255,.55)';
  for (let i = 0; i < 3; i++) {
    const p = (time * 0.25 + i / 3 + h.x * 0.001) % 1;
    ctx.beginPath();
    ctx.arc(h.x + 34 + p * 22, h.y - h.h / 2 - 52 - p * 44, 6 + p * 11, 0, 6.283);
    ctx.globalAlpha = 0.5 * (1 - p); ctx.fill(); ctx.globalAlpha = 1;
  }
  // Door and glowing windows.
  ctx.fillStyle = '#6b4a2c'; rr(ctx, h.x - 13, h.y + 6, 26, 40, 10); ctx.fill();
  ctx.fillStyle = '#ffd873';
  rr(ctx, h.x - 42, h.y - 16, 20, 20, 3); ctx.fill();
  rr(ctx, h.x + 22, h.y - 16, 20, 20, 3); ctx.fill();
  ctx.strokeStyle = '#6b4a2c'; ctx.lineWidth = 2;
  ctx.strokeRect(h.x - 42, h.y - 16, 20, 20); ctx.strokeRect(h.x + 22, h.y - 16, 20, 20);
}

function drawWindmill(ctx, x, y, time, turning) {
  shadow(ctx, x + 14, y + 66, 62, 15);
  ctx.fillStyle = '#e8dcc0';
  ctx.beginPath();
  ctx.moveTo(x - 40, y + 64); ctx.lineTo(x - 24, y - 74);
  ctx.lineTo(x + 24, y - 74); ctx.lineTo(x + 40, y + 64); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#c9b18a'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#a34a3a';
  ctx.beginPath(); ctx.moveTo(x - 32, y - 70); ctx.lineTo(x, y - 116);
  ctx.lineTo(x + 32, y - 70); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6b4a2c'; rr(ctx, x - 12, y + 22, 24, 42, 9); ctx.fill();
  ctx.fillStyle = '#ffd873'; rr(ctx, x - 9, y - 44, 18, 18, 3); ctx.fill();
  const ang = turning ? time * 0.55 : 0.7;
  ctx.save(); ctx.translate(x, y - 78); ctx.rotate(ang);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = '#f6efdc';
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(13, -18); ctx.lineTo(15, -104); ctx.lineTo(-3, -104);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#b09a6e'; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#6b4a2c';
  ctx.beginPath(); ctx.arc(x, y - 78, 9, 0, 6.283); ctx.fill();
}

function drawLighthouse(ctx, x, y, time, lit) {
  shadow(ctx, x + 12, y + 74, 54, 14);
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 ? '#e8e2d4' : '#c94f42';
    const wTop = 30 - i * 3.4, wBot = 34 - i * 3.4, top = y + 70 - (i + 1) * 42;
    ctx.beginPath();
    ctx.moveTo(x - wBot, top + 42); ctx.lineTo(x - wTop, top);
    ctx.lineTo(x + wTop, top); ctx.lineTo(x + wBot, top + 42);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#3a4450'; ctx.fillRect(x - 26, y - 108, 52, 12);
  ctx.fillStyle = lit ? '#ffe98a' : '#9fb4c0';
  rr(ctx, x - 17, y - 140, 34, 34, 4); ctx.fill();
  ctx.strokeStyle = '#3a4450'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#c94f42';
  ctx.beginPath(); ctx.moveTo(x - 24, y - 140); ctx.lineTo(x, y - 168);
  ctx.lineTo(x + 24, y - 140); ctx.closePath(); ctx.fill();
  if (lit) {
    for (const dir of [0, Math.PI]) {
      const a = time * 0.45 + dir;
      const grad = ctx.createRadialGradient(x, y - 123, 10, x, y - 123, 620);
      grad.addColorStop(0, 'rgba(255,240,170,.55)');
      grad.addColorStop(1, 'rgba(255,240,170,0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.moveTo(x, y - 123);
      ctx.arc(x, y - 123, 620, a - 0.14, a + 0.14); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,240,170,.8)';
    ctx.beginPath(); ctx.arc(x, y - 123, 30 + Math.sin(time * 3) * 4, 0, 6.283); ctx.fill();
  }
}

function drawRuins(ctx, x, y, time) {
  ctx.fillStyle = 'rgba(150,150,145,.35)';
  ctx.beginPath(); ctx.ellipse(x, y + 30, 250, 150, 0, 0, 6.283); ctx.fill();
  const cols = [[-170, -60, 150], [-90, -110, 190], [0, -130, 120], [95, -105, 175],
                [175, -50, 95], [-150, 90, 80], [160, 95, 130], [60, 130, 60]];
  for (const [dx, dy, h] of cols) {
    shadow(ctx, x + dx + 8, y + dy + 8, 26, 8);
    ctx.fillStyle = '#cfc9b8'; ctx.fillRect(x + dx - 15, y + dy - h, 30, h);
    ctx.fillStyle = '#b8b09a'; ctx.fillRect(x + dx + 4, y + dy - h, 11, h);
    ctx.fillStyle = '#ded8c6'; ctx.fillRect(x + dx - 20, y + dy - h - 12, 40, 14);
    ctx.fillStyle = '#5d8a4a';
    ctx.beginPath(); ctx.arc(x + dx - 12, y + dy - h + 26, 11, 0, 6.283); ctx.fill();
  }
  // Broken arch and glowing rune stone.
  ctx.strokeStyle = '#cfc9b8'; ctx.lineWidth = 20;
  ctx.beginPath(); ctx.arc(x, y - 120, 105, Math.PI * 1.08, Math.PI * 1.72); ctx.stroke();
  const pulse = 0.6 + Math.sin(time * 2.4) * 0.4;
  ctx.fillStyle = `rgba(120,220,255,${pulse})`;
  ctx.beginPath(); ctx.arc(x, y + 6, 12, 0, 6.283); ctx.fill();
}

function drawCrystalHollow(ctx, x, y, time) {
  shadow(ctx, x + 16, y + 58, 96, 18);
  ctx.fillStyle = '#7d7468';
  ctx.beginPath();
  ctx.moveTo(x - 105, y + 58); ctx.quadraticCurveTo(x - 70, y - 96, x, y - 118);
  ctx.quadraticCurveTo(x + 78, y - 92, x + 105, y + 58); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#241d33';
  ctx.beginPath(); ctx.ellipse(x, y + 22, 40, 52, 0, Math.PI, 0);
  ctx.lineTo(x + 40, y + 58); ctx.lineTo(x - 40, y + 58); ctx.closePath(); ctx.fill();
  const cols = ['#9be7ff', '#c39bff', '#7df0c8'];
  [[-78, 20, 58], [72, 26, 72], [-48, -52, 42], [52, -60, 48]].forEach(([dx, dy, h], i) => {
    ctx.fillStyle = cols[i % 3];
    ctx.globalAlpha = 0.75 + Math.sin(time * 2 + i) * 0.25;
    ctx.beginPath();
    ctx.moveTo(x + dx - 13, y + dy); ctx.lineTo(x + dx, y + dy - h);
    ctx.lineTo(x + dx + 13, y + dy); ctx.lineTo(x + dx, y + dy + 12);
    ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
  });
}

export function drawCharacter(ctx, p, time, opts = {}) {
  const bob = p.moving ? Math.abs(Math.sin(p.walk)) * 4 : Math.sin(time * 2) * 1.2;
  const dir = p.face; // -1 left, 1 right
  shadow(ctx, p.x, p.y + 22, 17, 6);
  ctx.save(); ctx.translate(p.x, p.y - bob); ctx.scale(dir, 1);
  // Cloak
  ctx.fillStyle = opts.cloak || '#2e7d6b';
  ctx.beginPath();
  ctx.moveTo(-13, 20); ctx.quadraticCurveTo(-17, -16, 0, -26);
  ctx.quadraticCurveTo(17, -16, 13, 20);
  ctx.quadraticCurveTo(6, 14, 0, 20); ctx.quadraticCurveTo(-6, 14, -13, 20);
  ctx.fill();
  // Belt, satchel, boots
  ctx.fillStyle = '#6b4a2c'; ctx.fillRect(-11, 2, 22, 6);
  ctx.fillStyle = '#a8763e'; rr(ctx, -19, 4, 12, 14, 3); ctx.fill();
  const step = p.moving ? Math.sin(p.walk) * 8 : 0;
  ctx.fillStyle = '#4a3220';
  rr(ctx, -10 + step, 17, 8, 9, 3); ctx.fill();
  rr(ctx, 3 - step, 17, 8, 9, 3); ctx.fill();
  // Head + hood + scarf
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath(); ctx.arc(1, -30, 11, 0, 6.283); ctx.fill();
  ctx.fillStyle = opts.cloak || '#2e7d6b';
  ctx.beginPath(); ctx.arc(-1, -34, 13, Math.PI * 0.85, Math.PI * 2.05); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-13, -38); ctx.quadraticCurveTo(-24, -30 + Math.sin(time * 3) * 2, -18, -18);
  ctx.quadraticCurveTo(-11, -26, -9, -32); ctx.fill();
  ctx.fillStyle = '#e8b23a'; ctx.fillRect(-8, -21, 18, 6);
  ctx.fillStyle = '#26303a';
  ctx.beginPath(); ctx.arc(6, -30, 1.9, 0, 6.283); ctx.fill();
  // Sword arm / swing arc
  if (opts.swing > 0) {
    const a = -1.9 + (1 - opts.swing) * 2.6;
    ctx.strokeStyle = 'rgba(200,235,255,.75)'; ctx.lineWidth = 15; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(4, -8, 46, a - 0.7, a + 0.25); ctx.stroke();
    ctx.strokeStyle = '#dfe9f2'; ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(12, -8); ctx.lineTo(12 + Math.cos(a) * 44, -8 + Math.sin(a) * 44); ctx.stroke();
  } else if (opts.sword !== false) {
    ctx.strokeStyle = '#dfe9f2'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(13, 0); ctx.lineTo(24, 18); ctx.stroke();
    ctx.strokeStyle = '#6b4a2c'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(10, -4); ctx.lineTo(14, 2); ctx.stroke();
  }
  ctx.restore();
  if (opts.name) {
    ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(20,28,20,.55)';
    const w = ctx.measureText(opts.name).width + 18;
    rr(ctx, p.x - w / 2, p.y - 78 - bob, w, 22, 11); ctx.fill();
    ctx.fillStyle = '#fff7e0'; ctx.fillText(opts.name, p.x, p.y - 62 - bob);
  }
}

export function drawHorse(ctx, h, time, ridden) {
  const gallop = h.moving ? Math.sin(h.walk * 1.6) : 0;
  const bob = h.moving ? Math.abs(Math.cos(h.walk * 1.6)) * 5 : Math.sin(time * 1.6) * 1;
  shadow(ctx, h.x, h.y + 26, 40, 10);
  ctx.save(); ctx.translate(h.x, h.y - bob); ctx.scale(h.face, 1);
  ctx.strokeStyle = '#7a4a2a'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  for (const [lx, ph] of [[-26, 0], [-16, 3.1], [24, 3.1], [33, 0]]) {
    const swing = h.moving ? Math.sin(h.walk * 1.6 + ph) * 17 : 0;
    ctx.beginPath(); ctx.moveTo(lx, 8); ctx.lineTo(lx + swing, 30); ctx.stroke();
  }
  ctx.fillStyle = '#96603a';
  ctx.beginPath(); ctx.ellipse(0, -6, 44, 21, 0, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#a86c42';
  ctx.beginPath(); ctx.ellipse(-4, -12, 36, 15, 0, 0, 6.283); ctx.fill();
  // Neck, head, mane, tail
  ctx.fillStyle = '#96603a';
  ctx.beginPath();
  ctx.moveTo(30, -18); ctx.lineTo(56, -46); ctx.lineTo(72, -38);
  ctx.lineTo(50, -8); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.ellipse(66, -40, 17, 10, 0.5, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#5d3a20';
  ctx.beginPath();
  ctx.moveTo(28, -22); ctx.quadraticCurveTo(44, -52, 58, -54);
  ctx.quadraticCurveTo(42, -34, 38, -14); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-42, -16);
  ctx.quadraticCurveTo(-62, 2 + gallop * 4, -54, 30);
  ctx.quadraticCurveTo(-44, 10, -36, -4); ctx.fill();
  ctx.fillStyle = '#26303a';
  ctx.beginPath(); ctx.arc(62, -44, 2.6, 0, 6.283); ctx.fill();
  // Saddle + blanket
  ctx.fillStyle = '#c94f42'; rr(ctx, -18, -26, 38, 17, 5); ctx.fill();
  ctx.fillStyle = '#6b4a2c'; rr(ctx, -12, -32, 27, 13, 5); ctx.fill();
  ctx.restore();
  if (ridden) drawCharacter(ctx, { x: h.x, y: h.y - 34 - bob, face: h.face, moving: false, walk: 0 }, time, {});
}

export function drawBoat(ctx, b, time, ridden) {
  const rock = Math.sin(time * 1.8 + b.x * 0.01) * 0.045;
  ctx.fillStyle = 'rgba(20,60,80,.3)';
  ctx.beginPath(); ctx.ellipse(b.x, b.y + 16, 52, 13, 0, 0, 6.283); ctx.fill();
  ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(rock); ctx.scale(b.face, 1);
  ctx.fillStyle = '#8a5a34';
  ctx.beginPath();
  ctx.moveTo(-52, -4); ctx.lineTo(52, -4); ctx.lineTo(36, 20);
  ctx.lineTo(-34, 20); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a8763e'; ctx.fillRect(-52, -10, 104, 8);
  ctx.strokeStyle = '#6b4a2c'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(2, -8); ctx.lineTo(2, -96); ctx.stroke();
  const billow = Math.sin(time * 2.2) * 7;
  ctx.fillStyle = '#fdf6e3';
  ctx.beginPath();
  ctx.moveTo(6, -94);
  ctx.quadraticCurveTo(44 + billow, -62, 8, -20);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#d8c9a3'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#c94f42';
  ctx.beginPath(); ctx.moveTo(2, -96); ctx.lineTo(30, -88); ctx.lineTo(2, -80); ctx.fill();
  ctx.restore();
  if (ridden) drawCharacter(ctx, { x: b.x - 18 * b.face, y: b.y - 14, face: b.face, moving: false, walk: 0 }, time, {});
}

export function drawEnemy(ctx, e, time) {
  shadow(ctx, e.x, e.y + 18, e.r, 7);
  const flash = e.flash > 0;
  if (e.kind === 'slime') {
    const squash = 1 + Math.sin(time * 6 + e.seed) * 0.12;
    ctx.fillStyle = flash ? '#ffffff' : '#63c96b';
    ctx.beginPath(); ctx.ellipse(e.x, e.y, 24 * squash, 19 / squash, 0, Math.PI, 0);
    ctx.lineTo(e.x + 24 * squash, e.y + 14); ctx.lineTo(e.x - 24 * squash, e.y + 14); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    ctx.beginPath(); ctx.ellipse(e.x - 8, e.y - 10, 8, 5, -0.5, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#1d3320';
    ctx.beginPath(); ctx.arc(e.x - 7, e.y - 2, 3, 0, 6.283); ctx.arc(e.x + 7, e.y - 2, 3, 0, 6.283); ctx.fill();
  } else if (e.kind === 'wolf') {
    ctx.save(); ctx.translate(e.x, e.y); ctx.scale(e.face, 1);
    ctx.strokeStyle = flash ? '#fff' : '#5a6570'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    for (const [lx, ph] of [[-18, 0], [16, 3.1]]) {
      const s = e.moving ? Math.sin(e.walk * 2 + ph) * 12 : 0;
      ctx.beginPath(); ctx.moveTo(lx, 6); ctx.lineTo(lx + s, 24); ctx.stroke();
    }
    ctx.fillStyle = flash ? '#ffffff' : '#6e7a85';
    ctx.beginPath(); ctx.ellipse(0, -4, 32, 15, 0, 0, 6.283); ctx.fill();
    ctx.beginPath(); ctx.ellipse(34, -14, 15, 10, 0.35, 0, 6.283); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(24, -22); ctx.lineTo(28, -36); ctx.lineTo(36, -24);
    ctx.moveTo(36, -24); ctx.lineTo(42, -36); ctx.lineTo(46, -22); ctx.fill();
    ctx.strokeStyle = flash ? '#fff' : '#5a6570'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(-30, -10); ctx.quadraticCurveTo(-48, -2, -44, 14); ctx.stroke();
    ctx.fillStyle = '#ffb03a';
    ctx.beginPath(); ctx.arc(38, -16, 2.6, 0, 6.283); ctx.fill();
    ctx.restore();
  } else { // guardian
    const hover = Math.sin(time * 1.7) * 6;
    ctx.save(); ctx.translate(e.x, e.y - hover);
    ctx.fillStyle = flash ? '#ffffff' : '#4a5568';
    rr(ctx, -34, -78, 68, 92, 16); ctx.fill();
    ctx.fillStyle = flash ? '#fff' : '#5d6b80'; rr(ctx, -34, -78, 68, 30, 16); ctx.fill();
    ctx.fillStyle = '#2c3542'; rr(ctx, -22, -66, 44, 34, 8); ctx.fill();
    ctx.fillStyle = '#7df0ff';
    ctx.beginPath(); ctx.arc(-10, -50, 4.5, 0, 6.283); ctx.arc(10, -50, 4.5, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#7df0ff';
    ctx.beginPath(); ctx.arc(0, -8, 11 + Math.sin(time * 3) * 2, 0, 6.283); ctx.fill();
    ctx.strokeStyle = flash ? '#fff' : '#4a5568'; ctx.lineWidth = 17; ctx.lineCap = 'round';
    const swing = Math.sin(time * 1.4) * 14;
    ctx.beginPath(); ctx.moveTo(-36, -52); ctx.lineTo(-58, 2 + swing); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(36, -52); ctx.lineTo(58, 2 - swing); ctx.stroke();
    ctx.restore();
  }
  if (e.hp < e.maxHp) {
    const w = e.kind === 'guardian' ? 110 : 52;
    ctx.fillStyle = 'rgba(20,20,20,.55)'; rr(ctx, e.x - w / 2, e.y - (e.kind === 'guardian' ? 118 : 52), w, 8, 4); ctx.fill();
    ctx.fillStyle = '#e8544a';
    rr(ctx, e.x - w / 2 + 1, e.y - (e.kind === 'guardian' ? 118 : 52) + 1, (w - 2) * Math.max(0, e.hp / e.maxHp), 6, 3); ctx.fill();
  }
}

export function drawWorld(ctx, state, view) {
  const { cam, time } = state;
  ctx.drawImage(state.terrain, cam.x, cam.y, view.w, view.h, 0, 0, view.w, view.h);
  ctx.save(); ctx.translate(-cam.x, -cam.y);
  const x0 = cam.x - 160, x1 = cam.x + view.w + 160, y0 = cam.y - 200, y1 = cam.y + view.h + 160;
  // Water sparkle + shore foam.
  ctx.fillStyle = 'rgba(255,255,255,.5)';
  for (let i = 0; i < 90; i++) {
    const a = i * 2.39996, d = Math.sqrt((i * 7919) % 1000 / 1000);
    const x = LAKE.x + Math.cos(a) * LAKE.rx * d, y = LAKE.y + Math.sin(a) * LAKE.ry * d;
    if (x < x0 || x > x1 || y < y0 || y > y1) continue;
    const tw = 0.5 + 0.5 * Math.sin(time * 2.6 + i * 1.7);
    ctx.globalAlpha = tw * 0.7;
    ctx.fillRect(x, y, 14 + tw * 16, 2.5);
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(LAKE.x, LAKE.y, LAKE.rx + 4 + Math.sin(time * 1.6) * 5, LAKE.ry + 4, 0, 0, 6.283);
  ctx.stroke();
  // Flowers and grass tufts.
  for (const f of FLOWERS) {
    if (f.x < x0 || f.x > x1 || f.y < y0 || f.y > y1) continue;
    ctx.fillStyle = `hsl(${f.hue} 80% 68%)`;
    ctx.beginPath(); ctx.arc(f.x, f.y, f.s, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath(); ctx.arc(f.x, f.y, f.s * 0.4, 0, 6.283); ctx.fill();
  }
  // Golden route to the quest target: dashed path + light pillar.
  if (state.route && state.mode === 'play') {
    ctx.strokeStyle = 'rgba(255,196,64,.9)'; ctx.lineWidth = 5;
    ctx.setLineDash([4, 22]); ctx.lineCap = 'round';
    ctx.lineDashOffset = -time * 46;
    ctx.beginPath();
    ctx.moveTo(state.player.x, state.player.y);
    const mx = (state.player.x + state.route.x) / 2;
    const my = (state.player.y + state.route.y) / 2 - 60;
    ctx.quadraticCurveTo(mx, my, state.route.x, state.route.y);
    ctx.stroke(); ctx.setLineDash([]);
    const grad = ctx.createLinearGradient(0, state.route.y - 340, 0, state.route.y);
    grad.addColorStop(0, 'rgba(255,214,90,0)');
    grad.addColorStop(1, 'rgba(255,214,90,.55)');
    ctx.fillStyle = grad;
    ctx.fillRect(state.route.x - 15, state.route.y - 340, 30, 340);
    ctx.strokeStyle = 'rgba(255,214,90,.95)'; ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(state.route.x, state.route.y + 6, 34 + Math.sin(time * 3.4) * 6,
                13 + Math.sin(time * 3.4) * 2.4, 0, 0, 6.283);
    ctx.stroke();
    ctx.fillStyle = '#ffd65a';
    ctx.save(); ctx.translate(state.route.x, state.route.y - 58 + Math.sin(time * 2.6) * 7);
    ctx.rotate(Math.PI / 4); ctx.fillRect(-10, -10, 20, 20); ctx.restore();
  }
  // Pickups: shards, herbs, coins, hearts.
  for (const s of state.shards) {
    if (s.taken || s.x < x0 || s.x > x1 || s.y < y0 || s.y > y1) continue;
    const bobY = Math.sin(time * 2.4 + s.x) * 6;
    ctx.fillStyle = 'rgba(140,225,255,.35)';
    ctx.beginPath(); ctx.arc(s.x, s.y - 18 + bobY, 30, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#bdf0ff';
    ctx.save(); ctx.translate(s.x, s.y - 18 + bobY); ctx.rotate(time * 1.6);
    ctx.beginPath();
    ctx.moveTo(0, -19); ctx.lineTo(6, -6); ctx.lineTo(19, 0); ctx.lineTo(6, 6);
    ctx.lineTo(0, 19); ctx.lineTo(-6, 6); ctx.lineTo(-19, 0); ctx.lineTo(-6, -6);
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  for (const p of state.pickups) {
    if (p.x < x0 || p.x > x1 || p.y < y0 || p.y > y1) continue;
    const bobY = Math.sin(time * 3 + p.x) * 3;
    if (p.kind === 'coin') {
      ctx.fillStyle = '#ffd23e';
      ctx.beginPath(); ctx.ellipse(p.x, p.y - 8 + bobY, 9, 11, 0, 0, 6.283); ctx.fill();
      ctx.fillStyle = '#e8a81c';
      ctx.beginPath(); ctx.ellipse(p.x, p.y - 8 + bobY, 5, 7, 0, 0, 6.283); ctx.fill();
    } else if (p.kind === 'heart') {
      ctx.fillStyle = '#f2546a';
      ctx.save(); ctx.translate(p.x, p.y - 10 + bobY); ctx.scale(1.15, 1.15);
      ctx.beginPath();
      ctx.moveTo(0, 9); ctx.bezierCurveTo(-14, -3, -8, -14, 0, -6);
      ctx.bezierCurveTo(8, -14, 14, -3, 0, 9); ctx.fill(); ctx.restore();
    } else {
      ctx.strokeStyle = '#3f9e4d'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath(); ctx.moveTo(p.x, p.y + 8);
        ctx.quadraticCurveTo(p.x + i * 9, p.y - 8, p.x + i * 13, p.y - 18); ctx.stroke();
      }
      ctx.fillStyle = '#a8e063';
      ctx.beginPath(); ctx.arc(p.x, p.y - 18, 6, 0, 6.283); ctx.fill();
    }
  }
  // Depth-sorted scenery and actors.
  const drawables = [];
  for (const t of TREES) if (t.x > x0 && t.x < x1 && t.y > y0 && t.y < y1)
    drawables.push({ y: t.y + 12, fn: () => drawTree(ctx, t, time) });
  for (const r of ROCKS) if (r.x > x0 && r.x < x1 && r.y > y0 && r.y < y1)
    drawables.push({ y: r.y + 8, fn: () => {
      shadow(ctx, r.x + 6, r.y + 8, r.r, r.r * 0.36);
      ctx.fillStyle = r.snow ? '#c8d2da' : '#9aa0a4';
      ctx.beginPath();
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * 6.283 + r.seed;
        const d = r.r * (0.75 + ((i * 37) % 10) / 28);
        const px = r.x + Math.cos(a) * d, py = r.y + Math.sin(a) * d * 0.72 - r.r * 0.3;
        i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = r.snow ? '#ffffff' : '#b4babe';
      ctx.beginPath(); ctx.ellipse(r.x - r.r * 0.25, r.y - r.r * 0.55, r.r * 0.45, r.r * 0.26, -0.4, 0, 6.283); ctx.fill();
    } });
  for (const h of HOUSES) if (h.x > x0 && h.x < x1 && h.y > y0 && h.y < y1)
    drawables.push({ y: h.y + h.h / 2, fn: () => drawHouse(ctx, h, time) });
  for (const l of LAMPS) if (l.x > x0 && l.x < x1 && l.y > y0 && l.y < y1)
    drawables.push({ y: l.y + 6, fn: () => {
      ctx.strokeStyle = '#4a3a28'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(l.x, l.y + 8); ctx.lineTo(l.x, l.y - 44); ctx.stroke();
      const glow = state.darkness > 0.25;
      if (glow) {
        ctx.fillStyle = 'rgba(255,205,90,.35)';
        ctx.beginPath(); ctx.arc(l.x, l.y - 52, 34, 0, 6.283); ctx.fill();
      }
      ctx.fillStyle = glow ? '#ffd873' : '#cfd8dc';
      rr(ctx, l.x - 8, l.y - 62, 16, 19, 3); ctx.fill();
      ctx.strokeStyle = '#4a3a28'; ctx.lineWidth = 2.5; ctx.stroke();
    } });
  drawables.push({ y: 1090, fn: () => drawWindmill(ctx, 2120, 1020, time, state.windmillOn) });
  drawables.push({ y: 3290, fn: () => drawLighthouse(ctx, 760, 3220, time, state.beaconLit) });
  drawables.push({ y: 980, fn: () => drawRuins(ctx, 3220, 820, time) });
  drawables.push({ y: 1580, fn: () => drawCrystalHollow(ctx, 3620, 1520, time) });
  // Island shrine.
  drawables.push({ y: 2430, fn: () => {
    ctx.fillStyle = '#cfc9b8';
    for (const dx of [-56, 56]) ctx.fillRect(1520 + dx - 10, 2380 - 96, 20, 96);
    ctx.fillRect(1520 - 78, 2380 - 116, 156, 20);
    ctx.fillStyle = '#8a5a34'; rr(ctx, 1520 - 30, 2380 - 34, 60, 34, 4); ctx.fill();
    ctx.fillStyle = '#ffd23e'; ctx.fillRect(1520 - 30, 2380 - 34, 60, 8);
  } });
  for (const n of state.npcs)
    drawables.push({ y: n.y + 22, fn: () => drawCharacter(ctx, n, time, { cloak: n.cloak, sword: false, name: n.name }) });
  for (const e of state.enemies) if (!e.dead)
    drawables.push({ y: e.y + 20, fn: () => drawEnemy(ctx, e, time) });
  if (state.mount !== 'horse')
    drawables.push({ y: state.horse.y + 26, fn: () => drawHorse(ctx, state.horse, time, false) });
  if (state.mount !== 'boat')
    drawables.push({ y: state.boat.y + 20, fn: () => drawBoat(ctx, state.boat, time, false) });
  const p = state.player;
  if (state.mount === 'horse')
    drawables.push({ y: p.y + 26, fn: () => drawHorse(ctx, { ...state.horse, x: p.x, y: p.y }, time, true) });
  else if (state.mount === 'boat')
    drawables.push({ y: p.y + 20, fn: () => drawBoat(ctx, { ...state.boat, x: p.x, y: p.y }, time, true) });
  else
    drawables.push({ y: p.y + 22, fn: () => drawCharacter(ctx, p, time, { swing: state.swing }) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.fn();
  // Particles (leaves, snow, sparks, fireworks, splashes).
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, pt.life));
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, 6.283); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Floating combat text.
  ctx.font = 'bold 19px Georgia, serif'; ctx.textAlign = 'center';
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    ctx.fillStyle = f.color;
    ctx.strokeStyle = 'rgba(20,26,20,.7)'; ctx.lineWidth = 4;
    ctx.strokeText(f.text, f.x, f.y); ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  // Day/night tint, dawn/dusk warmth, vignette.
  if (state.darkness > 0.02) {
    ctx.fillStyle = `rgba(16,24,58,${state.darkness * 0.42})`;
    ctx.fillRect(0, 0, view.w, view.h);
  }
  if (state.warmth > 0.02) {
    ctx.fillStyle = `rgba(255,140,60,${state.warmth * 0.16})`;
    ctx.fillRect(0, 0, view.w, view.h);
  }
  const vg = ctx.createRadialGradient(view.w / 2, view.h / 2, view.h * 0.42, view.w / 2, view.h / 2, view.h * 0.95);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(10,16,12,.34)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, view.w, view.h);
  void WORLD;
}
