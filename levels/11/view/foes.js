// The four monsters of The Last Hunt (models and movements by Astra: hunt/*.glb, view/hunt-monsters.js). This file only tells the movements what the game is doing.
import * as T from 'three';
import {M} from './models.js';
import {drawn} from './figure.js';
import {createMotion} from './hunt-motion.js';
const {PI, min, max, exp} = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v));
export const file = kind => 'foe-' + kind;
export function foe(kind, tough) { const f = drawn(file(kind)); f.kind = kind; f.edge.value = 0.9; f.tough.value = tough ? 1 : 0; if (kind === 'kite') for (const m of f.meshes) { m.material.color.setRGB(2.3, 2.1, 1.8); m.material.emissive.set('#3a1c08'); } /* it flies in front of the dark hedge */ footing(f); f.motion = createMotion(T, f.J, kind); f.s = {mode: '', t: 0, length: 1, speed: 0, run: 0, ground: true, vy: 0, aim: 0, holds: false, seed: Math.random()}; return f; }
// The movements keep every part above the road, so they want the points of each part. Here a figure is one mesh: this cuts it up again, once per model.
const points = new Map();
function footing(f) {
  let of = points.get(f.model); if (!of) {
    points.set(f.model, of = {}); const g = M[f.model].solid[0], pos = g.attributes.position, joint = g.attributes.skinIndex, lists = f.joints.map(() => []);
    for (let i = 0; i < pos.count; i++) { const k = joint.getX(i), w = f.joints[k].world; lists[k].push(pos.getX(i) - w[0], pos.getY(i) - w[1], pos.getZ(i) - w[2]); }
    f.joints.forEach((j, k) => { if (lists[k].length) of[j.name] = {attributes: {position: new T.BufferAttribute(new Float32Array(lists[k]), 3)}}; });
  }
  for (const n in of) f.J[n].geometry = of[n];
}
// From the state of the rules to the names the movements know.
const BITE = 46; // this near to the arrow the setter dips its head for it
const modeOf = m => { if (m.dead) return 'fallen'; if (m.mode === 'stun') return 'stun'; if (m.fetch) return m.wait2 > 0 ? 'warn' : Math.abs(m.fetch.x - m.x) < BITE ? 'act' : 'walk'; if (m.mode === 'aim') return 'aim';
  if (m.mode === 'warn') return m.kind === 'page' && m.t > MOBS.page.warn * 0.42 ? 'aim' : 'warn'; // the hare first draws, then holds
  return m.mode === 'act' ? 'act' : m.kind === 'kite' || Math.abs(m.vx || 0) > 6 || m.ground === false || m.mode === 'flee' ? 'walk' : 'rest'; };
const LENGTH = {act: {page: 0.3, setter: 0.42, kite: 1.05, boar: 1.15}};
export function poseFoe(f, m, s, dt) {
  const o = f.s, d = min(dt, 0.1), mode = modeOf(m), T0 = MOBS[m.kind], dir = m.face > 0 ? 1 : -1, J = f.J;
  if (f.of !== m) { f.of = m; f.corpse = null; f.fade.value = 0; for (const [ink] of f.look.hulls) ink.visible = true; o.mode = ''; o.t = 0; f.yaw = dir * PI / 2; o.seed = Math.abs(m.sway % 1); }
  if (mode !== o.mode) { const first = !o.mode; o.mode = mode; o.t = 0; o.length = mode === 'aim' ? m.mode === 'aim' ? 0.6 : T0.warn * 0.58 : mode === 'warn' ? m.fetch ? 0.4 : m.kind === 'page' ? T0.warn * 0.42 : T0.warn : mode === 'act' ? m.fetch ? 0.35 : LENGTH.act[m.kind] : mode === 'stun' ? max(0.3, m.t) : mode === 'fallen' ? 1.2 : 1; if (first) f.motion.reset(o); } else o.t += d;
  o.speed = Math.abs(m.vx || 0) * 0.05; o.run = s.run; o.ground = m.ground !== false; o.vy = -(m.vy || 0) * 0.05; o.holds = !!m.holds;
  const q = m.prey && m.prey.x !== undefined ? m.prey : p, dx = Math.abs(q.x - m.x), dy = m.y - 22 - (q.y - 20); o.aim = clamp(-Math.atan2(-dy, max(20, dx)), -0.9, 0.8);
  if (J.arrow) J.arrow.visible = mode === 'aim' || mode === 'warn'; if (J.bolt) J.bolt.visible = !m.dead && !(m.mode === 'act' && m.struck); if (m.kind === 'kite') J.bow.visible = !m.dead;
  f.motion.update(d, o);
  const yaw = dir * (PI / 2 - (m.kind === 'kite' ? 0.34 : 0.3)); f.yaw += (yaw - f.yaw) * (1 - exp(-d * 12)); f.root.rotation.y = f.yaw; f.hot.value = s.warn ? 1 : 0;
}
// Beaten: it falls, lies and fades. The rules have forgotten it by then, so all of this happens to a copy.
export function fallen(f, m, dt, put) {
  const q = f.corpse ||= {...m, down: 0, fell: 0}; if ((q.down += dt) >= 1.25) return false; f.of = q;
  q.fell += 900 * dt; q.y = Math.min(GROUND_Y, q.y + q.fell * dt); q.ground = q.y >= GROUND_Y; q.vy = q.ground ? 0 : q.fell; q.vx = (q.vx || 0) * exp(-dt * 5); q.x += q.vx * dt;
  put(q); poseFoe(f, q, {run: q.walked || 0}, dt); f.flash.w = 0; f.fade.value = clamp((q.down - 0.85) / 0.4); for (const [ink] of f.look.hulls) ink.visible = !f.fade.value; return true;
}
// Where a setter's teeth are, for the arrow it carries.
export const teeth = (f, out) => (f.J.mouth || f.J.jaw).getWorldPosition(out);
