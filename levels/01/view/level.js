// What only level 1 has in its picture: the Wintering House with its three seasons, the glass dome round it, the port and the zeppelin at the end, and the opening shot.
// core/view/view.js calls createLevel once and then these functions for every picture. A level leaves out what it doesn't need.
import * as T from 'three';
import {S, X, smooth} from './kit.js';
import {shared} from './mat.js';
import {M, have, still as model, figure} from './models.js';
import {gatekeeper, poseGate, brokenArm, dropArm} from './boss.js';
import {makeGlobe, seasonAt, weather, MODELS as GLOBE_MODELS} from './globe.js';
import {change as changeBoss} from './bosschange.js';
import {createEnding, FILES as ENDING_FILES} from './ending.js';
export * as MATE from './mate.js'; // the musician to free here (people/mate.glb)
export {createOpening} from '../opening/opening.js';

export const SOON = ['boss', 'boss-rock'], LATER = ['boss-spring', 'boss-autumn', ...GLOBE_MODELS, ...ENDING_FILES], DRAWN = ['boss']; // models: loaded with the town, and after everything else. DRAWN: which of SOON get the drawn look
export const mood = (mood, x) => { [mood.spring, mood.autumn] = seasonAt(shared.uGlobe.value, x); mood.winter *= 1 - Math.min(1, mood.spring + mood.autumn); }; // the seasons under the dome colour the light
export const warm = () => weather.warm || 0; // how far the snow has melted, 0 to 1
export function createLevel(o) {
  const {scene, camera, renderer, screen, W, focus, land, still, crowd, halo, flame, seen, behindRoad, quality3} = o; // o.fresh: the first picture after a jump
  const SEASONS = ['', 'boss', 'boss-spring', 'boss-autumn'], golems = {}; let globe3 = null, end3 = null; // the boss has another body in each season (rules/globe.js)
  let golem = null, arm3 = null, stump = null;
  // Snow lies against the house while it sleeps, and slides down when it stands up.
  let snow3 = null;
  function drifts(k, x) {
    if (k <= 0) { if (snow3) snow3.visible = false; return; }
    if (!snow3) { snow3 = new T.Group(); const m = new T.MeshStandardMaterial({color: '#e6eff8', roughness: 1, envMapIntensity: 0.7}), g = new T.SphereGeometry(1, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2); for (const [dx, z, w, h, d] of [[-6.6, 1.2, 3.2, 1.5, 2], [-3.4, 2.7, 3.6, 0.95, 1.5], [0.6, 3, 3.4, 0.6, 1.4], [4, 2.6, 3.4, 1.05, 1.6], [7, 1, 3, 1.7, 2.1], [-8.4, -1, 2.6, 0.8, 2], [9, -0.6, 2.6, 0.9, 2]]) { const q = new T.Mesh(g, m); q.position.set(dx, -0.05, z); q.scale.set(w, h, d); q.userData.h = h; q.receiveShadow = true; snow3.add(q); } scene.add(snow3); }
    snow3.visible = true; snow3.position.set(x, 0, -1.2); for (const q of snow3.children) q.scale.y = Math.max(0.001, q.userData.h * smooth(0, 1, k));
  }
  function showBoss(dt) {
    const b = boss, near = seen(b.x, 60) && !(b.mode === 'fallen' && !b.crumble); const turn3 = turning() && globe.morph > 0 && globe.morph < 1, now3 = turn3 ? globe.to : season(), body = have(SEASONS[now3]) ? SEASONS[now3] : 'boss', made = name => golems[name] ||= (() => { const g = gatekeeper(name); scene.add(g.root); return g; })(); if (near && have(body)) golem = made(body);
    if (!near) drifts(0); const old = turn3 && near && have(SEASONS[globe.from]) && SEASONS[globe.from] !== body ? made(SEASONS[globe.from]) : null; for (const k in golems) golems[k].root.visible = near && (golems[k] === golem || golems[k] === old);
    if (near && golem) for (const g of old ? [old, golem] : [golem]) { g.lod(old ? 0 : Math.min(1, quality3.coarse)); const sh = b.mode === 'roar' || b.onTop > TUNE.boss.topTime - 0.9 ? Math.sin(now * 60) * 0.1 : 0; g.root.position.set(X(b.x) + sh, b.fly * S, 0); behindRoad(g.behind.value); poseGate(g, {...bossMove, fists: b.fists, dip: b.dip, ridden: !!p.on?.boss, arm: b.arm || !!old, step: b.step, walking: b.slammed <= 0 && (b.mode === 'idle' || b.mode === 'roam'), closed: b.shut > 0 && !(b.open > 0) || !awake(), roar: b.mode === 'roar', time: now}, dt); g.flash.w = b.flash > 0 ? 0.5 : 0; const wakes = b.mode === 'roam' ? 1 : b.mode === 'roar' && b.phase === 1 ? b.t / b.full : 0; g.sleep.value.set(wakes, b.mode === 'roam' ? b.lit || 0 : 1); drifts(wakes, X(b.x)); if (wakes > 0) { const w = smooth(0, 1, wakes); g.root.position.y -= 1.75 * w; if (g.J.head) g.J.head.rotation.x += 0.42 * w; } }
    // Foot contacts follow the same stride as the visible roots.
    const tree = near && (golem?.model === 'boss-spring' ? golem : old?.model === 'boss-spring' ? old : null);
    const roots = shared.uRoots.value;
    if (tree) {
      const [a, b] = tree.legs, {x,y} = tree.root.position;
      roots.set(x + (a.contactX ?? a.home.x), y + (a.lift || 0), x + (b.contactX ?? b.home.x), y + (b.lift || 0));
    } else roots.set(1e4,0,1e4,0);
    if (b.mode !== 'fallen') changeBoss(old, golem, old ? globe.morph : 1); // the old body goes and the new one comes, piece by piece
    if (golem) { // what the fight did to it
      { const hurt = b.mode === 'fallen' ? 0 : old ? 0 : turning() && !(globe.morph > 0) ? 0.6 : 0.6 * Math.min(1, b.hits / TUNE.boss.hitsPerPhase); golem.hurt.value = o.fresh ? hurt : golem.hurt.value + (hurt - golem.hurt.value) * (1 - Math.exp(-dt * 5)); } // each new body begins whole
      if (!b.arm && !arm3 && golem === golems.boss) { arm3 = brokenArm(); scene.add(arm3.root); stump = new T.Group(); stump.add(flame(), flame(), halo('#ff7a30', 5)); stump.children[1].position.set(0.5, 0.6, -0.4); golem.root.add(stump); }
      if (arm3) { if (b.arm) arm3.age = 0; arm3.root.visible = !b.arm && golem === golems.boss && Math.abs(X(b.lostAt) - focus.x) < 60 && !(b.mode === 'fallen' && !b.crumble); arm3.hurt.value = golem.hurt.value; if (!b.arm) dropArm(arm3, dt); arm3.root.position.set(X(b.lostAt), 0, -1.3); stump.visible = !b.arm; const hot = b.mode === 'fireWarn' ? 4.2 : 2.3; stump.position.set(5.6, 6.6 - hot * 0.35 - b.dip * 0.05, 0.6).add(golem.stump); stump.children[0].scale.setScalar(hot); stump.children[1].scale.setScalar(hot * 0.7); stump.children[2].scale.setScalar(hot * 3 + Math.sin(now * 9) * 0.4); }
    }
  }
  const dome = () => globe3 ||= makeGlobe(scene, {shared, have, model, crowd, halo, flame});
  return {
    boss: showBoss,
    things(dt, now) { dome().update(dt, now, o.fresh); },
    glow(add) { if (boss.mode !== 'fallen' && awake() && boss.shut <= 0) add(boss.x + GOLEM.coreX, 12, 0.6, '#ffb84d', 1); }, // its open heart lights the road
    lit(one) { one(golem, 5, 9); for (const k in golems) if (golems[k] !== golem && golems[k].root.visible) one(golems[k], 5, 9); one(arm3, 2, 9); if (globe) for (const f of globe3?.figures || []) one(f, 0.8, 2); },
    eye: () => ({about: !turning() ? 0 : globe.to === 2 && !(globe.morph > 0) ? 1 : 0.42, tall: awake() ? [0, 0, 0.35, 1][season()] : 0}), // the whole dome while it grows
    // the port and the zeppelin (ending.js), made when the last part of the fight begins
    ahead(hero) { // before the game begins: the bodies of the other seasons, the port and the zeppelin
      for (const n of SEASONS) if (n && have(n) && !golems[n]) { const g = golems[n] = gatekeeper(n); g.root.visible = false; scene.add(g.root); }
      if (have('globe')) dome().ready(); end3 ||= createEnding({scene, W, screen, camera, renderer, shared, focus, land, still, figure, M, have}); return end3?.ahead(hero);
    },
    end(dt, now, hero) { end3 ||= gate || season() === 3 ? createEnding({scene, W, screen, camera, renderer, shared, focus, land, still, figure, M, have}) : null; end3?.show(dt, now, {golem, hero}); },
    film: () => end3?.film, more: () => end3?.more || 0, sella: (...a) => end3.sella(...a), look: c => end3.look(c), crew: (...a) => end3?.crew(...a),
    get ending() { return end3; }, get golems() { return golems; }, get golem() { return golem; },
  };
}
