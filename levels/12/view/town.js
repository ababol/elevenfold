// The buildings of this floor, by Astra, in the names the shared picture asks for. One house and one workshop serve several trades; the banner beside the door says which.
import * as T from 'three';
import {mergeGeometries} from '../vendor/utils/BufferGeometryUtils.js';
import {M} from './models.js';
import {loadGlb} from './glb.js';
import {setDoor} from './gates.js';
import {FILES} from './art.js';
import {frame, door, long} from './shutter.js';
export const BUILT = ['hall', 'home-a', 'home-b', 'builder-hut', 'bowmaker', 'armourer', 'workshop', 'gate-wall', 'town-wall', 'archer-tower', 'lamp'];
const OWN = Object.fromEntries(Object.entries(FILES.town(1)).map(([name, o]) => [name === 'farm' ? 'own-farm' : name, o])); // 1: the decks where archers stand are at 5.2, 5.9, 6.6 and 7.4 m (STAGES in rules/level.js)
const merge = list => mergeGeometries(list.map(g => { const q = new T.BufferGeometry(); for (const n of ['position', 'normal', 'color', '_kj']) q.setAttribute(n, g.attributes[n]); q.setIndex(g.index); return q; }));
export async function loadTown() {
  await loadGlb(OWN); const lit = new Set(); for (const n in OWN) for (const g of M[n].solid) { const c = g.attributes.color, k = g.attributes._kj; if (lit.has(c)) continue; lit.add(c); for (let i = 0; i < c.count; i++) if (k.getX(i) !== 13) c.setXYZ(i, c.getX(i) * 1.5, c.getY(i) * 1.5, c.getZ(i) * 1.5); } // a little lighter than Astra's studio picture: it is night here
  // Where the road goes through a wall: shutter.js, with a lamp in front.
  for (let i = 0; i < 4; i++) { M[`gate-wall-${i}`] = {name: `gate-wall-${i}`, leaf: [], glass: [], joints: [], solid: [merge([...frame(i), M['lamp-0'].solid[0].clone().scale(1.1, 1, 1.1).translate(0, 0, 1.62)])]}; setDoor(i, door(i));
    M[`town-wall-${i}`] = {name: `town-wall-${i}`, leaf: [], glass: [], joints: [], solid: [long(i)]}; if (i > 1) M[`town-wall-${i}b`] = M[`town-wall-${i}`]; }
  M['armourer-0'] = M['armourer-1']; M['workshop-0'] = M['workshop-2']; // what stands there until its next level is built
}
// Things kept from the garden floor (rocks, benches) take the colours of this bridge; the garden's ivy stays behind. Fields, wells and platforms are this floor's own. Called once everything is there.
const TONE = {rock: [0.40, 0.52, 0.92], wood: [0.34, 0.44, 0.80]};
function tone(name, k, keep = 0.25) { const m = M[name]; if (!m || m.toned) return; m.toned = true; m.leaf = []; for (const g of m.solid) { const c = g.attributes.color, q = new Float32Array(c.count * 3); for (let i = 0; i < c.count; i++) { const v = [c.getX(i), c.getY(i), c.getZ(i)], l = v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11; for (let j = 0; j < 3; j++) q[i * 3 + j] = v[j] * keep + l * TONE[k][j] * (1 - keep) * 1.05; } g.setAttribute('color', new T.BufferAttribute(q, 3)); } }
export function furnish() {
  for (const n of ['rock-a', 'rock-b', 'rubble']) tone(n, 'rock', 0.12); for (const n of ['bench', 'fence', 'planter-a', 'planter-b', 'signpost']) tone(n, 'wood');
  M.farm = M['own-farm']; M.well = M.orrery; M.crop = {name: 'crop', solid: [], leaf: [], glass: [], joints: []}; // the crops: things.js
}
