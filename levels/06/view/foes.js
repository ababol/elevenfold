// The five monsters of Cormorant Night (models by Astra), moved by their joints. pose() only says where the joints should be; ease() brings them there.
// Feet are placed on the ground and the legs are worked out from them (leg()), so nothing slides: s.run must be metres walked.
import * as T from 'three';
import {figure, M} from './models.js';
import {flat} from './paper.js';
const {PI, sin, cos, min, max, abs, exp, floor} = Math, TAU = PI * 2;
// goal: joint name -> [turn x, y, z] added to its rest pose; '@name' -> [move x, y, z] added to its place.
export function ease(f, goal, dt, speed = 16) { const k = 1 - Math.exp(-dt * speed); for (const j of f.joints) { const b = f.J[j.name], g = goal[j.name], p = goal['@' + j.name]; b.rotation.x += ((g ? g[0] : 0) - b.rotation.x) * k; b.rotation.y += ((g ? g[1] : 0) - b.rotation.y) * k; b.rotation.z += ((g ? g[2] : 0) - b.rotation.z) * k; for (let i = 0; i < 3; i++) { const e = 'xyz'[i], at = j.at[i] + (p ? p[i] : 0); b.position[e] += (at - b.position[e]) * k; } } }
// Metres one full cycle of the feet covers.
export const STRIDE = {imp: 0.95, mink: 1.3, toad: 0.8};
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

// Both legs of a walker: a = steps so far, duty = part of a step the foot stays down, high = how far it lifts.
function walk(f, g, s, a, duty, stride, k, high, fz) { SIDES.forEach(([n], i) => { if (!f.J['foot' + n] || !f.J['thigh' + n] || !f.J['shin' + n]) return; const q = step(a + i * 0.5, duty, stride), F = spot(f, 'foot' + n), air = s.air ? 0.2 : 0; leg(f, g, 'body', 'thigh' + n, 'shin' + n, [F.x, 0, F.z], q.x * k, q.y * high * k + air, q.z * k + fz[i], 'foot' + n, q.down ? 0 : 0.35 * k * sin(PI * q.t)); }); }

/* ---------- what each one does. s has, besides run, moving, warn, act, stun, time: t seconds in this state, go 0..1 walking, sway and bob from springs, air ---------- */
export const FOES = {
  fantail: { // a fat goldfish that swims through the air: the wave runs from its head to its tail, faster when it moves
    pose(g, m, s) {
      const k = s.go, w = s.time * (3 + 7 * k), wave = (d, a) => a * (0.45 + 0.55 * k) * sin(w - d); let pitch = 0.05 * sin(s.time * 1.7), jaw = 0.06 + 0.05 * sin(s.time * 2.6), up = 0.05 * sin(s.time * 1.9 + m.spawnX) - 0.04 * k, fin = 0.25 + 0.3 * sin(w * 0.5), roll = 0.08 * sin(w - 0.6);
      g.body = [pitch, wave(0.2, 0.1), roll]; g.head = [0, wave(-0.6, 0.12), 0]; g.tail1 = [0, wave(0.8, 0.28), 0]; g.tail2 = [0, wave(1.6, 0.42), 0]; g.tail3 = [0, wave(2.5, 0.6), 0]; g.dorsal = [0, 0, wave(1, 0.2)];
      if (s.warn) { const u = soft(s.t / 0.2); g['@body'] = [0, -0.12 * u, -0.2 * u]; g.body = [-0.35 * u, 0, 0]; g.tail1 = [0, 0.5 * u, 0]; g.tail2 = [0, 0.7 * u, 0]; g.tail3 = [0, 0.6 * u, 0]; g.jaw = [0.55 * u, 0, 0]; g.finL = [0, 0, 0.9 * u]; g.finR = [0, 0, -0.9 * u]; g.fast = 18; return; }
      if (s.act || s.air) { const q = s.time * 24; g.body = [clamp(-(m.vy || 0) / 300, -0.7, 0.7) * -1, 0.15 * sin(q), 0]; g.jaw = [0.9, 0, 0]; g.tail1 = [0, 0.3 * sin(q - 0.8), 0]; g.tail2 = [0, 0.45 * sin(q - 1.6), 0]; g.tail3 = [0, 0.6 * sin(q - 2.4), 0]; g.finL = [0, 0, 0.7]; g.finR = [0, 0, -0.7]; g.fast = 30; return; }
      if (s.stun) { const d = shake(s.t, 16, 1.6); g['@body'] = [0, -0.2 * soft(s.t / 0.3), 0]; g.body = [m.ground === false ? s.t * 7 : 0.3, 0, 1.35 * soft(s.t / 0.2) + d * 0.3]; g.tail1 = [0, 0.5 * sin(s.time * 14), 0]; g.tail2 = [0, 0.6 * sin(s.time * 14 - 0.8), 0]; g.jaw = [0.5 + 0.3 * sin(s.time * 6), 0, 0]; g.fast = 20; return; }
      g['@body'] = [0, up + s.bob * 0.05, 0]; g.jaw = [jaw, 0, 0]; g.finL = [0, 0, fin]; g.finR = [0, 0, -fin];
    },
  },
  imp: { // a river imp: trots bow-legged with its oar held flat over its head, and strikes with it
    pose(g, m, s, f) {
      const a = s.run / STRIDE.imp, w = a * TAU, k = s.go, br = sin(s.time * 2); let bd = 0.1 + 0.08 * k, drop = -0.03 - 0.03 * k + 0.03 * k * abs(sin(w)), arm = 0.04 * br, fore = 0, oar = 0.05 * sin(w) * k, hd = -0.1, jaw = 0.08, fz = [0, 0], K = k, side = 0.06 * k * sin(w);
      if (s.warn) { const u = soft(s.t / 0.2); arm = -0.55 * u; fore = -0.35 * u; bd = -0.3 * u; hd = 0.2 * u; jaw = 0.6 * u; oar = -0.35 * u; drop = 0.02; fz = [0.16 * u, -0.12 * u]; g.fast = 18; }
      else if (s.act) { const u = soft(s.t / 0.07); arm = mix(-0.55, 1.7, u); fore = mix(-0.35, 0.35, u); bd = mix(-0.3, 0.55, u); oar = mix(-0.35, 0.5, u); jaw = 0.8; hd = -0.3; drop = -0.12 * u; fz = [0.3 * u, -0.26 * u]; g.fast = 46; }
      else if (s.stun) { const d = shake(s.t); arm = 0.6 + 0.3 * sin(s.time * 11); fore = 0.5; bd = -0.35 + d * 0.2; hd = 0.3 * sin(s.time * 3); jaw = 0.7; drop = -0.08; K = 0; fz = [0.12, -0.12]; }
      else if (s.air) { arm = -0.3; fz = [0.2, -0.2]; K = 0; jaw = 0.5; }
      g['@body'] = [0, drop + s.bob * 0.05, 0]; g.body = [bd, side, 0.07 * k * sin(w)]; g.head = [hd - bd * 0.5, 0.12 * sin(s.time * 0.9) * (1 - k), 0]; g.jaw = [jaw, 0, 0]; g.oar = [oar, 0, 0]; for (const [n] of SIDES) { g['arm' + n] = [arm, 0, 0]; g['fore' + n] = [fore, 0, 0]; }
      walk(f, g, s, a, 0.5, STRIDE.imp, K, 0.2, fz);
    },
  },
  mink: { // runs low behind its eel trap; pushed over, the trap tips up and its belly is bare
    pose(g, m, s, f) {
      const a = s.run / STRIDE.mink, w = a * TAU, k = s.go, br = sin(s.time * 1.6); let bd = 0.05 * k * sin(w * 2), ch = -0.05 * k * sin(w * 2 - 0.8), nk = 0.05 * br, hd = 0.08 * k * sin(w * 2 - 1.4), jaw = 0.08, trap = 0.04 * k * sin(w * 2), arm = 0.06 * k * sin(w * 2), drop = 0.02 * k * sin(w * 2), tail = 0.25, K = k, fz = [0, 0];
      if (m.open > 0) { trap = -0.9; nk = -0.4; jaw = 0.5; g.fast = 18; }
      if (s.warn) { const u = soft(s.t / 0.3); bd = 0.22 * u; ch = 0.12 * u; nk = -0.3 * u; jaw = 0.45 * u; drop = -0.12 * u; trap = -0.12 * u; tail = 0.7; fz = [0.1 * u, -0.25 * u + 0.05 * sin(s.time * 26) * u]; g.fast = 16; }
      else if (s.act) { const q = sin(w * 2); K = 1; bd = 0.1 + 0.14 * q; ch = -0.12 * q; nk = 0.12; jaw = 0.7; trap = 0.12; drop = -0.05 + 0.05 * q; tail = 0.1; g.fast = 34; }
      else if (s.stun) { const d = shake(s.t, 10, 2); bd = -0.4 + d * 0.15; ch = -0.25; nk = -0.3; hd = 0.3 * sin(s.time * 2.6); jaw = 0.6; trap = -1.15 + d * 0.2; arm = -0.8; drop = -0.05; tail = 0.5; K = 0; g.fast = 14; }
      g['@body'] = [0, drop + s.bob * 0.04, 0]; g.body = [bd, 0, 0.03 * k * sin(w)]; g.chest = [ch, 0.07 * k * sin(w), 0]; g.neck = [nk, 0, 0]; g.head = [hd, 0.15 * sin(s.time * 0.8) * (1 - k), 0]; g.jaw = [jaw, 0, 0]; g.trap = [trap, 0, 0]; for (const [n] of SIDES) { g['arm' + n] = [arm, 0, 0]; g['fore' + n] = [arm * 0.5, 0, 0]; }
      g.tail1 = [tail, 0.2 * sin(s.time * 2 + w), 0]; g.tail2 = [tail * 0.5, 0.3 * sin(s.time * 2 + w - 0.8), 0]; g.tail3 = [-tail * 0.4, 0.35 * sin(s.time * 2 + w - 1.6), 0]; walk(f, g, s, a, 0.5, STRIDE.mink, K, 0.16, fz);
    },
  },
  toad: { // the wall breaker: a heavy waddle, a drum on its back; it swings its mallet all the way round
    pose(g, m, s, f) {
      const a = s.run / STRIDE.toad, w = a * TAU, k = s.go, br = sin(s.time * 1.1); let bd = 0.03 * br, hd = -0.05, jaw = 0.06 + 0.05 * br, armR = -0.25 + 0.08 * k * sin(w), foreR = -0.3, armL = 0.12 * k * sin(w + PI), drop = 0.03 * br - 0.03 * k, drum = 0.04 * k * sin(w * 2), mal = 0, fz = [0, 0], K = k, turn = 0;
      if (s.warn) { const u = soft(s.t / 0.34); armR = mix(-0.25, -2.5, u); foreR = mix(-0.3, -0.7, u); mal = -0.3 * u; bd = -0.25 * u; hd = 0.15 * u; jaw = 0.4 * u; armL = 0.5 * u; drop = 0.05 * u; fz = [0.12 * u, -0.1 * u]; turn = -0.25 * u; g.fast = 14; }
      else if (s.act) { const u = soft(s.t / 0.1), r = shake(max(0, s.t - 0.1), 30, 8) * 0.12; armR = mix(-2.5, -0.35, u) - r; foreR = mix(-0.7, 0.05, u); mal = 0.35 * u; bd = mix(-0.25, 0.42, u) - r; hd = -0.3 * u; jaw = 0.7; armL = -0.5 * u; drop = -0.12 * u; drum = -0.12 * u + r; fz = [0.25 * u, -0.18 * u]; turn = 0.25 * u; g.fast = 44; }
      else if (s.stun) { const d = shake(s.t, 9, 2.2); bd = -0.3 + d * 0.15; hd = 0.2 * sin(s.time * 2.2); jaw = 0.75; armR = 0.3; foreR = 0; armL = 0.4; drop = -0.08; K = 0; g.fast = 13; }
      g['@body'] = [0.05 * k * sin(w), drop + s.bob * 0.04, 0]; g.body = [bd, turn, 0.07 * k * sin(w)]; g.head = [hd, 0.15 * sin(s.time * 0.7) * (1 - k), 0]; g.jaw = [jaw, 0, 0]; g.drum = [drum, 0, 0]; g.armR = [armR, 0, 0]; g.foreR = [foreR, 0, 0]; g.armL = [armL, 0, 0]; g.foreL = [-0.2, 0, 0]; g.mallet = [mal, 0, 0]; walk(f, g, s, a, 0.62, STRIDE.toad, K, 0.13, fz);
    },
  },
  lantern: { // a paper lantern with one eye that beats two torn wings; it leans back, opens wide and spits a flame
    pose(g, m, s) {
      const w = s.time * 7.5, b = sin(w), slow = sin(s.time * 1.3 + m.spawnX); let wing = 0.15 + 0.6 * b, jaw = 0.12 + 0.08 * slow, pitch = 0.1 * s.go, tongue = 0.1 * slow, lid = 0.05;
      if (s.warn) { const u = soft(s.t / 0.3); pitch = -0.5 * u; jaw = 0.9 * u; lid = -0.35 * u; wing = 0.7 + 0.25 * b; g.fast = 16; } else if (s.act) { pitch = 0.4; jaw = 1.1; lid = -0.3; tongue = -0.5; g.fast = 36; } else if (s.stun) { const d = shake(s.t, 12, 2); pitch = 0.5 + d * 0.3; jaw = 0.7; wing = -0.7 + 0.2 * sin(s.time * 20); lid = 0.4; g.fast = 14; }
      g['@body'] = [0, 0.06 * slow - 0.05 * b, 0]; g.body = [pitch + s.sway * 0.3, 0, 0.1 * slow]; g.jaw = [jaw, 0, 0]; g.lid = [lid, 0, 0]; g.tongue = [tongue + 0.15 * sin(s.time * 3), 0, 0]; g.wingL = [0, 0.15 * cos(w), wing]; g.wingR = [0, -0.15 * cos(w), -wing]; g.tassel1 = [-pitch * 0.8 - s.sway * 0.7 + 0.1 * slow, 0, 0.12 * sin(s.time * 2.1)]; g.tassel2 = [-s.sway * 0.8 + 0.14 * sin(s.time * 2.1 - 0.8), 0, 0]; g.eye = [0, 0.3 * sin(s.time * 0.7), 0];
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
