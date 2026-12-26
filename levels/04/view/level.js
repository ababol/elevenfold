// What only level 4 has in its picture: the lake and its mills, the logs on their cable, the Master of Tongs in his three parts, and the hoist to the next floor.
// core/view/view.js calls createLevel once and then these functions for every picture (see README.md).
import * as T from 'three';
import {S, X, clamp01, lerp, smooth} from './kit.js';
import {M, have, figure, still as model} from './models.js';
import {prepare} from './flat.js';
import {PHONE} from './mat.js';
import {loadLand, LAND, KILNS} from './world.js';
import {OPEN, KEYS, MIST} from './areas.js';
import {loadTown, vaneOn, FIRE} from './town.js';
import {loadMill} from './standins.js';
import {file} from './foes.js';
import {frame, sortCrane, trim} from './change.js';
import {crane, poseCrane} from './boss.js';
import {makePhases, loadView} from './phases.js';
import {makeRopeway} from './ropeway.js';
import {openTitle as raftTitle} from './raft-title.js';

export {BUILT} from './town.js'; // Astra's own for this floor
const DRAWN = [...Object.keys(MOBS).map(file), 'boss', 'boss-tongs', 'boss-crown', 'boss-saw', 'boss-spider'], SHAPE = {boss: 'master', 'boss-tongs': 'tongs'}; let all = null; // all: the boss and everything of its three parts is there
export const first = () => Promise.all([loadLand(), loadTown()]), later = async () => {
  await loadMill(Object.fromEntries([...DRAWN, 'boss-timber', 'boss-cut', 'boss-hoist'].map(n => [n, {url: `mill/${n}.glb`, stand: SHAPE[n] || n.replace('foe-', ''), tint: FIRE, joints: !/timber|cut/.test(n)}])));
  sortCrane(M.boss);
  for (const n of DRAWN) prepare(M[n]); all = {picture: await loadView()}; return []; // prepared here: the parts of the boss are put together as soon as they are all there
};
export const LAMPS = 1; // the most lamps of its own that shine at once (view/own-lamps.js)
export const INSIDE = true, PERCH = [0.32, 0.32], BOSS_DEPTH = [-4.5, 3.4];
let ropes = null; export const openTitle = o => raftTitle({...o, ropes: () => ropes ||= makeRopeway(o.scene)}); // the cable is there on the title already
let now3 = {}; export const mood = (m, x) => { m.deep *= smooth(X(edge(1)) - 2, X(edge(1)) + 9, x); now3 = m; }; // the wood closes in only beyond the last wall
// The portals of this floor: a ring of glowing coals with a whirl that turns about its own axis.
export const RIFT_LIGHT = '#ff7a30';
const portal = ({halo, beamMat}) => {
  const g = new T.Group(), f = figure('portal'); f.axis = new T.Vector3(-0.795602, 0, 0.60582).normalize(); f.root.position.z = -1.7; f.root.scale.setScalar(1.08);
  const wall = new T.Mesh(new T.CylinderGeometry(0.34, 0.34, 15, 14, 1, true), beamMat(RIFT_LIGHT, {a: 0.34})); wall.position.set(0, 7.5, 0); const sheet = new T.Mesh(new T.PlaneGeometry(14, 9), beamMat('#ff6a2a', {a: 0.26, bands: 22, sheet: true})); sheet.rotation.y = Math.PI / 2; sheet.position.set(0, 4.5, -2.5);
  const h = halo(RIFT_LIGHT, 6); h.position.set(-0.3, 1.9, -1); g.add(f.root, wall, sheet, h); g.userData = {f, h}; return g;
};
const LAKE = {deep: ['#0f3f74', '#1a2f66', '#0a1a40'], sky: ['#7fb0d6', '#8f8fc4', '#2c4a86'], tint: ['#b9d6f6', '#e8c4c4', '#8aa4e0']}; // the water by day, dusk and night
const PLANK = new T.BoxGeometry(0.34, 0.09, 0.62);

export function createLevel(o) {
  const {scene, camera, renderer, screen, W, focus, still, crowd, halo, seen, behindRoad, mixed} = o, wide = () => W.sees ? Math.min(46, W.sees(-6) + 9) : 46;
  const portals = crowd(() => portal(o), 2);
  let golem = null, phases = null, hoist = null, vane = null, big = 0;
  const sink = () => phases?.sink || 0, high = () => !!phases?.high, up3 = () => smooth(0, 0.3, boss.aloft || 0);
  // The blow of the log runs along the planks: boards jump up.
  const planks = crowd(() => { const g = new T.Group(), mats = ['#d8b084', '#b98764', '#e6c79a'].map(c => new T.MeshStandardMaterial({color: c, roughness: 0.8})); g.userData.f = []; for (let i = 0; i < 12; i++) { const m = new T.Mesh(PLANK, mats[i % 3]); m.castShadow = true; g.add(m); g.userData.f.push(m); } g.add(g.userData.h = halo('#ffd9a0', 2.6)); return g; }, 10);
  // Who hangs on a log, or is about to, stands in front of the road, where the wood is.
  const onLog = q => q.on?.log || !q.ground && (lifted() ? hangLog.some(l => Math.abs(q.x - hangX(l)) < 44) : boss.mode !== 'fallen' && Math.abs(q.x - logX()) < 60 || logs.some(l => l.front && Math.abs(l.x - q.x) < 50));
  // The way on: a hoist that comes up when the boss falls; its bars sink when it is still.
  function showHoist(dt) {
    if (gate && !hoist && have('way-out')) { hoist = figure('way-out'); hoist.open = 0; hoist.halo = halo('#ffd08a', 7); hoist.halo.position.set(-1.6, 2.2, 0); hoist.root.add(hoist.halo); scene.add(hoist.root); } if (!hoist) return;
    hoist.root.visible = !!gate && seen(gate.x, 60) && !high(); if (!gate) { hoist.open = 0; return; }
    hoist.open += ((gate.open ? 1 : 0) - hoist.open) * (1 - Math.exp(-dt * 2.2)); const up = clamp01((1.6 - boss.crumble) / 1.5); hoist.root.position.set(X(gate.x) + 2.3 + (up < 1 ? Math.sin(now * 55) * 0.05 : 0), -9 * (1 - up) ** 2 - sink(), 0);
    for (let i = 0; i < 6; i++) { const J = hoist.J['gate' + i], down = smooth(0, 1, hoist.open * 1.25 - i * 0.04); J.position.y = -3.42 * down; J.visible = down < 0.98; } hoist.halo.visible = hoist.open > 0.05; hoist.halo.scale.setScalar(7 * hoist.open);
  }
  return {
    set() {
      if (all && !phases) { phases = makePhases({...all, scene, renderer, halo, land: W.place, W, screen, behindRoad, still}); renderer.compileAsync(scene, camera).catch(() => {}); }
      phases?.begin(camera, boss); // the land sinks before anything on it is shown
    },
    boss(dt) {
      const b = boss, near = !!all && seen(b.x, 60); if (near) golem ||= crane(scene, halo);
      if (golem) {
        golem.show(near); trim(golem,b);
        if (near) { poseCrane(golem, phases ? phases.truck(b,golem) : b, now, dt); for (const f of [golem, golem.big, golem.free]) behindRoad(f.behind.value); golem.flash.w = b.flash > 0 ? 0.5 : 0; golem.hurt.value = b.phase === 1 && !b.hits ? 0 : o.fresh ? bossHurt() : golem.hurt.value + (bossHurt() - golem.hurt.value) * (1 - Math.exp(-dt * 5)); } // what the fight did to it
        phases?.update(golem, b, now, dt);
      }
      showHoist(dt);
    },
    rifts(list) { portals(list, (m, r) => { const {f, h} = m.userData, now = performance.now() / 1000; m.position.set(X(r.x) + (r.hit > 0 ? Math.sin(now * 80) * 0.08 : 0), 0, 0); f.J.swirl.quaternion.setFromAxisAngle(f.axis, still ? 0 : now * 1.6); f.flash.w = r.hit > 0.15 ? 0.5 : 0; h.scale.setScalar(5 + (still ? 0 : Math.sin(now * 3) * 0.5)); }); return true; },
    floor: (x, y) => high() && x !== p.x && Math.abs(x - boss.x) > HOIST.half + 30 ? -300 : phases && y > 311.5 ? phases.floor(x) : 0, // the rafts bob; and while yours hangs under the vault, whoever stayed behind is far below, out of the picture
    depth: (q, z) => q.mode === 'planted' ? 1.5 : q === p ? onLog(q) ? 1.6 : lifted() ? 0 : Math.min(z, 0.95) : q.ride || q.hopTo ? 1.5 : z,
    things(dt) {
      ropes ||= makeRopeway(scene); ropes.update(focus.x, wide(), dt); ropes.group.position.y = lerp(-sink(), W.place.position.y, .44); ropes.group.visible = !high(); if (vane) vane.rotation.z = still ? 0 : -now * 0.7;
      planks(waves.filter(w => seen(w.x)), (m, w) => { m.position.set(X(w.x), 0, 0); const out = clamp01(1.4 - Math.abs(w.x - w.from) / TUNE.boss.waveReach); m.scale.set(w.d, 0.55 + 0.45 * out, 1); m.userData.f.forEach((q, i) => { const row = Math.floor(i / 4), up = row ? 0.18 : 0.62; q.position.set(-row * 0.42 + 0.12, up * (0.7 + 0.3 * Math.sin(now * 40 + i)), -1.5 + (i % 4) * 1.05); q.rotation.set(0.2 * Math.sin(now * 31 + i * 2), 0.1 * (i % 3 - 1), row ? 0.25 : 0.95 + 0.2 * Math.sin(now * 37 + i)); }); m.userData.h.position.set(0.1, 0.5, 0.6); });
    },
    dressed(slot, level) { if (slot.kind === 'hall') vane = vaneOn(slot, level); },
    glow(add) {
      if (golem?.fireAt && golem.root.visible && boss.mode !== 'fallen') { add(boss.x + boss.aim * 70, golem.fireAt.y - 1, 1.6, '#ff9a3c', (0.5 + 1.3 * boss.doors) * golem.warm, 15); add(boss.x, 1.4, 2.6, '#ff6a2a', 0.8 * golem.warm, 9); }
      for (const k of KILNS) add(k.x / S, 3.4, k.z + 5, '#ffa04a', 0.9, 16);
    },
    lit(one) { one(golem, 6, 13); if (golem?.root.visible) { one(golem.big, 0, 4); one(golem.free, 0, 4); } for (const [f, up, tall] of phases?.figures || []) one(f, up, tall); },
    // In the air the eye stays by your raft; from part two on it steps back a little.
    eye: () => ({aside: boss.aloft > 0}),
    view(at, eye, dt, snap) {
      if (state === 'ending') screen.last.uniforms.white.value = Math.min(1, ending / 1.2); // up into the light, before the last look
      const k = up3(), want = boss.phase > 1 && awake() && Math.abs(boss.x - p.x) < 460 || k ? 1 : 0; big = snap ? want : big + (want - big) * (1 - Math.exp(-dt * 1.2)); const mid = X(boss.x);
      return frame({cx: lerp(at.cx, mid + (eye.px - mid) * 0.3, k), cy: lerp(at.cy, 5.6 + eye.py * 0.08, k), high: lerp(at.high, 5, k), dist: lerp(at.dist + 3.5 * big, 37.5, k)},boss,eye);
    },
    // Up the stairs: a last look over the wood from above.
    leave(camera, t) { const k = smooth(1.2, 6.5, t), x = X(gate?.x ?? p.x) + 6; camera.fov = 46; camera.position.set(x - 14 + t * 0.35, lerp(4, 13, k), lerp(23, 20, k)); camera.lookAt(x - 7 + t * 0.2, lerp(5, 12, k), -30); camera.updateProjectionMatrix(); focus.set(x, 6, 0); screen.last.uniforms.white.value = 1 - smooth(1.2, 2.4, t); },
    hour(n) { phases?.light(n, boss); }, // high under the vault it is always evening
    sky(n, L) {
      const {mesh, u} = o.sky3, H = W.hall; scene.fog.near = KEYS.reduce((v, k) => lerp(v, MIST[k][0], now3[k]), OPEN[0]); scene.fog.far = KEYS.reduce((v, k) => lerp(v, MIST[k][1], now3[k]), OPEN[1]);
      H.haze.value.copy(n.fog); H.top.value.copy(u.mid.value); H.sun.value.copy(n.light); H.sunCol.value.copy(n.sun).multiplyScalar(0.4 + 0.12 * n.strength); H.follow(camera, clamp01((focus.x - LAND.from) / (LAND.to - LAND.from)));
      W.air(focus.x, n.light, clamp01(n.strength / 4.5) * (1 - clamp01(L - 1) * 0.6), n.fog); for (const k in LAKE) mixed(W.canal.uniforms[k].value, LAKE[k], L);
    },
    lamps(all) { W.canal.glow(all.slice(0, 8).map(l => ({x: l[0], y: l[1], z: l[2], colour: l[3], strength: l[4] * 0.9}))); },
    water(dt) { W.wet(dt, focus.x); },
    sharp(level) { W.canal.setQuality(level > (PHONE ? 1 : 2) ? 'low' : 'medium'); },
    get golem() { return golem; }, get phases() { return phases; }, get hoist() { return hoist; },
  };
}
