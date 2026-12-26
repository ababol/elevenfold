// The five monsters of The Library of Silk (models silk/foe-*.glb and poses view/monster-poses.js by Astra).
// The rules say what a monster is doing; here that becomes one of Astra's poses and a time t from 0 to 1 in it. Between two poses the joints are blended for a moment, so nothing jumps.
import * as T from 'three';
import {figure, M} from './models.js';
import {flat} from './flat.js';
import {poses} from './monster-poses.js';
const {PI, min, max, exp, floor, sin} = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), soft = t => { t = clamp(t); return t * t * (3 - 2 * t); }, frac = v => v - floor(v);
export const file = kind => 'foe-' + kind;
export function foe(kind, tough) {
  const f = figure(file(kind)); f.kind = kind; f.edge.value = 0.9; f.tough.value = tough ? 1 : 0; f.was = f.joints.map(() => ({q: new T.Quaternion(), p: new T.Vector3(), s: new T.Vector3()})); flat(f, M[f.model].solid);
  if (kind === 'knight' && M.quill) { f.quill = new T.Mesh(M.quill.solid[0], f.meshes[0].material); f.J.nock.add(f.quill); f.quill.visible = false; } return f;
}
// Metres of road one turn of the feet covers; beats of the wings in a second.
const STRIDE = {knight: 1.28, louse: 0.56, press: 0.48, flat: 0.3}, BEAT = {owl: 1.25, moth: 1.7}, WAIT = 0.62; // WAIT: how long it takes aim (rules/library.js)
const FADE = {strike: 0.07, kick: 0.09, dive: 0.12, shoot: 0.03, spit: 0.03, hit: 0.06};
const hold = (t, length) => { const up = 0.13, down = 0.26; return t < up ? 0.5 * soft(t / up) : t > length - down ? 0.5 + 0.5 * soft((t - length + down) / down) : 0.5 + 0.035 * sin(t * 15) * exp(-t * 2); }; // stunned: thrown back, stays so, comes to
// [pose, t] for what the monster is doing now. s: run (metres walked), time (seconds), moving
function pick(f, o, m, s) {
  const flies = f.kind === 'owl' || f.kind === 'moth', done = clamp(o.t / o.length), beat = () => ['move', frac(s.time * BEAT[f.kind])];
  switch (m.mode) {
    case 'stun': return ['hit', hold(o.t, o.length)];
    case 'warn': return ['warn', done];
    case 'aim': return f.kind === 'knight' ? ['draw', done] : f.kind === 'owl' ? ['spit', 0.52 * done] : ['warn', done];
    case 'act': if (f.kind === 'owl') return m.t > 0.42 && m.goal ? ['dive', clamp(o.t / 0.22)] : m.t > 0.2 ? ['strike', clamp((0.62 - m.t) / 0.42)] : beat(); return [f.kind === 'knight' ? 'kick' : 'strike', f.kind === 'knight' ? clamp(o.t / 0.3) : done];
    case 'sew': return ['sew', frac(s.time * 1.5)];
  }
  if (o.shot > 0) return f.kind === 'knight' ? ['shoot', 1 - o.shot / 0.5] : ['spit', 1 - 0.48 * o.shot / 0.5];
  if (flies) return beat(); if (f.kind === 'louse' && m.flat) return ['flat', o.t2 < 0.25 ? o.t2 * 2 : 0.5 + 0.5 * frac(s.run / STRIDE.flat)];
  if (f.kind === 'knight' && o.after > 0) return ['kick', 1 - 0.5 * o.after / 0.16]; return s.moving ? ['move', frac(s.run / STRIDE[f.kind])] : ['idle', 0];
}
export function poseFoe(f, m, s, dt) {
  const o = f.life ||= {}, d = min(dt, 0.1); if (o.of !== m) Object.assign(o, {of: m, mode: '', t: 0, t2: 0, length: 1, pose: '', fade: 0, left: 0, shot: 0, after: 0, open: 0, lean: 0, y: 0, pitch: 0, roll: 0, fresh: true});
  if (m.mode !== o.mode) { if (o.mode === 'aim' && m.mode === 'rest' && !m.at) o.shot = 0.5; else if (m.mode !== 'rest' && m.mode !== 'walk') o.shot = 0; if (o.mode === 'act') o.after = 0.16; o.mode = m.mode; o.t = 0; o.length = max(0.05, m.t || 0.3); } else o.t += dt;
  o.t2 += dt; const [pose, t] = pick(f, o, m, s); o.shot = max(0, o.shot - dt); o.after = max(0, o.after - dt);
  if (pose !== o.pose) { if (pose === 'flat') o.t2 = 0; o.pose = pose; o.fade = o.left = o.fresh ? 0 : FADE[pose] || 0.14; f.joints.forEach((j, i) => { const b = f.J[j.name], w = f.was[i]; w.q.copy(b.quaternion); w.p.copy(b.position); w.s.copy(b.scale); }); o.y0 = o.y; o.p0 = o.pitch; o.r0 = o.roll; }
  const out = poses[f.kind](f.J, pose, t); let {y, pitch, roll} = out;
  if (f.kind === 'press' && ['move', 'idle'].includes(pose)) { o.open += ((m.gap > 0 ? 1 : 0) - o.open) * (1 - exp(-d * 9)); const c = 1 - o.open; f.J.plate.position.y = 0.54 - 0.36 * c; f.J.screw.position.y = 0.71 - 0.36 * c; f.J.screw.rotation.y = -6 * PI * c; } else if (f.kind === 'press') o.open = pose === 'warn' ? t : pose === 'hit' ? 1 : 0;
  if (o.left > 0) { o.left = max(0, o.left - dt); const k = soft(1 - o.left / o.fade); f.joints.forEach((j, i) => { const b = f.J[j.name], w = f.was[i]; b.quaternion.slerpQuaternions(w.q, b.quaternion.clone(), k); b.position.lerpVectors(w.p, b.position, k); b.scale.lerpVectors(w.s, b.scale, k); }); y = o.y0 + (y - o.y0) * k; pitch = o.p0 + (pitch - o.p0) * k; roll = o.r0 + (roll - o.r0) * k; }
  o.y = y; o.pitch = pitch; o.roll = roll; o.fresh = false;
  const dir = m.face > 0 ? 1 : -1, flying = f.kind === 'owl' || f.kind === 'moth'; o.lean += ((flying ? clamp((m.vx || 0) * dir / 400, -0.3, 0.3) : 0) - o.lean) * (1 - exp(-d * 6)); f.rig.position.y = y; f.rig.rotation.set(pitch + o.lean, 0, roll);
  if (f.quill) f.quill.visible = pose === 'draw' && t > 0.15 || pose === 'shoot' && t < 0.13;
  const yaw = dir * (PI / 2 - (flying ? 0.42 : pose === 'draw' || pose === 'shoot' ? 0.14 : 0.32)); f.yaw += (yaw - f.yaw) * (1 - exp(-dt * 12)); f.root.rotation.y = f.yaw; f.hot.value = /warn|draw/.test(pose) ? 1 : 0;
}
