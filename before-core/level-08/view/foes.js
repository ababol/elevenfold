// The six sea monsters of Bubble Trench (models by Astra), moved by their joints. pose() only says where the joints should be; ease() brings them there.
// Feet are placed on the ground and the legs are worked out from them (leg()), so nothing slides: s.run must be metres walked.
import * as T from 'three';
import {figure, M} from './models.js';
import {flat} from './flat.js';
const {PI, sin, cos, min, max, abs, exp, floor} = Math, TAU = PI * 2;
// goal: joint name -> [turn x, y, z] added to its rest pose; '@name' -> [move x, y, z] added to its place.
export function ease(f, goal, dt, speed = 16) { const k = 1 - Math.exp(-dt * speed); for (const j of f.joints) { const b = f.J[j.name], g = goal[j.name], p = goal['@' + j.name]; b.rotation.x += ((g ? g[0] : 0) - b.rotation.x) * k; b.rotation.y += ((g ? g[1] : 0) - b.rotation.y) * k; b.rotation.z += ((g ? g[2] : 0) - b.rotation.z) * k; for (let i = 0; i < 3; i++) { const e = 'xyz'[i], at = j.at[i] + (p ? p[i] : 0); b.position[e] += (at - b.position[e]) * k; } } }
// Metres one full cycle of the feet covers.
export const STRIDE = {flea: 0.62, shrimp: 0.7, skate: 1, slug: 0.9, crab: 0.75, angler: 1};
export const file = kind => 'foe-' + kind;
export function foe(kind, tough) { const f = figure(file(kind)); f.kind = kind; f.edge.value = 0.9; f.tough.value = tough ? 1 : 0; return flat(f, M[f.model].solid); }

/* ---------- small helpers ---------- */
const clamp = (v, a = 0, b = 1) => min(b, max(a, v)), mix = (a, b, t) => a + (b - a) * t, soft = t => { t = clamp(t); return t * t * (3 - 2 * t); }, frac = v => v - floor(v);
const SIDES = [['L', 1], ['R', -1]], V = () => new T.Vector3(), Q = () => new T.Quaternion();
const v0 = V(), v1 = V(), v2 = V(), n0 = V(), n1 = V(), pole = V(), kneeAt = V(), a0 = V(), a1 = V(), c0 = V(), c1 = V(), q0 = Q(), qRoot = Q(), qA = Q(), qB = Q(), qF = Q(), m0 = new T.Matrix4(), m1 = new T.Matrix4(), eu = new T.Euler(), aim = V(), tip = V();
export const spot = (f, name) => f.spots?.[name] || ((f.spots ||= {})[name] = new T.Vector3(...f.joints.find(j => j.name === name).world));
const turn = (q, r) => r ? q.setFromEuler(eu.set(r[0], r[1], r[2])) : q.identity();
const put = (g, name, q) => { eu.setFromQuaternion(q); g[name] = [eu.x, eu.y, eu.z]; };
const frame = (m, a, n) => m.makeBasis(a, n, c0.crossVectors(a, n));
// Two parts, a then b, so that the end that rests at `rest` comes to `goal`. Both places are in the frame of the joint that carries a.
function limb(f, g, a, b, rest, goal) {
  const A = spot(f, a), B = spot(f, b), la = A.distanceTo(B), lb = B.distanceTo(rest);
  v0.subVectors(rest, A).normalize(); pole.subVectors(B, A); pole.addScaledVector(v0, -pole.dot(v0)).normalize(); n0.crossVectors(v0, pole).normalize();
  v1.subVectors(goal, A); const d = clamp(v1.length(), abs(la - lb) + 0.01, (la + lb) * 0.9995); v1.normalize(); q0.setFromUnitVectors(v0, v1); pole.applyQuaternion(q0); n1.copy(n0).applyQuaternion(q0);
  const x = (la * la - lb * lb + d * d) / (2 * d), h = Math.sqrt(max(0, la * la - x * x)); kneeAt.copy(v1).multiplyScalar(x).addScaledVector(pole, h);
  a0.subVectors(B, A).normalize(); a1.copy(kneeAt).normalize(); frame(m0, a0, n0).transpose(); qA.setFromRotationMatrix(frame(m1, a1, n1).multiply(m0));
  a0.subVectors(rest, B).normalize(); a1.copy(v1).multiplyScalar(d).sub(kneeAt).normalize(); frame(m0, a0, n0).transpose(); qB.setFromRotationMatrix(frame(m1, a1, n1).multiply(m0));
  put(g, a, qA); qF.copy(qB); put(g, b, qB.premultiply(q0.copy(qA).invert()));
}
// A leg whose foot rests at `rest` (metres, seen from the feet of the model) and now has to stand at x, y, z more than that, whatever the body does.
// foot: the joint of a foot that keeps its own slope `pitch`, turning about its toes.
export function leg(f, g, root, a, b, rest, x, y, z, foot, pitch = 0) {
  const R = spot(f, root), mv = g['@' + root] || [0, 0, 0]; turn(qRoot, g[root]).invert(); aim.set(rest[0] + x, rest[1] + y, rest[2] + z);
  if (foot) { const F = spot(f, foot); v2.set(F.x - rest[0], F.y - rest[1], F.z - rest[2]); const c = cos(pitch), s = sin(pitch); aim.add(v2.set(v2.x, v2.y * c - v2.z * s, v2.y * s + v2.z * c)); tip.copy(F); } else tip.set(...rest);
  aim.sub(R); aim.x -= mv[0]; aim.y -= mv[1]; aim.z -= mv[2]; aim.applyQuaternion(qRoot).add(R); limb(f, g, a, b, tip, aim);
  if (foot) { turn(qB, [pitch, 0, 0]).premultiply(qRoot).premultiply(qF.invert()); put(g, foot, qB); }
}
// Where a foot is in its step: z from +half to -half while it stands (at the speed of the ground), then forward through the air.
// WAY is the way it travels as the body sees it: the body is turned a little towards the camera, the feet still follow the road.
const OUT = {x: 0, z: 0, y: 0, t: 0, down: true}, WAY = {x: 0, z: 1};
function step(phase, duty, stride) { const p = frac(phase); if (p < duty) { OUT.z = (0.5 - p / duty) * duty * stride; OUT.y = 0; OUT.t = 0; OUT.down = true; } else { const t = (p - duty) / (1 - duty), e = t * t * (3 - 2 * t); OUT.z = (e * 1.08 - 0.04 - 0.5) * duty * stride; OUT.y = sin(PI * t) ** 0.8; OUT.t = t; OUT.down = false; } OUT.x = OUT.z * WAY.x; OUT.z *= WAY.z; return OUT; }
const shake = (t, rate = 13, fade = 3.2) => exp(-t * fade) * sin(t * rate);

/* ---------- what each one does. s has, besides run, moving, warn, act, stun, time: t seconds in this state, go 0..1 walking, sway and bob from springs, air ---------- */
export const FOES = {
  flea: { // an ammonite on two long springs: crouches, shoots up, kicks inside a bubble
    pose(g, m, s, f) {
      const k = s.go, hop = s.run / STRIDE.flea * PI, up = abs(sin(hop)), br = sin(s.time * 2.4); let u = k * up * 0.7, rise = k * 0.26 * up, low = -0.02 + 0.01 * br, bd = 0.2 * u, open = 0.03 * br, jaw = 0.06, arm = 0.08 * br, tail = 0.06 * br, hd = 0.04 * br, crouch = 0; // u: how far the legs are stretched
      if (m.inside) { u = 0.35 + 0.3 * sin(s.time * 15 + m.spawnX); bd = 0; jaw = 0.5; arm = 0.24 * sin(s.time * 17); g.body = [0.6 * sin(s.time * 1.9), 0, 0.9 * sin(s.time * 1.1 + m.spawnX)]; g.fast = 30; }
      else if (s.warn) { crouch = soft(s.t / 0.16); low = -0.072 * crouch; bd = -0.06 * crouch; arm = 0.24 * crouch; jaw = 0.25 * crouch; hd = -0.18 * crouch; tail = -0.3 * crouch; g.fast = 18; }
      else if (s.act || s.air) { u = 1; bd = 0.32; open = -0.05; jaw = 0.55; arm = -0.48; tail = 0.14; hd = -0.18; rise = 0; low = 0; g.fast = 34; }
      else if (s.stun) { const d = shake(s.t); bd = 2.0 + d * 0.3; open = -0.8; u = 0.3 + 0.3 * sin(s.time * 9); jaw = 0.4; arm = 0.2 * sin(s.time * 12); low = 0; g.fast = 14; }
      const thigh = -1.695 * u + 0.2 * crouch, shin = 2.428 * u, foot = s.act || s.air || s.stun || m.inside ? 1.437 * u : clamp(-(thigh + shin), -0.225, 1.437);
      g['@body'] = [0, low + rise + s.bob * 0.05, 0]; g.body ||= [bd + s.sway * 0.15, 0, 0]; g.head = [hd, (1 - k) * 0.25 * sin(s.time * 0.9), 0]; g.jaw = [jaw, 0, 0]; g.shell = [open, 0, 0]; g.tail = [tail, 0, 0]; for (const [n] of SIDES) { g['arm' + n] = [arm, 0, 0]; g['thigh' + n] = [thigh, 0, 0]; g['shin' + n] = [shin, 0, 0]; g['foot' + n] = [foot, 0, 0]; }
    },
  },
  shrimp: { // the duellist: low and long, two arms folded like a spring, then both shoot out at once
    pose(g, m, s, f) {
      const w = s.run / STRIDE.shrimp * TAU, k = s.go, br = sin(s.time * 1.8); let bd = 0.03 * k, a1 = 0.06 * br, a2 = -0.05 * br, tail = 0.10 + 0.06 * sin(s.time * 1.4), nk = 0.04 * br, hd = -0.03 * br, eye = 0.1 * sin(s.time * 2.1), push = 0, high = 0;
      if (s.warn) { const u = soft(s.t / 0.2); bd = -0.16 * u; a1 = 0.42 * u; a2 = -0.33 * u; tail = 0.5 * u; nk = -0.15 * u; hd = -0.2 * u; eye = 0.5 * u; push = -0.12 * u; g.fast = 18; }
      else if (s.act) { const u = soft(s.t / 0.05), back = soft((s.t - 0.14) / 0.2); a1 = mix(0.42, -2.14, u) * (1 - 0.6 * back); a2 = mix(-0.33, 2.56, u) * (1 - 0.6 * back); bd = 0.08 * u; tail = -0.3 * u; nk = 0.2 * u; eye = -0.25; push = 0.3 * u; g.fast = 60; }
      else if (s.stun) { const d = shake(s.t); bd = -0.2 + d * 0.2; a1 = -0.5; a2 = 0.5 + 0.15 * sin(s.time * 6); tail = 0.6 + d * 0.2; nk = 0.2; hd = 0.14 * sin(s.time * 2.4); eye = 0.4 * sin(s.time * 5); }
      else if (s.air) { tail = 0.64; a1 = 0.3; high = 1; }
      if (m.inside) { tail = 0.6 * sin(s.time * 13); g.fast = 40; }
      g['@body'] = [0, 0.02 * k * abs(sin(w)) + s.bob * 0.05, push]; g.body = [bd, 0.05 * k * sin(w), 0]; g.neck = [nk, 0.1 * (1 - k) * sin(s.time * 0.8), 0]; g.head = [hd - bd * 0.5, 0.12 * (1 - k) * sin(s.time * 0.8), 0]; [1, 0.86, 0.6].forEach((q, i) => { g['tail' + (i + 1)] = [clamp(tail, -0.32, 0.64) * q, 0.14 * k * sin(w - i * 0.8), 0]; });
      SIDES.forEach(([n, e], i) => { g['arm' + n + '1'] = [a1, 0, 0]; g['arm' + n + '2'] = [a2, 0, 0]; g['eye' + n] = [eye + 0.06 * sin(s.time * 1.7 + i * 2), 0, 0]; for (let j = 1; j < 4; j++) { const a = w + (j + i) * PI, z = sin(a), y = max(0, cos(a)); g['leg' + n + j] = [0, -e * 0.49 * z * k, e * (0.23 * y * k - 0.2 * high)]; g['foot' + n + j] = [0.235 * z * k, 0, 0]; } });
    },
  },
  skate: { // the glider: long slow strokes that run out into the tips, folded for the drop
    pose(g, m, s, f) {
      const w = s.time * 3.6, b = sin(w), slow = sin(s.time * 1.1); let in_ = 0.06 + 0.34 * b, tip = 0.42 * sin(w - 1.1), pitch = 0.05 - 0.07 * cos(w), roll = 0.06 * slow, jaw = 0, tail = 0.16 * sin(w - 1.6);
      if (m.inside) { in_ = 0.5 + 0.3 * sin(s.time * 11); g.fast = 30; }
      if (s.warn) { const u = soft(s.t / 0.25); in_ = mix(in_, 0.62, u); tip = mix(tip, 0.4, u); pitch = -0.32 * u; jaw = 0.4 * u; g.fast = 16; }
      if (s.act) { const u = m.goal && m.vy > 60 ? 1 : 0; in_ = mix(in_, -0.55, u); tip = mix(tip, -0.5, u); pitch = mix(-0.15, 0.7, u); jaw = 0.5; tail = 0.1; roll = 0; g.fast = 18; }
      if (s.stun) { const d = shake(s.t, 11); in_ = 0.6 + d * 0.3; tip = -0.5; pitch = -0.35; roll = 0.3 * d; tail = 0.4; g.fast = 13; }
      g['@body'] = [0, 0.06 * slow - 0.05 * b, 0]; g.body = [pitch + s.sway * 0.2, 0, roll]; g.jaw = [jaw, 0, 0]; g.head = [-pitch * 0.35, 0, 0]; for (let i = 1; i < 4; i++) g['tail' + i] = [tail * 0.7, 0.18 * sin(s.time * 1.5 - i * 0.7), 0];
      for (const [n, e] of SIDES) { g['wing' + n + '1'] = g['wing' + n] = [0, 0, e * in_]; g['wing' + n + '2'] = g['tip' + n] = [0, 0, e * tip]; g['wing' + n + '3'] = [0, 0, e * tip * 1.1]; }
    },
  },
  slug: { // the wall on its way: the golden fin stands and blocks. When it rears to strike it has to fold the fin
    pose(g, m, s, f) {
      const w = s.run / STRIDE.slug * TAU, k = s.go, br = sin(s.time * 1.1), ring = m.ring > 0 ? sin(s.time * 60) * m.ring * 0.25 : 0, down = m.fold > 0 || s.warn || s.act || s.stun, o = f.life; const was = o.fin ?? 0; o.fin = was + clamp((down ? 1 : 0) - was, -s.dt * 2.4, s.dt * (s.stun ? 7 : 4.5)); const u = soft(o.fin), v = (o.fin - was) / max(s.dt, 0.001);
      let nk = 0.02 * br + 0.05 * k * sin(w), hd = -0.02 * br, eyes = 0.06 * sin(s.time * 1.7), tusk = 0, lean = 0, push = 0;
      if (s.warn) { const q = soft(s.t / 0.35); nk = -0.42 * q; hd = -0.12 * q; eyes = -0.18 * q; tusk = -0.19 * q; lean = -0.16 * q; g.fast = 14; }
      else if (s.act) { const q = soft(s.t / 0.09); nk = mix(-0.42, 0.24, q); hd = mix(-0.12, 0.14, q); eyes = 0.25; tusk = 0.16 * q; lean = mix(-0.16, 0.06, q); push = 0.35 * q; g.fast = 40; }
      else if (s.stun) { const d = shake(s.t, 9, 2.4); nk = 0.1 + d * 0.2; hd = 0.1; eyes = 0.25 * sin(s.time * 3); lean = d * 0.08; }
      g['@body'] = [0, 0.02 * k * sin(w * 2) + s.bob * 0.03, push + 0.07 * k * sin(w)]; g.body = [lean, 0.10 * k * sin(w * 0.5), 0]; g.neck = [nk, -0.08 * k * sin(w * 0.5), 0]; g.head = [hd, 0.14 * (1 - k) * sin(s.time * 0.7), 0]; g.fin = [-1.52 * u + ring - 0.03 * k * sin(w) + s.sway * 0.06, 0, 0.02 * br]; g.finTip = [clamp(v * 0.07, -0.25, 0.27) - 0.22 * u + 0.05 * k * sin(w - 1) + ring, 0, 0.03 * sin(s.time * 1.3)];
      SIDES.forEach(([n, e], i) => { g['eye' + n] = [eyes + 0.05 * sin(s.time * 2 + i * 2), 0.1 * sin(s.time * 0.9 + i), 0]; g['tusk' + n] = [tusk, 0, 0]; }); g.tail1 = [0, 0.16 * sin(w * 0.5 - 1) * k + 0.06 * br, 0]; g.tail2 = [0, 0.24 * sin(w * 0.5 - 2) * k + 0.08 * sin(s.time * 1.1 - 0.8), 0]; g.fast ||= 24;
    },
  },
  crab: { // the wall breaker with an anchor: lifts it over its head and lets it fall
    pose(g, m, s, f) {
      const w = s.run / STRIDE.crab * TAU, k = s.go, br = sin(s.time * 1.3); let ar = [-0.12 + 0.05 * br, 0], an = 0.1, al = 0.02 * br, cl = -0.12 - 0.12 * abs(sin(s.time * 1.1)), sh = 0.02 * br, bd = 0, lift = 0;
      if (s.warn) { const u = soft(s.t / 0.32); ar = [mix(-0.12, -1.31, u), -0.46 * u]; an = mix(0.1, 0.62, u); al = -0.2 * u; cl = -0.52 * u; sh = -0.14 * u; bd = -0.12 * u; lift = 0.05 * u; g.fast = 16; }
      else if (s.act) { const u = soft(s.t / 0.09); ar = [mix(-1.31, 0.19, u), mix(-0.46, 0, u)]; an = mix(0.62, 1.24, u); al = 0.14; cl = 0.09; sh = 0.3 * u; bd = 0.16 * u; lift = -0.12 * u; g.fast = 44; }
      else if (s.stun) { const d = shake(s.t, 9, 2.4); ar = [0.1 + d * 0.2, 0]; an = 0.9; cl = -0.4 + 0.1 * sin(s.time * 5); sh = 0.2 + d * 0.15; bd = 0.1; lift = -0.12; }
      g['@body'] = [0.05 * k * sin(w), lift + 0.03 * k * abs(sin(w)) + s.bob * 0.04, 0]; g.body = [bd, 0, 0.05 * k * sin(w)]; g.shell = [sh + s.sway * 0.12, 0, -0.04 * k * sin(w)]; g.armR = [ar[0], ar[1], 0]; g.anchor = [an, 0, 0]; g.armL = [al, 0, 0]; g.clawL = [cl, 0, 0];
      SIDES.forEach(([n, e], i) => { g['eye' + n] = [0.12 * sin(s.time * 1.9 + i), 0.1 * sin(s.time * 0.8), 0]; for (let j = 1; j < 4; j++) { const a = w + (j + i) * PI, z = sin(a), y = max(0, cos(a)); g['leg' + n + j] = [0, -e * 0.32 * z * k, e * (0.23 * y * k - lift * 1.4)]; g['foot' + n + j] = [-0.15 * z * k, 0, -e * 0.12 * y * k]; } });
    },
  },
  angler: { // the lamp in the dark: hangs still, holds its light out, opens wide and spits
    pose(g, m, s, f) {
      const w = s.time * 4.2, k = s.go, br = sin(s.time * 1.2); let jaw = 0.10 + 0.05 * br, l1 = 0.06 * sin(s.time * 1.6) - s.sway * 0.4, l2 = 0.12 * sin(s.time * 1.6 - 0.9) - s.sway * 0.5, bd = 0.03 * br, tail = 0.16 + 0.22 * k;
      if (m.inside) { tail = 0.38; jaw = 0.5; g.fast = 30; }
      if (s.warn) { const u = soft(s.t / 0.3); jaw = 0.85 * u; bd = -0.14 * u; l1 = mix(l1, 0.33, u); l2 = mix(l2, -0.66, u); tail = 0.3; g.fast = 14; }
      else if (s.act) { jaw = 0.55; bd = 0.18; l1 = -0.19; l2 = 0.12; g.fast = 36; }
      else if (s.stun) { const d = shake(s.t, 10); jaw = 0.6; bd = -0.3 + d * 0.3; l1 = -0.19 + d * 0.2; l2 = 0.12; tail = 0.1; }
      g['@body'] = [0, 0.07 * sin(s.time * 1.5) , s.act ? -0.12 : 0]; g.body = [bd + s.sway * 0.15, 0.08 * sin(w * 0.5) * k, 0.05 * br]; g.jaw = [jaw, 0, 0]; g.lure1 = [l1, 0, 0]; g.lure2 = [l2, 0, 0]; g.tail1 = [0, tail * sin(w), 0]; g.tail2 = [0, tail * 1.6 * sin(w - 1), 0]; for (const [n, e] of SIDES) g['fin' + n] = [0.2 * sin(w * 0.7), e * 0.3 * sin(w * 0.7 - 0.6), e * 0.2 * sin(w * 0.7 + 0.5)];
    },
  },
};

/* ---------- from the state of the game to a pose: how long it has been in this state, weight that lags behind ---------- */
const spring = (o, pull, dt, stiff, damp) => { const n = max(1, Math.ceil(dt / 0.016)), h = dt / n; for (let i = 0; i < n; i++) { o.v += (pull - o.x * stiff - o.v * damp) * h; o.x += o.v * h; } return o.x; };
export function poseFoe(f, m, s, dt) {
  const o = f.life ||= {name: '', t: 9, go: 0, since: 9, vx: 0, vy: 0, sway: {x: 0, v: 0}, bob: {x: 0, v: 0}}, name = s.stun ? 'stun' : s.act ? 'act' : s.warn ? 'warn' : 'walk', d = min(dt, 0.1);
  if (name !== o.name) { if (name === 'walk') o.since = 0; o.name = name; o.t = 0; } else o.t += dt; o.since += dt;
  const walks = name === 'walk' && s.moving; o.go += clamp((walks ? 1 : 0) - o.go, -d * 6, d * 6);
  const v = (m.vx || 0) / 45 * (m.face > 0 ? 1 : -1), vy = -(m.vy || 0) / 45, fx = d > 0 ? clamp((v - o.vx) / d, -14, 14) : 0, fy = d > 0 && m.ground === false ? clamp((vy - o.vy) / d, -14, 14) : m.ground && o.vy < -1 ? -60 : 0; o.vx = v; o.vy = m.ground === false ? vy : 0;
  f.roll = (f.roll || 0) + d * (name === 'warn' ? 13 * soft(o.t / 0.4) : name === 'stun' ? v * 1.6 * exp(-o.t * 3) : v * 1.6);
  const S = {...s, dt: d, t: o.t, go: o.go, sway: clamp(-spring(o.sway, fx, d, 90, 9) * 1.1, -1, 1), bob: clamp(spring(o.bob, fy, d, 120, 11), -1, 1), air: m.ground === false && !['skate', 'angler'].includes(f.kind) && name === 'walk'};
  S.run = s.run / (f.root.scale.x || 1); const dir = m.face > 0 ? 1 : -1; WAY.x = clamp(cos(f.yaw) * dir, -0.6, 0.6); WAY.z = Math.sqrt(1 - WAY.x * WAY.x);
  const g = {}; FOES[f.kind]?.pose(g, m, S, f);
  // feet that walk must follow closely; coming out of a blow it gathers itself slowly
  const want = g.fast || (walks ? mix(14, 60, soft((o.since - 0.1) / 0.35)) : o.since < 0.5 ? 9 : 14); ease(f, g, dt, want);
  const yaw = dir * (PI / 2 - (f.kind === 'skate' ? 0.42 : name === 'act' ? 0.24 : mix(0.42, 0.28, o.go))); f.yaw += (yaw - f.yaw) * (1 - exp(-dt * 12)); f.root.rotation.y = f.yaw; f.hot.value = s.warn ? 1 : 0;
}
