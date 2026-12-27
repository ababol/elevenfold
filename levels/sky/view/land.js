// What the land of the Sleeping Hills adds to every picture: light and air of the hours, the dew canal, what stands on the buildings. view/level.js joins it with Zeus.
// STAND-IN until Astra's land takes its place (sky/game/land.md). It may give any function core/view/view.js asks a level for (README.md), except those of zeus.js.
import * as T from 'three';
import {lerp, smooth, X} from './kit.js';
import {loadLand} from './world.js';
import {KEYS, MIST, OPEN} from './areas.js';
export {openTitle} from './hill-title.js';
export const INSIDE = true, RIFT_LIGHT = '#8fb4ff', APART = 0.55; // BUILT, PERCH, SOON: see levels/03/view/level.js and base.js
export const first = () => loadLand(), later = async () => [];
let thick = {grove: 0, lap: 0}; export const mood = (m, x) => { m.grove *= smooth(X(edge(1)) - 2, X(edge(1)) + 9, x); thick = m; }; // the town keeps the trees away
const CANAL = {deep: ['#5f93a8', '#7a7398', '#1d2f58'], sky: ['#bfe0ea', '#f0bfae', '#4a639c'], tint: ['#e4f4f8', '#ffdcc4', '#a4b8e8']}; // the dew by day, dusk and night
export function createLand({scene, W, focus, mixed}) {
  W.mirror = (r, c) => W.canal.mesh.visible && W.canal.mirror(r, scene, c);
  return {
    sky(n, L) { const fog = i => KEYS.reduce((v, k) => lerp(v, MIST[k][i], thick[k]), OPEN[i]); scene.fog.near = fog(0); scene.fog.far = fog(1); for (const k in CANAL) mixed(W.canal.uniforms[k].value, CANAL[k], L); },
    lamps(all) { W.canal.glow(all.slice(0, 8).map(l => ({x: l[0], y: l[1], z: l[2], colour: l[3], strength: l[4] * 0.9}))); },
    water(dt) { W.wet(dt, focus.x); },
    sharp(level) { W.canal.setQuality(['high', 'medium', 'medium', 'low'][level]); },
  };
}
