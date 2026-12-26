// The sounds of the deep and of the Old Nautilus. core/sound.js calls these functions for every picture (now, o: what was there now and one picture before; now.own, o.own: what seeBoss returned; a: what the rules asked for).
import {sound} from './sound.js';
/* ---------- water and bubbles, made here from pure tones and noise. No recording needed ---------- */
let noise = null; const hiss = ctx => { if (!noise) { noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate); const n = noise.getChannelData(0); let low = 0; for (let i = 0; i < n.length; i++) { low += (Math.random() * 2 - 1 - low) * 0.3; n[i] = low; } } return noise; };
const HEAR = 520, spot = (x, gain) => { const d = x - p.x, far = Math.abs(d) / HEAR, box = sound.box; if (!box?.bus || !soundOn || far > 1) return null; const ctx = box.bus.context, g = ctx.createGain(), side = ctx.createStereoPanner(); g.gain.value = gain * (1 - far) ** 1.4; side.pan.value = Math.max(-0.8, Math.min(0.8, d / 420)); g.connect(side).connect(box.bus); return {ctx, out: g, end: side}; };
// One bubble of air: a tone that slides up while it dies away. from, to in Hz.
function bloop(q, when, from, to, time, loud, shape = 'sine') { const {ctx, out} = q, t = ctx.currentTime + when, o = ctx.createOscillator(), g = ctx.createGain(); o.type = shape; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + time); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(loud, t + Math.min(0.012, time * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t + time); o.connect(g).connect(out); o.start(t); o.stop(t + time + 0.02); }
function puff(q, when, freq, time, loud, wide = 1.2) { const {ctx, out} = q, t = ctx.currentTime + when, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = hiss(ctx); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = wide; g.gain.setValueAtTime(loud, t); g.gain.exponentialRampToValueAtTime(0.0001, t + time); s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 2, time + 0.05); }
const R = (a, b) => a + Math.random() * (b - a), WET = { // each returns how long it lasts, in seconds
  gurgle: q => { for (let i = 0; i < 6; i++) { const f = R(190, 420); bloop(q, i * 0.1 + R(0, 0.05), f, f * R(1.4, 1.9), R(0.05, 0.1), R(0.10, 0.2)); } return 1; },
  blub: q => { bloop(q, 0, 150, 330, 0.17, 0.5); bloop(q, 0.07, 260, 540, 0.09, 0.22); return 0.4; },
  catchArrow: q => { bloop(q, 0, 520, 940, 0.12, 0.34); bloop(q, 0.05, 1180, 1240, 0.38, 0.13, 'triangle'); bloop(q, 0.11, 1570, 1590, 0.42, 0.09, 'triangle'); return 0.8; },
  pop: q => { puff(q, 0, 2400, 0.05, 1.1, 0.7); bloop(q, 0, 420, 1250, 0.075, 0.55); for (let i = 0; i < 4; i++) { const f = R(600, 1100); bloop(q, 0.06 + i * 0.045 + R(0, 0.03), f, f * 1.6, 0.05, R(0.06, 0.13)); } return 0.6; }};
const wet = (name, x, gain = 1) => { const q = spot(x, gain); if (!q) return; const last = WET[name](q); setTimeout(() => q.end.disconnect(), last * 1000 + 400); if (window.KEEP) (window.heard ||= {})['wet-' + name] = (window.heard['wet-' + name] || 0) + 1; };
const was = new WeakMap(), caught = new WeakSet(), loud = g => g.boss ? 1 : 0.85; let there = new Set(), nextBlip = 1, before = performance.now(), moan = 0, dt = 0;
// Before the shared sounds: springs, bubbles, and what a shell sounds like that lets no arrow in.
export function hearFirst({now, a, at, loop}) {
  const t = performance.now(); dt = Math.min(0.1, (t - before) / 1000); before = t; loop('night-loop', state === 'play' && now.part === 'night' ? 0.16 : 0);
  for (const g of springs) { const k = was.get(g); was.set(g, g.mode); if (k && k !== g.mode && g.mode === 'tell') wet('gurgle', g.x, 0.5 * loud(g)); }
  const alive = new Set(bubbles); for (const b of bubbles) { if (!there.has(b)) wet('blub', b.x, 0.6 * loud(b.from)); if (b.arrow && !caught.has(b)) { caught.add(b); wet('catchArrow', b.x, 1); } } for (const b of there) if (!alive.has(b)) wet('pop', b.x, caught.has(b) ? 1.15 : 0.6); there = alive;
  if (state === 'play' && (nextBlip -= dt) < 0) { nextBlip = R(0.8, 3.2); wet('gurgle', p.x + R(-420, 420), 0.10); }
  if (a.block) { const fin = mobs.find(m => m.ring > 0.2); if (!fin && awake() && Math.abs(boss.x - p.x) < 260) { at('naut-armour', p.x, 0.6); a.block = 0; } }
}
/* ---------- the Old Nautilus: every attack has its own sound in each part of the fight (Arnaud, 2026-12-24; made with ElevenLabs) ---------- */
export const seeBoss = () => ({slapped: boss.slapped > 0, hood: boss.hood > 0.5, up: isle.on});
export function hearBoss({now, o, at}) {
  const b = now.boss, c = o.boss, mine = now.own, old = o.own, bx = boss.x, big = (n, g = 1) => at(n, p.x + Math.max(-260, Math.min(260, bx - p.x)), Math.abs(bx - p.x) < 900 ? g : 0), own = n => big(`naut-${n}-${b.phase}`);
  if (b.awake && !c.awake && b.mode !== 'fallen') big('naut-wake');
  if (b.mode !== c.mode) { if (b.mode === 'roar' && b.phase === c.phase) big('naut-roar'); if (/Warn$/.test(b.mode)) big('naut-' + b.mode.toLowerCase()); if (b.mode === 'roll') own('roll'); if (b.mode === 'rise') big('naut-rise'); if (c.mode === 'roll' && b.mode !== 'fallen') { big('naut-stop'); moan = 0.55; } if (b.mode === 'fallen') big('naut-fall'); }
  if (moan > 0 && (moan -= dt) <= 0 && b.mode === 'dizzy') big('naut-dizzy'); if (old.up && !mine.up && b.mode === 'fallen') big('naut-land'); // the giant bubble bursts and sets the arena down
  if (mine.slapped && !old.slapped) own('slap'); if (b.slammed && !c.slammed) own('sweep'); if (b.phase > c.phase) { big('naut-crack'); setTimeout(() => big('naut-turn'), 260); }
  if (b.step !== c.step && b.awake) big('naut-step', 0.4); if (mine.hood !== old.hood && b.awake) big(mine.hood ? 'naut-shut' : 'naut-open', 0.7);
  if (b.hits > c.hits || b.phase > c.phase || b.mode === 'fallen' && c.mode !== 'fallen') big('naut-hit');
}
