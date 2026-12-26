// The monsters of Night Meridian (models by Astra), moved by their joints. pose() only says where the joints should be; ease() brings them there.
// Feet are placed on the ground and the legs are worked out from them (leg()), so nothing slides: s.run must be metres walked.
import * as T from 'three';
import {figure, M} from './models.js';
import {flat} from './flat.js';
const {PI, sin, cos, min, max, abs, exp, floor} = Math, TAU = PI * 2;
// goal: joint name -> [turn x, y, z] added to its rest pose; '@name' -> [move x, y, z] added to its place.
export function ease(f, goal, dt, speed = 16) { const k = 1 - Math.exp(-dt * speed); for (const j of f.joints) { const b = f.J[j.name], g = goal[j.name], p = goal['@' + j.name]; b.rotation.x += ((g ? g[0] : 0) - b.rotation.x) * k; b.rotation.y += ((g ? g[1] : 0) - b.rotation.y) * k; b.rotation.z += ((g ? g[2] : 0) - b.rotation.z) * k; for (let i = 0; i < 3; i++) { const e = 'xyz'[i], at = j.at[i] + (p ? p[i] : 0); b.position[e] += (at - b.position[e]) * k; } } }
// Metres one full cycle of the feet covers.
export const STRIDE = {pup: 0.95, rat: 1.25, midge: 1, sail: 1, mantis: 1.15, beetle: 0.8};
export const file = kind => 'foe-' + kind;
export function foe(kind, tough) { const f = figure(file(kind)); f.kind = kind; f.edge.value = 0.9; f.tough.value = tough ? 1 : 0; if (kind === 'pup') f.J.lens.scale.setScalar(0.001); return flat(f, M[f.model].solid); }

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

/* ---------- what each one does. s has, besides run, moving, warn, act, stun, time: t seconds in this state, go 0..1 walking, sway and bob from springs, air ----------
   Joints, axes and how far each may turn: Astra's models.json (astra/ beside the game). */
const beat = (t, a, b) => soft(clamp((t - a) / (b - a))), HINGE = new T.Vector3(-Math.SQRT1_2, 0, Math.SQRT1_2);
// a leg that swings under the body (rat): negative reaches forward; the lower part folds while the paw comes back through the air
const paws = (g, w, k, size, rest) => [['FL', 0], ['FR', 0.9], ['HL', PI + 0.3], ['HR', PI + 1.2]].forEach(([n, at], i) => { const c = cos(w + at), up = max(0, -sin(w + at)), back = i > 1; g['leg' + n + '1'] = [k * (-0.58 * size * c + (back ? 0.12 : 0)) + (1 - k) * rest[i][0], 0, 0]; g['leg' + n + '2'] = [k * (back ? 0.1 - 0.55 * up : 0.05 + 0.5 * up) + (1 - k) * rest[i][1], 0, 0]; });
// legs that stand out to the side (beetle, mantis): y swings, z lifts, the shin undoes both so that the foot stays level
const strut = (g, up, low, e, ph, k, swing, lift) => { const y = e * swing * cos(ph) * k, z = e * lift * max(0, sin(ph)) * k; g[up] = [0, y, z]; g[low] = [0, -y, -z]; };
const rat = (g, m, s, small) => {
  const w = s.run / STRIDE.rat * TAU, k = s.go, br = sin(s.time * 2.1), run = k * sin(w); let head = -0.06 + 0.05 * br - 0.06 * run, jaw = 0, lens = -0.04 * k, ear = -0.12 - 0.22 * k + 0.05 * br, tail = 0.06 * br + 0.14 * run, pitch = 0.10 * run - 0.03 * k, y = 0.05 * k * (1 + cos(w)) + s.bob * 0.05, z = 0, roll = 0, rest = [[0, 0], [0, 0], [0, 0], [0, 0]];
  if (m.bare > 0 && !small) { lens = -1.2; head = -0.24; jaw = 0.3; g.fast = 22; } // an arrow has knocked its lens up
  if (s.warn) { const u = soft(s.t / 0.18); pitch = -0.2 * u; head = -0.18 * u; jaw = 0.5 * u; lens = -1.45 * u; ear = -0.5 * u; tail = 0.25 * u; z = -0.1 * u; rest = [[-0.3, 0.2], [-0.25, 0.2], [0.35, -0.25], [0.3, -0.25]].map(v => v.map(q => q * u)); g.fast = 20; }
  else if (s.act) { const u = soft(s.t / 0.07); pitch = mix(-0.2, 0.1, u); head = mix(-0.18, 0.16, u); jaw = mix(0.55, 0.05, soft((s.t - 0.05) / 0.08)); lens = -1.42; ear = -0.5; tail = -0.17; z = 0.22 * u; rest = [[-0.5, 0.15], [-0.4, 0.1], [0.75, -0.3], [0.7, -0.3]]; g.fast = 44; }
  else if (s.stun) { const d = shake(s.t); pitch = -0.2 + d * 0.1; head = -0.2 + 0.12 * sin(s.time * 2.3); jaw = 0.4; lens = -0.5; ear = -0.5; roll = 0.16 + d * 0.1; rest = [[-0.4, 0.15], [-0.5, 0.2], [0.2, -0.3], [0.4, -0.2]]; }
  if (s.air) { pitch = clamp(-m.vy / 900, -0.28, 0.12); rest = [[-0.6, 0.3], [-0.5, 0.3], [0.8, -0.4], [0.75, -0.4]]; paws(g, 0, 0, 1, rest); } else paws(g, w, s.warn || s.act || s.stun ? 0 : k, 1, rest);
  g['@body'] = [0, y, z]; g.body = [pitch + s.sway * 0.1, 0, roll]; g.head = [head, 0, 0]; g.jaw = [jaw, 0, 0]; g.lens = [lens, 0, 0]; g.earL = [ear, 0, -0.04]; g.earR = [ear, 0, 0.04]; g.tail1 = [tail, 0.1 * sin(w * 0.5) * k, 0]; g.tail2 = [-0.7 * tail, 0.08 * br, 0]; g.tail3 = [1.5 * tail, 0, 0];
};
export const FOES = {
  pup: {pose: (g, m, s) => rat(g, m, s, true)}, // the young one: no lens yet
  rat: {pose: (g, m, s) => rat(g, m, s, false)}, // runs behind its star glass; an arrow or its own bite throws the glass up
  midge: { // beats its petals fast, hangs still in the air, then folds them and drops sting first
    pose(g, m, s) {
      const w = s.time * 30 + (m.spawnX || 0), b = sin(w), slow = sin(s.time * 1.7 + (m.spawnX || 0)); let flap = -0.42 + 0.88 * b, body = 0.05 * slow + 0.12 * s.go, head = 0.08 * slow, tail = -0.1 + 0.1 * slow, sting = 0, legs = 0.15 + 0.1 * slow, sweep = 0, roll = 0; g.fast = 60;
      if (s.warn) { const u = soft(s.t / 0.22); body = -0.45 * u; tail = -0.7 * u; sting = -0.5 * u; legs = -0.3 * u; head = 0.2 * u; flap = -0.2 + 0.6 * b; }
      if (s.act) { const u = m.goal && m.vy > 60 ? 1 : 0; body = mix(-0.2, 0.29, u); head = -0.2 * u; tail = mix(-0.5, -1.6, u); sting = mix(-0.3, -1.5, u); legs = -0.7 * u; sweep = -0.45 * u; flap = mix(flap, -0.1 + 0.12 * b, u); }
      if (s.stun) { const d = shake(s.t, 11); body = -0.4 + d * 0.2; head = 0.28; tail = -0.3; legs = 0.5; sweep = -0.6; flap = 0.35 + 0.2 * b; roll = 0.4 + d * 0.3; }
      g['@body'] = [0, 0.52 + 0.07 * slow + 0.03 * b, 0]; g.body = [body + s.sway * 0.2, 0, roll]; g.head = [head, 0, 0]; g.abdomen = [tail, 0, 0]; g.sting = [sting, 0, 0]; g.legs = [legs, 0, 0];
      for (const [n, e] of SIDES) { g['wing' + n + '1'] = [sweep, 0, e * flap]; g['wing' + n + '2'] = [sweep * 0.46, 0, e * (mix(flap, -0.42 + 0.88 * sin(w - 0.7), s.stun ? 0 : 1) - 0.06)]; }
    },
  },
  sail: { // drifts under its silver crescent; the horns fold a little when it throws or an arrow rings on them
    pose(g, m, s) {
      const t = s.time * 1.5 + (m.spawnX || 0), b = sin(t), c = sin(t - 1.1); let lift = 0.1 + 0.08 * b, body = -0.05 + 0.05 * b, head = 0.06 * c, roll = 0.05 * c;
      if (m.bare > 0) { lift = 0.34 + 0.06 * sin(s.time * 24); g.fast = 26; }
      if (s.warn) { const u = soft(s.t / 0.3); lift = mix(lift, 0.62, u); body = -0.4 * u; head = -0.2 * u; }
      if (s.act) { const u = soft(s.t / 0.1); lift = mix(0.62, 0.05, u); body = mix(-0.4, 0.5, u); head = 0.3 * u; g.fast = 30; }
      if (s.stun) { const d = shake(s.t, 9, 2.4); lift = 0.8 + d * 0.15; body = -0.3 + d * 0.2; head = 0.3; roll = 0.5 + d * 0.3; }
      g['@body'] = [0, 0.75 + 0.09 * b, 0]; g.body = [body + s.sway * 0.25, 0, roll]; g.head = [head, 0, 0];
      for (const [n, e] of SIDES) { qA.setFromAxisAngle(HINGE, e * lift); put(g, 'sail' + n, qA); g['ribbon' + n + '1'] = [-0.12 + 0.26 * sin(t * 1.5 - 1 + e * 0.5) - s.go * 0.1 + e * 0.09, -e * 0.06, 0]; g['ribbon' + n + '2'] = [0.1 + 0.32 * sin(t * 1.5 - 2.1 + e * 0.5) - e * 0.13, e * 0.08, 0]; }
    },
  },
  mantis: { // walks like a pair of compasses; guards with folded hooks, rears back, strikes both down
    pose(g, m, s) {
      const w = s.run / STRIDE.mantis * TAU, k = s.go, br = sin(s.time * 1.1); let lean = 0.05 + 0.05 * k * sin(w * 2) + 0.02 * br, nod = -0.06 - 0.05 * k * sin(w * 2), up = -0.45 + 0.05 * br, hook = 1.55, yaw = 0.17, fold = 0.36, dial = 0.1 * br, drop = 0.02 * k * cos(w * 2), z = 0;
      if (s.warn) { const u = soft(s.t / 0.4); lean = -0.3 * u; nod = 0.1 * u; up = mix(-0.45, -0.75, u); hook = mix(1.55, -1.45, u); fold = 0.36 * (1 - u); dial = -0.17 * u; z = -0.12 * u; g.fast = 15; }
      else if (s.act) { const u = soft(s.t / 0.09), r = shake(max(0, s.t - 0.09), 30, 9) * 0.1; lean = mix(-0.3, 0.71, u) - r; nod = mix(0.1, -0.27, u); up = mix(-0.75, -0.24, u); hook = mix(-1.45, -0.95, u) + r; fold = 0; yaw = 0.05; dial = 0.38 * u; z = 0.2 * u; g.fast = 42; }
      else if (s.stun) { const d = shake(s.t, 9, 2.4); lean = -0.3 + d * 0.12; nod = 0.3 + 0.08 * sin(s.time * 2.2); up = -0.4; hook = 0.5 + d * 0.3; dial = 0.3 * sin(s.time * 3); fold = 0.1; }
      g['@body'] = [0, drop + s.bob * 0.04 - 0.02 * k, z]; g.neck = [lean + s.sway * 0.12, 0, 0]; g.head = [nod, s.stun ? 0.25 * sin(s.time * 2.3) : 0, 0]; g.disc = [0, dial, 0];
      for (const [n, e] of SIDES) { g['arm' + n + '1'] = [up + e * 0.1, e * yaw, 0]; g['arm' + n + '2'] = [hook, 0, e * fold]; strut(g, 'legF' + n + '1', 'legF' + n + '2', e, w + (e > 0 ? 0 : PI), k, 0.29, 0.34); strut(g, 'legH' + n + '1', 'legH' + n + '2', e, w + (e > 0 ? PI : 0), k, 0.29, 0.18); }
    },
  },
  beetle: { // the wall breaker: three legs down, three up, planets turning over its back; it lowers the fork and tosses
    pose(g, m, s, f) {
      const w = s.run / STRIDE.beetle * TAU, k = s.go, br = sin(s.time * 1.3); let head = 0.05 + 0.05 * k * sin(w * 2) + 0.03 * br, open = 0, body = 0.02 * k * sin(w * 2), z = 0; f.orbit = (f.orbit || 0) + s.dt * (s.warn ? 7 : s.stun ? 0.6 : 1.5);
      if (s.warn) { const u = soft(s.t / 0.3); head = 0.4 * u; body = 0.05 * u; z = -0.22 * u; open = 0.35 * u; g.fast = 16; }
      else if (s.act) { const u = soft(s.t / 0.09); z = mix(-0.22, 0.34, u); head = mix(0.4, -0.49, soft((s.t - 0.05) / 0.09)); body = -0.1 * u; open = 0.35 * (1 - u); g.fast = 42; }
      else if (s.stun) { const d = shake(s.t, 10, 2.6); head = -0.3 + d * 0.15; open = 0.9; body = -0.13 + d * 0.06; }
      g['@body'] = [0, s.bob * 0.04 + 0.015 * k * cos(w * 2), z]; g.body = [body + s.sway * 0.06, 0, 0.02 * k * sin(w)]; g.head = [head, 0, 0]; g.ring = [0, f.orbit, 0];
      for (const [n, e] of SIDES) { g['case' + n] = [0.135 * open, -e * 0.94 * open, e * 0.33 * open]; for (let i = 1; i <= 3; i++) strut(g, 'leg' + n + i + 'a', 'leg' + n + i + 'b', e, w + (e > 0 ? i : i + 1) * PI, k, 0.205, i === 3 ? 0.145 : 0.22); }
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
  const S = {...s, dt: d, t: o.t, go: o.go, sway: clamp(-spring(o.sway, fx, d, 90, 9) * 1.1, -1, 1), bob: clamp(spring(o.bob, fy, d, 120, 11), -1, 1), air: m.ground === false && !MOBS[f.kind].flies && name === 'walk'};
  S.run = s.run / (f.root.scale.x || 1); const dir = m.face > 0 ? 1 : -1; WAY.x = clamp(cos(f.yaw) * dir, -0.6, 0.6); WAY.z = Math.sqrt(1 - WAY.x * WAY.x);
  const g = {}; FOES[f.kind]?.pose(g, m, S, f);
  // feet that walk must follow closely; coming out of a blow it gathers itself slowly
  const want = g.fast || (walks ? mix(14, 60, soft((o.since - 0.1) / 0.35)) : o.since < 0.5 ? 9 : 14); ease(f, g, dt, want);
  const yaw = dir * (PI / 2 - (MOBS[f.kind].flies ? 0.42 : name === 'act' ? 0.24 : mix(0.42, 0.28, o.go))); f.yaw += (yaw - f.yaw) * (1 - exp(-dt * 12)); f.root.rotation.y = f.yaw; f.hot.value = s.warn ? 1 : 0;
}
