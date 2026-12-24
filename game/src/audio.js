// audio.js — tiny synthesized sounds and a gentle plucked-string loop.
// Everything is generated with WebAudio; the game ships no audio files.

let ctx = null, master = null, musicTimer = 0, step = 0;
const SCALE = [262, 294, 330, 392, 440, 523, 587, 659];
const MELODY = [0, 2, 4, 2, 5, 4, 2, 1, 0, 2, 4, 7, 5, 4, 2, -1];

export function initAudio() {
  if (ctx) { ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
  } catch { ctx = null; }
}

function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  g.gain.setValueAtTime(vol, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  o.connect(g); g.connect(master); o.start(); o.stop(ctx.currentTime + dur);
}

export const sfx = {
  swing: () => tone(620, 0.12, 'triangle', 0.12, 180),
  hit:   () => tone(160, 0.15, 'square', 0.14, 70),
  hurt:  () => tone(220, 0.25, 'sawtooth', 0.12, 110),
  coin:  () => { tone(988, 0.09, 'sine', 0.16); setTimeout(() => tone(1319, 0.16, 'sine', 0.16), 70); },
  shard: () => [659, 880, 1175].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'sine', 0.16), i * 90)),
  quest: () => [392, 523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'triangle', 0.18), i * 120)),
  splash:() => tone(300, 0.3, 'sine', 0.1, 90),
  neigh: () => tone(520, 0.35, 'triangle', 0.14, 760),
  crank: () => tone(140, 0.2, 'square', 0.1, 90),
  beacon:() => [523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => tone(f, 0.8, 'sine', 0.18), i * 160)),
};

export function updateMusic(dt, enabled) {
  if (!ctx || !enabled) return;
  musicTimer -= dt;
  if (musicTimer <= 0) {
    musicTimer = 0.42;
    const note = MELODY[step % MELODY.length]; step++;
    if (note >= 0) tone(SCALE[note], 0.9, 'triangle', 0.055);
    if (step % 8 === 0) tone(SCALE[0] / 2, 1.8, 'sine', 0.07);
  }
}
