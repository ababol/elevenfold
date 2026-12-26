// The five monsters of the Canyon of Twins (models by Astra), moved by their joints. pose() only says where the joints should be; ease() brings them there.
// Feet are placed on the ground and the legs are worked out from them (leg()), so nothing slides: s.run must be metres walked.
import * as T from 'three';
import {figure, M} from './models.js';
import {flat} from './flat.js';
const {PI, sin, cos, min, max, abs, exp, floor} = Math, TAU = PI * 2;
// goal: joint name -> [turn x, y, z] added to its rest pose; '@name' -> [move x, y, z] added to its place.
export function ease(f, goal, dt, speed = 16) { const k = 1 - Math.exp(-dt * speed); for (const j of f.joints) { const b = f.J[j.name], g = goal[j.name], p = goal['@' + j.name]; b.rotation.x += ((g ? g[0] : 0) - b.rotation.x) * k; b.rotation.y += ((g ? g[1] : 0) - b.rotation.y) * k; b.rotation.z += ((g ? g[2] : 0) - b.rotation.z) * k; for (let i = 0; i < 3; i++) { const e = 'xyz'[i], at = j.at[i] + (p ? p[i] : 0); b.position[e] += (at - b.position[e]) * k; } } }
// Metres one full cycle of the feet covers.
export const STRIDE = {hopper: 1.35, lizard: 1.15, hook: 1, coil: 0.75, crab: 0.5};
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
const NONE = [0, 0, 0], BODY = ['body'], CHEST = ['body', 'chest'];
// A leg whose foot rests at `rest` (metres, seen from the feet of the model) and now has to stand at x, y, z more than that, whatever the body does.
// chain: the joints that carry the leg, from the outside in (body, chest). foot: the joint of a foot that keeps its own slope `pitch`, turning about its toes.
export function leg(f, g, chain, a, b, rest, x, y, z, foot, pitch = 0) {
  aim.set(rest[0] + x, rest[1] + y, rest[2] + z);
  if (foot) { const F = spot(f, foot); v2.set(F.x - rest[0], F.y - rest[1], F.z - rest[2]); const c = cos(pitch), s = sin(pitch); aim.add(v2.set(v2.x, v2.y * c - v2.z * s, v2.y * s + v2.z * c)); tip.copy(F); } else tip.set(...rest);
  qRoot.identity(); for (const root of chain) { const R = spot(f, root), mv = g['@' + root] || NONE; turn(qA, g[root]).invert(); aim.sub(R); aim.x -= mv[0]; aim.y -= mv[1]; aim.z -= mv[2]; aim.applyQuaternion(qA).add(R); qRoot.premultiply(qA); }
  limb(f, g, a, b, tip, aim); if (foot) { turn(qB, [pitch, 0, 0]).premultiply(qRoot).premultiply(qF.invert()); put(g, foot, qB); }
}
// Where a foot is in its step: z from +half to -half while it stands (at the speed of the ground), then forward through the air.
// WAY is the way it travels as the body sees it: the body is turned a little towards the camera, the feet still follow the road.
const OUT = {x: 0, z: 0, y: 0, t: 0, down: true}, WAY = {x: 0, z: 1};
function step(phase, duty, stride) { const p = frac(phase); if (p < duty) { OUT.z = (0.5 - p / duty) * duty * stride; OUT.y = 0; OUT.t = 0; OUT.down = true; } else { const t = (p - duty) / (1 - duty), e = t * t * (3 - 2 * t); OUT.z = (e * 1.08 - 0.04 - 0.5) * duty * stride; OUT.y = sin(PI * t) ** 0.8; OUT.t = t; OUT.down = false; } OUT.x = OUT.z * WAY.x; OUT.z *= WAY.z; return OUT; }
const shake = (t, rate = 13, fade = 3.2) => exp(-t * fade) * sin(t * rate);

/* ---------- what each one does. s has, besides run, moving, warn, act, stun, time: t seconds in this state, go 0..1 walking, sway and bob from springs, air ---------- */
export const FOES = {
  hopper: { // the small one, a wound-up spring: long flat hops, ears laid back in the air
    pose(g, m, s, f) {
      const p = frac(s.run / STRIDE.hopper), k = s.go, C = 0.34, down = p < C, t = down ? p / C : (p - C) / (1 - C), up = down ? 0 : sin(PI * t), press = down ? sin(PI * t) : 0, br = sin(s.time * 3.1), look = sin(s.time * 0.8);
      let y = k * (0.34 * up - 0.05 * press) + 0.008 * br + s.bob * 0.04, nose = k * (down ? mix(0.12, -0.22, t) : mix(-0.3, 0.3, t)), ear = -0.05 + 0.05 * br - s.sway * 0.25 - k * 0.3 * up, arm = -0.3 * k * up, tail = 0.1 * br + k * (0.25 - 0.5 * up), fy = k * (up * 0.3), fz = k * (down ? (0.5 - t) * C * STRIDE.hopper : mix(-0.5, 0.5, soft(t)) * C * STRIDE.hopper), pitch = k * (down ? soft((t - 0.55) / 0.45) * 0.9 : mix(1.2, -0.3, soft(t * 1.2))), jaw = 0;
      if (s.warn) { const u = soft(s.t / 0.16), q = 0.012 * sin(s.time * 60) * u; y = -0.07 * u + q; nose = 0.2 * u; ear = -0.36 * u; arm = -0.5 * u; tail = 0.45 * u + q * 4; fy = 0; fz = 0; pitch = 0; g.fast = 22; }
      else if (s.act || s.air) { const v = clamp((m.vy || 0) / 200, -1, 1); y = 0.06; nose = -0.3 + 0.5 * max(0, v); ear = -0.36; arm = -0.8; tail = -0.2; fy = 0.1; fz = -0.2 + 0.3 * max(0, v); pitch = 1.1 - 1.3 * max(0, v); jaw = 0.55; g.fast = 30; }
      else if (s.stun) { const d = shake(s.t); y = -0.05; nose = -0.35 + d * 0.3; ear = 0.35 + 0.1 * sin(s.time * 9); arm = 0.4; tail = -0.2; fy = 0; fz = 0.05; pitch = 0; jaw = 0.4; g.fast = 16; }
      g['@body'] = [0, y, 0]; g.body = [nose, 0, 0.02 * look * (1 - k)]; g.head = [-nose * 0.75 + (1 - k) * 0.06 * br, (1 - k) * 0.35 * look, s.stun ? 0.25 * sin(s.time * 5) : 0]; g.jaw = [jaw, 0, 0]; g.tail0 = [tail, 0.15 * look, 0]; g.tail1 = [tail * 0.8, 0.2 * look, 0];
      SIDES.forEach(([n, e], i) => { g['ear' + n] = [ear + (1 - k) * 0.12 * max(0, sin(s.time * 1.7 + i * 2)) , 0, e * 0.06]; g['arm' + n] = [arm + e * 0.06 * br, 0, 0]; const F = spot(f, 'hind' + n + '2'); leg(f, g, BODY, 'hind' + n + '0', 'hind' + n + '1', [F.x, 0, F.z + 0.16], WAY.x * fz, fy, WAY.z * fz + e * 0.02 * k, 'hind' + n + '2', pitch); });
    },
  },
  lizard: { // runs low behind its plate. An arrow on the plate throws it up, and the head lies bare
    pose(g, m, s, f) {
      const a = s.run / STRIDE.lizard, w = a * TAU, k = s.go, br = sin(s.time * 1.6), bare = m.bare > 0 ? soft(min(1, m.bare / 0.3)) : 0, wag = k * 0.22 * sin(w); let y = -0.03 * k + 0.015 * k * sin(w * 2) + s.bob * 0.04, z = 0, bd = 0, ch = 0.02 * br, nk = 0.03 * br, hd = 0, jaw = 0, plate = -0.03 + 0.03 * br - 0.05 * k * abs(sin(w)), tail = 0.05 + 0.04 * br, yaw = 0, fz = 0;
      if (bare) { plate = -1.05 * bare + 0.05 * sin(s.time * 24); jaw = 0.5 * bare; nk = -0.2 * bare; g.fast = 24; }
      if (s.warn) { const u = soft(s.t / 0.2); y = -0.08 * u; z = -0.16 * u; bd = -0.05 * u; ch = -0.1 * u; nk = -0.22 * u; hd = -0.12 * u; plate = min(plate, -0.72 * u); jaw = 0.4 * u; tail = 0.3 * u; g.fast = 18; }
      else if (s.act) { const u = soft(s.t / 0.07); y = -0.03; z = mix(-0.16, 0.24, u); bd = 0.07 * u; ch = 0.08 * u; nk = mix(-0.2, 0.16, u); hd = mix(-0.1, 0.12, u); plate = -0.5; jaw = s.t < 0.12 ? 0.68 : 0.1; tail = -0.15; g.fast = 44; }
      else if (s.stun) { const d = shake(s.t); y = -0.1; bd = -0.05; ch = 0.08 + d * 0.1; nk = 0.15; hd = 0.15 + 0.06 * sin(s.time * 2); yaw = 0.2 * sin(s.time * 2.3); plate = -0.9 + d * 0.15; jaw = 0.45; tail = -0.2; g.fast = 14; }
      g['@body'] = [0, y, z]; g.body = [bd, -wag * 0.35, 0.03 * k * sin(w)]; g.chest = [ch, wag * 0.7, 0]; g.neck = [nk, -wag * 0.4 + yaw * 0.5, 0]; g.head = [hd, -wag * 0.3 + yaw, 0]; g.jaw = [jaw, 0, 0]; g.plate = [clamp(plate, -1.05, 0), 0, 0];
      for (let i = 0; i < 3; i++) g['tail' + i] = [tail * (i ? 0.7 : 0.4), k * 0.3 * sin(w - 0.8 - i * 0.8) + (1 - k) * 0.12 * sin(s.time * 1.3 - i * 0.7) - s.sway * 0.1, 0];
      for (const [n, ph, chain] of [['FL', 0, CHEST], ['BR', 0.06, BODY], ['FR', 0.5, CHEST], ['BL', 0.56, BODY]]) { const p = frac(a + ph), q = step(p, 0.56, STRIDE.lizard), J = 'leg' + n, F = spot(f, J + '-foot'), pitch = q.down ? soft((p / 0.56 - 0.65) / 0.35) * 0.45 : mix(0.55, -0.2, soft(q.t * 1.2)); leg(f, g, chain, J + '-upper', J + '-lower', [F.x, 0, F.z + 0.12], q.x * k, q.y * 0.13 * k + (s.air ? 0.1 : 0), q.z * k + fz, J + '-foot', pitch * k); }
    },
  },
  hook: { // hangs before a hoop, snaps an arrow out of the air, or folds its wings and falls on you
    pose(g, m, s, f) {
      const w = s.time * 8.5, b = sin(w), slow = sin(s.time * 1.2); let arm = 0.1 + 0.5 * b, el = 0.1 + 0.3 * sin(w - 0.7), wr = 0.05 + 0.4 * sin(w - 1.4), sweep = 0.05, twist = b < 0 ? 0.25 * -b : 0, body = -0.16 - 0.05 * b, legs = 0.35 + 0.1 * slow, claw = 0.1, tail = 0.12 - 0.12 * b, jaw = 0, nk = 0.06, hd = 0.08, y = 0.06 * slow - 0.06 * b;
      if (s.warn) { const u = soft(s.t / 0.2); arm = mix(arm, 0.62, u); el = mix(el, 0.2, u); wr = mix(wr, -0.15, u); body = mix(body, -0.3, u); legs = mix(legs, -0.2, u); claw = -0.4 * u; tail = 0.4 * u; jaw = 0.7 * u; hd = 0.28 * u; y = 0.12 * u; g.fast = 18; }
      else if (s.act) { const u = m.vy > 40 ? 1 : 0, r = s.time * 40; arm = mix(0.35 + 0.3 * b, 0.68, u); el = mix(el, 0.4, u) + 0.02 * sin(r); wr = mix(wr, 0.5, u) + 0.03 * sin(r); sweep = u * 0.75; twist = 0.35 * u; body = mix(-0.25, 0.8, u); legs = mix(0.1, 1.15, u); tail = mix(0.3, -0.1, u); jaw = u ? 0.15 : 0.6; nk = -0.2 * u; hd = -0.24 * u; g.fast = 22; }
      else if (s.stun) { const d = shake(s.t, 11); arm = 0.55 + d * 0.3; el = -0.45; wr = -0.55; body = -0.3 + d * 0.4; legs = -0.2 + 0.3 * sin(s.time * 13); claw = 0.4; tail = 0.45; jaw = 0.79; hd = 0.3 * sin(s.time * 3); g.fast = 14; }
      if (m.caught > 0) { jaw = 0.12; hd = -0.2; }
      g['@body'] = [0, y, 0]; g.body = [body + s.sway * 0.25, 0, 0.06 * slow]; g.neck = [nk - body * 0.35, 0, 0]; g.head = [hd - body * 0.35, 0.1 * slow, 0]; g.jaw = [jaw, 0, 0]; g.tail = [tail, 0, 0.05 * slow];
      for (const [n, e] of SIDES) { g['wing' + n + '0'] = [twist, e * sweep, e * arm]; g['wing' + n + '1'] = [twist * 0.4, e * sweep * 0.5, e * el]; g['wing' + n + '2'] = [0, e * sweep * 0.5, e * wr]; g['leg' + n] = [legs + e * 0.06 * slow, 0, 0]; g['claw' + n] = [claw, 0, 0]; }
    },
  },
  coil: { // an inchworm behind a stone collar: the back humps and stretches; before its charge it draws together like a spring
    pose(g, m, s, f) {
      const p = frac(s.run / STRIDE.coil), k = s.go, wave = (1 - cos(p * TAU)) / 2, br = sin(s.time * 1.4); let a = 0.04 + 0.03 * br + k * 0.5 * wave, long = k * 0.05 * (1 - wave), side = (1 - k) * 0.1 * sin(s.time * 0.9), collar = 0.02 * br - 0.06 * k * wave, hd = 0.03 * br, jaw = 0, z = -k * 0.1 * (wave - 0.5), y = 0, roll = 0, tail = 0.15 + 0.1 * br;
      if (s.warn) { const u = soft(s.t / 0.35), q = 0.02 * sin(s.time * 55) * u; a = 0.62 * u + q; long = 0; side = 0.1 * u + q; collar = 0.13 * u; hd = 0.15 * u; z = -0.3 * u; tail = 0.6 * u; jaw = 0.25 * u; g.fast = 16; }
      else if (s.act) { const u = soft(s.t / 0.1), q = s.run / 0.9 * TAU; a = mix(0.62, 0.1 + 0.12 * sin(q), u); long = 0.06 * u; side = 0.07 * sin(q * 0.5); collar = 0.13; hd = 0.1; z = mix(-0.3, 0.1, u); tail = 0.1; jaw = 0; roll = 0.04 * sin(q); g.fast = 34; }
      else if (s.stun) { const d = shake(s.t, 10, 2.4); a = 0.12 + d * 0.2; long = 0.03; side = 0.28 + 0.06 * sin(s.time * 2); collar = -0.16 + d * 0.05; hd = 0.2 * sin(s.time * 2.1); jaw = 0.45; roll = 0.12 + d * 0.12; tail = -0.05; g.fast = 13; }
      g['@seg0'] = [0, y, z]; g.seg0 = [0, side * 0.6, roll]; g.collar = [collar, 0, roll * 0.5]; g.head = [s.stun ? 0.15 : hd, s.stun ? hd : 0, 0]; g.jaw = [jaw, 0, 0];
      const rise = [1, 0, -1, -1, 0]; for (let i = 1; i < 6; i++) { g['seg' + i] = [rise[i - 1] * a, side + 0.04 * k * sin(p * TAU - i), 0]; g['@seg' + i] = [0, 0, -long]; } g.tail = [a + tail * 0.5, side * 1.4, 0];
    },
  },
  crab: { // a small mesa on six legs, two sets of three in turn; the hammer goes up over the shell, waits, and falls
    pose(g, m, s, f) {
      const a = s.run / STRIDE.crab, w = a * TAU, k = s.go, br = sin(s.time * 1.3); let y = 0.02 * k * sin(w * 2) - 0.01 + s.bob * 0.04, nose = 0.01 * br, tip = 0.05 * k * sin(w), c0 = 0.05 * br, c1 = 0, c2 = 0, cy = 0, small = 0.12 * sin(s.time * 1.9), eyes = 0.05 * br, sh = 0, spread = 0, z = 0;
      if (s.warn) { const u = soft(s.t / 0.26), q = 0.015 * sin(s.time * 50) * u; c0 = -1.45 * u + q; c1 = -0.55 * u; c2 = -0.3 * u; cy = -0.15 * u; nose = -0.12 * u; sh = -0.12 * u; eyes = 0.3 * u; small = -0.5 * u; z = -0.1 * u; g.fast = 15; }
      else if (s.act) { const u = soft(s.t / 0.07), r = shake(max(0, s.t - 0.07), 36, 9); c0 = mix(-1.45, 0.38, u) - 0.1 * r; c1 = mix(-0.55, 0.3, u); c2 = mix(-0.3, 0.2, u); nose = mix(-0.12, 0.14, u) + 0.04 * r; sh = 0.14 * u + 0.05 * r; eyes = -0.2; z = 0.14 * u; y = -0.05 * u; g.fast = 48; }
      else if (s.stun) { const d = shake(s.t, 10, 2.5); y = -0.16; nose = 0.08 + d * 0.08; tip = 0.1 + d * 0.1; c0 = 0.32; c1 = 0.35; small = 0.35; eyes = 0.75 + 0.2 * sin(s.time * 4); sh = 0.12; spread = 0.3; g.fast = 13; }
      g['@body'] = [0, y, z]; g.body = [nose, 0, tip * 0.6]; g.shell = [sh, 0, -tip * 1.2]; g.clawBig0 = [c0, cy, 0]; g.clawBig1 = [c1, 0, 0]; g.clawBig2 = [c2, 0, 0]; g.clawSmall = [small, 0, 0];
      SIDES.forEach(([n, e], j) => { g['eye' + n] = [eyes + 0.04 * sin(s.time * 2 + j), 0, e * 0.08 * sin(s.time * 1.1 + j * 2)]; for (let i = 0; i < 3; i++) { const q = step(frac(a + (i + j) % 2 * 0.5), 0.55, STRIDE.crab), lift = q.y * 0.42 * k, sink = -y / 0.45, back = clamp(-q.z / 0.6, -0.23, 0.23) * k; g['leg' + n + i] = [0, e * back, e * (lift + sink + spread) - tip * 0.6]; g['leg' + n + i + '-foot'] = [0, 0, e * (-lift * 0.5 - (sink + spread) * 0.9)]; } });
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
  const S = {...s, dt: d, t: o.t, go: o.go, sway: clamp(-spring(o.sway, fx, d, 90, 9) * 1.1, -1, 1), bob: clamp(spring(o.bob, fy, d, 120, 11), -1, 1), air: m.ground === false && f.kind !== 'hook' && name === 'walk'};
  S.run = s.run / (f.root.scale.x || 1); const dir = m.face > 0 ? 1 : -1; WAY.x = clamp(cos(f.yaw) * dir, -0.6, 0.6); WAY.z = Math.sqrt(1 - WAY.x * WAY.x);
  const g = {}; FOES[f.kind]?.pose(g, m, S, f);
  // feet that walk must follow closely; coming out of a blow it gathers itself slowly
  const want = g.fast || (walks ? mix(14, 60, soft((o.since - 0.1) / 0.35)) : o.since < 0.5 ? 9 : 14); ease(f, g, dt, want);
  const yaw = dir * (PI / 2 - (f.kind === 'hook' ? 0.42 : name === 'act' ? 0.24 : mix(0.42, 0.28, o.go))); f.yaw += (yaw - f.yaw) * (1 - exp(-dt * 12)); f.root.rotation.y = f.yaw; f.hot.value = s.warn ? 1 : 0;
}
