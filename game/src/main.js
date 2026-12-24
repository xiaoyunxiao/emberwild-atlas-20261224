// main.js — Emberwild Atlas: state, input, movement on foot / horseback /
// sail, combat, quests, discovery and the frame loop that ties it together.

import { WORLD, LANDMARKS, colliders, paintTerrain, isWater, biomeAt, mulberry } from './world.js';
import { QUESTS, SHARD_SPOTS, NPC_LINES, questTarget } from './quests.js';
import { drawWorld } from './render.js';
import { drawHud, drawFullMap, drawTitle, drawVictory } from './hud.js';
import { initAudio, sfx, updateMusic } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const VIEW = { w: 1280, h: 800 };
function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.w, window.innerHeight / VIEW.h, 1.6);
  canvas.style.width = `${Math.floor(VIEW.w * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.h * scale)}px`;
}
window.addEventListener('resize', fitCanvas); fitCanvas();

const SOLID = colliders();
const rand = mulberry(4242);

function makeEnemies() {
  const list = [];
  const spots = [
    ['wolf', 620, 760], ['wolf', 760, 980], ['wolf', 480, 900], ['wolf', 900, 640],
    ['slime', 1650, 1350], ['slime', 950, 1950], ['slime', 2400, 1450], ['slime', 2850, 1100],
    ['wolf', 2480, 560], ['slime', 3900, 2400], ['wolf', 3500, 1850], ['slime', 700, 2950],
    ['wolf', 2900, 3050], ['slime', 1520, 2250],
  ];
  for (const [kind, x, y] of spots) {
    list.push({
      kind, x, y, homeX: x, homeY: y, vx: 0, vy: 0, face: 1, walk: rand() * 6,
      hp: kind === 'wolf' ? 42 : 30, maxHp: kind === 'wolf' ? 42 : 30,
      r: kind === 'wolf' ? 30 : 24, flash: 0, biteCd: 0, seed: rand() * 6, moving: false, dead: false,
    });
  }
  list.push({
    kind: 'guardian', x: 3220, y: 800, homeX: 3220, homeY: 800, vx: 0, vy: 0, face: 1,
    walk: 0, hp: 220, maxHp: 220, r: 46, flash: 0, biteCd: 0, seed: 1, moving: false, dead: false,
  });
  return list;
}

const state = {
  mode: 'title', // title | play | map | victory | dead
  paused: false,
  time: 0, elapsed: 0, clock: 9.2, darkness: 0, warmth: 0,
  terrain: paintTerrain(),
  cam: { x: 540, y: 1150 },
  player: {
    x: 1180, y: 1600, vx: 0, vy: 0, face: 1, moving: false, walk: 0,
    hp: 100, maxHp: 100, stamina: 100, level: 1, xp: 0, xpNext: 60,
    coins: 25, shards: 0, herbs: 2, hurtCd: 0,
  },
  horse: { x: 1290, y: 1560, face: -1, moving: false, walk: 0 },
  boat: { x: 2050, y: 3300, face: 1, moving: false, walk: 0 },
  mount: null, // null | horse | boat
  npcs: [
    { id: 'mira', name: 'Elder Mira', x: 1180, y: 1470, face: 1, moving: false, walk: 0, cloak: '#8a4a7d', line: 0 },
    { id: 'fisher', name: 'Old Fen', x: 1990, y: 3160, face: 1, moving: false, walk: 0, cloak: '#3c6eb5', line: 0 },
    { id: 'miller', name: 'Miller Bram', x: 2040, y: 1100, face: 1, moving: false, walk: 0, cloak: '#c98a2d', line: 0 },
    { id: 'trader', name: 'Trader Saff', x: 3960, y: 2200, face: -1, moving: false, walk: 0, cloak: '#c94f42', line: 0 },
  ],
  enemies: makeEnemies(),
  shards: SHARD_SPOTS.map(([x, y]) => ({ x, y, taken: false })),
  pickups: [
    { kind: 'herb', x: 900, y: 1300 }, { kind: 'herb', x: 1750, y: 950 },
    { kind: 'herb', x: 660, y: 1080 }, { kind: 'herb', x: 3950, y: 2280 },
    { kind: 'coin', x: 1400, y: 1450 }, { kind: 'coin', x: 2120, y: 1180 },
    { kind: 'coin', x: 620, y: 860 }, { kind: 'coin', x: 3220, y: 940 },
  ],
  particles: [], floaters: [],
  quest: 0, crankTurns: 0, windmillOn: false, beaconLit: false,
  discovered: new Set(['village']), placeName: 'Ember Village',
  route: null, prompt: null, dialogue: null, dialogueNpc: null,
  toast: null, swing: 0, swingCd: 0, dashCd: 0, music: true,
};
state.route = questTarget(state);

const keys = new Set();
const mouse = { x: VIEW.w / 2, y: VIEW.h / 2, down: false };
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (!e.repeat) onKey(k);
  keys.add(k);
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
canvas.addEventListener('mousemove', (e) => {
  const r = canvas.getBoundingClientRect();
  mouse.x = (e.clientX - r.left) * (VIEW.w / r.width);
  mouse.y = (e.clientY - r.top) * (VIEW.h / r.height);
});
canvas.addEventListener('mousedown', () => {
  initAudio();
  if (state.mode === 'title') { startGame(); return; }
  mouse.down = true; trySwing();
});
window.addEventListener('mouseup', () => { mouse.down = false; });

function startGame() {
  state.mode = 'play';
  toast('◆ The Dark Beacon — speak with Elder Mira');
}
function toast(text) { state.toast = { text, life: 4.2 }; }
function floater(x, y, text, color = '#ffe9b0') {
  state.floaters.push({ x, y, text, color, life: 1.4 });
}
function burst(x, y, color, n = 16, speed = 130) {
  for (let i = 0; i < n; i++) {
    const a = rand() * 6.283, s = speed * (0.3 + rand() * 0.9);
    state.particles.push({
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40,
      r: 2 + rand() * 3.5, color, life: 0.7 + rand() * 0.7, grav: 160,
    });
  }
}

function onKey(k) {
  initAudio();
  if (state.mode === 'title' && (k === 'enter' || k === ' ')) { startGame(); return; }
  if (state.mode === 'victory' && k === 'enter') { state.mode = 'play'; return; }
  if (state.mode === 'dead' && k === 'enter') { respawn(); return; }
  if (k === 'm' && (state.mode === 'play' || state.mode === 'map')) {
    state.mode = state.mode === 'map' ? 'play' : 'map'; return;
  }
  if (k === 'escape' && state.mode === 'map') { state.mode = 'play'; return; }
  if (state.mode !== 'play') return;
  if (k === 'p') state.paused = !state.paused;
  if (k === 'j') trySwing();
  if (k === 'e') interact();
  if (k === 'f') toggleMount();
  if (k === 'h') eatHerb();
  if (k === ' ' && state.dashCd <= 0 && !state.mount) {
    const p = state.player;
    p.x += (p.vx || p.face * 200) * 0.55;
    p.y += p.vy * 0.55;
    state.dashCd = 0.9;
    burst(p.x, p.y + 14, 'rgba(255,255,255,.8)', 10, 70);
  }
}

function respawn() {
  const p = state.player;
  p.x = 1180; p.y = 1600; p.hp = p.maxHp; state.mount = null;
  state.mode = 'play'; toast('You wake in Ember Village. The route still glows.');
}

function eatHerb() {
  const p = state.player;
  if (p.herbs <= 0) { toast('No herbs — gather green sprigs in the wild'); return; }
  if (p.hp >= p.maxHp) { toast('Already at full health'); return; }
  p.herbs--; p.hp = Math.min(p.maxHp, p.hp + 45);
  floater(p.x, p.y - 56, '+45 HP', '#8fe388'); sfx.coin();
}

function toggleMount() {
  const p = state.player;
  if (state.mount) {
    if (state.mount === 'boat' && isWater(p.x, p.y)) {
      toast('Sail to shore or the island before stepping off'); return;
    }
    if (state.mount === 'horse') Object.assign(state.horse, { x: p.x + 44 * p.face, y: p.y + 10, face: p.face });
    if (state.mount === 'boat') Object.assign(state.boat, { x: p.x, y: p.y, face: p.face });
    state.mount = null; toast('Dismounted'); return;
  }
  if (Math.hypot(state.horse.x - p.x, state.horse.y - p.y) < 86) {
    state.mount = 'horse'; sfx.neigh(); toast('🐴 Riding — Shift to gallop, F to dismount'); return;
  }
  if (Math.hypot(state.boat.x - p.x, state.boat.y - p.y) < 96) {
    state.mount = 'boat'; p.x = state.boat.x; p.y = state.boat.y;
    sfx.splash(); toast('⛵ Sailing — steer with WASD, F at shore'); return;
  }
  toast('No horse or boat nearby');
}

function trySwing() {
  if (state.mode !== 'play' || state.swingCd > 0 || state.mount) return;
  state.swing = 1; state.swingCd = 0.38; sfx.swing();
  const p = state.player;
  const aimX = state.cam.x + mouse.x, aimY = state.cam.y + mouse.y;
  p.face = aimX >= p.x ? 1 : -1;
  for (const e of state.enemies) {
    if (e.dead) continue;
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < 104 + e.r) {
      const dmg = 16 + p.level * 3 + Math.floor(rand() * 8);
      e.hp -= dmg; e.flash = 0.16;
      e.x += ((e.x - p.x) / (d || 1)) * 26; e.y += ((e.y - p.y) / (d || 1)) * 26;
      floater(e.x, e.y - 58, `-${dmg}`, '#ffd65a'); sfx.hit();
      burst(e.x, e.y - 10, '#ffe9b0', 8, 110);
      if (e.hp <= 0) killEnemy(e);
    }
  }
}

function gainXp(n) {
  const p = state.player;
  p.xp += n;
  while (p.xp >= p.xpNext) {
    p.xp -= p.xpNext; p.level++; p.xpNext = Math.floor(p.xpNext * 1.55);
    p.maxHp += 16; p.hp = p.maxHp;
    toast(`⭐ Level ${p.level}! Max HP up, sword stronger`);
    burst(p.x, p.y - 30, '#ffd65a', 34, 170); sfx.quest();
  }
}

function killEnemy(e) {
  e.dead = true;
  burst(e.x, e.y - 12, e.kind === 'guardian' ? '#7df0ff' : '#b8e986', 30, 190);
  const coins = e.kind === 'guardian' ? 120 : 8 + Math.floor(rand() * 14);
  state.player.coins += coins;
  floater(e.x, e.y - 76, `+${coins} coins`, '#ffd23e');
  gainXp(e.kind === 'guardian' ? 90 : e.kind === 'wolf' ? 26 : 16);
  if (rand() < 0.45) state.pickups.push({ kind: 'heart', x: e.x + 20, y: e.y + 16 });
  if (e.kind === 'guardian' && state.quest === 3) advanceQuest('🗝 The Guardian falls — you take the Ember Key');
  setTimeout(() => { if (e.kind !== 'guardian') { e.dead = false; e.hp = e.maxHp; e.x = e.homeX; e.y = e.homeY; } }, 45000);
}

function advanceQuest(message) {
  state.quest++;
  sfx.quest();
  toast(message);
  const q = QUESTS[state.quest];
  if (q && state.quest < QUESTS.length - 1)
    setTimeout(() => toast(`◆ New quest — ${q.title}: ${q.text}`), 2600);
  state.route = questTarget(state);
}

function interact() {
  const p = state.player;
  if (state.dialogue) {
    const npc = state.dialogueNpc;
    const lines = NPC_LINES[npc.id];
    npc.line++;
    if (npc.line >= lines.length) {
      state.dialogue = null; npc.line = 0;
      if (npc.id === 'mira' && state.quest === 0)
        advanceQuest('🗺 Mira marks your map — gather 5 Star Shards');
    } else state.dialogue = lines[npc.line];
    return;
  }
  for (const npc of state.npcs) {
    if (Math.hypot(npc.x - p.x, npc.y - p.y) < 92) {
      state.dialogueNpc = npc; npc.line = 0;
      state.dialogue = NPC_LINES[npc.id][0];
      npc.face = p.x >= npc.x ? 1 : -1;
      return;
    }
  }
  // Windmill crank.
  if (Math.hypot(2120 - p.x, 1090 - p.y) < 110 && !state.windmillOn) {
    state.crankTurns++; sfx.crank();
    burst(2120, 1010, '#ffe9b0', 12, 90);
    if (state.crankTurns >= 3) {
      state.windmillOn = true; state.player.coins += 60;
      if (state.quest === 2) advanceQuest('✦ The sails turn! +60 coins — now face the Ruin Guardian');
      else toast('✦ The windmill sails turn again! +60 coins');
    } else toast(`Crank turns… ${state.crankTurns}/3 — keep going (E)`);
    return;
  }
  // Lighthouse beacon.
  if (Math.hypot(760 - p.x, 3290 - p.y) < 130 && !state.beaconLit) {
    if (state.quest < 4) {
      toast(state.quest < 1 ? 'The lens is shattered. Elder Mira knows more.'
        : 'The lens needs 5 Star Shards and the Ember Key first.');
      return;
    }
    state.beaconLit = true; sfx.beacon();
    for (let i = 0; i < 5; i++)
      setTimeout(() => burst(760 + (rand() - 0.5) * 700, 3050 - rand() * 260,
        ['#ffd65a', '#7df0ff', '#f28bb4', '#8fe388'][i % 4], 42, 230), i * 320);
    state.quest = 5; state.route = null;
    setTimeout(() => { state.mode = 'victory'; }, 1500);
    return;
  }
  // Island shrine chest.
  if (Math.hypot(1520 - p.x, 2380 - p.y) < 96 && !state.chestOpened) {
    state.chestOpened = true; state.player.coins += 150; gainXp(40);
    toast('🎁 Island shrine chest: +150 coins!'); sfx.coin(); return;
  }
  toast('Nothing to use here — follow the golden route ◆');
}

function blocked(x, y, r) {
  if (x < 46 || y < 46 || x > WORLD.w - 46 || y > WORLD.h - 30) return true;
  const water = isWater(x, y);
  if (state.mount === 'boat') return !water && Math.hypot(x - 1520, y - 2380) > 130;
  if (water) return true;
  for (const c of SOLID) {
    if (Math.abs(c.x - x) > 90 || Math.abs(c.y - y) > 90) continue;
    if (Math.hypot(c.x - x, c.y - y) < c.r + r * 0.55) return true;
  }
  return false;
}

function updatePlayer(dt) {
  const p = state.player;
  let dx = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
  let dy = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0);
  const len = Math.hypot(dx, dy) || 1; dx /= len; dy /= len;
  const sprint = keys.has('shift') && p.stamina > 1;
  const base = state.mount === 'horse' ? (sprint ? 470 : 330)
    : state.mount === 'boat' ? 300 : sprint ? 330 : 215;
  p.moving = dx !== 0 || dy !== 0;
  if (p.moving) {
    p.vx = dx * base; p.vy = dy * base;
    if (dx !== 0) p.face = dx > 0 ? 1 : -1;
    p.walk += dt * (state.mount === 'horse' ? 11 : 9);
    const nx = p.x + p.vx * dt, ny = p.y + p.vy * dt;
    if (!blocked(nx, p.y, 20)) p.x = nx;
    if (!blocked(p.x, ny, 20)) p.y = ny;
    if (sprint && state.mount !== 'boat') p.stamina = Math.max(0, p.stamina - dt * 24);
    if (state.mount === 'boat' && rand() < 0.5)
      state.particles.push({ x: p.x - p.face * 44, y: p.y + 16, vx: -p.vx * 0.25, vy: 12,
        r: 3 + rand() * 4, color: 'rgba(255,255,255,.75)', life: 0.8, grav: 0 });
    if (state.mount === 'horse' && rand() < 0.35)
      state.particles.push({ x: p.x - p.face * 30, y: p.y + 24, vx: -p.vx * 0.18, vy: -18,
        r: 3 + rand() * 4, color: 'rgba(196,168,120,.7)', life: 0.7, grav: -30 });
  } else { p.vx = 0; p.vy = 0; }
  if (!sprint) p.stamina = Math.min(100, p.stamina + dt * 17);
  if (state.mount === 'horse') Object.assign(state.horse, { x: p.x, y: p.y, face: p.face, moving: p.moving, walk: p.walk });
  if (state.mount === 'boat') Object.assign(state.boat, { x: p.x, y: p.y, face: p.face, moving: p.moving });
  p.hurtCd = Math.max(0, p.hurtCd - dt);
  state.swing = Math.max(0, state.swing - dt * 3.4);
  state.swingCd = Math.max(0, state.swingCd - dt);
  state.dashCd = Math.max(0, state.dashCd - dt);
  // Camera with look-ahead toward movement / aim.
  const tx = p.x - VIEW.w / 2 + p.vx * 0.32, ty = p.y - VIEW.h / 2 + p.vy * 0.32;
  state.cam.x += (tx - state.cam.x) * Math.min(1, dt * 4.2);
  state.cam.y += (ty - state.cam.y) * Math.min(1, dt * 4.2);
  state.cam.x = Math.max(0, Math.min(WORLD.w - VIEW.w, state.cam.x));
  state.cam.y = Math.max(0, Math.min(WORLD.h - VIEW.h, state.cam.y));
}

function updateWorld(dt) {
  const p = state.player;
  state.clock = (state.clock + dt / 26) % 24; // a full day ≈ 10.4 minutes
  const c = state.clock;
  state.darkness = c < 5 || c > 20 ? 1 : c < 7 ? (7 - c) / 2 : c > 18 ? (c - 18) / 2 : 0;
  state.warmth = Math.max(0, 1 - Math.min(Math.abs(c - 6.4), Math.abs(c - 18.6)) / 1.6);
  // Enemies: wander, chase, bite.
  for (const e of state.enemies) {
    if (e.dead) continue;
    e.flash = Math.max(0, e.flash - dt); e.biteCd = Math.max(0, e.biteCd - dt);
    const d = Math.hypot(p.x - e.x, p.y - e.y);
    const aggro = e.kind === 'guardian' ? 430 : 300;
    let tx = 0, ty = 0, speed = 0;
    if (d < aggro && state.mount !== 'boat') {
      tx = (p.x - e.x) / (d || 1); ty = (p.y - e.y) / (d || 1);
      speed = e.kind === 'guardian' ? 108 : e.kind === 'wolf' ? 168 : 92;
      if (d < e.r + 34 && e.biteCd <= 0 && p.hurtCd <= 0) {
        const dmg = e.kind === 'guardian' ? 18 : e.kind === 'wolf' ? 11 : 8;
        p.hp -= dmg; p.hurtCd = 0.85; e.biteCd = 1.05;
        floater(p.x, p.y - 62, `-${dmg} HP`, '#ff9a8a'); sfx.hurt();
        burst(p.x, p.y - 16, '#f2546a', 10, 110);
        if (p.hp <= 0) { p.hp = 0; state.mode = 'dead'; }
      }
    } else {
      const home = Math.hypot(e.homeX - e.x, e.homeY - e.y);
      if (home > 60) { tx = (e.homeX - e.x) / home; ty = (e.homeY - e.y) / home; speed = 55; }
      else if (rand() < 0.006) { e.wanderA = rand() * 6.283; }
      if (e.wanderA !== undefined && home <= 60) {
        tx = Math.cos(e.wanderA); ty = Math.sin(e.wanderA); speed = 34;
      }
    }
    e.moving = speed > 0 && d > e.r + 26;
    if (e.moving) {
      e.walk += dt * 8;
      if (tx !== 0) e.face = tx > 0 ? 1 : -1;
      const nx = e.x + tx * speed * dt, ny = e.y + ty * speed * dt;
      if (!isWater(nx, e.y)) e.x = nx;
      if (!isWater(e.x, ny)) e.y = ny;
    }
  }
  // Shards and pickups.
  for (const s of state.shards) {
    if (!s.taken && Math.hypot(s.x - p.x, s.y - p.y) < 52) {
      s.taken = true; p.shards++; sfx.shard();
      burst(s.x, s.y - 18, '#bdf0ff', 26, 160);
      floater(s.x, s.y - 66, `✦ Star Shard ${p.shards}/12`, '#bdf0ff');
      gainXp(18);
      if (state.quest === 1 && p.shards >= 5)
        advanceQuest('✦ Five shards hum together — the lens is whole. To Windmill Hill!');
      else if (p.shards === 12) toast('🌟 All 12 Star Shards found — true Wanderer!');
      state.route = questTarget(state);
    }
  }
  state.pickups = state.pickups.filter((pk) => {
    if (Math.hypot(pk.x - p.x, pk.y - p.y) > 46) return true;
    if (pk.kind === 'coin') { p.coins += 12; floater(pk.x, pk.y - 40, '+12 coins', '#ffd23e'); sfx.coin(); }
    if (pk.kind === 'heart') { p.hp = Math.min(p.maxHp, p.hp + 30); floater(pk.x, pk.y - 40, '+30 HP', '#8fe388'); sfx.coin(); }
    if (pk.kind === 'herb') { p.herbs++; floater(pk.x, pk.y - 40, '+1 herb (H)', '#a8e063'); sfx.coin(); }
    return false;
  });
  // Landmark discovery + place name.
  let nearest = null, nd = 1e9;
  for (const lm of LANDMARKS) {
    const d = Math.hypot(lm.x - p.x, lm.y - p.y);
    if (d < nd) { nd = d; nearest = lm; }
    if (d < 340 && !state.discovered.has(lm.id)) {
      state.discovered.add(lm.id); gainXp(14);
      toast(`🗺 Discovered ${lm.name} — ${lm.blurb}`);
      burst(p.x, p.y - 40, '#ffe9b0', 20, 130);
    }
  }
  state.placeName = nd < 520 ? nearest.name : biomeLabel(biomeAt(p.x, p.y));
  // Interact prompt.
  state.prompt = null;
  if (!state.dialogue) {
    for (const npc of state.npcs)
      if (Math.hypot(npc.x - p.x, npc.y - p.y) < 92) state.prompt = `E — Talk to ${npc.name}`;
    if (!state.prompt && Math.hypot(2120 - p.x, 1090 - p.y) < 110 && !state.windmillOn)
      state.prompt = `E — Turn the windmill crank (${state.crankTurns}/3)`;
    if (!state.prompt && Math.hypot(760 - p.x, 3290 - p.y) < 130 && !state.beaconLit)
      state.prompt = 'E — Light the Beacon Lighthouse';
    if (!state.prompt && Math.hypot(1520 - p.x, 2380 - p.y) < 96 && !state.chestOpened)
      state.prompt = 'E — Open the island shrine chest';
    if (!state.prompt && !state.mount && Math.hypot(state.horse.x - p.x, state.horse.y - p.y) < 86)
      state.prompt = 'F — Ride your horse 🐴';
    if (!state.prompt && !state.mount && Math.hypot(state.boat.x - p.x, state.boat.y - p.y) < 96)
      state.prompt = 'F — Sail the boat ⛵';
  }
  // Ambient particles by biome and time.
  if (rand() < 0.5) {
    const b = biomeAt(p.x, p.y);
    const kind = b === 'snow' ? ['#ffffff', 26, 3]
      : b === 'desert' ? ['rgba(232,196,120,.8)', 60, 2.4]
      : b === 'forest' ? ['rgba(150,210,110,.85)', 30, 3]
      : state.darkness > 0.5 ? ['rgba(255,240,150,.95)', 16, 2.6] : null;
    if (kind) state.particles.push({
      x: state.cam.x + rand() * VIEW.w, y: state.cam.y + rand() * VIEW.h,
      vx: (rand() - 0.3) * kind[1], vy: kind[1] * (0.4 + rand() * 0.6),
      r: kind[2] * (0.6 + rand() * 0.8), color: kind[0], life: 2.6, grav: 0,
    });
  }
  for (const pt of state.particles) {
    pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += (pt.grav || 0) * dt; pt.life -= dt;
  }
  state.particles = state.particles.filter((pt) => pt.life > 0).slice(-420);
  for (const f of state.floaters) { f.y -= dt * 42; f.life -= dt; }
  state.floaters = state.floaters.filter((f) => f.life > 0);
  if (state.toast) state.toast.life -= dt;
  state.route = questTarget(state);
}

function biomeLabel(b) {
  return { meadow: 'Ember Meadows', forest: 'Pinewatch Forest', snow: 'Frostpeak Snowfields',
           desert: 'Sunscar Desert', coast: 'Gull Coast', lake: 'Mirror Lake', sea: 'The Open Sea' }[b] || 'The Emberwild';
}

// Deterministic scenes for screenshots: ?shot=cover|map|ride|sail
function applyShot(name) {
  const p = state.player;
  state.mode = 'play';
  if (name === 'cover') {
    p.x = 1180; p.y = 1580; p.face = 1; p.shards = 2; p.coins = 87; p.level = 3;
    p.hp = 92; p.maxHp = 132; p.xp = 34; p.xpNext = 90;
    state.quest = 1; state.clock = 10.2;
    state.horse.x = 1310; state.horse.y = 1540; state.horse.face = -1;
    state.dialogue = NPC_LINES.mira[1]; state.dialogueNpc = state.npcs[0];
  } else if (name === 'map') {
    p.x = 1900; p.y = 1450; p.shards = 5; p.level = 4; state.quest = 2; state.clock = 11;
    state.discovered = new Set(['village', 'windmill', 'pinewatch', 'lake', 'harbor', 'lighthouse']);
    state.mode = 'map';
  } else if (name === 'ride') {
    p.x = 1860; p.y = 1160; p.face = 1; p.moving = true; p.vx = 330; p.walk = 2.2;
    p.shards = 5; p.level = 4; p.coins = 164; state.quest = 2; state.clock = 16.8;
    state.mount = 'horse';
    state.discovered.add('windmill');
  } else if (name === 'sail') {
    p.x = 1140; p.y = 3400; p.face = -1; p.moving = true; p.vx = -200;
    p.shards = 8; p.level = 6; p.coins = 342; p.hp = 128; p.maxHp = 164;
    state.quest = 4; state.clock = 18.7; state.beaconLit = true; state.windmillOn = true;
    state.mount = 'boat';
    state.discovered = new Set(LANDMARKS.map((l) => l.id));
  }
  state.cam.x = Math.max(0, Math.min(WORLD.w - VIEW.w, p.x - VIEW.w / 2));
  state.cam.y = Math.max(0, Math.min(WORLD.h - VIEW.h, p.y - VIEW.h / 2));
  state.darkness = state.clock > 18 ? (state.clock - 18) / 2 : 0;
  state.warmth = name === 'sail' ? 0.85 : name === 'ride' ? 0.35 : 0;
  state.route = questTarget(state);
  state.placeName = name === 'cover' ? 'Ember Village' : name === 'ride' ? 'Windmill Hill'
    : name === 'sail' ? 'Lighthouse Coast' : 'Ember Meadows';
}
const shot = new URLSearchParams(location.search).get('shot');
if (shot) applyShot(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  state.time += dt;
  if (state.mode === 'play' && !state.paused) {
    state.elapsed += dt;
    updatePlayer(dt); updateWorld(dt);
    updateMusic(dt, state.music);
  } else if (state.mode === 'title') {
    // Slow scenic pan over the village behind the title.
    state.cam.x = 540 + Math.sin(state.time * 0.05) * 130;
    state.cam.y = 1080 + Math.cos(state.time * 0.04) * 70;
    state.clock = 10.4; state.darkness = 0; state.warmth = 0.15;
  }
  drawWorld(ctx, state, VIEW);
  if (state.mode === 'play' || state.mode === 'victory' || state.mode === 'dead') drawHud(ctx, state, VIEW);
  if (state.mode === 'map') { drawHud(ctx, state, VIEW); drawFullMap(ctx, state, VIEW); }
  if (state.mode === 'title') drawTitle(ctx, state, VIEW);
  if (state.mode === 'victory') drawVictory(ctx, state, VIEW);
  if (state.mode === 'dead') {
    ctx.fillStyle = 'rgba(30,8,8,.55)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.textAlign = 'center'; ctx.fillStyle = '#ffb0a0';
    ctx.font = 'bold 52px Georgia, serif';
    ctx.fillText('The wild claims another wanderer…', VIEW.w / 2, 360);
    ctx.fillStyle = '#fff7e0'; ctx.font = '24px Georgia, serif';
    ctx.fillText('Press Enter to wake in Ember Village', VIEW.w / 2, 420);
    ctx.textAlign = 'left';
  }
  if (state.paused && state.mode === 'play') {
    ctx.fillStyle = 'rgba(10,16,14,.5)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.textAlign = 'center'; ctx.fillStyle = '#ffe9b0';
    ctx.font = 'bold 44px Georgia, serif';
    ctx.fillText('Paused — P to resume', VIEW.w / 2, 400); ctx.textAlign = 'left';
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
