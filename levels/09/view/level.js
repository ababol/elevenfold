// What only level 9 has in its picture: Astra's Aurora Works (land, town, monsters), the magnets, the Ivory Hand, the red marks on the road, the sky, and the way out into the morning.
// core/view/view.js calls createLevel once and then these functions for every picture (see README.md).
import * as T from 'three';
import {mergeGeometries} from '../vendor/utils/BufferGeometryUtils.js';
import {S, X, Y, rnd, lerp, clamp01, smooth} from './kit.js';
import {KINDS, PHONE, shared} from './mat.js';
import {M, have, still as model, figure} from './models.js';
import {MIST, OPEN, KEYS, storm, weigh} from './areas.js';
import {loadLand} from './world.js';
import {loadGlb} from './glb.js';
import {FILES, pair} from './art.js';
import {split} from './parts.js';
import {impact} from './ivory-impact.js';
import {hand, poseHand} from './ivory.js';
import {makeMagnets} from './magnets.js';

import {makeExit} from './change.js';

import {makeDangers} from './danger.js';
import './aurora-doors.js';
export * as MATE from './mate.js'; // the musician to free here (people/mate.glb)
export {makeSky} from './aurora-sky.js';
export {openTitle} from './aurora-title.js';

/* ---------- loading ---------- */
export const BUILT = ['hall', 'gate-wall', 'town-wall', 'archer-tower', 'home-a', 'home-b', 'builder-hut', 'bowmaker', 'armourer', 'workshop', 'lamp', 'ledge']; // all of the town is Astra's
export const INSIDE = true, PERCH = [-2.7, -2.1, 0.35], APART = 0.55; // APART: how much the picture steps back behind the road; it is dark here already
const WALL_SIZE = [0.8, 0.9, 0.85, 0.8], merge = list => mergeGeometries(list.map(g => { const q = new T.BufferGeometry(); for (const n of ['position', 'normal', 'color', '_kj']) q.setAttribute(n, g.attributes[n]); q.setIndex(g.index); return q; }));
// One house and one workshop serve several trades; the banner beside the door says which.
async function loadTown() {
  const town = FILES.town(1), lit = new Set(), lamp = KINDS.findIndex(k => k[0] === 'window'); await loadGlb(town);
  for (const n in town) for (const g of M[n].solid) { const c = g.attributes.color, k = g.attributes._kj; if (lit.has(c)) continue; lit.add(c); for (let i = 0; i < c.count; i++) if (k.getX(i) !== lamp) c.setXYZ(i, c.getX(i) * 1.5, c.getY(i) * 1.5, c.getZ(i) * 1.5); } // a little lighter than Astra's studio picture: it is night here
  M['armourer-0'] = M['armourer-1']; M['workshop-0'] = M['workshop-2']; // the shared view falls back to level 0 of a building
  for (let i = 0; i < 4; i++) { split(`hall-${i}`, 'vane', `vane-${i}`, `hall-${i}`); // the clock wheel over the door turns
    const w = WALL_SIZE[i], near = M[`wall-${i}`].solid[0], far = M[`wall-${i}.1`].solid[0], put = (g, x, y, z, at) => g.clone().scale(x, y, z).translate(0, 0, at);
    // Where the road goes through a wall: its thick part stands behind the road, the door swings across the road from it (aurora-doors.js) to a post on our side.
    M[`gate-wall-${i}`] = {name: `gate-wall-${i}`, leaf: [], glass: [], joints: [], solid: [merge([put(near, w, w, w * 0.8, -2.75), put(far, w * 0.94, w * 0.94, w, -5.2), put(far, w * 0.94, w * 0.94, w, -7.9), put(M['lamp-0'].solid[0], 1.1, 1, 1.1, 1.62)])]};
    // The long wall behind the town: the same wall, wide and thin, as on the other floors. Darker and cooler than the one on the road, or its brass outshines whoever stands before it.
    const long = put(far, 1.36, 0.68 + i * 0.06, 0.5, 0), c = long.attributes.color, k = long.attributes._kj; for (let v = 0; v < c.count; v++) if (k.getX(v) !== lamp) c.setXYZ(v, c.getX(v) * 0.36, c.getY(v) * 0.46, c.getZ(v) * 0.60);
    // A plain dark plate inside it closes the gaps between two pieces, which are narrower at the top.
    long.computeBoundingBox(); const high = long.boundingBox.max.y * 0.85, plate = new T.BoxGeometry(80 * S, high, 0.2).translate(0, high / 2, 0), n = plate.attributes.position.count, all = q => Float32Array.from({length: n * q.length}, (_, j) => q[j % q.length]);
    plate.setAttribute('color', new T.BufferAttribute(all([0.022, 0.04, 0.052]), 3)); plate.setAttribute('_kj', new T.BufferAttribute(all([KINDS.findIndex(k => k[0] === 'alloy'), 0]), 2));
    M[`town-wall-${i}`] = {name: `town-wall-${i}`, leaf: [], glass: [], joints: [], solid: [merge([long, plate])]}; if (i > 1) M[`town-wall-${i}b`] = M[`town-wall-${i}`];
  }
}
export async function first() {
  await Promise.all([loadLand(), loadTown(), loadGlb(FILES.things), loadGlb({ivory: {url: 'aurora/ivory.glb', exact: true, kinds: {joint: 'iron', gilt: 'alloy', fire: 'ember'}}})]);
  for (const l of RUINS) { const m = M['ledge-' + l.art]; if (!m.raised) { m.raised = true; for (const g of m.solid) { g.translate(0, Y(l.y), 0); g.computeBoundingBox(); g.computeBoundingSphere(); } } } // each kind has one height in the rules
}
export async function later() {
  await Promise.all(Object.entries(FILES.foes).filter(([n]) => n.startsWith('foe-')).map(([n, o]) => loadGlb({[n]: o}).catch(e => console.info('no model yet', n, e)))); pair(M);
  return Object.keys(M).filter(n => /^foe-/.test(n)); // these get the drawn look
}
// Things kept from the garden floor (rocks, wells, benches) take the colours of this place; the garden's ivy stays behind.
const TONE = {rock: [0.42, 0.50, 0.52], wood: [0.62, 0.46, 0.30]};
function tone(name, k, keep = 0.25) { const m = M[name]; if (!m || m.toned) return; m.toned = true; m.leaf = []; for (const g of m.solid) { const c = g.attributes.color, q = new Float32Array(c.count * 3); for (let i = 0; i < c.count; i++) { const v = [c.getX(i), c.getY(i), c.getZ(i)], l = v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11; for (let j = 0; j < 3; j++) q[i * 3 + j] = v[j] * keep + l * TONE[k][j] * (1 - keep) * 1.05; } g.setAttribute('color', new T.BufferAttribute(q, 3)); } }

export const LAMPS = 1; // the most lamps of its own that shine at once (view/own-lamps.js)
export const RIFT_LIGHT = '#ff5aa8'; // the light of the monster portals
// Outside the town the road is a narrow rim: nobody walks behind it, except at the camp.
export const depth = (x, z) => x > edge(1) && !(x > 1080 && x < 1400) ? Math.max(-1.3, z) : z;

// Finish the transition before the original far-land palette begins at x=238.
export function mood(land, x) {
  // The brass steps keep the old starlit sky and full-height wheels.
  const start = X(RUINS[0].x - 150), end = X(RUINS[2].x + 50);
  land.steps = smooth(start - 14, start, x) * (1 - smooth(end, end + 14, x));
  land.approach = smooth(220, 238, x);
}
const CANAL = {deep: ['#050b12', '#0b0914', '#03070f'], sky: ['#1b5a66', '#3c356c', '#163a58'], tint: ['#b4dcea', '#c8b8ea', '#a4c4e4']}; // the ink by day, dusk and night
// Whatever is on the road stays visible in front of the boss, which is deeper than others: see behindRoad in view/view.js
const FRONT = 5, BACK = -5.5, ROAD = -0.3;

const LIGHTEN = {blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor}; // adds light without touching alpha, which holds the outline strength
// A sheet or pillar of light with bands that rise in it
const beam = (color, {a = 1, bands = 14, sheet = false} = {}) => new T.ShaderMaterial({transparent: true, depthWrite: false, ...LIGHTEN, side: T.DoubleSide, uniforms: {uTime: shared.uTime, c: {value: new T.Color(color)}, a: {value: a}}, vertexShader: 'varying vec2 u;varying float e;void main(){u=uv;vec4 m=modelViewMatrix*vec4(position,1.);e=abs(dot(normalize(normalMatrix*normal),normalize(m.xyz)));gl_Position=projectionMatrix*m;}', fragmentShader: `uniform vec3 c;uniform float uTime,a;varying vec2 u;varying float e;void main(){float s=.75+.25*sin(u.y*${bands}.-uTime*3.);gl_FragColor=vec4(c*s*pow(max(0.,1.-u.y),1.4)*smoothstep(0.,.8,e)*${sheet ? 'smoothstep(0.,.45,u.x)*smoothstep(1.,.55,u.x)' : '1.'}*a,1.);}`});

export function createLevel(o) {
  const {scene, camera, screen, W, focus, crowd, halo, seen, sky3, mixed} = o;
  // The phone backdrop has no depth. Before bloom, the solar disc is
  // several times brighter than white in all three channels. On desktop
  // the sky already supplies its visible coverage in the alpha channel.
  const last = screen.last, finish = last.onBeforeCompile;
  last.uniforms.uWorksDay = shared.uWorksDay;
  last.uniforms.uEvening = shared.uEvening;
  last.uniforms.uSunset = shared.uSunset;
  last.fragmentShader = last.fragmentShader.replace('c+=texture2D(b1,v).rgb*.22',
    'float disc=smoothstep(1.7,3.8,min(c.r,min(c.g,c.b)));c+=texture2D(b1,v).rgb*.22');
  last.onBeforeCompile = function (shader, renderer) {
    finish.call(this, shader, renderer);
    // Roll the channels together before the white fade so bright cloth
    // and polished metal keep their colours. Only the disc stays white.
    const fade = 'c=mix(c,vec3(1.,.97,.88),white);';
    // The full shader already has the actor mask. Do not lift ink
    // outlines or reduce the contrast of lit faces against the night.
    shader.fragmentShader = 'uniform float uWorksDay,uSunset;uniform vec3 uEvening;float figure=0.;\n' + shader.fragmentShader.replaceAll(fade, `
      if(uWorksDay>0.){
        float peak=max(c.r,max(c.g,c.b)), excess=max(0.,peak-.65);
        vec3 soft=c*(1.-excess*excess/((.21+excess)*max(.65,peak)));
        c=mix(c,mix(soft,mix(vec3(1.,.905,.645),vec3(1.,.60,.24),uSunset),disc),smoothstep(0.,.18,uWorksDay));
        float toeLift=1.-smoothstep(.003,.011,dot(c,vec3(.2126,.7152,.0722)));
        c+=vec3(.0024,.0042,.0064)*toeLift*(1.-figure)*smoothstep(0.,.18,uWorksDay);
      }
      // Dusk, moonlight and the red moon share the same shoulder.
      // Keep the cores of the lamps warm as the masonry cools.
      if(dot(uEvening,vec3(1.))>0.){
        float fire=smoothstep(.51,.96,c.r)*smoothstep(.05,.42,c.r-c.b);
        vec3 blue=uEvening.x*vec3(.20,.29,.12)+uEvening.y*vec3(.26,.26,.14);
        vec3 amber=vec3(.027,.053,.17)*uEvening.x+vec3(.008,.015,.33)*uEvening.y;
        vec3 copper=mix(vec3(.23,.19,.15),vec3(.01,.43,.69),fire);
        // Preserve the key on bright trim. Give unlit panels a deeper
        // toe so silhouettes stay distinct against the lit shops.
        float value=dot(c,vec3(.2126,.7152,.0722));
        float low=1.-smoothstep(.035,.23,value);
        vec3 dim=mix(blue,amber,fire)+uEvening.z*copper;
        float trim=uEvening.z*(.13*low-.09)*(1.-fire);
        c*=1.-(dim+trim)*(1.-figure);
        c*=1.-figure*low*dot(uEvening,vec3(.22,.15,.09));
        c+=vec3(.0006,.001,.0014)*(uEvening.x+uEvening.y)*
           (1.-smoothstep(.002,.016,dot(c,vec3(.2126,.7152,.0722))));
      }
      ${fade}`);
  };
  camera.far = 700; for (const n of ['rock-a', 'rock-b', 'rubble']) tone(n, 'rock', 0.12); for (const n of ['well', 'bench', 'fence', 'planter-a', 'planter-b', 'signpost']) tone(n, 'wood');
  const magnets3 = makeMagnets(scene, shared), danger3 = makeDangers(scene, crowd, shared);
  W.mirror = (renderer, c) => W.canal.mesh.visible && W.canal.mirror(renderer, scene, c);
  const behindRoad = out => { const n = camera.near, f = camera.far, at = z => (f + n) / (f - n) - 2 * n * f / (f - n) / Math.max(1, camera.position.z - z), back = at(BACK), k = (at(ROAD) - back) / (at(FRONT) - back); out.set(k, back * (1 - k)); };
  // A wall with no walk on top gets a stage for its archers.
  const stages3 = crowd(() => model('scaffold'), 6);
  // The monster portals, by Astra
  const portals3 = crowd(() => {
    const g = new T.Group(), f = figure('portal'), wall = new T.Mesh(new T.CylinderGeometry(0.34, 0.34, 15, 14, 1, true), beam('#ff4f9a', {a: 0.34})), sheet = new T.Mesh(new T.PlaneGeometry(14, 9), beam('#ff4a8a', {a: 0.26, bands: 22, sheet: true})), h = halo(RIFT_LIGHT, 6);
    f.root.position.z = -1.7; wall.position.set(0, 7.5, 0); sheet.rotation.y = Math.PI / 2; sheet.position.set(0, 4.5, -2.5); h.position.set(-0.3, 1.9, -1); g.add(f.root, wall, sheet, h); g.userData = {f, h}; return g;
  }, 2);
  const golem = hand(halo, W.canal, camera), strike = impact(scene); scene.add(golem.root);
  let vane = null;
  const wayOut = makeExit(scene, beam, halo);
  return {
    boss(dt) {
      const b = boss, near = Math.abs(X(b.x) - focus.x) < 70; golem.root.visible = near && !gate?.open;
      if (near) { behindRoad(golem.behind.value); poseHand(golem, b); }
      strike(b, near ? b.struck : -1);
      storm.eye = camera.position.x;
      storm.tide = smooth(0, 1, b.tide);
      storm.bloom = smooth(0, 1, b.storm);
      wayOut(b, now);
    },
    dressed(slot, level) { if (slot.kind !== 'hall') return; vane = null; const name = `vane-${level}`; if (!have(name)) return; vane = model(name); vane.position.set(...M[name].pivot); slot.model.add(vane); },
    things(dt, now) {
      if (vane) vane.rotation.z = -now * 0.7; magnets3.update(magnets, focus.x, dt, now); danger3.update(awake() ? dangers().filter(d => seen((d.a + d.b) / 2, 40)) : []);
      stages3(town.walls.filter(w => w.hp > 0 && !STAGES[w.stage].top && w.age > 1 && seen(w.x)), (m, w) => m.position.set(X(w.x - 24), 0, -2.2));
    },
    rifts(open) { portals3(open, (m, r) => { const {f, h} = m.userData; m.position.set(X(r.x) + (r.hit > 0 ? Math.sin(now * 80) * 0.08 : 0), 0, 0); FILES.portal(f, o.still ? 0 : now); f.flash.w = r.hit > 0.15 ? 0.5 : 0; h.scale.setScalar(5 + Math.sin(now * 3) * 0.5); }); return true; },
    // Only the wall archer's dedicated crane shot is enlarged.
    arrow(m, a, put) { if (a.mode !== 'orbit') return false; put(m, a, 0, 2.2); m.userData.rim.visible = true; m.scale.setScalar(1.45); return true; },
    lit(one) { one(golem, 0, 10); },
    // On a wide screen the picture sits half a metre lower: less empty road below, more northern lights above.
    // At the way out it stays as close as on the road, where the shared view steps back for level 1's port: from there the end of the canal would show.
    near: () => ({x0: boss.x - 130, x1: boss.x + 130, y0: boss.y - (boss.phase === 3 ? 325 : 250), y1: GROUND_Y}), // on a phone: the hand with its bracelet
    view(at, eye) { const side = 1 - smooth(0, 1, eye.close), port = (eye.port || 0) * side; return {...at, dist: lerp(at.dist, Math.min(at.dist, 24), port), cy: at.cy - (camera.aspect < 1.6 ? 0 : 0.5) * (1 - eye.far) * side - port * 3.6}; },
    // Through the gate: a last look over the dark city in the morning
    leave(camera, t) { const k = smooth(1.2, 6.5, t), x = X(gate?.x ?? p.x) + 6; camera.fov = 46; camera.position.set(x - 14 + t * 0.35, lerp(4, 13, k), lerp(23, 20, k)); camera.lookAt(x - 7 + t * 0.2, lerp(5, 9, k), -30); camera.updateProjectionMatrix(); focus.set(x, 6, 0); screen.last.uniforms.white.value = 1 - smooth(1.2, 2.4, t); },
    sky(n, L) {
      // The fog also colours the far gears. Keep that layer dark crimson.
      const blood = shared.uBlood.value;
      // Three smoothly overlapping weights for the same shaders on
      // desktop and phone. The Hand and its dawn retain their own light.
      const shade = sky3.outside * smooth(.65, 1.24, L);
      const red = n.red || 0, night = smooth(1.49, 1.96, L);
      shared.uEvening.value.set(shade * (1 - red) * (1 - night), shade * (1 - red) * night, shade * red);
      scene.fog.color.r *= 1 + .68 * blood;
      scene.fog.color.g *= 1 - .32 * blood;
      scene.fog.color.b *= 1 + .39 * blood;
      // The great wheels stand at their full height at every hour. The sun passes behind them.
      W.wind(0);
      const x = focus.x; for (const k in CANAL) mixed(W.canal.uniforms[k].value, CANAL[k], L); scene.environmentIntensity = 0.8; scene.fog.near = KEYS.reduce((v, k) => lerp(v, MIST[k][0], weigh(k, x)), OPEN[0]); scene.fog.far = KEYS.reduce((v, k) => lerp(v, MIST[k][1], weigh(k, x)), OPEN[1]); },
    lamps(all) { W.canal.glow(all.slice(0, 8).map(l => ({x: l[0], y: l[1], z: l[2], colour: l[3], strength: l[4] * 0.9}))); },
    water(dt) { W.snap(o.fresh); W.wet(dt, focus.x); W.sway(shared.uTime.value); },
    sharp(level) { W.canal.setQuality(PHONE ? ['medium', 'low', 'low'][level] : ['high', 'medium', 'medium', 'low'][level]); },
    get golem() { return golem; }, 
  };
}
