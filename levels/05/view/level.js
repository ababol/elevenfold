// What only level 5 has in its picture: the quay and the sea over the sand (world.js), its buildings, the pearl monsters, and the Net Kraken in its three forms (boss.js, wild.js, wild-water.js).
// core/view/view.js calls createLevel once and then these functions for every picture (see README.md).
import * as T from 'three';
import {X, Y, clamp01, lerp, smooth} from './kit.js';
import {shared} from './mat.js';
import {M, have, figure, load, still as model} from './models.js';
import {loadGlb} from './glb.js';
import {loadLand, ledge, LAND, LOW} from './world.js';
import {BUILT as HOUSES, loadBuildings, toneFirst, toneLater, hangDoor, vane} from './buildings.js';
import {MIST, KEYS, OPEN} from './areas.js';
import {file as foeFile} from './foes.js';
import {frame, hinges, prepareChange, change} from './change.js';
import {kraken, poseKraken, readyBoss} from './boss.js';
import {WILD_FILES, readyWild, wildReady, makeWild, poseWild, mirrorWild} from './wild.js';
export {ledge};
export {openTitle} from './quay-title.js';

const mine = (names, joints) => Promise.all(names.map(n => loadGlb({[n]: {url: `tide/${n}.glb`, kinds: {'*': 'enamel'}, joints: joints(n)}}))), foes = Object.keys(MOBS).map(foeFile);
export const first = () => Promise.all([loadLand(), loadBuildings()]);
export const later = async () => { await mine([...foes, 'ink', 'kraken-head', 'kraken-arm'], n => n !== 'kraken-arm' && n !== 'ink'); readyBoss(); await mine(Object.keys(WILD_FILES), n => WILD_FILES[n]); readyWild(); if (wildReady()) hinges(M); await load(['rock-a']); toneLater(); return foes; };
export const SOON = ['boss-rock'], INSIDE = true, PERCH = [-2.7, -2.7];
export const BUILT = [...HOUSES, 'ledge'], DARK = L => 0.62 + 0.3 * clamp01(L - 1), FIRE_LIGHT = '#ff4f86', RIFT_LIGHT = '#ff5a8a'; // it is always a moonlit night here, so the lamps always burn
let air = null; // the lands you are in now, see KEYS
export const mood = (m, x) => { air = m; m.deep *= smooth(X(edge(1)) - 2, X(edge(1)) + 9, x); m.flood = 0.64; }; // flood: how clearly people stand out from what lies behind them

// The monsters' portal: Astra's shell with a whirl inside, and a curtain of light across the road.
const MIDDLE = new T.Vector3(), AXIS = new T.Vector3(-0.764329, 0, 0.644827).normalize();
function rift({halo, beamMat}) {
  const g = new T.Group(), f = figure('portal'); f.root.position.z = -1.7; f.root.scale.setScalar(1.08);
  const wall = new T.Mesh(new T.CylinderGeometry(0.34, 0.34, 15, 14, 1, true), beamMat('#ff4f86', {a: 0.34})); wall.position.set(0, 7.5, 0); const sheet = new T.Mesh(new T.PlaneGeometry(14, 9), beamMat('#ff3f7a', {a: 0.26, bands: 22, sheet: true})); sheet.rotation.y = Math.PI / 2; sheet.position.set(0, 4.5, -2.5); const h = halo('#ff4f86', 6); h.position.set(-0.3, 1.9, -1); g.add(f.root, wall, sheet, h);
  g.userData.show = (r, now) => { f.J.swirl.quaternion.setFromAxisAngle(AXIS, now * 1.6); f.flash.w = r.hit > 0.15 ? 0.5 : 0; h.scale.setScalar(5 + Math.sin(now * 3) * 0.5); }; return g;
}
const SEA_COLOURS = {deep: ['#0a6076', '#2a4a78', '#08466a'], sky: ['#2f9fb4', '#8a6aa8', '#2a7a9e'], tint: ['#cffcff', '#f0d8f4', '#bfeaff']}; // at low tide, at dusk and at high tide

export function createLevel(o) {
  const {scene, camera, renderer, screen, W, focus, crowd, halo, beamMat, seen, behindRoad, sky3, mixed} = o; toneFirst(); hangDoor(); let golem = null, gate3 = null, wheel = null;
  scene.environmentIntensity = 0.8; W.mirror = (r, c) => mirrorWild(golem?.wild, r, scene, c) || W.canal.mesh.visible && W.canal.mirror(r, scene, c);
  const quills = crowd(() => { const g = new T.Group(); g.add(model('ink'), halo('#8a5cff', 1.9)); return g; }, 12); // the ink that the Kraken spits
  const portals = crowd(() => rift(o), 2);
  const wake = () => { const g = kraken(); g.glow = halo('#4dffa0', 5); g.root.add(g.glow); scene.add(g.root); if (wildReady()) { g.wild = makeWild(W.canal); prepareChange(g); scene.add(g.wild.root); renderer.compileAsync(g.wild.root, camera, scene).catch(() => {}); } return g; };
  // The pearl gate on its basalt stairs, the way to the next floor: it comes up when the Kraken falls, and its two shells open when it is still.
  function showGate(dt) {
    if (gate && !gate3) { gate3 = figure('way-out'); gate3.open = 0; gate3.halo = halo('#ffe2a0', 9); gate3.halo.position.set(2.4, 6.06, 0.5); gate3.root.add(gate3.halo); scene.add(gate3.root); }
    if (!gate3) return; gate3.root.visible = !!gate && seen(gate.x, 60); if (!gate) { gate3.open = 0; return; }
    gate3.open += ((gate.open ? 1 : 0) - gate3.open) * (1 - Math.exp(-dt * 2.2)); const up = clamp01((1.6 - boss.crumble) / 1.5), k = smooth(0, 1, gate3.open); gate3.root.visible &&= up > 0.12; /* until then it is deep below the sand */ gate3.root.position.set(X(gate.x) - 3 + (up < 1 ? Math.sin(now * 55) * 0.05 : 0), LOW - 9 * (1 - up) ** 2, 0); gate3.J.leafL.rotation.y = 2.44 * k; gate3.J.leafR.rotation.y = -2.44 * k; gate3.halo.visible = gate3.open > 0.05; gate3.halo.scale.setScalar(9 * gate3.open);
  }
  return {
    rifts(list) { portals(list, (m, r) => { m.position.set(X(r.x) + (r.hit > 0 ? Math.sin(now * 80) * 0.08 : 0), Y(floorAt(r.x)), 0); m.userData.show(r, o.still ? 0 : now); }); return true; },
    boss(dt) {
      const b = boss, near = seen(b.x, 62) && !(b.mode === 'fallen' && b.crumble <= 0.02); if (near && !golem && have('kraken-arm')) golem = wake();
      if (golem) { golem.root.visible = near; if (golem.wild) golem.wild.root.visible = near; }
      if (near && golem) for (const f of golem.parts) behindRoad(f.behind.value);
      if (golem?.wild) change(golem, near ? b : null, now, dt, behindRoad, poseWild);
      if (near && golem) {
        const wild = golem.wild && b.phase > 1;
        if (!wild) poseKraken(golem, b, now, dt);
        const e = eyeOf(); golem.glow.visible = b.open > 0.5 && b.shut <= 0 && !wild; golem.glow.position.set(X(e.x) + 1, Y(e.y), -5); golem.glow.scale.setScalar(13 + Math.sin(now * 9) * 0.8);
      }
      showGate(dt);
    },
    lit(one) { if (golem) for (const f of [...golem.parts, ...golem.wild?.parts || []]) if (f.root.visible && f.root.parent.visible) one({root: {visible: true, position: MIDDLE.set(X(boss.x), 2, 0)}, lit: f.lit}, 0, 9); }, // an arm is laid along its bones, its own place says nothing
    glow(add) { if (boss.mode !== 'fallen' && awake() && boss.shut <= 0) {
      const lens = boss.molt && golem?.wild?.change.eye;
      add(lens ? lens.x * 20 : eyeOf().x, lens ? lens.y : Y(eyeOf().y), 1.2, '#4dffa0', 1.3);
    } if (quay.end > 0) for (let i = 1; i < 6; i++) add(quay.end - i * 160 + 80, -0.8, 2.6, '#ffc27a', 0.55); }, // lanterns under the edge of the quay
    dressed(slot, level) { if (slot.kind !== 'hall') return; wheel = vane(level); if (wheel) slot.model.add(wheel); },
    things(dt, now) { if (wheel) wheel.rotation.z = -now * 0.7; quills(rocks.filter(r => r.ink && seen(r.x)), (m, r) => { m.position.set(X(r.x), Y(r.y), 0); m.children[0].rotation.set(now * 5, now * 7, 0); const q = 1 + 0.14 * Math.sin(now * 16 + r.goal); m.children[0].scale.set(q, 2 - q, q); }); },
    water(dt) { if (state === 'ending' && ending < 1.2) screen.last.uniforms.white.value = ending / 1.2; /* into the light of the gate */ W.tide(dt, focus.x, now); W.wet(dt, focus.x); },
    // The eye stands a little lower and further back than on the other floors: the sea floor lies deep below the quay.
    view(at, eye) { const k = 1 - smooth(0, 1, eye.close), far = eye.far; return frame({...at, cy: at.cy - (lerp(1.5, 1.3, far) - (camera.aspect < 1.6 ? 0.55 * (1 - far) : 0)) * k, dist: at.dist * lerp(1, lerp(24.5 / 21.5, 35 / 34, far), k)}, boss); },
    // Up the stairs: a last look over the bay from above.
    leave(camera, t) { const k = smooth(1.2, 6.5, t), x = X(gate?.x ?? p.x) + 6; camera.fov = 46; camera.position.set(x - 14 + t * 0.35, lerp(4, 7, k), lerp(23, 26, k)); camera.lookAt(x - 7 + t * 0.2, lerp(5, 8, k), -30); camera.updateProjectionMatrix(); focus.set(x, 6, 0); screen.last.uniforms.white.value = 1 - smooth(1.2, 2.4, t); },
    sky(n, L) {
      sky3.u.night.value = 1; shared.uNight.value = 0.75 + 0.25 * clamp01(L - 1); ['near', 'far'].forEach((side, i) => { scene.fog[side] = KEYS.reduce((v, k) => lerp(v, MIST[k][i], air[k]), OPEN[i]); });
      W.around(camera, n, sky3.u, clamp01((focus.x - LAND.from) / (LAND.to - LAND.from))); for (const k in SEA_COLOURS) mixed(W.canal.uniforms[k].value, SEA_COLOURS[k], L);
    },
    lamps(all) { W.canal.glow(all.slice(0, 8).map(l => ({x: l[0], y: l[1], z: l[2], colour: l[3], strength: l[4] * 0.9}))); },
    sharp(level) { W.canal.setQuality(['high', 'medium', 'medium', 'low'][level] || 'low'); },
    get golem() { return golem; },
  };
}
