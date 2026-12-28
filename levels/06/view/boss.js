// The Long Whisker, boss of level 6: a golden catfish as long as three boats (model fishing/whisker.glb and moves fishing/whisker-motion.js by Astra). Only its head and shoulders come up between the boats.
// The rules say where it is and what it does (boss.mode, boss.t, boss.deep, boss.open). Its front is +z before it is turned along the road; the origin is the middle of the head at the height of the road.
import * as T from 'three';
import {figure, M} from './models.js';
import {makeNap} from './waking.js';
import {flat} from './paper.js';
import {spot} from './foes.js';
import {split} from './parts.js';
import {createWhiskerMotion} from '../fishing/whisker-motion.js';
const {PI, sin, cos, min, max, abs, exp} = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), mix = (a, b, t) => a + (b - a) * t, soft = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const LOST = 'whiskerR2', DOWN = 6.4; // the part of a whisker that breaks off before the last phase; how deep it dives
// Astra's whiskers bend like rope between their joints: her code bends a loose piece at each joint, bend() copies it into the one mesh the game draws.
function rope(f) {
  const joints = M.whisker.joints, mesh = f.meshes[0], g = mesh.geometry, pos = g.attributes.position, nor = g.attributes.normal, kj = g.attributes._kj, parts = [];
  joints.forEach(j => { if (!/^whisker[LR][1-5]$/.test(j.name)) return; const mine = joints.map(q => q === j || q.parent === j.name && q.name.startsWith('mesh_')), ids = []; for (let i = 0; i < pos.count; i++) if (mine[Math.round(kj.getY(i))]) ids.push(i); if (!ids.length) return;
    const q = new T.BufferGeometry(), P = new Float32Array(ids.length * 3), N = new Float32Array(ids.length * 3); ids.forEach((id, k) => { P.set([pos.getX(id) - j.world[0], pos.getY(id) - j.world[1], pos.getZ(id) - j.world[2]], k * 3); N.set([nor.getX(id), nor.getY(id), nor.getZ(id)], k * 3); });
    q.setAttribute('position', new T.BufferAttribute(P, 3)); q.setAttribute('normal', new T.BufferAttribute(N, 3)); const m = new T.Mesh(q); m.visible = false; f.J[j.name].add(m); parts.push({m, ids, at: j.world}); });
  return () => { for (const {m, ids, at} of parts) { const P = m.geometry.attributes.position.array, N = m.geometry.attributes.normal.array; for (let k = 0; k < ids.length; k++) { const i = ids[k], a = k * 3; pos.setXYZ(i, P[a] + at[0], P[a + 1] + at[1], P[a + 2] + at[2]); nor.setXYZ(i, N[a], N[a + 1], N[a + 2]); } } pos.needsUpdate = nor.needsUpdate = true; };
}
const floats = a => { const b = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) b.set([a.getX(i), a.getY(i), a.getZ(i)], i * 3); return new T.BufferAttribute(b, 3).setUsage(T.DynamicDrawUsage); };
export function catfish() { const raw = figure('whisker'); for (const m of raw.meshes) { const g = m.geometry = m.geometry.clone(); for (const k of ['position', 'normal']) g.setAttribute(k, floats(g.attributes[k])); } raw.lod = () => {}; // its own copy: the whiskers change shape
  const f = flat(raw, raw.meshes.map(m => m.geometry)); f.bend = rope(f); f.life = {yaw: null, state: {}, pitch: 0, roll: 0, y: 0, motion: createWhiskerMotion(T, f.J, {depth: DOWN}), base: f.J.body.position.y}; f.nap = makeNap(f); return f; }
export function poseCatfish(f, b, now, dt) {
  const o = f.life, d = min(dt, 0.1), J = f.J, name = b.mode; if (o.mode !== name) { o.mode = name; o.length = max(0.01, b.length || b.t); } else if (b.t > o.length) o.length = b.t;
  if (f.nap(b, now)) return;
  const free = name === 'idle' || name === 'roam', s = Object.assign(o.state, b, {length: free ? undefined : o.length, t: free ? undefined : name === 'fallen' ? b.crumble : b.t}); if (name === 'fallen') s.length = 1.6;
  const m = o.motion?.update(d, s) || {}; f.bend(); o.y = m.y || 0; o.pitch = m.pitch || 0; o.roll = m.roll || 0;
  const yaw = (b.face > 0 ? 1 : -1) * (PI / 2 - 0.5); if (o.yaw === null) o.yaw = yaw; o.yaw += (yaw - o.yaw) * (1 - exp(-d * (b.deep > 0.8 ? 40 : 5))); f.root.rotation.set(0, o.yaw, 0);
  J.body.position.y = o.base + o.y - DOWN * soft(b.deep); J.body.rotation.set(o.pitch, 0, o.roll); // its head turns about its own middle
  f.lift = (b.snap > 0 ? 0.25 * sin(PI * b.snap / 0.25) : 0) + 0.05 * sin(now * 1.3); f.shift = (b.snap > 0 ? 0.7 * sin(PI * b.snap / 0.25) : 0) * (b.face > 0 ? 1 : -1);
  for (const q of f.meshes) q.layers.set(b.deep > 0.3 ? 1 : 0); // under water it has no mirror image: the canal leaves out layer 1
  // the armour it loses on the way
  const life = name === 'fallen' ? 0 : 1 - bossHurt(); [['plate2', 0.8], ['plate0', 0.6], ['plate1', 0.4]].forEach(([n, at]) => J[n]?.scale.setScalar(life > at ? 1 : 0.0001)); J[LOST]?.scale.setScalar(b.arm ? 1 : 0.0001);
}
// The whisker that broke off floats on the water beside the road.
export function brokenWhisker() {
  if (!M['boss-whisker']) { if (!M.whisker.joints.some(j => j.name === LOST)) return null; split('whisker', LOST, 'boss-whisker'); }
  const f = {root: new T.Group(), age: 0}, m = new T.Mesh(M['boss-whisker'].solid[0], new T.MeshStandardMaterial({vertexColors: true, roughness: 0.35, metalness: 0.6, emissive: '#7a4a10', emissiveIntensity: 0.25})); m.castShadow = true; f.root.add(m); f.m = m; const box = new T.Box3().setFromObject(m), c = box.getCenter(new T.Vector3()); m.position.copy(c).negate(); return f;
}
export function dropWhisker(f, dt, now, water) { f.age += dt; const t = f.age, fall = min(1, t / 0.75), k = soft((t - 0.1) / 0.8); f.root.position.y = mix(3.2, water + 0.05, fall * fall) + (t > 0.8 ? 0.05 * sin(now * 1.4) : 0); f.root.position.z = mix(0.5, 3.6, fall); f.root.rotation.set(PI / 2 * k, 0.4 * k + 0.05 * sin(now * 0.7), 0.3 * k); }
