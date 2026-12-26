// The six enemies of the garden, moved by their joints. pose() only says where the joints should be; ease() brings them there.
// Feet are placed on the ground and the legs are worked out from them (leg()), so nothing slides: s.run must be metres walked.
import * as T from 'three';
import {figure, M} from './models.js';
import {flat} from './flat.js';
const {PI, sin, cos, min, max, abs, exp, floor} = Math, TAU = PI * 2;
// goal: joint name -> [turn x, y, z] added to its rest pose; '@name' -> [move x, y, z] added to its place.
export function ease(f, goal, dt, speed = 16) { const k = 1 - Math.exp(-dt * speed); for (const j of f.joints) { const b = f.J[j.name], g = goal[j.name], p = goal['@' + j.name]; b.rotation.x += ((g ? g[0] : 0) - b.rotation.x) * k; b.rotation.y += ((g ? g[1] : 0) - b.rotation.y) * k; b.rotation.z += ((g ? g[2] : 0) - b.rotation.z) * k; for (let i = 0; i < 3; i++) { const e = 'xyz'[i], at = j.at[i] + (p ? p[i] : 0); b.position[e] += (at - b.position[e]) * k; } } }
// Metres one full cycle of the feet covers.
export const STRIDE = {dewcap: 0.95, tuskling: 1.3, stinger: 1, thornboar: 1.5, pebbler: 0.95, stiltwick: 1.7};
export const file = kind => 'foe-' + kind;
export function foe(kind, tough) { const f = figure(file(kind)); f.kind = kind; f.edge.value = 0.9; f.tough.value = tough ? 1 : 0; return flat(f, M[f.model].solid); }

/* ---------- small helpers ---------- */
const clamp = (v, a = 0, b = 1) => min(b, max(a, v)), mix = (a, b, t) => a + (b - a) * t, soft = t => { t = clamp(t); return t * t * (3 - 2 * t); }, frac = v => v - floor(v);
const SIDES = [['L', 1], ['R', -1]], V = () => new T.Vector3(), Q = () => new T.Quaternion();
const v0 = V(), v1 = V(), v2 = V(), n0 = V(), n1 = V(), pole = V(), kneeAt = V(), a0 = V(), a1 = V(), c0 = V(), c1 = V(), q0 = Q(), qRoot = Q(), qA = Q(), qB = Q(), qF = Q(), m0 = new T.Matrix4(), m1 = new T.Matrix4(), eu = new T.Euler(), aim = V(), tip = V();
const spot = (f, name) => f.spots?.[name] || ((f.spots ||= {})[name] = new T.Vector3(...f.joints.find(j => j.name === name).world));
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
function leg(f, g, root, a, b, rest, x, y, z, foot, pitch = 0) {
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
  dewcap: { // the crawler: six legs in two threes, ducks back under a rising cowl, then leaps with its sickles
    feet: [[0.56, 0, 0.5], [0.62, 0, -0.1], [0.55, 0, -0.64]],
    pose(g, m, s, f) {
      const a = s.run / STRIDE.dewcap, w = a * TAU, k = s.go, br = sin(s.time * 1.25);
      let y = [0, 0, 0], z = [0, 0, 0], out = 1;
      g['@body'] = [0, 0.008 * br + k * (0.014 * sin(w * 2) - 0.02) + s.bob * 0.05, 0]; g.body = [s.sway * 0.22 + 0.03 * k, 0.05 * k * sin(w), 0.035 * k * sin(w + 0.6)];
      g.head = [-0.02 * br - s.sway * 0.2 + 0.03 * k * sin(w * 2 + 1), -0.06 * k * sin(w), 0]; g.jawL = [0, 0.05 + 0.03 * br, 0]; g.jawR = [0, -0.05 - 0.03 * br, 0]; g.armL = [0.04 * br + 0.10 * k * sin(w), 0.02, 0]; g.armR = [0.04 * br - 0.10 * k * sin(w), -0.02, 0]; g.bloom = [-s.sway * 0.9 - 0.05 * k, 0, 0.02 * br + 0.05 * k * sin(w - 0.9)];
      if (s.warn) { const u = soft(s.t / 0.16); g['@body'] = [0, -0.17 * u, -0.24 * u]; g.body = [-0.3 * u, 0, 0]; g.head = [-0.42 * u, 0, 0]; g.jawL = [0.1, 0.75 * u, 0]; g.jawR = [0.1, -0.75 * u, 0]; g.armL = [-1.05 * u, 0.42 * u, 0]; g.armR = [-1.05 * u, -0.42 * u, 0]; g.bloom = [0.5 * u, 0, 0]; g.fast = 16; }
      else if (s.act || s.air) { const t = s.act ? s.t / 0.42 : 0.55, hit = soft((t - 0.3) / 0.25); g['@body'] = [0, 0.05, 0.1]; g.body = [mix(-0.42, 0.34, soft(t * 1.15)), 0, 0]; g.head = [mix(-0.4, 0.05, hit), 0, 0]; g.jawL = [0, mix(0.8, 0.05, hit), 0]; g.jawR = [0, -mix(0.8, 0.05, hit), 0]; g.armL = [mix(-1.35, 0.5, hit), mix(0.4, -0.12, hit), 0]; g.armR = [mix(-1.35, 0.5, hit), -mix(0.4, -0.12, hit), 0]; g.bloom = [-0.7, 0, 0]; const l = soft((t - 0.55) / 0.4); y = [mix(0.3, 0.12, l), mix(0.1, 0.1, l), mix(0.1, 0.22, l)]; z = [mix(0.02, 0.22, l), mix(-0.2, 0.06, l), mix(-0.3, -0.02, l)]; g.fast = 26; }
      else if (s.stun) { const d = shake(s.t); g['@body'] = [0, -0.24, -0.04]; g.body = [0.07 + d * 0.1, 0.06, 0.16 + d * 0.16]; g.head = [0.2 + 0.05 * sin(s.time * 2), 0.18 * sin(s.time * 2.3), 0.12]; g.jawL = [0.05, 0.3, 0]; g.jawR = [0.05, -0.12, 0]; g.armL = [0.16, 0.5, 0]; g.armR = [0.1, -0.55, 0]; g.bloom = [0.35, 0, 0.3]; out = 1.2; g.fast = 13; }
      for (const [n, e] of SIDES) for (let i = 0; i < 3; i++) { const R = this.feet[i], q = step(a + (i % 2 === (e > 0 ? 0 : 1) ? 0 : 0.5), 0.56, STRIDE.dewcap), d = s.warn ? 0.05 : 0; leg(f, g, 'body', 'leg' + n + i, 'shin' + n + i, [R[0] * e, 0, R[2]], (out - 1) * R[0] * e + d * e + q.x * k, q.y * 0.17 * k + y[i], q.z * k + z[i]); }
    },
  },
  tuskling: { // the thief: a bird that runs, both shears thrown up and open, then a snip across
    pose(g, m, s, f) {
      const a = s.run / STRIDE.tuskling, w = a * TAU, k = s.go, br = sin(s.time * 1.4), flee = m.mode === 'flee' ? 1 : 0, R = 0.19;
      let fz = [0, 0], fy = [0, 0], fp = [0, 0], fx = 0;
      g['@hips'] = [0.02 * k * cos(w), -0.03 + 0.006 * br - k * 0.055 + k * 0.045 * sin(w * 2 - 0.5) + s.bob * 0.08, 0]; g.hips = [0.04 + 0.12 * k + s.sway * 0.25, 0.16 * k * cos(w), 0.04 * k * cos(w)];
      g.chest = [0.10 + 0.17 * k + 0.012 * br, -0.28 * k * cos(w), -0.03 * k * cos(w)]; g.head = [-0.10 - 0.25 * k - s.sway * 0.3 + 0.04 * k * sin(w * 2 + 0.7), 0.12 * k * cos(w), 0]; g.basket = [-0.05 * k * sin(w * 2 - 1.4) - s.sway * 0.35 - s.bob * 0.3, 0, 0.04 * k * cos(w - 0.8)];
      const sw = 0.55 * k * cos(w); g.armL = [-0.12 - 0.35 * k - sw, 0, 0.10]; g.armR = [-0.12 - 0.35 * k + sw, 0, -0.10]; g.foreL = [-0.18 - 0.3 * k - 0.15 * k * cos(w - 0.6), -0.05, 0]; g.foreR = [-0.18 - 0.3 * k + 0.15 * k * cos(w - 0.6), 0.05, 0]; g.snipL = g.snipR = [0.02 - 0.05 * br, 0, 0];
      if (flee) { g.armL = [-0.5, 0, 0.15]; g.armR = [-0.5, 0, -0.15]; g.chest[0] += 0.12; }
      if (s.warn) { const u = soft(s.t / 0.14); g['@hips'] = [0, -0.13 * u, -0.13 * u]; g.hips = [-0.14 * u, 0, 0]; g.chest = [-0.26 * u, 0, 0]; g.head = [0.24 * u, 0, 0]; g.armL = [-1.75 * u, 0.1, 0.5 * u]; g.armR = [-1.75 * u, -0.1, -0.5 * u]; g.foreL = [-0.45 * u, 0, 0.1]; g.foreR = [-0.45 * u, 0, -0.1]; g.snipL = g.snipR = [-0.95 * u, 0, 0]; g.basket = [0.18 * u, 0, 0]; fz = [0.16 * u, -0.2 * u]; g.fast = 24; }
      else if (s.act) { const u = soft(s.t / 0.08), c = soft((s.t - 0.05) / 0.06); g['@hips'] = [0, -0.17 * u, 0.2 * u]; g.hips = [0.2 * u, 0, 0]; g.chest = [0.5 * u, 0, 0]; g.head = [-0.5 * u, 0, 0]; g.armL = [mix(-1.75, -0.98, u), 0, mix(0.5, -0.16, u)]; g.armR = [mix(-1.75, -0.98, u), 0, -mix(0.5, -0.16, u)]; g.foreL = [mix(-0.5, 0.18, u), 0, 0]; g.foreR = [mix(-0.5, 0.18, u), 0, 0]; g.snipL = g.snipR = [mix(-0.95, 0.12, c), 0, 0]; g.basket = [-0.35, 0, 0]; fz = [0.34 * u, -0.2]; fp = [0, 0.35 * u]; g.fast = 42; }
      else if (s.stun) { const d = shake(s.t); g['@hips'] = [0, -0.36, -0.12]; g.hips = [0.05 + d * 0.12, 0, 0.1]; g.chest = [0.42 + d * 0.1, 0.08, 0.08]; g.head = [0.35 + 0.06 * sin(s.time * 2.1), 0.32 * sin(s.time * 2.4), 0.22]; g.armL = [-0.15, 0, 0.42]; g.armR = [-0.12, 0, -0.3]; g.foreL = [0.1, 0, 0.15]; g.foreR = [0.2, 0, -0.1]; g.snipL = [-0.5, 0, 0]; g.snipR = [-0.7, 0, 0]; g.basket = [0.12 + d * 0.3, 0, 0.14]; fz = [0.2, 0.06]; fx = 0.09; g.fast = 13; }
      else if (s.air) { g['@hips'] = [0, 0.04, 0]; g.hips = [0.12, 0, 0]; g.armL = [-0.6, 0, 0.7]; g.armR = [-0.6, 0, -0.7]; g.basket = [-s.bob * 0.4, 0, 0]; fy = [0.3, 0.16]; fz = [0.16, -0.22]; fp = [0.3, 0.8]; }
      if (m.holds && !s.warn && !s.act && !s.stun) { g.armR = [-2.5, 0, -0.2]; g.foreR = [-0.25, 0, 0]; } // your arrow, held up
      f.J.coins.scale.setScalar(f.loot = mix(f.loot ?? 0.001, m.bag ? 1 : 0.001, min(1, s.dt * 9))); // what it stole lies in the basket
      SIDES.forEach(([n, e], i) => { const q = step(a + i * 0.5, 0.42, STRIDE.tuskling), p = q.down ? soft((frac(a + i * 0.5) / 0.42 - 0.6) / 0.4) * 0.55 : mix(0.75, -0.3, soft(q.t * 1.15)), air = s.air && !s.act ? 0 : k; leg(f, g, 'hips', 'leg' + n, 'shin' + n, [R * e, 0, 0.1], fx * e + q.x * air, q.y * 0.2 * air + fy[i], q.z * air + fz[i], 'foot' + n, p * air + fp[i]); });
    },
  },
  stinger: { // the wasp: hangs on slow wide strokes, folds the needle under itself, then drives it forward
    pose(g, m, s, f) {
      const k = s.go, w = s.time * 15, b = sin(w), h = sin(w - 0.95), slow = sin(s.time * 1.3), wing = (up, amp) => { g.wingL = [0, 0.06 * cos(w), up + amp * b]; g.wingR = [0, -0.06 * cos(w), -up - amp * b]; g.hindL = [0, 0, up * 0.8 + amp * 0.8 * h]; g.hindR = [0, 0, -up * 0.8 - amp * 0.8 * h]; };
      wing(-0.12, 0.34); g['@body'] = [0, 0.03 * slow - 0.014 * cos(w), 0]; g.body = [0.05 + 0.16 * k + s.sway * 0.4, 0, 0.03 * slow]; g.head = [-0.04 - 0.12 * k - s.sway * 0.25, 0, 0]; g.tailA = [0.05 * slow + 0.14 * k + s.sway * 0.35, 0, 0]; g.tailB = [0.07 * sin(s.time * 1.3 - 0.9) + 0.16 * k + s.sway * 0.45, 0, 0]; g.sting = [0.05 * sin(s.time * 1.3 - 1.6), 0, 0]; g.legs = [0.08 * slow + 0.45 * k + s.sway * 0.6, 0, 0]; g.fast = 30;
      if (s.warn) { const u = soft(s.t / 0.17); wing(0.42 * u, 0.12); g['@body'] = [0, 0.14 * u, -0.2 * u]; g.body = [-0.42 * u, 0, 0]; g.head = [0.34 * u, 0, 0]; g.tailA = [-0.42 * u, 0, 0]; g.tailB = [-0.52 * u, 0, 0]; g.sting = [-0.3 * u, 0, 0]; g.legs = [0.5 * u, 0, 0]; }
      if (s.act) { const u = soft(s.t / 0.09), e = soft((s.t - 0.16) / 0.2); wing(mix(0.4, -0.5, u), 0.06); g['@body'] = [0, mix(0.14, -0.04, u), mix(-0.2, 0.3, u) - 0.12 * e]; g.body = [mix(-0.42, -0.62, u), 0, 0]; g.head = [0.5, 0, 0]; g.tailA = [mix(-0.42, -0.74, u), 0, 0]; g.tailB = [mix(-0.52, -0.4, u), 0, 0]; g.sting = [mix(-0.3, 0.16, u), 0, 0]; g.legs = [1, 0, 0]; g.fast = 44; }
      if (s.stun) { const d = shake(s.t, 11); wing(-0.62, 0.09); g['@body'] = [0, -0.16, 0]; g.body = [0.32 + d * 0.3, 0.05, 0.34 + d * 0.25]; g.head = [0.4, 0.25 * sin(s.time * 2.3), 0.1]; g.tailA = [0.2 + d * 0.2, 0, 0]; g.tailB = [0.26, 0, 0.1]; g.sting = [0.2, 0, 0]; g.legs = [-0.2 + d * 0.4, 0, 0]; g.fast = 13; }
    },
  },
  thornboar: { // the roller: its spiked drum turns with the road, spins up on the spot before the charge
    feet: {F: [0.69, 0, 0.4], B: [0.56, 0, -0.84]}, walk: {BL: 0, FL: 0.75, BR: 0.5, FR: 0.25}, run: {BL: 0, BR: 0.88, FL: 0.52, FR: 0.4},
    pose(g, m, s, f) {
      const a = s.run / STRIDE.thornboar, w = a * TAU, k = s.go, br = sin(s.time * 1.1); let paw = null, dz = 0, splay = 0, gait = this.walk, duty = 0.66, len = STRIDE.thornboar, ph = a, K = k, lift = 0.16;
      g.drum = [f.roll, 0, 0]; g['@body'] = [0.02 * k * sin(w), 0.008 * br - 0.02 - 0.02 * k + 0.014 * k * sin(w * 2 + 0.6) + s.bob * 0.05, 0]; g.body = [0.012 * k * sin(w * 2) + s.sway * 0.1, 0.02 * k * sin(w), 0.03 * k * sin(w + 0.4)]; g.head = [0.05 + 0.025 * br + 0.07 * k * sin(w * 2 - 0.7) - s.sway * 0.25, -0.05 * k * sin(w - 0.5), -0.02 * k * sin(w)]; g.tail = [-0.05 * br - s.sway * 0.6, 0.12 * k * sin(w - 0.6), 0.03 * br];
      if (s.warn) { const u = soft(s.t / 0.24), c = clamp((s.t - 0.12) / 0.36); g['@body'] = [0, -0.13 * u, -0.27 * u]; g.body = [0.07 * u, 0, 0]; g.head = [0.46 * u, 0, 0]; g.tail = [0.7 * u, 0, 0]; paw = [0.14 * sin(PI * min(1, c * 2.2)), c < 0.45 ? 0.34 * soft(c / 0.45) : mix(0.34, -0.2, soft((c - 0.45) / 0.55))]; g.fast = 14; }
      else if (s.act) { len = 2.5; ph = s.t * 6.33 / len; gait = this.run; duty = 0.34; K = soft(s.t / 0.12); lift = 0.3; const q = ph * TAU; g['@body'] = [0, -0.10 + 0.05 * sin(q + 1.2), 0.1]; g.body = [0.05 + 0.075 * sin(q), 0, 0]; g.head = [0.24 - 0.09 * sin(q - 0.6), 0, 0]; g.tail = [-0.7 - 0.2 * sin(q - 1.2), 0, 0]; g.fast = 34; }
      else if (s.stun) { const d = shake(s.t, 11, 2.6); g['@body'] = [0, -0.27, -0.1]; g.body = [-0.10 + d * 0.12, 0, 0.09 + d * 0.1]; g.head = [0.32 + 0.05 * sin(s.time * 1.9), 0.2 * sin(s.time * 2.1), 0.12]; g.tail = [0.3, 0, 0.2]; splay = 0.13; dz = 0.12; K = 0; g.fast = 12; }
      for (const [n, e] of SIDES) for (const F of 'FB') { const R = this.feet[F], q = step(ph + gait[F + n], duty, len), p = paw && F + n === 'F' + (m.face > 0 ? 'R' : 'L') ? paw : null; leg(f, g, 'body', 'leg' + F + n, 'shin' + F + n, [R[0] * e, 0.0, R[2]], splay * e + q.x * K, q.y * lift * K + (p ? p[0] : 0), q.z * K + (p ? p[1] : 0) + (F === 'F' ? dz : -dz * 0.3)); }
    },
  },
  pebbler: { // the brute: carries its door on both arms, lifts it over its head and stamps the spikes into the road
    hold: {L: [0.5, 1.32, 0.66], R: [-0.5, 1.32, 0.66]},
    pose(g, m, s, f) {
      const a = s.run / STRIDE.pebbler, w = a * TAU, k = s.go, br = sin(s.time * 0.95), hit = abs(cos(w)) ** 3; let fz = [0, 0], fx = 0, free = null;
      g['@hips'] = [0.055 * k * sin(w + 0.35), -0.03 + 0.005 * br - k * (0.05 + 0.035 * hit) + s.bob * 0.04, 0]; g.hips = [0.03 * k, 0.10 * k * cos(w), -0.05 * k * sin(w + 0.35)]; g.chest = [0.06 + 0.012 * br + s.sway * 0.12, -0.14 * k * cos(w), 0.075 * k * sin(w + 0.1)]; g.head = [-0.04 - 0.012 * br - s.sway * 0.15, 0.05 * k * cos(w), -0.03 * k * sin(w)];
      g['@door'] = [0, 0.06 + 0.13 * k + 0.004 * br - 0.03 * k * abs(cos(w - 0.5)), 0]; g.door = [-0.05 + 0.02 * k * sin(w * 2 - 0.8) - s.sway * 0.15, 0.04 * k * cos(w), -0.05 * k * sin(w)];
      if (s.warn) { const u = soft(s.t / 0.3); g['@hips'] = [0, -0.07 * u, -0.12 * u]; g.hips = [-0.06 * u, 0, 0]; g.chest = [-0.15 * u, 0, 0]; g.head = [0.12 * u, 0, 0]; g['@door'] = [0, 1.22 * u, 0.02 * u]; g.door = [-0.28 * u, 0, 0]; fz = [0.16 * u, -0.14 * u]; g.fast = 15; }
      else if (s.act) { const u = soft(s.t / 0.1) ** 1.3, r = shake(max(0, s.t - 0.1), 40, 14) * 0.03; g['@hips'] = [0, mix(-0.07, -0.2, u) + r, mix(-0.12, 0.14, u)]; g.hips = [0.1 * u, 0, 0]; g.chest = [mix(-0.15, 0.27, u), 0, 0]; g.head = [-0.2 * u, 0, 0]; g['@door'] = [0, mix(1.22, 0.38, u) + r, mix(0.02, 0.06, u)]; g.door = [mix(-0.28, -0.62, u), 0, 0]; fz = [0.24, -0.2]; g.fast = 40; }
      else if (s.stun) { const d = shake(s.t, 10, 2.4); g['@hips'] = [0, -0.17, -0.1]; g.hips = [-0.04 + d * 0.05, 0, 0.06]; g.chest = [0.10 + d * 0.1, 0.08, 0.06 + d * 0.06]; g.head = [0.28 + 0.05 * sin(s.time * 1.9), 0.28 * sin(s.time * 2), 0.14]; const e = m.face > 0 ? 1 : -1; g['@door'] = [0.62 * e, 0.09, -0.16]; g.door = [0, (0.95 + d * 0.15) * e, -0.1 * e]; free = e > 0 ? 'R' : 'L'; fx = 0.06; fz = [0.04, -0.06]; g.fast = 11; }
      const D = spot(f, 'door'), mv = g['@door']; for (const [n, e] of SIDES) { const H = this.hold[n]; if (free === n) { g['arm' + n] = [0.1, 0, 0.12 * e]; g['fore' + n] = [0.75, 0, -0.1 * e]; continue; } aim.set(H[0] - D.x, H[1] - D.y, H[2] - D.z).applyQuaternion(turn(q0, g.door)).add(D); aim.x += mv[0]; aim.y += mv[1]; aim.z += mv[2]; tip.set(...H); limb(f, g, 'arm' + n, 'fore' + n, tip, aim); }
      SIDES.forEach(([n, e], i) => { const q = step(a + i * 0.5, 0.6, STRIDE.pebbler), p = q.down ? soft((frac(a + i * 0.5) / 0.6 - 0.72) / 0.28) * 0.3 : mix(0.4, -0.18, soft(q.t * 1.1)); leg(f, g, 'hips', 'leg' + n, 'shin' + n, [0.37 * e, 0, 0.28], fx * e + q.x * k, q.y * 0.11 * k, q.z * k + fz[i], 'foot' + n, p * k); });
    },
  },
  stiltwick: { // the lamplighter: wades on stilts, winds its beam back and down, points, and flings the pod over its head
    pose(g, m, s, f) {
      const a = s.run / STRIDE.stiltwick, w = a * TAU, k = s.go, br = sin(s.time * 0.9), lean = (g, x) => { g.weight = [-x, 0, 0]; }; let fz = [0, 0], fx = [0, 0], arm = 0.02 * br - 0.04 * k * sin(w * 2 - 0.6) - s.sway * 0.12, cup = null;
      g['@body'] = [0.05 * k * sin(w + 0.3), -0.05 + 0.008 * br - k * (0.10 - 0.035 * sin(w * 2 + 0.9)) + s.bob * 0.05, 0]; g.body = [0.03 + 0.05 * k + s.sway * 0.12, 0.08 * k * cos(w), -0.03 * k * sin(w + 0.3)]; g.head = [-0.02 - 0.03 * k - s.sway * 0.3 + 0.03 * k * sin(w * 2 - 1.2), -0.05 * k * cos(w), 0.05 * k * sin(w - 0.5)]; g.armL = [-0.06 + 0.3 * k * cos(w), 0, 0.05 + 0.02 * br]; g.foreL = [-0.10 - 0.12 * k + 0.14 * k * cos(w - 0.7), 0, 0];
      if (s.warn) { const u = soft(s.t / 0.3); arm = -0.72 * u; g['@body'] = [0, -0.17 * u, -0.10 * u]; g.body = [-0.16 * u, -0.14 * u, 0]; g.head = [0.14 * u, 0.12 * u, 0]; g.armL = [-1.55 * u, 0, 0.1]; g.foreL = [0.3 * u, 0, 0]; fz = [0.30 * u, -0.26 * u]; g.fast = 13; }
      else if (s.act) { const u = soft(s.t / 0.17), r = shake(max(0, s.t - 0.17), 22, 7); arm = mix(-0.72, 1.95, u) + r * 0.3; cup = mix(0.5, -0.45, u); g['@body'] = [0, -0.12 * u - 0.05, mix(-0.1, 0.14, u)]; g.body = [mix(-0.16, 0.24, u) + r * 0.04, 0.12 * u, 0]; g.head = [-0.12 * u - r * 0.1, 0, 0]; g.armL = [mix(-1.55, 0.55, u), 0, 0.2]; g.foreL = [-0.2, 0, 0]; fz = [0.30, -0.26]; g.fast = 38; }
      else if (s.stun) { const d = shake(s.t, 9, 2.2); arm = -0.62 + d * 0.3; g['@body'] = [0.03, -0.42, 0]; g.body = [0.20 + d * 0.12, 0, 0.12 + d * 0.1]; g.head = [0.24 + 0.05 * sin(s.time * 1.8), 0.25 * sin(s.time * 2.1), 0.16]; g.armL = [-0.3 + d * 0.3, 0, 0.3]; g.foreL = [-0.1, 0, 0]; fz = [0.22, -0.12]; fx = [0.12, -0.10]; g.fast = 11; }
      g.arm = [arm, 0, 0]; const tilt = g.body[0] + arm; g.ladle = [cup === null ? -tilt : cup, 0, 0]; lean(g, clamp(tilt, -1.6, 1.9));
      f.pod = s.act && s.t > 0.13 ? 0 : min(1, (f.pod ?? 1) + (s.warn ? 0.05 : s.dt * 0.8)); f.J.pod.scale.setScalar(max(0.001, soft(f.pod)));
      SIDES.forEach(([n, e], i) => { const q = step(a + i * 0.5, 0.6, STRIDE.stiltwick); leg(f, g, 'body', 'leg' + n, 'shin' + n, [0.27 * e, 0, -0.06], fx[i] + q.x * k, q.y * 0.26 * k, q.z * k + fz[i]); });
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
  const S = {...s, dt: d, t: o.t, go: o.go, sway: clamp(-spring(o.sway, fx, d, 90, 9) * 1.1, -1, 1), bob: clamp(spring(o.bob, fy, d, 120, 11), -1, 1), air: m.ground === false && f.kind !== 'stinger' && name === 'walk'};
  S.run = s.run / (f.root.scale.x || 1); const dir = m.face > 0 ? 1 : -1; WAY.x = clamp(cos(f.yaw) * dir, -0.6, 0.6); WAY.z = Math.sqrt(1 - WAY.x * WAY.x);
  const g = {}; FOES[f.kind]?.pose(g, m, S, f);
  // feet that walk must follow closely; coming out of a blow it gathers itself slowly
  const want = g.fast || (walks ? mix(14, 60, soft((o.since - 0.1) / 0.35)) : o.since < 0.5 ? 9 : 14); ease(f, g, dt, want);
  const yaw = dir * (PI / 2 - (f.kind === 'stinger' ? 0.42 : name === 'act' ? 0.24 : mix(0.42, 0.28, o.go))); f.yaw += (yaw - f.yaw) * (1 - exp(-dt * 12)); f.root.rotation.y = f.yaw; f.hot.value = s.warn ? 1 : 0;
}
// For tools/shoot.js: pose = rest, idle, walk, warn, act, stun, air or flee; walk@0.1 = 1 metre on, warn@0.2 = 0.2 s into it. The boss has its own in boss.js
export async function showPose(f, name, pose, time) {
  if (name === 'boss') return (await import('./boss.js')).showPose(f, pose, time); const kind = name.replace('foe-', ''), g = {}; if (pose === 'rest' || !FOES[kind]) return; WAY.x = 0; WAY.z = 1; f.roll = time * 16; f.pod = 1; f.loot = pose === 'flee' ? 1 : 0.001;
  FOES[kind].pose(g, {face: 1, vx: 60, t: 0.2, ground: true, mode: pose, bag: pose === 'flee' ? 3 : 0}, {run: time * 10, moving: pose === 'walk' || pose === 'flee', warn: pose === 'warn', act: pose === 'act', stun: pose === 'stun', time, dt: 0.016, t: time, go: pose === 'walk' || pose === 'flee' ? 1 : 0, sway: 0, bob: 0, air: pose === 'air'}, f); ease(f, g, 9, 9); f.hot.value = pose === 'warn' ? 1 : 0;
}
