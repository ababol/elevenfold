// What only level 7 has in its picture: its land, buildings and monsters (Astra's single models), the twin hoops, the Fossil Eater, and the canyon that hangs upside down over the road in its last part.
// core/view/view.js calls createLevel once and then these functions for every picture (see README.md).
import * as T from 'three';
import {S, X, Y, clamp01, lerp, smooth} from './kit.js';
import {M, have, figure, still as model} from './models.js';
import {loadGlb} from './glb.js';
import {loadLand, LAND} from './world.js';
import {loadBase, loadToned} from './base.js';
import {KEYS, MIST, OPEN, weigh} from './areas.js';
import {file as foeFile} from './foes.js';
import {arrow} from './arrow.js';
import {eater, poseEater, poseWater, loadEater, openWay} from './boss.js';
import {makeHoops} from './hoops.js';
import {loadPhases, makePhases, over} from './phases.js';
import {makeTwin} from './twin.js';

export {BUILT} from './base.js';
export {openTitle} from './hoop-title.js';
const base = Promise.all([loadLand(), loadBase()]); base.catch(() => {}); await loadToned(); // the toned things must be there before core loads its own of the same names
export const first = () => base, later = async () => { const names = Object.keys(MOBS).map(foeFile); for (const n of names) await loadGlb({[n]: {url: `canyon/${n}.glb`, kinds: {'*': 'enamel'}}}); await loadEater(); await loadPhases(); return names; };
export const INSIDE = true, PERCH = [-2.7, -2.7];
export const mood = (m, x) => { m.deep *= smooth(X(edge(1)) - 2, X(edge(1)) + 9, x); }; // no deep canyon inside the town
export const rock = () => model('boss-rock');
export const RIFT_LIGHT = '#ff7a30';
const CANAL = {deep: ['#a02c3a', '#7e2440', '#2c1030'], sky: ['#cf8f8a', '#d98a6a', '#4a3a66'], tint: ['#ffc0b0', '#ffae8c', '#a98fc8']}; // the water by day, dusk and night

export function createLevel(o) {
  const {scene, camera, screen, W, focus, shared, crowd, halo, seen, behindRoad, quality3, mixed} = o;
  W.mirror = (r, c) => W.canal.mesh.visible && W.canal.mirror(r, scene, c);
  scene.traverse(q => { if (q.isMesh && /^ledge-/.test(q.parent?.userData.model)) q.material = W.rock; });
  const showHoops = makeHoops(scene, shared.uTime), phases = makePhases(scene, shared, crowd, makeHoops), twin = makeTwin(scene), V = new T.Vector3(); let golem = null, gate3 = null, vane = null;
  // A few of the same thing in the canyon overhead
  const upper = (make, max) => { const all = []; return (list, put) => { let n = 0; for (const e of over.visible ? list : []) { if (n >= max) break; const m = all[n] ||= (() => { const m = make(); over.add(m); return m; })(); m.visible = true; put(m, e, X(e.x) - over.position.x); n++; } for (; n < all.length; n++) all[n].visible = false; }; };
  // A wave of bones that rolls over the road
  const tooth = new T.ConeGeometry(0.13, 0.62, 4), ivory = new T.MeshStandardMaterial({color: '#e8cfa0', roughness: 0.7, flatShading: true}), crest = () => { const g = new T.Group(); for (let i = 0; i < 5; i++) { const m = new T.Mesh(tooth, ivory); m.castShadow = true; g.add(m); } return g; };
  const roll = (m, w, x, now) => { m.position.set(x, 0, 0); m.scale.set(w.d, 0.9 + Math.sin(now * 30) * 0.12, 1); m.children.forEach((q, i) => { const a = -now * 13 + i * 1.26; q.position.set(Math.cos(a) * 0.55, 0.5 + Math.sin(a) * 0.45, -1.2 + i * 0.6); q.rotation.set(0.3 * i, 0, a); }); };
  const flight = () => { const g = new T.Group(), m = arrow(0xff5a3c).children[0], t = new T.Mesh(new T.PlaneGeometry(1, 0.22).translate(-0.5, 0, 0), new T.MeshBasicMaterial({color: '#ff8a5c', transparent: true, opacity: 0.35, depthWrite: false, side: T.DoubleSide})); m.scale.set(1.25, 1.25, 1.1); m.rotation.y = Math.PI / 2; m.position.x = -1.1; t.position.x = -0.5; g.add(m, t); g.scale.setScalar(1.35); return g; };
  const ring = () => { const m = new T.Mesh(new T.RingGeometry(0.55, 0.8, 28), new T.MeshBasicMaterial({color: new T.Color(2, 0.15, 0.4), transparent: true, opacity: 0.8, depthWrite: false, side: T.DoubleSide})); m.rotation.x = -Math.PI / 2; m.position.y = 0.05; return m; };
  // A monster portal: a ring that turns, and a curtain of light across the road
  const curtain = (colour, bright, bands, sides = '1.') => new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, side: T.DoubleSide, uniforms: {uTime: shared.uTime, c: {value: new T.Color(colour)}},
    vertexShader: 'varying vec2 u;varying float e;void main(){u=uv;vec4 m=modelViewMatrix*vec4(position,1.);e=abs(dot(normalize(normalMatrix*normal),normalize(m.xyz)));gl_Position=projectionMatrix*m;}', fragmentShader: `uniform vec3 c;uniform float uTime;varying vec2 u;varying float e;void main(){float s=.75+.25*sin(u.y*${bands}.-uTime*3.);gl_FragColor=vec4(c*s*pow(max(0.,1.-u.y),1.4)*smoothstep(0.,.8,e)*${sides}*${bright},1.);}`});
  const portals = crowd(() => {
    const g = new T.Group(), f = figure('portal'); f.axis = new T.Vector3(-0.795602, 0, 0.60582).normalize(); f.root.position.z = -1.7; f.root.scale.setScalar(1.08);
    const wall = new T.Mesh(new T.CylinderGeometry(0.34, 0.34, 15, 14, 1, true), curtain('#ff7a30', 0.34, 14)), sheet = new T.Mesh(new T.PlaneGeometry(14, 9), curtain('#ff6a2a', 0.26, 22, 'smoothstep(0.,.45,u.x)*smoothstep(1.,.55,u.x)')), h = halo(RIFT_LIGHT, 6);
    wall.position.y = 7.5; sheet.rotation.y = Math.PI / 2; sheet.position.set(0, 4.5, -2.5); h.position.set(-0.3, 1.9, -1); g.add(f.root, wall, sheet, h); g.userData = {f, h}; return g;
  }, 2);
  const waves3 = crowd(crest, 10), wavesUp = upper(crest, 6), rocksUp = upper(rock, 8), ringsUp = upper(ring, 8), arrowsUp = upper(flight, 24);
  return {
    boss(dt) {
      phases.show(boss, dt, now, camera.position, clock.light > 1 ? 1 : 0); if (!golem?.root.visible || !boss.act) phases.hide();
      const b = boss, near = seen(b.x, 75) && !(b.mode === 'fallen' && !b.crumble); if (near && !golem && have('boss')) { golem = eater(); golem.glow = halo('#ffb52e', 3); scene.add(golem.root, golem.glow); } if (golem) golem.root.visible = golem.glow.visible = near;
      if (near && golem) {
        golem.lod(Math.min(1, quality3.coarse)); const wet = b.act && phases.serpent(golem, b, now, dt); if (wet) poseWater(golem, b, wet, dt); else { phases.hide(); if (b.act && b.mode !== 'fallen') golem.root.visible = false; else poseEater(golem, b, now, dt); }
        behindRoad(golem.behind.value); golem.flash.w = b.flash > 0 ? 0.5 : 0; const hurt = bossHurt() * 0.8; golem.hurt.value = o.fresh ? hurt : golem.hurt.value + (hurt - golem.hurt.value) * (1 - Math.exp(-dt * 5));
        golem.glow.visible = eyeOpen(); golem.glow.scale.setScalar(3 + Math.sin(now * 11) * 0.4); golem.eye.getWorldPosition(golem.glow.position); golem.glow.position.z += 0.5; // the eye shines only while it can be hurt
      }
      // Its body lies up to the cave door in the cliff: the way to the next floor. The door opens when the dust has settled
      if (gate && !gate3 && have('way-out')) { gate3 = figure('way-out'); gate3.open = 0; gate3.halo = halo('#ffd9a0', 5); gate3.halo.position.set(9.9, 6, -1); gate3.root.add(gate3.halo); scene.add(gate3.root); }
      if (gate3) { gate3.root.visible = !!gate && seen(gate.x, 60); if (!gate) gate3.open = 0; else { gate3.open += ((gate.open ? 1 : 0) - gate3.open) * (1 - Math.exp(-dt * 2.2)); const up = clamp01((1.6 - b.crumble) / 1.5); gate3.root.position.set(X(gate.foot) + (up < 1 ? Math.sin(now * 55) * 0.05 : 0), -9 * (1 - up) ** 2, 0); openWay(gate3, smooth(0, 1, gate3.open)); gate3.halo.visible = gate3.open > 0.05; gate3.halo.scale.setScalar(5 * gate3.open); } }
    },
    things(dt, now) {
      showHoops(hoops, focus.x, 52, camera.position); const cx = over.position.x, ring = over.visible && hoops.find(h => h.i === 90);
      phases.upper(ring ? [ring.above ||= {i: 90, full: 1, boss: true, lo: {...ring.lo, x: ring.lo.x - boss.cx}, hi: {...ring.hi, x: ring.hi.x - boss.cx}}] : [], 0, 60, V.copy(camera.position).setX(camera.position.x - cx));
      waves3(waves.filter(w => w.own && !w.up && seen(w.x)), (m, w) => roll(m, w, X(w.x), now)); wavesUp(waves.filter(w => w.up), (m, w, x) => roll(m, w, x, now));
      const stones = rocks.filter(r => r.up); rocksUp(stones, (m, r, x) => { m.position.set(x, Y(r.y), 0); m.rotation.set(now * 5, now * 3, 0); }); ringsUp(stones, (m, r) => { m.position.x = X(r.goal) - cx; m.scale.setScalar(1 + Math.sin(now * 12) * 0.12); });
      arrowsUp(arrows.filter(a => seen(a.x)), (m, a, x) => { const trail = a.mode === 'fly' || a.mode === 'home' ? Math.min(2.6, a.age * 26) : 0; m.position.set(x, Y(a.y), 0); m.rotation.z = -a.a; m.children[1].visible = trail > 0; m.children[1].scale.x = trail || 1; });
      if (vane) vane.rotation.z = -now * 0.7;
    },
    rifts(open) { portals(open, (m, r) => { const {f, h} = m.userData; m.position.set(X(r.x) + (r.hit > 0 ? Math.sin(now * 80) * 0.08 : 0), 0, 0); f.J.swirl.quaternion.setFromAxisAngle(f.axis, now * 1.6); f.flash.w = r.hit > 0.15 ? 0.5 : 0; h.scale.setScalar(5 + Math.sin(now * 3) * 0.5); }); return true; },
    // The vane on the hall turns in the wind.
    dressed(slot, level) { if (slot.kind !== 'hall') return; vane = null; const name = `vane-${level}`; if (!have(name)) return; vane = model(name); vane.position.set(...M[name].pivot); slot.model.add(vane); },
    end(dt, now, hero) { twin.show(hero.root, over.visible ? over.position.y : 0); },
    lit(one) { one(golem, 5, 9); },
    glow(add) {
      if (eyeOpen()) add(eyeAt().x, Y(eyeAt().y), 1, '#ffb52e', 1.1); for (const h of hoops) for (const q of [h.lo, h.hi]) if (q.wave > 0) add(q.x, Y(q.y), 0.6, '#7fe6ee', q.wave * 1.4, 7);
    },
    // Both giant hoops in the picture, or both roads.
    view(at, eye, dt, snap) {
      const act = boss.act && boss.mode !== 'fallen' && Math.abs(boss.cx - p.x) < 460 ? boss.act : 0, ease = snap ? 1 : 1 - Math.exp(-dt * 1.4); eye.two = lerp(eye.two ?? 0, act === 2 ? 1 : 0, ease); eye.twin = lerp(eye.twin ?? 0, act === 3 ? 1 : 0, ease);
      return {cx: at.cx, cy: at.cy + eye.twin * 2.4, high: at.high * (1 - eye.twin), dist: lerp(lerp(at.dist, 31, eye.two), 40.5, eye.twin)};
    },
    // Up the ramp: a last look over the canyon from above.
    leave(camera, t) { const k = smooth(1.2, 6.5, t), x = X(gate?.x ?? p.x) + 6; camera.fov = 46; camera.position.set(x - 14 + t * 0.35, lerp(4, 13, k), lerp(23, 20, k)); camera.lookAt(x - 7 + t * 0.2, lerp(5, 12, k), -30); camera.updateProjectionMatrix(); focus.set(x, 6, 0); screen.last.uniforms.white.value = 1 - smooth(1.2, 2.4, t); },
    sky(n, L) {
      const H = W.hall; H.haze.value.copy(n.fog); H.top.value.copy(o.sky3.u.mid.value); H.sun.value.copy(n.light); H.sunCol.value.copy(n.sun).multiplyScalar(0.4 + 0.12 * n.strength); H.follow(camera, clamp01((focus.x - LAND.from) / (LAND.to - LAND.from))); W.air(focus.x, n.light, clamp01(n.strength / 4.5) * (1 - clamp01(L - 1) * 0.6), n.fog);
      const m = {}; for (const k of KEYS) m[k] = weigh(k, focus.x); mood(m, focus.x); scene.fog.near = KEYS.reduce((v, k) => lerp(v, MIST[k][0], m[k]), OPEN[0]); scene.fog.far = KEYS.reduce((v, k) => lerp(v, MIST[k][1], m[k]), OPEN[1]); for (const k in CANAL) mixed(W.canal.uniforms[k].value, CANAL[k], L);
    },
    lamps(all) { W.canal.glow(all.slice(0, 8).map(l => ({x: l[0], y: l[1], z: l[2], colour: l[3], strength: l[4] * 0.9}))); },
    water(dt) { W.wet(dt, focus.x); },
    sharp(level) { W.canal.setQuality(['high', 'medium', 'medium', 'low'][level]); },
    get golem() { return golem; }, twin,
  };
}
