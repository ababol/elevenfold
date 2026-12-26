// What only level 9 has in its picture: Astra's Aurora Works (land, town, monsters), the magnets, the Pruning Hand with its Black Tide and Iron Bloom, the red marks on the road, the sky, and the way out into the morning.
// core/view/view.js calls createLevel once and then these functions for every picture (see README.md).
import * as T from 'three';
import {mergeGeometries} from '../vendor/utils/BufferGeometryUtils.js';
import {S, X, Y, rnd, lerp, clamp01, smooth} from './kit.js';
import {KINDS, PHONE, shared} from './mat.js';
import {M, have, still as model, figure} from './models.js';
import {MIST, OPEN, KEYS, morning, storm, weigh} from './areas.js';
import {loadLand} from './world.js';
import {loadGlb} from './glb.js';
import {FILES, pair} from './art.js';
import {split} from './parts.js';
import {hand, poseHand} from './hand.js';
import {makeMagnets} from './magnets.js';
import {makeStorm} from './storm.js';
import {makeWild} from './tide.js';
import {makeDangers} from './danger.js';
import './aurora-doors.js';
export {makeSky} from './aurora-sky.js';
export {openTitle} from './aurora-title.js';

/* ---------- loading ---------- */
export const BUILT = ['hall', 'gate-wall', 'town-wall', 'archer-tower', 'home-a', 'home-b', 'builder-hut', 'bowmaker', 'armourer', 'workshop', 'lamp', 'ledge']; // all of the town is Astra's; there is no long wall behind it
export const INSIDE = true, PERCH = [-2.7, -2.7], APART = 0.55; // APART: how much the picture steps back behind the road; it is dark here already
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
  }
}
export async function first() {
  await Promise.all([loadLand(), loadTown(), loadGlb(FILES.things)]);
  for (const l of RUINS) { const m = M['ledge-' + l.art]; if (!m.raised) { m.raised = true; for (const g of m.solid) { g.translate(0, Y(l.y), 0); g.computeBoundingBox(); g.computeBoundingSphere(); } } } // each kind has one height in the rules
}
export async function later() {
  await Promise.all(Object.entries(FILES.foes).map(([n, o]) => loadGlb({[n]: o}).catch(e => console.info('no model yet', n, e)))); pair(M);
  return Object.keys(M).filter(n => /^(foe-|hand$|arm$|tide-coat$|iron-bloom$)/.test(n)); // these get the drawn look
}
// Things kept from the garden floor (rocks, wells, benches) take the colours of this place; the garden's ivy stays behind.
const TONE = {rock: [0.42, 0.50, 0.52], wood: [0.62, 0.46, 0.30]};
function tone(name, k, keep = 0.25) { const m = M[name]; if (!m || m.toned) return; m.toned = true; m.leaf = []; for (const g of m.solid) { const c = g.attributes.color, q = new Float32Array(c.count * 3); for (let i = 0; i < c.count; i++) { const v = [c.getX(i), c.getY(i), c.getZ(i)], l = v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11; for (let j = 0; j < 3; j++) q[i * 3 + j] = v[j] * keep + l * TONE[k][j] * (1 - keep) * 1.05; } g.setAttribute('color', new T.BufferAttribute(q, 3)); } }

export const LAMPS = 1; // the most lamps of its own that shine at once (view/own-lamps.js)
export const RIFT_LIGHT = '#ff5aa8'; // the light of the monster portals
// Outside the town the road is a narrow rim: nobody walks behind it, except at the camp.
export const depth = (x, z) => x > edge(1) && !(x > 1080 && x < 1400) ? Math.max(-1.3, z) : z;

const CANAL = {deep: ['#050b12', '#0b0914', '#03070f'], sky: ['#1b5a66', '#3c356c', '#163a58'], tint: ['#b4dcea', '#c8b8ea', '#a4c4e4']}; // the ink by day, dusk and night
// Whatever is on the road stays visible in front of the boss, which is deeper than others: see behindRoad in view/view.js
const FRONT = 5, BACK = -5.5, ROAD = -0.3;

const LIGHTEN = {blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor}; // adds light without touching alpha, which holds the outline strength
// A sheet or pillar of light with bands that rise in it
const beam = (color, {a = 1, bands = 14, sheet = false} = {}) => new T.ShaderMaterial({transparent: true, depthWrite: false, ...LIGHTEN, side: T.DoubleSide, uniforms: {uTime: shared.uTime, c: {value: new T.Color(color)}, a: {value: a}}, vertexShader: 'varying vec2 u;varying float e;void main(){u=uv;vec4 m=modelViewMatrix*vec4(position,1.);e=abs(dot(normalize(normalMatrix*normal),normalize(m.xyz)));gl_Position=projectionMatrix*m;}', fragmentShader: `uniform vec3 c;uniform float uTime,a;varying vec2 u;varying float e;void main(){float s=.75+.25*sin(u.y*${bands}.-uTime*3.);gl_FragColor=vec4(c*s*pow(max(0.,1.-u.y),1.4)*smoothstep(0.,.8,e)*${sheet ? 'smoothstep(0.,.45,u.x)*smoothstep(1.,.55,u.x)' : '1.'}*a,1.);}`});

export function createLevel(o) {
  const {scene, camera, screen, W, focus, crowd, halo, seen, sky3, mixed} = o;
  camera.far = 700; for (const n of ['rock-a', 'rock-b', 'rubble']) tone(n, 'rock', 0.12); for (const n of ['well', 'bench', 'fence', 'planter-a', 'planter-b', 'signpost']) tone(n, 'wood');
  const storm3 = makeStorm(scene, W, sky3), magnets3 = makeMagnets(scene, shared), wild3 = makeWild(scene, crowd, storm3, W.marks), danger3 = makeDangers(scene, crowd, shared), HIDE = new T.Vector2(1, 0);
  W.mirror = (renderer, c) => W.canal.mesh.visible && W.canal.mirror(renderer, scene, c);
  const behindRoad = out => { const n = camera.near, f = camera.far, at = z => (f + n) / (f - n) - 2 * n * f / (f - n) / Math.max(1, camera.position.z - z), back = at(BACK), k = (at(ROAD) - back) / (at(FRONT) - back); out.set(k, back * (1 - k)); };
  // A wall with no walk on top gets a stage for its archers.
  const stages3 = crowd(() => model('scaffold'), 6);
  // The blow that runs along the road, the rolling gears of the hand, and its shears that strike from above
  const rolling = () => { // dark iron with crimson teeth, or they are lost on the brass road
    const iron = new T.Color('#1c2230'), red = new T.Color('#e02038'), shine = KINDS.findIndex(k => k[0] === 'enamel');
    return {...M.cog, name: 'hand-cog', solid: M.cog.solid.map(g => { const q = g.clone(), c = q.attributes.color, k = q.attributes._kj, at = q.attributes.position; for (let i = 0; i < c.count; i++) { const far = Math.hypot(at.getX(i), at.getY(i)) > 0.8, t = far ? red : iron; c.setXYZ(i, t.r, t.g, t.b); if (far) k.setX(i, shine); } return q; })};
  };
  const blow3 = crowd(() => { const m = new T.Mesh(new T.PlaneGeometry(1.5, 1.1), new T.ShaderMaterial({transparent: true, depthWrite: false, ...LIGHTEN, side: T.DoubleSide, uniforms: {uTime: shared.uTime}, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float uTime;varying vec2 u;void main(){float h=.92*pow(u.x,1.6)*(1.-smoothstep(.86,1.,u.x)),d=u.y-h;float a=smoothstep(.0,-.05,d)*(.35+.65*exp(d*7.))*smoothstep(0.,.5,u.x);gl_FragColor=vec4(mix(vec3(1.9,.35,.35),vec3(2.2,1.5,.7),exp(d*16.))*a,1.);}'})); m.position.y = 0.55; const g = new T.Group(); g.add(m); return g; }, 10);
  const cogs3 = crowd(() => { M['hand-cog'] ||= rolling(); return model('hand-cog'); }, 8);
  const shear3 = crowd(() => { const g = new T.Group(), one = (pts, c) => { const s = new T.Shape(); pts.forEach((q, i) => i ? s.lineTo(...q) : s.moveTo(...q)); const m = new T.Mesh(new T.ExtrudeGeometry(s, {depth: 0.16, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1}), new T.MeshStandardMaterial({color: c, roughness: 0.4, metalness: 0.2, emissive: c, emissiveIntensity: 0.25})); m.castShadow = true; g.add(m); return m; }; const a = [[0, 0], [0.42, 1.1], [0.36, 2.3], [0.08, 2.6], [0.1, 1.3]]; one(a, '#e2182c'); one(a.map(([x, y]) => [-x, y]), '#e2182c'); one(a.map(([x, y]) => [x * 1.25 + 0.05, y + 0.12]), '#20343c').position.z = -0.12; one(a.map(([x, y]) => [-x * 1.25 - 0.05, y + 0.12]), '#20343c').position.z = -0.12; return g; }, 8);
  function blows() {
    blow3(waves.filter(w => !w.cog && !w.crest && seen(w.x)), (m, w) => { m.position.set(X(w.x) - w.d * 0.45, 0, 0); m.scale.x = w.d; }); cogs3(waves.filter(w => w.cog && seen(w.x)), (m, w) => { m.scale.setScalar(0.6); m.position.set(X(w.x), 0.62, 0.1); m.rotation.z = -(w.x - w.from) * S / 0.6; });
    shear3(snips.filter(s => !s.light && seen(s.x)), (m, s) => { const k = clamp01(1 - s.t / 0.16); m.position.set(X(s.x), 9 * (1 - k * k) + (s.t > 0.16 ? 4 * clamp01((s.t - 0.16) / 0.4) : 0), 0); });
  }
  // The monster portals, by Astra
  const portals3 = crowd(() => {
    const g = new T.Group(), f = figure('portal'), wall = new T.Mesh(new T.CylinderGeometry(0.34, 0.34, 15, 14, 1, true), beam('#ff4f9a', {a: 0.34})), sheet = new T.Mesh(new T.PlaneGeometry(14, 9), beam('#ff4a8a', {a: 0.26, bands: 22, sheet: true})), h = halo(RIFT_LIGHT, 6);
    f.root.position.z = -1.7; wall.position.set(0, 7.5, 0); sheet.rotation.y = Math.PI / 2; sheet.position.set(0, 4.5, -2.5); h.position.set(-0.3, 1.9, -1); g.add(f.root, wall, sheet, h); g.userData = {f, h}; return g;
  }, 2);
  let golem = null, door3 = null, vane = null, charged = null;
  // The last gate: rises when the hand has fallen, light fills it when all is still
  function wayOut(b, now, dt) {
    if (gate && !door3 && have('way-out')) {
      split('way-out', 'wheel', 'way-out-wheel', 'way-out'); const light = new T.Mesh(new T.PlaneGeometry(2.6, 5.4), beam('#ffd9a0', {sheet: true, bands: 9}));
      door3 = {root: model('way-out'), wheel: model('way-out-wheel'), open: 0, halo: halo('#ffd59a', 11), light}; door3.wheel.position.set(...M['way-out-wheel'].pivot); door3.halo.position.set(0, 3.1, 0.3); light.position.set(0, 3.05, -0.35); door3.root.add(door3.wheel, door3.halo, light); scene.add(door3.root);
    }
    if (door3) { door3.wheel.rotation.z = now * 0.15; door3.root.visible = !!gate && seen(gate.x, 60); if (!gate) door3.open = 0; else { door3.open += ((gate.open ? 1 : 0) - door3.open) * (1 - Math.exp(-dt * 1.6)); door3.root.position.set(X(gate.x), -9 * (1 - smooth(0, 1, clamp01((b.fell - b.crumble) / 2.2))) + 0.2, -13.4); door3.halo.visible = door3.light.visible = door3.open > 0.03; door3.light.material.uniforms.a.value = 1.1 * door3.open; door3.halo.scale.setScalar(11 * door3.open + 0.01); } }
    morning.k += ((gate?.open ? 1 : 0) - morning.k) * (gate ? 1 - Math.exp(-dt * 0.55) : 1); if (morning.k < 0.001) morning.k = 0;
  }
  return {
    boss(dt) {
      const b = boss, near = Math.abs(X(b.x) - focus.x) < 70; if (near && !golem && have('hand') && have('arm')) { golem = hand(); scene.add(golem.root); } if (golem) golem.root.visible = near;
      if (near && golem) { golem.flash.w = b.flash > 0 ? 0.55 : 0; golem.hurt.value += (bossHurt() * 0.85 - golem.hurt.value) * (1 - Math.exp(-dt * 5)); if (b.mode === 'fallen') golem.behind.value.set(1, 0); else behindRoad(golem.behind.value); poseHand(golem, b, now, dt); }
      behindRoad(HIDE); if (b.mode === 'fallen') HIDE.set(1, 0); storm.eye = camera.position.x; wild3.update(near ? dt : 0, now, golem, HIDE); storm3.update(dt, now, [X(b.x), Math.max(4.6, (b.hover + b.lift) * S), 0]);
      wayOut(b, now, dt);
    },
    dressed(slot, level) { if (slot.kind !== 'hall') return; vane = null; const name = `vane-${level}`; if (!have(name)) return; vane = model(name); vane.position.set(...M[name].pivot); slot.model.add(vane); },
    things(dt, now) {
      if (vane) vane.rotation.z = -now * 0.7; magnets3.update(magnets, focus.x, dt, now); blows(); danger3.update(awake() ? dangers().filter(d => seen((d.a + d.b) / 2, 40)) : []);
      stages3(town.walls.filter(w => w.hp > 0 && !STAGES[w.stage].top && w.age > 1 && seen(w.x)), (m, w) => m.position.set(X(w.x - 24), 0, -2.2));
    },
    rifts(open) { portals3(open, (m, r) => { const {f, h} = m.userData; m.position.set(X(r.x) + (r.hit > 0 ? Math.sin(now * 80) * 0.08 : 0), 0, 0); FILES.portal(f, o.still ? 0 : now); f.flash.w = r.hit > 0.15 ? 0.5 : 0; h.scale.setScalar(5 + Math.sin(now * 3) * 0.5); }); return true; },
    // An arrow that circles in a magnet's field is charged: a blue trail, and a line round it.
    arrow(m, a, put) {
      const {t, rim} = m.userData, hot = a.mode === 'orbit' && !a.jam; m.userData.plain ||= t.material; if (!charged) { charged = t.material.clone(); charged.uniforms.c.value.set('#38dcff'); } t.material = hot ? charged : m.userData.plain;
      if (hot) { put(m, a, 0, 2.2); rim.visible = true; m.scale.setScalar(1.35); } return hot;
    },
    glow(add) { for (const g of magnets) { add(g.x, 2, 0.7, '#38c8ff', (1 - g.away) * (0.42 + 0.3 * (g.call > 0)), 8); if (g.jam) add(gearsOf(g), 1.6, 0.8, '#8ff0ff', 0.4, 6); } },
    lit(one) { one(golem, 0); one(wild3.bloom, 0, 8); one(wild3.coat, 4, 8); },
    // On a wide screen the picture sits half a metre lower: less empty road below, more northern lights above.
    // At the way out it stays as close as on the road, where the shared view steps back for level 1's port: from there the end of the canal would show.
    view(at, eye) { const side = 1 - smooth(0, 1, eye.close), port = (eye.port || 0) * side; return {...at, dist: lerp(at.dist, Math.min(at.dist, 24), port), cy: at.cy - (camera.aspect < 1.6 ? 0 : 0.5) * (1 - eye.far) * side - port * 3.6}; },
    // Through the gate: a last look over the dark city in the morning
    leave(camera, t) { const k = smooth(1.2, 6.5, t), x = X(gate?.x ?? p.x) + 6; camera.fov = 46; camera.position.set(x - 14 + t * 0.35, lerp(4, 13, k), lerp(23, 20, k)); camera.lookAt(x - 7 + t * 0.2, lerp(5, 9, k), -30); camera.updateProjectionMatrix(); focus.set(x, 6, 0); screen.last.uniforms.white.value = 1 - smooth(1.2, 2.4, t); },
    sky(n, L) { const x = focus.x; for (const k in CANAL) mixed(W.canal.uniforms[k].value, CANAL[k], L); scene.environmentIntensity = 0.8; scene.fog.near = KEYS.reduce((v, k) => lerp(v, MIST[k][0], weigh(k, x)), OPEN[0]); scene.fog.far = KEYS.reduce((v, k) => lerp(v, MIST[k][1], weigh(k, x)), OPEN[1]); },
    lamps(all) { W.canal.glow(all.slice(0, 8).map(l => ({x: l[0], y: l[1], z: l[2], colour: l[3], strength: l[4] * 0.9}))); },
    water(dt) { W.snap(o.fresh); W.wet(dt, focus.x); W.sway(shared.uTime.value); },
    sharp(level) { W.canal.setQuality(PHONE ? ['medium', 'low', 'low'][level] : ['high', 'medium', 'medium', 'low'][level]); },
    get golem() { return golem; }, get wild() { return wild3; },
  };
}
