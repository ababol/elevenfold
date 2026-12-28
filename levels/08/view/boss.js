// The Old Nautilus, boss of level 8: a striped shell as high as a house, six short arms in front, two long ones that reach far (model by Astra: deep/boss.glb).
// The rules say where it stands and what it does (boss.mode, boss.t); every joint is worked out here from that. Its front is +z before it is turned along the road, and the hole in its shell is on its +x side: it is mirrored so that this side always faces us.
import * as T from 'three';
import {figure, M} from './models.js';
import {flat} from './flat.js';
import {ease} from './foes.js';
import {sleeping} from './waking.js';
import {MOVES} from './boss-moves.js';
const {PI, sin, cos, min, max, abs, exp} = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), mix = (a, b, t) => a + (b - a) * t, soft = t => { t = clamp(t); return t * t * (3 - 2 * t); };
export const HOOD = -1.34, SHIFT = 1.74; // how far the hood swings up to cover the hole; metres the model stands ahead of boss.x, so that the hole is where the rules have it
const MID = new T.Vector3(0, 4.15, -0.9), ARMS = ['A', 'B', 'C', 'D', 'E', 'F'], V = new T.Vector3(); // the middle of the shell: it rolls about this
export function nautilus() {
  const f = flat(figure('boss'), M.boss.solid); f.life = {name: '', t: 0, yaw: null, tuck: 0, spin: 0, look: [0, 0], swing: 0, lean: 0}; f.has = n => !!f.J[n]; f.shift = f.has('hole') ? SHIFT * TALL : 0; return f;
}
// Each attack is one move by Astra from the first sign to the end of the blow (Arnaud, 2026-12-24: seen by its movement, not by a colour or a sign). The rules' wind-up runs along the start of the move; the rest plays on by itself.
const frame = (list, at) => { const i = min(Math.floor(at), list.length / 3 - 1), j = min(i + 1, list.length / 3 - 1), k = at - i; return [0, 1, 2].map(m => mix(list[i * 3 + m], list[j * 3 + m], k) / 1000); };
function movePlays(o, b, d) {
  const n = b.mode.endsWith('Warn') ? b.mode.slice(0, -4) : ''; if (MOVES[n]) o.move = {n, t: TUNE.boss[b.mode] - b.t}; else if (o.move) { o.move.t += d; if (o.move.t > MOVES[o.move.n].len || !['idle', 'down'].includes(b.mode)) o.move = null; }
  return o.move;
}
export function poseNautilus(f, b, now, dt) {
  if (b.mode === 'roam' || b.mode === 'roar' && b.phase === 1) return sleeping(f, b, now, HOOD);
  const o = f.life, d = min(dt, 0.1), T0 = TUNE.boss, name = b.mode; if (name !== o.name) { o.was = o.name; o.name = name; o.t = 0; } else o.t += d;
  const g = {}, t = o.t, br = sin(now * 1.1), k = clamp(abs(b.x - (o.x ?? b.x)) / max(dt, 0.001) / 60); o.x = b.x; o.go = mix(o.go ?? 0, k, 1 - exp(-d * 5)); const step = b.step * 0.05 * 1.9, warn = T0[b.mode] ? clamp(1 - b.t / T0[b.mode]) : 0;
  // what each part does at rest: the arms never stop searching the sand
  let up = 0, out = 0, curl = 0, long = 0, longOut = 0, jaw = 0.06 + 0.05 * br, head = 0.03 * br, body = 0.02 * br, high = 0.05 * br, side = 0, speed = 7, lash = 1;
  if (name === 'roar' || name === 'rise') { const u = soft(t / 0.25) * (1 - soft((t - 1) / 0.4)); up = 0.9 * u; out = 0.55 * u; jaw = 0.7 * u; head = -0.25 * u; body = -0.13 * u; high = 0.35 * u; long = -0.4 * u; speed = 14; lash = 2.4; }
  else if (name === 'dizzy') { side = 0.10 * sin(t * 4.2); body = 0.06 * sin(t * 3.1); head = 0.14 * sin(t * 4.2 - 0.6); jaw = 0.35; up = -0.12; curl = -0.3; high = -0.12; speed = 9; lash = 0.4; }
  else if (name === 'fallen') { const u = soft(t / 0.8); body = 0.10 * u; side = 0.16 * u; high = -0.55 * u; head = 0.3 * u; jaw = 0.5 * u; up = -0.22 * u; out = 0.35 * u; long = 0.12 * u; longOut = 0.35 * u; speed = 5; lash = 0.15; }
  if (b.flash > 0) { body -= 0.10; head -= 0.16; jaw = 0.75; high += 0.12; speed = 26; }
  const tucks = b.mode === 'roll' ? 1 : b.mode === 'tuckWarn' ? soft((warn - 0.86) / 0.14) : 0; o.tuck += (tucks - o.tuck) * (1 - exp(-d * (tucks < o.tuck ? 8 : 12))); const q = o.tuck;
  g['@body'] = [0, (high + 3.2 * abs(body)) * (1 - q), 0]; // tilted, it stands higher, or its arms go into the sand
  g.body = [body * (1 - q), side * (1 - q), 0.035 * o.go * sin(step)]; g.head = [head * (1 - q) + 0.35 * q, 0, 0]; g['@head'] = [0, -0.1 * q, -1.5 * q]; g.jaw = [jaw * (1 - q), 0, 0]; g.shell = [0.018 * br + 0.03 * o.go * sin(step - 0.8), 0, 0.02 * sin(now * 0.8)];
  ARMS.forEach((n, i) => { const e = i < 3 ? 1 : -1, j = i % 3, w = now * (1.3 + j * 0.23) + i * 1.9, reach = o.go * sin(step + i * 2.1); g['arm' + n + '1'] = [-up + lash * 0.10 * sin(w) - 0.16 * reach + 0.9 * q, e * (out * (0.4 + j * 0.4) + lash * 0.09 * sin(w * 0.8)), 0]; g['arm' + n + '2'] = [-up * 0.35 + curl * 0.6 + lash * 0.16 * sin(w - 0.9) + 0.8 * q, e * lash * 0.10 * sin(w * 0.7 - 0.6), 0]; g['arm' + n + '3'] = [curl * 0.9 + lash * 0.26 * sin(w - 1.8) + 0.9 * q, 0, 0]; });
  for (const [n, e] of [['L', 1], ['R', -1]]) for (let i = 1; i < 6; i++) { const w = now * 0.9 + e - i * 0.75; g['long' + n + i] = [long * (i < 3 ? 0.6 : 0.2) + lash * 0.05 * sin(w), -e * (longOut * (i < 3 ? 0.45 : -0.2) + lash * 0.06 * sin(w * 0.8)) + 0.05 * o.go * sin(step - i), 0]; }
  const move = movePlays(o, b, d); if (move) { const m = MOVES[move.n], at = move.t * 30; for (const k in m.turn) { const v = frame(m.turn[k], at); if (k === 'body' && b.flash > 0) v[0] -= 0.1; g[k] = v; } for (const k in m.move) { const v = frame(m.move[k], at), was = q ? g['@' + k] : [0, 0, 0]; g['@' + k] = v.map((x, i) => x * (1 - q) + was[i] * q); } speed = 45; }
  g.fast = speed; ease(f, g, dt, speed);
  for (const n of ['armA1', 'armB1', 'armC1', 'armD1', 'armE1', 'armF1', 'longL1', 'longR1']) f.J[n]?.scale.setScalar(mix(1, n[0] === 'l' ? 0.22 : 0.34, q)); f.J.head?.scale.setScalar(mix(1, 0.72, q));
  if (f.J.hood) f.J.hood.rotation.x = HOOD * soft(b.hood) + (b.flash > 0 ? 0.12 * sin(now * 50) : 0.02 * br); // exactly as the rules have it: it decides what an arrow meets
  // its eyes follow you; when it is dizzy they turn in circles
  const dx = (p.x - b.x) * b.face * 0.05 - 4, dy = (b.y - p.y) * 0.05 + 1 - 2.7, want = name === 'dizzy' ? [0.35 * sin(now * 9), 0.35 * cos(now * 9)] : name === 'fallen' ? [0.5, 0] : [clamp(-Math.atan2(dy, max(1, dx)), -0.45, 0.45), 0]; for (const i of [0, 1]) o.look[i] += (want[i] - o.look[i]) * (1 - exp(-d * 8)); for (const [n, e] of [['L', 1], ['R', -1]]) if (f.J['pupil' + n]) f.J['pupil' + n].rotation.set(0, e * (name === 'dizzy' ? o.look[1] * 0.45 : -0.14), -e * o.look[0] * 0.2); // minus y on the left looks forward, plus z looks up
  // the shell breaks a piece further with every phase; the hole shines only while it can be hit
  const done = b.mode === 'fallen' ? 3 : b.phase - 1 + b.hits / LEVEL.hits[b.phase - 1]; for (let i = 1; i < 4; i++) { const c = f.J['crack' + i], s = f.J['shard' + i]; let open = soft((done - (i - 1) * 0.9) * 1.4); if (s) { const off = soft(done - i + 1 > 0.98 ? ((o['off' + i] = (o['off' + i] || 0) + d) / 0.5) : (o['off' + i] = 0)); s.scale.setScalar(max(0.0001, 1 - off)); open *= 1 - off; } c?.scale.setScalar(max(0.0001, open)); }
  const open = (b.shut <= 0 || b.again > 0) && b.hood < 0.35 && b.mode !== 'roam' && b.mode !== 'fallen' && !q; o.shine = mix(o.shine ?? 0.4, open ? 1.12 + 0.12 * sin(now * 5) : b.mode === 'fallen' ? 0.0001 : 0.62, 1 - exp(-d * 10)); f.J.hole?.scale.setScalar(max(0.0001, min(1.2, o.shine))); f.open = open;
  // turning: it swings round through us, never with its back to us
  const yaw = (b.face > 0 ? 1 : -1) * (PI / 2 - (b.mode === 'roll' ? 0.05 : 0.27)); if (o.yaw === null) o.yaw = yaw; o.yaw += (yaw - o.yaw) * (1 - exp(-d * 6)); const s = sin(o.yaw) > 0 ? -1 : 1; f.root.rotation.y = o.yaw; f.root.scale.set(s * TALL, TALL, TALL);
  // rolling: the whole of it about the middle of the shell
  const roll = b.mode === 'roll'; if (roll) o.spin = b.spin * (b.face || 1); else o.spin += (Math.round(o.spin / (2 * PI)) * 2 * PI - o.spin) * (1 - exp(-d * 9)); f.rig.rotation.x = o.spin; V.copy(MID).applyEuler(f.rig.rotation); f.rig.position.copy(MID).sub(V); f.rig.position.y -= roll ? 0.05 : 0; f.ahead = f.shift * sin(o.yaw) * (1 - q);
}
