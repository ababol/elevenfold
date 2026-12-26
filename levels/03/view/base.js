// The buildings of the wood, by Astra. One house and one workshop serve several trades; the banner beside the door says which.
import * as T from 'three';
import {mergeGeometries} from '../vendor/utils/BufferGeometryUtils.js';
import {M} from './models.js';
import {loadGlb} from './glb.js';
import {split} from './parts.js';
export const BUILT = ['hall', 'home-a', 'home-b', 'builder-hut', 'bowmaker', 'armourer', 'workshop', 'gate-wall', 'town-wall', 'archer-tower', 'lamp'];
const HOUSE = {url: 'wood/house.glb', joints: false}, SHOP = {url: 'wood/workshop.glb', joints: false}, WALL_SIZE = [0.8, 0.9, 0.85, 0.8];
const FILES = {'home-a-0': {...HOUSE, size: 0.68}, 'home-b-0': {...HOUSE, size: 0.76}, 'builder-hut-0': {...SHOP, size: 0.78}, 'bowmaker-0': {...SHOP, size: 0.84}, 'armourer-0': {...SHOP, size: 0.84}, 'workshop-0': {...SHOP, size: 0.88}, 'lamp-0': {url: 'wood/lamp.glb', joints: false}, portal: {url: 'wood/portal.glb'},
  'way-out': {url: 'wood/way-out.glb', pivots: {blade0: [-1.025, 0.279, -3.019], blade1: [-0.972, 0.654, -2.64], blade2: [-0.866, 3.733, -2.694], blade3: [-0.813, 5.32, -0.054], blade4: [-0.76, 3.826, 2.64], blade5: [-0.919, 0.279, 3.019]}},
  ...Object.fromEntries([0, 1, 2, 3].flatMap(i => [[`hall-${i}`, {url: `wood/hall-${i + 1}.glb`}], [`wall-${i}`, {url: `wood/wall-${i + 1}.glb`, joints: false}], [`wall-${i}.1`, {url: `wood/wall-${i + 1}.1.glb`, joints: false}], [`archer-tower-${i}`, {url: `wood/tower-${i + 1}.glb`, joints: false, size: TOWER_SIZE}]]))};
const merge = list => mergeGeometries(list.map(g => { const q = new T.BufferGeometry(); for (const n of ['position', 'normal', 'color', '_kj']) q.setAttribute(n, g.attributes[n]); q.setIndex(g.index); return q; }));
export async function loadBase() {
  await loadGlb(FILES); const lit = new Set(); for (const n in FILES) if (n !== 'portal') for (const g of M[n].solid) { const c = g.attributes.color, k = g.attributes._kj; if (lit.has(c)) continue; lit.add(c); for (let i = 0; i < c.count; i++) if (k.getX(i) !== 13) c.setXYZ(i, c.getX(i) * 1.5, c.getY(i) * 1.5, c.getZ(i) * 1.5); } // a little lighter than Astra's studio picture: the wood is dim
  for (let i = 0; i < 4; i++) {
    split(`hall-${i}`, 'vane', `vane-${i}`, `hall-${i}`); const w = WALL_SIZE[i], near = M[`wall-${i}`].solid[0], far = M[`wall-${i}.1`].solid[0], put = (g, x, y, z, at) => g.clone().scale(x, y, z).translate(0, 0, at), one = (name, list) => { M[name] = {name, leaf: [], glass: [], joints: [], solid: list}; };
    // Where the road goes through a wall: its thick part stands behind the road, the door swings across the road from it (view/gates.js) to a post on our side.
    one(`gate-wall-${i}`, [merge([put(near, w, w, w * 0.8, -2.75), put(far, w * 0.94, w * 0.94, w, -5.2), put(far, w * 0.94, w * 0.94, w, -7.9), put(M['lamp-0'].solid[0], 1.1, 1, 1.1, 1.62)])]);
    one(`town-wall-${i}`, [put(far, 1.36, 0.68 + i * 0.06, 0.5, 0)]); if (i > 1) M[`town-wall-${i}b`] = M[`town-wall-${i}`];
  }
}
