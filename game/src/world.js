// world.js — the Emberwild itself: size, biomes, landmarks, roads, water,
// scenery placement and the pre-rendered terrain the camera slides over.

export const WORLD = { w: 4800, h: 3600 };

export const LANDMARKS = [
  { id: 'village',   name: 'Ember Village',    x: 1180, y: 1520, icon: '⌂', blurb: 'Home of Elder Mira and the stable.' },
  { id: 'windmill',  name: 'Windmill Hill',    x: 2120, y: 1020, icon: '✦', blurb: 'Its sails stopped turning a week ago.' },
  { id: 'pinewatch', name: 'Pinewatch Forest', x: 620,  y: 820,  icon: '♣', blurb: 'Wolves den between the old pines.' },
  { id: 'frostpeak', name: 'Frostpeak',        x: 2480, y: 400,  icon: '▲', blurb: 'Snowfields above the cloud line.' },
  { id: 'ruins',     name: 'Ruins of Vael',    x: 3220, y: 820,  icon: '♜', blurb: 'A guardian still walks the broken court.' },
  { id: 'oasis',     name: 'Sunscar Oasis',    x: 4020, y: 2140, icon: '☀', blurb: 'Palms and sweet water in the dunes.' },
  { id: 'lake',      name: 'Mirror Lake',      x: 1520, y: 2380, icon: '≈', blurb: 'Sail to the island shrine.' },
  { id: 'harbor',    name: 'Gull Harbor',      x: 2050, y: 3180, icon: '⚓', blurb: 'Boats, nets and salt air.' },
  { id: 'lighthouse',name: 'Beacon Lighthouse',x: 760,  y: 3220, icon: '☼', blurb: 'Dark since the storm. Light it again.' },
  { id: 'cave',      name: 'Crystal Hollow',   x: 3620, y: 1520, icon: '◆', blurb: 'Shards hum inside the rock.' },
];

// Roads the route line follows loosely; drawn as worn dirt paths.
export const ROADS = [
  [[760, 3220], [980, 2720], [1180, 1520], [1650, 1220], [2120, 1020], [2620, 900], [3220, 820]],
  [[1180, 1520], [1520, 2050], [1880, 2720], [2050, 3180]],
  [[2120, 1020], [2320, 640], [2480, 400]],
  [[3220, 820], [3480, 1220], [3620, 1520], [3880, 1880], [4020, 2140]],
  [[1180, 1520], [860, 1180], [620, 820]],
  [[2050, 3180], [2900, 3260], [3800, 3000], [4020, 2140]],
];

export const LAKE = { x: 1520, y: 2380, rx: 720, ry: 430 };
export const ISLAND = { x: 1520, y: 2380, r: 150 };

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function biomeAt(x, y) {
  if (y > 3320) return 'sea';
  if (inLake(x, y) && !onIsland(x, y)) return 'lake';
  if (y < 620 - Math.abs(x - 2480) * 0.08) return 'snow';
  if (x > 3350 && y > 1250) return 'desert';
  if (x < 1150 && y < 1500) return 'forest';
  if (y > 3050) return 'coast';
  return 'meadow';
}

export function inLake(x, y) {
  const dx = (x - LAKE.x) / LAKE.rx, dy = (y - LAKE.y) / LAKE.ry;
  return dx * dx + dy * dy < 1;
}
export function onIsland(x, y) {
  return Math.hypot(x - ISLAND.x, y - ISLAND.y) < ISLAND.r;
}
export function isWater(x, y) {
  return y > 3340 || (inLake(x, y) && !onIsland(x, y));
}

// ---- scenery -------------------------------------------------------------
const rng = mulberry(20261224);
export const TREES = [], ROCKS = [], FLOWERS = [], HOUSES = [], LAMPS = [];

function scatter(list, count, place) {
  let guard = count * 30;
  while (list.length < count && guard-- > 0) {
    const x = 80 + rng() * (WORLD.w - 160), y = 80 + rng() * (WORLD.h - 260);
    const item = place(x, y);
    if (item) list.push(item);
  }
}
scatter(TREES, 520, (x, y) => {
  const b = biomeAt(x, y);
  if (b === 'lake' || b === 'sea' || b === 'desert' || b === 'coast') return null;
  if (Math.hypot(x - 1180, y - 1520) < 330) return null;      // keep the village clear
  if (Math.hypot(x - 3220, y - 820) < 260) return null;       // ruins court
  const kind = b === 'snow' ? 'pine-snow' : b === 'forest' || rng() < 0.45 ? 'pine' : 'oak';
  return { x, y, r: 16 + rng() * 14, kind, sway: rng() * 6.28 };
});
scatter(ROCKS, 170, (x, y) => {
  const b = biomeAt(x, y);
  if (b === 'lake' || b === 'sea') return null;
  return { x, y, r: 10 + rng() * 22, seed: rng() * 6.28, snow: b === 'snow' };
});
scatter(FLOWERS, 700, (x, y) => {
  const b = biomeAt(x, y);
  if (b !== 'meadow' && b !== 'forest' && b !== 'coast') return null;
  return { x, y, hue: [45, 340, 275, 200, 15][Math.floor(rng() * 5)], s: 2 + rng() * 3 };
});
// Palm ring at the oasis, pines on the island.
for (let i = 0; i < 26; i++) {
  const a = (i / 26) * 6.283, d = 120 + rng() * 190;
  TREES.push({ x: 4020 + Math.cos(a) * d, y: 2140 + Math.sin(a) * d * 0.72, r: 20, kind: 'palm', sway: rng() * 6.28 });
}
for (let i = 0; i < 9; i++) {
  const a = rng() * 6.283, d = 60 + rng() * 70;
  TREES.push({ x: ISLAND.x + Math.cos(a) * d, y: ISLAND.y + Math.sin(a) * d, r: 18, kind: 'pine', sway: rng() * 6.28 });
}

const HOUSE_SPOTS = [
  [1030, 1400, '#b5533c'], [1330, 1380, '#3c6eb5'], [1010, 1660, '#c98a2d'],
  [1360, 1650, '#5d8a4a'], [1180, 1280, '#8a4a7d'], [1960, 3120, '#3c6eb5'],
  [2180, 3100, '#b5533c'], [3920, 2050, '#c98a2d'], [4140, 2240, '#5d8a4a'],
];
for (const [x, y, roof] of HOUSE_SPOTS) HOUSES.push({ x, y, w: 118, h: 92, roof });
for (const road of ROADS) for (let i = 0; i < road.length - 1; i++) {
  const [ax, ay] = road[i], [bx, by] = road[i + 1];
  const steps = Math.floor(Math.hypot(bx - ax, by - ay) / 420);
  for (let s = 1; s <= steps; s++) LAMPS.push({ x: ax + (bx - ax) * s / (steps + 1) + 26, y: ay + (by - ay) * s / (steps + 1) });
}

// Solid circles the player and enemies cannot walk through.
export function colliders() {
  const list = [];
  for (const t of TREES) list.push({ x: t.x, y: t.y + 6, r: 13 });
  for (const r of ROCKS) if (r.r > 16) list.push({ x: r.x, y: r.y, r: r.r * 0.8 });
  for (const h of HOUSES) list.push({ x: h.x, y: h.y, r: 58 });
  list.push({ x: 2120, y: 1020, r: 52 });   // windmill
  list.push({ x: 760, y: 3220, r: 46 });    // lighthouse
  list.push({ x: 3620, y: 1520, r: 60 });   // crystal hollow mouth
  return list;
}

// ---- terrain painting ------------------------------------------------------
function blob(ctx, x, y, rx, ry, color, wobble, rand) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const d = 1 + (rand() - 0.5) * wobble;
    const px = x + Math.cos(a) * rx * d, py = y + Math.sin(a) * ry * d;
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  ctx.fill();
}

export function paintTerrain() {
  const c = document.createElement('canvas');
  c.width = WORLD.w; c.height = WORLD.h;
  const ctx = c.getContext('2d');
  const rand = mulberry(777);
  // Meadow base with soft patchwork fields.
  ctx.fillStyle = '#7fae56'; ctx.fillRect(0, 0, WORLD.w, WORLD.h);
  for (let i = 0; i < 260; i++) {
    const greens = ['#86b85e', '#77a34f', '#8fbf66', '#6f9c4a', '#a8bd5e'];
    blob(ctx, rand() * WORLD.w, 500 + rand() * 2600, 160 + rand() * 380, 110 + rand() * 240,
         greens[i % greens.length], 0.5, rand);
  }
  // Forest floor, desert, snow, coast, sea.
  blob(ctx, 520, 760, 900, 820, '#5d8a4a', 0.35, rand);
  blob(ctx, 4300, 2400, 1150, 1250, '#e3c07a', 0.3, rand);
  blob(ctx, 4050, 1900, 700, 500, '#ecc987', 0.4, rand);
  ctx.fillStyle = '#eef3f6'; ctx.fillRect(0, 0, WORLD.w, 470);
  blob(ctx, 2480, 430, 1500, 330, '#eef3f6', 0.25, rand);
  blob(ctx, 2480, 300, 900, 300, '#ffffff', 0.3, rand);
  ctx.fillStyle = '#ecd9a0'; ctx.fillRect(0, 3060, WORLD.w, 300);
  const sea = ctx.createLinearGradient(0, 3300, 0, WORLD.h);
  sea.addColorStop(0, '#4fa8c9'); sea.addColorStop(1, '#2b6f9e');
  ctx.fillStyle = sea; ctx.fillRect(0, 3330, WORLD.w, WORLD.h - 3330);
  // Dune ridges and snow sparkle.
  ctx.strokeStyle = 'rgba(190,150,80,.5)'; ctx.lineWidth = 5;
  for (let i = 0; i < 46; i++) {
    const x = 3450 + rand() * 1250, y = 1400 + rand() * 1900;
    ctx.beginPath(); ctx.arc(x, y, 60 + rand() * 130, 0.15, 1.5); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  for (let i = 0; i < 500; i++) ctx.fillRect(rand() * WORLD.w, rand() * 560, 3, 3);
  // Mirror Lake + island + oasis pond.
  const lakeGrad = ctx.createRadialGradient(LAKE.x, LAKE.y, 80, LAKE.x, LAKE.y, LAKE.rx);
  lakeGrad.addColorStop(0, '#63b8d6'); lakeGrad.addColorStop(0.8, '#3f93bd'); lakeGrad.addColorStop(1, '#357fa8');
  ctx.fillStyle = '#d9c98e';
  ctx.beginPath(); ctx.ellipse(LAKE.x, LAKE.y, LAKE.rx + 26, LAKE.ry + 22, 0, 0, 6.283); ctx.fill();
  ctx.fillStyle = lakeGrad;
  ctx.beginPath(); ctx.ellipse(LAKE.x, LAKE.y, LAKE.rx, LAKE.ry, 0, 0, 6.283); ctx.fill();
  blob(ctx, ISLAND.x, ISLAND.y, ISLAND.r, ISLAND.r * 0.9, '#86b85e', 0.18, rand);
  blob(ctx, 4020, 2140, 105, 74, '#4fb3c9', 0.15, rand);
  // River from Frostpeak down to the lake.
  ctx.strokeStyle = '#4fa8c9'; ctx.lineCap = 'round';
  ctx.lineWidth = 54; ctx.beginPath();
  ctx.moveTo(2480, 520); ctx.quadraticCurveTo(2250, 1150, 2050, 1650);
  ctx.quadraticCurveTo(1900, 2050, 1980, 2280); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 10; ctx.stroke();
  // Roads: dark edge, worn centre, wheel ruts.
  for (const pass of [[46, '#a98a5a'], [36, '#c2a26e'], [26, '#cdb07c']]) {
    ctx.strokeStyle = pass[1]; ctx.lineWidth = pass[0];
    for (const road of ROADS) {
      ctx.beginPath();
      road.forEach(([x, y], i) => i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y));
      ctx.stroke();
    }
  }
  // Village plaza, harbor dock, stone bridge over the river.
  blob(ctx, 1180, 1520, 240, 190, '#cdb07c', 0.12, rand);
  ctx.fillStyle = '#8a6a44'; ctx.fillRect(1980, 3260, 150, 130);
  ctx.fillStyle = '#75572f';
  for (let i = 0; i < 7; i++) ctx.fillRect(1980, 3268 + i * 18, 150, 5);
  ctx.fillStyle = '#9aa0a4'; ctx.fillRect(1960, 1720, 190, 64);
  ctx.strokeStyle = '#6e7478'; ctx.lineWidth = 4; ctx.strokeRect(1960, 1720, 190, 64);
  // Mountain silhouettes along the north edge.
  for (let x = -100; x < WORLD.w + 100; x += 230) {
    const h = 210 + rand() * 190, w = 300 + rand() * 160;
    ctx.fillStyle = '#8d9aa8';
    ctx.beginPath(); ctx.moveTo(x - w / 2, 330); ctx.lineTo(x, 330 - h); ctx.lineTo(x + w / 2, 330); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(x - w * 0.16, 330 - h * 0.68); ctx.lineTo(x, 330 - h);
    ctx.lineTo(x + w * 0.16, 330 - h * 0.68); ctx.lineTo(x + w * 0.05, 330 - h * 0.58);
    ctx.lineTo(x - w * 0.05, 330 - h * 0.62); ctx.fill();
  }
  return c;
}
