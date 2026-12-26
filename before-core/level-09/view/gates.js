// The door in each wall (Arnaud, 2026-12-23). It swings away from whoever comes, and shuts behind them. When it opens and which way is decided by the rules (openDoors in rules/game.js).
import * as T from 'three';
import {Build, box, cyl, cut, ring} from './kit.js';
import {KINDS} from './mat.js';
import {mats} from './models.js';
const K = name => ({g: KINDS.findIndex(k => k[0] === name), lo: 1});
// Where the hinge stands in the model of the wall, and how long and high the door is, for each level.
const PLACE = [{x: 0, z: -1.46, w: 2.74, h: 1.85}, {x: 1.12, z: -1.22, w: 2.26, h: 2.55}, {x: 1.12, z: -1.22, w: 2.26, h: 2.6}, {x: 1.12, z: -1.22, w: 2.26, h: 2.6}], made = [];
// Toothed plates of metal, like the walls they hang in (Astra's town of Aurora Works): iron with a rusty foot, iron with brass caps, brass with a band of enamel, polished brass with a lit half gear.
const LOOKS = [{plate: '#3a4650', cap: '#8f9aa0', band: '#7a3a26'}, {plate: '#3a4650', cap: '#b98a4a', band: '#2b3440'}, {plate: '#a9793c', cap: '#c99a55', band: '#0f4b45'}, {plate: '#b98745', cap: '#dcb468', band: '#0f4b45', lamp: true}];
const DRAW = LOOKS.map(c => (b, w, h) => {
  const M = K('alloy'), rows = 3, foot = 0.34, step = (h - foot - 0.12) / rows; b.add(cut(0.1, h, w, 0.02), '#1d232b', 0, 0.05 + h / 2, w / 2, 1, M);
  for (const s of [-1, 1]) {
    b.add(cut(0.07, foot, w - 0.02, 0.02), c.band, s * 0.07, 0.05 + foot / 2, w / 2, 1, c.lamp || c.band === '#0f4b45' ? K('enamel') : M);
    for (let r = 0; r < rows; r++) { const y = 0.05 + foot + r * step, n = 3 + r % 2; b.add(cut(0.06, step * 0.7, w - 0.05, 0.02), c.plate, s * 0.07, y + step * 0.36, w / 2, 1, M); // a plate, with teeth that reach into the next one
      for (let i = 0; i < n; i++) { const z = w * (i + 0.5) / n; b.add(cut(0.06, step * 0.3, w / n * 0.5, 0.02), c.plate, s * 0.071, y + step * 0.82, z, 1, M); b.add(cyl(1, 6), c.cap, s * 0.115, y + step * 0.42, z, [0.055, 0.05, 0.055], {...M, rz: Math.PI / 2}); } }
    for (const z of [0.05, w - 0.05]) b.add(cut(0.07, h, 0.1, 0.015), c.cap, s * 0.085, 0.05 + h / 2, z, 1, M); b.add(cut(0.07, 0.1, w, 0.015), c.cap, s * 0.085, h, w / 2, 1, M);
    if (c.lamp) { b.add(cyl(1, 14), '#ffb648', s * 0.12, h * 0.62, w / 2, [0.2, 0.04, 0.2], {...K('window'), rz: Math.PI / 2}); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; b.add(box(), c.cap, s * 0.12, h * 0.62 + Math.sin(a) * 0.3, w / 2 + Math.cos(a) * 0.3, [0.05, 0.1, 0.1], {...M, rx: -a}); } }
    b.add(ring(0.16, 14), c.cap, s * 0.15, 1.02, w - 0.3, [0.13, 0.13, 0.13], {...M, ry: Math.PI / 2});
  }
});
function leafOf(level) { return made[level] ||= (() => { const b = new Build(), q = PLACE[level]; DRAW[level](b, q.w, q.h); const g = b.done(), n = b.glow.length, kj = new Float32Array(n * 4); b.glow.forEach((k, i) => { kj[i * 4] = k; }); g.setAttribute('_kj', new T.BufferAttribute(kj, 4)); g.deleteAttribute('glow'); return g; })(); }
// slot: the place of a wall in view.js. Turns its door a little further each picture.
export function turnDoor(slot, dt, still) {
  const w = slot.wall, mat = slot.model?.children.find(m => m.name === 'solid')?.material || mats().solid, level = typeof slot.level === 'number' ? slot.level : -1; let d = slot.door; if (!w || !slot.m.visible || level < 0) { if (d) d.visible = false; return; }
  if (!d) { d = slot.door = new T.Mesh(leafOf(level), mats().solid); d.castShadow = d.receiveShadow = true; d.turn = 0; slot.m.add(d); }
  if (d.level !== level) { d.level = level; d.geometry = leafOf(level); d.position.set(PLACE[level].x, 0, PLACE[level].z); }
  d.material = mat; const goal = w.open ? (w.way || 1) * 1.38 : 0; d.turn = still ? goal : d.turn + (goal - d.turn) * (1 - Math.exp(-dt * (w.open ? 11 : 5.5))); d.rotation.y = d.turn; d.visible = true;
}
