// The buildings of Pearl Lowlands, by Astra, put together for the town. One house and one workshop serve several trades; the banner beside the door says which.
import * as T from 'three';
import {mergeGeometries} from '../vendor/utils/BufferGeometryUtils.js';
import {M, still as model} from './models.js';
import {loadGlb} from './glb.js';
import {split} from './parts.js';
import {Build, box, cut, ring} from './kit.js';
import {KINDS} from './mat.js';
import {setDoor} from './gates.js';

export const BUILT = ['hall', 'home-a', 'home-b', 'builder-hut', 'bowmaker', 'armourer', 'workshop', 'gate-wall', 'town-wall', 'archer-tower', 'lamp'];
const SKIN = {'lacquer*': 'wood', 'larch*': 'wood', 'bronze*': 'brass', 'brass*': 'enamel', 'old bronze': 'brass', 'basalt*': 'stone', 'wet shell': 'enamel', 'hemp*': 'cloth', 'leaf*': 'enamel'}, own = (file, o = {}) => ({url: `tide/${file}.glb`, joints: false, kinds: SKIN, ...o}), HOUSE = own('house'), SHOP = own('workshop'), STEPS = [0, 1, 2, 3];
const ONE = {'home-a': {...HOUSE, size: 0.74}, 'home-b': {...HOUSE, size: 0.82}, 'builder-hut': {...SHOP, size: 0.78}, bowmaker: {...SHOP, size: 0.84}, armourer: {...SHOP, size: 0.84}, workshop: {...SHOP, size: 0.88}, lamp: own('lamp')}; // the same at every step of the town
const FILES = {...Object.fromEntries(Object.entries(ONE).map(([k, o]) => [k + '-0', o])), portal: own('portal', {joints: true}), 'way-out': own('way-out', {joints: true, kinds: {...SKIN, 'glow | nacre': 'shell'}, tint: {'glow | nacre': '#6f69a0'}}),
  ...Object.fromEntries(STEPS.flatMap(i => [[`hall-${i}`, own(`hall-${i + 1}`, {joints: true})], [`wall-${i}`, own(`wall-${i + 1}`)], [`wall-${i}.1`, own(`wall-${i + 1}.1`)], [`archer-tower-${i}`, own(`tower-${i + 1}`, {size: TOWER_SIZE})]]))};
// The back row of the town: hulls without their raised end guards, which side by side looked like rows of temple roofs.
const WALK = [2.9, 4, 5.1, 6.2], bare = (g, top) => { const q = g.clone(), y = g.attributes.position, ix = g.index.array, keep = []; for (let i = 0; i < ix.length; i += 3) if (Math.max(y.getY(ix[i]), y.getY(ix[i + 1]), y.getY(ix[i + 2])) < top) keep.push(ix[i], ix[i + 1], ix[i + 2]); q.setIndex(keep); return q; };
const WALL_SIZE = [0.8, 0.9, 0.85, 0.8], merge = list => mergeGeometries(list.map(g => { const q = new T.BufferGeometry(); for (const n of ['position', 'normal', 'color', '_kj']) q.setAttribute(n, g.attributes[n]); q.setIndex(g.index); return q; }));
const plain = (name, g) => { M[name] = {name, leaf: [], glass: [], joints: [], solid: [g]}; };
export async function loadBuildings() {
  await loadGlb(FILES); const lit = new Set();
  for (const n in FILES) if (n !== 'portal') for (const g of M[n].solid) { const c = g.attributes.color, k = g.attributes._kj; if (lit.has(c)) continue; lit.add(c); for (let i = 0; i < c.count; i++) if (k.getX(i) !== 13) c.setXYZ(i, c.getX(i) * 1.5, c.getY(i) * 1.5, c.getZ(i) * 1.5); } // a little lighter than Astra's studio picture: the wood is dim
  for (const i of STEPS) {
    split(`hall-${i}`, 'vane', `vane-${i}`, `hall-${i}`); const w = WALL_SIZE[i], near = M[`wall-${i}`].solid[0], far = M[`wall-${i}.1`].solid[0], put = (g, x, y, z, at) => g.clone().scale(x, y, z).translate(0, 0, at), low = Math.min(i, 1);
    // Where the road goes through a wall: its thick part stands behind the road, the door swings across the road from it (view/gates.js) to a post on our side.
    plain(`gate-wall-${i}`, merge([put(near, w, w, w * 0.8, -2.75), put(far, w * 0.94, w * 0.94, w, -5.2), put(far, w * 0.94, w * 0.94, w, -7.9), put(M['lamp-0'].solid[0], 1.1, 1, 1.1, 1.62)]));
    plain(`town-wall-${i}`, put(bare(M[`wall-${low}.1`].solid[0], WALK[low] + 0.14), 1.16, (0.68 + i * 0.06) * [1, 1, 1.2, 1.36][i], 0.5, 0)); if (i > 1) M[`town-wall-${i}b`] = {...M[`town-wall-${i}`], name: `town-wall-${i}b`};
    if (i) for (const k in ONE) M[`${k}-${i}`] = {...M[k + '-0'], name: `${k}-${i}`};
  }
}
// The wheel in the wind on the hall's roof.
export const vane = level => { const m = M['vane-' + level]; if (!m) return null; const g = model('vane-' + level); g.position.set(...m.pivot); return g; };

// Things kept from the garden floor (wells, benches, rubble) take the colours of this place; the garden's ivy stays behind.
const TONE = {rock: [0.50, 0.58, 0.70], wood: [0.62, 0.44, 0.34]}; function tone(name, k, keep) { const m = M[name]; if (!m || m.toned) return; m.toned = true; m.leaf = []; for (const g of m.solid) { const c = g.attributes.color, q = new Float32Array(c.count * 3); for (let i = 0; i < c.count; i++) { const v = [c.getX(i), c.getY(i), c.getZ(i)], l = v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11; for (let j = 0; j < 3; j++) q[i * 3 + j] = v[j] * keep + l * TONE[k][j] * (1 - keep) * 1.05; } g.setAttribute('color', new T.BufferAttribute(q, 3)); } }
// Before anything is built with them: a model that already stands keeps its ivy.
export function toneFirst() { tone('rubble', 'rock', 0.12); for (const n of ['well', 'bench', 'fence', 'planter-a', 'planter-b', 'signpost']) tone(n, 'wood', 0.25); }
export function toneLater() { for (const n of ['rock-a', 'boss-rock']) tone(n, 'rock', 0.12); }

// The door of the last wall: dark sea enamel in bronze, lit panes above.
const K = name => ({g: KINDS.findIndex(k => k[0] === name), lo: 1});
export function hangDoor() {
  const b = new Build(), w = 2.26, h = 2.6;
  b.add(cut(0.12, h, w, 0.03), '#1c4a5c', 0, 0.05 + h / 2, w / 2, 1, K('enamel'));
  for (const s of [-1, 1]) { for (const y of [0.12, 1.16, h - 0.02]) b.add(cut(0.06, 0.15, w, 0.02), '#7d5230', s * 0.085, y, w / 2, 1, K('enamel')); for (const z of [0.07, w / 2, w - 0.07]) b.add(cut(0.06, h, 0.13, 0.02), '#7d5230', s * 0.085, 0.05 + h / 2, z, 1, K('enamel'));
    for (const q of [0.27, 0.73]) { b.add(box(), '#ffd58c', s * 0.066, 1.87, w * q, [0.012, 1.2, 0.84], K('window')); b.add(box(), '#7d5230', s * 0.085, 1.87, w * q, [0.035, 1.2, 0.035], K('enamel')); for (const y of [1.6, 2.1]) b.add(box(), '#7d5230', s * 0.085, y, w * q, [0.035, 0.035, 0.84], K('enamel')); b.add(cut(0.035, 0.66, 0.6, 0.02), '#25667a', s * 0.072, 0.64, w * q, 1, K('enamel')); b.add(ring(0.14, 14), '#e8bd5c', s * 0.1, 0.64, w * q, [0.15, 0.15, 0.15], {...K('gold'), ry: Math.PI / 2}); }
    for (const y of [0.4, 2.3]) b.add(box(), '#d9a441', s * 0.12, y, 0.42, [0.022, 0.08, 0.84], K('brass')); b.add(ring(0.16, 14), '#f0c25a', s * 0.15, 1.16, w - 0.24, [0.12, 0.12, 0.12], {...K('gold'), ry: Math.PI / 2}); }
  const g = b.done(), kj = new Float32Array(b.glow.length * 4); b.glow.forEach((k, i) => { kj[i * 4] = k; }); g.setAttribute('_kj', new T.BufferAttribute(kj, 4)); g.deleteAttribute('glow'); setDoor(3, {geometry: g, at: [1.12, 0, -1.22]});
}
