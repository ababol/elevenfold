// The other side of the world: what stands on this floor only while it is noon (rules/turn.js). Models by Astra: noon/*.glb
//   const noon = createNoon(scene, W, ringXs)   noon.load() late, after the level is playable   noon.update(on, x, now, dt)   noon.step(length) gives a stair of light or null
import * as T from 'three';
import {M, still, many, figure, have} from './models.js';
import {loadGlb} from './glb.js';
import {FILES} from './art.js';
import {S, rnd} from './kit.js';
import {PIECES, CANAL, LAND} from './orbit-land.js';
const {PI, sin, abs, round} = Math;
export function createNoon(scene, W, rings) {
  const near = new Set([...rings, ...LINES]), free = PIECES.map(q => q.a).filter(x => x > 1500 && x < 4700 && ![...near].some(r => abs(r - x) < 100) && !STAIRS.some(l => x > l.x - 130 && x < l.x + l.w + 130)), gates = free.filter((x, i) => i % 4 === 1);
  let dial = null, hung = [], arches = [], lotus = null, was = null; const DIAL = new T.Vector3(0, 0.737931, 0.674876);
  const N = {load: async () => {
    await loadGlb(FILES.noon);
    dial = figure('noon-sundial'); dial.root.visible = false; scene.add(dial.root); for (const m of dial.meshes) m.frustumCulled = false;
    hung = [0, 1].map(() => { const f = figure('noon-observatory'); f.root.visible = false; scene.add(f.root); return f; }); arches = [0, 1].map(() => { const f = figure('noon-gate'); f.root.visible = false; scene.add(f.root); return f; });
    const list = []; for (let x = LAND.from + 6, i = 0; x < LAND.to - 6; i++, x += 3.4 + rnd(i, 81) * 4) list.push({x, y: CANAL.water - 0.04, z: CANAL.from + 1.1 + rnd(i, 82) * 3.6, turn: rnd(i, 83) * 6.28, s: 0.75 + rnd(i, 84) * 0.5});
    lotus = new T.Group(); for (let i = 0; i < list.length; i += 10) { const l = list.slice(i, i + 10), g = many('noon-lotus', l, 0, {shadow: false}); g.userData.x = l[l.length >> 1].x; lotus.add(g); } lotus.visible = false; scene.add(lotus);
  },
  step: w => { const n = 'noon-stair-' + (w > 5 ? 'a' : w > 4 ? 'b' : 'c'), long = {a: 6.5, b: 5, c: 3.5}[n.slice(-1)]; if (!have(n)) return null; const g = still(n); g.userData.long = long; return g; },
  update(on, x, now, dt, calm = false) { // calm: the dragon fights here: the sky behind it stays free
    if (lotus) { lotus.visible = on; if (on) for (const g of lotus.children) g.visible = abs(g.userData.x - x) < 45; }
    if (dial) { dial.root.visible = on; if (on) { const at = round((x - 12) / 110) * 110 + 12; dial.root.position.set(at + (calm ? 30 : 9), (calm ? -6 : 1.5) + sin(now * 0.3) * 0.5, -98); dial.J.gnomon?.quaternion.setFromAxisAngle(DIAL, now * 0.12); } }
    hung.forEach((f, i) => { f.root.visible = on && !calm; if (!f.root.visible) return; const k = round((x / 62 - i) / 2) * 2 + i; f.root.position.set(k * 62 + 14, 29 + rnd(k, 91) * 2 + sin(now * 0.4 + i) * 0.25, -44); f.J.dome.rotation.y = 0.5 * sin(now * 0.17 + i * 2); f.J.scope.rotation.z = -0.2 + 0.3 * sin(now * 0.23 + i); });
    arches.forEach((f, i) => { const at = gates.filter((g, j) => j % 2 === i).sort((a, b) => abs(a * S - x) - abs(b * S - x))[0], see = on && at !== undefined && abs(at * S - x) < 40; f.root.visible = see; if (see) { f.root.position.set(at * S, 0, 0); f.J.rays.rotation.z = now * 0.5; } });
    const key = on ? calm ? 2 : 1 : 0; if (was !== key) { was = key; for (const m of W.marks) if (m.far === 110) { m.turn3 ??= m.y; m.g.rotation.z = on ? PI : 0; m.y = on ? (calm ? 21 : 13.5) - m.turn3 * 0.4 : m.turn3; m.g.position.y = m.y; } } // the floating towers hang from the sky, upside down
  }};
  return N;
}
