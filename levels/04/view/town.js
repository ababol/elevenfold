// The buildings of this floor, by Astra (mill/), under the names the shared town asks for. One house and one workshop serve several trades; the banner beside the door says which.
import * as T from 'three';
import {clamp01} from './kit.js';
import {M, still as model} from './models.js';
import {loadGlb} from './glb.js';
import {loadMill} from './standins.js';
import {split} from './parts.js';
import {setDoor} from './gates.js';

// Fire as Astra lit it is pure red; through this game's light that turns pink. These are the same fires in orange.
export const FIRE = {'glow | coals': '#ff8426', 'glow | fire': '#ff8c28', 'glow | amber': '#ffb43c', 'glow | heart': '#ffdc8a', 'glow | ember': '#ff8a2a', 'glow | flame': '#ffbc4e', 'glow | rings': '#ffa232', 'glow | tail': '#ffb040', 'glow | eyes': '#ffb636'};
const HOUSE = {url: 'mill/house.glb', joints: false}, SHOP = {url: 'mill/workshop.glb', joints: false}, OWN = {
  'home-a-0': {...HOUSE, size: 0.84}, 'home-b-0': {...HOUSE, size: 0.92}, 'builder-hut-0': {...SHOP, size: 0.9}, 'bowmaker-0': {...SHOP, size: 0.96}, 'armourer-1': {...SHOP, size: 0.96}, 'workshop-2': {...SHOP, size: 1}, 'lamp-0': {url: 'mill/lamp.glb', joints: false}, portal: {url: 'mill/portal.glb', tint: FIRE}, 'way-out': {url: 'mill/way-out.glb'},
  ...Object.fromEntries([0, 1, 2, 3].flatMap(i => [[`hall-${i}`, {url: `mill/hall-${i + 1}.glb`, joints: i > 0}], [`gate-wall-${i}`, {url: `mill/wall-${i + 1}.glb`, joints: false}], [`archer-tower-${i}`, {url: `mill/tower-${i + 1}.glb`, joints: false}]]))};
export const BUILT = ['hall', 'home-a', 'home-b', 'builder-hut', 'bowmaker', 'armourer', 'workshop', 'gate-wall', 'town-wall', 'archer-tower', 'lamp', 'ledge', 'rift-ring'];
const LIGHTER = 1.2; for (const n in OWN) if (n !== 'portal') OWN[n].kinds = {'glow*': 'lamp'}; // windows and lamps: a soft light by day, bright at night
// The wall behind the town is the closed part of the gate's wall, turned along the road: only the triangles behind the opening.
function along(g, high) {
  const P = g.attributes.position, I = g.index, keep = []; for (let i = 0; i < I.count; i += 3) { const t = [I.getX(i), I.getX(i + 1), I.getX(i + 2)]; if (t.every(k => P.getZ(k) < -1.62)) keep.push(...t); }
  const q = g.clone(); q.setIndex(keep); return q.translate(0, 0, 5.15).rotateY(Math.PI / 2).scale(4.02 / 6.9, high, 0.5);
}
// Seen from our side the near post must not hide who walks through the gate: it becomes slim, and widens again under the walkway.
const slimPost = g => { const P = g.attributes.position; for (let i = 0; i < P.count; i++) if (P.getZ(i) > 1.6) { const k = clamp01((P.getY(i) - 2.5) / 0.9); P.setX(i, P.getX(i) * (0.24 + 0.76 * k * k)); } P.needsUpdate = true; };
export async function loadTown() {
  await Promise.all([loadGlb(OWN), loadMill({ember: {url: 'mill/ember.glb', joints: false, tint: FIRE}, ...Object.fromEntries([0, 1, 2].map(i => [`ledge-${i}`, {url: `mill/ledge-${i}.glb`, joints: false}]))})]);
  const lit = new Set(); for (const n in OWN) if (n !== 'portal') for (const g of M[n].solid) { const c = g.attributes.color, k = g.attributes._kj; if (lit.has(c)) continue; lit.add(c); for (let i = 0; i < c.count; i++) if (k.getX(i) !== 13) c.setXYZ(i, c.getX(i) * LIGHTER, c.getY(i) * LIGHTER, c.getZ(i) * LIGHTER); }
  for (let i = 0; i < 4; i++) { if (i) slimPost(M[`gate-wall-${i}`].solid[0]); if (i) split(`hall-${i}`, 'vane', `vane-${i}`, `hall-${i}`); M[`town-wall-${i}`] = {name: `town-wall-${i}`, leaf: [], glass: [], joints: [], solid: [along(M[`gate-wall-${i}`].solid[0], 0.72 + i * 0.05)]}; if (i > 1) M[`town-wall-${i}b`] = M[`town-wall-${i}`]; setDoor(i, {place: {x: i ? 0.5 : 0, z: -1.4, w: 3.35, h: i ? 2.6 : 2.1}}); }
  for (const i of [0, 1, 2]) for (const g of M[`ledge-${i}`].solid) g.translate(0, 0, -1.05); // the stacks and towers to climb stand behind the road, not on it
}
// The vane on the roof of the town hall turns in the wind: a model of its own on the hall.
export function vaneOn(slot, level) { if (slot.kind !== 'hall' || !M['vane-' + level]) return null; const v = model('vane-' + level); v.position.set(...M['vane-' + level].pivot); slot.model.add(v); return v; }
// Things kept from the garden floor (wells, benches, broken walls) take the colours of this wood; the garden's ivy stays behind.
const TONE = {rock: [0.50, 0.58, 0.70], wood: [0.62, 0.44, 0.34]};
function toned(name, k, keep = 0.25) { const m = M[name]; if (!m || m.toned) return; m.toned = true; m.leaf = []; for (const g of m.solid) { const c = g.attributes.color, q = new Float32Array(c.count * 3); for (let i = 0; i < c.count; i++) { const v = [c.getX(i), c.getY(i), c.getZ(i)], l = v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11; for (let j = 0; j < 3; j++) q[i * 3 + j] = v[j] * keep + l * TONE[k][j] * (1 - keep) * 1.05; } g.setAttribute('color', new T.BufferAttribute(q, 3)); } }
export function tone() { toned('rubble', 'rock', 0.12); for (const n of ['well', 'bench', 'fence', 'planter-a', 'planter-b', 'signpost']) toned(n, 'wood'); M['rock-a'] = {name: 'rock-a', joints: [], solid: [], leaf: [], glass: []}; } // rock-a: the shared picture draws a blow along the road as stones; here planks jump up instead (view/level.js)
