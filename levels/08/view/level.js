// What only level 8 has in its picture: the floor of the sea and its canal, the shell buildings, springs and bubbles, the Old Nautilus and the giant bubble that carries the last part of its fight. All models are by Astra (deep/).
// core/view/view.js calls createLevel once and then these functions for every picture (see README.md).
import * as T from 'three';
import {mergeGeometries} from '../vendor/utils/BufferGeometryUtils.js';
import {X, Y, clamp01, lerp, smooth} from './kit.js';
import {PHONE} from './mat.js';
import {M, have, still as model, figure} from './models.js';
import {flat, prepare} from './flat.js';
import {file as foeFile} from './foes.js';
import {loadGlb} from './glb.js';
import {split} from './parts.js';
import {OPEN, MIST, KEYS, weigh} from './areas.js';
import {loadLand, LAND} from './world.js';
import {cutShell, prepareChange, changing, inFrame} from './change.js';
import {nautilus, poseNautilus} from './boss.js';
import {loadIsle, makeIsle, redZone} from './isle.js';
import {makeBubbles} from './bubbles.js';
import {openTitle as springTitle} from './spring-title.js';

/* ---------- the buildings. One house and one workshop serve several trades; the banner beside the door says which ---------- */
export const BUILT = ['hall', 'home-a', 'home-b', 'builder-hut', 'bowmaker', 'armourer', 'workshop', 'gate-wall', 'town-wall', 'archer-tower', 'lamp', 'ledge'];
export const INSIDE = true, PERCH = [-2.7, -2.7], rock = () => new T.Group(); // nobody throws rocks here
const HOUSE = {url: 'deep/house.glb', joints: false}, SHOP = {url: 'deep/workshop.glb', joints: false}, FILES = {'home-a-0': {...HOUSE, size: 0.68}, 'home-b-0': {...HOUSE, size: 0.76}, 'builder-hut-0': {...SHOP, size: 0.78}, 'bowmaker-0': {...SHOP, size: 0.84}, 'armourer-0': {...SHOP, size: 0.84}, 'workshop-0': {...SHOP, size: 0.88},
  'lamp-0': {url: 'deep/lamp.glb', joints: false}, portal: {url: 'deep/portal.glb'}, 'way-out': {url: 'deep/lift.glb'}, 'ledge-0': {url: 'deep/ledge-a.glb', joints: false}, 'ledge-3': {url: 'deep/ledge-b.glb', joints: false}, 'ledge-4': {url: 'deep/ledge-c.glb', joints: false},
  ...Object.fromEntries([0, 1, 2, 3].flatMap(i => [[`hall-${i}`, {url: `deep/hall-${i + 1}.glb`}], [`wall-${i}`, {url: `deep/wall-${i + 1}.glb`}], [`wall-${i}.1`, {url: `deep/wall-${i + 1}.1.glb`, joints: false}], [`archer-tower-${i}`, {url: `deep/tower-${i + 1}.glb`, joints: false, size: TOWER_SIZE}]]))};
const WALL_SIZE = [0.8, 0.9, 0.85, 0.8], piece = (name, solid) => { M[name] = {name, leaf: [], glass: [], joints: [], solid: [solid]}; };
const merge = list => mergeGeometries(list.map(g => { const q = new T.BufferGeometry(); for (const n of ['position', 'normal', 'color', '_kj']) q.setAttribute(n, g.attributes[n]); q.setIndex(g.index); return q; }));
async function loadTown() {
  await loadGlb(FILES); const lit = new Set();
  for (const n in FILES) if (n !== 'portal') for (const g of M[n].solid) { const c = g.attributes.color, k = g.attributes._kj; if (lit.has(c)) continue; lit.add(c); for (let i = 0; i < c.count; i++) if (k.getX(i) !== 13) c.setXYZ(i, c.getX(i) * 1.5, c.getY(i) * 1.5, c.getZ(i) * 1.5); } // a little lighter than Astra's studio picture: the trench is dim. 13: what shines
  const part = (name, joint, out) => { if (M[name].joints.some(j => j.name === joint)) split(name, joint, out, name); };
  for (let i = 0; i < 4; i++) {
    part(`hall-${i}`, 'vane', `vane-${i}`); for (const k of [0, 1, 2]) part(`wall-${i}`, `panel${k}`, `panel-${i}-${k}`);
    const w = WALL_SIZE[i], near = M[`wall-${i}`].solid[0], far = M[`wall-${i}.1`].solid[0], put = (g, x, y, z, at) => g.clone().scale(x, y, z).translate(0, 0, at);
    // Where the road goes through a wall: its thick part stands behind the road, the door swings across the road from it (view/gates.js) to a post on our side.
    piece(`gate-wall-${i}`, merge([put(near, w, w, w * 0.8, -2.75), put(far, w * 0.94, w * 0.94, w, -5.2), put(far, w * 0.94, w * 0.94, w, -7.9), put(M['lamp-0'].solid[0], 1.1, 1, 1.1, 1.62)]));
    piece(`town-wall-${i}`, put(far, 1.36, 0.68 + i * 0.06, 0.5, 0)); if (i > 1) M[`town-wall-${i}b`] = M[`town-wall-${i}`];
  }
}
export const first = () => Promise.all([loadLand(), loadTown()]);
export async function later() {
  const beasts = [...Object.keys(MOBS).map(foeFile), 'boss']; for (const n of beasts) await loadGlb({[n]: {url: `deep/${n}.glb`, kinds: {'polished shell': 'shell', 'violet shell': 'shell', pearl: 'shell'}}});
  for (const n of beasts) prepare(M[n]); cutShell(M.boss); await loadIsle(); return [];
}
// Things kept from the garden (wells, benches, rubble) take the colours of the sea floor; its ivy stays behind.
const TONE = {rock: [0.58, 0.52, 0.76], wood: [0.50, 0.34, 0.36]}, TONED = {rubble: ['rock', 0.12], well: ['wood', 0.25], bench: ['wood', 0.25], fence: ['wood', 0.25], 'planter-a': ['wood', 0.25], 'planter-b': ['wood', 0.25], signpost: ['wood', 0.25]};
function tone(name, [k, keep]) { const m = M[name]; if (!m) return; m.leaf = []; for (const g of m.solid) { const c = g.attributes.color, q = new Float32Array(c.count * 3); for (let i = 0; i < c.count; i++) { const v = [c.getX(i), c.getY(i), c.getZ(i)], l = v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11; for (let j = 0; j < 3; j++) q[i * 3 + j] = v[j] * keep + l * TONE[k][j] * (1 - keep) * 1.05; } g.setAttribute('color', new T.BufferAttribute(q, 3)); } }

const CANAL = {deep: ['#1a66a8', '#4a3f94', '#0c2250'], sky: ['#6fb4ea', '#a98ad0', '#2c549a'], tint: ['#e4faff', '#f0d8f4', '#9fc0f4']}; // the canal by day, dusk and night
const LOOSE = [[0, 0.8], [1, 0.3], [2, 0.55]]; // which plate of a wall falls off at which damage

// A spring: a ring of shells that opens before a bubble leaves. Inside the town the keepers lay planks over it.
const vents = [], spring = () => { const f = flat(figure('spring'), M.spring.solid), root = new T.Group(), cover = model('spring-cover'); root.add(f.root, cover); vents.push(f); return {root, open(k, shut) { cover.visible = !!shut; f.root.visible = !shut; f.J.lidL.rotation.z = 1.49 * k; f.J.lidR.rotation.z = -1.49 * k; }}; };
export const openTitle = o => springTitle({...o, spring3: spring});

export function createLevel(o) {
  const {scene, camera, renderer, screen, W, focus, land, crowd, halo, seen, behindRoad, quality3, sun, sky, sky3, mixed, shared} = o; for (const n in TONED) tone(n, TONED[n]);
  let hour = null, golem = null, isle3 = null, lift = null; const zone3 = redZone(scene), doors = [];

  /* ---------- springs, bubbles, portals, arrows in a bubble ---------- */
  const bubbles3 = makeBubbles(scene, {spring, uTime: shared.uTime});
  const curtain = (color, a, bands, sheet) => new T.ShaderMaterial({transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, uniforms: {uTime: shared.uTime, c: {value: new T.Color(color)}}, vertexShader: 'varying vec2 u;varying float e;void main(){u=uv;vec4 m=modelViewMatrix*vec4(position,1.);e=abs(dot(normalize(normalMatrix*normal),normalize(m.xyz)));gl_Position=projectionMatrix*m;}', fragmentShader: `uniform vec3 c;uniform float uTime;varying vec2 u;varying float e;void main(){float s=.75+.25*sin(u.y*${bands}.-uTime*3.);gl_FragColor=vec4(c*s*pow(max(0.,1.-u.y),1.4)*smoothstep(0.,.8,e)*${sheet ? 'smoothstep(0.,.45,u.x)*smoothstep(1.,.55,u.x)' : '1.'}*${a.toFixed(2)},1.);}`});
  const portals = crowd(() => {
    const g = new T.Group(), f = figure('portal'); f.axis = new T.Vector3(-0.766044, 0, 0.642788).normalize(); f.root.position.z = -1.7; f.root.scale.setScalar(1.08); const beam = new T.Mesh(new T.CylinderGeometry(0.34, 0.34, 15, 14, 1, true), curtain('#b04dff', 0.40, 14)), sheet = new T.Mesh(new T.PlaneGeometry(14, 9), curtain('#8a3cff', 0.30, 22, true)), h = halo('#a85cff', 6);
    beam.position.set(0, 7.5, 0); sheet.rotation.y = Math.PI / 2; sheet.position.set(0, 4.5, -2.5); h.position.set(-0.3, 1.9, -1); g.add(f.root, beam, sheet, h); g.userData = {f, h}; return g; }, 2);
  const FREED = new T.Color(2.6, 1.0, 0.25), trails = new WeakMap();

  /* ---------- the diving bell on its chain, the way to the next floor: it comes down when the arms let go, and lights up ---------- */
  function showLift(dt) {
    if (gate && !lift) { lift = figure('way-out'); lift.open = 0; lift.halo = halo('#ffd08a', 7); lift.halo.position.set(0, 2.2, 0.6); lift.root.add(lift.halo); scene.add(lift.root); } if (!lift) return;
    lift.root.visible = !!gate && seen(gate.x, 60); if (!gate) { lift.open = 0; return; }
    lift.open += ((gate.open ? 1 : 0) - lift.open) * (1 - Math.exp(-dt * 2.2)); const down = smooth(0, 1, (1.9 - boss.crumble) / 1.8); lift.root.position.set(X(gate.x), 11 * (1 - down) ** 2, -0.5); lift.root.rotation.z = (1 - down) * 0.12 * Math.sin(now * 3);
    for (const [n, e] of [['L', 1], ['R', -1]]) if (lift.J['door' + n]) lift.J['door' + n].rotation.y = e * 1.58 * smooth(0, 1, lift.open); lift.halo.visible = lift.open > 0.05; lift.halo.scale.setScalar(6 * lift.open);
  }
  return {
    view: inFrame,
    boss(dt) {
      const b = boss, near = seen(b.x, 60) || b.mode === 'rise' || b.mode === 'roar' && b.phase === 2; zone3(b.zone, dt, isle.on); showLift(dt);
      if (near && !isle3 && have('boss-3') && have('torn-island')) { isle3 = makeIsle({scene, W, land, vents:bubbles3.sets, actors:o.actors, camera, renderer, shared, halo, still: o.still, lights: o.lights, sun, sky, behindRoad, hour: () => hour, get golem() { return golem; }}); isle3.build(); renderer.compileAsync(isle3.root, camera, scene).catch(() => {}); }
      if (near && !golem && have('boss')) { golem = nautilus(); prepareChange(golem); golem.glow = halo('#ffb04a', 3.4); golem.glow.renderOrder = 8; scene.add(golem.root, golem.glow); } if (!golem) return; golem.root.visible = near;
      const morph = (near || golem.changing) && changing(golem, b, now, isle3?.bare);
      isle3?.poseBare(b, now, dt);
      if (near) {
        golem.lod(Math.min(1, quality3.coarse));
        if (!morph) poseNautilus(golem, b, now, dt);
        const shakes = b.onTop > TUNE.boss.topTime - 0.9 ? Math.sin(now * 60) * 0.1 : 0; golem.root.position.set(X(b.x) + golem.ahead + shakes, Y(b.y), b.mode === 'fallen' ? -1.2 : 0); behindRoad(golem.behind.value); golem.flash.w = b.flash > 0.12 ? 0.45 : 0;
        if (!morph) golem.hurt.value += (bossHurt() * 0.75 - golem.hurt.value) * (o.fresh ? 1 : 1 - Math.exp(-dt * 5));
        golem.glow.position.set(X(holeX()), Y(holeY()), 1.6); golem.glow.scale.setScalar((4.4 + Math.sin(now * 6) * 0.5) * golem.light); }
      golem.glow.visible = near && golem.open; // it shines only while it can be hurt
    },
    // The giant bubble: for one picture the trench is put aside and the arena drawn instead.
    staged(dt, now, actors) { const u = screen.last.uniforms; u.apart_.value.y *= 0.55; /* the sea is blue by itself */ if (state === 'ending' && ending < 1.2) u.white.value = clamp01(ending / 1.2); if (!isle3) return; isle3.stage(dt, land, actors, boss, now); if (state === 'play') u.white.value = Math.max(u.white.value, isle3.white); },
    unstage() { isle3?.unstage(); },
    rifts(list) { portals(list, (m, r) => { const {f, h} = m.userData; m.position.set(X(r.x) + (r.hit > 0 ? Math.sin(now * 80) * 0.08 : 0), 0, 0); f.J.swirl.quaternion.setFromAxisAngle(f.axis, o.still ? 0 : now * 1.6); f.J.core?.scale.setScalar(1.08 + 0.08 * Math.sin(now * 4)); f.flash.w = r.hit > 0.15 ? 0.5 : 0; h.scale.setScalar(5 + Math.sin(now * 3) * 0.5); }); return true; },
    // An arrow a bubble holds is drawn large with a bright edge; one that a bubble let go burns until it hits. All others look as in every level.
    arrow(m, a, put) {
      const kept = a.mode === 'bubble', freed = a.freed > 0 || a.fell, t = m.userData.t; let own = trails.get(m); if (!own) { own = {plain: t.material, freed: t.material.clone()}; own.freed.uniforms.c.value.copy(FREED); trails.set(m, own); } t.material = freed && !kept ? own.freed : own.plain; if (!kept && !freed) return false;
      m.userData.rim.visible = true; m.scale.setScalar(kept ? 1.55 : 1.3); if (kept) put(m, {x: a.x + Math.cos(a.a) * 4, y: a.y + Math.sin(a.a) * 4, a: a.a}, 0, 0); else put(m, a, a.mode === 'stuck' && a.rests ? 0.1 : 0, a.mode === 'stuck' ? 0 : 4); return true;
    },
    // The plates of a wall come off one after the other as it is hit; the vane of the town hall looks for the current.
    dressed(slot, level) {
      const i = doors.findIndex(d => d.slot === slot); if (i >= 0) doors.splice(i, 1);
      if (slot.gate && M[`wall-${level}`]) doors.push({slot, plates: LOOSE.filter(([k]) => M[`panel-${level}-${k}`]).map(([k, limit]) => { const n = `panel-${level}-${k}`, m = model(n), w = WALL_SIZE[level], at = M[n].pivot; m.position.set(at[0] * w, at[1] * w, at[2] * w * 0.8 - 2.75); m.scale.set(w, w, w * 0.8); slot.model.add(m); return {m, k, limit, y: at[1] * w, t: 0}; })});
      if (slot.kind === 'hall' && M[`vane-${level}`]) { const vane = model(`vane-${level}`); vane.position.set(...M[`vane-${level}`].pivot); slot.model.add(vane); doors.push({slot, vane, plates: []}); }
    },
    things(dt, now) {
      bubbles3.update(springs, bubbles, focus.x, dt, now, clamp01(clock.light - 1), renderer.domElement.height);
      for (const {slot, vane, plates} of doors) { if (vane) vane.rotation.y = 0.5 + 0.5 * Math.sin(now * 0.31) + 0.16 * Math.sin(now * 1.3); const w = slot.wall, hurt = w ? 1 - w.hp / w.max : 0;
        for (const q of plates) { q.t = hurt < q.limit ? 0 : q.t + dt; const turn = Math.min(1, (q.t / 0.55) ** 2), drop = Math.max(0, q.t - 0.55); q.m.rotation.set(q.k < 2 ? turn * 0.94 : 0, 0, q.k < 2 ? 0 : turn * -0.76); q.m.position.y = q.y - drop * drop * 14; q.m.visible = drop < 0.8; } }
    },
    glow(add) { const dark = clamp01(clock.light * 0.6 - 0.2); if (boss.mode !== 'fallen' && awake() && boss.shut <= 0) add(holeX(), Y(holeY()), 2.4, '#ffa040', 1.5); for (const g of springs) if (g.open > 0.05 && !g.shut) add(g.x, 0.9, 0.5, '#36cfff', g.open * (0.35 + dark * 0.6), 6); },
    lamps(all, L) { for (const k in CANAL) mixed(W.canal.uniforms[k].value, CANAL[k], L); W.canal.glow(all.slice(0, 8).map(l => ({x: l[0], y: l[1], z: l[2], colour: l[3], strength: l[4] * 0.9}))); },
    sky(n, L) {
      hour = n; let [near, far] = OPEN; for (const k of KEYS) { const m = weigh(k, focus.x); near = lerp(near, MIST[k][0], m); far = lerp(far, MIST[k][1], m); } scene.fog.near = near; scene.fog.far = far;
      const H = W.hall; H.haze.value.copy(n.fog); H.top.value.copy(sky3.u.mid.value); H.sun.value.copy(n.light); H.sunCol.value.copy(n.sun).multiplyScalar(0.4 + 0.12 * n.strength); H.follow(camera, clamp01((focus.x - LAND.from) / (LAND.to - LAND.from))); W.air(focus.x, n.light, clamp01(n.strength / 4.8) * (1 - clamp01(L - 1) * 0.6));
    },
    lit(one) { one(golem, 4, 9); for (const f of vents) one(f, 0.1, 1); },
    water(dt) { W.wet(dt, focus.x); },
    sharp(level) { W.canal.setQuality(PHONE ? 'low' : ['high', 'medium', 'medium', 'low'][level]); },
    // The bell goes up: a last look over the sea floor from above.
    leave(camera, t) { const k = smooth(1.2, 6.5, t), x = X(gate?.x ?? p.x) + 6; camera.fov = 46; camera.position.set(x - 14 + t * 0.35, lerp(4, 13, k), lerp(23, 20, k)); camera.lookAt(x - 7 + t * 0.2, lerp(5, 12, k), -30); camera.updateProjectionMatrix(); focus.set(x, 6, 0); screen.last.uniforms.white.value = 1 - smooth(1.2, 2.4, t); },
    get golem() { return golem; }, get isle() { return isle3; },
  };
}
