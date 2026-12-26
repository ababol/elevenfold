// The wall of this floor, by Astra: a curved shutter gate over the road, with its flat top for the archers. Astra's own front leg would hide the road, so only its roof reaches over it; the leg stands behind the road, with the plates on the side we see.
// The door in each wall (Arnaud, 2026-12-23) swings away from whoever comes, and shuts behind them. When it opens and which way is decided by the rules (openDoors in rules/game.js).
// The plates come off from the top down as the wall loses life.
import * as T from 'three';
import {M, mats} from './models.js';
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
const parts = level => made[level] ||= (() => {
  const src = M[`wall-${level}`], g = src.solid[0], s = SIZE[level];
  return {leaf: take(g, src.joints, j => j === 'door').translate(-HINGE[0], 0, -HINGE[2]).rotateY(-Math.PI / 2).scale(s, s, s), plates: [0, 1, 2].map(i => { const q = take(g, src.joints, j => j === 'panel' + i), at = src.joints.find(j => j.name === 'panel' + i).world; return {g: q.translate(-at[0], -at[1], -at[2]).scale(s, s, s), at: [at[0] * s, at[1] * s, (at[2] + PLATES) * s + BACK]}; })};
})();
// slot: the place of a wall in view.js. Turns its door a little further each picture, and lets plates drop.
export function turnDoor(slot, dt, still) {
  const w = slot.wall, mat = slot.model?.children.find(m => m.name === 'solid')?.material || mats().solid, level = typeof slot.level === 'number' ? slot.level : -1; let d = slot.door; if (!w || !slot.m.visible || level < 0) { if (d) d.visible = false; return; }
  if (!d) { d = slot.door = new T.Group(); d.leaf = new T.Mesh(undefined, mats().solid); d.plates = [0, 1, 2].map(() => new T.Mesh(undefined, mats().solid)); for (const m of [d.leaf, ...d.plates]) { m.castShadow = m.receiveShadow = true; d.add(m); } d.turn = 0; d.off = [0, 0, 0]; slot.m.add(d); }
  if (d.level !== level) { const p = parts(level), s = SIZE[level]; d.level = level; d.leaf.geometry = p.leaf; d.leaf.position.set(HINGE[0] * s, 0, HINGE[2] * s + BACK); d.plates.forEach((m, i) => { m.geometry = p.plates[i].g; }); }
  d.visible = true; for (const m of [d.leaf, ...d.plates]) m.material = mat; const goal = w.open ? (w.way || 1) * 1.38 : 0; d.turn = still ? goal : d.turn + (goal - d.turn) * (1 - Math.exp(-dt * (w.open ? 11 : 5.5))); d.leaf.rotation.y = d.turn;
  const life = w.hp / w.max; d.plates.forEach((m, i) => { const gone = life < [0.25, 0.5, 0.75][i], at = parts(level).plates[i].at, t = d.off[i] = gone ? Math.min(1.2, d.off[i] + dt) : Math.max(0, d.off[i] - dt * 3); // it comes loose, tips over and falls behind the road
    m.visible = t < 1.2; const out = Math.min(1, t / 0.3), fall = Math.max(0, t - 0.25); m.position.set(at[0], at[1] - 5.5 * fall * fall, at[2] + out * 0.55); m.rotation.x = 0.65 * Math.min(1, t / 0.8); });
}
