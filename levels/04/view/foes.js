// The five monsters of The Hanging Sawmill (models by Astra), moved by their joints. pose() only says where the joints should be; ease() brings them there.
// Feet are placed on the ground and the legs are worked out from them (leg()), so nothing slides: s.run must be metres walked.
import * as T from 'three';
import {figure, M} from './models.js';
import {flat} from './flat.js';
export const WARNS = [1.1, 0.5, 0.16]; // they glow orange before they strike
const {PI, sin, cos, min, max, abs, exp, floor} = Math, TAU = PI * 2;
// goal: joint name -> [turn x, y, z] added to its rest pose; '@name' -> [move x, y, z] added to its place.
export function ease(f, goal, dt, speed = 16) { const k = 1 - Math.exp(-dt * speed); for (const j of f.joints) { const b = f.J[j.name], g = goal[j.name], p = goal['@' + j.name]; b.rotation.x += ((g ? g[0] : 0) - b.rotation.x) * k; b.rotation.y += ((g ? g[1] : 0) - b.rotation.y) * k; b.rotation.z += ((g ? g[2] : 0) - b.rotation.z) * k; for (let i = 0; i < 3; i++) { const e = 'xyz'[i], at = j.at[i] + (p ? p[i] : 0); b.position[e] += (at - b.position[e]) * k; } } }
// Metres one full cycle of the feet covers.
export const STRIDE = {pup: 1.15, hound: 2.1, jaw: 0.95, stump: 0.9, moth: 1};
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
const DEG = PI / 180, FOUR = ['FL', 'FR', 'BL', 'BR'];
// Four paws: at[i] = [forward, up, slope of the foot] on top of the step the gait gives. gait: when each paw falls.
function paws(f, g, a, k, stride, duty, high, gait, at) { FOUR.forEach((n, i) => { const q = step(a + gait[i], duty, stride), F = spot(f, 'foot' + n), o = at?.[i] || [0, 0, 0], roll = q.down ? 0 : 0.7 * sin(PI * q.t); leg(f, g, 'body', 'thigh' + n, 'shin' + n, [F.x, 0, F.z], q.x * k, q.y * high * k + o[1], q.z * k + o[0], 'foot' + n, roll * k + o[2]); }); }
const TROT = [0, 0.5, 0.5, 0], GALLOP = [0, 0.12, 0.52, 0.64];
// Pup and hound have one build, the hound is twice as tall (u).
function dog(g, m, s, f, u, big) {
  const a = s.run / STRIDE[f.kind], w = a * TAU, br = sin(s.time * 2.1), fast = !big || s.act; let k = s.go, drop = 0.01 * br, pitch = 0, nk = 0.05 * br, jaw = 0.05, t1 = -0.2 + 0.12 * sin(s.time * 1.7), t2 = -0.1 + 0.16 * sin(s.time * 1.7 - 0.8), tusk = 0, wag = 0.25 * sin(s.time * 2.6), at = null, roll = 0, tilt = 0;
  if (fast) { drop += k * (0.07 * sin(w + 0.7) - 0.04); pitch = k * 0.17 * sin(w - 0.5); nk = mix(nk, -pitch * 0.8 - 0.05, k); t1 = mix(t1, -0.45 - 0.25 * sin(w), k); t2 = mix(t2, 0.25 * sin(w - 1), k); } else { drop += k * 0.03 * sin(w * 2); pitch = k * 0.03 * sin(w * 2 + 1); nk = mix(nk, 0.12 + 0.05 * sin(w * 2), k); roll = 0.03 * k * sin(w); }
  drop += s.bob * 0.05;
  if (s.sits) { const j = 0.02 * sin(s.time * 9 + m.spawnX); k = 0; pitch = -21 * DEG + j; drop = -0.096; nk = 24 * DEG - j + 0.1 * sin(s.time * 1.9); t1 = -32 * DEG; t2 = 23 * DEG + 0.2 * sin(s.time * 6); at = [[-0.055, 0, 0], [0.019, 0, 0], [0.086, 0, 0], [0.014, 0, 0]]; jaw = 0.1 + 0.1 * abs(sin(s.time * 7)); if (s.warn) { jaw = 0.7; nk = -0.2; } }
  else if (s.warn) { const v = soft(s.t / 0.18), scrape = big ? max(0, sin(s.time * 13)) : 0; k = 0; pitch = mix(0, big ? 0.17 : 0.25, v) + 0.02 * sin(s.time * 38) * v; drop = -(big ? 0.055 : 0.1) * v; nk = (big ? 0.24 : -0.05) * v; jaw = 0.3 * v; t1 = mix(-0.2, -0.75, v); t2 = -0.3 * v; tusk = -0.1 * v; at = [[0.13 * v - scrape * 0.22 * v, scrape * 0.05 * v, 0], [0.11 * v, 0, 0], [-0.085 * v, 0, 0], [-0.04 * v, 0, 0]]; g.fast = 18; }
  else if (s.act && big) { const v = soft(s.t / 0.12); k = 1; nk += 0.12 * v; jaw = 0.4; t1 = -0.8; t2 = -0.1; tusk = -0.08; drop -= 0.04; g.fast = 40; }
  else if (s.act || s.air) { const v = clamp((m.vy || 0) / 260, -1, 1), x = 0.22 + 0.1 * v; k = 0; pitch = -0.22 + 0.32 * v; nk = 0.05 - 0.15 * v; jaw = s.act ? 0.62 : 0.15; t1 = -0.03 - 0.4 * v; t2 = -0.16; at = [[x, 0.16, 0.5], [x * 0.7, 0.13, 0.4], [-x * 1.15, 0.12, 1], [-x, 0.09, 0.9]]; g.fast = 24; }
  else if (s.stun) { const d = shake(s.t); k = 0; pitch = -0.13 + d * 0.16; drop = -0.08; nk = -0.3 + d * 0.4; tilt = 0.28 * sin(s.time * 3.1); jaw = 0.55; t1 = -0.4 + d * 0.3; t2 = -0.2; at = [[0.12, 0, 0], [0.13, 0, 0], [-0.08, 0, 0], [-0.09, 0, 0]]; roll = 0.12 * sin(s.time * 2.4); g.fast = 16; }
  g['@body'] = [0, drop * u, 0]; g.body = [pitch + s.sway * 0.12, 0, roll]; g.head = [nk, tilt, 0]; g.jaw = [jaw, 0, 0]; g.tail1 = [t1, wag * (1 - k * 0.6), 0]; g.tail2 = [t2, wag * 0.8, 0]; if (big) g.tusks = [tusk, 0, 0];
  if (at) at = at.map(o => [o[0] * u, o[1] * u, o[2]]); paws(f, g, a, k, STRIDE[f.kind], fast ? 0.36 : 0.62, (fast ? 0.2 : 0.12) * u, fast ? GALLOP : TROT, at);
}
export const FOES = {
  pup: {pose(g, m, s, f) { dog(g, m, s, f, 1, false); }}, // Cinder Pup: small and quick; crouches before it jumps aboard a log, then sits on the arrow
  hound: {pose(g, m, s, f) { dog(g, m, s, f, 1.95, true); }}, // Hearth Hound: scrapes the planks, then runs its tusks into you
  jaw: { // Longjaw: creeps flat over the planks, bites, or rears up to its full three metres
    pose(g, m, s, f) {
      const a = s.run / STRIDE.jaw, w = a * TAU, k = s.go, br = sin(s.time * 1.4), side = sin(w); let hd = 0.03 + 0.02 * br, jw = 0.06 + 0.04 * max(0, br), t1 = [0.05, 0.3 * k * side + 0.08 * br, 0], t2 = [0, 0, 0], fr = [0, 0], bk = [0, 0];
      g['@body'] = [0, 0.012 * k * abs(side) + s.bob * 0.03, 0]; g.body = [0, 0.09 * k * side, 0.03 * k * side];
      if (m.up && (s.warn || s.act)) { const v = s.warn ? 0.22 * soft(s.t / 0.3) : soft(s.t / 0.12) * (1 - 0.4 * soft((s.t - 0.2) / 0.1)); // straight up: the hind feet stay where they are
        g['@body'] = [0, 0.91 * sin(v * PI / 2), -0.12 * v]; g.body = [-88 * DEG * v, 0, 0]; hd = -16 * DEG * v; jw = s.warn ? 1.1 * soft(s.t / 0.25) : mix(1.15, 0.1, soft((s.t - 0.1) / 0.07)); if (s.warn) hd = -0.55 * soft(s.t / 0.25); t1 = [34 * DEG * v, 0, 0]; t2 = [-85 * DEG * v, 0, 0]; for (const n of ['L', 'R']) { g['legB' + n] = [127 * DEG * v, 0, 0]; g['footB' + n] = [-39 * DEG * v, 0, 0]; g['legF' + n] = [72 * DEG * v, 0, 0]; g['footF' + n] = [27 * DEG * v, 0, 0]; } g.fast = s.act ? 45 : 16; }
      else {
        if (s.warn) { const v = soft(s.t / 0.2); jw = 70 * DEG * v; hd = -51 * DEG * v; g['@body'] = [0, 0.02 * v, -0.16 * v]; t2 = [19 * DEG * v, 0, 0]; g.fast = 18; }
        else if (s.act) { const v = soft(s.t / 0.06); jw = mix(70 * DEG, 0.02, v); hd = mix(-51 * DEG, 0.04, v); g['@body'] = [0, 0.05, 0.34 * v]; g.fast = 46; }
        else if (s.stun) { const d = shake(s.t); g.body = [0, 0, 0.2 * d]; hd = -0.2 + 0.1 * sin(s.time * 3); jw = 0.5; t1 = [0.2, 0.3 * d, 0]; g.fast = 14; }
        FOUR.forEach((n, i) => { const q = step(a + TROT[i], 0.6, 1), v = clamp(q.z / 0.3, -1, 1) * k, up = q.down ? 0 : sin(PI * q.t) * k; g['leg' + n] = [(n[0] === 'F' ? -0.28 : -0.2) * v, 0, (n[1] === 'L' ? 1 : -1) * 0.22 * up]; g['foot' + n] = [(n[0] === 'F' ? 0.28 : 0.2) * v, 0, 0]; });
      }
      g.head = [hd, -0.07 * k * side, 0]; g.jaw = [jw, 0, 0]; g.tail1 = t1; g.tail2 = t2;
    },
  },
  stump: { // Stumpback: stamps along; its lid flies open when it lifts the saw
    pose(g, m, s, f) {
      const a = s.run / STRIDE.stump, w = a * TAU, k = s.go, br = sin(s.time * 1.1); let lid = -0.03 * abs(sin(w * 2)) * k - 0.012 * max(0, br), L = -0.1 + 0.18 * k * sin(w), R = 0.05 - 0.16 * k * sin(w), bd = 0.02 * br, drop = 0.03 * k * abs(sin(w)), lean = 0.075 * k * sin(w);
      if (s.warn) { const v = soft(s.t / 0.28); L = -73 * DEG * v; R = -10 * DEG * v; lid = -60 * DEG * soft(s.t / 0.35); bd = -0.09 * v; g.fast = 14; }
      else if (s.act) { const v = soft(s.t / 0.1); L = mix(-73 * DEG, 0.55, v); R = 0.38 * v; lid = mix(-1.05, -0.5, v); bd = mix(-0.09, 0.2, v); drop = -0.06 * v; g.fast = 34; }
      else if (s.stun) { const d = shake(s.t, 9, 2.4); lid = -1.05 + d * 0.2; L = 0.2; R = 0.3; bd = 0.05 + d * 0.12; lean = 0.08 * sin(s.time * 2.6); g.fast = 13; }
      g['@body'] = [0, drop + s.bob * 0.03, 0]; g.body = [bd, 0, lean]; g.lid = [lid, 0, 0]; g.armL = [L, 0, 0]; g.armR = [R, 0, 0]; f.J.blade.rotation.x = f.roll * 1.6;
      FOUR.forEach((n, i) => { const q = step(a + TROT[i], 0.6, 1), v = clamp(q.z / 0.3, -1, 1) * k; g['leg' + n] = [-0.33 * v - bd, 0, -lean]; });
    },
  },
  moth: { // Kiln Moth: beats its curled wings, swings its lantern, shakes an ember loose
    pose(g, m, s, f) {
      const w = s.time * 11 + m.spawnX, b = sin(w); let root = -0.12 + 0.66 * b, end = 0.05 + 0.3 * sin(w - 1.1), bd = 0.12 * s.go - 0.05 * b, belly = 0.12 * sin(s.time * 2.3) - s.sway * 0.4, lg = 0.3 + 0.1 * b;
      if (s.warn) { const v = soft(s.t / 0.2); root += 0.3 * v; bd = -0.15 * v; belly = 0.35 * v; lg = -0.4 * v; g.fast = 22; } else if (s.act) { const v = 1 - soft(s.t / 0.3); belly = mix(0.1, -54 * DEG, v); bd = -0.12; lg = -27 * DEG; g.fast = 30; } else if (s.stun) { root = -0.1 + 0.2 * b; end = 0.42; bd = 66 * DEG; belly = 21 * DEG; g.fast = 14; }
      g['@body'] = [0, -0.06 * b, 0]; g.body = [bd, 0, 0.06 * sin(s.time * 1.3)]; g.head = [-bd * 0.5, 0.15 * sin(s.time * 0.9), 0]; g.belly = [belly, 0, 0]; g.legs = [lg, 0, 0]; for (const [n, e] of SIDES) { g[`wing${n}1`] = [0, 0, e * root]; g[`wing${n}2`] = [0, 0, e * end]; } g.fast ||= 34;
    },
  },
};

/* ---------- from the state of the game to a pose: how long it has been in this state, weight that lags behind ---------- */
const spring = (o, pull, dt, stiff, damp) => { const n = max(1, Math.ceil(dt / 0.016)), h = dt / n; for (let i = 0; i < n; i++) { o.v += (pull - o.x * stiff - o.v * damp) * h; o.x += o.v * h; } return o.x; };
export function poseFoe(f, m, s, dt) {
  if (s.warn) f.flash.set(...WARNS, f.flash.w); else if (m.flash > 0) f.flash.set(1, 1, 1, f.flash.w);
  const o = f.life ||= {name: '', t: 9, go: 0, since: 9, vx: 0, vy: 0, sway: {x: 0, v: 0}, bob: {x: 0, v: 0}}, name = s.stun ? 'stun' : s.act ? 'act' : s.warn ? 'warn' : 'walk', d = min(dt, 0.1);
  if (name !== o.name) { if (name === 'walk') o.since = 0; o.name = name; o.t = 0; } else o.t += dt; o.since += dt;
  const walks = name === 'walk' && s.moving; o.go += clamp((walks ? 1 : 0) - o.go, -d * 6, d * 6);
  const v = (m.vx || 0) / 45 * (m.face > 0 ? 1 : -1), vy = -(m.vy || 0) / 45, fx = d > 0 ? clamp((v - o.vx) / d, -14, 14) : 0, fy = d > 0 && m.ground === false ? clamp((vy - o.vy) / d, -14, 14) : m.ground && o.vy < -1 ? -60 : 0; o.vx = v; o.vy = m.ground === false ? vy : 0;
  f.roll = (f.roll || 0) + d * (name === 'warn' ? 13 * soft(o.t / 0.4) : name === 'stun' ? v * 1.6 * exp(-o.t * 3) : v * 1.6);
  const S = {...s, dt: d, t: o.t, go: o.go, sway: clamp(-spring(o.sway, fx, d, 90, 9) * 1.1, -1, 1), bob: clamp(spring(o.bob, fy, d, 120, 11), -1, 1), air: m.ground === false && f.kind !== 'moth' && name === 'walk', sits: !!m.ride};
  S.run = s.run / (f.root.scale.x || 1); const dir = m.face > 0 ? 1 : -1; WAY.x = clamp(cos(f.yaw) * dir, -0.6, 0.6); WAY.z = Math.sqrt(1 - WAY.x * WAY.x);
  const g = {}; FOES[f.kind]?.pose(g, m, S, f);
  // feet that walk must follow closely; coming out of a blow it gathers itself slowly
  const want = g.fast || (walks ? mix(14, 60, soft((o.since - 0.1) / 0.35)) : o.since < 0.5 ? 9 : 14); ease(f, g, dt, want);
  const yaw = dir * (PI / 2 - (f.kind === 'moth' ? 0.5 : s.crouch ? 0.3 : name === 'act' ? 0.24 : mix(0.42, 0.28, o.go))); f.yaw += (yaw - f.yaw) * (1 - exp(-dt * 12)); f.root.rotation.y = f.yaw; f.hot.value = s.warn ? 1 : 0;
}
