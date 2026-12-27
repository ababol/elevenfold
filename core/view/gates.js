// The door in each wall (Arnaud, 2026-12-23). It swings away from whoever comes, and shuts behind them. When it opens and which way is decided by the rules (openDoors in rules/game.js).
import * as T from 'three';
import {Build, box, cyl, cone, cut, ring, rnd} from './kit.js';
import {KINDS} from './mat.js';
import {mats} from './models.js';
const K = name => ({g: KINDS.findIndex(k => k[0] === name), lo: 1}), WOOD = ['#a9774a', '#b98656', '#9a6a40', '#c08f60'], OAK = ['#7a4c30', '#86563a', '#6e4329', '#7f5034'];
// Where the hinge stands in the model of the wall, and how long and high the door is, for each level.
const PLACE = [{x: 0, z: -1.46, w: 2.74, h: 1.85}, {x: 1.12, z: -1.22, w: 2.26, h: 2.55}, {x: 1.12, z: -1.22, w: 2.26, h: 2.6}, {x: 1.12, z: -1.22, w: 2.26, h: 2.6}], made = [];
const planks = (b, w, h, y, n, cols, thick) => { for (let i = 0; i < n; i++) b.add(cut(thick, h, w / n - 0.012, 0.012), cols[Math.floor(rnd(i, n) * cols.length)], 0, y + h / 2, w * (i + 0.5) / n, 1, {...K('wood'), vary: 0.12}); };
const DRAW = [
  (b, w, h) => { // stakes tied to two bars, like the palisade
    const n = 11; for (let i = 0; i < n; i++) { const z = w * (i + 0.5) / n, tall = h + (rnd(i, 7) - 0.5) * 0.28, c = WOOD[i % 4]; b.add(cyl(0.94, 8), c, 0, 0.06 + tall / 2, z, [0.105, tall, 0.105], {...K('wood'), vary: 0.15}); b.add(cone(7), '#cda473', 0, 0.06 + tall + 0.13, z, [0.1, 0.28, 0.1], K('wood')); }
    for (const s of [-1, 1]) { for (const y of [0.5, 1.4]) b.add(cyl(1, 6), '#8f6238', s * 0.13, y, w / 2, [0.055, w * 0.98, 0.055], {...K('wood'), rx: Math.PI / 2}); b.add(cyl(1, 6), '#8f6238', s * 0.14, 0.95, w / 2, [0.05, Math.hypot(w * 0.9, 0.85), 0.05], {...K('wood'), rx: Math.atan2(w * 0.9, 0.85)}); }
    for (const y of [0.5, 1.4]) for (const z of [0.12, w - 0.12]) b.add(box(), '#e2d2a8', 0, y, z, [0.36, 0.14, 0.14], K('cloth'));
  },
  (b, w, h) => { // boards in a timber frame
    planks(b, w - 0.1, h - 0.1, 0.08, 9, ['#8d6b4b', '#977453', '#836244', '#9c7c5a'], 0.09);
    for (const s of [-1, 1]) { for (const y of [0.24, h - 0.2]) b.add(cut(0.07, 0.2, w, 0.02), '#8a5c38', s * 0.075, y, w / 2, 1, K('wood')); for (const z of [0.1, w - 0.1]) b.add(cut(0.07, h, 0.2, 0.02), '#8a5c38', s * 0.08, 0.05 + h / 2, z, 1, K('wood')); b.add(cut(0.06, Math.hypot(w - 0.4, h - 0.6), 0.17, 0.02), '#95663f', s * 0.075, h / 2 + 0.02, w / 2, 1, {...K('wood'), rx: Math.atan2(w - 0.4, h - 0.6)}); for (const y of [0.24, h - 0.2]) b.add(box(), '#4b4a52', s * 0.12, y, 0.5, [0.025, 0.09, 1], K('iron')); }
  },
  (b, w, h) => { // dark oak with iron bands and a barred window
    planks(b, w - 0.06, h - 0.1, 0.08, 8, OAK, 0.13);
    for (const s of [-1, 1]) { for (const y of [0.42, 1.3, 2.18]) { b.add(cut(0.04, 0.13, w - 0.04, 0.012), '#4a4b55', s * 0.085, y, w / 2, 1, K('iron')); for (let i = 0; i < 6; i++) b.add(cone(6), '#8d8f98', s * 0.13, y, 0.2 + i * (w - 0.4) / 5, [0.045, 0.06, 0.045], {...K('iron'), rz: -s * Math.PI / 2}); }
      b.add(cut(0.05, 0.56, 0.62, 0.02), '#3c3d47', s * 0.075, 1.74, w / 2, 1, K('iron')); b.add(box(), '#ffd58c', s * 0.095, 1.74, w / 2, [0.02, 0.42, 0.48], K('window')); for (const z of [-0.12, 0.12]) b.add(box(), '#3c3d47', s * 0.115, 1.74, w / 2 + z, [0.03, 0.46, 0.035], K('iron'));
      b.add(ring(0.16, 14), '#e0b04c', s * 0.13, 1.02, w - 0.34, [0.12, 0.12, 0.12], {...K('gold'), ry: Math.PI / 2}); for (const z of [0.04, w - 0.04]) b.add(cut(0.05, h, 0.09, 0.012), '#4a4b55', s * 0.08, 0.05 + h / 2, z, 1, K('iron')); }
  },
  (b, w, h) => { // teal and ivory, glass above, brass fittings
    b.add(cut(0.12, h, w, 0.03), '#2f7265', 0, 0.05 + h / 2, w / 2, 1, K('enamel'));
    for (const s of [-1, 1]) { for (const y of [0.12, 1.16, h - 0.02]) b.add(cut(0.06, 0.15, w, 0.02), '#f2ead6', s * 0.085, y, w / 2, 1, K('enamel')); for (const z of [0.07, w / 2, w - 0.07]) b.add(cut(0.06, h, 0.13, 0.02), '#f2ead6', s * 0.085, 0.05 + h / 2, z, 1, K('enamel'));
      for (const q of [0.27, 0.73]) { b.add(box(), '#bfe9dc', s * 0.066, 1.87, w * q, [0.012, 1.2, 0.84], K('window')); b.add(box(), '#f2ead6', s * 0.085, 1.87, w * q, [0.035, 1.2, 0.035], K('enamel')); for (const y of [1.6, 2.1]) b.add(box(), '#f2ead6', s * 0.085, y, w * q, [0.035, 0.035, 0.84], K('enamel')); b.add(cut(0.035, 0.66, 0.6, 0.02), '#3f8d73', s * 0.072, 0.64, w * q, 1, K('enamel')); b.add(ring(0.14, 14), '#e8bd5c', s * 0.1, 0.64, w * q, [0.15, 0.15, 0.15], {...K('gold'), ry: Math.PI / 2}); }
      for (const y of [0.4, 2.3]) b.add(box(), '#d9a441', s * 0.12, y, 0.42, [0.022, 0.08, 0.84], K('brass')); b.add(ring(0.16, 14), '#f0c25a', s * 0.15, 1.16, w - 0.24, [0.12, 0.12, 0.12], {...K('gold'), ry: Math.PI / 2}); }
  }];
// A level can bring its own door: {geometry, at: [x, y, z] of the hinge}, or say where these stand and how large they are in its own walls: {place: {x, z, w, h}}
export const setDoor = (level, {geometry, at, place}) => { if (place) { PLACE[level] = place; delete made[level]; } else { made[level] = geometry; own[level] = at; } };
const own = [], hinge = level => own[level] || [PLACE[level].x, 0, PLACE[level].z];
function leafOf(level) { return made[level] ||= (() => { const b = new Build(), q = PLACE[level]; DRAW[level](b, q.w, q.h); const g = b.done(), n = b.glow.length, kj = new Float32Array(n * 4); b.glow.forEach((k, i) => { kj[i * 4] = k; }); g.setAttribute('_kj', new T.BufferAttribute(kj, 4)); g.deleteAttribute('glow'); return g; })(); }
// The doors of all four levels of walls, and one of them damaged (`worn`: its material), to be prepared before they are first seen: made during play, each is a short stop.
export function doors(worn) { const g = new T.Group(), add = (i, m) => { const d = new T.Mesh(leafOf(i), m); d.castShadow = d.receiveShadow = true; g.add(d); }; for (const i of PLACE.keys()) add(i, mats().solid); add(0, worn); return g; }
// slot: the place of a wall in view.js. Turns its door a little further each picture.
export function turnDoor(slot, dt, still) {
  const w = slot.wall, mat = slot.model?.children.find(m => m.name === 'solid')?.material || mats().solid, level = typeof slot.level === 'number' ? slot.level : -1; let d = slot.door; if (!w || !slot.m.visible || level < 0) { if (d) d.visible = false; return; }
  if (!d) { d = slot.door = new T.Mesh(leafOf(level), mats().solid); d.castShadow = d.receiveShadow = true; d.turn = 0; slot.m.add(d); }
  if (d.level !== level) { d.level = level; d.geometry = leafOf(level); d.position.set(...hinge(level)); }
  d.material = mat; const goal = w.open ? (w.way || 1) * 1.38 : 0; d.turn = still ? goal : d.turn + (goal - d.turn) * (1 - Math.exp(-dt * (w.open ? 11 : 5.5))); d.rotation.y = d.turn; d.visible = true;
}
