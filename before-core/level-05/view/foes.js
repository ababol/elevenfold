// The five monsters of Pearl Lowlands (models by Astra), moved by their joints. pose() only says where the joints should be; ease() brings them there.
// Feet are placed on the ground and the legs are worked out from them (leg()), so nothing slides: s.run must be metres walked.
import * as T from 'three';
import {figure, M} from './models.js';
import {flat} from './flat.js';
const {PI, sin, cos, min, max, abs, exp, floor} = Math, TAU = PI * 2;
// goal: joint name -> [turn x, y, z] added to its rest pose; '@name' -> [move x, y, z] added to its place.
export function ease(f, goal, dt, speed = 16) { const k = 1 - Math.exp(-dt * speed); for (const j of f.joints) { const b = f.J[j.name], g = goal[j.name], p = goal['@' + j.name]; b.rotation.x += ((g ? g[0] : 0) - b.rotation.x) * k; b.rotation.y += ((g ? g[1] : 0) - b.rotation.y) * k; b.rotation.z += ((g ? g[2] : 0) - b.rotation.z) * k; for (let i = 0; i < 3; i++) { const e = 'xyz'[i], at = j.at[i] + (p ? p[i] : 0); b.position[e] += (at - b.position[e]) * k; } } }
// Metres one full cycle of the feet covers.
export const STRIDE = {crab: 0.8, hound: 1.7, kite: 1, spitter: 1.25, turtle: 0.9};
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
// Chains of joints found by name, so that a pose can count on their order: legs by side and from front to back, each from the hip down.
const chainsOf = (f, what) => { const key = 'c:' + what; if (f[key]) return f[key]; const is = j => what.test(j.name), out = f.joints.filter(j => is(j) && !(j.parent && is({name: j.parent}))).map(j => { const list = [j]; for (let k; (k = f.joints.find(q => q.parent === list.at(-1).name && is(q)));) list.push(k); const end = list.at(-1).world; return {names: list.map(q => q.name), side: end[0] < 0 ? -1 : 1, z: j.world[2], x: j.world[0]}; }); return (f[key] = out.sort((p, q) => p.side - q.side || q.z - p.z)); };
const legsOf = f => chainsOf(f, /leg|thigh|shin|foot|paw|flipper|knee|hip/i), tailOf = f => chainsOf(f, /tail/i), wingsOf = f => chainsOf(f, /wing/i);
// Adds a turn to a joint; joints a model doesn't have are left out by ease().
const add = (g, name, x = 0, y = 0, z = 0) => { const v = g[name] ||= [0, 0, 0]; v[0] += x; v[1] += y; v[2] += z; };
const wave5 = (g, chain, f) => chain?.names.forEach((n, i) => f(n, i, chain.names.length));
// A leg that swings fore and aft: hip by a, the joints below fold by `bend` while the foot is in the air. sign: which way the knee folds.
const swing = (g, L, a, bend, sign = 1) => L.names.forEach((n, i) => add(g, n, i ? sign * (i % 2 ? 1 : -1) * bend * (i > 1 ? 0.75 : 1) : -a));

export const FOES = {
  crab: { // scuttles half sideways with its claws up, snaps, leaps. Without its jar it is all nerves
    pose(g, m, s, f) {
      const a = s.run / STRIDE.crab, k = s.go, w = a * TAU, br = sin(s.time * 2.4 + m.spawnX), bare = !!m.bare; if (f.J.jar) f.J.jar.scale.setScalar(bare ? 0.001 : 1);
      let up = 0.012 * br + 0.035 * k * abs(sin(w * 2)) + s.bob * 0.05, claw = 0.18 + 0.08 * br, reach = 0, snap = 0.12 + 0.1 * max(0, sin(s.time * 3.1)), nod = 0, legs = 0, jar = 0.07 * k * sin(w * 2) - s.sway * 0.35;
      if (bare) { claw += 0.35 + 0.12 * sin(s.time * 21); up += 0.02 * abs(sin(s.time * 17)); g.fast = 26; }
      if (s.warn) { const u = soft(s.t / 0.2); up = -0.13 * u; claw = mix(claw, 0.85, u); snap = 0.62 * u; nod = -0.2 * u; legs = 0.32 * u; jar = 0.2 * u; g.fast = 18; }
      else if (s.act || s.air) { const u = s.act ? soft((s.t - 0.12) / 0.14) : 0.4; up = 0.06; claw = 0.55 - 0.7 * u; reach = 0.55 * u; snap = 0.62 * (1 - u); nod = 0.22; legs = -0.35; jar = -0.24; g.fast = 34; }
      else if (s.stun) { const d = shake(s.t); up = -0.08; claw = -0.25 + d * 0.3; nod = 0.12 + d * 0.3; snap = 0.4; legs = 0.4; jar = d * 0.4; }
      g['@body'] = [0, up, 0]; g.body = [nod + s.sway * 0.15, 0, 0.05 * k * sin(w)]; g.jar = [jar, 0, 0.05 * k * sin(w + 0.8)]; g.eyes = [-0.07 * br - nod * 0.6 - s.sway * 0.4, 0.22 * sin(s.time * 0.8) * (1 - k), 0];
      for (const [n, e] of SIDES) { const q = e > 0 ? 0 : 0.35; add(g, 'claw' + n, -claw - 0.1 * k * sin(w + q * 6) - reach * 0.4, -e * (0.1 + reach), e * claw * 0.25); g['pincer' + n] = [-e * snap * 0.4 + e * 0.1, 0, e * snap * 0.62 - e * 0.12]; }
      const L = legsOf(f); L.forEach((l, i) => { const p = frac(a * 2 + (i % 2) * 0.5 + (l.side > 0 ? 0.5 : 0) + i * 0.06), down = p < 0.55, t = down ? p / 0.55 : (p - 0.55) / 0.45, sw = down ? 0.5 - t : t - 0.5, lift = down ? 0 : sin(PI * t); l.names.forEach((n, j) => add(g, n, 0, j ? 0 : -l.side * sw * 0.5 * k, l.side * (j ? -0.3 : 0.3) * lift * k + (j ? -1 : 1) * l.side * legs * 0.5)); });
    },
  },
  hound: { // lean and low: trots, gallops when it charges, the whole spine works
    pose(g, m, s, f) {
      const fast = s.act || m.ride > 0, a = s.run / (STRIDE.hound * (fast ? 1.35 : 1)), w = a * TAU, k = s.act ? 1 : s.go, br = sin(s.time * 2.1 + m.spawnX), L = legsOf(f);
      let drop = -0.02 + 0.012 * br + 0.045 * k * sin(w * 2), pitch = 0.02 * k * sin(w), nk = 0.05 * br + 0.05 * k * sin(w * 2), jaw = 0.1 + 0.05 * br, tail = 0.05, chest = 0, wag = 0.25 * sin(s.time * 3) * (1 - 0.6 * k), crouch = 0;
      if (s.warn) { const u = soft(s.t / 0.22); drop = -0.17 * u; pitch = 0.16 * u; nk = 0.22 * u; jaw = 0.5 * u + 0.05 * sin(s.time * 40); tail = 0.55 * u; crouch = 0.34 * u; wag = 0.08 * sin(s.time * 30); g.fast = 18; }
      else if (s.act) { drop = 0.04 + 0.13 * sin(w - 0.9); pitch = 0.17 * sin(w + 0.4); chest = -0.2 * sin(w + 0.4); nk = -0.15 - 0.12 * sin(w); jaw = 0.75; tail = -0.15 + 0.2 * sin(w); wag = 0; g.fast = 40; }
      else if (s.air) { pitch = clamp(-s.bob * 0.4, -0.3, 0.3) - 0.12; tail = 0.4; }
      else if (s.stun) { const d = shake(s.t, 11); drop = -0.14; pitch = 0.1 + d * 0.15; nk = 0.35 + d * 0.3; jaw = 0.35; tail = -0.4; crouch = 0.25; g.head = [0, 0.35 * sin(s.time * 2.3), 0.15]; }
      g['@body'] = [0, drop + s.bob * 0.06, 0]; g.body = [pitch + s.sway * 0.12, 0, 0.03 * k * sin(w)]; g.chest = [chest - pitch * 0.4, 0, 0]; g.neck = [nk - s.sway * 0.25, 0, 0]; add(g, 'head', -nk * 0.55 - pitch * 0.4, 0.2 * sin(s.time * 0.7) * (1 - k)); g.jaw = [jaw, 0, 0];
      tailOf(f).forEach(c => wave5(g, c, (n, i) => add(g, n, tail * (i ? 0.25 : 0.9) + 0.16 * k * sin(w * 2 - i * 0.9), wag * (0.6 + 0.4 * i))));
      L.forEach((l, i) => { const back = l.z < 0, P = s.act ? (back ? 0 : 0.45) + (l.side > 0 ? 0.08 : 0) : (back ? 0 : 0.5) + (l.side > 0 ? 0.5 : 0), p = frac(a + P), duty = s.act ? 0.34 : 0.55, down = p < duty, t = down ? p / duty : (p - duty) / (1 - duty), sw = down ? 0.5 - t : soft(t) - 0.5, amp = s.act ? 1.25 : 0.72, lift = down ? 0 : sin(PI * t); swing(g, l, sw * amp * k + (s.air ? (back ? -0.7 : 0.8) : 0), lift * k * (s.act ? 1.1 : 0.85) + crouch * 1.5, -1); if (crouch || lift) add(g, l.names[0], crouch * 0.95 + lift * k * 0.35); });
    },
  },
  kite: { // a ray under a hard shell: rows through the air with slow wings, folds them and drops
    pose(g, m, s, f) {
      const w = s.time * 4.1 + m.spawnX, slow = sin(s.time * 1.1); let arm = -0.1 + 0.5 * sin(w), tip = 0.42 * sin(w - 1.1), pitch = 0.05 - 0.06 * sin(w), tail = 0.1, bob = 0.05 * slow - 0.045 * sin(w), sweep = 0;
      if (s.warn) { const u = soft(s.t / 0.22); arm = mix(arm, 0.5, u); tip = 0.4 * u; pitch = -0.42 * u; tail = -0.3 * u; g.fast = 16; }
      if (s.act) { const u = m.goal && m.vy > 60 ? 1 : 0; arm = mix(0.5 * sin(w * 2), 0.6, u); tip = mix(0.4 * sin(w * 2 - 1), 0.42, u); sweep = 0.5 * u; pitch = mix(-0.25, 0.85, u); if (!u) g['@belly'] = [0, 0.03, 0]; tail = -0.1; g.fast = 20; }
      if (s.stun) { const d = shake(s.t, 11); arm = 0.7 + d * 0.3; tip = -0.7; pitch = -0.5 + d * 0.3; tail = 0.5; g.fast = 13; }
      g['@body'] = [0, bob, 0]; g.body = [pitch + s.sway * 0.25, 0, 0.09 * slow]; g.shell = [s.stun ? -0.14 : -0.04 - 0.04 * sin(w - 0.5), 0, 0]; g.belly = [0.06 * sin(w * 2), 0, 0];
      wingsOf(f).forEach(c => wave5(g, c, (n, i) => add(g, n, 0, i ? 0 : c.side * sweep, c.side * (i ? tip : arm))));
      tailOf(f).forEach(c => wave5(g, c, (n, i) => add(g, n, tail * (i ? 0.5 : 1) + 0.13 * sin(w - 1 - i * 0.8), 0.2 * sin(s.time * 1.7 - i * 0.9))));
    },
  },
  spitter: { // wades on stilts, the lamp swings in front of its mouth; leans back, then spits
    pose(g, m, s, f) {
      const a = s.run / STRIDE.spitter, w = a * TAU, k = s.go, br = sin(s.time * 1.4 + m.spawnX), L = legsOf(f); let bd = 0.03 * br, jaw = 0.08 + 0.05 * br, lure = 0.12 * sin(s.time * 1.9) - s.sway * 0.5, drop = 0.02 * br + 0.05 * k * sin(w * 2) - 0.02, fz = 0, bend = 0;
      if (s.warn) { const u = soft(s.t / 0.32); bd = -0.45 * u; jaw = 0.02 * u; lure = -0.55 * u; drop = -0.1 * u; bend = 0.25 * u; g.fast = 14; }
      else if (s.act) { const u = soft(s.t / 0.07), r = shake(max(0, s.t - 0.1), 22, 7) * 0.2; bd = mix(-0.45, 0.17, u) + r * 0.6; jaw = 0.95; lure = mix(-0.55, 0.65, u); drop = -0.04; fz = 0.12; g.fast = 42; }
      else if (s.stun) { const d = shake(s.t, 10); bd = -0.25 + d * 0.3; jaw = 0.6; lure = 0.4 * sin(s.time * 6); drop = -0.12; bend = 0.3; }
      g['@body'] = [0.03 * k * sin(w), drop + s.bob * 0.05, 0]; g.body = [bd, 0, 0.05 * k * sin(w)]; g.jaw = [jaw, 0, 0]; chainsOf(f, /lure|lamp|rod/i).forEach(c => wave5(g, c, (n, i) => add(g, n, i ? -lure * 0.6 - bd * 0.7 + 0.12 * sin(s.time * 1.9 - 1) : lure * 0.6, 0.06 * sin(s.time * 1.3 + i)))); g.tail = [0.12 * sin(s.time * 2.6) + 0.2 * k * sin(w * 2), 0.2 * sin(s.time * 2), 0]; for (const [n, e] of SIDES) g['fin' + n] = [0, -e * (s.warn || s.act ? 0.6 : 0.15 + 0.25 * sin(s.time * 3.1)), 0];
      L.forEach((l, i) => { const p = frac(a + (l.side > 0 ? 0.5 : 0) + (L.length > 2 && l.z < 0 ? 0.25 : 0)), down = p < 0.6, t = down ? p / 0.6 : (p - 0.6) / 0.4, sw = down ? 0.5 - t : soft(t) - 0.5, lift = down ? 0 : sin(PI * t); swing(g, l, sw * 0.72 * k, lift * 0.85 * k + bend, -1); if (bend || lift) add(g, l.names[0], (bend + lift * k * 0.6) * -0.45); });
    },
  },
  turtle: { // rows itself along on its flippers. To strike it throws its bell over its head onto the wall, and its bare back shows a glowing heart
    pose(g, m, s, f) {
      const a = s.run / STRIDE.turtle, w = a * TAU, k = s.go, br = sin(s.time * 0.9 + m.spawnX), L = legsOf(f); let bd = 0.02 * br, drop = 0.012 * br + 0.03 * k * abs(sin(w)), nod = 0.05 * br + 0.06 * k * sin(w * 2), back = 0, jaw = 0.03, bell = 0.02 * br + 0.03 * k * sin(w), ring = 0.2 * k * sin(w), flat5 = 0;
      if (s.warn) { const u = soft(s.t / 0.5); bell = 2.05 * u * u; nod = -0.1 * u; back = 0.5 * u; drop = -0.02 * u; jaw = 0.12; g.fast = 22; }
      else if (s.act) { const u = clamp(s.t / 0.11), r = shake(max(0, s.t - 0.11), 30, 7); bell = mix(2.05, 3.5, u * u) - abs(r) * 0.22; nod = 0.22; back = 1; drop = -0.05 * u + r * 0.02; jaw = 0.07; ring = 0.35 * r; g.fast = 60; }
      else if (s.stun) { const d = shake(s.t, 14, 2.2); bell = 1.25 + d * 0.2; nod = 0.22 + d * 0.1; jaw = 0.28; drop = -0.08; flat5 = 1; ring = 0.35 * d; }
      else if (f.life.since < 0.8) g.fast = 6; // draws the heavy bell back slowly
      g['@body'] = [0, drop + s.bob * 0.03, 0]; g.body = [bd, 0, 0.03 * k * sin(w)]; g.bell = [bell, 0, 0]; g.clapper = [0, ring, 0]; g.head = [nod, s.act ? 0 : 0.18 * sin(s.time * 0.6) * (1 - k), 0]; g['@head'] = [0, -0.03 * back, -0.205 * back]; g.jaw = [jaw, 0, 0];
      L.forEach(l => { const front = l.z > 0, e = l.side, p = frac(a + (front ? 0 : 0.5) + (e > 0 ? 0.5 : 0)), down = p < 0.62, t = down ? p / 0.62 : (p - 0.62) / 0.38, sw = down ? 0.5 - t : soft(t) - 0.5, lift = down ? 0 : sin(PI * t), y = -e * sw * (front ? 0.6 : 0.42) * k; g[l.names[0]] = [0, y - e * 0.13 * flat5, e * (0.24 * lift * k + 0.2 * flat5)]; if (l.names[1]) g[l.names[1]] = [0, e * (0.1 + 0.15 * lift) * k, -e * (0.2 * lift * k + 0.2 * flat5)]; });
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
    const S = {...s, dt: d, t: o.t, go: o.go, sway: clamp(-spring(o.sway, fx, d, 90, 9) * 1.1, -1, 1), bob: clamp(spring(o.bob, fy, d, 120, 11), -1, 1), air: m.ground === false && f.kind !== 'kite' && name === 'walk'};
  S.run = s.run / (f.root.scale.x || 1); const dir = m.face > 0 ? 1 : -1; WAY.x = clamp(cos(f.yaw) * dir, -0.6, 0.6); WAY.z = Math.sqrt(1 - WAY.x * WAY.x);
  const g = {}; FOES[f.kind]?.pose(g, m, S, f);
  // feet that walk must follow closely; coming out of a blow it gathers itself slowly
  const want = g.fast || (walks ? mix(14, 60, soft((o.since - 0.1) / 0.35)) : o.since < 0.5 ? 9 : 14); ease(f, g, dt, want);
  const yaw = dir * (PI / 2 - (f.kind === 'kite' ? 0.5 : f.kind === 'crab' ? (name === 'act' ? 0.45 : 0.75) : name === 'act' ? 0.24 : mix(0.42, 0.28, o.go))); f.yaw += (yaw - f.yaw) * (1 - exp(-dt * 12)); f.root.rotation.y = f.yaw; f.hot.value = s.warn ? 1 : 0;
}
