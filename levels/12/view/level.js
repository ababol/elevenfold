import {lens,frameChange,falling} from './change.js';
// What only level 12 has in its picture: Astra's bridge, town and monsters, the rings of light, the glass dragon with its three forms, the world that folds and curls up, and the party at the top.
// core/view/view.js calls createLevel once and then these functions for every picture (see README.md).
import * as T from 'three';
import {S, X, Y, lerp, smooth} from './kit.js';
import {M, still as model} from './models.js';
import {loadGlb} from './glb.js';
import {loadLand} from './world.js';
import {BUILT as TOWNS, loadTown, furnish} from './town.js';
import {plates} from './shutter.js';
import {FILES} from './art.js';
import {install} from './warp.js';
import {makeRings} from './rings.js';
import {createNoon} from './noon.js';
import {prepareBody} from './dragon.js';
import {makeDuel, EXTRA} from './duel.js';
import {makePlanet} from './planet.js';
import {makeThings} from './things.js';
import {makeGuide} from './guide.js';
import {makeSunbeam, sunDrain} from './sunbeam.js';
import {makeZones} from './zones.js';
import {makeLight} from './light-at.js';
import {makeParty} from './party.js';
import {createNerys} from './nerys.js';
import {loadParadise} from './paradise.js';
import {morning, copper} from './areas.js';
import {FINE} from './mat.js';
import {views} from './view.js';
export * as MATE from './mate.js'; // the musician to free here (people/mate.glb)
export {makeSky} from './night-sky.js';
export {openTitle} from './night-title.js';
export const skyTurns = () => morning.drain > 0.002; // the same while the dragon drains the sun
export const SKY_MOVES = true; // phones: sun and moon cross the sky while the boss changes, so the far land is drawn anew every 4 pictures then, not every 8
export const LAMPS = 1; // the most lamps of its own that shine at once (view/own-lamps.js)
export const SOON = ['boss-rock'], INSIDE = true, BUILT = [...TOWNS, 'ledge'], RIFT_LIGHT = '#ff5aa8', PERCH = [-0.95, -0.95]; // the archers' flat tops lie almost over the road
export const context = canvas => install(canvas.getContext('webgl2', {antialias: false, alpha: false, depth: true, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.KEEP})); // so that the whole picture can be bent, warp.js
export const first = () => Promise.all([loadLand(), loadTown(), loadGlb(FILES.things)]);
export async function later() {
  await Promise.all(Object.entries({...FILES.foes, ...EXTRA[2].files, ...EXTRA[3].files}).map(([n, o]) => loadGlb({[n]: o}).catch(e => console.info('no model yet', n, e)))); prepareBody(); for (const k in EXTRA) EXTRA[k].prepare(); duel3?.prepare(); await noon3?.load().catch(e => console.info('no noon yet', e)); loadParadise();
  return Object.keys(M).filter(n => /^(foe|dragon|wyrm|eclipse)-/.test(n));
}
let duel3, noon3 = null, party3 = null, nerys3 = null; export const hud = (pen, tools) => nerys3?.hud(pen, tools) || party3?.hud(pen, tools); // what the last musician says, and what the party writes over the picture
const WATER = {deep: ['#0d5c92', '#3a3a8c', '#0a2a66'], sky: ['#4a86d8', '#a27ad0', '#34509c'], tint: ['#7fe4ff', '#e0b0ff', '#6fc8ff']}, GOLD = {deep: new T.Color('#d0641a'), sky: new T.Color('#ffd68a'), tint: new T.Color('#ffd98c')}, DARK = {deep: new T.Color('#071028'), sky: new T.Color('#16264a'), tint: new T.Color('#27406f')}; // the canal by day, dusk and night; at noon it is molten gold; on the little planet dark, so that it doesn't draw the eye

const COPPER = {deep: new T.Color('#361329'), sky: new T.Color('#853743'), tint: new T.Color('#aa4340')};
const FIRE = {deep: new T.Color('#b63512'), sky: new T.Color('#fb7435'), tint: new T.Color('#ffa649')};
export function createLevel(o) {
  const {scene, camera, screen, W, focus, shared, seen, sun, sky, sky3, mixed, still} = o; furnish(); camera.far = 700;
  for (const g of scene.children) if (/^ledge-\d$/.test(g.userData.model || '')) { g.position.y = Y(RUINS.find(l => Math.abs(X(l.x + l.w / 2) - g.position.x) < 0.01).y); ledges.push(g); } // brass platforms that float beside the bridge
  const apart = screen.apart.bind(screen); screen.apart = (c, from, light) => apart(c, from, light, 0.55); // the night behind the bridge is calm already
  if (FINE) {
    screen.last.uniforms.laneDepth = {value: 0};
    screen.last.uniforms.uSolar = sky3.u.uSolar;
    screen.last.uniforms.uHours = sky3.u.uHours;
    screen.last.fragmentShader = 'uniform float laneDepth,uSolar; uniform vec4 uHours;\n' + screen.last.fragmentShader;
  }
  const rings3 = makeRings(scene, shared), noon = noon3 = createNoon(scene, W), things = makeThings(o, noon), guide = makeGuide(o), planet = makePlanet(o), duel = duel3 = makeDuel(o,rings3), lightAt = makeLight({scene, camera, screen, sun, hemi: sky, sky: sky3}); party3 = makeParty(o, lightAt); nerys3 = createNerys(o);
  // Mirror the original rim colour. The only new reflection is the solar path.
  const blue = new T.Color(), warm = new T.Color(), rims = [], mirror = W.mirror;
  W.mirror = (renderer, camera) => {
    for (const c of rims) c.copy(blue);
    try { return mirror(renderer, camera); }
    finally { for (const c of rims) c.copy(warm); }
  };
  const beam = makeSunbeam(o), zones = makeZones(scene), sunRay = new T.Vector3(), sunAt = (z, out) => { sunRay.copy(sky3.u.sunD.value); return out.copy(camera.position).addScaledVector(sunRay, (z - camera.position.z) / Math.min(-0.05, sunRay.z)); };
  let player = null;
  let eye = null, moved = 0, vane = null; const gates = [];
  return {
    // Before anything is placed: how far the world is folded or curled up. 'over': the road is straight again.
    set(dt) { morning.drain = sunDrain(o.fresh ? 9 : dt); morning.duel += ((awake() || gate ? 1 : 0) - morning.duel) * (o.fresh ? 1 : 1 - Math.exp(-dt * 0.9)); if (!planet.set()) return; W.update(focus.x); return 'over'; },
    flat: () => boss?.mode === 'change' || falling(), // phones: towers, the sundial, sun and moon all move while the boss changes, so nothing of the far land is stored then (core/view/backdrop.js). Drawn directly it is no more triangles
    rifts: () => true, /* the portals are in things.js */ project: planet.project, paint: party3.paint,
    // The planet lies far out on the road (rules/turn.js): the eye goes there with her.
    eye() { if (eye && other.moved !== moved) { const d = X(other.moved - moved); eye.x += d; eye.px += d; } moved = other.moved; return {aside: nerys3.film}; },
    near: () => boss.phase === 3 || boss.mode === 'change' ? null : {x0: boss.x - 140, x1: boss.x + 140, y0: boss.y - 100, y1: boss.y}, // on a phone: the head and the wings; round the planet the eye is close already
    view(at, e, dt, snap) { eye = e; const k = (1 - e.far) * (1 - smooth(0, 1, e.close)); if (state === 'ending') screen.last.uniforms.white.value = ending / 1.2; if(camera.aspect>=1.6) at.cy-=.5*k; return nerys3.view(frameChange(at), dt, snap); },
    // Through the gate: a last look over the clouds in the morning.
    leave(camera, t) { const k = smooth(1.2, 6.5, t), x = X(gate?.x ?? p.x) + 6; camera.fov = 46; camera.position.set(x - 14 + t * 0.35, lerp(4, 13, k), lerp(23, 20, k)); camera.lookAt(x - 7 + t * 0.2, lerp(5, 9, k), -30); camera.updateProjectionMatrix(); focus.set(x, 6, 0); screen.last.uniforms.white.value = 1 - smooth(1.2, 2.4, t); },
    dressed(slot, level) {
      if (slot.gate && !gates.includes(slot)) gates.push(slot); if (slot.kind !== 'hall') return; vane = null; const v = M[`vane-${level}`]; if (v) { vane = model(`vane-${level}`); vane.position.set(...v.pivot); slot.model.add(vane); } },
    things(dt, now) {
      nerys3.draw();
      if (vane) vane.rotation.z = -now * 0.7; for (const s of gates) plates(s, dt); things(dt, now); if (W.round) for (const g of ledges) g.visible = false;
      rings3.update(other.globe ? [] : gate ? rings.filter(g => Math.abs(g.x - gate.x + 40) > 130) : rings, focus.x, dt); noon.update(!!other.noon && !W.round, focus.x, now, dt, other.hold); guide(dt, now); // no ring where the last stair stands, and none on the planet: they do nothing there
    },
    boss(dt) { duel.show(dt); beam(dt, now, boss.beam ? duel.forms[2] : null, sunAt); zones(dt); }, lit: duel.lit, end(dt, now, hero) { player = hero; lens(camera,o.actors); hero.z = 0; hero.root.position.z = 0; duel.end(dt, hero); }, // she stays on the line of the road: the dragon gives way to her, not she to it
    water(dt) { W.wet(dt, focus.x); W.sway(shared.uTime.value); },
    arrow: guide.arrow,
    glow(add) { if (W.round) { add(p.x, 1.7, 1.6, '#fff0d8', 1.1); return; } for (const g of rings) add(g.x, 1.6, 0.9, g.call > 0 ? '#ffb040' : '#58d8ff', g.glow * (0.32 + 0.25 * g.lit), 8); },
    lamps(all) {
      const streaks = all.slice(0, 8).map(l => ({x: l[0], y: l[1], z: l[2], colour: l[3], strength: l[4] * 0.9}));
      // A broken reflection under the heart, on the same ripples as the lanterns.
      const q = boss?.beam;
      if (morning.drain && q?.kind === 'heart') {
        const heat = smooth(.68, 1.22, q.t) * (1 - smooth(0, .2, q.out || q.t - BEAM.heart.load - BEAM.heart.fire));
        if (heat) streaks.push({x: X(boss.x + q.dir * BEAM.heart.from), y: BEAM.heart.up * S, z: 0, colour: '#ffac4e', strength: heat * 1.9});
      }
      W.canal.glow(streaks);
    },
    staged(dt, now, actors) {
      // The ink pass has set the cool rim for this frame. Tint only the
      // characters, after lighting the portal, the panes and the scene.
      rims.length = 0;
      const solar = sky3.u.uSolar.value;
      if (!solar || !player?.look) return;
      const rim = player.look.U.uRimC.value;
      blue.copy(rim);
      const energy = .2126*rim.r + .7152*rim.g + .0722*rim.b;
      warm.setRGB(1.48*energy, .82*energy, .31*energy).lerp(blue, 1-solar);
      rims.push(rim);
      for (const a of actors) {
        if (a.look?.U?.uRimC && a.root.visible && (!a.card || a.card.due)) rims.push(a.look.U.uRimC.value);
      }
      for (const c of rims) c.copy(warm);
    },
    sky(n, L) {
      const hours = sky3.u.uHours.value;
      hours.w = hours.y * (n.red || 0);
      for (const k in WATER) { const to = W.canal.uniforms[k].value; mixed(to, WATER[k], L); to.lerp(GOLD[k], .92*morning.noon).lerp(DARK[k], .9*morning.eclipse);
        if (morning.drain) to.lerp(COPPER[k], copper()).lerp(FIRE[k], .68 * morning.flare);
      }
    },
    late() {
      scene.environmentIntensity = 0.8;
      if (FINE) screen.last.uniforms.laneDepth.value = camera.position.distanceTo(focus);
    },
    sharp(level) { W.canal.setQuality(level > 2 ? 'low' : 'medium'); },
    get golem() { return duel.first; }, duel, planet, get party() { return party3.now; }, lightAt,
  };
}
const ledges = [];
