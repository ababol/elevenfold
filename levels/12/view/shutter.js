// The wall of this floor, by Astra: a curved shutter gate over the road, with its flat top for the archers. Astra's own front leg would hide the road, so only its roof reaches over it; the leg stands behind the road, with the plates on the side we see.
// Its door is Astra's too, but core/view/gates.js turns it.
// The plates come off from the top down as the wall loses life.
import * as T from 'three';
import {mergeGeometries} from '../vendor/utils/BufferGeometryUtils.js';
import {S} from './kit.js';
import {KINDS} from './mat.js';
import {M, mats} from './models.js';
const kind = name => KINDS.findIndex(k => k[0] === name), LAMP = kind('window'), ENAMEL = kind('enamel');
export const BACK = -0.95, SIZE = [1, 1, 0.93, 0.88]; // how far behind the road the gate stands, and its size for each level. The tops in rules/orbit.js follow from it: 3.4, 4.5, 5.6 and 6.7 m x SIZE
const HINGE = [-0.943, 0, -0.936], PLATES = -2.6, made = [];
// The triangles of a model that pass the test (joint, x, y, z of the middle), as a new geometry.
export function take(src, joints, test) {
  const at = src.attributes, ix = src.index, n = ix ? ix.count : at.position.count, J = at.skinIndex, keep = [], get = i => ix ? ix.getX(i) : i, P = at.position;
  for (let i = 0; i < n; i += 3) { const a = get(i), b = get(i + 1), c = get(i + 2), m = k => (P.array[a * P.itemSize + k] + P.array[b * P.itemSize + k] + P.array[c * P.itemSize + k]) / 3; if (test(J ? joints[J.getX(a)].name : 'base', m(0), m(1), m(2))) keep.push(a, b, c); }
  const g = new T.BufferGeometry(), of = new Map(), list = []; const index = keep.map(v => { if (!of.has(v)) { of.set(v, list.length); list.push(v); } return of.get(v); });
  for (const k of ['position', 'normal', 'color', '_kj']) { const q = at[k], out = new Float32Array(list.length * q.itemSize); list.forEach((v, i) => { for (let d = 0; d < q.itemSize; d++) out[i * q.itemSize + d] = q.getComponent(v, d); if (k === '_kj') out[i * q.itemSize + 1] = 0; }); g.setAttribute(k, new T.BufferAttribute(out, q.itemSize)); }
  g.setIndex(index); return g;
}
const TOPS = [3.4, 4.5, 5.6, 6.7];
// The parts of the wall that stand still, for view.js: the gate over the road, and two whole ones behind it that close the terrace.
export function frame(level) {
  const src = M[`wall-${level}`], g = src.solid[0], s = SIZE[level], put = (q, z) => q.scale(s, s, s).translate(0, 0, z);
  return [put(take(g, src.joints, (j, x, y, z) => !/^(door|panel)/.test(j) && (z < -0.75 || y > TOPS[level] - 0.75)), BACK), ...[-4.4, -8.6].map(z => put(take(g, src.joints, j => !/^door/.test(j)), BACK + z * s))];
}
// One piece of the long wall behind the town, 80 px wide: the side of this gate that we see, wide, thin and darker, so that whoever stands before it stays easy to see. A plain dark plate behind closes the gaps between two pieces.
export function long(level) {
  const src = M[`wall-${level}`], g = take(src.solid[0], src.joints, (j, x, y, z) => !/^door/.test(j) && z > 0.75), wide = 80 * S, high = [2.8, 3.6, 4.2, 4.8][level]; g.computeBoundingBox();
  const {min, max} = g.boundingBox; g.translate(-(min.x + max.x) / 2, 0, -max.z).scale(wide / (max.x - min.x), high / max.y, 0.5);
  const c = g.attributes.color, k = g.attributes._kj; for (let i = 0; i < c.count; i++) if (k.getX(i) !== LAMP) c.setXYZ(i, c.getX(i) * 0.55, c.getY(i) * 0.55, c.getZ(i) * 0.68);
  const top = high * 0.8, plate = new T.BoxGeometry(wide, top, 0.12).translate(0, top / 2, -0.62), n = plate.attributes.position.count, all = q => Float32Array.from({length: n * q.length}, (_, i) => q[i % q.length]);
  plate.deleteAttribute('uv'); plate.setAttribute('color', new T.BufferAttribute(all([0.022, 0.034, 0.105]), 3)); plate.setAttribute('_kj', new T.BufferAttribute(all([ENAMEL, 0]), 2));
  return mergeGeometries([g, plate]);
}
const parts = level => made[level] ||= (() => {
  const src = M[`wall-${level}`], g = src.solid[0], s = SIZE[level];
  return {leaf: take(g, src.joints, j => j === 'door').translate(-HINGE[0], 0, -HINGE[2]).rotateY(-Math.PI / 2).scale(s, s, s), plates: [0, 1, 2].map(i => { const q = take(g, src.joints, j => j === 'panel' + i), at = src.joints.find(j => j.name === 'panel' + i).world; return {g: q.translate(-at[0], -at[1], -at[2]).scale(s, s, s), at: [at[0] * s, at[1] * s, (at[2] + PLATES) * s + BACK]}; })};
})();
// The leaf of the door, for core/view/gates.js, which turns it.
export const door = level => { const s = SIZE[level]; return {geometry: parts(level).leaf, at: [HINGE[0] * s, 0, HINGE[2] * s + BACK]}; };
// slot: the place of a wall in view.js. Lets its plates drop; one that comes loose tips over and falls behind the road.
export function plates(slot, dt) {
  const w = slot.wall, level = typeof slot.level === 'number' ? slot.level : -1; let d = slot.plates; if (!w || !slot.m.visible || level < 0) { if (d) d.g.visible = false; return; }
  if (!d) { d = slot.plates = {g: new T.Group(), off: [0, 0, 0], level: -1}; for (let i = 0; i < 3; i++) { const m = new T.Mesh(undefined, mats().solid); m.castShadow = m.receiveShadow = true; d.g.add(m); } slot.m.add(d.g); }
  const P = parts(level).plates, mat = slot.model?.children.find(m => m.name === 'solid')?.material || mats().solid, life = w.hp / w.max; if (d.level !== level) { d.level = level; d.g.children.forEach((m, i) => { m.geometry = P[i].g; }); }
  d.g.visible = true; d.g.children.forEach((m, i) => { const at = P[i].at, t = d.off[i] = life < [0.25, 0.5, 0.75][i] ? Math.min(1.2, d.off[i] + dt) : Math.max(0, d.off[i] - dt * 3), out = Math.min(1, t / 0.3), fall = Math.max(0, t - 0.25);
    m.material = mat; m.visible = t < 1.2; m.position.set(at[0], at[1] - 5.5 * fall * fall, at[2] + out * 0.55); m.rotation.x = 0.65 * Math.min(1, t / 0.8); });
}
