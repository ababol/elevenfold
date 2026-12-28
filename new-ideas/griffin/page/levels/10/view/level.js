// What only level 10 has in its picture: Astra's library (world.js), its town (buildings.js), the silk pages, the monsters, the Binding Griffin and what it does to the hall (stage.js), the great book at the end.
// core/view/view.js calls createLevel once and then these functions for every picture (see README.md).
import * as T from 'three';
import {X, Y, clamp01, lerp, smooth} from './kit.js';
import {M, have, still as model, figure} from './models.js';
import {prepare} from './flat.js';
import {loadGlb} from './glb.js';
import {loadLand} from './world.js';
import {loadBuildings, toneShared, vaneOf, BUILT} from './buildings.js';
import {griffin, poseGriffin, beakOf} from './boss.js';
import {changes, closeIn, frameBook, passBook} from './change.js';
import {makeStage} from './stage.js';
import {makePages} from './pages.js';
import {makeSecond} from './second.js';
import {makeThird} from './third.js';
import {makeZones} from './zones.js';
import {KEYS, MIST, OPEN, weigh} from './areas.js';
import {DYES} from './people.js';
import {DYE} from './recruit-banners.js';
export * as MATE from './mate.js'; // the musician to free here (people/mate.glb)
export {openTitle} from './hall-title.js';

export {BUILT};
export const INSIDE = true, RIFT_LIGHT = '#ff7a30', PERCH = [-2.7, -2.7];
export const ledge = l => { const g = model('ledge-' + l.art); g.position.y = Y(l.y); return g; }; // the shelves hang: their models start at the shelf
DYES.archer = {h: 0.105, s: 0.86}; DYE.archer = '#c98a1e'; // the archers' purple vanishes before the violet shelves: here they wear saffron
const BEASTS = ['foe-louse', 'foe-knight', 'foe-owl', 'foe-moth', 'foe-press', 'boss'], SIZE = {'foe-moth': 1.25, 'foe-owl': 1.15}, LIFT = {'foe-louse': 2.4, 'foe-owl': 2.1, 'foe-press': 1.5, 'foe-moth': 1.2}; // LIFT: dark monsters before a dark hall
let stage3 = null, second3 = null, last3 = null; // what the griffin does to the hall; its second and its last part
export const first = () => Promise.all([loadLand(), loadBuildings()]);
export const later = async () => { await loadGlb(Object.fromEntries(BEASTS.map(n => [n, {url: `silk/${n}.glb`, kinds: {'glow*': 'ember', '*': 'enamel'}, size: SIZE[n] || 1, lift: LIFT[n] || 1}]))); for (const n of BEASTS) prepare(M[n]); await stage3.load(); await second3.load(); await last3.load(); stage3.prepareChange(); return []; };

const dusk = new T.Color('#543455');
const INK = {deep: ['#430a78', '#4d0f62', '#1f0a52'], sky: ['#7d6cc4', '#a8708e', '#3a2f7c'], tint: ['#dcc2ff', '#f0bfd2', '#a894ee']}; // the canal by day, dusk and night
export const BOSS_DEPTH = [-5.5, 5.5]; // the griffin comes nearer to the eye than the garden's boss
// The beat of its wings runs along the road: a low roll of air with feathers in it.
const ROLL = {vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float uTime;varying vec2 u;void main(){float s=.5+.5*sin(u.x*34.+u.y*5.-uTime*26.);gl_FragColor=vec4(vec3(1.05,1.25,1.4),(.16+.5*s*s)*smoothstep(0.,.3,u.x)*smoothstep(1.,.6,u.x)*smoothstep(0.,.2,u.y)*smoothstep(1.,.8,u.y));}'};
const ADD = {transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor}; // the picture's alpha holds the outline

export function createLevel(o) {
  const {scene, camera, renderer, screen, W, focus, land, still, shared, crowd, halo, beamMat, trail, seen, behindRoad, lampOff, quality3, sun, sky, mixed} = o;
  toneShared(); stage3 = makeStage({scene, renderer, camera, W, land}); W.uncovered = () => { screen.fresh = true; }; /* the far land is drawn anew at once */ const pages3 = makePages(scene), zones3 = makeZones(scene);
  W.mirror = (r, c) => { c.updateMatrixWorld(); return W.canal.mesh.visible && W.canal.mirror(r, scene, c); };

  /* ---------- quills, paper cranes, gusts, portals ---------- */
  const quill = scale => { const q = model('quill'); q.scale.setScalar(scale); return q; };
  const quills = crowd(() => { const g = new T.Group(), t = trail('#ffe9a8'); g.add(quill(1.25), t); g.userData.t = t; return g; }, 20);
  const falling = crowd(() => { const g = new T.Group(), m = new T.Group(), q = quill(1.6); q.rotation.z = Math.PI / 2; q.position.y = 0.7; m.add(q); g.add(m, halo('#ff9a4a', 1.5)); return g; }, 10); // the griffin rains them down, point first
  const cranes = crowd(() => { const g = new T.Group(), f = figure('crane'), pale = new T.MeshStandardMaterial({color: '#ffeccb', emissive: '#ffb27a', emissiveIntensity: 0.55, roughness: 0.8, side: T.DoubleSide, flatShading: true}); f.root.traverse(m => { if (m.isMesh) m.material = pale; }); f.root.scale.multiplyScalar(1.7); f.root.position.y = -0.42; g.add(f.root); g.userData.f = f; return g; }, 6); // pale and large: dark red ones were lost before the red hall
  const down = new T.MeshStandardMaterial({color: '#ffffff', emissive: '#bfeaff', emissiveIntensity: 0.5, side: T.DoubleSide});
  const gusts = crowd(() => { const g = new T.Group(), air = new T.Mesh(new T.CylinderGeometry(0.62, 0.62, 3.2, 24, 1, true, 0, Math.PI * 1.35), new T.ShaderMaterial({...ADD, ...ROLL, uniforms: {uTime: shared.uTime}})); air.rotation.x = Math.PI / 2; air.position.y = 0.6; g.add(air); g.userData.f = [0, 1, 2, 3, 4].map(() => { const m = new T.Mesh(M.feather.solid[0], down); m.scale.setScalar(1.4); g.add(m); return m; }); return g; }, 10);
  const AXIS = new T.Vector3(-0.795602, 0, 0.60582).normalize(), portals = crowd(() => { const g = new T.Group(), f = figure('portal'); f.root.position.z = -1.7; f.root.scale.setScalar(1.08);
    const wall = new T.Mesh(new T.CylinderGeometry(0.34, 0.34, 15, 14, 1, true), beamMat(RIFT_LIGHT, {a: 0.34})), sheet = new T.Mesh(new T.PlaneGeometry(14, 9), beamMat('#ff6a2a', {a: 0.26, bands: 22, sheet: true})), h = halo(RIFT_LIGHT, 6); wall.position.set(0, 7.5, 0); sheet.rotation.y = Math.PI / 2; sheet.position.set(0, 4.5, -2.5); h.position.set(-0.3, 1.9, -1); g.add(f.root, wall, sheet, h); g.userData = {f, h}; return g; }, 2);
  const scaffolds = crowd(() => model('scaffold'), 6); let vane = null;

  /* ---------- the griffin ---------- */
  let living = null, paper = null, shown = null, book = null; // the one of flesh, the one of cut paper, the one in this picture; the great book it is pressed into
  second3 = makeSecond({scene, shown: () => paper}); last3 = makeThird({scene, shown: () => paper});
  const born = name => { const g = griffin(name); g.glow = halo('#ffb040', 3.4); scene.add(g.root, g.glow); return g; };
  let change;
  stage3.prepareChange = () => {
    living ||= born('boss'); paper ||= born('griffin-paper');
    living.root.visible = paper.root.visible = living.glow.visible = paper.glow.visible = false;
    change = changes(living, paper, behindRoad);
    book = stage3.book(); book.halo = halo('#ffd59a', 7); book.halo.position.set(0, 2.4, 0.6);
    book.root.add(book.halo); book.root.visible = false; scene.add(book.root);
  };
  function showGriffin(dt, now) {
    const b = boss, T0 = TUNE.boss, near = seen(b.x, 180), ready = stage3.ready; stage3.update(dt); if (near && have('boss')) living ||= born('boss'); if (near && ready) paper ||= born('griffin-paper'); // both exist before the fight, so that turning the hall never waits
    // Release the page-turn rig before handing the joints to the race.
    const racing = ready && SECOND.kind === 'page' && inSecond(b);
    if (racing) change?.(b);
    if (ready && (second3.update(dt, now) || last3.update(dt, now))) {
      shown = paper;
      living.root.visible = living.glow.visible = stage3.blade.root.visible = false;
      // Leave space behind Sella and her arrows, in front of the palace.
      if (racing) behindRoad(paper.behind.value, -10, -.36, -1.32);
      else behindRoad(paper.behind.value);
      return;
    }
    if (ready && change?.(b)) { shown = paper.root.visible ? paper : living; stage3.blade.root.visible = false; return; }
    shown = stage3.paper || b.mode === 'lampsOut' ? paper : living;
    for (const g of [living, paper]) if (g) g.root.visible = g.glow.visible = near && g === shown && !stage3.shadowed() && !(ready && b.mode === 'fallen'); if (ready) stage3.blade.root.visible = false; if (!near || !shown?.root.visible) return;
    shown.lod(Math.min(1, quality3.coarse)); shown.root.position.set(X(b.x) + (b.onTop > T0.topTime - 0.9 ? Math.sin(now * 60) * 0.1 : 0), Y(b.y), shown.deep); poseGriffin(shown, b, now, dt); shown.rig.position.z -= stage3.behind * 6; if (shown === paper) thin(b, now); behindRoad(shown.behind.value);
    shown.flash.w = 0.16 * clamp01(b.flash / 0.35); shown.hurt.value += (bossHurt() - shown.hurt.value) * (o.fresh ? 1 : 1 - Math.exp(-dt * 5));
    const glow = shown.glow; glow.position.copy(beakOf(shown)); glow.position.z = 1.2; glow.visible = beakOpen(); glow.scale.setScalar(4.6 + Math.sin(now * 7) * 0.6); // it shines only while it can be hurt
  }
  // Phase 2: it folds itself flat and slides along the road as a blade of paper.
  function thin(b, now) {
    const T0 = TUNE.boss, k = b.mode === 'foldWarn' ? smooth(0.2, 0.05, b.t) : b.mode === 'unfold' ? smooth(T0.unfold - 0.3, T0.unfold - 0.05, b.t) : 0; paper.root.scale.setScalar(1 + 0.5 * k); // flat paper is hard to see, so it is larger then
    if (b.mode !== 'blade') return; paper.root.visible = false; // it has folded itself to the size of the blade by then (foldWarn), and unfolds from it (unfold)
    const f = stage3.blade, e = T0.blade - b.t, out = smooth(0, 0.16, e) * smooth(0, 0.16, b.t), yaw = (b.to > b.from ? 1 : -1) * 1.36, back = 1.2 * (1 - out);
    f.root.visible = true; f.root.position.set(X(b.x) - Math.sin(yaw) * back, 0.1 * out, lerp(paper.deep, 0.1, out) - Math.cos(yaw) * back); f.root.scale.setScalar(1.5); f.root.rotation.set(0, yaw, 0.1 * out * Math.sin(now * 40)); f.lod(0); behindRoad(f.behind.value);
  }

  return {
    boss(dt) { showGriffin(dt, now); },
    // She goes past a silk page, a paper tower and the griffin on the near side, so that they never hide her.
    depth: (o, z) => o !== p ? z : gate ? passBook(z, gate) : z > 0.9 ? z : z + (pages.some(g => g.up < 0.7 && Math.abs(g.x - p.x) < 34) ? 0.8 : p.on?.pop ? -0.35 : pops.some(q => q.up > 0.3 && Math.abs(q.x - p.x) < 36) ? 0.55 : 0),
    dressed(slot, level) { if (slot.kind === 'hall') vane = vaneOf(slot, level); },
    things(dt, now) {
      zones3(dt);
      const here = list => list.filter(q => seen(q.x)); if (vane) vane.rotation.z = -now * 0.7; W.turn(dt, still ? 0 : now);
      pages3.update(boss.phase > 1 ? pages.filter(g => !g.boss || g.up < 0.97) : pages, focus.x, dt);
      scaffolds(here(town.walls).filter(w => w.hp > 0 && !STAGES[w.stage].top && w.age > 1), (m, w) => m.position.set(X(w.x - 24), 0, -2.2)); // steps up to a wall without a walk
      if (stage3.ready) cranes(here(shots).filter(s => s.crane), (m, s) => { const f = m.userData.f, a = Math.sin(now * 13 + s.seed) * 0.8; f.J.wingL.rotation.z = a; f.J.wingR.rotation.z = -a; m.position.set(X(s.x), Y(s.y), 0); m.rotation.set(0, (s.vx > 0 ? 1 : -1) * (Math.PI / 2 - 0.35), 0); f.root.rotation.x = -Math.atan2(-s.vy, Math.abs(s.vx)); });
      falling(here(rocks).filter(r => r.own), (m, r) => { m.position.set(X(r.x), Y(r.y), 0); m.children[0].rotation.set(0, now * 9, Math.PI + Math.atan2(r.vx, Math.max(1, r.vy))); });
      gusts(here(waves), (m, w) => { m.position.set(X(w.x), 0, 0); m.scale.set(w.d, 0.9 + Math.sin(now * 30) * 0.12, 1); m.userData.f.forEach((q, i) => { const a = -now * 13 + i * 1.26; q.position.set(Math.cos(a) * 0.6, 0.62 + Math.sin(a) * 0.5, -1.2 + i * 0.6); q.rotation.set(0.3 * i, a, a * 1.3); }); });
    },
    rifts(open) { portals(open, (m, r) => { const {f, h} = m.userData; m.position.set(X(r.x) + (r.hit > 0 ? Math.sin(now * 80) * 0.08 : 0), 0, 0); f.J.swirl.quaternion.setFromAxisAngle(AXIS, now * 1.6); f.flash.w = r.hit > 0.15 ? 0.5 : 0; h.scale.setScalar(5 + Math.sin(now * 3) * 0.5); }); return true; },
    shots(theirs) { quills(theirs.filter(s => !s.crane), (m, s) => { m.position.set(X(s.x), Y(s.y), 0); m.rotation.set(0, 0, -s.a); m.userData.t.visible = !s.still; m.userData.t.scale.set(1.4, 0.22, 1); }); return true; },
    lit(one) { one(living, 5, 9); one(paper, 5, 9); for (const f of stage3.figures || []) one(f, 3, 6); },
    // The hall is dim, so its lamps count by day too. all: [x, y, z, colour, strength, reach, how far away]
    lamps(all, L) {
      const dark = 0.35 + 0.65 * clamp01(L * 0.6 - 0.1), STRONG = {'#ffc76a': 0.8 * dark, '#ff9a48': 1.2 * dark, '#c4d6ff': 0.3 * dark}, list = all.filter(l => !STRONG[l[3]]), add = (x, y, z, c, r = 13) => seen(x, 34) && list.push([X(x), y, z, c, STRONG[c], r, Math.abs(X(x) - focus.x)]);
      for (const l of list) if (l[3] === RIFT_LIGHT) l[4] = 0.35 + dark * 0.9; // the portals
      for (const x of TOWN.lamps) if (inTown(x) && !lampOff(x)) add(x, 2.5, -0.5, '#ffc76a'); for (const x of [TOWN.fire, camp.x + 74]) add(x, 1, -1.2, '#ff9a48'); add(p.x + p.face * 14, 2.4, 1.6, '#c4d6ff', 9);
      const lamp = boss.mode === 's-last' && SECOND.kind === 'page' ? 1 - stage3.dark : 1;
      for (const [x, y, z] of W.lamps) if (Math.abs(x - focus.x) < 18) list.push([x, y, z + 0.7, '#ffad57', lamp * (0.5 + 0.4 * dark), 11, Math.abs(x - focus.x) + 5]); // a lamp of the hall gives way to one of the town
      W.glow(focus.x, lamp * (0.65 + 0.35 * dark)); all.splice(0, all.length, ...list.sort((a, b) => a[6] - b[6])); W.canal.glow(all.slice(0, 8).map(l => ({x: l[0], y: l[1], z: l[2], colour: l[3], strength: l[4] * 0.9})));
    },
    glow(add) {
      if (boss.mode !== 'fallen' && awake() && (!stage3.shadowed() || boss.mode === 'stab') && beakOpen()) add(beakX(boss), Y(beakY(boss)), 1.4, '#ffa03c', 0.45);
      if (stage3.lit > 0) { for (const d of [-190, 0, 190]) add(boss.x + d, 1.2, -1.2, '#ff8a34', 0.8 * stage3.lit, 9); add(p.x + p.face * 8, 2.2, 2.2, '#ffd9b0', 0.55 * stage3.lit, 7); }
    },
    sky(n, L) {
      const at = i => KEYS.reduce((v, k) => lerp(v, MIST[k][i], weigh(k, focus.x)), OPEN[i]); scene.fog.near = at(0); scene.fog.far = at(1);
      // Keep the shadows between the windows cool enough to see the last gold rays.
      if (n.warm) scene.fog.color.lerp(dusk, 0.8 * n.warm);
      // Draw the red haze through the stacks and leave the nearest books clear.
      if (n.rise) { scene.fog.far -= 28 * n.red; scene.fog.color.lerp(n.ember, 0.24 * n.rise); }
      W.dark.color.copy(scene.fog.color).multiplyScalar(0.32); W.air(focus.x, n, clamp01(n.strength / 4.5) * (1 - clamp01(L - 1) * 0.6)); for (const k in INK) mixed(W.canal.uniforms[k].value, INK[k], L);
    },
    late() { stage3.dim(sun, sky); }, // the lamps go out for the shadow play
    // The griffin has fallen: the great book and she are both in the picture.
    view(at, eye, dt, snap) {
      closeIn(at, boss);
      const far = gate ? Math.abs(gate.x - p.x) : 1e9, ease = r => snap ? 1 : 1 - Math.exp(-dt * r); eye.book = (eye.book ?? 0) + ((far > 120 && far < 700 ? 1 : 0) - (eye.book ?? 0)) * ease(1.6); eye.pull = (eye.pull ?? 0) + ((far < 520 ? T.MathUtils.clamp(X(gate.x - p.x) * 0.55, -8, 8) : 0) - (eye.pull ?? 0)) * ease(2.2);
      return frameBook({cx: at.cx + eye.pull, cy: lerp(at.cy, 6.9 + eye.py * 0.25, eye.book), high: at.high, dist: Math.max(at.dist, lerp(at.dist, 34, eye.book))}, gate);
    },
    water(dt) { W.wet(dt, focus.x); },
    sharp(level) { W.canal.setQuality(level > 2 ? 'low' : 'medium'); },
    // Through the book: a last look over the hall from above.
    leave(camera, t) { const k = smooth(1.2, 6.5, t), x = X(gate?.x ?? p.x) + 6; camera.fov = 46; camera.position.set(x - 14 + t * 0.35, lerp(4, 9.5, k), lerp(23, 25, k)); camera.lookAt(x - 7 + t * 0.2, lerp(5, 5.5, k), -30); camera.updateProjectionMatrix(); focus.set(x, 6, 0); screen.last.uniforms.white.value = 1 - smooth(1.2, 2.4, t); },
    get golem() { return shown; }, get golems() { return [living, paper]; }, get stage() { return stage3; }, get book() { return book; },
  };
}
