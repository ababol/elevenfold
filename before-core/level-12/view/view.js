// Shows the rules as a 3D scene. It reads the same state as the 2D game (p, mobs, town, boss, ...) and never changes it.
import * as T from 'three';
import {S, X, Y, bend, rnd, lerp, clamp01, smooth} from './kit.js';
import {shared, loadTextures, solid, leaves, glass, wreck} from './mat.js';
import {M, MAT, load, have, still as model, figure, relod} from './models.js';
import {makeWorld, loadLand, NATURE, LAND} from './orbit-land.js';
import {makeSky} from './sky.js';
import {newPerson, loadPeople, FACES, JOBS, detail} from './people.js'; // Sella and the townspeople. Everything about them is in showPeople()
import {dressed, warm, icon} from './gear.js';
import {flat, prepare} from './flat.js';
import {createElf} from '../elf/elf.js';
import {turnDoor, frame} from './gates.js';
import {foe, poseFoe, file as foeFile} from './foes.js';
import {animal} from './animals.js';
import {playPose} from './play.js';
import {createPastimes} from './pastimes.js';
import {ball} from './ball.js';
import {mergeGeometries} from '../vendor/utils/BufferGeometryUtils.js';
import {split} from './parts.js';
import {dragon, poseDragon, prepareBody} from './dragon.js';
import {createNoon} from './noon.js';
import * as wyrm from './wyrm.js';
import * as eclipse from './eclipse.js';
const EXTRA = {2: wyrm, 3: eclipse}; // FORMS: the other forms of the dragon, by Astra: files, prepare(), make(), pose()
import {makeRings} from './rings.js';
import {FILES} from './art.js';
import {arrow} from './arrow.js';
import {banner as linen, swayBanners} from './recruit-banners.js';
import {createPlot} from './plot.js';
import {createWays} from './ways.js';
import {createEye} from './eye.js';
import {Screen} from './screen.js';
import {MIST, OPEN, KEYS, weigh, morning} from './areas.js';
import {loadGlb} from './glb.js';
import {openTitle} from './title.js';
import {warp, install} from './warp.js';
import {openParadise, loadParadise} from './paradise.js';

const canvas = document.getElementById('c'), renderer = new T.WebGLRenderer({canvas, context: install(canvas.getContext('webgl2', {antialias: false, alpha: false, depth: true, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.KEEP})), antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.KEEP});
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.autoClear = false; renderer.outputColorSpace = T.LinearSRGBColorSpace; // the last pass does the conversion
const scene = new T.Scene(), camera = new T.PerspectiveCamera(34, 16 / 9, 0.4, 700), screen = new Screen(renderer); camera.layers.enable(1); scene.fog = new T.Fog('#cfeaf2', 40, 330);
const sun = new T.DirectionalLight('#fff', 3), sky = new T.HemisphereLight('#cfe8ff', '#8fae7a', 1.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.035; Object.assign(sun.shadow.camera, {left: -26, right: 26, top: 22, bottom: -20, near: 1, far: 110}); scene.add(sun, sun.target, sky); sun.layers.enable(1); sky.layers.enable(1);
const sky3 = makeSky(renderer, shared), glowMat = (color, o = {}) => new T.MeshBasicMaterial({color, transparent: true, depthWrite: false, ...LIGHTEN, fog: false, ...o});
const V = new T.Vector3(), D = new T.Object3D(), Cc = new T.Color(), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
/* ---------- loading: what the first picture needs, then the rest while the player is in the menu ---------- */
const STAGED = {}, stageFiles = l => [...Object.keys(STAGED).filter(k => STAGED[k] <= l).map(k => `${k}-${l}`), ];
// The buildings of this floor, by Astra. One house and one workshop serve several trades; the banner beside the door says which.
const OWN = FILES.town(TOWER_SIZE);
const merge = list => mergeGeometries(list.map(g => { const q = new T.BufferGeometry(); for (const n of ['position', 'normal', 'color', '_kj']) q.setAttribute(n, g.attributes[n]); q.setIndex(g.index); return q; }));
async function loadOwn() { await loadGlb(OWN); const lit = new Set(); for (const n in OWN) for (const g of M[n].solid) { const c = g.attributes.color, k = g.attributes._kj; if (lit.has(c)) continue; lit.add(c); for (let i = 0; i < c.count; i++) if (k.getX(i) !== 13) c.setXYZ(i, c.getX(i) * 1.5, c.getY(i) * 1.5, c.getZ(i) * 1.5); } // a little lighter than Astra's studio picture: it is night here
  // Where the road goes through a wall: view/gates.js.
  for (let i = 0; i < 4; i++) M[`gate-wall-${i}`] = {name: `gate-wall-${i}`, leaf: [], glass: [], joints: [], solid: [merge([...frame(i), M['lamp-0'].solid[0].clone().scale(1.1, 1, 1.1).translate(0, 0, 1.62)])]};
}
const CHEST_FILES = ['chest-common', 'chest-rare', 'chest-epic', 'chest-legendary'], PROPS = ['fire', ...CHEST_FILES, 'purse', 'coin', 'camp', 'banner', 'banner-cloth', 'site', 'scaffold', 'mark', 'fence', 'planter-a', 'planter-b', 'crate', 'barrel', 'bench', 'signpost', 'cart', 'ballista', 'rubble', 'seed-bomb'], FOE_FILES = Object.keys(MOBS).map(foeFile);
const FIRST = [...NATURE, ...stageFiles(0), ...PROPS], REST = ['hare', 'deer', ...stageFiles(1), 'boss-rock', ...stageFiles(2), ...stageFiles(3)];
const balls = []; let done = 0; await Promise.all([loadTextures(), loadLand(), loadOwn(), loadGlb(FILES.things), load(FIRST, '', () => window.onLoading?.(++done / FIRST.length)), loadPeople(['sella'])]);
// Things kept from the garden floor (rocks, wells, benches) take the colours of this bridge; the garden's ivy stays behind.
const TONE = {rock: [0.40, 0.52, 0.92], wood: [0.34, 0.44, 0.80]}; function tone(name, k, keep = 0.25) { const m = M[name]; if (!m || m.toned) return; m.toned = true; m.leaf = []; for (const g of m.solid) { const c = g.attributes.color, q = new Float32Array(c.count * 3); for (let i = 0; i < c.count; i++) { const v = [c.getX(i), c.getY(i), c.getZ(i)], l = v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11; for (let j = 0; j < 3; j++) q[i * 3 + j] = v[j] * keep + l * TONE[k][j] * (1 - keep) * 1.05; } g.setAttribute('color', new T.BufferAttribute(q, 3)); } }
for (const n of ['rock-a', 'rock-b', 'rubble']) tone(n, 'rock', 0.12); for (const n of ['bench', 'fence', 'planter-a', 'planter-b', 'signpost']) tone(n, 'wood');
// How strongly each part of the level colours the light where you are: mood.
const mood = {}, moodAt = x => { for (const k of KEYS) mood[k] = weigh(k, x); return mood; };
let elf3 = null; export const elf = () => elf3; // the floating elf (elf/elf.js), loaded after everything else
export const rest = (async () => {
  const people = async () => { for (const j of JOBS) await loadPeople(FACES.map(f => `${j}-${f}`)); for (const f of FACES) await loadPeople([`small-${f}`, `teen-${f}`]); for (let i = 0; i < 2; i++) { const b = await ball('people/ball.glb'); b.root.visible = false; scene.add(b.root); balls.push(b); } window.KIDS = true; pastimes = await createPastimes(T, scene, LAND.water); }, things = async () => { for (let i = 0; i < REST.length; i += 6) { const names = REST.slice(i, i + 6); await load(names); } };
  const beasts3 = async () => { await Promise.all(Object.entries({...FILES.foes, ...EXTRA[2]?.files, ...EXTRA[3]?.files}).map(([n, o]) => loadGlb({[n]: o}).catch(e => console.info('no model yet', n, e)))); prepareBody(); for (const k in EXTRA) EXTRA[k].prepare?.(); for (const n in M) if (/^(foe|dragon|wyrm|eclipse)-/.test(n)) prepare(M[n]); };
  await Promise.all([people(), things(), beasts3()]); await noon3.load().catch(e => console.info('no noon yet', e)); loadParadise(); renderer.compileAsync(scene, camera).catch(() => {});
})();
rest.catch(() => {}).then(() => createElf({T, scene, figure, flat, prepare, M, load})).then(e => { elf3 = e; }).catch(e => console.warn('No elf', e));
const W = makeWorld(scene, sky3), ringsOfLight = makeRings(scene, shared), noon3 = createNoon(scene, W, LEVEL.rings.map(g => g.x)); screen.sun = sun; screen.before = c => (W.canal.mesh.visible || W.round) && W.canal.mirror(renderer, scene, c);
const land = new Set(scene.children); // land: what the title screen borrows; everything added later is the level's own
// How coarse far things may be: grows when the computer is slow.
const quality3 = {coarse: 0, near: 1}, reach = x => Math.hypot(x - camera.position.x, camera.position.z + 3), fine = x => { const d = reach(x); return Math.min(2, (d < 33 ? 0 : d < 62 ? 1 : 2) + quality3.coarse); };

/* ---------- things that stand still: one slot for each place in the town ---------- */
const slots = []; const slot = (kind, x, z, o = {}) => { const m = new T.Group(); m.position.set(X(x), 0, z); m.rotation.y = o.turn || 0; m.visible = false; scene.add(m); slots.push({kind, x, m, level: -1, ...o}); return slots.at(-1); };
const inside = (x, margin = 0) => inTown(x, margin);
for (const [x, k] of TOWN.homes) slot(k, x, -5.6); for (const [x, k] of COTTAGES) slot(k, x, -5.2, {cottage: true}); slot('hall', 20, -5.6); slot('builder-hut', HUT.x, -5.3); for (const o of SHOPS) slot(o.art, o.x, -4.7, {from: o.level}); for (const x of TOWN.lamps) slot('lamp', x, -2.05);
const gateSlots = LINES.map((x, i) => ({side: 1, line: i, ...slot('gate-wall', x, 0, {gate: true})})), towerSlots = TOWERS.map(x => slot('archer-tower', x, -3.3, {tower: true}));
// Small life between the houses, once and for all levels
{ const spots = [[-245, 'barrel'], [-232, 'crate'], [150, 'planter-a', -2.6], [255, 'planter-b', -2.7], [110, 'bench', -2.5], [-85, 'planter-a', -2.6], [-470, 'crate'], [-484, 'barrel'], [362, 'barrel'], [-520, 'orrery', -4.6], [530, 'cart', -3.6, 0.5], [-560, 'bench', -2.7], [600, 'planter-b', -2.7], [745, 'crate'], [757, 'barrel'], [-840, 'planter-a', -2.6], [-700, 'planter-b', -2.8], [1000, 'cart', -3.8, -0.4], [880, 'bench', -2.6], [-1010, 'crate'], [-1090, 'orrery', -4.4], [-1290, 'crate'], [-1500, 'cart', -3.6, 0.4], [1690, 'barrel'], [1702, 'crate']];
  for (const [x, k, z, turn] of spots) slot(k, x, z ?? -3.1 - rnd(x) * 0.8, {prop: true, turn: turn ?? (rnd(x, 2) - 0.5) * 0.6}); }
// What each house hires, on a plain linen banner beside its door (Arnaud, 2026-12-23: no round signs). One more at every farm.
const HIRES = {kip: ['archer', -42, -3.4], knight: ['knight', -44, -3], ballista: ['siege', -43, -3], oru: ['mender', 36, -3]}, hiring = [], hire3 = (job, x, z, up, at) => { const g = linen(job); g.position.set(X(x), 0, z); g.visible = false; scene.add(g); hiring.push({g, x, up, at}); };
hire3('builder', HUT.x - 24, -3, () => 1, HUT.x); hire3('mender', PRIEST.x - 27, -2.9, () => 1); for (const o of SHOPS) { const s = slots.find(s => s.kind === o.art), [job, dx, z] = HIRES[o.kind]; hire3(job, o.x + dx, z, () => town.stage >= o.level && s.m.visible ? s.m.scale.y : 0, o.x); }
for (const x of FARMS) hire3('farmer', x - 39, -3.4, () => { const f = farms.find(f => f.x === x); return f ? clamp01(f.age / 1.2) : 0; }, x);
// The Eye sits on the outermost wall that stands (rules/orb.js).
let eye3 = null, eyeSoon = null, eyeSeen; window.useEye = key => eye3?.use(key); // the developer menu
function showEye(dt) {
  eyeSoon ||= createEye(scene, {halo, uTime: shared.uTime}).then(e => { eye3 = e; }); if (!eye3) return;
  const w = town.walls.find(w => w.x === orb.x), s = slots.find(s => s.gate && s.x === orb.x), up = w && w.hp > 0 && s?.m.visible && s.model;
  eye3.show(orb, up ? topOf(s) * s.m.scale.y - 0.5 : 0, w?.stage ?? 0, !!up && seen(orb.x), now, dt, !(Math.abs(focus.x - eyeSeen) < 8)); eyeSeen = focus.x; // after a jump of the camera it is there at once
}
// What a travel portal shows: a small picture of the place at the other end, really drawn there. Taken when the portal comes on the screen, and again from time to time while you stand near it, so that you see an attack on the wall before you go.
const LOOKS = {w: 512, h: 632, high: 7.2, every: 4}, looks = {}, there = new T.PerspectiveCamera(20, LOOKS.w / LOOKS.h, 0.5, 900); let lookAge = 0;
function lookThrough(dt) {
  lookAge += dt; const at = [TRAVEL.home, way.x].find(x => seen(x, 24)); if (at === undefined || way.moved < 0.05) return; const to = at === TRAVEL.home ? way.x : TRAVEL.home, key = at === TRAVEL.home ? 'home' : 'out', l = looks[key] ||= {target: null, to: 0, age: 0, light: 0}, close = Math.abs(p.x - at) < 200;
  if (l.to === to && now >= l.age && now - l.age < (close ? LOOKS.every : 20) && Math.abs(l.light - clock.light) < 0.5) return;
  l.target ||= new T.WebGLRenderTarget(LOOKS.w, LOOKS.h, {type: T.HalfFloatType, samples: quality.level > 1 ? 0 : 4, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter}); l.to = to; l.age = now; l.light = clock.light;
  const fx = focus.x, fy = focus.y, was = span, x = X(to === TRAVEL.home ? 20 : front(1) - 30), dist = 24; span = 16; focus.set(x, 3.2, 0); there.position.set(x, 4.2, dist); there.fov = 2 * Math.atan(LOOKS.high / 2 / (dist + 1)) * 180 / Math.PI; there.lookAt(x, 3.2, 0); there.updateProjectionMatrix(); there.updateMatrixWorld();
  W.update(x, q => q / S < STONE_TO + 40 && inside(q / S, 30), 1, 1, 0); W.stand(x, 24); W.lay(x, 30); W.graze(x, 14, 20); shared.uCam.value = x; typeof areas3 !== 'undefined' && areas3?.update(x, 400, 1, 1 - clamp01(clock.light * 0.6));
  dressTown(); showBanners(); showThings(0); for (const s of slots) if (s.gate) turnDoor(s, 0, still); showPeople(0); light(Math.max(clock.light, skyPath(0))); ways3.hide();
  const r = renderer, auto = r.autoClear, sh = r.shadowMap.needsUpdate; r.autoClear = true; r.shadowMap.needsUpdate = true; W.far.position.set(x * 0.9, 0, dist * 0.9 - 8); scene.updateMatrixWorld(); r.setRenderTarget(l.target); r.render(scene, there); r.setRenderTarget(null); r.autoClear = auto; r.shadowMap.needsUpdate = sh;
  focus.set(fx, fy, 0); span = was; seenAt = 1e9; for (const a of actors.values()) a.used = false; ways3.look(at, l.target.texture);
  const free = eye.close > 0.01 || guide || state !== 'play', half = Math.tan(camera.fov * Math.PI / 360) * camera.aspect, sees = z => (camera.position.z - z) * half; W.update(seenAt = fx, q => q / S < STONE_TO + 40 && inside(q / S, 30), quality3.near, quality3.coarse, eye.close); W.stand(fx, free ? 1e4 : sees(-17) + 16); W.lay(fx, free ? 1e4 : sees(-150) + 6); W.graze(fx, free ? 99 : sees(-7), free ? 99 : sees(-18.5)); shared.uCam.value = fx; typeof areas3 !== 'undefined' && areas3?.update(fx, canvas.height, quality3.coarse, 1 - clamp01(clock.light * 0.6));
}
const plot = createPlot(scene, model), ways3 = createWays(scene, {uTime: shared.uTime});
function showBanners() { const next = nextLine(); plot.update(next !== null && !jobAt('line' + town.walls.length) && seen(next, 60) ? next : null, now, clamp01(clock.light - 1), still); for (const b of hiring) { const k = seen(b.x, 48) ? b.up() : 0; b.g.visible = k > 0.02; if (b.g.visible) { b.g.scale.setScalar(k); b.g.userData.paid(comingTo(b.at), now); } } swayBanners(still ? 0 : now, clamp01(clock.light - 1)); }
// How high the thing at x reaches, for the coin slots above it: [metres, depth]. Nothing stands there yet: just above your head.
const tops = {}, topOf = s => { const m = s.model, k = m.userData.model; return tops[k] ||= new T.Box3().setFromObject(m).max.y - m.getWorldPosition(new T.Vector3()).y; };
const topAt = x => { let best = [2.9, 0]; for (const s of slots) if (!s.prop && !s.works && s.kind !== 'lamp' && s.m.visible && s.model && Math.abs(s.x - x) < 14) { const h = topOf(s) * s.m.scale.y; if (h > best[0]) best = [h, s.m.position.z]; } if (x === nextLine()) return [6.7, -2.6]; if (way && (x === way.x || x === TRAVEL.home)) return [ways3.high, -3.2]; if (best[0] < 5 && hiring.some(b => b.g.visible && Math.abs(b.x - x) < 50)) best = [5, best[1] || -3]; return best; }; // above a hiring banner too
const spreadOf = o => o.build > 0 ? (1 - o.build / 4) * (Math.max(edge(-1), edge(1)) + 160) : 1e4;
const grown = x => { const w = town.walls.find(w => w.side === (Math.sign(x) || 1) && w.line > 0 && Math.abs(x) <= LINES[w.line] && Math.abs(x) > LINES[w.line - 1]); return w ? clamp01((w.age * 420 - Math.abs(x) + LINES[w.line - 1]) / 120) : 1; };
const wallOf = x => town.walls.find(w => x <= w.x) || town.walls.at(-1); // the wall that closes this part of the town
const risen = (x, o) => { const t = clamp01((spreadOf(o) - Math.abs(x)) / 120); return t >= 1 ? 1 : 1 - (1 - t) ** 3; };
// Walls and the town hall crack, lose pieces and lean as they lose life (Arnaud, 2026-12-23).
function damaged(s, hurt) {
  s.hurt = s.hurt === undefined || hurt === 0 ? hurt : s.hurt + (hurt - s.hurt) * 0.2; const mesh = s.model.children.find(m => m.name === 'solid'); if (!mesh) return;
  if (s.hurt < 0.03) { if (s.worn && mesh.material === s.worn) mesh.material = MAT.solid; return; }
  s.worn ||= wreck(); s.worn.uniforms2.uHurt.value = Math.min(1, 0.12 + s.hurt * 0.95); mesh.material = s.worn; for (const m of s.model.children) if (m.name === 'leaf') m.visible = s.hurt < 0.6;
}
function dressTown() {
  for (const s of slots) {
    const near = Math.abs(s.m.position.x - focus.x) < 48; let show = near, level = 0, rise = 1;
    if (show && s.tower) { const t = town.towers.find(t => t.x === s.x); show = !!t; if (t) { level = t.stage; rise = clamp01(t.age * 1.6); } }
    else if (show && s.cottage) { const c = town.cottages.find(c => c.x === s.x); show = !!c; if (c) { level = town.stage; rise = clamp01(c.age * 0.9); } }
    else if (show) { const own = s.gate ? town.walls.find(w => w.x === s.x) : s.works && wallOf(s.x), t = own ? 1 - (1 - clamp01((own.raised * 420 - Math.abs(s.x - own.x)) / 120)) ** 3 : risen(s.x, town), o = own || town; level = t > 0 ? o.stage : o.from; rise = t > 0 ? t : 1; if (s.gate) { const w = own; show = !!w; if (w) { s.wall = w; if (w.hp <= 0) level = 'r' + level; rise = Math.min(rise, clamp01(w.age * 1.5)); s.m.position.x = X(s.x) + (w.hit > 0 ? Math.sin(now * 70) * 0.09 : 0); s.m.scale.x = w.side; s.m.rotation.z = w.hp > 0 ? (1 - w.hp / w.max) * 0.09 : 0; /* a damaged wall leans */ } } else { show = inside(s.x) && level >= (s.from || 0); rise = Math.min(rise, grown(s.x)); } }
    if (s.prop && show && way && [TRAVEL.home, way.x].some(x => Math.abs(x - s.x) < 48)) show = false;
    s.m.visible = show && rise > 0.01; if (!s.m.visible) continue; s.m.scale.y = rise;
    if (s.level !== level) { const ruin = typeof level === 'string'; let name = s.prop ? s.kind : ruin ? 'rubble' : `${s.kind}-${level}${s.odd && level > 1 ? 'b' : ''}`; if (!have(name)) { if (s.model || level < 1) { s.m.visible = !!s.model; continue; } name = `${s.kind}-${s.from || 0}`; if (!have(name)) { s.m.visible = false; continue; } } else s.level = level; if (s.model?.userData.model !== name) { if (s.model) s.m.remove(s.model); s.m.add(s.model = model(name)); if (s.kind === 'hall' && M[`vane-${level}`]) { s.vane = model(`vane-${level}`); s.vane.position.set(...M[`vane-${level}`].pivot); s.model.add(s.vane); } } }
    relod(s.model, fine(s.m.position.x)); const life = s.gate ? s.wall : s.kind === 'hall' ? town.hall : null; if (s.vane) s.vane.rotation.z = -now * 0.7; if (life) damaged(s, life.hp > 0 ? 1 - life.hp / life.max : 0);
  }
}
let span = 46; // metres to each side in which people and small things are drawn: what the camera sees and the length of a shadow, see moveCamera
// Sets of simple things, shown where a list says so
function crowd(make, max = 40) { const all = []; return (list, put) => { let n = 0; for (const o of list) { if (n >= max) break; const m = all[n] ||= (() => { const m = make(); scene.add(m); return m; })(); m.visible = true; put(m, o, n++); } for (; n < all.length; n++) all[n].visible = false; }; }
const thing = kind => () => model(kind), group = (...f) => () => { const g = new T.Group(); for (const q of f) g.add(q()); return g; }, seen = (x, r = span) => Math.abs(X(x) - focus.x) < r;

/* ---------- light effects ---------- */
const flameMat = new T.ShaderMaterial({transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: {uTime: shared.uTime}, vertexShader: 'varying vec2 u;varying float k;uniform float uTime;void main(){u=uv;vec4 c=modelMatrix*vec4(0.,0.,0.,1.);k=c.x;vec3 r=normalize(cross(vec3(0.,1.,0.),cameraPosition-c.xyz));vec3 w=c.xyz+r*position.x+vec3(0.,position.y,0.);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
  fragmentShader: `uniform float uTime;varying vec2 u;varying float k;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){vec2 p=vec2(u.x-.5,u.y);float t=uTime*1.7+k;p.x+=(n(vec2(p.y*3.,p.y*2.-t*1.6))-.5)*.34*p.y;float w=.33*pow(max(0.,1.-p.y),.7)*smoothstep(-.02,.16,p.y);float d=abs(p.x)/max(w,.001);float a=step(d,1.);if(a<.5)discard;vec3 c=d>.62?vec3(1.7,.42,.12):d>.34?vec3(2.1,.95,.2):vec3(2.4,1.9,.8);gl_FragColor=vec4(c,1.);}`});
const flame = () => { const m = new T.Mesh(new T.PlaneGeometry(0.85, 1.05), flameMat); m.position.y = 0.8; return m; }, TALL = new T.PlaneGeometry(0.85, 1.05), LOW = new T.PlaneGeometry(0.8, 0.5); // the shader takes the size from the shape, not from the scale
const softTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(0.4, 'rgba(255,255,255,.4)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); const t = new T.CanvasTexture(c); return t; })();
// adds light without touching alpha, which holds the outline strength
const LIGHTEN = {blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor};
const halo = (color, size) => { const s = new T.Sprite(new T.SpriteMaterial({map: softTex, color, transparent: true, depthWrite: false, ...LIGHTEN, fog: false})); s.scale.setScalar(size); return s; };
const beamMat = (color, o = {}) => new T.ShaderMaterial({transparent: true, depthWrite: false, ...LIGHTEN, side: T.DoubleSide, uniforms: {uTime: shared.uTime, c: {value: new T.Color(color)}, a: {value: o.a ?? 1}}, vertexShader: 'varying vec2 u;varying float e;void main(){u=uv;vec4 m=modelViewMatrix*vec4(position,1.);e=abs(dot(normalize(normalMatrix*normal),normalize(m.xyz)));gl_Position=projectionMatrix*m;}', fragmentShader: `uniform vec3 c;uniform float uTime,a;varying vec2 u;varying float e;void main(){float s=.75+.25*sin(u.y*${o.bands ?? 14}.-uTime*3.);gl_FragColor=vec4(c*s*pow(max(0.,1.-u.y),1.4)*smoothstep(0.,.8,e)*${o.sheet ? 'smoothstep(0.,.45,u.x)*smoothstep(1.,.55,u.x)' : '1.'}*a,1.);}`});
const lights = [0, 1, 2, 3].map(() => { const l = new T.PointLight('#ffcf7a', 0, 13, 1.6); l.layers.enable(1); scene.add(l); return l; });

const fires = crowd(() => { const g = group(thing('fire'), flame)(); g.children[1].position.y = 0.88; return g; }, 6), sites = crowd(thing('site'), 14), scaffolds = crowd(thing('scaffold'), 12), marks = crowd(thing('mark'), 8), camps3 = crowd(thing('camp'), 4), purses = crowd(thing('purse'), 40), carriers = [], farms3 = crowd(group(thing('farm'), ...[1, 2, 3].map(n => () => { const g = new T.Group(); for (const z of [-0.569, 0, 0.569]) { const m = thing(`crop-${n}`)(); m.position.set(0, 0.484, z); g.add(m); } return g; })), 8), rubbleRocks = crowd(thing('boss-rock'), 8);
// Four qualities of chest, one model each, by Astra (yes of Arnaud, 2026-12-23), drawn like the enemies. The look before: archive/chests-before-astra.js.
const chestFigures = [], chests3 = CHEST_FILES.map(name => crowd(() => { const f = flat(figure(name), M[name].solid), ring = f.J.float; f.rest = ring?.position.y; chestFigures.push(f); f.root.userData.f = f; return f.root; }, 6));
// Brass platforms that float beside the bridge
// Stairs of light that hang over the road at noon only (rules/turn.js). They flicker before the night comes back.
const stairs = STAIRS.map(l => { const g = new T.Group(), w = l.w * S, m = new T.ShaderMaterial({transparent: true, depthWrite: false, side: T.DoubleSide, fog: false, uniforms: {uTime: shared.uTime, on: {value: 0}}, vertexShader: 'varying vec3 q,n;void main(){q=position;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float uTime,on;varying vec3 q,n;void main(){float top=step(.5,n.y),a=top>.5?.95:.5*smoothstep(-.42,.02,q.y);vec3 c=mix(vec3(1.5,.75,.2),vec3(1.9,1.6,.95),top);float line=smoothstep(.06,.0,abs(fract(q.x*.8+.5)-.5));c+=line*vec3(.6,.5,.2)*top;c*=1.+.18*sin(q.x*3.-uTime*4.);gl_FragColor=vec4(c,a*on);}`}); const slab = new T.Mesh(new T.BoxGeometry(w, 0.42, 1.5).translate(0, -0.21, 0), m), under = new T.Mesh(new T.PlaneGeometry(w * 0.8, 2.6).translate(0, -1.7, 0), new T.ShaderMaterial({transparent: true, depthWrite: false, side: T.DoubleSide, fog: false, uniforms: m.uniforms, vertexShader: 'varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float uTime,on;varying vec2 p;void main(){float s=.5+.5*sin(p.x*40.+sin(uTime+p.x*9.)*2.);gl_FragColor=vec4(1.5,1.,.4,on*.34*p.y*p.y*(.4+.6*s)*smoothstep(0.,.15,p.x)*smoothstep(1.,.85,p.x));}'})); g.add(slab, under); g.userData.m = m; g.position.set(X(l.x + l.w / 2), Y(l.y), 0); g.visible = false; scene.add(g); return g; });
const ruins = RUINS.map(l => { const g = model('ledge-' + l.art); g.position.set(X(l.x + l.w / 2), Y(l.y), 0); scene.add(g); return g; });
// Rifts: a torn ring, a whirl inside, and a curtain of light across the road
const rifts3 = crowd(() => { const g = new T.Group(), f = figure('portal'); f.root.position.z = -1.7;
  const wall = new T.Mesh(new T.CylinderGeometry(0.34, 0.34, 15, 14, 1, true), beamMat('#ff4f9a', {a: 0.34})); wall.position.set(0, 7.5, 0); const sheet = new T.Mesh(new T.PlaneGeometry(14, 9), beamMat('#ff4a8a', {a: 0.26, bands: 22, sheet: true})); sheet.rotation.y = Math.PI / 2; sheet.position.set(0, 4.5, -2.5); const h = halo('#ff5aa8', 6); h.position.set(-0.3, 1.9, -1); g.add(f.root, wall, sheet, h); g.userData = {f, h}; return g; }, 2);
const climb = {k: 0}; let gate3 = null; // the last gate: rises when the dragon has fallen, light fills it when all is still

/* ---------- arrows, coins, loot, sparks ---------- */
// Every arrow has its tip at 0,0,0 and points along +x. [colour, length, thickness]
const ARROWS = {mine: [0xff5a3c, 1.1, 1.25], ally: [0xffc04a, 1.0, 1.05], foe: [0xb04dff, 0.95, 1.2], bolt: [0xffc04a, 1.9, 1.7]}, arrowBody = {}, arrowModel = k => { const [c, long, wide] = ARROWS[k], body = arrowBody[k] ||= arrow(c).children[0], g = new T.Group(), m = body.clone(); m.scale.set(wide, wide, long); m.rotation.y = Math.PI / 2; m.position.x = -long; g.add(m); return g; };
const trailGeo = new T.PlaneGeometry(1, 1); trailGeo.translate(-0.5, 0, 0); const trailMat = c => new T.ShaderMaterial({transparent: true, depthWrite: false, ...LIGHTEN, side: T.DoubleSide, uniforms: {c: {value: new T.Color(c)}}, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;varying vec2 u;void main(){gl_FragColor=vec4(c*u.x*u.x*(1.-abs(u.y-.5)*2.),1.);}'});
const TRAILS = {mine: trailMat('#ff8a5c'), ally: trailMat('#ffe9a8'), foe: trailMat('#b46bff'), bolt: trailMat('#ffe9a8'), star: trailMat('#58b8ff'), charged: trailMat('#ffd23c')};
// In front of the boss your arrows get a wide bright edge and are drawn larger: a thin red arrow is lost on its colours.
const RIM = new T.ShaderMaterial({side: T.BackSide, uniforms: {}, vertexShader: 'void main(){vec4 m=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);m.xy+=n.xy*.055;m.z-=.12;gl_Position=projectionMatrix*m;}', fragmentShader: 'void main(){gl_FragColor=vec4(1.6,1.5,1.2,1.);}'});
const brightRim = arrow => { const m = arrow.clone(); m.traverse(o => { if (o.isMesh) { o.material = RIM; o.castShadow = false; } }); return m; };
const flying = {}; for (const k in ARROWS) flying[k] = crowd(() => { const g = new T.Group(), t = new T.Mesh(trailGeo, TRAILS[k]); t.position.x = -0.5; g.add(arrowModel(k), t); g.userData.t = t; if (k === 'mine') g.add(g.userData.rim = brightRim(g.children[0].children[0])); return g; }, 40);
const batch = (g, mat, max, shadow) => { const m = new T.InstancedMesh(g, mat, max); m.frustumCulled = false; m.castShadow = !!shadow; m.count = 0; scene.add(m); return m; };
const flat3 = (name, max) => { const q = M[name].solid[0]; return batch(q, solid({tag: ''}), max, true); }, coins3 = flat3('coin', 120);
const sparks = batch(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({fog: false}), 700), glassy = batch(new T.TetrahedronGeometry(1, 0), new T.MeshBasicMaterial({fog: false, transparent: true, opacity: 0.85}), 400);
sparks.setColorAt(0, Cc); glassy.setColorAt(0, Cc);
const bags3 = crowd(() => { const g = new T.Group(), m = new T.Sprite(new T.SpriteMaterial({transparent: true, alphaTest: 0.05, fog: false})), h = halo('#fff', 2.2), b = new T.Mesh(new T.CylinderGeometry(0.4, 0.4, 5, 14, 1, true), beamMat('#ffffff', {a: 0.55})); m.position.set(0, 0.66, 0.05); m.scale.setScalar(1.15); m.renderOrder = 5; /* over its own light */ h.position.y = 0.6; b.position.y = 2.5; g.add(m, h, b); g.userData = {m, h, b}; return g; }, 14);
const starMat = new T.ShaderMaterial({transparent: true, depthWrite: false, ...LIGHTEN, side: T.DoubleSide, uniforms: {uTime: shared.uTime}, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);c.xy+=position.xy*length(modelMatrix[0].xyz);gl_Position=projectionMatrix*c;}', fragmentShader: 'uniform float uTime;varying vec2 u;void main(){vec2 p=abs(u);float d=length(p),r=max(0.,1.-d);float s=pow(r,3.)*1.6+pow(max(0.,1.-p.x*9.),2.)*(1.-p.y)*step(p.y,1.)+pow(max(0.,1.-p.y*9.),2.)*(1.-p.x)*step(p.x,1.);gl_FragColor=vec4(mix(vec3(.35,.75,1.6),vec3(1.7,1.7,1.5),r)*s*(.85+.15*sin(uTime*20.)),1.);}'}), starGeo = new T.PlaneGeometry(2, 2);
const star3 = size => { const g = new T.Group(), m = new T.Mesh(starGeo, starMat), t = new T.Mesh(trailGeo, TRAILS.star); m.scale.setScalar(size); t.scale.set(2.4, size * 0.7, 1); g.add(t, m); return g; }, fallen3 = crowd(() => star3(1), 10), spat = crowd(() => star3(0.85), 12); // stars out of the dragon's back, and out of its mouth
const fireball = () => { const g = new T.Group(); g.add(model('boss-rock'), halo('#ff7a30', 2.6), flame()); g.children[0].scale.setScalar(0.6); g.children[2].position.y = 0.35; return g; }, fireballs = crowd(fireball, 8), burning = crowd(() => { const g = new T.Group(); g.add(flame(), flame(), halo('#ff7a30', 2.4)); g.children[0].position.set(-0.22, 0.45, 0); g.children[1].position.set(0.25, 0.36, 0.1); g.children[1].scale.setScalar(0.75); g.children[2].position.y = 0.3; return g; }, 14);
const embers3 = crowd(() => { const g = new T.Group(); g.add(model('seed-bomb'), halo('#ff8a3a', 1.7)); g.children[0].scale.setScalar(1.25); return g; }, 16);
const targets = crowd(() => { const m = new T.Mesh(new T.RingGeometry(0.55, 0.8, 28), new T.MeshBasicMaterial({color: new T.Color(2, 0.15, 0.4), transparent: true, opacity: 0.8, depthWrite: false})); m.rotation.x = -Math.PI / 2; m.position.y = 0.05; return m; }, 8), guard = new T.Mesh(new T.TorusGeometry(1.3, 0.05, 6, 48), new T.MeshBasicMaterial({color: new T.Color(2, 1.5, 0.5)})), shield = new T.Mesh(new T.IcosahedronGeometry(1.35, 2), beamMat('#ffd766', {a: 0.35})); scene.add(guard, shield);

/* ---------- everyone ---------- */
const actors = new Map(), spare = {};
let pastimes = null; // rods, bowls and the pot, once the people are loaded
function actor(o, key, create) { let a = actors.get(o); if (a && a.key !== key) { retire(o, a); a = null; } if (!a) { const f = (spare[key] ||= []).pop() || create(); if (!f) return null; f.key = key; if (!f.root.parent) scene.add(f.root); f.fresh = true; f.z = null; actors.set(o, a = f); } a.used = true; a.root.visible = true; return a; }
function retire(o, a) { a.root.visible = false; spare[a.key].push(a); actors.delete(o); }
let hero = newPerson('sella'); const someone = (o, job, look) => { const name = `${job}-${FACES[look % FACES.length]}`; return actor(o, name, () => newPerson(name)); }; scene.add(hero.root); // null while its file is still on the way
// Her finds show on her. The rules call dressHero() at the start and when she picks something up; she is dressed out of sight and changes when all is ready, in the same place and pose.
const plain = hero; let wears = '', wearing = null;
window.dressHero = async wear => {
  const key = wears = wear.join(); if (wear.every(i => i < 0)) return change(plain, null);
  try { const file = await dressed(wear); if (key !== wears) return file.free(); const next = newPerson(file); await renderer.compileAsync(next.root, camera, scene); if (key === wears) change(next, file); else file.free(); } catch (e) { console.warn('Gear not shown', e); }
};
function change(next, file) {
  if (next === hero) return; const old = hero, gone = wearing; for (const k in next.J) if (old.J[k]) { next.J[k].position.copy(old.J[k].position); next.J[k].quaternion.copy(old.J[k].quaternion); }
  next.yaw = old.yaw; next.z = old.z; next.flash.w = old.flash.w; next.rest(); next.root.position.copy(old.root.position); next.root.rotation.copy(old.root.rotation); next.root.visible = old.root.visible; scene.remove(old.root); scene.add(next.root); hero = next; wearing = file; if (old !== plain) old.root.traverse(o => { if (o.isMesh) { o.skeleton?.dispose(); o.material.dispose(); } }); gone?.free();
}
const stand = (a, x, y, z, dt) => { if (x > edge(1) && !(x > 1080 && x < 1400)) z = Math.max(-1.35, z); /* the bridge is narrow */ a.z = a.z === null ? z : a.z + (z - a.z) * (1 - Math.exp(-dt * 6)); a.root.position.set(X(x), Y(y, x), a.z); };
const flash = (a, v) => { a.flash.w += (v - a.flash.w) * 0.5; };
const move = (a, s, dt) => { if (a.fresh) { a.rest(); a.fresh = false; } a.update(dt, s); };
const WHO = {kip: 'archer', knight: 'knight', oru: 'mender'};
function showPeople(dt) {
  const z = 0;
  const mode = p.hurt > 0.67 ? 'hurt' : p.dodge > 0 ? 'dodge' : p.catching > 0 || p.missed > TUNE.catchMiss - 0.12 ? 'catch' : !p.ground ? 'air' : Math.abs(p.vx) > 20 ? 'run' : 'stand', aim = p.aim ? [p.aim.x || (p.aim.y ? 0 : p.face), p.aim.y] : p.pose > 0 ? p.poseDir : null;
  hero.z ??= 0; stand(hero, p.x, p.y, z, dt); hero.update(dt, {mode, run: p.run, speed: Math.abs(p.vx), vy: p.vy, flip: p.flip > 0 ? p.flip / 0.35 : 0, t: 1 - p.dodge / (TUNE.dodgeTime + K.dodge), aim, drawn: p.aim ? 1 : p.pose > 0.12 ? 0.05 : 0, face: p.dodge > 0 ? p.dodgeDir : p.face, time: now, yaw: aim && !aim[0] ? (p.face > 0 ? 1 : -1) * 1.45 : undefined}); if (p.dodge > 0) hero.root.position.y += 0.2 * Math.sin(Math.PI * clamp01(1 - p.dodge / (TUNE.dodgeTime + K.dodge))); // or her head dips into the ground
  if (gate?.open) { const t = clamp01((p.x - gate.foot) / (gate.x - gate.foot)), on = p.x > gate.foot && p.x < gate.x + 14; if (on || climb.k > 0.01) { climb.k += ((on ? 1 : 0) - climb.k) * (1 - Math.exp(-dt * 14)); const m = hero.root.position; m.z += (0.62 - 2.64 * t * t - m.z) * climb.k; m.y += ((312 - p.y) * S + bend.at(gate.foot) - m.y) * climb.k; } } else climb.k = 0; // up the last stair, which turns away behind the road
  hero.root.visible = state !== 'dead' && !(p.hurt > 0 && p.hurt < 0.67 && p.hurt * 14 % 2 > 1); flash(hero, p.dodge > 0 ? 0.35 : p.hurt > 0.85 ? 0.8 : 0);
  guard.visible = p.catching > 0 && state === 'play'; guard.position.set(X(p.x), Y(p.y, p.x) + 0.95, z); guard.scale.setScalar((TUNE.catchReach + K.catchReach) / 30 * (0.85 + 0.3 * (1 - clamp01(p.catching / 0.2)))); guard.lookAt(camera.position); shield.visible = !!p.shield && state === 'play'; shield.position.set(X(p.x), Y(p.y, p.x) + 0.95, z);
  shared.uPlayer.value.set(X(p.x), Y(p.y, p.x), z);
  carriers.length = 0; const pouch = (a, who) => { if (who.coins > 0) carriers.push([a.root.position, who]); }; // what they carry until they meet you hangs at their belt
  // Children: small ones, then teenagers, then the villager with the same face (models and moves by Astra, approved by Arnaud on 2026-12-23).
  const turned = {run: 1, walk: 1, tag: 1, throw: 1, catch: 1}; for (const f of folk) if (young(f) && !f.inside && seen(f.x)) {
    const a = someone(f, f.job === 'baby' ? 'small' : 'teen', f.look); if (!a) continue; const g = f.game, side = turned[f.act] || g?.ready;
    stand(a, f.x, 312, g?.kind === 'ball' ? -0.75 : -0.3 - f.seed * 0.7, dt); move(a, {pose: playPose, mode: f.act || 'stand', run: f.run * S, t: g?.kind === 'ball' ? clamp01(g.at / BALL.throw) : 0, time: now, seed: f.seed, yaw: side ? f.face * 1.4 : f.face * 0.45}, dt); a.ball = now;
  }
  games.filter(g => g.kind === 'ball' && g.ready && seen(g.a.x)).slice(0, balls.length).forEach((g, i) => {
    const b = balls[i], A = actors.get(g.from), B = actors.get(g.from === g.a ? g.b : g.a), h = q => q && (q.J.held || q.J.foreR).getWorldPosition(new T.Vector3()); if (!A || !B) return; b.used = true; A.root.updateMatrixWorld(true); B.root.updateMatrixWorld(true); const to = h(B), k = clamp01((g.at - BALL.leaves) / (BALL.lands - BALL.leaves)), P = b.root.position, dir = Math.sign(g.a.x - g.b.x);
    if (g.at < BALL.leaves) g.hand = h(A).clone(); P.lerpVectors(g.hand || h(A), to, k); if (k > 0 && k < 1) { P.y += Math.sin(k * Math.PI) * 0.55; b.roll.rotation.z -= dt * 9 * (g.from === g.a ? -dir : dir); }
  });
  for (const b of balls) { b.root.visible = !!b.used; b.used = false; }
  for (const f of folk) if (seen(f.x) && !f.inside && !young(f)) {
    const a = someone(f, f.home ? 'wanderer' : f.job === 'free' ? 'villager' : f.job, f.look), farm = f.job === 'farmer' && f.farm && Math.abs(f.x - f.farm.x) < 80 && f.mode !== 'go', chop = f.mode === 'chop' || f.mode === 'build', fishes = f.mode === 'fish' && f.fish && pastimes; if (!a) continue; a.J.tool.scale.setScalar(fishes ? 0.001 : 1);
    stand(a, f.x, 312, farm ? -4.9 + (f.row || 0) * 0.5 : chop ? -1.9 : (-0.55 - f.seed * 1.1) * (1 - (f.bank || 0)) + 2.66 * (f.bank || 0), dt); move(a, {mode: fishes ? 'fish' : f.mode === 'go' ? 'run' : chop ? 'swing' : f.mode === 'work' ? 'work' : f.mode === 'cheer' ? 'cheer' : f.job === 'free' && !f.task && !f.home && clock.part === 'night' && f.mode === 'stand' && f.seed > 0.4 ? 'sit' : 'stand', run: f.run, speed: f.flee > 0 ? 190 : 100, time: now, seed: f.seed, beat: f.beat, axe: f.mode === 'chop', face: f.face, pull: fishes && f.fish.t > f.fish.bite + 1.2 ? 1 : 0, yaw: fishes ? f.face * 0.62 : f.wet && f.mode === 'go' && f.bank < 1 && f.bank > 0.02 ? f.face * 0.2 : f.mode === 'chop' ? Math.PI - f.face * 0.5 : chop ? f.face * 1.75 : undefined}, dt); flash(a, f.hurt > 1.1 ? 0.8 : 0); pouch(a, f); if (fishes) { a.root.updateMatrixWorld(true); pastimes.fish(f, a, dt, now); }
  }
  if (seen(PRIEST.x)) { const a = someone(PRIEST, 'mender', PRIEST.look), since = now - (p.healed ?? -9); if (a) { stand(a, PRIEST.x, 312, -1.2, dt); move(a, {mode: since < 1.1 ? 'cheer' : 'stand', time: now, seed: 0.4, face: p.x < PRIEST.x ? -1 : 1}, dt); } }
  if (seen(camp.x)) for (const o of camp.guests) { const i = o.seat, way = o.way, a = someone(o, 'wanderer', o.look); if (!a) continue; stand(a, campSpot(o), 312, -1.45, dt); move(a, way > 0 ? {mode: 'run', speed: 70, time: now, seed: i * 0.3, run: 330 - way, face: -1} : {mode: !pastimes ? i < 2 ? 'sit' : 'talk' : ['roast', 'stir', 'eat'][i] || 'talk', says: camp.guests.length > 1 && camp.guests[Math.floor(now / 3.4) % camp.guests.length] === o, time: now, seed: i * 0.3, face: i && i < 4 ? -1 : 1}, dt); if (pastimes && way <= 0 && i < 3) { a.root.updateMatrixWorld(true); pastimes.hold(a, ['roast', 'ladle', 'bowl'][i], 1.45, 0.3 + 0.05 * Math.sin(now * 0.8), i === 1 ? [X(camp.x + 74) + 0.1 + 0.07 * Math.sin(now * 2.6), 0.84, -1.72 + 0.09 * Math.cos(now * 2.6)] : null); } } if (pastimes) { if (seen(camp.x)) pastimes.pot(X(camp.x + 74), -1.75); } // two sit by the fire, the third stands, and they talk in turns
  for (const u of units) if (seen(u.x)) {
    const up = u.lift > 0, high = up && u.tower && u.lift >= deckOf(u.tower), a = u.kind === 'ballista' ? actor(u, u.kind, () => figure('ballista')) : someone(u, WHO[u.kind], u.look); if (!a) continue; u.seed ??= Math.random(); stand(a, u.x, u.y, up ? (u.perch = !u.tower ? u.perch ?? -3.3 : !onWall(u.tower) ? -3.3 + (u.row ? -0.34 : 0.34) : -0.95) : u.kind === 'ballista' ? -1 : -0.4 - u.seed * 1.2, dt); flash(a, u.hurt > 0.5 ? 0.8 : 0); pouch(a, u);
    if (u.kind === 'ballista') { const J = a.J, want = u.face > 0 ? 0.12 : Math.PI - 0.12, near = 1 - Math.exp(-dt * 8), quick = 1 - Math.exp(-dt * 20); a.yaw = (a.fresh ? want : a.yaw + (want - a.yaw) * near); a.fresh = false; a.root.rotation.y = a.yaw; const d = u.mode === 'draw' ? 0.42 : u.mode === 'loosed' ? -0.1 : 0.12; a.pull = (a.pull || 0) + (d - (a.pull || 0)) * quick; J.armL.rotation.y = a.pull; J.armR.rotation.y = -a.pull; J.top.rotation.z += (0.06 - J.top.rotation.z) * quick; J.bolt.position.x = a.joints.find(j => j.name === 'bolt').at[0] - Math.max(0, a.pull - 0.12) * 0.9; J.wheelA.rotation.z = J.wheelB.rotation.z = -u.run * 0.05 / 0.42 * (u.face > 0 ? 1 : -1); J.bolt.scale.setScalar(u.mode === 'loosed' || u.wait > 1.4 ? 0.001 : 1); continue; }
    if (TROOPS[u.kind].melee) { move(a, {mode: u.mode === 'slash' ? 'slash' : u.mode === 'go' ? 'run' : u.guard ? 'guard' : 'stand', t: 1 - u.t / 0.34, run: u.run, speed: 130, time: now, seed: u.seed, face: u.face}, dt); continue; }
    const foe = mobs.length ? mobs.reduce((a, b) => Math.abs(a.x - u.x) < Math.abs(b.x - u.x) ? a : b) : null, shoots = u.mode === 'draw' || u.mode === 'loosed', dy = foe ? middle(foe) - (u.y - 20) : 0, dx = foe ? Math.abs(foe.x - u.x) : 1;
    move(a, {mode: u.mode === 'go' || u.mode === 'climb' ? 'run' : 'stand', run: u.run, speed: 120, time: now, seed: u.seed, face: u.face, yaw: u.mode === 'climb' ? Math.PI : undefined, aim: shoots ? u.lob ? [Math.abs(u.lob.vx), clamp(u.lob.vy, -Math.abs(u.lob.vx) * 2.4, Math.abs(u.lob.vx) * 2.4) || 0.001] : [dx, clamp(dy, -dx * 1.5, dx * 1.5) || 0.001] : null, drawn: u.mode === 'draw' ? clamp01((0.34 - u.t) / 0.2) : 0}, dt);
  }
  // The hare and the deer (by Astra, approved by Arnaud on 2026-12-23) keep to the grass behind the road. At dusk they walk off into the woods.
  for (const b of beasts) if (seen(b.x) && have(b.kind)) {
    const a = actor(b, b.kind, () => { const n = animal(b.kind); n.lod = n.f.lod; if (b.kind === 'hare') n.root.scale.setScalar(1.25); return n; }), gone = b.away * 0.9, want = b.away ? Math.PI * 0.95 : b.face > 0 ? Math.PI / 2 - 0.25 : -Math.PI / 2 + 0.25; if (!a) continue;
    b.yaw = b.yaw === undefined ? want : b.yaw + (want - b.yaw) * (1 - Math.exp(-dt * 9)); a.root.position.set(X(b.x), Y(312, b.x), Math.max(b.x > edge(1) ? -1.45 : -9, -1.0 - b.seed * 0.45 - gone)); a.root.rotation.y = b.yaw; a.lod(fine(X(b.x)));
    a.update(dt, {mode: b.dead ? 'fall' : b.mode, run: b.away ? gone : b.run * S, ...(b.dead ? {t: b.dead} : {})}, a.fresh); a.fresh = false;
    a.f.flash.set(1, 1, 1, b.flash > 0 ? 0.6 : 0); a.f.fade.value = clamp01(Math.max(b.away - 7, b.dead - 3));
  }
  for (const m of mobs) if (seen(m.x) && have(foeFile(m.kind))) { const T0 = MOBS[m.kind], a = actor(m, 'foe' + m.kind + !!m.tough, () => foe(m.kind, m.tough)); m.lane ??= (rnd(m.spawnX, m.sway) - 0.5) * 0.9; stand(a, m.x, m.y, m.lane, dt); const warn = m.mode === 'warn' || m.mode === 'aim'; m.walked = (m.walked || 0) + Math.min(0.6, Math.abs(m.x - (m.was ?? m.x)) * S); m.was = m.x; a.lod(fine(X(m.x))); poseFoe(a, m, {run: m.walked, time: now + m.lane * 7, moving: Math.abs(m.vx) > 4 && m.mode !== 'stun', warn, act: m.mode === 'act', stun: m.mode === 'stun'}, dt); flash(a, m.flash > 0 ? 0.6 : warn && m.t * 12 % 2 < 1 ? 0.28 : 0); a.root.scale.setScalar(m.tough ? 1.1 : 1); }
  purses(carriers, (m, [at, who]) => { m.position.set(at.x - (who.face || 1) * 0.2, at.y + 0.42, at.z + 0.3); m.scale.setScalar(0.5 + Math.min(12, who.coins) * 0.025); });
}
let golem = null; const forms3 = {}; const eyeAt = new T.Vector3();
// Which side the dragon's warnings face: the way it will fly, or the player.
window.AIM = b => b.toSun || (['low', 'lowWarn', 'come', 'cross'].includes(b.mode) ? b.dirX || b.face : Math.sign(p.x - b.x) || b.face);
// Whatever is on the road stays visible in front of the boss (Arnaud, 2026-12-24: "why dont i see my arrow / character when i shoot boss"): only for the question "who covers whom", its depth from BOSS_BACK to BOSS_FRONT is pressed into the space behind the road. It looks the same.
const BOSS_FRONT = 2.5, BOSS_BACK = -5.5, ROAD = -0.3;
function behindRoad(out) { const n = camera.near, f = camera.far, at = z => (f + n) / (f - n) - 2 * n * f / (f - n) / Math.max(1, camera.position.z - z), back = at(BOSS_BACK), k = (at(ROAD) - back) / (at(BOSS_FRONT) - back); out.set(k, back * (1 - k)); }
function showBoss(dt) {
  if (other.hold && !W.round) { const d = sky3.now.dir, k = -camera.position.z / d.z; if (d.z < -0.01) { const q = other.sun ||= {x: 0, y: 0}; q.x = (camera.position.x + d.x * k) / S; q.y = 312 - (camera.position.y + d.y * k) / S; } }
  for (const k in forms3) forms3[k].root.visible = false; { const b = boss, F = EXTRA[b.phase]; // FORMS
    if (F && b.mode !== 'roam' && Math.abs(X(b.x) - focus.x) < 70 && !(b.mode === 'fallen' && !b.crumble)) { const D = forms3[b.phase] ||= (() => { const d = F.make(); scene.add(d.root); return d; })(); D.root.visible = true; D.flash.w = b.flash > 0 ? 0.55 : 0; D.hurt.value += (bossHurt() - D.hurt.value) * (1 - Math.exp(-dt * 5)); behindRoad(D.behind.value); F.pose(D, b, now, dt, b.flash > 0.2 ? Math.sin(now * 60) * 2 : 0); b.skin = null; window.BODY = D; if (D.old && b.phase === 3 && forms3[2]) { const L = forms3[2]; if (b.last?.of !== b) b.last = Object.create(b, {mode: {value: 'roar'}, phase: {value: 2}, of: {value: b}, toSun: {value: Math.sign((other.sun?.x ?? b.x - 1) - b.x) || -1}}); L.root.visible = true; L.flash.w = 0; wyrm.pose(L, b.last, now, dt, 0); if (golem) golem.root.visible = false; return; } /* the lion flies up and swallows the sun, then the serpent breaks out of it */ if (!D.old) { if (golem) golem.root.visible = false; return; } } else window.BODY = null; }
  const b = boss, near = Math.abs(X(b.x) - focus.x) < 70 && !(b.mode === 'fallen' && !b.crumble); if (near && have('dragon-body') && have('dragon-head')) golem ||= (() => { const g = dragon(); scene.add(g.root); return g; })(); if (golem) golem.root.visible = near;
  if (near && golem) { golem.flash.w = b.flash > 0 ? 0.55 : 0; golem.hurt.value += (bossHurt() - golem.hurt.value) * (1 - Math.exp(-dt * 5)); behindRoad(golem.behind.value); poseDragon(golem, b, now, dt, b.flash > 0.2 ? Math.sin(now * 60) * 2 : 0); if (b.mode === 'fallen') { if (b.skin) b.skin = null; } else { const L = golem.spine.line; if (!b.skin) Object.defineProperty(b, 'skin', {value: Array.from({length: L.length + 1}, () => ({x: 0, y: 0})), writable: true, configurable: true}); /* hidden from the play recorder: it moves in every picture */ const k = b.skin, put = (o, q) => { o.x = q.x / S; o.y = 312 - q.y / S; }; put(k[0], golem.head.J.eyeL.getWorldPosition(eyeAt)); for (let i = 0; i < L.length; i++) put(k[i + 1], L[i].p); } } else if (b?.skin) b.skin = null;
  if (gate && !gate3 && have('way-out')) { const f = figure('way-out'), h = halo('#ffe2b0', 9); f.J.stair.at = f.J.stair.position.clone(); h.position.set(1.7, 6, -2.4); gate3 = {root: f.root, J: f.J, open: 0, halo: h}; f.root.add(h); scene.add(f.root); }
  if (gate3) { gate3.root.visible = !!gate && seen(gate.x, 120); if (!gate) gate3.open = 0; else { gate3.open += ((gate.open ? 1 : 0) - gate3.open) * (1 - Math.exp(-dt * 1.6)); const up = clamp01((b.fell - b.crumble) / (b.fell - 0.1)); gate3.root.position.set(X(gate.foot) + 4.33, bend.at(gate.foot) - 11 * (1 - soft3(clamp01(up / 0.5))), 0); FILES.wayOut(gate3.J, up); gate3.halo.visible = gate3.open > 0.03; gate3.halo.scale.setScalar(9 * gate3.open + 0.01); } }
  morning.k += ((gate?.open ? 1 : 0) - morning.k) * (gate ? 1 - Math.exp(-dt * 0.55) : 1); if (morning.k < 0.001) morning.k = 0;
}
const soft3 = t => t * t * (3 - 2 * t);
function showThings(dt) {
  ringsOfLight.update(other.globe ? rings.filter(g => g.boss) : gate ? rings.filter(g => Math.abs(g.x - gate.x + 40) > 130) : rings, focus.x, dt); // no ring where the last stair stands
  const list = fn => fn.filter(o => seen(o.x));
  fires([TOWN.fire, camp.x + 74].filter(x => seen(x)), (m, x) => { const low = pastimes && x !== TOWN.fire; m.position.set(X(x), 0, x === TOWN.fire ? -1.9 : -1.75); m.children[1].position.y = low ? 0.68 : 0.88; m.children[1].geometry = low ? LOW : TALL; }); // low: a pot hangs over it
  camps3([camp].filter(c => seen(c.x)), (m, c) => m.position.set(X(c.x), 0, -1.85)); // its stones sit under the fire above
  const free = town.build <= 0, empty = free ? [...towerSpots().map(x => [x, -3, 1]), ...farmPlots().map(x => [x, -3.6, 1.5]), ...(wayPlot() && !jobAt('way') ? [[wayPlot(), -3.2, 1.7]] : [])].filter(o => seen(o[0])) : []; sites(empty, (m, [x, z, s]) => { m.position.set(X(x), 0, z); m.scale.setScalar(s); });
  const work = jobs.filter(j => seen(j.x)); scaffolds([...work.filter(j => !j.tree).flatMap(j => j.wide ? [[j.x - 60, -2.3], [j.x + 60, -2.3]] : [[j.x, -2.7]]), ...town.walls.filter(w => w.hp > 0 && !STAGES[w.stage].top && w.age > 1 && seen(w.x)).map(w => [w.x - 24, -2.2])], (m, [x, z]) => m.position.set(X(x), Y(312, x), z)); marks(work.filter(j => j.tree), (m, j) => { const i = trees.findIndex(t => t.x === j.x); m.position.set(X(j.x), Y(312, j.x), i < 0 ? -3.4 : -3.3 - rnd(i, 60) * 2.6); });
  farms3(farms.filter(f => seen(f.x)), (m, f) => { m.position.set(X(f.x), 0, -4.4); m.scale.setScalar(1 - (1 - clamp01(f.age / 1.2)) ** 3); const k = clamp01(f.grow), n = k < 0.34 ? 1 : k < 0.8 ? 2 : 3; for (let i = 1; i < 4; i++) m.children[i].visible = i === n; m.children[n].visible = !lost(f); m.children[1].scale.y = [0.4 + 1.6 * k, 0.55 + 0.55 * k, 1][n - 1]; }); // behind a broken wall the field lies bare
  showEye(dt); ways3.show(way && [TRAVEL.home, way.x].filter(x => seen(x, 60)), still, dt);
  chests3.forEach((put, q) => put(list(chests).filter(c => c.q === q), (m, c) => {
    const f = m.userData.f, {lid, loot, float} = f.J, fresh = f.of !== c, k = fresh ? 1 : 1 - Math.exp(-dt * 7); f.of = c; f.lod(fine(X(c.x))); m.position.set(X(c.x), Y(c.y, c.x), -0.95); lid.rotation.x += ((c.open ? -1.75 : 0) - lid.rotation.x) * k;
    f.full = c.open ? fresh ? 0 : Math.max(0, f.full - dt * 1.6) : 1.5; loot?.scale.setScalar(Math.max(0.0001, Math.min(1, f.full))); // the coins fly out once the lid is up
    if (float) float.position.y = f.rest + (still ? 0 : 0.018 * Math.sin(now * 1.3)); }));
  rifts3(rifts.filter(r => r.open && seen(r.x, 60)), (m, r) => { const {f, h} = m.userData; m.position.set(X(r.x) + (r.hit > 0 ? Math.sin(now * 80) * 0.08 : 0), Y(312, r.x), 0); FILES.portal?.(f, now); f.flash.w = r.hit > 0.15 ? 0.5 : 0; h.scale.setScalar(5 + Math.sin(now * 3) * 0.5); });
  
  stairs.forEach((g, i) => { const l = STAIRS[i], on = !W.round && Math.abs(g.position.x - focus.x) < 50; g.visible = !!on; if (!on) { g.userData.up = 0; return; } const u = g.userData; if (!u.art) { u.art = noon3.step(l.w * S); if (u.art) { g.children[0].visible = false; g.add(u.art); } } u.up = Math.min(1, (u.up || 0) + dt / 0.5); if (u.art) { const k = Math.min(1, Math.max(0.001, u.up * 1.8 - l.light * 0.3)), e = 1 - (1 - k) ** 3; u.art.scale.set(l.w * S / u.art.userData.long * e, e, e); u.art.position.y = (1 - e) * -1.4; } u.m.uniforms.on.value = Math.min(1, Math.max(0, u.up * 1.5 - l.light * 0.2)); });
  noon3.update(!!other.noon && !W.round, focus.x, now, dt, other.hold);
  ruins.forEach((g, i) => { g.visible = !W.round && Math.abs(g.position.x - focus.x) < 50; });
  // flying things
  const put = (m, a, z, trail) => { m.position.set(X(a.x), Y(a.y, a.x), z); m.rotation.set(0, 0, -a.a); m.userData.t.visible = trail > 0 && !a.still; m.userData.t.scale.set(trail, 0.22, 1); };
  const planted = a => a.mode === 'planted'; flying.mine(arrows.filter(a => seen(a.x)), (m, a) => { const by = planted(a) || boss.mode !== 'fallen' && Math.abs(a.x - boss.x) < 220 && a.y > boss.y - 330; m.userData.rim.visible = by; m.scale.setScalar(by ? 1.35 : 1); if (planted(a)) { const dir = Math.cos(a.a) < -0.01 ? -1 : 1, slip = a.hold - a.age < 1.5 ? Math.sin(now * 30) * 0.08 : 0; put(m, {x: a.x - Math.cos(a.a) * 9 + dir * 11, y: a.y + 1, a: dir > 0 ? slip : Math.PI + slip}, 0.95, 0); m.rotation.y = dir * 0.28; } else put(m, a, a.mode === 'stuck' && a.rests ? 0.1 : 0, a.mode === 'fly' || a.mode === 'home' ? Math.min(2.6, a.age * 26) : a.mode === 'orbit' ? 0.9 : 0); const hot = a.mode === 'orbit' && a.round >= 1; m.userData.t.material = hot ? TRAILS.charged : TRAILS.mine; if (hot) { m.userData.rim.visible = true; m.scale.setScalar(1.35); } });
  const side = (s, k) => { s.z ??= s.ally ? (s.y < 290 ? -3 : -0.8) : 0; s.z *= Math.exp(-dt * 7); flying[k]; return s.z; };
  flying.ally(shots.filter(s => s.ally && !s.pierce && seen(s.x)), (m, s) => put(m, s, side(s), 1.6)); flying.bolt(shots.filter(s => s.pierce && seen(s.x)), (m, s) => put(m, s, side(s), 3)); flying.foe([...shots, ...fallen].filter(s => !s.ally && !s.star && seen(s.x)), (m, s) => put(m, s, 0, 1.4)); spat(shots.filter(s => s.star && seen(s.x)), (m, s) => { m.position.set(X(s.x), Y(s.y, s.x), 0); m.rotation.z = -s.a; });
  embers3(list(embers), (m, e) => { m.position.set(X(e.x), Y(e.y, e.x), 0); m.children[0].rotation.set(now * 3 + e.x, 0, now * 5); });
  burning(list(flames), (m, f) => { m.position.set(X(f.x), Y(312, f.x), 0.2); m.scale.setScalar(Math.min(1, f.t * 2) * 1.15); }); fireballs(list(rocks.filter(r => r.fire)), (m, r) => { m.position.set(X(r.x), Y(r.y, r.x), 0); m.children[0].rotation.set(now * 6 + r.goal, 0, now * 8); }); fallen3(list(rocks.filter(r => r.star)), (m, r) => { m.position.set(X(r.x), Y(r.y, r.x), 0); m.rotation.z = -Math.atan2(r.vy, r.vx); }); rubbleRocks(list(rocks.filter(r => !r.fire && !r.star)), (m, r) => { m.position.set(X(r.x), Y(r.y, r.x), 0); m.rotation.set(now * 5, now * 3, 0); }); targets(rocks, (m, r) => { m.position.set(X(r.goal), Y(GROUND_Y, r.goal) + 0.05, 0); m.scale.setScalar(1 + Math.sin(now * 12) * 0.12); });
  bags3(list(bags), (m, b) => { const u = m.userData, c = RARITY[b.i % 4].color; m.position.set(X(b.x), Y(b.y, b.x) + (b.ground ? 0.12 + (still ? 0 : Math.sin(now * 2 + b.x) * 0.06) : 0), 0.1); const t = icon(b.slot, b.i); if (u.m.material.map !== t) { u.m.material.map = t; u.m.material.needsUpdate = true; } if (!b.warm) { b.warm = true; warm(b.slot, b.i, SLOTS.map(s => run.gear[s] ?? -1)); } u.h.material.color.set(c); u.b.material.uniforms.c.value.set(c); u.b.visible = b.ground; m.scale.setScalar(clamp01((TUNE.bagLife - b.age) / 1.5) || 0.001); });
  let n = 0; for (const c of coins) if (n < 120 && seen(c.x)) { D.position.set(X(c.x), Y(c.y, c.x), 0.25 + (rnd(c.x | 0) - 0.5) * 0.5); D.rotation.set(0, c.age * 5, 0); D.scale.setScalar(1); D.updateMatrix(); coins3.setMatrixAt(n++, D.matrix); } coins3.count = n; coins3.instanceMatrix.needsUpdate = true;
  let a = 0, g = 0; for (const b of bits) { if (b.text) continue; b.z ??= (Math.random() - 0.5) * 0.8; b.vz ??= (Math.random() - 0.5) * 3.4; b.z += b.vz * dt; D.position.set(X(b.x), Math.max(0.03, Y(b.y, b.x)), b.z); D.rotation.set(b.life * 7 + b.z * 9, b.life * 5, b.z * 5);
    if (b.glass) { if (g < 400) { D.scale.setScalar(b.r * 0.045 * Math.min(1, b.life * 3)); D.updateMatrix(); glassy.setMatrixAt(g, D.matrix); glassy.setColorAt(g++, Cc.set(b.c).multiplyScalar(1.5)); } } else if (a < 700) { D.scale.setScalar(b.r * 0.04 * Math.min(1, b.life * 5)); D.updateMatrix(); sparks.setMatrixAt(a, D.matrix); sparks.setColorAt(a++, Cc.set(b.c).multiplyScalar(1.4)); } }
  sparks.count = a; glassy.count = g; for (const m of [sparks, glassy]) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
}

/* ---------- day, dusk and night ---------- */
const sunDir = new T.Vector3(), water = {deep: ['#0d5c92', '#3a3a8c', '#0a2a66'], sky: ['#4a86d8', '#a27ad0', '#34509c'], tint: ['#7fe4ff', '#e0b0ff', '#6fc8ff']}, mixed = (to, list, L) => L <= 1 ? to.set(list[0]).lerp(Cc.set(list[1]), L) : to.set(list[1]).lerp(Cc.set(list[2]), L - 1);
let hourNow = null; const GOLD = {deep: '#d0641a', sky: '#ffd68a', tint: '#ffd98c'}; // at noon the canal is molten gold
// The sun shows how much of the day is left, the moon does it at night (Arnaud, 2026-12-23: rises in the east, right, sets in the west, left). A night has no fixed length: the moon slows down on its way and goes when the night is over.
const path = {sun: 0, moon: 0, wide: 0.4, day: -1};
function skyPath(dt) {
  const time = awake() || gate, sun = time ? 0.66 : clock.part === 'day' ? clock.t / (TUNE.day + TUNE.dusk) : clock.part === 'dusk' ? (TUNE.day + clock.t) / (TUNE.day + TUNE.dusk) : 1, moon = clock.part === 'night' ? 1 - Math.exp(-(clock.t + 9) / 75) : clock.part === 'day' ? path.moon : 0.08;
  if (path.day !== clock.day || views.snap || views.fresh) { path.day = clock.day; path.sun = sun; path.moon = clock.part === 'day' ? path.moon : moon; } const ease = 1 - Math.exp(-dt * 0.9); path.sun += (sun - path.sun) * ease; path.moon += (moon - path.moon) * ease; path.wide = Math.atan(Math.tan(17 * Math.PI / 180) * Math.min(2.4, camera.aspect)) * 0.86; path.wide = lerp(path.wide, 1.35, eye.close); // seen from behind her, the sun rises straight ahead
  return clock.part === 'night' || time ? 0 : 0.6 * smooth(0.76, 0.92, path.sun); // violet before the monsters come
}
function light(L, title) { // 0 day, 1 dusk, 2 night
  L = Math.max(0, Math.min(2, L)); const n = hourNow = sky3.hour({dusk: clamp01(L), night: clamp01(L - 1), mood: moodAt(focus.x), path}); sky3.u.t.value = shared.uTime.value; if (frameNo % 6 === 1 || views.fresh) { views.fresh = false; sky3.mirror(scene); } scene.environmentIntensity = 0.8;
  sunDir.copy(n.light); shared.uSunDir.value.copy(n.light); shared.uSunCol.value.copy(n.sun).multiplyScalar(n.strength * 0.3); shared.uNight.value = clamp01(L * 0.8 - 0.35); scene.fog.near = KEYS.reduce((v, k) => lerp(v, MIST[k][0], mood[k]), OPEN[0]); scene.fog.far = KEYS.reduce((v, k) => lerp(v, MIST[k][1], mood[k]), OPEN[1]);
  sun.color.copy(n.sun); sun.intensity = n.strength; sky.color.copy(n.hemi[0]); sky.groundColor.copy(n.hemi[1]); sky.intensity = n.power; scene.fog.color.copy(n.fog); screen.exposure = n.exposure;
  const half = behind ? 30 : 26; sun.target.position.set(focus.x, 0, -3); const step = half * 2 / sun.shadow.mapSize.x; sun.target.position.x = Math.round(sun.target.position.x / step) * step; sun.position.copy(sun.target.position).addScaledVector(sunDir, 60);
  // the nearest lamps and fires really light their surroundings
  const dark = clamp01(L * 0.6 - 0.2), all = []; const add = (x, y, z, c, a, r = 13) => a > 0.02 && seen(x, 34) && all.push([X(x), y, z, c, a, r, Math.abs(X(x) - focus.x)]);
  for (const x of TOWN.lamps) if (inside(x)) add(x, 2.5, -0.5, '#ffc76a', dark * 0.8); const fl = still ? 1 : 0.92 + 0.08 * Math.sin(now * 11); for (const x of [TOWN.fire, camp.x + 74]) add(x, 1, -1.2, '#ff9a48', dark * 1.2 * fl); for (const r of rifts) if (r.open) add(r.x, 2.2, 0.8, '#ff5aa8', 0.35 + dark * 0.9); if (way) for (const x of [TRAVEL.home, way.x]) add(x, 1.9, -1.6, ways3.colour(), (0.3 + dark * 1.1) * clamp01(way.age)); if (orb.at) add(orb.at[0], Math.max(1.2, Y(orb.at[1])), 1, eye3?.light() || '#ffc36a', 1.3); for (const g of rings) add(g.x, 1.6, 0.9, g.call > 0 ? '#ffb040' : '#58d8ff', g.glow * (0.32 + 0.25 * g.lit), 8); for (const e of embers) add(e.x, Y(e.y, e.x), 0, '#ff6a7a', 0.6, 7); add(p.x + p.face * 14, 2.4, 1.6, '#c4d6ff', dark * 0.42, 9);
  all.sort((a, b) => a[6] - b[6]); for (const k in water) mixed(W.canal.uniforms[k].value, water[k], L); if (morning.noon) for (const k in GOLD) W.canal.uniforms[k].value.lerp(Cc.set(GOLD[k]), 0.92); W.canal.glow(all.slice(0, 8).map(o => ({x: o[0], y: o[1], z: o[2], colour: o[3], strength: o[4] * 0.9})));
  lights.forEach((l, i) => { const o = all[i]; l.visible = true; if (!o) { l.intensity = 0; return; } l.position.set(o[0], o[1], o[2]); l.color.set(o[3]); l.intensity = o[4] * 16; l.distance = o[5]; });
}

/* ---------- the camera: from the side like the 2D game, or behind Sella ---------- */
const focus = new T.Vector3(), eye = {x: 0, y: 4.6, turn: 0, close: 0, far: 0, dir: 1, back: 0, px: 0, py: 0}; let behind = false;
export const views = {top: topAt, eyeTop: () => [eye3?.root.visible ? eye3.top() : 6, -2.7], get behind() { return behind; }, set behind(v) { behind = v; }, camera, project(x, y, z = 0) { if (warp.k && warp.at) { const o = warp.to(x, y, z, warp.at.x, 0, V3p); return [(o.x - camera.position.x) / camera.position.z * warp.b[2] / 2 + 0.5, 0.5 - (o.y - camera.position.y) / camera.position.z * warp.b[3] / 2, true]; } V.set(x, y, z).project(camera); return [(V.x + 1) / 2, (1 - V.y) / 2, V.z < 1]; }, snap: true};
const V3p = {x: 0, y: 0}, goodbye = {t: 0}, V3c = new T.Color();
const guideZoom = dist => guide ? Math.max(1, guide.wide * S / (dist * (camera.aspect < 1.6 ? 1.6 / camera.aspect : 1) * Math.tan(17 * Math.PI / 180) * camera.aspect)) : 1; // how far to step back to see that much
function moveCamera(dt) {
  const ease = r => views.snap ? 1 : 1 - Math.exp(-dt * r), fight = awake() && Math.abs(boss.x - p.x) < 460 ? 1 : 0, danger = fight || mobs.some(m => Math.abs(m.x - p.x) < 420) ? 1 : 0; W.castle.visible = true; screen.last.uniforms.white.value = 0;
  if (state === 'ending' && ending >= 1.2 || state === 'won') {
    const t = state === 'won' ? 7 + (goodbye.t += dt) : ending, k = smooth(1.2, 6.5, t), x = X(gate?.x ?? p.x) + 6; camera.fov = 46; camera.position.set(x - 14 + t * 0.35, lerp(4, 13, k), lerp(23, 20, k)); camera.lookAt(x - 7 + t * 0.2, lerp(5, 9, k), -30); camera.updateProjectionMatrix(); focus.set(x, 6, 0); screen.last.uniforms.white.value = 1 - smooth(1.2, 2.4, t); return; } // through the gate: a last look over the clouds in the morning
  goodbye.t = 0; W.castle.userData.relod(1 + quality3.coarse); W.castle.userData.first.value = 0; if (state === 'ending') screen.last.uniforms.white.value = ending / 1.2;
  eye.close += ((behind ? 1 : 0) - eye.close) * ease(3.2); eye.back = p.face !== eye.dir && Math.abs(p.vx) > 40 ? eye.back + dt : 0; if (eye.back > 0.45) { eye.dir = p.face; eye.back = 0; } if (behind && awake() && fight) eye.dir = Math.sign(boss.x - p.x) || eye.dir;
  eye.turn += (eye.dir - eye.turn) * ease(2.6); eye.far += ((fight ? 1 : danger ? 0.24 : 0) - eye.far) * ease(1.6); eye.px += (X(p.x) - eye.px) * ease(9); eye.py += (Y(p.y, p.x) - eye.py) * ease(5); eye.x += (X(cam + 320) - eye.x) * ease(12); if (trip?.mode === 'back' && Math.abs(X(p.x) - eye.px) > 20) { eye.x = X(cam + 320); eye.px = X(p.x); }
  // Led to another place (rules: guide): the eye glides there and steps back a little, or is simply there if it is far
  const G = guide, led = !G ? 0 : G.far ? +(G.t > G.go && G.t < G.go + G.stay) : smooth(0, G.go, G.t) * (1 - smooth(G.go + G.stay, G.go * 2 + G.stay, G.t));
  const k = smooth(0, 1, eye.close) * (1 - led), yaw = eye.turn * 1.12 * k, sideDist = lerp(21.5, 34, eye.far), dist = lerp(sideDist, 8.2 + eye.far * 11, k) * (1 + led * 0.12), wide = camera.aspect < 1.6 ? 1.6 / camera.aspect : 1, lens = Math.min(wide, 1.7), back = wide / lens; // a narrow window gets a wider lens, so that the camera stays over the water
  const wideHalf = sideDist * wide * Math.tan(17 * Math.PI / 180) * camera.aspect; eye.room = (eye.room ?? 0) + ((gate ? 7 : 0) - (eye.room ?? 0)) * ease(1.6); // room to the right of the map's end, more once the stairs stand there
  const side = Math.max(Math.min(eye.x, X(WORLD.max) + 0.6 + eye.room - wideHalf), X(LEFT) - 0.6 + wideHalf); // the invisible wall stays at the left edge, on any screen
  const cx = lerp(lerp(side, eye.px + eye.turn * 1.9, k), G ? Math.max(X(G.x), X(LEFT) - 0.6 + dist * wide * Math.tan(17 * Math.PI / 180) * camera.aspect) : 0, led), cy = led * (G ? (guideZoom(sideDist) - 1) * 2.6 : 0) + lerp(lerp(camera.aspect < 1.6 ? 3.25 : 2.75, 6.9, eye.far) + eye.py * lerp(0.42, 0.25, eye.far), eye.py * lerp(1, 0.6, eye.far) + 2.15 + eye.far * 4.2, k), high = lerp(1.35, 1.25 - eye.far * 1.5, k);
  camera.fov = lerp(34, 50, k); if (led || lens > 1) camera.fov = 2 * Math.atan(Math.tan(camera.fov * Math.PI / 360) * lens * (1 + led * (guideZoom(sideDist * 1.12) - 1))) * 180 / Math.PI; /* a wider eye, not further back: trees stand on the near side of the water */ focus.set(cx, cy, 0); const sh = still ? 0 : shake * 0.02; camera.position.set(cx - Math.sin(yaw) * dist * back, Math.max(0.8, cy + high), Math.cos(yaw) * dist * back + lerp(0, 0.7, k)).add(V.set((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh, 0)); camera.lookAt(cx + sh * (Math.random() - 0.5), cy, 0); camera.updateProjectionMatrix();
  const along = clamp01((p.x - WORLD.min) / (WORLD.max - WORLD.min)); placeCastle(lerp(0.235 - along * 0.1, 1.33, k), lerp(860 - along * 200, 560, k), lerp(7.7 + along * 0.6, 5.6, k), 1, 0.32 - along * 0.1); views.snap = false;
}
// The road as a round planet: the eye looks straight ahead at its middle. curl: 0 = the straight road, 1 = the planet.
const RADIUS = 3 * 270 * S / (2 * Math.PI), curl = {k: 0};
function planetEye(dt) {
  const k = curl.k; if (W.round !== k > 0) { W.globe(k > 0); { const s = W.canal.uniforms.style.value; curl.shine ??= s.x; s.x = k > 0 ? curl.shine * 0.06 : curl.shine; } /* the round canal hardly mirrors: it shows its own light */ seenAt = 1e9; wasFree = null; } if (!k) { warp.k = 0; return; } W.wetAt(X(p.x)); const R = RADIUS / Math.max(0.02, k), tan = Math.tan(17 * Math.PI / 180), high = 9.2, far = Math.max(high, (RADIUS + 4.6) / camera.aspect) / tan, px = X(p.x), side = camera.position, z = lerp(side.z, far, k), y = lerp(side.y, 7.8 - far * tan, k), x = lerp(side.x, px, k), up = 1 / tan;
  camera.fov = 34; camera.position.set(x, y, z); camera.rotation.set(0, 0, 0); camera.updateProjectionMatrix(); const see = [tan * camera.aspect, tan], P = camera.projectionMatrix.elements; // what one sees; the camera itself looks wider, so that nothing is left out that bends into the picture
  P[0] = 1 / 1.6 / Math.max(1, camera.aspect); P[5] = 1 / 1.6; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); camera.updateMatrixWorld(); warp.k = 1 / R; warp.set(camera, px, 0, see); focus.set(px, 0, 0); warp.at = {x: px, see};
}
// The world turns over: it folds flat along the water and opens again as its other side. FOLD: 1 open, 0 flat. NOON: which side.
const LINE = {noon: new T.Color(1, 0.86, 0.5), night: new T.Color(0.45, 0.75, 1)}, BEHIND = {noon: new T.Color(0.98, 0.62, 0.25), night: new T.Color(0.05, 0.07, 0.3)};
function foldWorld() {
  const L = screen.last.uniforms, open = folding(), f = window.FOLD ?? open * open * (3 - 2 * open), side = window.NOON ?? other.noon, dark = other.dark > 0.5 || window.CURLK > 0.5 ? 1 : 0, to = (window.NEXT ?? other.to ?? side) ? 'noon' : 'night'; if (morning.eclipse !== dark) { morning.eclipse = dark; views.fresh = true; } if (morning.noon !== side) { morning.noon = side; views.fresh = true; }
  V.set(focus.x, -0.5, 2.7).project(camera); L.fold.value.set(clamp01((V.y + 1) / 2), f); L.lineC.value.copy(LINE[to]); L.skyC.value.copy(BEHIND[to]);
}
function placeCastle(angle, dist, up, size, haze) { const c = W.castle, bob = still ? 0 : Math.sin(performance.now() / 2600) * 1.2; c.position.set(camera.position.x + Math.sin(angle) * dist, camera.position.y + Math.tan(up * Math.PI / 180) * dist - 22 + bob, camera.position.z - Math.cos(angle) * dist); c.rotation.y = -angle + 0.35; c.scale.setScalar(size); c.userData.hazeAmount.value = haze; }

/* ---------- one picture ---------- */
const nearestTo = x => builders().sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
// The drawn look of everyone: two clear steps of light, and a thin line round them that fits the distance.
function drawnLight() {
  camera.updateMatrixWorld(); const one = (a, up, high) => { if (a?.lit && a.root.visible) a.lit(camera, renderer, V.copy(a.root.position).setY(a.root.position.y + up), hourNow, high); };
  elf3?.lit(camera, renderer, hourNow); one(hero, 0.9); one(golem, 0); for (const k in forms3) if (forms3[k].root.visible) forms3[k].lit(camera, renderer, V.copy(forms3[k].root.position), hourNow); for (const f of chestFigures) one(f, 0.4, 1); for (const a of actors.values()) one(a, 0.9); for (const b of balls) one(b, 0.1); eye3?.lit(camera, renderer, hourNow); ways3.lit(camera, renderer, hourNow, V);
}
let wasFree = null, seenAt = 1e9, lastTrees = '', frameNo = 0;
export const quality = {level: 0, set(n) { this.level = n; resize(); W.thick([1, 0.667, 0.378, 0.2][n]); quality3.coarse = n > 1 ? 1 : 0; detail.lines = n < 3; W.canal.setQuality(['high', 'medium', 'medium', 'low'][n]); quality3.near = [1, 0.8, 0.6, 0.45][n]; screen.shade = n > 2 ? 0 : 0.8; screen.antialias(n > 2 ? 0 : 4); const s = n > 1 ? 1024 : 2048; if (sun.shadow.mapSize.x !== s) { sun.shadow.mapSize.set(s, s); sun.shadow.map?.dispose(); sun.shadow.map = null; } W.water.getRenderTarget().setSize(...[[960, 540], [800, 450], [512, 288], [320, 180]][n]); }};
export function resize() { const b = canvas.parentElement, w = b.clientWidth || innerWidth, h = b.clientHeight || innerHeight, most = [1.75, 1.25, 1, 0.75][quality.level], r = Math.min(devicePixelRatio || 1, most, Math.sqrt(3.4e6 / (w * h))); renderer.setPixelRatio(1); renderer.setSize(Math.round(w * r), Math.round(h * r), false); screen.size(canvas.width, canvas.height); camera.aspect = w / h; camera.updateProjectionMatrix(); }
// The title screen: opened when it is first asked for, put away when the level is drawn again. The level then comes out of the white it ended in.
let night = null, opening = null, arrive = 0;
export const titleReady = () => opening ||= openTitle({scene, camera, renderer, screen, sun, hemi: sky, sky: sky3, lamps: lights, W, land, still, quality: quality3, makeRings, light(x) { focus.set(x, 3, 0); path.sun = 0.13; path.moon = 0; views.fresh = views.fresh || frameNo++ % 6 === 0; light(0.1, true); return hourNow; }}).then(n => { night = n; });
export const titleOn = (event, i) => night?.on(event, i);
function endTitle() { if (!night) return; night.end(); night = opening = null; views.snap = views.fresh = true; lastTrees = ''; seenAt = 1e9; arrive = window.KEEP ? 0 : 1; }
// Paradise, the party after the last boss: its own scene (paradise.js), opened over the level and put away when a new run starts.
let party = null; export const partyNow = () => party;
export async function partyReady(o = {}) { if (party) return party; await rest; return party ||= await openParadise({scene, camera, renderer, screen, sky: sky3, lamps: lights, still, ...o, lit(x) { focus.set(x, 3, 0); path.sun = 0.80; path.moon = 0; path.wide = 0.42; views.fresh = views.fresh || frameNo++ % 6 === 0; behind = false; light(0, true); return hourNow; }}); }
export function endParty() { if (!party) return; party.end(); party = null; views.snap = views.fresh = true; lastTrees = ''; seenAt = 1e9; }
export function draw3(dt, showTitle) {
  dt = Math.min(dt, 0.1); if (showTitle) { titleReady(); night?.draw(dt); return; }
  if (party && (state === 'paradise' || state === 'paused')) { party.draw(state === 'paused' ? 0 : dt); return; }
  if (opening && !night) return; endTitle(); frameNo++; const t = state === 'won' ? performance.now() / 1000 : now;
  shared.uTime.value = still ? 0 : t; shared.uWind.value = still ? 0 : 0.45; moveCamera(dt); curl.k = window.CURLK ?? (other.globe ? Math.max(0.03, soft3(other.curl)) : 0); if (other.moved !== curl.moved) { const d = X(other.moved - (curl.moved ?? other.moved)); curl.moved = other.moved; eye.x += d; eye.px += d; } planetEye(dt); foldWorld(); if (arrive > 0) { arrive = Math.max(0, arrive - Math.min(dt, 0.05) / 1.3); screen.last.uniforms.white.value = arrive * arrive * (3 - 2 * arrive); } views.white = arrive; shared.uCam.value = focus.x;
  shared.uTownL.value = X(-edge(-1)); shared.uTownR.value = X(edge(1)); shared.uStage.value = town.stage; shared.uFrom.value = town.from; shared.uSpread.value = X(spreadOf(town));
  const key = trees.map(t => t.cut ? 1 : 0).join('') + edge(-1) + '/' + edge(1); W.falls(dt); W.snap(views.snap || views.fresh); W.wet(dt, focus.x); W.sway(shared.uTime.value); if (key !== lastTrees) { if (lastTrees.length === key.length) trees.forEach((t, i) => { if (t.cut && lastTrees[i] === '0' && !inside(t.x, 40) && seen(t.x)) W.fell(t, i, (nearestTo(t.x)?.x ?? p.x) > t.x ? -1 : 1, trees); }); lastTrees = key; W.trees(trees, x => inside(x, 40)); }
  // What the camera sees from the side, in metres to each side: at the road, and further back. From behind her, or while the eye is led somewhere, everything is drawn.
  const free = warp.k > 0 || eye.close > 0.01 || guide || state !== 'play', half = Math.tan(camera.fov * Math.PI / 360) * camera.aspect, sees = z => (camera.position.z - z) * half; span = free ? 46 : Math.min(46, sees(-6) + 9);
  W.graze(focus.x, free ? 99 : sees(-7), free ? 99 : sees(-18.5)); if (frameNo % 20 === 1 || Math.abs(focus.x - seenAt) > 1.5 || free !== wasFree) { W.update(seenAt = focus.x, x => x / S < STONE_TO + 40 && inside(x / S, 30), quality3.near, quality3.coarse, eye.close); wasFree = free; if (!W.round) W.stand(focus.x, free ? 1e4 : sees(-17) + 16); W.lay(focus.x, free ? 1e4 : sees(-150) + 6); } W.motes.material.uniforms.high.value = canvas.height; for (const a of actors.values()) a.used = false;
  if (way) lookThrough(dt); dressTown(); showBanners(); showThings(dt); for (const s of slots) if (s.gate) turnDoor(s, dt, still); showPeople(dt); pastimes?.end(); showBoss(dt); for (const [o, a] of actors) if (!a.used) retire(o, a);
  light(Math.max(clock.light, skyPath(dt))); W.far.position.set(camera.position.x * 0.9, 0, camera.position.z * 0.9 - 8); 
  elf3?.update(dt); drawnLight(); eye.town = (eye.town ?? 0) + ((inside(p.x, 60) ? 1 : 0) - (eye.town ?? 0)) * 0.04; screen.apart(camera, behind || state === 'ending' || state === 'won' ? 0 : camera.position.z + eye.town * 7, sky3.now, 0.55); screen.render(scene, camera);
}
export const debug = {warp, renderer, scene, camera, W, screen, sun, sky, sky3, M, get hero() { return hero; }, get golem() { return golem; }, get eye3() { return eye3; }, focus, eye, get night() { return night; }, get pastimes() { return pastimes; }, slots, model, figure};
resize(); addEventListener('resize', resize);
