// The five monsters of the Sleeping Hills, moved by their joints. pose() only says where the joints should be; ease() brings them there.
// STAND-IN: plain shapes that work, until Astra's beasts take their place (sky/game/beasts.md). The helpers (ease, leg, step, poseFoe) are level 3's and good to keep.
// Feet are placed on the ground and the legs are worked out from them (leg()), so nothing slides: s.run must be metres walked.
import * as T from 'three';
import {figure, M} from './models.js';
import {flat} from './flat.js';
import {mergeGeometries} from '../vendor/utils/BufferGeometryUtils.js';
const {PI, sin, cos, min, max, abs, exp, floor} = Math, TAU = PI * 2;
// goal: joint name -> [turn x, y, z] added to its rest pose; '@name' -> [move x, y, z] added to its place.
export function ease(f, goal, dt, speed = 16) { const k = 1 - Math.exp(-dt * speed); for (const j of f.joints) { const b = f.J[j.name], g = goal[j.name], p = goal['@' + j.name]; b.rotation.x += ((g ? g[0] : 0) - b.rotation.x) * k; b.rotation.y += ((g ? g[1] : 0) - b.rotation.y) * k; b.rotation.z += ((g ? g[2] : 0) - b.rotation.z) * k; for (let i = 0; i < 3; i++) { const e = 'xyz'[i], at = j.at[i] + (p ? p[i] : 0); b.position[e] += (at - b.position[e]) * k; } } }
// Metres one full cycle of the feet covers.
export const STRIDE = {lamb: 0.6, ram: 1.4, finch: 1, kid: 0.9, brass: 0.9};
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

/* ---------- stand-ins: a body, a head, four legs or two wings ---------- */
const LOOKS = {lamb: [0.5, 0.42, '#fff4ea', '#3b2a3a'], ram: [0.8, 0.62, '#f2dcc4', '#8a5a34'], finch: [0.42, 0.3, '#7fb6d0', '#e8a86a'], kid: [0.6, 0.62, '#8f86b8', '#4a4470'], brass: [1.15, 0.95, '#c98f4a', '#7a5228']};
export async function loadBeasts() {
  for (const kind in LOOKS) {
    const [long, high, wool, dark] = LOOKS[kind], flies = kind === 'finch', w = high * 0.36, y = flies ? 0 : high * 0.72, joints = [{name: 'base', parent: null, world: [0, 0, 0]}, {name: 'body', parent: 'base', world: [0, y, 0]}, {name: 'head', parent: 'body', world: [0, y + w * 0.7, long * 0.55]}], parts = [];
    const add = (g, joint, colour, x, py, z) => { g.translate(x, py, z); const n = g.attributes.position.count, c = new T.Color(colour), col = new Float32Array(n * 3), kj = new Float32Array(n * 2), si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { col.set([c.r, c.g, c.b], i * 3); kj[i * 2 + 1] = si[i * 4] = joint; sw[i * 4] = 255; } g.deleteAttribute('uv'); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute('_kj', new T.BufferAttribute(kj, 2)); g.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4, true)); parts.push(g); };
    add(new T.SphereGeometry(1, 18, 12).scale(w, w, long * 0.5), 1, wool, 0, y, 0); add(new T.SphereGeometry(w * 0.55, 12, 9), 2, dark, 0, y + w * 0.8, long * 0.62);
    if (!flies) for (const s of [-1, 1]) add(new T.TorusGeometry(w * 0.32, w * 0.12, 8, 14).rotateY(Math.PI / 2), 2, '#e2b56c', s * w * 0.55, y + w * 0.95, long * 0.55);
    for (const [i, [s, f]] of (flies ? [[-1, 0], [1, 0]] : [[-1, 1], [1, 1], [-1, -1], [1, -1]]).entries()) { const at = flies ? [s * w * 0.7, y, 0] : [s * w * 0.55, y * 0.8, f * long * 0.3]; joints.push({name: 'limb' + i, parent: 'body', world: at}); add(flies ? new T.BoxGeometry(0.5, 0.03, 0.22) : new T.CylinderGeometry(0.05, 0.05, at[1], 7), 3 + i, flies ? wool : dark, at[0] + (flies ? s * 0.25 : 0), flies ? y : at[1] / 2, at[2]); }
    for (const j of joints) { const p = joints.find(q => q.name === j.parent); j.at = p ? j.world.map((v, i) => v - p.world[i]) : [...j.world]; } const g = mergeGeometries(parts); g.computeBoundingSphere(); g.computeBoundingBox(); M[file(kind)] = {name: file(kind), solid: [g], leaf: [], glass: [], joints};
  }
  return Object.keys(LOOKS).map(file);
}
// s has, besides run, moving, warn, act, stun, time: t seconds in this state, go 0..1 walking, sway and bob from springs, air. m.thrown > 0: a hill threw it into the air. m.bare > 0: it lies on its back (Brass Ram)
const beast = {pose(g, m, s, f) {
  const w = s.run / STRIDE[f.kind] * TAU, k = s.go; for (let i = 0; i < 4; i++) g['limb' + i] = [0.6 * k * sin(w + (i === 0 || i === 3 ? 0 : PI)), 0, 0]; g['@body'] = [0, 0.05 * k * abs(sin(w)), 0];
  if (s.warn) { g.head = [0.5, 0, 0]; g.body = [0.12, 0, 0]; } if (s.act) g.head = [0.8, 0, 0]; if (m.thrown) g.body = [s.time * 9 % TAU, 0, 0], g.fast = 60; else if (s.stun) { g.body = m.bare > 0 ? [0, 0, PI] : [0, 0, 0.4]; g['@body'] = [0, m.bare > 0 ? -0.2 : -0.1, 0]; }
}};
export const FOES = {lamb: beast, ram: beast, kid: beast, brass: beast, finch: {pose(g, m, s) { const w = m.mode === 'act' ? -0.7 : 0.6 * sin(s.time * 22); g.limb0 = [0, 0, -w]; g.limb1 = [0, 0, w]; g.body = [m.mode === 'act' && m.vy > 60 ? 0.8 : 0, 0, 0]; g.fast = 40; }}};

/* ---------- from the state of the game to a pose: how long it has been in this state, weight that lags behind ---------- */
const spring = (o, pull, dt, stiff, damp) => { const n = max(1, Math.ceil(dt / 0.016)), h = dt / n; for (let i = 0; i < n; i++) { o.v += (pull - o.x * stiff - o.v * damp) * h; o.x += o.v * h; } return o.x; };
export function poseFoe(f, m, s, dt) {
  const o = f.life ||= {name: '', t: 9, go: 0, since: 9, vx: 0, vy: 0, sway: {x: 0, v: 0}, bob: {x: 0, v: 0}}, name = s.stun ? 'stun' : s.act ? 'act' : s.warn ? 'warn' : 'walk', d = min(dt, 0.1);
  if (name !== o.name) { if (name === 'walk') o.since = 0; o.name = name; o.t = 0; } else o.t += dt; o.since += dt;
  const walks = name === 'walk' && s.moving; o.go += clamp((walks ? 1 : 0) - o.go, -d * 6, d * 6);
  const v = (m.vx || 0) / 45 * (m.face > 0 ? 1 : -1), vy = -(m.vy || 0) / 45, fx = d > 0 ? clamp((v - o.vx) / d, -14, 14) : 0, fy = d > 0 && m.ground === false ? clamp((vy - o.vy) / d, -14, 14) : m.ground && o.vy < -1 ? -60 : 0; o.vx = v; o.vy = m.ground === false ? vy : 0;
  f.roll = (f.roll || 0) + d * (name === 'warn' ? 13 * soft(o.t / 0.4) : name === 'stun' ? v * 1.6 * exp(-o.t * 3) : v * 1.6);
  const S = {...s, dt: d, t: o.t, go: o.go, sway: clamp(-spring(o.sway, fx, d, 90, 9) * 1.1, -1, 1), bob: clamp(spring(o.bob, fy, d, 120, 11), -1, 1), air: m.ground === false && f.kind !== 'finch' && name === 'walk'};
  S.run = s.run / (f.root.scale.x || 1); const dir = m.face > 0 ? 1 : -1; WAY.x = clamp(cos(f.yaw) * dir, -0.6, 0.6); WAY.z = Math.sqrt(1 - WAY.x * WAY.x);
  const g = {}; FOES[f.kind]?.pose(g, m, S, f);
  // feet that walk must follow closely; coming out of a blow it gathers itself slowly
  const want = g.fast || (walks ? mix(14, 60, soft((o.since - 0.1) / 0.35)) : o.since < 0.5 ? 9 : 14); ease(f, g, dt, want);
  const yaw = dir * (PI / 2 - (f.kind === 'finch' ? 0.42 : name === 'act' ? 0.24 : mix(0.42, 0.28, o.go))); f.yaw += (yaw - f.yaw) * (1 - exp(-dt * 12)); f.root.rotation.y = f.yaw; f.hot.value = s.warn ? 1 : 0;
}
