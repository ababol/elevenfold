// The five birds of The Breathing Wood (models by Astra), moved by their joints. pose() only says where the joints should be; ease() brings them there.
// Feet are placed on the ground and the legs are worked out from them (leg()), so nothing slides: s.run must be metres walked.
import * as T from 'three';
import {figure, M} from './models.js';
import {flat} from './flat.js';
const {PI, sin, cos, min, max, abs, exp, floor} = Math, TAU = PI * 2;
// goal: joint name -> [turn x, y, z] added to its rest pose; '@name' -> [move x, y, z] added to its place.
export function ease(f, goal, dt, speed = 16) { const k = 1 - Math.exp(-dt * speed); for (const j of f.joints) { const b = f.J[j.name], g = goal[j.name], p = goal['@' + j.name]; b.rotation.x += ((g ? g[0] : 0) - b.rotation.x) * k; b.rotation.y += ((g ? g[1] : 0) - b.rotation.y) * k; b.rotation.z += ((g ? g[2] : 0) - b.rotation.z) * k; for (let i = 0; i < 3; i++) { const e = 'xyz'[i], at = j.at[i] + (p ? p[i] : 0); b.position[e] += (at - b.position[e]) * k; } } }
// Metres one full cycle of the feet covers.
export const STRIDE = {chick: 0.62, needle: 1.35, kite: 1, hen: 0.8, hammer: 0.62};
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
  chick: { // the small one: stands on two springs, hops, flaps wildly when the wind takes it
    pose(g, m, s, f) {
      const hop = s.run / STRIDE.chick * PI, k = s.go, up = abs(sin(hop)), br = sin(s.time * 2.2), wings = (z, x = z * 0.32) => { g.wingL = [x, 0, z]; g.wingR = [x, 0, -z]; }, legs = (a, foot = -a) => { g.legL = [a, 0, 0]; g.legR = [a, 0, 0]; g.footL = [foot, 0, 0]; g.footR = [foot, 0, 0]; };
      g['@body'] = [0, 0.01 * br + k * (0.26 * up - 0.05) + s.bob * 0.05, 0]; g.body = [k * (0.12 - 0.3 * up * cos(hop) * Math.sign(sin(hop))) + s.sway * 0.2, 0, 0.03 * br * (1 - k)]; g.head = [-0.1 * k + 0.05 * br, (1 - k) * 0.25 * sin(s.time * 0.9), 0]; wings(0.05 + k * 0.9 * up + 0.04 * br); legs(k * (0.55 * cos(hop) - 0.1) * up, -0.2 * k * up);
      if (m.floats) { const w = sin(s.time * 26 + m.spawnX); wings(1.1 + 0.8 * w); g.body = [0.25 * sin(s.time * 3 + m.spawnX), 0.5 * sin(s.time * 1.7), 0.4 * sin(s.time * 2.3 + m.spawnX)]; g.head = [-0.2, 0.18 * w, 0]; g.jaw = [0.6, 0, 0]; g.legL = [0.8 * sin(s.time * 14), 0, 0]; g.legR = [-0.8 * sin(s.time * 14), 0, 0]; g.fast = 40; return; }
      if (s.warn) { const u = soft(s.t / 0.16); g['@body'] = [0, -0.12 * u, -0.06 * u]; g.body = [0.22 * u, 0, 0]; g.head = [0.15 * u, 0, 0]; wings(0.4 * u); legs(-0.6 * u, 0.4 * u); g.jaw = [0.5 * u, 0, 0]; g.fast = 18; }
      else if (s.act || s.air) { wings(1.94 - 0.5 * abs(sin(s.time * 20))); g.body = [-0.16, 0, 0]; g.head = [-0.18, 0, 0]; g.jaw = [0.85, 0, 0]; g.legL = [-0.55, 0, 0]; g.legR = [-0.8, 0, 0]; g.footL = g.footR = [0.3, 0, 0]; g.fast = 30; }
      else if (s.stun) { const d = shake(s.t); g['@body'] = [0, -0.06, 0]; g.body = [-0.4 + d * 0.2, 0, 0.2 + d * 0.2]; g.head = [0.1, 0.3 * sin(s.time * 2.4), 0.2]; g.jaw = [0.5, 0, 0]; wings(1 + d * 0.4); legs(0.2, 0.1); }
    },
  },
  needle: { // the runner: neck low, the beak is its shield. An arrow or the wind throws its head up; before a stab it rears
    pose(g, m, s, f) {
      const a = s.run / STRIDE.needle, w = a * TAU, k = s.go, br = sin(s.time * 1.5), bare = m.bare > 0 ? 1 : 0; let drop = -0.03 - 0.06 * k, fz = [0, 0], nk = 0.31 - 0.24 * k, hd = -0.34 + 0.22 * k, bd = 0.14 - 0.09 * k, K = k, len = STRIDE.needle;
      g.tail = [0.06 * sin(w * 2) * k - s.sway * 0.3 + 0.03 * br, 0, 0]; drop += 0.05 * k * sin(w * 2 - 0.4) + s.bob * 0.06; nk += 0.03 * k * sin(w * 2) + 0.02 * br; if (bare) { nk = -0.85; hd = 0.5 + 0.1 * sin(s.time * 9); g.fast = 20; }
      if (s.warn) { const u = soft(s.t / 0.2); nk = mix(nk, -1.05, u); hd = mix(hd, 0.68, u); bd = mix(bd, -0.185, u); drop = 0; fz = [0.16 * u, -0.14 * u]; g.tail = [-0.08, 0, 0]; g.fast = 20; }
      else if (s.act) { const u = soft(s.t / 0.07); nk = mix(-1.05, -0.38, u); hd = mix(0.68, -0.005, u); bd = mix(-0.18, 0.18, u); drop = -0.17 * u; fz = [0.36 * u, -0.3 * u]; g.tail = [0.26, 0, 0]; g.fast = 46; }
      else if (s.stun) { const d = shake(s.t); nk = -0.43 + d * 0.2; hd = 0.2 + 0.1 * sin(s.time * 2.1); bd = -0.15 + d * 0.1; drop = -0.12; g.tail = [0.26, 0, 0.1]; g.head = [0, 0.3 * sin(s.time * 2.2), 0]; fz = [-0.15, 0.12]; K = 0; }
      else if (s.air) { nk = -0.1; bd = 0.02; fz = [-0.3, 0.3]; K = 0; }
      g['@body'] = [0, drop, 0]; g.body = [bd, 0, 0.03 * k * sin(w)]; g.neck = [nk, 0, 0]; g.head = [hd, g.head?.[1] || 0, 0];
      SIDES.forEach(([n, e], i) => { const p = frac(a + i * 0.5), q = step(p, 0.42, len), F = spot(f, 'foot' + n), pitch = q.down ? soft((p / 0.42 - 0.6) / 0.4) * 0.5 : mix(0.7, -0.2, soft(q.t * 1.1)), air = s.air ? 0.35 : 0; leg(f, g, 'body', 'thigh' + n, 'shin' + n, [F.x, 0, F.z], q.x * K, q.y * 0.26 * K + air, q.z * K + fz[i], 'foot' + n, pitch * K); });
    },
  },
  kite: { // the glider of paper and wire: hangs on stiff wings, folds them and drops
    pose(g, m, s, f) {
      const k = s.go, w = s.time * 5.2, b = sin(w), slow = sin(s.time * 1.1), down = b < 0 ? -b : 0; let arm = 0.12 + 0.42 * b, tipz = 0.06 + 0.2 * sin(w - 0.9), legs = 0.5 * k + 0.1 * slow, tail = -0.12 * b, pitch = 0.06 - 0.08 * b, sweep = 0, twist = -0.7 * down;
      if (m.floats || m.lifted) { arm = 0.6; tipz = 0.3; twist = 0; }
      if (s.warn) { const u = soft(s.t / 0.2); arm = mix(arm, 0.8, u); tipz = 0.4 * u; pitch = -0.3 * u; legs = -0.3 * u; tail = 0.3 * u; twist = 0; g.fast = 16; }
      if (s.act) { const u = m.goal && m.vy > 60 ? 1 : 0; arm = mix(0.4 + 0.5 * b, -0.65, u); tipz = mix(tipz, 1.03, u); legs = mix(0.3, 1.68, u); pitch = mix(-0.3, 0.72, u); sweep = 0.9 * u; twist = -1.99 * u; tail = 0; g.fast = 18; }
      if (s.stun) { const d = shake(s.t, 11); arm = 0.87 + d * 0.2; tipz = -0.97; legs = -0.42; tail = 0.45; pitch = -0.43 + d * 0.3; g.fast = 13; }
      g['@body'] = [0, 0.05 * slow - 0.03 * b, 0]; g.body = [pitch + s.sway * 0.2, 0, 0.05 * slow]; g.head = [-pitch * 0.42, 0, 0]; g.tail = [tail, 0, 0]; g.legL = [legs, 0, 0]; g.legR = [legs + 0.08 * slow, 0, 0];
      for (const [n, e] of SIDES) { const A = spot(f, 'wing' + n + '1'), B = spot(f, 'wing' + n + '2'); eu.set(0, e * sweep, e * arm, 'YZX'); qA.setFromEuler(eu); eu.order = 'XYZ'; qB.setFromAxisAngle(aim.subVectors(B, A).normalize(), e * twist); put(g, 'wing' + n + '1', qA.multiply(qB)); g['wing' + n + '2'] = [0, 0, e * tipz]; }
    },
  },
  hen: { // the roof on legs: walks slowly so that the others stay under her feathers; the wind or her own blow throws both halves open
    pose(g, m, s, f) {
      const a = s.run / STRIDE.hen, w = a * TAU, k = s.go, br = sin(s.time * 0.9); let roof = 0.012 + 0.02 * k * abs(sin(w)), eave = 0.03 + 0.03 * br, nk = 0.06 * k * sin(w * 2) + 0.02 * br, hd = -0.08 * k * sin(w * 2), jaw = 0, tail = 0.08 * k * sin(w), drop = -0.02 - 0.03 * k + 0.02 * k * sin(w * 2), fz = [0, 0]; const open = m.open > 0;
      if (open) { const f1 = 0.05 * sin(s.time * 17); roof = 0.82 + f1; eave = 0.75 + f1; nk = -0.21; jaw = 0.53; tail = 0.27; g.fast = 14; }
      if (s.warn) { const u = soft(s.t / 0.3); roof = Math.max(roof, 0.55 * u); eave = Math.max(eave, 0.5 * u); nk = -0.36 * u; hd = -0.1 * u; jaw = 0.5 * u; drop = 0.05 * u; tail = 0.3 * u; g.fast = 14; }
      else if (s.act) { const u = soft(s.t / 0.1); roof = mix(0.84, 0.3, u); eave = mix(0.7, 0.1, u); nk = mix(-0.38, 0.66, u); hd = mix(-0.1, 0.4, u); jaw = 0.1; drop = -0.16 * u; tail = -0.3 * u; fz = [0.22 * u, -0.1 * u]; g.fast = 34; }
      else if (s.stun) { const d = shake(s.t, 9, 2.4); roof = 0.71 + d * 0.1; eave = 0.69; nk = -0.38 + d * 0.2; hd = 0.2 * sin(s.time * 2); jaw = 0.65; tail = 0.38; drop = -0.1; g.belly = [-0.15, 0, 0]; g.fast = 12; }
      g['@body'] = [0.04 * k * sin(w), drop + s.bob * 0.04, 0]; g.body = [0, 0, 0.03 * k * sin(w)]; g.neck = [nk, 0, 0]; g.head = [hd, 0, 0]; g.jaw = [jaw, 0, 0]; g.tail = [tail, 0, 0];
      for (const [n, e] of SIDES) { g['roof' + n] = [0, 0, e * roof]; g['eave' + n] = [0, 0, e * eave]; }
      SIDES.forEach(([n, e], i) => { const q = step(a + i * 0.5, 0.64, STRIDE.hen), F = spot(f, 'foot' + n); leg(f, g, 'body', 'thigh' + n, 'shin' + n, [F.x, 0, F.z], q.x * k, q.y * 0.13 * k, q.z * k + fz[i], 'foot' + n, q.down ? 0 : 0.3 * k * sin(PI * q.t)); });
    },
  },
  hammer: { // the wall breaker: struts, leans on its stiff tail, throws its head back and rams
    pose(g, m, s, f) {
      const a = s.run / STRIDE.hammer, w = a * TAU, k = s.go, br = sin(s.time * 1.2); let nk = 0.03 + 0.12 * k * sin(w * 2), hd = -nk * 0.8 + 0.02 * br, bd = 0.03 + 0.02 * k, tail = 0.1 + 0.03 * br, wing = 0, wz = 0.03, drop = -0.02 * k + 0.015 * k * sin(w * 2), crest = 0.03 * br - s.sway * 0.3, fz = [0, 0];
      if (s.warn) { const u = soft(s.t / 0.24); nk = -0.94 * u; hd = 0.39 * u; bd = -0.26 * u; tail = 0.31 * u; wing = 0.24 * u; wz = 0.37 * u; crest = -0.21 * u; drop = -0.03 * u; fz = [0.14 * u, 0]; g.fast = 16; }
      else if (s.act) { const u = soft(s.t / 0.08), r = shake(max(0, s.t - 0.08), 34, 9) * 0.12; nk = mix(-0.94, 0.69, u) - r; hd = mix(0.39, -1.08, u) + r; bd = mix(-0.26, 0.39, u); tail = -0.09; wing = 0.42 * u; wz = 0.37; crest = 0.21; drop = -0.06 * u; fz = [0.25 * u, -0.2 * u]; g.fast = 46; }
      else if (s.stun) { const d = shake(s.t, 10, 2.6); nk = 0.13 + d * 0.3; hd = -0.13 + 0.1 * sin(s.time * 2); bd = -0.28 + d * 0.1; tail = 0.46; wz = 0.37; crest = 0.18; drop = -0.05; g.fast = 13; }
      g['@body'] = [0.03 * k * sin(w), drop + s.bob * 0.04, 0]; g.body = [bd, 0, 0.05 * k * sin(w)]; g.neck = [nk, 0, 0]; g.head = [hd, s.stun ? 0.3 * sin(s.time * 2.3) : 0, 0]; g.tail = [tail, 0, 0]; g.crest = [crest, 0, 0];
      for (const [n, e] of SIDES) { g['wing' + n] = [wing + e * 0.12 * k * sin(w), 0, e * wz]; }
      SIDES.forEach(([n, e], i) => { const q = step(a + i * 0.5, 0.6, STRIDE.hammer), F = spot(f, 'foot' + n); leg(f, g, 'body', 'thigh' + n, 'shin' + n, [F.x, 0, F.z], q.x * k, q.y * 0.12 * k, q.z * k + fz[i], 'foot' + n, q.down ? 0 : 0.4 * k * sin(PI * q.t)); });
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
  const S = {...s, dt: d, t: o.t, go: o.go, sway: clamp(-spring(o.sway, fx, d, 90, 9) * 1.1, -1, 1), bob: clamp(spring(o.bob, fy, d, 120, 11), -1, 1), air: m.ground === false && f.kind !== 'kite' && name === 'walk'};
  S.run = s.run / (f.root.scale.x || 1); const dir = m.face > 0 ? 1 : -1; WAY.x = clamp(cos(f.yaw) * dir, -0.6, 0.6); WAY.z = Math.sqrt(1 - WAY.x * WAY.x);
  const g = {}; FOES[f.kind]?.pose(g, m, S, f);
  // feet that walk must follow closely; coming out of a blow it gathers itself slowly
  const want = g.fast || (walks ? mix(14, 60, soft((o.since - 0.1) / 0.35)) : o.since < 0.5 ? 9 : 14); ease(f, g, dt, want);
  const yaw = dir * (PI / 2 - (f.kind === 'kite' ? 0.42 : name === 'act' ? 0.24 : mix(0.42, 0.28, o.go))); f.yaw += (yaw - f.yaw) * (1 - exp(-dt * 12)); f.root.rotation.y = f.yaw; f.hot.value = s.warn ? 1 : 0;
}
