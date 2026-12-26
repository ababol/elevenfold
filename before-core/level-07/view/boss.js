// The Fossil Eater (models and movement by Astra). One serpent of 46 bones, put together here from four files into a single moving model, so that the whole beast is one draw:
//   boss-head (skull, jaw, lids, crest), boss-bone and boss-bone-b (one ring of the body each), boss-rattle (the tail it holds before its eye).
// Where every part is comes from serpent-motion.js, in metres of the world; nothing here decides about movement.
import * as T from 'three';
import {figure, M} from './models.js';
import {flat, prepare} from './flat.js';
import {loadGlb} from './glb.js';
import {createSerpent} from './serpent-motion.js';
const BONES = 46, FILES = ['boss-head', 'boss-bone', 'boss-bone-b', 'boss-rattle'], S = 0.05, X = px => px * S, SHUT = 2.12;
const CREST = [[0.146, -0.318], [0.049, -0.106], [-0.049, 0.106], [-0.146, 0.318]]; // flat, spread
let serpent = null;

// One geometry and one list of joints out of many. parts: [file, name of its first joint, place where it waits]
function compose(parts) {
  const joints = [{name: 'base', parent: null, at: [0, 0, 0], world: [0, 0, 0]}], bags = []; let nv = 0, ni = 0;
  for (const [file, first] of parts) {
    const m = M[file], map = m.joints.map((j, i) => { if (!i && !first) return 0; if (!i) { joints.push({name: first, parent: 'base', at: [0, 0, 0], world: [0, 0, 0]}); return joints.length - 1; } joints.push({name: j.name, parent: j.parent === 'base' ? first || 'base' : j.parent, at: [...j.at], world: [...j.world]}); return joints.length - 1; });
    for (const g of m.solid) { bags.push([g, map]); nv += g.attributes.position.count; ni += g.index.count; }
  }
  const out = {position: new Float32Array(nv * 3), normal: new Float32Array(nv * 3), color: new Float32Array(nv * 3), _kj: new Float32Array(nv * 2)}, si = new Uint8Array(nv * 4), sw = new Uint8Array(nv * 4), idx = new Uint32Array(ni); let v = 0, e = 0;
  for (const [g, map] of bags) { const a = g.attributes, n = a.position.count; for (const k of ['position', 'normal', 'color']) out[k].set(a[k].array, v * 3); for (let i = 0; i < n; i++) { const j = map[a.skinIndex.getX(i)]; out._kj[(v + i) * 2] = a._kj.getX(i); out._kj[(v + i) * 2 + 1] = j; si[(v + i) * 4] = j; sw[(v + i) * 4] = 255; } for (let i = 0; i < g.index.count; i++) idx[e++] = v + g.index.getX(i); v += n; }
  const q = new T.BufferGeometry(); for (const k in out) q.setAttribute(k, new T.BufferAttribute(out[k], k === '_kj' ? 2 : 3)); q.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); q.setAttribute('skinWeight', new T.BufferAttribute(sw, 4, true)); q.setIndex(new T.BufferAttribute(idx, 1)); q.computeBoundingBox(); q.computeBoundingSphere();
  return {name: 'boss', solid: [q], leaf: [], glass: [], joints};
}
export async function loadEater() {
  await loadGlb(Object.fromEntries(FILES.map(f => [f, {url: `canyon/${f}.glb`, tint: {'glow*': '#ffc23a'}}])));
  M.boss = compose([['boss-head', null], ...Array.from({length: BONES}, (_, i) => [i % 5 === 2 || i % 7 === 4 ? 'boss-bone-b' : 'boss-bone', 'bone' + i]), ['boss-rattle', null]]); prepare(M.boss);
  const c = M.boss.solid[0].attributes.color, k = M.boss.solid[0].attributes._kj; // old ivory, not gold: the low sun of this level already makes everything warmer
  for (let i = 0; i < c.count; i++) if (k.getX(i) !== 13) { const r = c.getX(i), g = c.getY(i), b = c.getZ(i), pale = Math.min(1, Math.max(0, (g / (r + 1e-4) - 0.42) * 4)) * Math.min(1, r * 2.2); c.setXYZ(i, r * (1 - 0.16 * pale), g * (1 - 0.06 * pale), b + (g * 0.86 - b) * 0.75 * pale); }
  serpent = createSerpent(T, {bones: BONES, spacing: 1, eye: [1.10, 0.95, 1.60]});
}
export function eater() { const f = flat(figure('boss'), M.boss.solid); f.eye = f.J.eyeL; f.was = null; return f; }

const place = (joint, o) => { joint.position.copy(o.position); joint.quaternion.copy(o.quaternion); if (o.scale?.isVector3) joint.scale.copy(o.scale); };
const NAMES = {idle: 'guard', back: 'guard'}, AIMS = ['strikeWarn', 'strike', 'breach'], ENDLESS = ['guard', 'open', 'roam'];
export function poseEater(f, b, now, dt, eye) {
  // The movement wants a clock that never jumps. The game cuts a wait or an opening short, so those get a clock of their own; the others end on the beat of the rules.
  const mode = NAMES[b.mode] || b.mode; dt = Math.min(dt, 0.1); f.age = mode === f.mode ? (f.age || 0) + dt : 0; f.mode = mode; const own = ENDLESS.includes(mode), length = own ? 99 : mode === 'fallen' ? 1.6 : b.len;
  const s = {mode, t: own ? 99 - f.age : mode === 'fallen' ? b.crumble : Math.max(0, b.t), length, phase: b.phase, ringX: X(b.x), ringY: (312 - RING_Y) * S, playerX: X(['strikeWarn', 'strike'].includes(b.mode) ? b.aim : p.x), toX: X(AIMS.includes(b.mode) ? b.aim : b.to), hurt: b.flash};
  if (f.was !== b) { serpent.reset(s); f.was = b; } serpent.update(dt, s); const J = f.J; f.root.position.y = mode === 'fallen' ? -5 * Math.max(0, 1 - b.crumble / 0.35) ** 2 : 0; // at the very end it sinks under the ramp that takes its place
  for (let i = 0; i < BONES; i++) place(J['bone' + i], serpent.bones[i]), J['bone' + i].scale.setScalar(1); place(J.skull, serpent.head); place(J.rattle, serpent.tail); if (!serpent.head.scale) { J.skull.scale.setScalar(1); J.rattle.scale.setScalar(1); }
  // For the rules: where the bones appear on her plane, seen from the camera, so that an arrow stops at what one sees and nowhere else.
  const seen = v => { const k = eye.z / (eye.z - v.z); return [(eye.x + (v.x - eye.x) * k) / S - b.x, 312 - (eye.y + (v.y - eye.y) * k) / S]; }; b.seen = {at: serpent.bones.map(q => seen(q.position)), head: seen(serpent.head.position)};
  J.jaw.rotation.x = serpent.jaw; J.tongue.rotation.x = -0.19 * Math.min(1, Math.max(0, serpent.jaw) * 2); J.tongue.position.z = f.tongue ??= J.tongue.position.z; J.tongue.position.z += Math.max(0, Math.sin(now * 2.6) - 0.8) * 5 * 0.7 * Math.min(1, Math.max(0, serpent.jaw) * 3);
  // Half shut, a scowl, whenever the eye cannot be hurt; wide open when it can: that is how one reads it.
  const scowl = mode === 'open' || mode === 'fallen' ? 0 : 0.42; f.scowl = (f.scowl ?? scowl) + (scowl - (f.scowl ?? scowl)) * (1 - Math.exp(-dt * 14)); const lid = Math.max(serpent.lid, f.scowl);
  J.lidL.rotation.z = -SHUT * lid; J.lidR.rotation.z = SHUT * lid; J.brow.rotation.x = 0.085 * serpent.crest - 0.04 * lid;
  CREST.forEach(([a, z], i) => { J['crest' + i].rotation.x = a + (z - a) * serpent.crest; }); [0.185, 0.3, 0.28, 0.22].forEach((k, i) => { J['bead' + i].rotation.x = serpent.bead * k * 0.6 * Math.cos(i * 1.3); J['bead' + i].rotation.y = serpent.bead * 0.12 * Math.sin(i * 1.7 + 0.6); });
}
// The second and third phase: Astra's serpent of water (view/water-serpent.js) moves; here it gets the same skull and rattle, and tells the rules where its bones are.
export function poseWater(f, b, w, now, dt, eye) {
  const J = f.J, sunk = b.mode === 'fallen' ? -5 * Math.max(0, 1 - b.crumble / 0.4) ** 2 : 0; f.root.position.y = w.group.position.y = sunk; for (let i = 0; i < BONES; i++) J['bone' + i].scale.setScalar(1e-4); place(J.skull, w.head); J.skull.scale.setScalar(w.head.scale); place(J.rattle, w.tail); J.rattle.scale.setScalar(w.tail.scale);
  const seen = v => { const k = eye.z / (eye.z - v.z); return [(eye.x + (v.x - eye.x) * k) / S - b.cx, 312 - (eye.y + (v.y - eye.y) * k) / S]; }; b.seen = {at: w.points.slice(0, w.points.count).map(seen), head: seen(w.head.position)}; b.rims = w.rims().filter(isFinite).map(x => x / S);
  J.jaw.rotation.x = w.jaw; J.tongue.rotation.x = -0.19 * Math.min(1, Math.max(0, w.jaw) * 2); const open = b.mode === 'open' || b.mode === 'fallen' ? 0 : 0.42; f.scowl = (f.scowl ?? open) + (open - (f.scowl ?? open)) * (1 - Math.exp(-dt * 14)); const lid = Math.max(w.lid, f.scowl);
  J.lidL.rotation.z = -SHUT * lid; J.lidR.rotation.z = SHUT * lid; J.brow.rotation.x = 0.085 * w.crest - 0.04 * lid; CREST.forEach(([a, z], i) => { J['crest' + i].rotation.x = a + (z - a) * w.crest; });
}
// The cave door at the end of its body: two halves slide into the rock.
export function openWay(gate, k) { const {doorL: l, doorR: r} = gate.J, at = gate.doors ||= [l.position.x, r.position.x]; l.position.x = at[0] - 1.3 * k; r.position.x = at[1] + 1.3 * k; }
