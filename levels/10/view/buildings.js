// The town of The Library of Silk: Astra's rosewood houses, reading halls, book walls and towers, put under the names the shared town asks for (KIND-LEVEL), and the shared odds and ends in the colours of the hall.
import * as T from 'three';
import {mergeGeometries} from '../vendor/utils/BufferGeometryUtils.js';
import {Build, box, cut, ring} from './kit.js';
import {KINDS} from './mat.js';
import {M, still as model} from './models.js';
import {loadGlb} from './glb.js';
import {split} from './parts.js';
import {setDoor} from './gates.js';
import {SURFACES} from './world.js';
const LEVELS = [0, 1, 2, 3], WALL_SIZE = [0.8, 0.9, 0.85, 0.8], TOWER_SIZE = 0.85; // TOWER_SIZE: STAGES in rules/level.js knows how high the floors are then
const still = {joints: false}, HOUSE = {url: 'silk/house.glb', ...still}, SHOP = {url: 'silk/workshop.glb', ...still}, own = name => ({url: `silk/${name}.glb`, ...still, kinds: SURFACES});
const FILES = {
  'home-a-0': {...HOUSE, size: 0.68}, 'home-b-0': {...HOUSE, size: 0.76}, 'builder-hut-0': {...SHOP, size: 0.78}, 'bowmaker-0': {...SHOP, size: 0.84}, 'armourer-1': {...SHOP, size: 0.84}, 'workshop-2': {...SHOP, size: 0.88},
  'lamp-0': own('town-lamp'), farm: own('farm'), crop: own('crop'), quill: {url: 'silk/quill.glb', ...still}, portal: {url: 'silk/portal.glb'},
  ...Object.fromEntries(LEVELS.flatMap(i => [[`hall-${i}`, {url: `silk/hall-${i + 1}.glb`}], [`wall-${i}`, {url: `silk/wall-${i + 1}.glb`, ...still}], [`wall-${i}.1`, {url: `silk/wall-${i + 1}.1.glb`, ...still}], [`archer-tower-${i}`, {url: `silk/tower-${i + 1}.glb`, ...still, size: TOWER_SIZE}]])),
};
export const BUILT = ['hall', 'home-a', 'home-b', 'builder-hut', 'bowmaker', 'armourer', 'workshop', 'gate-wall', 'town-wall', 'archer-tower', 'lamp', 'ledge', 'farm', 'crop', 'rift-ring'];
const whole = (name, geometry) => { M[name] = {name, solid: [geometry], leaf: [], glass: [], joints: []}; };
const merge = list => mergeGeometries(list.map(g => { const q = new T.BufferGeometry(); for (const n of ['position', 'normal', 'color', '_kj']) q.setAttribute(n, g.attributes[n]); q.setIndex(g.index); return q; }));

export async function loadBuildings() {
  await loadGlb(FILES); const done = new Set();
  for (const n in FILES) if (n !== 'portal') for (const g of M[n].solid) { // a little lighter than Astra's studio picture: the wood is dim. Lit windows (13) stay as they are
    // A fractional material ID marks the open shop interiors in the
    // existing solid batch. The shared shader rounds to the same finish.
    const shop = FILES[n].url === SHOP.url || FILES[n].url === HOUSE.url;
    const up = /^wall-3/.test(n) ? 1 : /^(farm|crop|quill)/.test(n) ? 1.35 : 1.4, c = g.attributes.color, k = g.attributes._kj; if (done.has(c)) continue; done.add(c);
    if (shop) for (let i = 0; i < k.count; i++) {
      const kind = k.getX(i);
      if (kind < 10) k.setX(i, kind + .25);
    }
    for (let i = 0; i < c.count; i++) if (k.getX(i) !== 13) c.setXYZ(i, c.getX(i) * up, c.getY(i) * up, c.getZ(i) * up);
  }
  for (const i of LEVELS) {
    split(`hall-${i}`, 'vane', `vane-${i}`, `hall-${i}`); const w = WALL_SIZE[i], near = M[`wall-${i}`].solid[0], far = M[`wall-${i}.1`].solid[0], put = (g, x, y, z, at) => g.clone().scale(x, y, z).translate(0, 0, at);
    // Where the road goes through a wall: its thick part stands behind the road, the door swings across the road from it (gates.js) to a post on our side.
    whole(`gate-wall-${i}`, merge([put(near, w, w, w * 0.8, -2.75), put(far, w * 0.94, w * 0.94, w, -5.2), put(far, w * 0.94, w * 0.94, w, -7.9), put(M['lamp-0'].solid[0], 1.1, 1, 1.1, 1.62)]));
    whole(`town-wall-${i}`, put(far, 1.36, 0.68 + i * 0.06, 0.5, 0)); if (i > 1) M[`town-wall-${i}b`] = M[`town-wall-${i}`];
  }
  M['armourer-0'] = M['armourer-1']; M['workshop-0'] = M['workshop-2']; // the look for every level of the town
  setDoor(3, {geometry: door(2.26, 2.6), at: [1.12, 0, -1.22]});
}
// The door of the last wall: red lacquer with panes of lamp light and brass.
function door(w, h) {
  const b = new Build(), K = name => ({g: KINDS.findIndex(k => k[0] === name), lo: 1}), RED = '#96403a'; b.add(cut(0.12, h, w, 0.03), '#2f7265', 0, 0.05 + h / 2, w / 2, 1, K('enamel'));
  for (const s of [-1, 1]) {
    for (const y of [0.12, 1.16, h - 0.02]) b.add(cut(0.06, 0.15, w, 0.02), RED, s * 0.085, y, w / 2, 1, K('enamel')); for (const z of [0.07, w / 2, w - 0.07]) b.add(cut(0.06, h, 0.13, 0.02), RED, s * 0.085, 0.05 + h / 2, z, 1, K('enamel'));
    for (const q of [0.27, 0.73]) { b.add(box(), '#ffd58c', s * 0.066, 1.87, w * q, [0.012, 1.2, 0.84], K('window')); b.add(box(), RED, s * 0.085, 1.87, w * q, [0.035, 1.2, 0.035], K('enamel')); for (const y of [1.6, 2.1]) b.add(box(), RED, s * 0.085, y, w * q, [0.035, 0.035, 0.84], K('enamel')); b.add(cut(0.035, 0.66, 0.6, 0.02), '#b98a4a', s * 0.072, 0.64, w * q, 1, K('enamel')); b.add(ring(0.14, 14), '#e8bd5c', s * 0.1, 0.64, w * q, [0.15, 0.15, 0.15], {...K('gold'), ry: Math.PI / 2}); }
    for (const y of [0.4, 2.3]) b.add(box(), '#d9a441', s * 0.12, y, 0.42, [0.022, 0.08, 0.84], K('brass')); b.add(ring(0.16, 14), '#f0c25a', s * 0.15, 1.16, w - 0.24, [0.12, 0.12, 0.12], {...K('gold'), ry: Math.PI / 2});
  }
  const g = b.done(), n = b.glow.length, kj = new Float32Array(n * 4); b.glow.forEach((k, i) => { kj[i * 4] = k; }); g.setAttribute('_kj', new T.BufferAttribute(kj, 4)); g.deleteAttribute('glow'); return g;
}
// The shared things of stone and wood, in the violet stone and the rosewood of the hall.
const TONE = {rock: [0.55, 0.42, 0.56], wood: [0.60, 0.30, 0.32]};
function tone(name, k, keep = 0.25) { const m = M[name]; if (!m) return; m.leaf = []; for (const g of m.solid) { const c = g.attributes.color, q = new Float32Array(c.count * 3); for (let i = 0; i < c.count; i++) { const v = [c.getX(i), c.getY(i), c.getZ(i)], l = v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11; for (let j = 0; j < 3; j++) q[i * 3 + j] = v[j] * keep + l * TONE[k][j] * (1 - keep) * 1.05; } g.setAttribute('color', new T.BufferAttribute(q, 3)); } }
export function toneShared() { tone('rubble', 'rock', 0.12); for (const n of ['well', 'bench', 'fence', 'planter-a', 'planter-b', 'signpost']) tone(n, 'wood'); }
// The wheel on the front of the town hall turns by itself.
export function vaneOf(slot, level) { const name = `vane-${level}`; if (slot.kind !== 'hall' || !M[name]) return null; const v = model(name); v.position.set(...M[name].pivot); slot.model.add(v); return v; }
