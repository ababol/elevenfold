// The Wintering House, boss of level 1: a glasshouse that tore itself out of the ground. Model: src/g_boss.py.
// The rules decide where the fists and the deck are; everything else (legs, back links, head, lids, things that hang) is worked out here.
import * as T from 'three';
import {figure, M} from './models.js';
import {flat} from './flat.js';
import {shared} from './mat.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, soft = t => t * t * (3 - 2 * t);
const UP = V(0, 1, 0), a1 = V(), a2 = V(), a3 = V(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), M4 = new T.Matrix4();
const PX = 0.05, STRIDE = 3.1, STANCE = 0.58, WRIST = 3.9; // metres walked per full cycle of both legs, share of it a foot stands
// A turn from one rest direction and side to another: no twist, unlike the shortest way.
function frame(dir, side, out) { a1.copy(dir).normalize(); a2.copy(side).addScaledVector(a1, -side.dot(a1)).normalize(); a3.crossVectors(a1, a2); return out.setFromRotationMatrix(M4.makeBasis(a1, a2, a3)); }
class Limb { // two rigid links from a hip to a foot; the middle joint bends towards `pole`
  constructor(f, upper, lower, end, pole) { const at = n => V(...f.joints.find(j => j.name === n).world); this.f = f; this.up = f.J[upper]; this.low = f.J[lower]; this.h = at(upper); this.k = at(lower); this.n = end.clone(); this.l1 = this.k.distanceTo(this.h); this.l2 = this.n.distanceTo(this.k); this.pole = pole; this.side = V().crossVectors(pole, UP).normalize();
    this.r1 = frame(V().subVectors(this.k, this.h), this.side, new T.Quaternion()).invert(); this.r2 = frame(V().subVectors(this.n, this.k), this.side, new T.Quaternion()).invert(); this.d = V(); this.p = V(); this.m = V(); this.w = new T.Quaternion(); }
  // hip and foot in the boss's own metres
  reach(hip, foot) { const {d, p, m, l1, l2} = this; d.subVectors(foot, hip); const len = clamp(d.length(), Math.abs(l1 - l2) + 0.02, l1 + l2 - 0.005); d.normalize(); p.copy(this.pole).addScaledVector(d, -this.pole.dot(d)).normalize(); const a = (l1 * l1 - l2 * l2 + len * len) / (2 * len), b = Math.sqrt(Math.max(0, l1 * l1 - a * a)); m.copy(hip).addScaledVector(d, a).addScaledVector(p, b);
    frame(V().subVectors(m, hip), this.side, q1).multiply(this.r1); this.up.quaternion.copy(q1); const end = V().copy(hip).addScaledVector(d, len); frame(end.sub(m), this.side, q2).multiply(this.r2); this.w.copy(q2); this.low.quaternion.copy(q1.invert()).multiply(q2); }
}
// Breath from the chimneys: a few soft puffs that belong to the figure.
const PUFFS = 9; let puffMap = null;
function smoke(f) { if (!puffMap) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); for (const [x, y, r] of [[32, 32, 30], [24, 28, 18], [41, 36, 18], [34, 22, 16]]) { const k = g.createRadialGradient(x, y, 0, x, y, r); k.addColorStop(0, '#ffffff66'); k.addColorStop(1, '#ffffff00'); g.fillStyle = k; g.fillRect(0, 0, 64, 64); } puffMap = new T.CanvasTexture(c); }
  f.puffs = [...Array(PUFFS)].map((_, i) => { const m = new T.Sprite(new T.SpriteMaterial({map: puffMap, transparent: true, depthWrite: false, opacity: 0})); m.userData = {t: i / PUFFS, side: i % 3 ? 0 : 1, turn: i * 2.4}; m.material.rotation = i * 2.4; f.root.add(m); return m; }); }
export function gatekeeper() {
  const f = flat(figure('boss'), M.boss.solid), at = n => V(...f.joints.find(j => j.name === n).world); f.at = {}; for (const j of f.joints) f.at[j.name] = at(j.name);
  f.legs = [['L', 0], ['R', 0.5]].map(([s, phase]) => ({s, phase, limb: new Limb(f, 'leg' + s, 'shin' + s, f.at['foot' + s], V(s === 'L' ? -0.55 : 0.55, 0, 0.85).normalize()), foot: f.J['foot' + s], home: f.at['foot' + s], hip: f.at['leg' + s]}));
  f.arms = ['L', 'R'].map(s => ({s, limb: new Limb(f, 'arm' + s, 'fore' + s, V(f.at['arm' + s].x, WRIST, f.at['arm' + s].z), V(s === 'L' ? -0.2 : 0.2, 0, -1).normalize()), top: f.at['arm' + s]}));
  f.live = {go: 0, dir: -1, step: null, rest: 1, lids: 0, lidsV: 0, head: 0, headV: 0, yaw: 0, jaw: 0, swing: 0, swingV: 0, fan: 0, lift: 0, liftV: 0, x: null, bob: 0, warn: 0}; smoke(f); return f;
}
const spring = (o, k, goal, dt, stiff, damp) => { const v = k + 'V'; for (let left = Math.min(dt, 0.1); left > 0; left -= 0.012) { const h = Math.min(left, 0.012); o[v] += ((goal - o[k]) * stiff - o[v] * damp) * h; o[k] += o[v] * h; } };
// s: {lift, warn, step, walking, closed, roar, time}. lift in rules px (20 to a metre), up is plus; step grows with every px walked.
export function poseGate(f, s, dt) {
  const L = f.live, J = f.J, near = r => 1 - Math.exp(-dt * r), lift = s.lift * PX, x = f.root.position.x;
  const went = L.step === null ? 0 : s.step - L.step; L.step = s.step; L.rest = went > 0.001 ? 0 : L.rest + dt; const moving = s.walking && L.rest < 0.25;
  if (L.x !== null && moving && Math.abs(x - L.x) > 0.002 && Math.abs(x - L.x) < 1.5) L.dir += (Math.sign(x - L.x) - L.dir) * near(7); L.x = x; L.go += ((moving ? 1 : 0) - L.go) * near(moving ? 5 : 3.2);
  // the terrace stays level at 11; the house gives at most 5 cm while it walks
  const c = s.step * PX / STRIDE; L.bob = -0.05 * L.go * (0.5 + 0.5 * Math.cos(c * 4 * Math.PI)); J.body.position.y = f.at.body.y + L.bob;
  for (const g of f.legs) { const p = ((c + g.phase) % 1 + 1) % 1; let fx, fy = 0, tip = 0; if (p < STANCE) fx = 0.5 - p / STANCE; else { const t = (p - STANCE) / (1 - STANCE); fx = soft(t) - 0.5; fy = Math.sin(t * Math.PI) ** 0.8; tip = Math.sin(t * Math.PI * 2) * 0.16; }
    const reach = STRIDE * STANCE * L.dir * L.go, foot = V(g.home.x + fx * reach, g.home.y + fy * 0.52 * L.go, g.home.z), hip = V(g.hip.x, g.hip.y + L.bob, g.hip.z); g.limb.reach(hip, foot); J['leg' + g.s].position.copy(hip); g.foot.quaternion.copy(q1.copy(g.limb.w).invert()).multiply(q2.setFromAxisAngle(a1.set(0, 0, 1), -tip * L.dir * L.go)); }
  // fists: exactly where the rules say, at once
  for (const g of f.arms) { J['fist' + g.s].position.y = f.at['fist' + g.s].y + lift; J['sleeve' + g.s].position.y = f.at['sleeve' + g.s].y + lift * (lift > 0 ? 0.6 : 0.5); g.limb.reach(V(g.top.x, g.top.y, g.top.z), V(g.top.x, WRIST + lift - L.bob, g.top.z)); }
  // the head follows the fists late: it lifts its chin as they rise and nods into the blow
  const dl = dt > 0 ? (lift - L.lift) / dt : 0; L.lift = lift; L.warn += ((s.warn ? 1 : 0) - L.warn) * near(6); if (dl < -6) L.headV += 65 * dt;
  spring(L, 'head', s.roar ? -0.30 : -0.075 * clamp(lift, 0, 3) / 3 + 0.05 * L.warn + Math.sin(s.time * 0.55) * 0.012, dt, 26, 5.2); L.yaw += ((s.roar ? 0 : -0.20 + Math.sin(s.time * 0.31) * 0.07 + 0.10 * L.warn) - L.yaw) * near(1.6);
  J.head.rotation.set(L.head, L.yaw, Math.sin(c * 2 * Math.PI) * 0.018 * L.go + (s.roar ? Math.sin(s.time * 31) * 0.006 : 0)); L.jaw += ((s.roar ? 0.34 : 0) - L.jaw) * near(s.roar ? 9 : 3); J.jaw.rotation.x = L.jaw;
  // the lily and its folding glass
  spring(L, 'lids', s.closed ? 0 : 1, dt, s.closed ? 130 : 42, s.closed ? 21 : 8.5); const o = clamp(L.lids, -0.02, 1.08) * 1.92; J.lidL.rotation.z = o; J.lidR.rotation.z = -o; const open = clamp(L.lids, 0, 1), b = lerp(0.8, 1.06 + 0.05 * Math.sin(s.time * 3.4), open); J.core.children.forEach(k => k.scale.setScalar(1 / b)); J.core.scale.setScalar(b); for (const n of ['lidL', 'lidR']) J[n].position.copy(f.at[n]).sub(f.at.core).divideScalar(b);
  // what hangs and turns
  L.swingV += (Math.sin(c * 4 * Math.PI) * L.go * 0.35 - (dl < -6 ? 3 : 0)) * dt; spring(L, 'swing', Math.sin(s.time * 0.8) * 0.012 * (1 - L.go), dt, 7.5, 0.9); J.swing.rotation.set(L.swing * 0.35, 0, L.swing); L.fan += dt * (0.5 + 5 * L.warn + (s.roar ? 7 : 0)); J.fan.rotation.z = -L.fan;
  const day = 1 - 0.82 * shared.uNight.value, busy = s.roar ? 2.6 : 1 + L.warn * 0.7; for (const m of f.puffs) { const u = m.userData; u.t += dt * 0.17 * busy; if (u.t > 1) u.t -= 1; const t = u.t, r = 0.35 + t * 1.5; m.position.set((u.side ? 5.6 : 4.5) + t * t * 1.5 + Math.sin(u.turn + t * 4) * 0.18 * t, (u.side ? 13.95 : 14.95) + t * 3 + L.bob, (u.side ? -3.3 : -3.75) - t * 0.3); m.scale.setScalar(r * 1.5); m.material.rotation = u.turn + t * 0.7; m.material.opacity = 0.62 * Math.min(1, t * 8) * (1 - t) ** 1.3; m.material.color.setRGB(0.80 * day, 0.80 * day, 0.86 * day); }
  f.hot.value = s.warn ? 1 : 0;
  for (const n of ['fistR', 'sleeveR', 'armR']) J[n].scale.setScalar(s.arm === false ? 0.0001 : 1); // the right arm, while it still has one
}
// The arm that broke off: the same model with everything else folded away. It falls, tips over and stays on the ground.
const ARM = ['base', 'fistR', 'sleeveR'];
export function brokenArm() {
  const f = flat(figure('boss', 1), M.boss.solid); for (const j of f.joints) if (!ARM.includes(j.name)) f.J[j.name].scale.setScalar(0.0001);
  const turn = new T.Group(); f.root.remove(f.rig); f.rig.position.set(-5.6, -4, 1.3); turn.add(f.rig); f.root.add(turn); f.turn = turn; f.age = 0; return f;
}
export function dropArm(f, dt) { // turns round the middle of the arm
  f.age += dt; const t = f.age, fall = Math.min(1, t / 0.55), hop = t > 0.55 && t < 0.95 ? Math.sin((t - 0.55) / 0.4 * Math.PI) * 0.35 : 0, tip = soft(clamp((t - 0.12) / 0.85, 0, 1));
  f.turn.position.y = lerp(4.6, 1.75, fall * fall) + hop; f.turn.rotation.set(0.12 * tip, 0.35 * tip, -1.42 * tip);
}
// For tools/shoot.js. pose: rest, idle, walk, warn, slam, open, roar
export function showPose(f, pose, time = 1) {
  if (!f.live) { const g = gatekeeper(); for (const k of ['at', 'legs', 'arms', 'live', 'puffs']) f[k] = g[k]; for (const m of f.puffs) f.root.add(m); for (const l of [...f.legs, ...f.arms]) { l.limb.f = f; l.limb.up = f.J[l.limb.up.name]; l.limb.low = f.J[l.limb.low.name]; if (l.foot) l.foot = f.J[l.foot.name]; } }
  f.hot.value = 0; if (pose === 'rest') return; Object.assign(f.live, {step: null, x: null, go: 0, dir: -1, lids: 0, lidsV: 0, head: 0, headV: 0, swing: 0, swingV: 0, jaw: 0, warn: 0, rest: 1});
  const st = {lift: 0, warn: false, step: 0, walking: false, closed: pose !== 'open', roar: pose === 'roar', time}; let y = 0;
  for (let i = 0; i < 90; i++) { st.time = time - 1.5 + i / 60; if (pose === 'walk') { st.walking = true; st.step = 1000 + time * 46 + i * 0.77; } if (pose === 'warn') { st.warn = true; st.lift = Math.min(60, i * 1.7); } if (pose === 'slam') { st.warn = i < 78; st.lift = i < 78 ? 60 : Math.max(-28, 60 - (i - 78) * 25); } poseGate(f, st, 1 / 60); }
}
