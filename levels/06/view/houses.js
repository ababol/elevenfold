// The buildings of this floor, by Astra, under the names the shared town asks for. One house and one workshop serve several trades; the banner beside the door says which.
import * as T from 'three';
import {mergeGeometries} from '../vendor/utils/BufferGeometryUtils.js';
import {Build, box, cut, ring} from './kit.js';
import {KINDS} from './mat.js';
import {M} from './models.js';
import {loadGlb} from './glb.js';
import {split} from './parts.js';
import {setDoor} from './gates.js';
import {hangGarlands} from './festival.js';
const plain = url => ({url: `fishing/${url}.glb`, joints: false}), HOUSE = plain('house'), SHOP = plain('workshop'), LEVELS = [0, 1, 2, 3], LIGHTER = 1.3;
const OWN = {'home-a-0': HOUSE, 'home-b-0': HOUSE, 'builder-hut-0': SHOP, 'bowmaker-0': SHOP, 'armourer-0': SHOP, 'workshop-0': SHOP, 'lamp-0': plain('lamp'), farm: plain('farm'), crop: plain('crop'), whirl: {url: 'fishing/portal.glb'}, 'ledge-a': plain('ledge-a'), 'ledge-b': plain('ledge-b'), 'ledge-c': plain('ledge-c'),
  ...Object.fromEntries(LEVELS.flatMap(i => [[`hall-${i}`, {url: `fishing/hall-${i + 1}.glb`}], [`wall-${i}`, plain(`wall-${i + 1}`)], [`wall-${i}.1`, plain(`wall-${i + 1}.1`)], [`archer-tower-${i}`, plain(`tower-${i + 1}`)]]))};
export const BUILT = ['hall', 'home-a', 'home-b', 'builder-hut', 'bowmaker', 'armourer', 'workshop', 'gate-wall', 'town-wall', 'archer-tower', 'lamp', 'farm', 'crop', 'ledge'];
const merge = list => mergeGeometries(list.map(g => { const q = new T.BufferGeometry(); for (const n of ['position', 'normal', 'color', '_kj']) q.setAttribute(n, g.attributes[n]); q.setIndex(g.index); return q; })), made = (name, geometry) => { M[name] = {name, leaf: [], glass: [], joints: [], solid: [geometry]}; };
const K = name => ({g: KINDS.findIndex(k => k[0] === name), lo: 1});
// The door of the last wall: vermilion lacquer, paper windows above, brass fittings. The other three keep the shared doors, in the width of Astra's walls.
function vermilion(w, h) {
  const b = new Build(), dark = '#33222a'; b.add(cut(0.12, h, w, 0.03), '#8f2f26', 0, 0.05 + h / 2, w / 2, 1, K('enamel'));
  for (const s of [-1, 1]) {
    for (const y of [0.12, 1.16, h - 0.02]) b.add(cut(0.06, 0.15, w, 0.02), dark, s * 0.085, y, w / 2, 1, K('enamel')); for (const z of [0.07, w / 2, w - 0.07]) b.add(cut(0.06, h, 0.13, 0.02), dark, s * 0.085, 0.05 + h / 2, z, 1, K('enamel'));
    for (const q of [0.27, 0.73]) { b.add(box(), '#ffd58c', s * 0.066, 1.87, w * q, [0.012, 1.2, 0.84], K('window')); b.add(box(), dark, s * 0.085, 1.87, w * q, [0.035, 1.2, 0.035], K('enamel')); for (const y of [1.6, 2.1]) b.add(box(), dark, s * 0.085, y, w * q, [0.035, 0.035, 0.84], K('enamel')); b.add(cut(0.035, 0.66, 0.6, 0.02), '#b8402e', s * 0.072, 0.64, w * q, 1, K('enamel')); b.add(ring(0.14, 14), '#e8bd5c', s * 0.1, 0.64, w * q, [0.15, 0.15, 0.15], {...K('gold'), ry: Math.PI / 2}); }
    for (const y of [0.4, 2.3]) b.add(box(), '#d9a441', s * 0.12, y, 0.42, [0.022, 0.08, 0.84], K('brass')); b.add(ring(0.16, 14), '#f0c25a', s * 0.15, 1.16, w - 0.24, [0.12, 0.12, 0.12], {...K('gold'), ry: Math.PI / 2});
  }
  const g = b.done(), kj = new Float32Array(b.glow.length * 4); b.glow.forEach((k, i) => { kj[i * 4] = k; }); g.setAttribute('_kj', new T.BufferAttribute(kj, 4)); g.deleteAttribute('glow'); return g;
}
export async function loadHouses() {
  await loadGlb(OWN); const lit = new Set();
  for (const n in OWN) if (n !== 'whirl' && !n.startsWith('ledge')) for (const g of M[n].solid) { const c = g.attributes.color, k = g.attributes._kj; if (lit.has(c)) continue; lit.add(c); for (let i = 0; i < c.count; i++) if (k.getX(i) !== 13) c.setXYZ(i, c.getX(i) * LIGHTER, c.getY(i) * LIGHTER, c.getZ(i) * LIGHTER); }
  for (const i of LEVELS) {
    if (M[`hall-${i}`].joints.some(j => j.name === 'vane')) split(`hall-${i}`, 'vane', `vane-${i}`, `hall-${i}`); const near = M[`wall-${i}`].solid[0], far = M[`wall-${i}.1`].solid[0], put = (g, x, y, z, at) => g.clone().scale(x, y, z).translate(0, 0, at);
    // Where the road goes through a wall: its thick part stands behind the road, the door swings across the road from it (view/gates.js) to a post on our side.
    made(`gate-wall-${i}`, merge([put(near, 1, 1, 0.8, -2.75), put(far, 0.94, 0.94, 1, -5.2), put(far, 0.94, 0.94, 1, -7.9), put(M['lamp-0'].solid[0], 1.1, 1, 1.1, 1.62)]));
    made(`town-wall-${i}`, put(far, 1.36, 0.68 + i * 0.06, 0.5, 0)); if (i > 1) M[`town-wall-${i}b`] = M[`town-wall-${i}`];
    const high = [1.95, 2.55, 2.6, 2.6][i]; const x = i ? 0 : 0.1, z = -1.24; setDoor(i, {place: {x, z, w: 2.5, h: high}}); if (i === 3) setDoor(i, {geometry: vermilion(2.5, high), at: [x, 0, z]});
  }
  hangGarlands(M, merge);
}
// Things shared with the garden floor (wells, benches, planters) take the colours of this town; the garden's ivy stays behind.
const TONE = {rock: [0.55, 0.57, 0.74], wood: [0.62, 0.42, 0.36]};
function tone(name, k, keep = 0.25) {
  const m = M[name]; if (!m || m.toned) return; m.toned = true; m.leaf = [];
  for (const g of m.solid) { const c = g.attributes.color, q = new Float32Array(c.count * 3); for (let i = 0; i < c.count; i++) { const v = [c.getX(i), c.getY(i), c.getZ(i)], l = v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11; for (let j = 0; j < 3; j++) q[i * 3 + j] = v[j] * keep + l * TONE[k][j] * (1 - keep) * 1.05; } g.setAttribute('color', new T.BufferAttribute(q, 3)); }
}
export function tonePlain() { tone('rubble', 'rock', 0.12); for (const n of ['well', 'bench', 'fence', 'planter-a', 'planter-b', 'signpost']) tone(n, 'wood'); }
