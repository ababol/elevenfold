// What only level 11 has in its picture: the royal hunt's wagons, houses and kennels, the White Archer in her three shapes, arrows that meet in the air, the canal of wine and the royal gate.
// core/view/view.js calls createLevel once and then these functions for every picture (see README.md).
import * as T from 'three';
import {mergeGeometries} from '../vendor/utils/BufferGeometryUtils.js';
import {X, Y, clamp01, lerp, smooth} from './kit.js';
import {shared, PHONE} from './mat.js';
import {M, have, still as model, figure} from './models.js';
import {prepare} from './flat.js';
import {arrow} from './arrow.js';
import {setDoor} from './gates.js';
import {loadGlb} from './glb.js';
import {split} from './parts.js';
import {loadLand, SURFACES} from './world.js';
import {MIST, OPEN, KEYS} from './areas.js';
import {file as foeFile, teeth, fallen} from './foes.js';
import {makeChange, royalGate} from './change.js';
import {struckGlow} from './hunt-back.js';
import {archer, poseArcher} from './boss.js';
import {makeForms, loadForms} from './forms3.js';
export * as MATE from './mate.js'; // the musician to free here (people/mate.glb)
export {openTitle} from './wine-title.js';

/* ---------- Astra's models of this floor. One house and one workshop serve several trades; the banner beside the door says which ---------- */
export const BUILT = ['hall', 'home-a', 'home-b', 'builder-hut', 'bowmaker', 'armourer', 'workshop', 'gate-wall', 'town-wall', 'archer-tower', 'lamp', 'ledge'], SOON = ['boss-rock'], INSIDE = true, PERCH = [-2.7, -2.7]; // PERCH: an archer stands on the wagon beside the ride
const built = (name, o = {}) => ({url: `hunt/${name}.glb`, ...SURFACES, kinds: {...SURFACES.kinds, 'glow | window': 'window', 'glow | lamp': 'lamp', 'chased bronze': 'brass'}, tint: {'glow | window': '#ffc25a'}, joints: false, ...o});
const HOUSES = {'home-a': ['house', 0.9], 'home-b': ['house', 1], 'builder-hut': ['workshop', 0.9], bowmaker: ['workshop', 1], armourer: ['workshop', 0.9], workshop: ['workshop', 1.08], lamp: ['lamp', 1]}, TOWER = 0.85, STANDS = {0: 'stand-a', 2: 'stand-c'}; // as RUINS in rules/level.js names them
const merge = list => mergeGeometries(list.map(g => { const q = new T.BufferGeometry(); for (const n of ['position', 'normal', 'color', '_kj']) q.setAttribute(n, g.attributes[n]); q.setIndex(g.index); return q; })), alone = (name, solid) => { M[name] = {name, leaf: [], glass: [], joints: [], solid}; };
const lit = new Set(), brighten = names => { for (const n of names) for (const g of M[n].solid) { const c = g.attributes.color, k = g.attributes._kj; if (lit.has(c)) continue; lit.add(c); for (let i = 0; i < c.count; i++) if (k.getX(i) !== 13) c.setXYZ(i, c.getX(i) * 1.25, c.getY(i) * 1.25, c.getZ(i) * 1.25); } };
async function loadStage(i) { // hall, wagon, hurdles, door and tower of one stage of the town
  const own = {[`hall-${i}`]: built(`hall-${i + 1}`, {joints: true}), [`wagon-${i}`]: built(`wagon-${i + 1}`), [`hurdle-${i}`]: built(`hurdle-${i + 1}`), [`door-${i}`]: built(`door-${i + 1}`), [`tower-${i}`]: built(`tower-${i + 1}`, {size: TOWER})}; await loadGlb(own); brighten(Object.keys(own)); split(`hall-${i}`, 'flag', `vane-${i}`, `hall-${i}`); // the pennon on the lodge turns in the wind
  const wagon = M[`wagon-${i}`].solid[0], hurdle = M[`hurdle-${i}`].solid[0], put = (g, x, y, z, turn = 0) => g.clone().rotateY(turn).translate(x, y, z), rows = [merge([put(hurdle, -1.35, 0, 0, Math.PI / 2), put(hurdle, 1.35, 0, 0, Math.PI / 2)])];
  // How the ride is closed: a wagon stands beside it with the archers on top, hurdles run from there to the hedge, and a door hangs across the ride between the wagon and a lamp post on our side.
  alone(`town-wall-${i}`, rows); alone(`town-wall-${i}b`, rows); setDoor(i, {geometry: M[`door-${i}`].solid[0], at: [0, 0, -1.68]}); alone(`archer-tower-${i}`, M[`tower-${i}`].solid);
  alone(`gate-wall-${i}`, [merge([put(wagon, 0, 0, -2.9), put(hurdle, 0, 0, -5.7), put(hurdle, 0, 0, -8.7), put(M['lamp-0'].solid[0], 0, 0, 2.02)])]);
}
export const first = async () => {
  await Promise.all([loadLand(), loadGlb({...Object.fromEntries(Object.entries(HOUSES).map(([k, [file, size]]) => [k + '-0', built(file, {size})])), ...Object.fromEntries(Object.values(STANDS).map(k => [k, built(k)])), portal: {url: 'hunt/den.glb', ...SURFACES}, 'way-out': {url: 'hunt/way-out.glb', tint: {'glow | way out': '#ffc766'}, ...SURFACES}})]);
  brighten([...Object.keys(HOUSES).map(k => k + '-0'), ...Object.values(STANDS), 'way-out']); for (const k in HOUSES) for (const i of [1, 2, 3]) M[`${k}-${i}`] = M[k + '-0'];
  for (const [art, k] of Object.entries(STANDS)) alone('ledge-' + art, M[k].solid.map(g => g.clone().translate(0, Y(RUINS.find(l => l.art === +art).y), 0))); // the file has its platform at 0
  await loadStage(0);
};
let prepareHunt;
export const later = async () => {
  const look = {kinds: {'glow | mask': 'window', 'glow*': 'ember', '*': 'enamel'}, tint: {'glow | mask': '#f2b024'}}, get = (name, file) => loadGlb({[name]: {url: `hunt/${file}.glb`, ...look}}).then(() => prepare(M[name]));
  for (const k in MOBS) await get(foeFile(k), k); for (const i of [1, 2, 3]) await loadStage(i); await get('boss', 'archer'); await loadForms(); prepareHunt?.();
};

/* ---------- arrows and light: hers are cyan, theirs are red ---------- */
export const ARROWS = {mine: [0x2fd4ff, 1.1, 1.3, '#24eaff'], friend: [0x7dff6a, 1.1, 1.3, '#6dff7a'], foe: [0xff2038, 1.05, 1.35, '#ff1236', 2]}, RIFT_LIGHT = '#ff7a30'; // the friend's are green: blue would look like hers
const LIGHTEN = {blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor}; // adds light without touching alpha, which holds the outline
const redArrow = () => { const [c, long, wide] = ARROWS.foe, g = new T.Group(), m = arrow(c).children[0]; m.scale.set(wide, wide, long); m.rotation.y = Math.PI / 2; m.position.x = -long; g.add(m); return g; };
const trailGeo = new T.PlaneGeometry(1, 1).translate(-0.5, 0, 0), trailMat = new T.ShaderMaterial({transparent: true, depthWrite: false, ...LIGHTEN, side: T.DoubleSide, uniforms: {c: {value: new T.Color(ARROWS.foe[3])}}, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;varying vec2 u;void main(){gl_FragColor=vec4(c*u.x*u.x*(1.-abs(u.y-.5)*2.),1.);}'}), trail = (long, wide) => { const t = new T.Mesh(trailGeo, trailMat); t.scale.set(long, wide, 1); return t; };
// Two arrows meet: a star of white and gold, a ring that opens, streaks of both colours.
const starMat = new T.ShaderMaterial({transparent: true, depthWrite: false, ...LIGHTEN, side: T.DoubleSide, uniforms: {}, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;void main(){float r=length(u),a=atan(u.y,u.x),s=pow(abs(cos(a*2.)),26.)*.9+pow(abs(cos(a*5.+.7)),18.)*.5+.16;float k=smoothstep(1.,.0,r/s)*1.6;gl_FragColor=vec4(mix(vec3(1.7,.95,.25),vec3(2.6,2.4,2.1),smoothstep(.4,.0,r)),min(1.,k));}'});
const ringMat = new T.MeshBasicMaterial({color: new T.Color(2.2, 1.5, 0.6), transparent: true, depthWrite: false, ...LIGHTEN, fog: false, side: T.DoubleSide}), dustMat = new T.ShaderMaterial({transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: {uTime: shared.uTime}, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float uTime;varying vec2 u;void main(){float s=.5+.5*sin(u.x*34.+u.y*5.-uTime*26.);gl_FragColor=vec4(mix(vec3(.72,.38,.12),vec3(1.5,.95,.4),s),(.35+.5*s*s)*smoothstep(0.,.3,u.x)*smoothstep(1.,.6,u.x)*smoothstep(0.,.2,u.y)*smoothstep(1.,.8,u.y));}'});
// A monster portal: the door of a kennel with red-hot light inside, and a curtain of light across the ride. The shared view turns and lights it through userData (frame, ring, swirl).
const DEN = new T.Vector3(Math.sin(0.56), 0, Math.cos(0.56)); // the way the fire of a den faces
const den = (halo, beamMat) => {
  const g = new T.Group(), f = figure('portal'), h = halo('#ff7a30', 6), wall = new T.Mesh(new T.CylinderGeometry(0.34, 0.34, 15, 14, 1, true), beamMat('#ff7a30', {a: 0.34})), sheet = new T.Mesh(new T.PlaneGeometry(14, 9), beamMat('#ff6a2a', {a: 0.26, bands: 22, sheet: true}));
  f.root.position.z = -1.2; wall.position.set(0, 7.5, 0); sheet.rotation.y = Math.PI / 2; sheet.position.set(0, 4.5, -2.5); h.position.set(-0.3, 1.9, -1); g.add(f.root, wall, sheet, h);
  g.userData = {f, h, parts: [wall, sheet, h]}; return g;
};

/* ---------- the light of each place ---------- */
let moods = {}; export function mood(m, x) { m.deep *= smooth(X(edge(1)) - 2, X(edge(1)) + 9, x); m.flood = 0.64; moods = m; } // no thick hedges inside the town. flood: only how strongly what is far steps back (0.55, see draw3)
const WINE = {deep: ['#6a0220', '#52061f', '#2c0420'], sky: ['#c05868', '#c25a52', '#4c2a56'], tint: ['#ffa4b0', '#ff9a80', '#a878b0']}; // the canal by day, dusk and night
// Things kept from the garden floor (rocks, wells, benches) take the colours of the park; the garden's ivy stays behind.
const TONE = {rock: [0.66, 0.58, 0.52], wood: [0.62, 0.44, 0.30]}, tone = (names, k, keep) => { for (const n of names) { const m = M[n]; if (!m) continue; m.leaf = []; for (const g of m.solid) { const c = g.attributes.color, q = new Float32Array(c.count * 3); for (let i = 0; i < c.count; i++) { const v = [c.getX(i), c.getY(i), c.getZ(i)], l = v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11; for (let j = 0; j < 3; j++) q[i * 3 + j] = v[j] * keep + l * TONE[k][j] * (1 - keep) * 1.05; } g.setAttribute('color', new T.BufferAttribute(q, 3)); } } };

export function createLevel(o) {
  const {scene, camera, screen, W, focus, still, crowd, halo, seen, quality3, sky3, mixed, actors, beamMat} = o, dens = crowd(() => den(halo, beamMat), 2); tone(['rock-a', 'rock-b', 'rock-c', 'cliff-a', 'rubble'], 'rock', 0.12); tone(['well', 'bench', 'fence', 'planter-a', 'planter-b', 'signpost'], 'wood', 0.25);
  W.mirror = (renderer, c) => W.canal.mesh.visible && W.canal.mirror(renderer, scene, c);
  // Whatever is on the ride stays visible in front of her: for "who covers whom" her depth is pressed into the space behind the ride, as behindRoad in view.js does it. The stag and the bow are deeper.
  const behind = (out, BACK = -5.5, FRONT = 2.5) => { const n = camera.near, f = camera.far, at = z => (f + n) / (f - n) - 2 * n * f / (f - n) / Math.max(1, camera.position.z - z), back = at(BACK), k = (at(-0.3) - back) / (at(FRONT) - back); out.set(k, back * (1 - k)); };
  const forms = makeForms({scene, halo, trail, redArrow}), morph = makeChange(forms), ctx = {behind, morph, change: false, fall: false}; let golem = null, vane = null;
  const palace = royalGate(M['way-out'], figure, halo, scene);
  prepareHunt = () => {
    if (golem) return;
    golem = archer(); golem.glow = halo('#ffc24a', 3.4); golem.J.mask.add(golem.glow); golem.glow.position.z = 0.5; golem.root.visible = false; scene.add(golem.root);
    forms.prepare(golem); morph.prepare(golem,palace);
  };
  function showHer(dt) {
    const b = boss, near = seen(b.x, 60);
    if (!golem && have('boss') && have('stag') && have('bowlimb') && have('cypress')) prepareHunt();
    ctx.change = near && !!golem && changingHunt();
    ctx.fall = b.mode === 'fallen' && !!gate;
    palace.show(ctx.fall ? gate : null, b, ctx.fall && seen(gate.x, 60));
    if (!ctx.change && !ctx.fall) morph.clear(b);
    forms.show(b, now, dt, ctx);
    if (golem) golem.brow.value = 0;
    if (golem) golem.root.visible = near && !forms.hides(b);
    if (ctx.fall && golem) {
      behind(golem.behind.value); morph.finish(b, palace, near);
    } else if (ctx.change) {
      golem.root.position.set(X(b.x), Y(b.y), 0);
      behind(golem.behind.value); morph.pose(b);
    } else if (near && golem) {
      golem.lod(Math.min(1, quality3.coarse)); golem.root.position.set(X(b.x) + (b.onTop > TUNE.boss.topTime - 0.9 ? Math.sin(now * 60) * 0.1 : 0), Y(b.y), 0); poseArcher(golem, b, now, dt, forms); behind(golem.behind.value); golem.flash.w = b.flash > 0 ? (b.mode === 'open' && !b.taken ? .36 : .5) : 0;
      const bare = b.mode === 'open' && b.shut <= 0, ease = r => o.fresh ? 1 : 1 - Math.exp(-dt * r); golem.shine = (golem.shine || 0) + ((bare ? 1 : 0) - (golem.shine || 0)) * ease(12); golem.glow.visible = golem.shine > 0.02; golem.shines.value = golem.shine; golem.glow.scale.setScalar((5 + Math.sin(now * 11) * 0.6) * golem.shine); // the mask shines only while it can be hurt. What she does next is told by her body alone (Arnaud, 2026-12-24)
      struckGlow(golem, b);
      if (golem.s.sleep && (b.mode === 'roam' || firstHunt(b))) {
        golem.shine = golem.shines.value = 0;
        const {sleep, up} = golem.s;
        const open = huntEase(up, .18, .24);
        const flare = .61 * sleep.light + open * (1 - huntEase(up, .41, 1.04));
        golem.brow.value = open - 1 + 2.4 * flare + .54 * open * (1 - huntEase(up, 1.73, 2.27));
        golem.glow.visible = flare > .01;
        golem.glow.scale.setScalar(3.5 * flare);
      }
      golem.hurt.value += ((b.mode === 'fallen' ? 0.25 : bossHurt() * 0.55) - golem.hurt.value) * ease(5);
    }
    forms.bow(golem, b, now, dt, ctx);
  }
  const steps = new WeakMap(); // how far in front each player last stood
  const bigShots = crowd(() => { const g = new T.Group(), q = redArrow(), h = halo('#ff3048', 3); q.scale.setScalar(2.5); g.add(q, trail(5.5, 0.8), trail(3, 0.34), h); g.userData = {h}; return g; }, 6), lying = crowd(redArrow, 24);
  const thorns = crowd(() => { const g = new T.Group(), q = redArrow(); q.scale.setScalar(1.5); g.add(q, trail(3.2, 0.34), halo('#ff2a40', 1.6)); return g; }, 10); // the thorns her bow shakes off
  const stars = crowd(() => { const g = new T.Group(), s = new T.Mesh(new T.PlaneGeometry(1, 1), starMat), r = new T.Mesh(new T.RingGeometry(0.9, 1, 40), ringMat.clone()), h = halo('#ffd98a', 5); g.add(s, r, h); g.userData = {s, r, h}; return g; }, 6);
  const dust = crowd(() => { const g = new T.Group(), air = new T.Mesh(new T.CylinderGeometry(0.62, 0.62, 3.2, 24, 1, true, 0, Math.PI * 1.35), dustMat); air.rotation.x = Math.PI / 2; air.position.y = 0.6; g.add(air); g.userData.f = [0, 1, 2, 3, 4].map(() => { const m = model('litter'); m.scale.setScalar(1.6); g.add(m); return m; }); return g; }, 10); // her stamp runs along the ride: a low roll of golden dust with leaves in it
  return {
    boss(dt) {
      showHer(dt);
      for (const [m, a] of actors) if (a.motion && m.dead && m.hp <= 0 && !a.used) a.used = fallen(a, m, dt, q => { a.root.position.set(X(q.x), Y(q.y), m.lane || 0); });
    },
    glow(add) { if (boss.mode === 'open') { const m = maskAt(); add(m.x, Y(m.y), 1.2, '#ffbb34', 1.2); } for (const c of sparks) add(c.x, Y(c.y), 0.8, '#ffcb63', 1.6 * (1 - c.age / CLASH.shines), 9); },
    lit(one) { one(golem, 5, 9); for (const [f, up, high] of forms.lit) one(f, up, high); },
    dressed(slot, level) { if (slot.kind !== 'hall' || !M[`vane-${level}`]) return; vane = model(`vane-${level}`); vane.position.set(...M[`vane-${level}`].pivot); slot.model.add(vane); },
    rifts(open) { const now = shared.uTime.value; dens(open, (m, r) => { const {f, h} = m.userData; m.position.set(X(r.x) + (r.hit > 0 ? Math.sin(now * 80) * 0.08 : 0), 0, 0); f.J.swirl?.setRotationFromAxisAngle(DEN, still ? 0 : now * 1.6); f.flash.w = r.hit > 0.15 ? 0.5 : 0; h.scale.setScalar(5 + Math.sin(now * 3) * 0.5); }); return true; },
    // an arrow in a hound's jaws lies across them
    arrow(m, a) { const f = a.mode === 'held' && actors.get(a.by); if (!f?.motion) return false; const dir = a.by.face; m.userData.t.visible = m.userData.rim.visible = false; m.scale.setScalar(1); teeth(f, m.position); m.position.x += dir * 0.42; m.position.z += 0.1; m.rotation.set(0, dir > 0 ? 0.35 : Math.PI - 0.35, 0.1 * dir); return true; },
    // on the stag's antlers she stands where the step is, and in a jump between two steps where the last one was
    depth(o, z) { if (o !== p) return z; const k = o.on?.stair ? o.on.z - 1.1 : boss.form === 'stag' && boss.mode === 'open' && o.y < GROUND_Y - 24 ? steps.get(o) ?? z : z; steps.set(o, k); return k; },
    things(dt, now) {
      if (vane) vane.rotation.y = still ? 0.3 : 0.32 * Math.sin(now * 0.9) + 0.17 * Math.sin(now * 2.3 + 1) + 0.07 * Math.sin(now * 6.1);
      bigShots(shots.filter(s => s.big && !s.tine && !s.cypress && seen(s.x)), (m, s) => { m.position.set(X(s.x), Y(s.y), 0); m.rotation.z = -s.a; m.userData.h.scale.setScalar(3 + Math.sin(now * 25) * 0.4); });
      lying(spent.filter(a => seen(a.x)), (m, a) => { m.position.set(X(a.x), Y(a.y), a.mode === 'stuck' ? 0.1 : 0); m.rotation.set(0, 0, -a.a); m.scale.setScalar(a.big ? 2 : 1); });
      thorns(rocks.filter(r => r.thorn && seen(r.x)), (m, r) => { m.position.set(X(r.x), Y(r.y), 0); m.rotation.z = -Math.atan2(r.vy, r.vx); });
      stars(sparks.filter(c => seen(c.x)), (m, c) => { const k = c.age / CLASH.shines, z = c.big ? (back ? 1.53 : 2.1) : 1.15, u = m.userData; m.position.set(X(c.x), Y(c.y), 0.35); u.s.rotation.z = c.a + 0.4; u.s.scale.setScalar(z * 3.6 * (0.55 + 0.6 * Math.sqrt(k)) * (1 - k * k)); u.r.scale.setScalar(z * (0.25 + 1.5 * Math.sqrt(k))); u.r.material.opacity = 1 - k; u.h.scale.setScalar(z * 4.5 * (1 - k)); });
      dust(rolls.filter(w => !w.wine && seen(w.x)), (m, w) => { m.position.set(X(w.x), 0, 0); m.scale.set(w.d, 0.9 + Math.sin(now * 30) * 0.12, 1); m.userData.f.forEach((q, i) => { const a = -now * 13 + i * 1.26; q.position.set(Math.cos(a) * 0.6, 0.62 + Math.sin(a) * 0.5, -1.2 + i * 0.6); q.rotation.set(0.3 * i, a, a * 1.3); }); });
    },
    eye: () => ({tall: !awake() || Math.abs(boss.x - p.x) > 460 || boss.form === 'archer' ? 0 : ['leapWarn', 'leap', 'shakeWarn', 'shake'].includes(boss.mode) ? 1.9 : boss.form === 'stag' ? 0.9 : 1.13}), // the eye steps back for the stag and the bow, more when they rear up
    view(at, eye) { if (state === 'ending') screen.last.uniforms.white.value = Math.min(1, ending / 1.2); const low = camera.aspect < 1.6 ? 0 : 0.5 * (1 - eye.far) * (1 - eye.close); return {...at, cy: at.cy - low - 2.4 * eye.port, dist: at.dist * (1 - 0.2 * eye.port)}; }, // a little lower than in the garden: more of the wine. port: the royal gate is not as high as level 1's port, so the eye needn't step back so far
    // Through the gate and up its stairs: a last look over the hedges from above.
    leave(camera, t) { const k = smooth(1.2, 6.5, t), x = X(gate?.x ?? p.x) + 3.6; camera.fov = 46; camera.position.set(x - 14 + t * 0.35, lerp(4, 13, k), lerp(23, 20, k)); camera.lookAt(x - 7 + t * 0.2, lerp(5, 12, k), -30); camera.updateProjectionMatrix(); focus.set(x, 6, 0); screen.last.uniforms.white.value = 1 - smooth(1.2, 2.4, t); },
    sky(n, L) { [scene.fog.near, scene.fog.far] = [0, 1].map(i => KEYS.reduce((v, k) => lerp(v, MIST[k][i], moods[k] || 0), OPEN[i])); W.air(focus.x, n.light, clamp01(n.strength / 4.5) * (1 - clamp01(L - 1) * 0.6), n.fog); for (const k in WINE) mixed(W.canal.uniforms[k].value, WINE[k], L); },
    lamps(all) { W.canal.glow(all.slice(0, 8).map(l => ({x: l[0], y: l[1], z: l[2], colour: l[3], strength: l[4] * 0.9}))); },
    water(dt) { W.wet(dt, focus.x); },
    sharp(level) { W.canal.setQuality(PHONE ? 'low' : ['high', 'medium', 'medium', 'low'][level]); },
    get golem() { return golem; }, get forms() { return forms; },
  };
}
