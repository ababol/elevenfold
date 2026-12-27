// The buildings of this floor, by Astra. One house and one workshop serve several trades; the banner beside the door says which.
import * as T from 'three';
import {mergeGeometries} from '../vendor/utils/BufferGeometryUtils.js';
import {M, load} from './models.js';
import {loadGlb} from './glb.js';
import {split} from './parts.js';
export const BUILT = ['hall', 'gate-wall', 'town-wall', 'archer-tower', 'home-a', 'home-b', 'builder-hut', 'bowmaker', 'armourer', 'workshop', 'lamp', 'ledge'];
const HOUSE = {url: 'canyon/house.glb', joints: false}, SHOP = {url: 'canyon/workshop.glb', joints: false}, LEVELS = [0, 1, 2, 3];
const FILES = {'home-a-0': {...HOUSE, size: 0.68}, 'home-b-0': {...HOUSE, size: 0.76}, 'builder-hut-0': {...SHOP, size: 0.78}, 'bowmaker-0': {...SHOP, size: 0.84}, 'armourer-0': {...SHOP, size: 0.84}, 'workshop-0': {...SHOP, size: 0.88}, 'lamp-0': {url: 'canyon/lamp.glb', joints: false},
  ...Object.fromEntries(LEVELS.flatMap(i => [[`hall-${i}`, {url: `canyon/hall-${i + 1}.glb`}], [`wall-${i}`, {url: `canyon/wall-${i + 1}.glb`, joints: false}], [`wall-${i}.1`, {url: `canyon/wall-${i + 1}.1.glb`, joints: false}], [`archer-tower-${i}`, {url: `canyon/tower-${i + 1}.glb`, joints: false, size: TOWER_SIZE}]]))};
const WALL_SIZE = [0.8, 0.9, 0.85, 0.8], merge = list => mergeGeometries(list.map(g => { const q = new T.BufferGeometry(); for (const n of ['position', 'normal', 'color', '_kj']) q.setAttribute(n, g.attributes[n]); q.setIndex(g.index); return q; }));
export async function loadBase() {
  await Promise.all([loadGlb(FILES), loadGlb({portal: {url: 'canyon/portal.glb'}, 'way-out': {url: 'canyon/way-out.glb', exact: true}})]);
  const done = new Set(); for (const n in FILES) for (const g of M[n].solid) { const c = g.attributes.color, k = g.attributes._kj; if (done.has(c)) continue; done.add(c); for (let i = 0; i < c.count; i++) if (k.getX(i) !== 13) c.setXYZ(i, c.getX(i) * 1.15, c.getY(i) * 1.15, c.getZ(i) * 1.15); } // a little lighter than Astra's studio picture
  for (const i of LEVELS) {
    split(`hall-${i}`, 'vane', `vane-${i}`, `hall-${i}`); const w = WALL_SIZE[i], near = M[`wall-${i}`].solid[0], far = M[`wall-${i}.1`].solid[0], put = (g, x, y, z, at) => g.clone().scale(x, y, z).translate(0, 0, at);
    // Where the road goes through a wall: its thick part stands behind the road, the door swings across the road from it (gates.js) to a post on our side.
    M[`gate-wall-${i}`] = {name: `gate-wall-${i}`, leaf: [], glass: [], joints: [], solid: [merge([put(near, w, w, w * 0.8, -2.75), put(far, w * 0.94, w * 0.94, w, -5.2), put(far, w * 0.94, w * 0.94, w, -7.9), put(M['lamp-0'].solid[0], 1.1, 1, 1.1, 1.62)])]};
    M[`town-wall-${i}`] = {name: `town-wall-${i}`, leaf: [], glass: [], joints: [], solid: [put(far, 1.36, 0.68 + i * 0.06, 0.5, 0)]};
  }
  for (const i of [2, 3]) M[`town-wall-${i}b`] = M[`town-wall-${i}`];
}
// Shared things that stand here (rocks, wells, benches) take the colours of the canyon; their ivy stays away.
const TONE = {rock: [0.78, 0.50, 0.40], wood: [0.66, 0.44, 0.32]}, KEPT = {'rock-a': 'rock', 'rock-b': 'rock', 'rock-c': 'rock', rubble: 'rock', 'boss-rock': 'rock', well: 'wood', bench: 'wood', fence: 'wood', 'planter-a': 'wood', 'planter-b': 'wood', signpost: 'wood'};
export async function loadToned() {
  await Promise.all([load(Object.keys(KEPT)), loadGlb(Object.fromEntries(['a', 'b', 'c'].map(k => ['ledge-' + k, {url: `canyon/ledge-${k}.glb`, joints: false, kinds: {'*': 'rock'}}])))]);
  for (const name in KEPT) { const m = M[name], k = KEPT[name], keep = k === 'rock' ? 0.12 : 0.25; m.leaf = []; for (const g of m.solid) { const c = g.attributes.color, q = new Float32Array(c.count * 3); for (let i = 0; i < c.count; i++) { const v = [c.getX(i), c.getY(i), c.getZ(i)], l = v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11; for (let j = 0; j < 3; j++) q[i * 3 + j] = v[j] * keep + l * TONE[k][j] * (1 - keep) * 1.05; } g.setAttribute('color', new T.BufferAttribute(q, 3)); } }
}
