// hud.js — everything the player reads: vitals, compass, minimap, quest
// tracker, dialogue, the full parchment map, title and victory screens.

import { WORLD, LANDMARKS, ROADS, LAKE } from './world.js';
import { QUESTS } from './quests.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function panel(ctx, x, y, w, h, alpha = 0.78) {
  ctx.fillStyle = `rgba(18,28,24,${alpha})`; rr(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,120,.55)'; ctx.lineWidth = 2; ctx.stroke();
}
function bar(ctx, x, y, w, frac, color, label) {
  ctx.fillStyle = 'rgba(0,0,0,.55)'; rr(ctx, x, y, w, 17, 8); ctx.fill();
  ctx.fillStyle = color;
  if (frac > 0.01) { rr(ctx, x + 2, y + 2, (w - 4) * Math.min(1, frac), 13, 6); ctx.fill(); }
  ctx.font = 'bold 12px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillStyle = '#fff7e0'; ctx.fillText(label, x + 9, y + 13);
}

export function drawMinimap(ctx, state, x, y, w, h) {
  panel(ctx, x - 6, y - 6, w + 12, h + 12, 0.85);
  ctx.save();
  rr(ctx, x, y, w, h, 10); ctx.clip();
  ctx.drawImage(state.terrain, 0, 0, WORLD.w, WORLD.h, x, y, w, h);
  const sx = (wx) => x + (wx / WORLD.w) * w, sy = (wy) => y + (wy / WORLD.h) * h;
  if (state.route) {
    ctx.strokeStyle = '#ffc440'; ctx.lineWidth = 2.5; ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.moveTo(sx(state.player.x), sy(state.player.y));
    ctx.lineTo(sx(state.route.x), sy(state.route.y)); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#ffd65a';
    ctx.save(); ctx.translate(sx(state.route.x), sy(state.route.y)); ctx.rotate(Math.PI / 4);
    ctx.fillRect(-6, -6, 12, 12); ctx.restore();
  }
  for (const lm of LANDMARKS) {
    if (!state.discovered.has(lm.id)) continue;
    ctx.fillStyle = '#fff7e0';
    ctx.beginPath(); ctx.arc(sx(lm.x), sy(lm.y), 3.4, 0, 6.283); ctx.fill();
  }
  // Player arrow.
  ctx.save(); ctx.translate(sx(state.player.x), sy(state.player.y));
  ctx.rotate(Math.atan2(state.player.vy, state.player.vx) || -Math.PI / 2);
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#2e7d6b'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(-6, -6); ctx.lineTo(-3, 0); ctx.lineTo(-6, 6);
  ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  ctx.restore();
  ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe9b0'; ctx.fillText('EMBERWILD  ·  M = map', x + 2, y + h + 26);
}

export function drawHud(ctx, state, view) {
  const p = state.player;
  // Vitals card.
  panel(ctx, 18, 16, 292, 132);
  ctx.font = 'bold 19px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText(`Wanderer  ·  Lv ${p.level}`, 36, 44);
  ctx.font = '15px Georgia, serif'; ctx.fillStyle = '#cfe8d8';
  ctx.fillText(`🪙 ${p.coins}    ✦ ${p.shards}/12 shards    ♥ ${p.herbs} herbs`, 36, 68);
  bar(ctx, 36, 78, 256, p.hp / p.maxHp, '#e8544a', `HP ${Math.ceil(p.hp)}/${p.maxHp}`);
  bar(ctx, 36, 100, 256, p.stamina / 100, '#58b368', 'Stamina');
  bar(ctx, 36, 122 - 0, 256, p.xp / p.xpNext, '#7db8e8', `XP ${p.xp}/${p.xpNext}`);
  // Compass + clock + place.
  panel(ctx, view.w / 2 - 290, 16, 580, 62, 0.66);
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const heading = Math.atan2(p.vy, p.vx);
  ctx.font = 'bold 17px Georgia, serif'; ctx.textAlign = 'center';
  for (let i = -3; i <= 3; i++) {
    const idx = ((Math.round((heading + Math.PI / 2) / (Math.PI / 4)) + i) % 8 + 8) % 8;
    ctx.fillStyle = i === 0 ? '#ffd65a' : 'rgba(255,247,224,.65)';
    ctx.fillText(dirs[idx], view.w / 2 + i * 46, 42);
  }
  ctx.fillStyle = '#ffd65a';
  ctx.beginPath();
  ctx.moveTo(view.w / 2 - 7, 50); ctx.lineTo(view.w / 2 + 7, 50); ctx.lineTo(view.w / 2, 60);
  ctx.closePath(); ctx.fill();
  const hour = Math.floor(state.clock), min = Math.floor((state.clock % 1) * 60);
  const phase = state.clock < 5.5 || state.clock > 19.5 ? 'Night'
    : state.clock < 8 ? 'Dawn' : state.clock > 17 ? 'Dusk' : 'Day';
  ctx.font = 'bold 15px Georgia, serif'; ctx.fillStyle = '#cfe8d8'; ctx.textAlign = 'right';
  ctx.fillText(`${phase} ${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}`, view.w / 2 + 272, 42);
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffe9b0';
  ctx.font = `bold ${state.placeName.length > 15 ? 12.5 : 15}px Georgia, serif`;
  ctx.fillText(state.placeName, view.w / 2 - 272, 42);
  // Minimap.
  drawMinimap(ctx, state, view.w - 252, 22, 228, 171);
  // Quest tracker.
  const q = QUESTS[state.quest];
  if (q) {
    panel(ctx, 18, view.h - 164, 448, 148, 0.8);
    ctx.fillStyle = '#ffd65a'; ctx.font = 'bold 15px Georgia, serif';
    ctx.fillText(`◆ QUEST — ${q.title}`, 36, view.h - 134);
    ctx.fillStyle = '#fff7e0'; ctx.font = '17px Georgia, serif';
    const extra = q.id === 'shards' ? `  (${Math.min(p.shards, q.need)}/${q.need})`
      : q.id === 'windmill' ? `  (${state.crankTurns}/3)` : '';
    const lastY = wrapText(ctx, q.text + extra, 36, view.h - 106, 412, 22);
    if (state.route) {
      const d = Math.round(Math.hypot(state.route.x - p.x, state.route.y - p.y) / 10);
      ctx.fillStyle = '#ffc440'; ctx.font = 'bold 15px Georgia, serif';
      ctx.fillText(`➤ ${state.route.label} · ${d} m — follow the golden route`, 36, lastY + 30);
    }
  }
  // Controls card.
  panel(ctx, view.w - 352, view.h - 164, 334, 148, 0.66);
  ctx.fillStyle = '#ffe9b0'; ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('CONTROLS', view.w - 334, view.h - 134);
  ctx.fillStyle = '#e8f2e4'; ctx.font = '15px Georgia, serif';
  ctx.fillText('WASD move · Shift sprint · Space dash', view.w - 334, view.h - 106);
  ctx.fillText('Mouse aim · Click / J sword · E talk & use', view.w - 334, view.h - 80);
  ctx.fillText('F mount horse / boat · M map · H herb', view.w - 334, view.h - 54);
  ctx.fillText('P pause · golden route = quest ◆', view.w - 334, view.h - 30);
  // Interact prompt.
  if (state.prompt) {
    ctx.font = 'bold 19px Georgia, serif';
    const w = ctx.measureText(state.prompt).width + 44;
    panel(ctx, view.w / 2 - w / 2, view.h - 196, w, 42, 0.88);
    ctx.fillStyle = '#fff7e0'; ctx.textAlign = 'center';
    ctx.fillText(state.prompt, view.w / 2, view.h - 168);
    ctx.textAlign = 'left';
  }
  // Dialogue box.
  if (state.dialogue) {
    panel(ctx, view.w / 2 - 430, view.h - 292, 860, 84, 0.92);
    ctx.fillStyle = '#fff7e0'; ctx.font = '19px Georgia, serif';
    wrapText(ctx, state.dialogue, view.w / 2 - 398, view.h - 254, 796, 25);
    ctx.fillStyle = '#ffd65a'; ctx.font = 'bold 14px Georgia, serif'; ctx.textAlign = 'right';
    ctx.fillText('E ▸', view.w / 2 + 398, view.h - 222); ctx.textAlign = 'left';
  }
  // Toast banner.
  if (state.toast && state.toast.life > 0) {
    ctx.globalAlpha = Math.min(1, state.toast.life);
    panel(ctx, view.w / 2 - 330, 84, 660, 58, 0.9);
    ctx.fillStyle = '#ffe9b0'; ctx.font = 'bold 22px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(state.toast.text, view.w / 2, 121);
    ctx.textAlign = 'left'; ctx.globalAlpha = 1;
  }
}

export function wrapText(ctx, text, x, y, maxW, lineH) {
  const words = text.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, yy); line = word; yy += lineH;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, yy);
  return yy;
}

export function drawFullMap(ctx, state, view) {
  ctx.fillStyle = 'rgba(10,16,14,.72)'; ctx.fillRect(0, 0, view.w, view.h);
  const mx = 90, my = 92, mw = view.w - 180, mh = view.h - 196;
  // Parchment.
  ctx.fillStyle = '#e9d9ae'; rr(ctx, mx - 14, my - 58, mw + 28, mh + 118, 18); ctx.fill();
  ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 4; ctx.stroke();
  ctx.save(); rr(ctx, mx, my, mw, mh, 12); ctx.clip();
  ctx.drawImage(state.terrain, 0, 0, WORLD.w, WORLD.h, mx, my, mw, mh);
  ctx.fillStyle = 'rgba(233,217,174,.28)'; ctx.fillRect(mx, my, mw, mh);
  const sx = (wx) => mx + (wx / WORLD.w) * mw, sy = (wy) => my + (wy / WORLD.h) * mh;
  // Roads.
  ctx.strokeStyle = 'rgba(120,88,50,.75)'; ctx.lineWidth = 3;
  for (const road of ROADS) {
    ctx.beginPath();
    road.forEach(([x, y], i) => i === 0 ? ctx.moveTo(sx(x), sy(y)) : ctx.lineTo(sx(x), sy(y)));
    ctx.stroke();
  }
  // Golden route.
  if (state.route) {
    ctx.strokeStyle = '#e8a81c'; ctx.lineWidth = 4; ctx.setLineDash([9, 7]);
    ctx.beginPath(); ctx.moveTo(sx(state.player.x), sy(state.player.y));
    ctx.lineTo(sx(state.route.x), sy(state.route.y)); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#e8a81c';
    ctx.save(); ctx.translate(sx(state.route.x), sy(state.route.y)); ctx.rotate(Math.PI / 4);
    ctx.fillRect(-9, -9, 18, 18); ctx.restore();
  }
  ctx.restore();
  // Landmark labels.
  ctx.textAlign = 'center';
  for (const lm of LANDMARKS) {
    const x = sx(lm.x), y = sy(lm.y);
    const found = state.discovered.has(lm.id);
    ctx.fillStyle = found ? '#7a4a1e' : 'rgba(122,74,30,.45)';
    ctx.font = '21px Georgia, serif';
    ctx.fillText(found ? lm.icon : '?', x, y - 8);
    ctx.font = 'bold 16px Georgia, serif';
    ctx.strokeStyle = 'rgba(249,240,210,.9)'; ctx.lineWidth = 4;
    const label = found ? lm.name : 'Undiscovered';
    ctx.strokeText(label, x, y + 14); ctx.fillText(label, x, y + 14);
  }
  // Player + horse/boat markers.
  ctx.fillStyle = '#c94f42'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(sx(state.player.x), sy(state.player.y), 9, 0, 6.283); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#7a4a1e'; ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('YOU', sx(state.player.x), sy(state.player.y) - 16);
  for (const [mark, wx, wy] of [['H', state.horse.x, state.horse.y], ['⚓', state.boat.x, state.boat.y]]) {
    ctx.fillStyle = '#5d3f1c';
    ctx.beginPath(); ctx.arc(sx(wx), sy(wy), 11, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#ffe9b0'; ctx.font = 'bold 13px Georgia, serif';
    ctx.fillText(mark, sx(wx), sy(wy) + 5);
  }
  void LAKE;
  // Title + legend.
  ctx.fillStyle = '#5d3f1c'; ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText('✦  The Emberwild Atlas  ✦', view.w / 2, my - 26);
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText('◆ golden route = current quest   ·   ? = undiscovered   ·   H = horse   ·   ⚓ = boat   ·   M / Esc to close',
               view.w / 2, my + mh + 40);
  ctx.textAlign = 'left';
}

export function drawTitle(ctx, state, view) {
  ctx.fillStyle = 'rgba(12,20,26,.45)'; ctx.fillRect(0, 0, view.w, view.h);
  panel(ctx, view.w / 2 - 430, 92, 860, 470, 0.88);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd65a'; ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('EMBERWILD ATLAS', view.w / 2, 190);
  ctx.fillStyle = '#cfe8d8'; ctx.font = 'italic 22px Georgia, serif';
  ctx.fillText('An open-world adventure — one dark beacon, twelve fallen stars,', view.w / 2, 232);
  ctx.fillText('and a whole wild country to cross on foot, horseback and sail.', view.w / 2, 262);
  ctx.fillStyle = '#fff7e0'; ctx.font = '19px Georgia, serif';
  const lines = [
    '🗺  Explore 10 landmarks: village, forest, snowpeak, desert oasis, ruins, lake & coast',
    '🐴  Ride your horse, ⛵ sail Mirror Lake, follow the golden route to each quest',
    '⚔  Fight wolves, slimes and the Ruin Guardian · gather Star Shards · level up',
    '🌅  A living day cycle: dawn, dusk, night lamps, fireflies and lighthouse beams',
  ];
  lines.forEach((l, i) => ctx.fillText(l, view.w / 2, 322 + i * 38));
  const pulse = 0.75 + Math.sin(state.time * 3.2) * 0.25;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffd65a'; ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText('▶  Click or press Enter to begin', view.w / 2, 510);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#9fc4ae'; ctx.font = '16px Georgia, serif';
  ctx.fillText('WASD move · Shift sprint · Space dash · Mouse + Click sword · E talk/use · F mount · M map',
               view.w / 2, 542);
  ctx.textAlign = 'left';
}

export function drawVictory(ctx, state, view) {
  ctx.fillStyle = 'rgba(20,16,8,.42)'; ctx.fillRect(0, 0, view.w, view.h);
  panel(ctx, view.w / 2 - 420, 150, 840, 380, 0.9);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd65a'; ctx.font = 'bold 52px Georgia, serif';
  ctx.fillText('☼  THE BEACON BURNS  ☼', view.w / 2, 240);
  ctx.fillStyle = '#fff7e0'; ctx.font = '21px Georgia, serif';
  const mins = Math.floor(state.elapsed / 60), secs = Math.floor(state.elapsed % 60);
  ctx.fillText(`Ships will find the shore tonight, Wanderer.`, view.w / 2, 292);
  ctx.fillText(`Time ${mins}:${String(secs).padStart(2, '0')}   ·   Level ${state.player.level}   ·   ` +
               `✦ ${state.player.shards}/12 shards   ·   🪙 ${state.player.coins}   ·   ` +
               `Landmarks ${state.discovered.size}/10`, view.w / 2, 340);
  ctx.fillStyle = '#cfe8d8'; ctx.font = 'italic 19px Georgia, serif';
  ctx.fillText('The Emberwild is yours to wander — every shard, summit and secret still waits.', view.w / 2, 392);
  ctx.fillStyle = '#ffd65a'; ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText('Press Enter to keep exploring', view.w / 2, 470);
  ctx.textAlign = 'left';
}
