// Shows the rules as a 3D scene. It reads the same state as the 2D game (p, mobs, town, boss, ...) and never changes it.
import * as T from 'three';
import {openGpu} from '../gpu/gpu.js';
import {S, X, Y, rnd, lerp, clamp01, smooth} from './kit.js';
import {dressLand, FINE, style, shared, loadTextures, solid, leaves, glass, wreck, PHONE, WEBKIT, CALM} from './mat.js';
import {M, MAT, load, have, still as model, figure, relod, slightly, piece, between} from './models.js';
import {makeWorld, NATURE, LAND, groundAt} from './world.js';
import {makeSky} from './sky.js';
import {createSecond} from './friend.js'; // the aviator, when two play
import {newPerson, loadPeople, loadBand, lightReady, havePerson, FACES, JOBS, detail} from './people.js'; // Sella and the townspeople. Everything about them is in showPeople()
import {dressed, warm, icon} from './gear.js';
import {flat, prepare} from './flat.js';
import {createElf} from '../elf/elf.js';
import {turnDoor, doors} from './gates.js';
import {foe, poseFoe, file as foeFile} from './foes.js';
import {animal} from './animals.js';
import {playPose} from './play.js';
import {createPastimes} from './pastimes.js';
import {createMerchant} from './merchant.js';
import {createBand, createHallBand, matePose, ownPose} from './band.js';
import {ball} from './ball.js';
import {arrow} from './arrow.js';
import {banner as linen, swayBanners} from './recruit-banners.js';
import {createPlot, createHints} from './plot.js';
import {createChosen} from './chosen.js';
import {createWays} from './ways.js';
import {Screen} from './screen.js';
import * as regions from './areas.js';
import {MODELS as AREA_MODELS, MIST, KEYS, weigh, plantAreas, glows} from './areas.js';
import {openTitle} from './title.js';
import {createEye} from './eye.js';
import {createRedMoon} from './redmoon.js';
import {createSiege, FILES as SIEGE_FILES, riderFile} from './siege.js';
import {createWarm} from './warm.js';
import {createStickers} from './stickers.js';
import {createBackdrop} from './backdrop.js';
import {paintBlades} from './blades.js';
import {shineOwn} from './own-lamps.js';
import * as OWN from './level.js'; // what only this level has: its boss, its weather, its ending (levels/NN/view/level.js)

// The game draws with WebGPU (gpu/gpu.js). ?engine=webgl in the address, or the button on the test page, takes today's WebGL instead, to compare.
const canvas = document.getElementById('c'), engine = window.ENGINE || (() => { try { return sessionStorage.getItem(CALM) && 'webgl'; } catch {} })() /* the graphics chip was taken away, on a phone or in Safari twice (mat.js) */ || new URLSearchParams(location.search).get('engine') || (() => { try { return localStorage.getItem('elevenfold-engine'); } catch {} })() || (PHONE && /Android|Chrome/.test(navigator.userAgent) ? 'webgl' /* not tried there yet */ : null), gpu = engine === 'webgl' ? null : await openGpu(canvas).catch(e => { console.error(e); return null; }); window.GPU = gpu?.gpu || null;
// Phones, a level with a list of its drawing programs (programs.json, tools/programs.js): the helpers begin with it at once, and the title screen comes first, as on a computer. Everything else is prepared behind it; whoever presses Play sooner sees the loading screen until it is done.
// Before, all of it stood behind the loading bar: 33 to 40 s at the very first start of the iPhone app (Arnaud, 1 January 2027: "can you try to optimize first iphone launch, take like 1min to launch its too long").
const EARLY = PHONE && !!OWN.PROGRAMS && !!gpu?.forge && !OWN.IN_FRONT && !/^#(came-|two$)/.test(location.hash); if (EARLY) gpu.forge.ahead('programs.json');
const renderer = new T.WebGLRenderer({canvas, context: OWN.context?.(canvas) || gpu /* a level may prepare it first, to bend the whole picture */, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.KEEP});
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.autoClear = false; renderer.outputColorSpace = T.LinearSRGBColorSpace; // the last pass does the conversion
let wetPicture = null; const scene = new T.Scene(), camera = new T.PerspectiveCamera(34, 16 / 9, 0.4, 1300), screen = new Screen(renderer); camera.layers.enable(1); if (window.GPU) GPU.road = () => { const t = renderer.getRenderTarget(); return t === screen.main || !!t && (t.again /* the water's own (water/canal-water.js), a travel portal's, the outline of what is chosen */ || t.texture.name.endsWith('.shadowMap') || t === wetPicture?.()); }; /* only in these pictures, which are always drawn again, may something wait for its program */ if (window.GPU) { const set = renderer.setRenderTarget; renderer.setRenderTarget = function (t, ...a) { if (t && !t.samples && !t.alike && t.depthBuffer && t.texture.type === T.HalfFloatType && (t.again || t === wetPicture?.())) { t.alike = true; t.samples = screen.samples; } return set.call(this, t, ...a); }; } /* the water's picture gets smoothed edges like the road's: then the same drawing programs do for both. Without, each one had to be made twice, and an iPhone needs half a second for each */ scene.fog = new T.Fog('#cfeaf2', 40, 330);
const sun = new T.DirectionalLight('#fff', 3), sky = new T.HemisphereLight('#cfe8ff', '#8fae7a', 1.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.035; Object.assign(sun.shadow.camera, {left: -26, right: 26, top: 22, bottom: -20, near: 1, far: 110}); scene.add(sun, sun.target, sky); sun.layers.enable(1); sky.layers.enable(1);
const sky3 = (OWN.makeSky || makeSky)(renderer, shared), glowMat = (color, o = {}) => new T.MeshBasicMaterial({color, transparent: true, depthWrite: false, ...LIGHTEN, fog: false, ...o});
const hallWork = HALL && import('./hall.js'); // the music hall has its own files: a level without one never asks for them
const V = new T.Vector3(), D = new T.Object3D(), Cc = new T.Color(), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
/* ---------- loading: what the first picture needs, then the rest while the player is in the menu ---------- */
const STAGED = {hall: 0, 'home-a': 0, 'home-b': 0, 'builder-hut': 0, bowmaker: 0, armourer: 1, workshop: 2, 'gate-wall': 0, 'town-wall': 0, 'archer-tower': 0, lamp: 0}; for (const k of OWN.BUILT || []) delete STAGED[k]; // BUILT: buildings, and single models by their full name (farm), the level brings itself (OWN.first, OWN.later)
const stageFiles = l => [...Object.keys(STAGED).filter(k => STAGED[k] <= l).map(k => `${k}-${l}`), ...(l > 1 && 'town-wall' in STAGED ? [`town-wall-${l}b`] : [])];
const CHEST_FILES = ['chest-common', 'chest-rare', 'chest-epic', 'chest-legendary'], PROPS = ['fire', ...CHEST_FILES, 'farm', 'crop', 'purse', 'coin', 'camp', 'banner', 'banner-cloth', 'site', 'scaffold', 'mark', 'fence', 'planter-a', 'planter-b', 'crate', 'barrel', 'bench', 'signpost', 'cart', 'well', 'rubble', 'rift-ring', 'seed-bomb'], LEDGES = (OWN.BUILT || []).includes('ledge') ? [] : [...new Set(RUINS.map(l => 'ledge-' + l.art))], FOE_FILES = OWN.first ? [] : Object.keys(MOBS).map(foeFile);
const FIRST = [...NATURE, ...stageFiles(0), ...PROPS, ...LEDGES].filter(n => !OWN.BUILT?.includes(n)), REST = ['hare', 'deer', ...FOE_FILES, ...stageFiles(1), ...(OWN.SOON || []), ...stageFiles(2), ...stageFiles(3)];
const DARK = OWN.DARK || (L => clamp01(L * 0.6 - 0.2)), FIRE = OWN.FIRE_LIGHT || '#ff7a30'; // how strongly lamps and fires light the road at each hour (L: 0 day, 1 dusk, 2 night), and the light round thrown fire
const PERCH = OWN.PERCH || [-2.2, 0.25]; // how far back an archer stands on a palisade and on a real wall. A third number: how much further back each next one stands
const balls = []; let done = 0; await Promise.all([loadTextures(), load(FIRST, '', () => window.onLoading?.(++done / FIRST.length * (PHONE && !EARLY ? 0.4 : window.GPU?.forge ? 0.7 : 1))), loadPeople(['sella']), OWN.first?.()]); // OWN.first: a level whose land and monsters are not single files in models/ loads them itself; OWN.later the rest, and says which of them get the drawn look
// The level supplies any adjustment needed by its ordinary lighting too.
let areas3 = null;
const baseLight = regions.BASE || {apart: (m,k) => k - .7*(m.flood || 0)}, mood = {}; // flood: how clearly people stand out from what lies behind them
function moodAt(x) {
  for (const k of KEYS) mood[k] = weigh(k,x);
  OWN.mood?.(mood,x);
  baseLight.mood?.(mood,x,X(edge(1)));
  return mood;
}
// Everything is prepared before it is first seen, so that nothing stops the game then: on phones behind the loading bar, on computers during the title screen. New models that are neither in the scene nor in a crowd: add their names to WARM.
let warm3 = null; const makeWarm = () => { // extra: things that are not in the scene yet: the first of each crowd (arrows, portals, loot ...), the travel portal, a damaged wall, and the models named here
  const WARM = [...SIEGE_FILES], worn = () => { const g = new T.Group(), wall = have('gate-wall-0') && model('gate-wall-0').children.find(m => m.name === 'solid'); if (wall) { const q = new T.Mesh(wall.geometry, wreck()); q.receiveShadow = true; g.add(q); g.add(doors(wreck())); } return g; }; // a damaged wall, and the doors
  return createWarm({renderer, scene, target: () => screen.main, mirror: W.water?.getRenderTarget?.()?.isRenderTarget && (() => W.water.getRenderTarget()), lights: [sun, sky, ...lights, ...moreLights], extra: [worn, ...[plot.light, plot.faint].flatMap(m => ['gate-wall-0', 'archer-tower-0'].filter(have).map(n => () => { const g = model(n); g.traverse(o => { if (o.isMesh) { o.material = m; o.castShadow = o.receiveShadow = false; } }); return g; })) /* the shapes of light of what you can build */, () => ways3.prepare(WAY.home), () => gold.first(), () => pastimes?.first(), () => shop?.first(), () => band3.first(), ...(hall3 ? [() => hall3.first()] : []), ...WARM.filter(have).map(n => () => flat(figure(n), M[n].solid).root), ...Object.keys(MOBS).filter(k => have(foeFile(k))).map(k => () => foe(k).root) /* the monsters */, ...firsts], drawn: shade => { if (!PHONE || shade && window.prepared !== undefined) screen.fresh = true; } /* phones: behind the title screen, where the shadows would be missing for some pictures */});
};
const waits = [], door = new MessageChannel(); door.port1.onmessage = () => waits.shift()?.(); const breath = () => new Promise(ok => { waits.push(ok); setTimeout(() => door.port2.postMessage(0), 0); }); // the page may lay itself out and paint. One channel for all: a new one each time filled an iPhone's memory (2 GB) on the first visit, and Safari closed the page (28 December 2026)
const rested = () => new Promise(ok => setTimeout(ok, 16)); // while the graphics chip builds something: asking all the time only costs
// Waits until no more than `most` drawing programs are still being built. On the first visit a phone builds every one of them, a quarter of a second each, and level 1's zeppelin alone orders 35.
const settled = async (most = 3) => { for (const from = performance.now(); performance.now() - from < 6000 && renderer.info.programs.filter(q => !q.isReady()).length > most;) await rested(); };
let all3 = null; export const prepareTitle = () => all3?.run(breath); // the title screen has things of its own
// The boss is made when the player first comes near it, some of its later parts after that: a stop of up to 0.2 s. So the level is shown the place of the boss during the title screen (phones: behind the loading bar) and makes it then. What belongs only to a later part of the fight: own3.ahead(hero, party()) makes it, and may give a list of functions for what is left to do, one for each picture.
const party = () => [() => band3.light, () => OWN.MATE && newPerson('mate')?.root, ...JOBS.map(j => () => newPerson(`${j}-${FACES[0]}`)?.root), () => siege3.first()]; // one of each kind of those who may come aboard at the end
const aside = []; function atBoss(work) {
  const x = focus.x, was = new Map(scene.children.map(o => [o, o.visible])), target = renderer.getRenderTarget(), lamps = [sun, sky, ...lights, ...moreLights]; let out; scene.traverse(o => { if (o.isLight && o.visible !== lamps.includes(o)) { was.set(o, o.visible); o.visible = !o.visible; } }); // the lamps of the game, not those of the title screen: they are part of every drawing program, and so is the picture it draws into
  focus.x = X(boss.x); renderer.setRenderTarget(screen.main); try { out = work(); } catch (e) { if (!e.missing) console.warn('Not prepared', e); } renderer.setRenderTarget(target); focus.x = x;
  for (const o of scene.children) if (!was.has(o) && o.visible && opening) { o.visible = false; aside.push(o); } for (const [o, seen] of was) o.visible = seen; return out; // the title screen has the scene for itself until it ends
}
// Waits for the next picture. When the graphics chip needed longer for the last ones, it waits twice as long as that too, so that the title screen still moves well meanwhile. Only the first three pictures after a piece of work count: on a computer that is slow anyway it would wait for ever.
export function calmly() {
  let last = 0, usual = 100; const picture = () => new Promise(ok => requestAnimationFrame(t => setTimeout(ok, 0, t)));
  return async () => { let until = 0, n = 0; do { const t = await picture(), gap = t - last; last = t; if (gap > 1) usual = Math.min(usual, gap); if (n++ < 3 && gap > Math.max(20, usual * 1.6) && gap < 500) until = Math.max(until, t) + 2 * (gap - usual); } while (last < until); };
}
// Computers: while the title screen is open. Nothing has to wait for it.
async function warmComputer() {
  window.prepared = false; const pause = calmly(); await rest.catch(() => {}); await elfReady; await ways3.ready(); do await pause(); while (!scene.environment);
  for (let i = 0; i < 2; i++) { atBoss(() => own3.boss?.(0)); await pause(); } /* twice, because some parts wait for others */ for (const job of atBoss(() => own3.ahead?.(hero, party())) || []) { await pause(); atBoss(job); }
  if (intro.wanted()) await intro.bring().catch(() => {}); await makeWarm().run(pause, undefined, true); if (window.GPU) { await pause(); sky3.mirror(scene, 'ahead', true); } /* the light of the sky: drawn once at the start, before the level changed the sky's drawing program, and else not again before Play. The next picture makes it anew for its own hour */ await window.GPU?.settled(); window.prepared = true;
}
// Phones with the title screen first. early: null, or what is still to do; main.js asks for the rest of it (finish) when Play is pressed.
export let early = null; async function warmPhone() {
  const calm = calmly(), pause = () => early.hurry || !early.shown ? breath() : calm(), files = [...REST, ...AREA_MODELS], look = setInterval(() => early.tell(0.4 * files.filter(have).length / files.length), 250);
  await rest.catch(() => {}); clearInterval(look); await elfReady; await ways3.ready(); do await pause(); while (!scene.environment && !early.hurry); await early.seen; /* the warm-up is long and orders programs of its own: begun sooner, it kept the title screen waiting for 2 s */ screen.ready();
  for (let i = 0; i < 2; i++) { atBoss(() => own3.boss?.(0)); await pause(); } for (const job of atBoss(() => own3.ahead?.(hero, party())) || []) { await pause(); atBoss(job); }
  const all = makeWarm(); await all.run(pause, v => early.tell(0.4 + 0.4 * v), true); all3 = all; await pause(); sky3.mirror(scene, 'ahead', true); window.prepared = true;
}
async function finish(tell) { // behind the loading screen after Play: the rest of it at full speed, then the whole road
  const me = early; me.hurry = true; between.picture = null; me.tell = tell; await me.ready; if (!me.over) await wholeRoad(v => tell(0.8 + 0.15 * v), me); if (!me.over) await all3?.run(breath, v => tell(0.95 + 0.05 * v)); me.end();
}
/** begins it, once the title screen only waits for its drawing programs: on an iPhone that takes 10 s at the first start, and the page has nothing to do meanwhile */
export function prepareLater() { if (early) { Promise.race([early.seen, new Promise(ok => setTimeout(ok, 1000))]).then(letRest); /* a later start shows the title screen within that second, and the files would only hold it up */ early.ready = warmPhone().catch(e => console.warn('Not prepared', e)); } }
async function wholeRoad(tell, me = {}) { // the whole road is really drawn, piece by piece, and the city also at night
  while (!screen.ready()) await rested(); const places = [p.x]; for (let x = Math.max(WORLD.min, -1200); x < Math.min(WORLD.max, 1e4); x += 800) places.push(x);
  for (const [i, x] of places.entries()) { if (me.over) return; const was = {x: p.x, cam, state, light: clock.light}; p.x = x; cam = x - VIEW.w / 2; state = 'play'; if (!i) clock.light = 2; views.snap = screen.fresh = true; /* fresh: with its mirror and shadows */ try { draw3(0, false); } finally { p.x = was.x; cam = was.cam; state = was.state; clock.light = was.light; } tell((i + 1) / places.length); await breath(); }
}
export async function prepare3(arrived) {
  if (!PHONE) { if (!window.KEEP) warmComputer(); return; } if (EARLY && !arrived) { window.prepared = false; let seen; early = {seen: new Promise(ok => { seen = ok; }), over: false, hurry: false, shown: false, tell() {}, finish, show() { this.shown = true; seen(); if (!this.hurry && !this.over) between.picture = () => new Promise(ok => requestAnimationFrame(() => setTimeout(ok))); } /* from now on somebody looks at the title screen */, end() { if (this.over) return; between.picture = null; this.over = window.prepared = true; views.snap = views.fresh = screen.fresh = true; }}; return; } letRest(); const tell = v => window.onLoading?.(0.4 + 0.6 * v), late = () => rest.catch(() => {}).then(() => { warm3 ||= makeWarm(); });
  const files = [...REST, ...AREA_MODELS], look = setInterval(() => tell(0.3 * files.filter(have).length / files.length), 250);
  const here = await Promise.race([rest.then(() => elfReady).then(() => ways3.ready()).then(() => true, () => true), new Promise(ok => setTimeout(ok, PATIENCE * 1000))]); clearInterval(look); window.prepared = here; if (!here) return late(); // a slow line: play with what is there, the rest is prepared while playing
  views.fresh = true; light(clock.light); /* the light things mirror and the lamps come first: every program is another one without them */ screen.ready(); await breath(); const all = all3 = makeWarm(); await all.run(breath, v => tell(0.3 + 0.5 * v));
  await wholeRoad(v => tell(0.8 + 0.15 * v));
  for (const job of atBoss(() => own3.ahead?.(hero, party())) || []) { await breath(); await settled(); atBoss(job); } // the later parts of the boss fight, and what comes after it
  await all.run(breath, v => tell(0.95 + 0.05 * v)); views.snap = views.fresh = screen.fresh = true;
}
// The opening shot needs things of its own. Computers have fetched them already; phones do it once a new game is likely.
export const bringOpening = async () => { if (!intro.wanted()) return; intro.busy = PHONE; try { await early?.ready; await intro.bring(); if (PHONE) await all3?.run(calmly(), undefined, true); } catch (e) { console.warn('No opening', e); } finally { intro.busy = false; } };
let elf3 = null; export const elf = () => elf3; // the floating elf (elf/elf.js), loaded after everything else
let letRest = () => {}; const mayRest = EARLY && new Promise(ok => { letRest = ok; }); // phones: the title screen first
export const rest = (async () => {
  await mayRest;
  const people = async () => { for (const j of JOBS) await loadPeople(FACES.map(f => `${j}-${f}`)); await loadPeople(FACES.map(riderFile)); if (OWN.MATE) await loadPeople(['mate']); for (const f of FACES) await loadPeople([`small-${f}`, `teen-${f}`]); for (let i = 0; i < 2; i++) { const b = await ball('people/ball.glb'); b.root.visible = false; scene.add(b.root); balls.push(b); } window.KIDS = true; pastimes = await createPastimes(T, scene, LAND.water, LAND.cast); shop = await createMerchant(T, scene, halo); }, things = async () => { if (HALL) await (await hallWork).loadHall(); for (let i = 0; i < REST.length; i += 6) { const names = REST.slice(i, i + 6); await load(names); for (const n of names) if (OWN.DRAWN?.includes(n) || FOE_FILES.includes(n)) await piece(() => prepare(M[n])); }
    for (const n of [...SIEGE_FILES, ...(OWN.LATER || [])]) await load([n]).then(() => piece(() => prepare(M[n]))).catch(() => {}); for (const n of await OWN.later?.() || []) await piece(() => prepare(M[n])); await red3.load(); };
  const areas = async () => {
    await Promise.all(AREA_MODELS.map(n => load([n]).catch(() => {}))); // a piece that is not there is left out
    const own = {}, fresh = fades => ({solid: solid({tag: 'own', side: T.DoubleSide, fades}), leaf: leaves({tag: 'own'}), glass: glass({tag: 'own'})});
    areas3 = plantAreas(scene, {still: model, relod, have, groundAt, water: LAND.water, shared, mats: alone => alone ? fresh(true) : Object.assign(own, own.solid ? {} : fresh())}); if (!PHONE) renderer.compile(scene, camera);
  };
  await Promise.all([people(), things()]); await areas();
})();
const PATIENCE = window.KEEP ? 300 : 25, elfReady = rest.catch(() => {}).then(() => createElf({T, scene, figure, flat, prepare, M, load})).then(e => { elf3 = e; }).catch(e => console.warn('No elf', e));
const W = makeWorld(scene, sky3); wetPicture = () => W.water?.getRenderTarget?.(); if (FINE) dressLand(W);
if (shared.uCanal) {
  // On the sky only, negative alpha marks the disc. Positive alpha can
  // also come from translucent objects crossing the sky.
  const skyMat = sky3.mesh.material;
  const face = OWN.SKY_FACE ? OWN.SKY_FACE : OWN.makeSky ? '(1.-smoothstep(.97,1.01,l))*bite*glow' :
    regions.DISC ? '1.-smoothstep(.965,1.,sqrt(max(0.,1.-s*s))/.062)' :
    'sunFace';
  skyMat.defines.SKY_DISC = 1;
  skyMat.fragmentShader = skyMat.fragmentShader
    .replace('void main(){', 'void main(){float discCover=0.;')
    .replace('if(red>.001){', `discCover=(1.-red)*${face};if(red>.001){`)
    .replace('gl_FragColor=vec4(c,1.);','gl_FragColor=vec4(c,flat_<.5 && uFine>0. ? -.18*discCover : 1.);');
}
screen.sun = sun; screen.before = c => W.mirror(renderer, c);
// Orders the programs of a thing and waits until they are there. (three's own compileAsync stops with an error, and never answers, when a material was thrown away meanwhile.)
async function compiled(o) { const all = [...renderer.compile(o, camera, scene)]; while (all.some(m => renderer.properties.get(m).currentProgram?.isReady() === false)) await new Promise(ok => setTimeout(ok, 15)); }
const land = new Set(scene.children); // land: what the title screen borrows; everything added later is the level's own
// How coarse far things may be: grows when the computer is slow.
const quality3 = {coarse: 0, near: 1}, reach = x => more3() ? Math.abs(x - focus.x) * 0.9 + 12 : Math.hypot(x - camera.position.x, camera.position.z + 3), /* in the ending's flight the detail stays as it is while the camera climbs */ fine = x => { const d = reach(x); return Math.min(2, (d < 33 ? 0 : d < 62 ? 1 : 2) + quality3.coarse); };

/* ---------- things that stand still: one slot for each place in the town ---------- */
const slots = []; const slot = (kind, x, z, o = {}) => { const m = new T.Group(); m.position.set(X(x), 0, z); m.rotation.y = o.turn || 0; m.visible = false; (W.place || scene).add(m); /* W.place: a level whose land can move keeps the town on it */ slots.push({kind, x, m, level: -1, ...o}); return slots.at(-1); };
const inside = (x, margin = 0) => inTown(x, margin);
for (const [x, k] of TOWN.homes) slot(k, x, -5.6); for (const [x, k] of COTTAGES) slot(k, x, -5.2, {cottage: true}); slot('hall', 20, -5.6); slot('builder-hut', HUT.x, -5.3); for (const o of SHOPS) slot(o.art, o.x, -4.7, {from: o.level}); for (const x of TOWN.lamps) slot('lamp', x, -2.05);
for (let x = -1600; x <= STONE_TO; x += 80) if (!LEVEL.noWall?.some(([a, b]) => x > a - 40 && x < b + 40)) slot('town-wall', x, -10.4, {works: true, odd: ((x / 80) % 5 + 5) % 5 === 2});
const gateSlots = LINES.map((x, i) => ({side: 1, line: i, ...slot('gate-wall', x, 0, {gate: true})})), towerSlots = TOWERS.map(x => slot('archer-tower', x, -3.3, {tower: true}));
// Small life between the houses, once and for all levels
{ const spots = [[-245, 'barrel'], [-232, 'crate'], [150, 'planter-a', -2.6], [255, 'planter-b', -2.7], [110, 'bench', -2.5], [-85, 'planter-a', -2.6], [-470, 'crate'], [-484, 'barrel'], [362, 'barrel'], [-520, 'well', -4.6], [530, 'cart', -3.6, 0.5], [-560, 'bench', -2.7], [600, 'planter-b', -2.7], [745, 'crate'], [757, 'barrel'], [-840, 'planter-a', -2.6], [-700, 'planter-b', -2.8], [1000, 'cart', -3.8, -0.4], [880, 'bench', -2.6], [-1010, 'crate'], [-1090, 'well', -4.4], [-1290, 'crate'], [-1500, 'cart', -3.6, 0.4], [1690, 'barrel'], [1702, 'crate']];
  for (const [x, k, z, turn] of spots) if (!HALL || Math.abs(x - HALL.at) > HALL.half) slot(k, x, z ?? -3.1 - rnd(x) * 0.8, {prop: true, turn: turn ?? (rnd(x, 2) - 0.5) * 0.6}); }
// What each house hires, on a plain linen banner beside its door (Arnaud, 2026-12-23: no round signs). One more at every farm.
const HIRES = {kip: ['archer', -42, -3.4], knight: ['knight', -44, -3], catapult: ['catapult', -43, -3]}, hiring = [], hire3 = (job, x, z, up, at) => { const g = linen(job); g.position.set(X(x), 0, z); g.visible = false; scene.add(g); hiring.push({g, x, up, at}); };
hire3('builder', HUT.x - 24, -3, () => 1, HUT.x); hire3('mender', PRIEST.x - 27, -2.9, () => 1); for (const o of SHOPS) { const s = slots.find(s => s.kind === o.art), [job, dx, z] = HIRES[o.kind]; hire3(job, o.x + dx, z, () => town.stage >= o.level && s.m.visible ? s.m.scale.y : 0, o.x); }
for (const x of FARMS) hire3('farmer', x - 39, -3.4, () => { const f = farms.find(f => f.x === x); return f ? clamp01(f.age / 1.2) : 0; }, x);
const plot = createPlot(scene, model, OWN.UNDER_WALL), hints = createHints(scene, model, plot), gold = createChosen(scene, renderer), ways3 = createWays(scene, {uTime: shared.uTime});
// Everything else that can be built here and now, for hints: a tower, a farm, a broken wall.
const toBuild = () => town.build > 0 || state !== 'play' ? [] : [...towerSpots().filter(x => !jobAt('tower' + x)).map(x => ({key: 'tower' + x, x, z: -3.3, art: ['archer-tower-0']})), ...farmPlots().filter(x => !jobAt('farm' + x)).map(x => ({key: 'farm' + x, x, z: -4.4, art: ['farm']})), ...town.walls.filter(w => w.hp <= 0 && !jobAt('rebuild' + w.x)).map(w => ({key: 'wall' + w.x, x: w.x, z: 0, art: ['gate-wall-' + w.stage, 'gate-wall-0']}))];
// The one thing E acts on now, and what of it is drawn in gold: the Eye, a travel portal, a place to build, a building, a farm. People, chests and trees only show their price.
const field = new T.Group(); let field3 = null;
function chosenNow() {
  if (state === 'play' && guide?.what === 'siege' && !trip) { const q = siege3.at(guide.x); return q && {key: 'siege', figure: q.figure, at: q.at}; } // held E at the workshop: the catapult in gold
  const s = state === 'play' && !guide && !trip && !intro.on && spot(); if (!s?.act || !s.cost || s.ware || s.who || s.bag || s.tree) return null; const key = s.top ? 'eye' : s.x;
  if (s.top) return eye3?.figure ? {key, figure: eye3.figure, at: [X(s.top), views.eyeTop()[0] - 2, -2.7]} : null; const g = way && ways3.figure(s.x); if (g) return {key, figure: g, at: [X(s.x), 2, -3.2]};
  const q = siege3.at(s.x); if (q) return {key, figure: q.figure, at: q.at};
  const h = hints.at(s.x); if (h) return {key, objects: [h.g], hint: s.x, at: [X(s.x), 1, h.g.position.z]}; if (s.x === plot.x && plot.ghost) return {key, objects: [plot.ghost], at: [X(s.x), 1, plot.front]};
  const own = slots.filter(q => !q.prop && !q.works && q.kind !== 'lamp' && q.m.visible && q.model && Math.abs(q.x - s.x) < 14); if (own.length) return {key, objects: own.map(q => q.model), at: [X(s.x), 1, own[0].m.position.z]};
  if (farms.some(f => f.x === s.x)) { if (!field3) { try { field.add(field3 = model('farm')); } catch { return null; } } field.position.set(X(s.x), 0, -4.4); return {key, objects: [field], at: [X(s.x), 0.5, -4.4]}; } return null;
}
function showChosen(dt) { const c = chosenNow(); hints.full(c?.hint ?? null); for (const o of c?.objects || []) { o.parent?.updateWorldMatrix(true, false); o.updateMatrixWorld(true); } gold.update(c, camera, now, dt, still); }
function showBanners() { const next = nextLine(); plot.update(next !== null && !jobAt('line' + town.walls.length) && seen(next, 60) ? next : null, now, clamp01(clock.light - 1), still); hints.update(toBuild(), p.x, now, still); for (const b of hiring) { const k = seen(b.x, 48) ? b.up() : 0; b.g.visible = k > 0.02; if (b.g.visible) { b.g.scale.setScalar(k); b.g.position.y = low(b.x); b.g.userData.paid(comingTo(b.at), now); } } swayBanners(still ? 0 : now, clock.light); }
// How high the thing at x reaches, for the coin slots above it: [metres, depth]. Nothing stands there yet: just above your head.
const wides = {}, wideOf = s => wides[s.model.userData.model] ||= (() => { const b = new T.Box3().setFromObject(s.model), z = s.model.getWorldPosition(new T.Vector3()).z; return [b.min.z - z, b.max.z - z - 0.7]; })(); // from where to where a wall stands across the road; past its last post you see who comes
const tops = {}, topOf = s => { const m = s.model, k = m.userData.model; return tops[k] ||= new T.Box3().setFromObject(m).max.y - m.getWorldPosition(new T.Vector3()).y; };
const topAt = x => { const q3 = siege3.at(x); if (q3) return q3.top; let best = [2.9, 0]; for (const s of slots) if (!s.prop && !s.works && s.kind !== 'lamp' && s.m.visible && s.model && Math.abs(s.x - x) < 14) { const h = topOf(s) * s.m.scale.y; if (h > best[0]) best = [h, s.m.position.z]; } if (x === nextLine()) return [6.7, -2.6]; const hint = hints.at(x); if (hint) return [Math.max(2.9, hint.high + 0.4), hint.g.position.z]; if (way && (x === way.x || x === WAY.home)) return [ways3.high, -3.2]; if (best[0] < 5 && hiring.some(b => b.g.visible && Math.abs(b.x - x) < 50)) best = [5, best[1] || -3]; return best; }; // above a hiring banner too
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
    const near = Math.abs(s.m.position.x - focus.x) < 48 + more3(); let show = near, level = 0, rise = 1;
    if (show && s.tower) { const t = town.towers.find(t => t.x === s.x); show = !!t; if (t) { level = t.stage; rise = clamp01(t.age * 1.6); } }
    else if (show && s.cottage) { const c = town.cottages.find(c => c.x === s.x); show = !!c; if (c) { level = town.stage; rise = clamp01(c.age * 0.9); } }
    else if (show) { const own = s.gate ? town.walls.find(w => w.x === s.x) : s.works && wallOf(s.x), t = own ? 1 - (1 - clamp01((own.raised * 420 - Math.abs(s.x - own.x)) / 120)) ** 3 : risen(s.x, town), o = own || town; level = t > 0 ? o.stage : o.from; rise = t > 0 ? t : 1; if (s.gate) { const w = own; show = !!w; if (w) { s.wall = w; if (w.hp <= 0) level = 'r' + level; rise = Math.min(rise, clamp01(w.age * 1.5)); s.m.position.x = X(s.x) + (w.hit > 0 ? Math.sin(now * 70) * 0.09 : 0); s.m.scale.x = w.side; s.m.rotation.z = w.hp > 0 ? (1 - w.hp / w.max) * 0.09 : 0; /* a damaged wall leans */ } } else { show = inside(s.x) && level >= (s.from || 0); rise = Math.min(rise, grown(s.x)); } }
    if ((s.prop || s.kind === 'lamp') && siege3.lampOff(s.x)) show = false;
    if (s.prop && show && way && [WAY.home, way.x].some(x => Math.abs(x - s.x) < 48)) show = false;
    s.m.visible = show && rise > 0.01; if (!s.m.visible) continue; s.m.scale.y = rise;
    if (s.level !== level) { const ruin = typeof level === 'string'; let name = s.prop ? s.kind : ruin ? 'rubble' : `${s.kind}-${level}${s.odd && level > 1 ? 'b' : ''}`; if (!have(name)) { if (s.model || level < 1) { s.m.visible = !!s.model; continue; } name = `${s.kind}-0`; if (!have(name)) { s.m.visible = false; continue; } } else s.level = level; if (s.model?.userData.model !== name) { if (s.model) s.m.remove(s.model); s.m.add(s.model = model(name)); own3.dressed?.(s, level); } }
    relod(s.model, fine(s.m.position.x)); const life = s.gate ? s.wall : s.kind === 'hall' ? town.hall : null; if (life) damaged(s, life.hp > 0 ? 1 - life.hp / life.max : 0);
  }
}
let span = 46; // metres to each side in which people and small things are drawn: what the camera sees and the length of a shadow, see moveCamera
// Sets of simple things, shown where a list says so
const firsts = []; // makes the first of each crowd, before it is needed (view/warm.js)
function crowd(make, max = 40) { const all = []; firsts.push(() => { if (all.length) return null; const m = make(); m.visible = false; scene.add(m); return all[0] = m; }); return (list, put) => { let n = 0; for (const o of list) { if (n >= max) break; const m = all[n] ||= (() => { const m = make(); scene.add(m); return m; })(); m.visible = true; put(m, o, n++); } for (; n < all.length; n++) all[n].visible = false; }; }
const thing = kind => () => model(kind), group = (...f) => () => { const g = new T.Group(); for (const q of f) g.add(q()); return g; }, seen = (x, r = span) => Math.abs(X(x) - focus.x) < r + more3();

/* ---------- light effects ---------- */
const flameMat = new T.ShaderMaterial({transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: {uTime: shared.uTime}, vertexShader: 'varying vec2 u;varying float k;uniform float uTime;void main(){u=uv;vec4 c=modelMatrix*vec4(0.,0.,0.,1.);k=c.x;vec3 r=normalize(cross(vec3(0.,1.,0.),cameraPosition-c.xyz));vec3 w=c.xyz+r*position.x+vec3(0.,position.y,0.);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
  fragmentShader: `uniform float uTime;varying vec2 u;varying float k;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){vec2 p=vec2(u.x-.5,u.y);float t=uTime*1.7+k;p.x+=(n(vec2(p.y*3.,p.y*2.-t*1.6))-.5)*.34*p.y;float w=.33*pow(max(0.,1.-p.y),.7)*smoothstep(-.02,.16,p.y);float d=abs(p.x)/max(w,.001);float a=step(d,1.);if(a<.5)discard;vec3 c=d>.62?vec3(1.7,.42,.12):d>.34?vec3(2.1,.95,.2):vec3(2.4,1.9,.8);gl_FragColor=vec4(c,1.);}`});
const flame = () => { const m = new T.Mesh(new T.PlaneGeometry(0.85, 1.05), flameMat); m.position.y = 0.8; return m; }, TALL = new T.PlaneGeometry(0.85, 1.05), LOW = new T.PlaneGeometry(0.8, 0.5); // the shader takes the size from the shape, not from the scale
const low = x => Y(floorAt(x)); // how high the ground is at x (rules px), in metres
const softTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(0.4, 'rgba(255,255,255,.4)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); const t = new T.CanvasTexture(c); return t; })();
// adds light without touching alpha, which holds the outline strength
const LIGHTEN = {blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor};
const halo = (color, size) => { const s = new T.Sprite(new T.SpriteMaterial({map: softTex, color, transparent: true, depthWrite: false, ...LIGHTEN, fog: false})); s.scale.setScalar(size); return s; };
const beamMat = (color, o = {}) => new T.ShaderMaterial({transparent: true, depthWrite: false, ...LIGHTEN, side: T.DoubleSide, uniforms: {uTime: shared.uTime, c: {value: new T.Color(color)}, a: {value: o.a ?? 1}}, vertexShader: 'varying vec2 u;varying float e;void main(){u=uv;vec4 m=modelViewMatrix*vec4(position,1.);e=abs(dot(normalize(normalMatrix*normal),normalize(m.xyz)));gl_Position=projectionMatrix*m;}', fragmentShader: `uniform vec3 c;uniform float uTime,a;varying vec2 u;varying float e;void main(){float s=.75+.25*sin(u.y*${o.bands ?? 14}.-uTime*3.);gl_FragColor=vec4(c*s*pow(max(0.,1.-u.y),1.4)*smoothstep(0.,.8,e)*${o.sheet ? 'smoothstep(0.,.45,u.x)*smoothstep(1.,.55,u.x)' : '1.'}*a,1.);}`});
const lights = [0, 1, 2, 3].map(() => { const l = new T.PointLight('#ffcf7a', 0, 13, 1.6); l.layers.enable(1); scene.add(l); return l; }), moreLights = Array.from({length: PHONE ? 0 : OWN.LAMPS || 0}, () => { const l = lights[0].clone(); l.intensity = 0; scene.add(l); return l; });

const fires = crowd(() => { const g = group(thing('fire'), flame)(); g.children[1].position.y = 0.88; return g; }, 6), sites = crowd(thing('site'), 14), scaffolds = crowd(thing('scaffold'), 12), marks = crowd(thing('mark'), 8), camps3 = crowd(thing('camp'), 4), purses = crowd(thing('purse'), 40), carriers = [], farms3 = crowd(group(thing('farm'), thing('crop')), 8), rubbleRocks = crowd(OWN.rock || thing('boss-rock'), 8);
// Four qualities of chest, one model each, by Astra (yes of Arnaud, 2026-12-23), drawn like the enemies. The look before: archive/chests-before-astra.js.
const chestFigures = [], chests3 = CHEST_FILES.map(name => crowd(() => { const f = flat(figure(name), M[name].solid), ring = f.J.float; f.rest = ring?.position.y; chestFigures.push(f); f.root.userData.f = f; return f.root; }, 6));
// Old arches to climb: a slab on two columns
const ruins = RUINS.map(l => { const g = OWN.ledge?.(l) || model('ledge-' + l.art); g.position.x = X(l.x + l.w / 2); scene.add(g); return g; });
// Rifts: a torn ring, a whirl inside, and a curtain of light across the road
const rifts3 = crowd(() => { const g = new T.Group(), frame = new T.Group(), f = figure('rift-ring'); frame.add(f.root); const swirl = new T.Mesh(new T.CircleGeometry(1.75, 32), new T.ShaderMaterial({side: T.DoubleSide, transparent: true, uniforms: {uTime: shared.uTime, hit: {value: 0}}, vertexShader: 'varying vec2 q;void main(){q=position.xy/1.75;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float uTime,hit;varying vec2 q;void main(){float r=length(q),a=atan(q.y,q.x);float s=sin(a*3.+r*9.-uTime*2.4)*.5+.5;float k=sin(a*5.-r*14.+uTime*3.1)*.5+.5;vec3 c=mix(vec3(.13,.03,.3),vec3(.85,.3,1.7),s*(1.-r*.6));c+=vec3(1.8,.35,.95)*pow(k,6.)*.7*r;c+=vec3(1.8,1.4,2.2)*smoothstep(.35,0.,r)*.8;c=mix(c,vec3(2.),hit);gl_FragColor=vec4(c,.96);}'})); swirl.position.set(...f.joints.find(j => j.name === 'ring').world); swirl.scale.setScalar(0.96); frame.add(swirl); frame.position.z = -1.2; g.add(frame);
  const wall = new T.Mesh(new T.CylinderGeometry(0.34, 0.34, 15, 14, 1, true), beamMat('#a46bff', {a: 0.34})); wall.position.set(0, 7.5, 0); const sheet = new T.Mesh(new T.PlaneGeometry(14, 9), beamMat('#8f55f5', {a: 0.5, bands: 22, sheet: true})); sheet.rotation.y = Math.PI / 2; sheet.position.set(0, 4.5, -2.5); const h = halo('#b06bff', 9); h.position.set(0, 2.2, -1.2); g.add(wall, sheet, h); g.userData = {frame, swirl, ring: f.J.ring, parts: [wall, sheet, h, swirl]}; return g; }, 2);
let own3 = null; // the level's own part, made below
let part3 = 0, changed3 = 9; const changing3 = dt => { const n = !boss ? 0 : bossFell() ? 4 : boss.dead ? 0 : boss.phase; if (n !== part3) { part3 = n; changed3 = 0; } changed3 += dt; return changed3 < 6; }; // the boss goes into its next part or turns into the way out, and in most levels the sky and the land with it
const film3 = () => own3?.film?.(), more3 = () => own3?.more?.() || 0; // film: the level's ending moves the camera and Sella; more: metres by which scenery is drawn further to each side then

/* ---------- arrows, coins, loot, sparks ---------- */
// Every arrow has its tip at 0,0,0 and points along +x. [colour, length, thickness, colour of its trail, length of the trail]. OWN.ARROWS: a level's own, for example {foe: [...]}
const ARROWS = {mine: [0xff5a3c, 1.1, 1.25, '#ff8a5c'], friend: [0x2aa8ff, 1.1, 1.25, '#5cc4ff'], ally: [0xffc04a, 1.0, 1.05, '#ffe9a8'], foe: [0xb04dff, 0.95, 1.2, '#b46bff', 1.4], bolt: [0xffc04a, 1.9, 1.7, '#ffe9a8'], ...OWN.ARROWS}, arrowBody = {}, arrowModel = k => { const [c, long, wide] = ARROWS[k], body = arrowBody[k] ||= arrow(c).children[0], g = new T.Group(), m = body.clone(); m.scale.set(wide, wide, long); m.rotation.y = Math.PI / 2; m.position.x = -long; g.add(m); return g; };
const trailGeo = new T.PlaneGeometry(1, 1); trailGeo.translate(-0.5, 0, 0); const trailMat = c => new T.ShaderMaterial({transparent: true, depthWrite: false, ...LIGHTEN, side: T.DoubleSide, uniforms: {c: {value: new T.Color(c)}}, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;varying vec2 u;void main(){gl_FragColor=vec4(c*u.x*u.x*(1.-abs(u.y-.5)*2.),1.);}'});
const trail = c => { const t = new T.Mesh(trailGeo, trailMat(c)); t.position.x = -0.5; return t; }, TRAILS = Object.fromEntries(Object.entries(ARROWS).map(([k, a]) => [k, trailMat(a[3])]));
// In front of the boss your arrows get a wide bright edge and are drawn larger: a thin red arrow is lost on its colours.
const RIM = new T.ShaderMaterial({side: T.BackSide, uniforms: {}, vertexShader: 'void main(){vec4 m=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);m.xy+=n.xy*.055;m.z-=.12;gl_Position=projectionMatrix*m;}', fragmentShader: 'void main(){gl_FragColor=vec4(1.6,1.5,1.2,1.);}'});
const brightRim = arrow => { const m = arrow.clone(); for (const o of [...m.children]) if (o.name === 'line') o.material = RIM; else m.remove(o); return m; };
const flying = {}; for (const k in ARROWS) flying[k] = crowd(() => { const g = new T.Group(), t = new T.Mesh(trailGeo, TRAILS[k]); t.position.x = -0.5; g.add(arrowModel(k), t); g.userData.t = t; if (k === 'mine' || k === 'friend') g.add(g.userData.rim = brightRim(g.children[0].children[0])); return g; }, 40);
const batch = (g, mat, max, shadow) => { const m = new T.InstancedMesh(g, mat, max); m.frustumCulled = false; m.castShadow = !!shadow; m.count = 0; scene.add(m); return m; };
const flat3 = (name, max) => { const q = M[name].solid[0]; return batch(q, solid({tag: ''}), max, true); }, coins3 = flat3('coin', 120);
const sparks = batch(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({fog: false}), 700), glassy = batch(new T.TetrahedronGeometry(1, 0), new T.MeshBasicMaterial({fog: false, transparent: true, opacity: 0.85}), 400);
sparks.setColorAt(0, Cc); glassy.setColorAt(0, Cc);
const bags3 = crowd(() => { const g = new T.Group(), m = new T.Sprite(new T.SpriteMaterial({map: softTex /* any picture, so that the right program is prepared */, transparent: true, alphaTest: 0.05, fog: false})), h = halo('#fff', 2.2), b = new T.Mesh(new T.CylinderGeometry(0.4, 0.4, 5, 14, 1, true), beamMat('#ffffff', {a: 0.55})); m.position.set(0, 0.66, 0.05); m.scale.setScalar(1.15); m.renderOrder = 5; /* over its own light */ h.position.y = 0.6; b.position.y = 2.5; g.add(m, h, b); g.userData = {m, h, b}; return g; }, 14);
const fireball = () => { const g = new T.Group(); g.add(model('boss-rock'), halo(FIRE, 2.6), flame()); g.children[0].scale.setScalar(0.6); g.children[2].position.y = 0.35; return g; }, fireballs = crowd(fireball, 8), burning = crowd(() => { const g = new T.Group(); g.add(flame(), flame(), halo(FIRE, 2.4)); g.children[0].position.set(-0.22, 0.45, 0); g.children[1].position.set(0.25, 0.36, 0.1); g.children[1].scale.setScalar(0.75); g.children[2].position.y = 0.3; return g; }, 14);
const embers3 = crowd(() => { const g = new T.Group(); g.add(model('seed-bomb'), halo('#ff8a3a', 1.7)); g.children[0].scale.setScalar(1.25); return g; }, 16), waves3 = crowd(() => { const g = new T.Group(); for (let i = 0; i < 8; i++) { const m = model('rock-a', 1); m.position.set((rnd(i) - 0.5) * 0.5, -0.05, -1.7 + i * 0.45); m.scale.set(0.42, 0.75 + rnd(i, 2) * 0.6, 0.42); m.rotation.set(0, i * 2, (rnd(i, 3) - 0.5) * 0.7); g.add(m); } return g; }, 10);
const targets = crowd(() => { const m = new T.Mesh(new T.RingGeometry(0.55, 0.8, 28), new T.MeshBasicMaterial({color: new T.Color(2, 0.15, 0.4), transparent: true, opacity: 0.8, depthWrite: false})); m.rotation.x = -Math.PI / 2; m.position.y = 0.05; return m; }, 8), guard = new T.Mesh(new T.TorusGeometry(1.3, 0.05, 6, 48), new T.MeshBasicMaterial({color: new T.Color(2, 1.5, 0.5)})), shield = new T.Mesh(new T.IcosahedronGeometry(1.35, 2), beamMat('#ffd766', {a: 0.35})); scene.add(guard, shield);

/* ---------- everyone ---------- */
const actors = new Map(), spare = {}, cards = PHONE ? createStickers({renderer, scene, camera, sun, lights: [sky, ...lights], size: v => v.set(screen.w, screen.h)}) : null, SMALL = new RegExp(`^(foe|rider-|hare$|deer$|small-|teen-|mate-|(${JOBS.join('|')})-)`); // cards: small figures as live stickers
const band3 = createBand({scene, halo, flame, beamMat, LIGHTEN, still}); const hall3 = hallWork ? (await hallWork).createHall({scene, still}) : null, players3 = hall3 && hallPlayers().length && createHallBand({actor, move: (...a) => move(...a), renderer, newPerson, loadBand, lightReady}); /* those who play in it: they come after everything the level itself needs */ rest.catch(() => {}).then(() => players3 && players3.bring(hallPlayers())); let pastimes = null, shop = null; // rods, bowls and the pot, once the people are loaded
function actor(o, key, create) { let a = actors.get(o); if (a && a.key !== key) { retire(o, a); a = null; } if (!a) { const f = (spare[key] ||= []).pop() || create(); if (!f) return null; if (cards && !f.key && SMALL.test(key)) { if (f.update) cards.slow(f); f.small = true; f.quick = key.startsWith('foe') ? 2 : 1; } f.key = key; if (!f.root.parent) scene.add(f.root); f.fresh = true; f.z = null; actors.set(o, a = f); } a.used = true; a.root.visible = true; return a; }
function retire(o, a) { a.root.visible = false; a.gone?.(); spare[a.key].push(a); actors.delete(o); }
let hero = newPerson('sella'); const someone = (o, job, look) => { const name = `${job}-${FACES[look % FACES.length]}`; return actor(o, name, () => newPerson(name)); }; scene.add(hero.root); // null while its file is still on the way
// Her finds show on her. The rules call dressHero() at the start and when she picks something up; she is dressed out of sight and changes when all is ready, in the same place and pose.
const wardrobe = (plain, put, who = 'sella') => { // for Sella; the aviator, when two play, has his own (view/friend.js)
  let on = plain, wears = '', wearing = null;
  const change = (next, file) => {
    if (next === on) return; const old = on, gone = wearing; for (const k in next.J) if (old.J[k]) { next.J[k].position.copy(old.J[k].position); next.J[k].quaternion.copy(old.J[k].quaternion); }
    next.yaw = old.yaw; next.z = old.z; next.flash.w = old.flash.w; next.rest(); next.root.position.copy(old.root.position); next.root.rotation.copy(old.root.rotation); next.root.visible = old.root.visible; scene.remove(old.root); scene.add(next.root); put(on = next); wearing = file; if (old !== plain) old.root.traverse(o => { if (o.isMesh) { o.skeleton?.dispose(); o.material.dispose(); } }); gone?.free();
  };
  return async wear => {
    const key = wears = wear.join(); if (wear.every(i => i < 0)) return change(plain, null);
    try { const file = await dressed(wear, who); if (key !== wears) return file.free(); const next = newPerson(file, plain.friend); await compiled(next.root); if (key === wears) change(next, file); else file.free(); } catch (e) { console.warn('Gear not shown', e); }
  };
};
window.dressHero = wardrobe(hero, h => { hero = h; });
const second = createSecond({scene, clamp01, guard, shield, make: async () => { await loadPeople(['aviator']); const h = newPerson('aviator', true); await compiled(h.root); return h; }, wardrobe, show: showHero, dressFirst: window.dressHero, get first() { return hero; }}); window.fetchSecond = second.ready; // coop/play.js calls it as soon as "Play as two" is opened
const depth = OWN.depth || ((x, z) => z); // how far back somebody at x may stand, where the road is narrower than elsewhere
const stand = (a, x, y, z, dt) => { z = depth(x, siege3.clear(x, z)); a.z = a.z === null ? z : a.z + (z - a.z) * (1 - Math.exp(-dt * 6)); a.root.position.set(X(x), Y(y) + (own3.floor?.(x, y) || 0), a.z); }; // floor: metres by which a level's ground moves up under this place
const flash = (a, v) => { a.flash.w += (v - a.flash.w) * 0.5; };
const move = (a, s, dt) => { if (a.fresh) { a.rest(); a.fresh = false; } a.update(dt, s); };
const deep = (o, z) => own3.depth?.(o, z) ?? z; // how far in front of the road Sella, a monster or a planted arrow stands: a level where they hang on things in front of it says so
const WHO = {kip: 'archer', knight: 'knight'}, siege3 = createSiege({scene, S, X, Y, FACES, actor, fine, floor: (x, y) => own3.floor?.(x, y), ledges: () => ruins}), red3 = createRedMoon({scene, X, low, seen, actor, actors, crowd, still});
function showHero(hero, guard, shield, dt, behind = 0) { // Sella as p, the one whose turn it is. behind: two of them never stand in one another
  const golemNear = boss.mode !== 'fallen' && Math.abs(p.x - boss.x) < 175 && p.y > boss.y - GOLEM.top + 8, z = deep(p, golemNear ? p.y < boss.y - GOLEM.top + 6 && Math.abs(p.x - boss.x) < GOLEM.half + 6 ? 1.5 : 0.95 : gate?.lift ? 1.6 + behind : behind);
  const mode = p.down ? 'down' : p.hurt > 0.67 ? 'hurt' : p.dodge > 0 ? 'dodge' : p.catching > 0 || p.missed > TUNE.catchMiss - 0.12 ? 'catch' : !p.ground ? 'air' : Math.abs(p.vx) > 20 ? 'run' : 'stand', aim = p.aim ? [p.aim.x || (p.aim.y ? 0 : p.face), p.aim.y] : p.pose > 0 ? p.poseDir : null;
  hero.z ??= 0; stand(hero, p.x, p.y, z, dt); if (intro.leads?.(hero, dt)) return; if (film3()) { own3.sella(hero, dt, now); if (behind) second.beside(hero, dt); } else hero.update(dt, {mode, run: p.run, speed: Math.abs(p.vx), vy: p.vy, flip: p.flip > 0 ? p.flip / 0.35 : 0, t: 1 - p.dodge / (TUNE.dodgeTime + K.dodge), aim, drawn: p.aim ? 1 : p.pose > 0.12 ? 0.05 : 0, face: p.dodge > 0 ? p.dodgeDir : p.face, time: now, yaw: aim && !aim[0] ? (p.face > 0 ? 1 : -1) * 1.45 : undefined}); if (p.dodge > 0) hero.root.position.y += 0.2 * Math.sin(Math.PI * clamp01(1 - p.dodge / (TUNE.dodgeTime + K.dodge))); // or her head dips into the ground
  hero.root.visible = (state !== 'dead' || p.down) && !(!p.down && p.hurt > 0 && p.hurt < 0.67 && p.hurt * 14 % 2 > 1); flash(hero, p.dodge > 0 ? 0.35 : p.hurt > 0.85 ? 0.8 : 0);
  guard.visible = p.catching > 0 && state === 'play'; guard.position.set(X(p.x), Y(p.y) + 0.95, z); guard.scale.setScalar((TUNE.catchReach + K.catchReach) / 30 * (0.85 + 0.3 * (1 - clamp01(p.catching / 0.2)))); guard.lookAt(camera.position); shield.visible = !!p.shield && state === 'play'; shield.position.set(X(p.x), Y(p.y) + 0.95, z);
  return z;
}
// Phones: the far land as a picture that slides along (view/backdrop.js), from 8 metres behind the road on, near the boss from BEHIND: it is deep, and its far side must not be cut off. Only while the eye looks at the road from the side.
const NEAREST = OWN.FAR_LAND || 8, BEHIND = Math.max(12, 5 - (OWN.BOSS_DEPTH?.[0] ?? -5.5)), backdrop = PHONE && OWN.BACKDROP !== false ? screen.backdrop = createBackdrop({renderer, scene, screen, sky: sky3, up: OWN.UP || [0, OWN.INSIDE ? 0 : 1]}) : null, side3 = () => state === 'play' && !film3() && eye.close < 0.01 && !intro.on; let behind3 = BEHIND; const line3 = () => own3.behind?.() || (boss && Math.abs(X(boss.x) - focus.x) < (behind3 > NEAREST ? 62 : 55) ? BEHIND : NEAREST); // a level says behind() while its boss stands deeper than that: a body the line cuts through is drawn twice
// flat: right now the level's own last pass asks how far the far land is
function showPeople(dt) { cards?.plan(dt, side3() || own3.small?.() ? LIGHT[quality.level].cards + (quality.steady ? 3 : 1) : 0, screen.heavy);
  const z = second.on ? second.both(dt) : second.alone(dt);
  shared.uPlayer.value.set(X(p.x), Y(p.y), z);
  carriers.length = 0; const pouch = (a, who) => { if (who.coins > 0) carriers.push([a.root.position, who]); }; // what they carry until they meet you hangs at their belt
  // Children: small ones, then teenagers, then the villager with the same face (models and moves by Astra, approved by Arnaud on 2026-12-23).
  const turned = {run: 1, walk: 1, tag: 1, throw: 1, catch: 1}; for (const f of folk) if (young(f) && !f.inside && seen(f.x)) {
    const a = someone(f, f.job === 'baby' ? 'small' : 'teen', f.look); if (!a) continue; const g = f.game, side = turned[f.act] || g?.ready;
    stand(a, f.x, f.y, g?.kind === 'ball' ? -0.75 : -0.3 - f.seed * 0.7, dt); move(a, {pose: playPose, mode: f.act || 'stand', run: f.run * S, t: g?.kind === 'ball' ? clamp01(g.at / BALL.throw) : 0, time: now, seed: f.seed, yaw: side ? f.face * 1.4 : f.face * 0.45}, dt); a.ball = now;
  }
  games.filter(g => g.kind === 'ball' && g.ready && seen(g.a.x)).slice(0, balls.length).forEach((g, i) => {
    const b = balls[i], A = actors.get(g.from), B = actors.get(g.from === g.a ? g.b : g.a), h = q => q && (q.J.held || q.J.foreR).getWorldPosition(new T.Vector3()); if (!A || !B) return; b.used = true; A.root.updateMatrixWorld(true); B.root.updateMatrixWorld(true); const to = h(B), k = clamp01((g.at - BALL.leaves) / (BALL.lands - BALL.leaves)), P = b.root.position, dir = Math.sign(g.a.x - g.b.x);
    if (g.at < BALL.leaves) g.hand = h(A).clone(); P.lerpVectors(g.hand || h(A), to, k); if (k > 0 && k < 1) { P.y += Math.sin(k * Math.PI) * 0.55; b.roll.rotation.z -= dt * 9 * (g.from === g.a ? -dir : dir); }
  });
  for (const b of balls) { b.root.visible = !!b.used; b.used = false; }
  for (const f of folk) if (seen(f.x) && !f.inside && !young(f)) {
    const a = someone(f, f.home ? 'wanderer' : f.job === 'free' ? 'villager' : f.job, f.look), farm = f.job === 'farmer' && f.farm && Math.abs(f.x - f.farm.x) < 80 && f.mode !== 'go', chop = f.mode === 'chop' || f.mode === 'build', fishes = f.mode === 'fish' && f.fish && pastimes; if (!a) continue; a.J.tool.scale.setScalar(fishes ? 0.001 : 1);
    stand(a, f.x, f.y, farm ? -4.9 + (f.row || 0) * 0.5 : chop ? -1.9 : (-0.55 - f.seed * 1.1) * (1 - (f.bank || 0)) + (LAND.bank ?? 2.66) * (f.bank || 0), dt); move(a, {mode: fishes ? 'fish' : f.mode === 'go' ? 'run' : chop ? 'swing' : f.mode === 'work' ? 'work' : f.mode === 'cheer' ? 'cheer' : f.job === 'free' && !f.task && !f.home && clock.part === 'night' && f.mode === 'stand' && f.seed > 0.4 ? 'sit' : 'stand', run: f.run, speed: f.flee > 0 ? 190 : 100, time: now, seed: f.seed, beat: f.beat, axe: f.mode === 'chop', face: f.face, pull: fishes && f.fish.t > f.fish.bite + 1.2 ? 1 : 0, yaw: fishes ? f.face * 0.62 : f.wet && f.mode === 'go' && f.bank < 1 && f.bank > 0.02 ? f.face * 0.2 : f.mode === 'chop' ? Math.PI - f.face * 0.5 : chop ? f.face * 1.75 : undefined}, dt); flash(a, f.hurt > 1.1 ? 0.8 : 0); pouch(a, f); if (fishes) { a.root.updateMatrixWorld(true); pastimes.fish(f, a, dt, now); }
  }
  if (shop) { if (two.on) two.show(two.nearer(MERCHANT.x)); const s = state === 'play' ? spot() : null; shop.show(seen(MERCHANT.x), MERCHANT.x, wares, s?.ware ? wares.indexOf(s.ware) : -1, now, dt, clamp01(clock.light * 0.6), {mode: now - soldAt < 1.2 ? 'cheer' : s?.ware ? 'offer' : 'keep'}); if (two.on) two.show(); }
  const aboard = mate && !mate.through && own3.guest?.(mate); /* where a level has taken them: {x, y, z, yaw} in metres */ if (mate && !mate.through && (aboard || seen(mate.x))) { const own = OWN.MATE && havePerson('mate'), a = own ? actor(mate, 'mate', () => newPerson('mate')) : someone(mate, 'wanderer', LEVEL.number), y = mate.y ?? standAt(mate.x); if (a) { if (aboard) a.root.position.set(aboard.x, aboard.y, aboard.z); else stand(a, mate.x, y, mate.z ?? band3.back, dt); a.root.userData.friend = !!aboard; move(a, own ? ownPose(OWN.MATE, mate, now) : matePose(mate, now), dt); if (mate.light) a.flash.w = mate.light * 1.6; if (aboard) a.root.rotation.y = aboard.yaw; } band3.show(mate, aboard ? [aboard.x, aboard.y, aboard.z] : [X(mate.x), Y(y) + (own3.floor?.(mate.x, y) || 0), mate.z], a, dt, now); band3.first().userData.friend = !!aboard; } else band3.show(null);
  if (seen(PRIEST.x)) { const a = someone(PRIEST, 'mender', PRIEST.look), since = now - (p.healed ?? -9); if (a) { stand(a, PRIEST.x, 312, -1.2, dt); move(a, {mode: since < 1.1 ? 'cheer' : 'stand', time: now, seed: 0.4, face: p.x < PRIEST.x ? -1 : 1}, dt); } }
  if (seen(camp.x)) for (const o of camp.guests) { const i = o.seat, way = o.way, a = someone(o, 'wanderer', o.look); if (!a) continue; stand(a, campSpot(o), standAt(campSpot(o)), -1.45, dt); move(a, way > 0 ? {mode: 'run', speed: 70, time: now, seed: i * 0.3, run: 330 - way, face: -1} : {mode: !pastimes ? i < 2 ? 'sit' : 'talk' : ['roast', 'stir', 'eat'][i] || 'talk', says: camp.guests.length > 1 && camp.guests[Math.floor(now / 3.4) % camp.guests.length] === o, time: now, seed: i * 0.3, face: i && i < 4 ? -1 : 1}, dt); if (pastimes && way <= 0 && i < 3) { a.root.updateMatrixWorld(true); pastimes.hold(a, ['roast', 'ladle', 'bowl'][i], 1.45, 0.3 + 0.05 * Math.sin(now * 0.8), i === 1 ? [X(camp.x + 74) + 0.1 + 0.07 * Math.sin(now * 2.6), 0.84, -1.72 + 0.09 * Math.cos(now * 2.6)] : null); } } if (pastimes) { if (seen(camp.x)) pastimes.pot(X(camp.x + 74), -1.75); } // two sit by the fire, the third stands, and they talk in turns
  siege3.show(dt, now, seen, views.snap); for (const d of downed) if (seen(d.unit.x)) siege3.fall(d, dt, now);
  for (const u of units) if (seen(u.x)) {
    if (u.kind === 'rider') { const a = siege3.rider(u, dt, now); if (a) { a.root.position.y += own3.floor?.(u.x, u.y) || 0; if (u.aside !== undefined) a.root.position.z = u.aside; if (u.light > 0) a.flash.w = u.light * 1.6; pouch(a, u); } continue; }
    const up = u.lift > 0, high = up && u.tower && u.lift >= deckOf(u.tower), a = someone(u, WHO[u.kind], u.look); if (!a) continue; u.seed ??= Math.random(); stand(a, u.x, u.y, up ? (u.perch = !u.tower ? u.perch ?? -3.3 : !onWall(u.tower) ? -3.3 + (u.row ? -0.34 : 0.34) : PERCH[STAGES[u.tower.stage].top ? 1 : 0] - (PERCH[2] || 0) * u.seat) : u.aside ?? -0.4 - u.seed * 1.2, dt); flash(a, u.light > 0 ? u.light * 1.6 : u.hurt > 0.5 ? 0.8 : 0); pouch(a, u); if (u.hop) { move(a, {mode: 'air', vy: u.hop, time: now, seed: u.seed, face: u.face}, dt); continue; } // light, hop, aside: on the way to the next level (rules/march.js)
    if (TROOPS[u.kind].melee) { move(a, {mode: u.mode === 'slash' ? 'slash' : u.mode === 'go' ? 'run' : u.guard ? 'guard' : 'stand', t: 1 - u.t / 0.34, run: u.run, speed: 130, time: now, seed: u.seed, face: u.face}, dt); continue; }
    const foe = mobs.length ? mobs.reduce((a, b) => Math.abs(a.x - u.x) < Math.abs(b.x - u.x) ? a : b) : null, shoots = u.mode === 'draw' || u.mode === 'loosed', dy = foe ? middle(foe) - (u.y - 20) : 0, dx = foe ? Math.abs(foe.x - u.x) : 1;
    move(a, {mode: u.mode === 'go' || u.mode === 'climb' ? 'run' : 'stand', run: u.run, speed: 120, time: now, seed: u.seed, face: u.face, yaw: u.mode === 'climb' ? Math.PI : undefined, aim: shoots ? u.lob ? [Math.abs(u.lob.vx), clamp(u.lob.vy, -Math.abs(u.lob.vx) * 2.4, Math.abs(u.lob.vx) * 2.4) || 0.001] : [dx, clamp(dy, -dx * 1.5, dx * 1.5) || 0.001] : null, drawn: u.mode === 'draw' ? clamp01((0.34 - u.t) / 0.2) : 0}, dt);
  }
  own3.crew?.({someone, actor, move, rider: siege3.rider, who: u => WHO[u.kind]}, dt, now); // soldiers the level shows somewhere else than on the road: aboard the zeppelin
  // The hare and the deer (by Astra, approved by Arnaud on 2026-12-23) keep to the grass behind the road. At dusk they walk off into the woods; in wet areas (wet) they stay on the edge of the road and leave along it.
  for (const b of beasts) if (seen(b.x) && have(b.kind)) {
    const a = actor(b, b.kind, () => { const n = animal(b.kind); n.lod = n.f.lod; if (b.kind === 'hare') n.root.scale.setScalar(1.25); return n; }), gone = b.wet ? 0 : b.away * 0.9, want = b.away && !b.wet ? Math.PI * 0.95 : b.face > 0 ? Math.PI / 2 - 0.25 : -Math.PI / 2 + 0.25; if (!a) continue;
    b.yaw = b.yaw === undefined ? want : b.yaw + (want - b.yaw) * (1 - Math.exp(-dt * 9)); a.root.position.set(X(b.x), low(b.x), depth(b.x, (b.wet ? -1 - b.seed * 0.4 : -1.5 - b.seed * 0.8) - gone)); a.root.rotation.y = b.yaw; a.lod(fine(X(b.x)));
    a.update(dt, {mode: b.dead ? 'fall' : b.mode, run: b.away && !b.wet ? gone : b.run * S, ...(b.dead ? {t: b.dead} : {})}, a.fresh); a.fresh = false;
    a.f.flash.set(1, 1, 1, b.flash > 0 ? 0.6 : 0); a.f.fade.value = clamp01(Math.max(b.away - 7, b.dead - 3));
  }
  for (const d of downedElites) if (seen(d.x)) red3.fallen(d, dt); for (const m of mobs) if (m.elite && (seen(m.x) || m.at !== undefined)) red3.elite(m, dt, {stand, deep, flash, now, lod: (a, x) => a.lod(fine(X(x))), rest: (m, a) => siege3.flames(m, a, dt, now)});
  for (const m of mobs) if (!m.elite && seen(m.x) && have(foeFile(m.kind))) { const T0 = MOBS[m.kind], a = actor(m, 'foe' + m.kind + !!m.tough, () => foe(m.kind, m.tough)); m.lane ??= (rnd(m.spawnX, m.sway) - 0.5) * 0.9; stand(a, m.x, m.y, deep(m, m.lane), dt); const warn = m.mode === 'warn' || m.mode === 'aim'; m.walked = (m.walked || 0) + Math.min(0.6, Math.abs(m.x - (m.was ?? m.x)) * S); m.was = m.x; a.lod(fine(X(m.x))); if (!cards || !cards.waits(a, dt)) poseFoe(a, m, {run: m.walked, time: now + m.lane * 7, moving: Math.abs(m.vx) > 4 && m.mode !== 'stun', warn, act: m.mode === 'act', stun: m.mode === 'stun'}, cards ? cards.paid(a) : dt); flash(a, m.flash > 0 ? 0.6 : warn && m.t * 12 % 2 < 1 ? 0.28 : 0); a.root.scale.setScalar(m.tough ? 1.1 : 1); siege3.flames(m, a, dt, now); }
  purses(carriers, (m, [at, who]) => { m.position.set(at.x - (who.face || 1) * 0.2, at.y + 0.42, at.z + 0.3); m.scale.setScalar(0.5 + Math.min(12, who.coins) * 0.025); });
}
let fresh3 = true; // the first picture after a jump: nothing glides there
// Whatever is on the road stays visible in front of the boss (Arnaud, 2026-12-24: "why dont i see my arrow / character when i shoot boss"): only for the question "who covers whom", its depth from BOSS_BACK to BOSS_FRONT is pressed into the space behind the road. It looks the same.
// from, front, to: other depths, for a part of the boss that lies further back.
const [BOSS_BACK, BOSS_FRONT] = OWN.BOSS_DEPTH || [-5.5, 2.5], ROAD = -0.3;
function behindRoad(out, from = BOSS_BACK, front = ROAD, to = from) { const n = camera.near, f = camera.far, at = z => (f + n) / (f - n) - 2 * n * f / (f - n) / Math.max(1, camera.position.z - z), back = at(from), low = at(to), k = (at(front) - low) / (at(BOSS_FRONT) - back); out.set(k, low - back * k); }
// The Eye sits on the outermost wall that stands (rules/orb.js).
let eye3 = null, eyeSoon = null; window.useEye = key => eye3?.use(key); // the developer menu
function showEye(dt) {
  eyeSoon ||= createEye(W.place || scene, {halo, uTime: shared.uTime}).then(e => { eye3 = e; }); if (!eye3) return;
  const w = town.walls.find(w => w.x === orb.x), s = slots.find(s => s.gate && s.x === orb.x), up = w && w.hp > 0 && s?.m.visible && s.model;
  eye3.show(orb, up ? topOf(s) * s.m.scale.y - 0.5 : 0, w?.stage ?? 0, !!up && seen(orb.x), now, dt, fresh3);
}
function showThings(dt) {
  const list = fn => fn.filter(o => seen(o.x));
  fires([TOWN.fire, camp.x + 74].filter(x => seen(x)), (m, x) => { const pot = pastimes && x !== TOWN.fire; m.position.set(X(x), low(x), x === TOWN.fire ? -1.9 : -1.75); m.children[1].position.y = pot ? 0.68 : 0.88; m.children[1].geometry = pot ? LOW : TALL; }); // pot: a pot hangs over it
  camps3([camp].filter(c => seen(c.x)), (m, c) => m.position.set(X(c.x), low(c.x), -1.85)); // its stones sit under the fire above
  const free = town.build <= 0, empty = free ? [...towerSpots().map(x => [x, -3, 1]), ...farmPlots().map(x => [x, -3.6, 1.5])].filter(o => seen(o[0])) : []; sites(empty, (m, [x, z, s]) => { m.position.set(X(x), low(x), z); m.scale.setScalar(s); });
  const work = jobs.filter(j => seen(j.x)); scaffolds([...work.filter(j => !j.tree).flatMap(j => j.wide ? [[j.x - 60, -2.3], [j.x + 60, -2.3]] : [[j.x, -2.7]]), ...town.walls.filter(w => !OWN.BUILT && w.hp > 0 && !STAGES[w.stage].top && w.age > 1 && seen(w.x)).map(w => [w.x - 24, -2.2])], (m, [x, z]) => m.position.set(X(x), low(x), z)); marks(work.filter(j => j.tree && !inside(j.x, 40) && !LEVEL.covers?.(j.x)), (m, j) => { const i = trees.findIndex(t => t.x === j.x), k = rnd(i, 60); m.position.set(X(j.x), low(j.x), i < 0 ? -3.4 : W.treeZ?.(j.x, k) ?? -3.3 - k * 2.6); }); /* the ribbon hangs on the trunk; W.treeZ: how far back a level plants its trees */
  farms3(farms.filter(f => seen(f.x)), (m, f) => { m.position.set(X(f.x), low(f.x), -4.4); m.scale.setScalar(1 - (1 - clamp01(f.age / 1.2)) ** 3); m.children[1].visible = !lost(f); m.children[1].scale.y = 0.35 + 0.65 * clamp01(f.grow); m.children[1].position.y = (LAND.soil || 0) * (1 - m.children[1].scale.y); }); // behind a broken wall the field lies bare
  showEye(dt); ways3.show(way && [WAY.home, way.x].filter(x => seen(x, 60)), still, dt);
  chests3.forEach((put, q) => put(list(chests).filter(c => c.q === q), (m, c) => {
    const f = m.userData.f, {lid, loot, float} = f.J, fresh = f.of !== c, k = fresh ? 1 : 1 - Math.exp(-dt * 7); f.of = c; f.lod(fine(X(c.x))); m.position.set(X(c.x), Y(c.y), -0.95); lid.rotation.x += ((c.open ? -1.75 : 0) - lid.rotation.x) * k;
    f.full = c.open ? fresh ? 0 : Math.max(0, f.full - dt * 1.6) : 1.5; loot?.scale.setScalar(Math.max(0.0001, Math.min(1, f.full))); // the coins fly out once the lid is up
    if (float) float.position.y = f.rest + (still ? 0 : 0.018 * Math.sin(now * 1.3)); }));
  const open3 = rifts.filter(r => r.open && seen(r.x, 60)); if (!own3.rifts?.(open3)) rifts3(open3, (m, r) => { m.position.set(X(r.x) + (r.hit > 0 ? Math.sin(now * 80) * 0.08 : 0), low(r.x), 0); m.userData.frame.rotation.y = Math.sign(r.x) * -0.55; m.userData.ring.rotation.z = still ? 0 : now * 0.12; m.userData.swirl.material.uniforms.hit.value = r.hit > 0.15 ? 0.7 : 0; });
  
  ruins.forEach((g, i) => { g.visible = Math.abs(g.position.x - focus.x) < 50 + more3(); });
  // flying things
  const put = (m, a, z, trail) => { m.position.set(X(a.x), Y(a.y), z); m.rotation.set(0, 0, -a.a); m.userData.t.visible = trail > 0 && !a.still; m.userData.t.scale.set(trail, 0.22, 1); };
  const planted = a => a.mode === 'planted'; const showArrow = (m, a) => { if (own3.arrow?.(m, a, put)) return; const by = planted(a) || boss.mode !== 'fallen' && Math.abs(a.x - boss.x) < 220 && a.y > boss.y - 330; m.userData.rim.visible = by; m.scale.setScalar(by ? 1.35 : 1); if (planted(a)) { const dir = Math.cos(a.a) < -0.01 ? -1 : 1, slip = a.hold - a.age < 1.5 ? Math.sin(now * 30) * 0.08 : 0; put(m, {x: a.x - Math.cos(a.a) * 9 + dir * 11, y: a.y + 1, a: dir > 0 ? slip : Math.PI + slip}, deep(a, 0.95), 0); m.rotation.y = dir * 0.28; } else put(m, a, a.mode === 'stuck' && a.rests ? 0.1 : 0, a.mode === 'fly' || a.mode === 'home' ? Math.min(2.6, a.age * 26) : 0); };
  flying.mine(arrows.filter(a => seen(a.x) && !a.of), showArrow); flying.friend(arrows.filter(a => a.of && seen(a.x)), showArrow);
  const side = (s, k) => { s.z ??= s.ally ? (s.y < 290 ? -3 : -0.8) : 0; s.z *= Math.exp(-dt * 7); flying[k]; return s.z; };
  flying.ally(shots.filter(s => s.ally && !s.pierce && seen(s.x)), (m, s) => put(m, s, side(s), 1.6)); flying.bolt(shots.filter(s => s.pierce && seen(s.x)), (m, s) => put(m, s, side(s), 3)); const theirs = [...shots, ...fallen].filter(s => !s.ally && !s.own && seen(s.x)); if (!own3.shots?.(theirs)) flying.foe(theirs, (m, s) => put(m, s, 0, ARROWS.foe[4])); /* own: the level draws it */ for (const m of mobs) if (m.mode === 'aim') { /* shown by its raised claws */ }
  red3.show(now); embers3(list(embers), (m, e) => { m.position.set(X(e.x), Y(e.y), 0); m.children[0].rotation.set(now * 3 + e.x, 0, now * 5); }); waves3(waves.filter(w => !w.own && seen(w.x)), (m, w) => { m.position.set(X(w.x), low(w.x), 0); m.scale.set(w.d, 0.85 + Math.sin(now * 30) * 0.15, 1); });
  burning(list(flames.filter(f => !(f.wait > 0))), (m, f) => { m.position.set(X(f.x), low(f.x), 0.2); m.scale.setScalar(Math.min(1, f.t * 2) * 1.15); }); own3.things?.(dt, now); fireballs(list(rocks.filter(r => r.fire && !r.own)), (m, r) => { m.position.set(X(r.x), Y(r.y), 0); m.children[0].rotation.set(now * 6 + r.goal, 0, now * 8); }); rubbleRocks(list(rocks.filter(r => !r.fire && !r.own && !r.seed)), (m, r) => { m.position.set(X(r.x), Y(r.y), 0); m.rotation.set(now * 5, now * 3, 0); }); targets(rocks.filter(r => !r.unseen), (m, r) => { m.position.set(X(r.goal), Y(standAt(r.goal)) + 0.05, 0); m.scale.setScalar(1 + Math.sin(now * 12) * 0.12); });
  bags3(list(bags.filter(forMe)), (m, b) => { const u = m.userData, c = RARITY[b.i % 4].color; m.position.set(X(b.x), Y(b.y) + (b.ground ? 0.12 + (still ? 0 : Math.sin(now * 2 + b.x) * 0.06) : 0), 0.1); const t = icon(b.slot, b.i); if (u.m.material.map !== t) { u.m.material.map = t; u.m.material.needsUpdate = true; } if (!b.warm) { b.warm = true; warm(b.slot, b.i, SLOTS.map(s => run.gear[s] ?? -1), p.who ? 'aviator' : 'sella'); } u.h.material.color.set(c); u.b.material.uniforms.c.value.set(c); u.b.visible = b.ground; m.scale.setScalar(clamp01((TUNE.bagLife - b.age) / 1.5) || 0.001); });
  let n = 0; for (const c of coins) if (n < 120 && seen(c.x)) { D.position.set(X(c.x), Y(c.y), 0.25 + (rnd(c.x | 0) - 0.5) * 0.5); D.rotation.set(0, c.age * 5, 0); D.scale.setScalar(1); D.updateMatrix(); coins3.setMatrixAt(n++, D.matrix); } coins3.count = n; coins3.instanceMatrix.needsUpdate = true;
  let a = 0, g = 0; for (const b of bits) { if (b.text) continue; b.z ??= (Math.random() - 0.5) * 0.8; b.vz ??= (Math.random() - 0.5) * 3.4; b.z += b.vz * dt; D.position.set(X(b.x), Math.max(low(b.x) + 0.03, Y(b.y)), b.z); D.rotation.set(b.life * 7 + b.z * 9, b.life * 5, b.z * 5);
    if (b.glass) { if (g < 400) { D.scale.setScalar(b.r * 0.045 * Math.min(1, b.life * 3)); D.updateMatrix(); glassy.setMatrixAt(g, D.matrix); glassy.setColorAt(g++, Cc.set(b.c).multiplyScalar(1.5)); } } else if (a < 700) { D.scale.setScalar(b.r * 0.04 * Math.min(1, b.life * 5)); D.updateMatrix(); sparks.setMatrixAt(a, D.matrix); sparks.setColorAt(a++, Cc.set(b.c).multiplyScalar(1.4)); } }
  sparks.count = a; glassy.count = g; for (const m of [sparks, glassy]) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
}

/* ---------- day, dusk and night ---------- */
const sunDir = new T.Vector3(), water = {deep: ['#1b5a5c', '#4a5570', '#0e2038'], shallow: ['#5f9a80', '#a08a84', '#24465a'], glint: ['#ffffff', '#ffd9b4', '#8fa8d0'], far: ['#ffffff', '#f0b9a4', '#3f5a86']}, mixed = (to, list, L) => L <= 1 ? to.set(list[0]).lerp(Cc.set(list[1]), L) : to.set(list[1]).lerp(Cc.set(list[2]), L - 1);
let hourNow = null;
// The sun shows how much of the day is left, the moon does it at night (Arnaud, 2026-12-23: rises in the east, right, sets in the west, left). A night has no fixed length: the moon slows down on its way and goes when the night is over.
const path = {sun: 0, moon: 0, wide: 0.4, day: -1, fight: 0, high: null}; let before = null; // high: how high the sun or moon stands, where the red moon's coming says it. before: how the sky stood when it began // OWN.MOONLIT: the boss is fought by moonlight, whatever the hour
function skyPath(dt) {
  if (clock.turn == null) before = null;
  else before ||= {light: shownLight, across: shownLight >= 1.5 ? path.moon : path.sun, high: Math.asin(sky3.u.sunD.value.y), dir: sky3.now.light.clone(), reflected: false};
  const time = awake() || gate, moonlit = OWN.MOONLIT && time, sun = time && !moonlit ? 0.93 : clock.part === 'day' ? clock.t / (TUNE.day + TUNE.dusk) : clock.part === 'dusk' ? (TUNE.day + clock.t) / (TUNE.day + TUNE.dusk) : 1, moon = clock.part === 'night' ? 1 - Math.exp(-(Math.max(0, clock.t) + 9) / 75) : clock.part === 'day' ? path.moon : 0.08;
  if (path.day !== clock.day || views.snap || views.fresh) { path.day = clock.day; path.sun = sun; path.moon = clock.part === 'day' ? path.moon : moon; } const ease = 1 - Math.exp(-dt * 0.9); path.sun += (sun - path.sun) * ease; path.moon += ((moonlit ? 0.62 : moon) - path.moon) * ease; path.fight = views.snap ? +!!moonlit : path.fight + (+!!moonlit - path.fight) * (1 - Math.exp(-dt * 0.7)); path.wide = Math.atan(Math.tan(17 * Math.PI / 180) * Math.min(2.4, camera.aspect)) * 0.86; path.wide = lerp(path.wide, 1.35, eye.close); // seen from behind her, the sun rises straight ahead
  // Only the side view uses the daytime arc. Follow the camera into the
  // original perspective and ease back to the fixed boss position.
  const travel = time || titleView || film3() ? 0 : 1;
  path.side = views.snap || views.fresh || path.side == null ? travel : lerp(path.side, travel, ease);
  path.span = .89 * Math.tan(17 * Math.PI / 180) * Math.min(2.4, camera.aspect);
  path.travel = smooth(.001, .999, path.side) * (1 - smooth(0, .6, eye.close));
  path.high = null;
  if (before) { const r = red3.turn(before); path.sun = path.moon = r.across; path.high = r.high; return r.light; }
  if (clock.bloody && clock.part === 'night') { path.moon = red3.moon.across; path.high = red3.moon.high; }
  return clock.part === 'night' || time && !moonlit ? 0 : path.fight > 0.01 ? 2 * path.fight : Math.max(0.5 * (1 - smooth(0.02, 0.14, path.sun)), 0.65 * smooth(0.76, 0.92, path.sun)); // warm light in the morning and before dusk
}
const hourOf = dt => { const L = skyPath(dt); return clock.turn == null ? Math.max(clock.light, L) : L; }; let shownLight = 0;
// Ease changes of boss state in game time. Road and hour weights already
// use smooth fades and reach exact zero, including on the way back to day.
let lastPhase, lastTime, previous, change, fromWeight, titleView = false, jumped = true; // jumped: a new place in this picture. Not fresh3, which a look through a travel portal sets too
function weight(x) {
  const hour = clock.light, active = awake();
  const phase = boss && bossFell() ? 'fallen' : active ? boss.phase : 'asleep';
  const [day,dusk,night] = style.byHour ?? [0,1,1];
  const ordinary = lerp(lerp(day,dusk,smooth(0,1,hour)),night,smooth(1,2,hour));
  const red = red3.strength;
  const normal = lerp(ordinary,style.red?.weight ?? ordinary,red);
  const context = {x, hour, active, phase, mood, normal, red, turn: clock.turn, gate, age: mate?.age || 0};
  const zone = style.place?.(context) ?? normal;
  const region = style.arena?.(context) ?? smooth(X(ARENA)-18,X(ARENA),x);
  const fight = style.boss?.[phase] ?? (active ? style.boss?.awake : 0) ?? 0;
  const target = clamp01(style.weight ? style.weight(context) : lerp(zone,fight,active ? 1 : clamp01(region)));
  if (lastTime == null || now < lastTime || jumped) change = null;
  else if (phase !== lastPhase) { change=now; fromWeight=previous; }
  lastPhase=phase;
  lastTime=now;
  return previous = change == null ? target : lerp(fromWeight,target,smooth(0,1,now-change));
}
const lamps = style.lamps || {};
const warmColours = lamps.warm ?? ['#ffb65c','#ff9a48','#ffa860'];
function light(L, dt = 0, viewer = focus.x, through = false) { // 0 day, 1 dusk, 2 night
  const land = moodAt(focus.x);
  // A travel window borrows the camera, but shares the player's sky.
  const fine = shared.uFine.value = FINE && !titleView ? weight(viewer) : 0;
  shared.uHush.value = titleView ? 0 : (style.dusky ? 1 : fine) * smooth(0, 1, clock.light);
  const outside = style.outside?.(land) ?? 1;
  const darkPlace = baseLight.dark?.(land) ?? 0;
  // A turn owns the sunset. Ease out an existing dusk instead of layering two skies.
  path.turnFade = before ? smooth(0, .13 * RED.turn, clock.turn) : 0;
  L = shownLight = Math.max(0, Math.min(2, L)); const n = hourNow = sky3.hour({dusk: clamp01(L), night: style.nightfall ? style.nightfall(clamp01(L - 1)) : clamp01(L - 1), mood: land, path}); own3.hour?.(n); /* the level can change the light itself here */
  sky3.u.t.value = shared.uTime.value;
  // A phone can miss every sixth frame while it lights the four strips together.
  // Change the reflection at twilight, not when the cache happens to expire.
  if (before && !before.reflected && clock.turn >= 0.47 * RED.turn) {
    // Bake the red sky without the normal blue night panorama.
    shared.uBlood.value = 1;
    red3.reflect(sky3, path.wide);
    before.reflected = true;
  }
  if (!film3()) red3.hour(n, sky3.u, dt, views.snap || views.fresh);
  // The disc appears first. Only the light weight colours the scenery, including dawn.
  const blood = shared.uBlood.value = fine && !film3() ? n.red * (style.red?.strength ?? 1) * (style.weight ? 1 : fine) : 0;
  if (blood) {
    if (!before && !clock.bloody && clock.part === 'day') {
      // The clock crosses from moon to sun two seconds into the four-second fade.
      const rise = smooth(1.5, 2, L);
      sky3.u.red.value = smooth(1.50, 1.64, L);
      if (L >= 1.5) {
        const h = lerp(-.14, red3.moon.high, rise);
        const angle = Math.cos(Math.PI * path.moon) * path.wide;
        sky3.u.sunD.value.set(Math.sin(angle)*Math.cos(h), Math.sin(h), -Math.cos(angle)*Math.cos(h));
      }
    }
    n.fog.g *= 1 - .52*blood;
    n.fog.b *= 1 - .41*blood;
    n.hemi[0].b *= 1 - .48*blood;
    n.hemi[1].b *= 1 - .38*blood;
    n.sun.b *= 1 - .35*blood;
    n.exposure *= 1 - .09*blood;
  }
  if (!before && (frameNo % 6 === 1 || views.fresh)) sky3.mirror(scene, undefined, views.fresh);
  views.fresh = false;
  const lunar = smooth(.15,.91,n.night)*outside;
  scene.environmentIntensity = .75 + fine*((style.environment ?? .75)-.75-(style.moonDim ?? 0)*lunar);
  if (blood) scene.environmentIntensity = lerp(scene.environmentIntensity, .44, blood);
  sunDir.copy(n.light); shared.uSunDir.value.copy(n.light); shared.uSunCol.value.copy(n.sun).multiplyScalar(n.strength * 0.3); shared.uNight.value = Math.max(clamp01(L * 0.8 - 0.35), darkPlace * 0.75); scene.fog.near = KEYS.reduce((v, k) => lerp(v, MIST[k][0], mood[k]), 40); scene.fog.far = KEYS.reduce((v, k) => lerp(v, MIST[k][1], mood[k]), 330); if (PHONE) { scene.fog.near = Math.round(scene.fog.near * 4) / 4; scene.fog.far = Math.round(scene.fog.far); } /* in steps nobody sees: each change goes to 20 drawing programs */
  sun.color.copy(n.sun); sun.intensity = n.strength; sky.color.copy(n.hemi[0]); sky.groundColor.copy(n.hemi[1]); sky.intensity = n.power; scene.fog.color.copy(n.fog); screen.exposure = n.exposure;
  const w = W.water.material.uniforms; w.fogColor.value.copy(n.fog); mixed(w.deep.value, water.deep, L); mixed(w.shallow.value, water.shallow, L); mixed(w.glint.value, water.glint, L); red3.water(w); mixed(V3c, water.far, L); V3c.lerp(Cc.set('#4a6fa0'), darkPlace * 0.7 * (1 - clamp01(L - 1))); for (const m of W.farMats) m.color.copy(V3c); own3.sky?.(n, L); W.castle.userData.haze.value.copy(n.fog).lerp(sky3.u.mid.value, 0.35);
  const far = more3() > 0, half = far ? 38 : behind ? 30 : 26; if (far !== !!sun.wide) { sun.wide = far; Object.assign(sun.shadow.camera, {left: -half, right: half}); sun.shadow.camera.updateProjectionMatrix(); } sun.target.position.set(focus.x - (far ? 8 : 0), 0, -3); const step = half * 2 / sun.shadow.mapSize.x; sun.target.position.x = Math.round(sun.target.position.x / step) * step; sun.position.copy(sun.target.position).addScaledVector(sunDir, 60);
  if (before) {
    const f = clock.turn / RED.turn;
    before.base = scene.environmentIntensity; before.reflection = 1 - smooth(0.13, 0.38, f) + smooth(0.48, 0.90, f);
  }
  // the nearest lamps and fires really light their surroundings
  // The travel picture shares the sky. Build its lamps without the extra
  // halo, since the main screen will make one through the glass.
  if (through) shared.uFine.value = 0;
  const dark = DARK(L), all = []; const add = (x, y, z, c, a, r = 13) => a > 0.02 && seen(x, 34) && all.push([X(x), y, z, c, a, r, Math.abs(X(x) - focus.x)]);
  const amber = shared.uFine.value ? Cc.set('#ffc76a').lerp(V3c.set(lamps.tint ?? '#ffac50'), fine).getHex() : '#ffc76a';
  for (const x of TOWN.lamps) if (inside(x) && !siege3.lampOff(x)) add(x, 2.5, -0.5, amber, dark * (.8+(lamps.boost ?? .35)*shared.uFine.value)); if (shop) add(MERCHANT.x + 17, 1.8, -1.7, '#ffb65c', dark * 1.1); { const l = band3.lamp(mate); if (l) add(mate.x + l[0] * 20, l[1] + low(mate.x), l[2], shared.uFine.value && l[3]==='#ffb65c' ? amber : l[3], l[4] * (0.35 + dark)); } const fl = still ? 1 : 0.92 + 0.08 * Math.sin(now * 11); for (const x of [TOWN.fire, camp.x + 74]) add(x, 1 + low(x), -1.2, '#ff9a48', dark * 1.2 * fl); for (const [x, k] of siege3.glow()) add(x, 0.9 + low(x), 0.5, '#ffa860', 0.8 * k * fl); for (const r of rifts) if (r.open) add(r.x, 2.2 + low(r.x), 0.8, OWN.RIFT_LIGHT || '#b469ff', 0.35 + dark * 0.9); if (way) for (const x of [WAY.home, way.x]) add(x, 1.9, -1.6, ways3.colour(), (0.3 + dark * 1.1) * clamp01(way.age)); if (orb.at) add(orb.at[0], Math.max(1.2, Y(orb.at[1])), 1, eye3?.light() || '#ffc36a', 1.3); own3.glow?.(add); for (const e of embers) add(e.x, Y(e.y), 0, '#ff6a7a', 0.6, 7); add(p.x + p.face * 14, 2.4, 1.6, '#c4d6ff', dark * 0.42, 9);
  // Some levels supply all their lamps through glows or lamps.
  const collect = () => {
    glows(focus.x, (x, y, z, c, a, r) => add(x / S, y, z, c, a, r));
    all.sort((a,b) => a[6]-b[6]);
    own3.lamps?.(all,L);
  };
  if (lamps.warm) collect();
  if (shared.uFine.value) {
    shared.uLocal.value.set(smooth(.45,1,L)*outside, clamp01(L-1));
    const pools=shared.uPools.value;
    pools.setScalar(1e4);
    const candidates = all.filter(o=>o[3]===amber || warmColours.includes(o[3]));
    for (const x of lamps.pools ?? []) candidates.push([x,0,0,0,0,0,Math.abs(x-focus.x)]);
    candidates
      .sort((a,b)=>a[6]-b[6]).slice(0,4).forEach((o,i)=>pools.setComponent(i,o[0]));
  }
  if (!lamps.warm) collect();
  if (W.canal?.uniforms?.tint) red3.water(W.canal.uniforms); lights.forEach((l, i) => { const o = all[i]; l.visible = true; if (!o) { l.intensity = 0; return; } l.position.set(o[0], o[1], o[2]); l.color.set(o[3]); l.intensity = o[4] * 16; l.distance = o[5]; }); shineOwn(scene, moreLights, lights);
  return fine;
}
// Phones: a lamp that is out stands at the eye of whoever looks. Seen from there it never moves, so its place isn't sent to 20 drawing programs in every picture.
if (PHONE) scene.onBeforeRender = (r, s, eye) => { for (const l of lights) if (l.intensity === 0) l.matrixWorld.copyPosition(eye.matrixWorld); };

/* ---------- the camera: from the side like the 2D game, or behind Sella ---------- */
const focus = new T.Vector3(), eye = {x: 0, y: 4.6, turn: 0, close: 0, far: 0, dir: 1, back: 0, px: 0, py: 0}; let behind = false;
export const views = {top: topAt, eyeTop: () => [eye3?.root.visible ? eye3.top() : 6, -2.7], get behind() { return behind; }, set behind(v) { behind = v; }, camera, project(x, y, z = 0) { const own = own3.project?.(x, y, z); if (own) return own; V.set(x, y, z).project(camera); return [(V.x + 1) / 2, (1 - V.y) / 2, V.z < 1]; }, snap: true,
  get close() { return eye.k || 0; } /* 0: from the side, 1: from behind Sella */, away: (x, y, z = 0) => camera.position.distanceTo(V.set(x, y, z)),
  // Does a standing wall with its door shut hide this point from the camera?
  hidden(x, y, z = 0) { const c = camera.position; for (const s of slots) { const w = s.gate && s.m.visible && s.model && s.wall; if (!w || w.hp <= 0 || w.open) continue; const t = (s.m.position.x - c.x) / (x - c.x); if (!(t > 0 && t < 1)) continue; const [a, b] = wideOf(s), side = lerp(c.z, z, t) - s.m.position.z; if (side > a && side < b && lerp(c.y, y, t) < wallTop(w) * S * s.m.scale.y) return true; } return false; }};
own3 = OWN.createLevel({scene, camera, actors, renderer, screen, W, focus, land, still, shared, crowd, halo, flame, beamMat, LIGHTEN, trail, seen, behindRoad, lampOff: x => siege3.lampOff(x), quality3, sun, sky, sky3, lights, mixed, quality: () => quality.level, get fresh() { return fresh3; }});
const none = () => {};
export const intro = OWN.createOpening?.({camera, W, sky: sky3.mesh, focus, still, scene, renderer, her: () => hero, hall: hall3, loaded: rest}) || {on: false, calm: 0, song: 1, wanted: () => false, bring: () => Promise.resolve(), start: none, skip: none, stop: none, move: none, look: none, draw: none}; // the opening shot before each new game started from the title screen, where the level has one
const goodbye = {t: 0}, V3c = new T.Color();
// A phone in the hand (Arnaud, 30 December 2026, of the boss fights on an iPhone: "it seem too dezoom its hard to see"): in a fight the eye comes as close as it can while everybody who plays, the boss and what is thrown stay in the picture. Tablets and computers keep the wide view.
// CLOSER, in metres: room above Sella's head and under her feet (a strip of water), and beside and above the boss; near: never closer than this; most: nor than this part of the wide view's distance; thumbs: she stays within this part of the picture's width, because the thumbs lie in both corners. A level may name its boss's box itself, because GOLEM is what arrows meet and not what one sees: near() in createLevel gives {x0, x1, y0, y1} in pixels of the rules, or null for the wide view.
const CLOSER = {over: 3.6, under: 1.1, beside: 1.2, above: 0.8, near: 23.5, most: 0.69, thumbs: 0.64}, HAND = PHONE && Math.min(screenSide(), 1e9) < 500; camera.userData.hand = HAND; let zoomed = {on: 0, z: 1, cx: 0, cy: 0, calm: 0};
function screenSide() { const b = canvas.parentElement; return Math.min(b.clientWidth || innerWidth, b.clientHeight || innerHeight); }
function closer(at, on, dt) {
  const q = zoomed, ease = r => views.snap ? 1 : 1 - Math.exp(-dt * r); views.wide = {...at}; if (views.far) return at; q.on += (on - q.on) * ease(1.6); if (q.on < 0.002) { q.on = 0; q.z = 1; q.cx = q.cy = 0; return at; }
  const C = CLOSER, tan = Math.tan(17 * Math.PI / 180), N = own3.near ? own3.near() : {x0: boss.x - GOLEM.half, x1: boss.x + GOLEM.half, y0: boss.y - GOLEM.top, y1: boss.y}; let l = 1e9, r = -1e9, L = 1e9, R = -1e9, t = -1e9, b = 1e9, z = 1, dx = 0, dy = 0;
  if (N) {
    for (const o of two.on ? two.kits.map(k => k.p) : [p]) { l = Math.min(l, X(o.x)); r = Math.max(r, X(o.x)); t = Math.max(t, Y(o.y) + C.over); b = Math.min(b, Y(Math.max(o.y, standAt(o.x))) - C.under); }
    L = X(N.x0) - C.beside; R = X(N.x1) + C.beside; t = Math.max(t, Y(N.y0) + C.above); b = Math.min(b, Y(N.y1) - C.beside);
    const need = Math.max(C.near, at.dist * C.most, Math.max((R - L) / 2, (r - l) / 2 / C.thumbs, (r - L) / (1 + C.thumbs), (R - l) / (1 + C.thumbs)) / tan / camera.aspect, (t - b) / 2 / tan); z = Math.min(1, need / at.dist);
    // It moves away at once when something needs the room, and comes closer only after a while: a picture that breathes makes one seasick.
    if (z > q.z) q.calm = 0; else if (z > q.z - 0.06) z = q.z; else if ((q.calm += dt) < 0.9 && q.on > 0.5 && !views.snap) z = q.z;
    const d = at.dist * Math.max(z, q.z), w = d * tan * camera.aspect, h = d * tan, fit = (v, a, b) => a > b ? (a + b) / 2 : Math.min(b, Math.max(a, v)); const some = clamp01((1 - Math.max(z, q.z)) / 0.08); dx = (fit(at.cx, Math.max(r - w * C.thumbs, R - w), Math.min(l + w * C.thumbs, L + w)) - at.cx) * some; dy = (fit(at.cy, t - h, b + h) - at.cy) * some; // the wide view keeps its own place
  }
  q.z += (z - q.z) * ease(z > q.z ? 3.4 : 1.3); q.cx += (dx - q.cx) * ease(3.4); q.cy += (dy - q.cy) * ease(3.4); const k = smooth(0, 1, q.on);
  return {cx: at.cx + q.cx * k, cy: at.cy + q.cy * k, high: at.high * lerp(1, q.z, k), dist: at.dist * lerp(1, q.z, k)};
}
const guideZoom = dist => guide ? Math.max(guide.least || 1, guide.wide * S / (dist * (camera.aspect < 1.6 ? 1.6 / camera.aspect : 1) * Math.tan(17 * Math.PI / 180) * camera.aspect)) : 1; // how far to step back to see that much
function moveCamera(dt) {
  eye.k = 0; if (film3() && own3.look(camera)) return;
  const ease = r => views.snap ? 1 : 1 - Math.exp(-dt * r), rises = !!beamView()?.boss /* the boss is just waking: the picture stays as it was while the beam burned */, fight = awake() && !rises && Math.abs(boss.x - p.x) < 460 ? 1 : 0, danger = fight || mobs.some(m => Math.abs(m.x - p.x) < 420) ? 1 : 0; W.castle.visible = true; screen.last.uniforms.white.value = 0;
  if (state === 'ending' && ending >= 1.2 || state === 'won') { // the way up into the castle
    if (own3.leave) return own3.leave(camera, state === 'won' ? 7 + (goodbye.t += dt) : ending);
    const t = state === 'won' ? 7 + (goodbye.t += dt) : ending, k = smooth(1.2, 6.5, t), a = 0.5 - k * 0.62 - (state === 'won' && !still ? goodbye.t * 0.012 : 0); W.castle.userData.relod(0); W.castle.position.set(focus.x, 150, -260); W.castle.scale.setScalar(1); W.castle.rotation.y = 0; const r = lerp(170, 118, k), cx = lerp(0, -30, k); camera.fov = 46; camera.position.set(focus.x + Math.sin(a) * r, lerp(112, 158, k), -260 + Math.cos(a) * r); camera.lookAt(focus.x + cx, lerp(180, 176, k), -260); camera.updateProjectionMatrix(); const m = W.castle.userData; m.hazeAmount.value = 0.05; m.first.value = smooth(4, 5.5, t); screen.last.uniforms.white.value = 1 - smooth(1.2, 2.4, t); return; }
  goodbye.t = 0; W.castle.userData.relod(1); /* never 2: that far version is torn to pieces, and a slow computer showed it (31 December 2026) */ W.castle.userData.first.value = 0; 
  const {about = 0, tall = 0, aside = false} = !rises && own3.eye?.() || {}; eye.close += ((behind && !aside ? 1 : 0) - eye.close) * ease(3.2); eye.back = p.face !== eye.dir && Math.abs(p.vx) > 40 ? eye.back + dt : 0; if (eye.back > 0.45) { eye.dir = p.face; eye.back = 0; } if (behind && awake() && fight) eye.dir = Math.sign(boss.x - p.x) || eye.dir;
  eye.turn += (eye.dir - eye.turn) * ease(2.6); eye.far += (Math.max(fight ? 1 : danger ? 0.24 : 0, second.apart) - eye.far) * ease(1.6); eye.px += (X(p.x) - eye.px) * ease(9); eye.py += (Y(p.y) - eye.py) * ease(5); eye.x += (X(cam + 320) - eye.x) * ease(12); if (trip?.mode === 'back' && Math.abs(X(p.x) - eye.px) > 20) { eye.x = X(cam + 320); eye.px = X(p.x); }
  eye.globe = views.snap ? about : (eye.globe ?? 0) + (about - (eye.globe ?? 0)) * ease(2.4); eye.high = views.snap ? tall : (eye.high ?? 0) + (tall - (eye.high ?? 0)) * ease(1.5); // about: the eye steps back to see all of the boss's place, 0 to 1. tall: it looks higher for a taller boss, 0 to 1. aside: always from the side
  // Led to another place (rules: guide): the eye glides there and steps back a little, or is simply there if it is far
  const G = guide, led = !G ? 0 : G.far ? +(G.t > G.go && G.t < G.go + G.stay) : smooth(0, G.go, G.t) * (1 - smooth(G.go + G.stay, G.go * 2 + G.stay, G.t));
  // The Eye shoots: far enough back to see the whole beam and Sella (rules: beamView)
  const B = beamView(), portWide = eye.port = (eye.port ?? 0) + (((gate && !gate.small && Math.abs(gate.x - p.x) < 640) ? 1 : 0) - (eye.port ?? 0)) * (views.snap ? 1 : 1 - Math.exp(-dt * 0.9)), plain = lerp(lerp(21.5, 34, eye.far), 41, portWide) * (1 + eye.high * 0.24 + eye.globe * 0.62); if (B) eye.span = Math.min(46, (B.to - B.from) * S / 2 / (Math.tan(17 * Math.PI / 180) * Math.max(1.6, camera.aspect))); eye.beam = views.snap ? +!!B : clamp01((eye.beam ?? 0) + (B ? dt / 0.9 : -dt / 1.3)); eye.span ??= plain;
  const k = smooth(0, 1, eye.close) * (1 - led), yaw = eye.turn * 1.12 * k, sideDist = Math.max(plain, lerp(plain, eye.span, smooth(0, 1, eye.beam))); eye.k = k; let dist = lerp(sideDist, 8.2 + eye.far * 11, k) * (1 + led * 0.12); const wide = camera.aspect < 1.6 ? 1.6 / camera.aspect : 1, lens = Math.min(wide, 1.7), back = wide / lens; // a narrow window gets a wider lens, so that the camera stays over the water
  const wideHalf = sideDist * wide * Math.tan(17 * Math.PI / 180) * camera.aspect; eye.room = (eye.room ?? 0) + ((gate ? 9 : 0) - (eye.room ?? 0)) * ease(1.6); // room to the right of the map's end, more once the stairs stand there
  const side = Math.max(Math.min(eye.x, X(WORLD.max) + 0.6 + eye.room + eye.globe * 17 - wideHalf), X(LEFT) - 0.6 + wideHalf) * (1 - portWide * 0.8) + (gate ? X(gate.x) - 1.5 : 0) * portWide * 0.8; // the invisible wall stays at the left edge, on any screen; the port in the middle
  let cx = lerp(lerp(side, eye.px + eye.turn * 1.9, k), G ? Math.max(X(G.x), X(LEFT) - 0.6 + dist * wide * Math.tan(17 * Math.PI / 180) * camera.aspect) : 0, led), cy = led * (G ? (guideZoom(sideDist) - 1) * 2.6 : 0) + lerp(lerp(lerp(3.25, 6.9, eye.far) + eye.py * lerp(0.42, 0.25, eye.far) + eye.high * 2 + portWide * 3.6, 9.5, eye.globe), eye.py * lerp(1, 0.6, eye.far) + 2.15 + eye.far * 4.2, k), high = lerp(1.35, 1.25 - eye.far * 1.5, k); if (B) eye.lift = B.up ? 0.7 : 0; cy += (eye.lift || 0) * (sideDist - plain) * Math.tan(17 * Math.PI / 180) * (1 - k); /* a boss that wakes: the picture grows upwards, not into the empty ground in front */ if (own3.view && !rises) ({cx, cy, high, dist} = own3.view({cx, cy, high, dist}, eye, dt, views.snap)); // view: a level's own place for the camera in its fight
  if (HAND) ({cx, cy, high, dist} = closer({cx, cy, high, dist}, (fight && !gate && !B && boss.mode !== 'fallen' ? 1 : 0) * (1 - k) * (1 - led), dt));
  camera.fov = lerp(34, 50, k); if (led || lens > 1) camera.fov = 2 * Math.atan(Math.tan(camera.fov * Math.PI / 360) * lens * (1 + led * (guideZoom(sideDist * 1.12) - 1))) * 180 / Math.PI; /* a wider eye, not further back: trees stand on the near side of the water */ focus.set(cx, cy, 0); const sh = still ? 0 : shake * 0.02; camera.position.set(cx - Math.sin(yaw) * dist * back, Math.max(0.8, cy + high), Math.cos(yaw) * dist * back + lerp(0, 0.7, k)).add(V.set((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh, 0)); camera.lookAt(cx + sh * (Math.random() - 0.5), cy, 0); camera.updateProjectionMatrix();
  const along = clamp01((p.x - START) / (WORLD.max - START)); placeCastle(lerp(0.235 - along * 0.1, 1.33, k), lerp(860 - along * 200, 560, k), lerp(7.7 + along * 0.6, 5.6, k), 1, 0.32 - along * 0.1); views.snap = false;
}
function placeCastle(angle, dist, up, size, haze) { if (OWN.INSIDE) return; /* a level inside the castle */ const c = W.castle, bob = still ? 0 : Math.sin((performance.now() - intro.calm) / 2600) * 1.2; c.position.set(camera.position.x + Math.sin(angle) * dist, camera.position.y + Math.tan(up * Math.PI / 180) * dist - 22 + bob, camera.position.z - Math.cos(angle) * dist); c.rotation.y = -angle + 0.35; c.scale.setScalar(size); c.userData.hazeAmount.value = haze; }

/* ---------- one picture ---------- */
const nearestTo = x => builders().sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
// The drawn look of everyone: two clear steps of light, and a thin line round them that fits the distance.
function drawnLight() {
  camera.updateMatrixWorld(); const one = (a, up, high) => { if (a?.lit && a.root.visible && a.root.parent?.visible !== false) a.lit(camera, renderer, V.copy(a.root.position).setY(a.root.position.y + up), hourNow, high); };
  elf3?.lit(camera, renderer, hourNow); one(hero, 0.9); if (second.on || second.lone) one(second.hero, 0.9); own3.lit?.(one); for (const f of chestFigures) one(f, 0.4, 1); for (const a of actors.values()) if (!a.card || a.card.due) one(a, 0.9); for (const b of balls) one(b, 0.1); eye3?.lit(camera, renderer, hourNow); siege3.lit(camera, renderer, hourNow, V); ways3.lit(camera, renderer, hourNow, V);
}
let wasFree = null, seenAt = 1e9, lastTrees = '', frameNo = 0;
// Phones and tablets, four steps: 0 to 3. sharp: points of the canvas for each point of the page; drawn: how many of them the scene itself gets, enlarged with crisp edges in the last pass (FINER in screen.js). Once an iPhone has slowed itself down, its graphics chip needs 20 ms for a picture with 1.25, and a finer one only helps while it is quick (Arnaud's speed tests of 27 December 2026).
export {PHONE, WEBKIT};
const LIGHT = [{sharp: 1.5, drawn: 1.25, grass: 0.667, near: 0.8, coarse: 1, shade: 0.8, water: [800, 450], cards: 6}, {sharp: 1.5, drawn: 1.15, grass: 0.378, near: 0.6, coarse: 1, shade: 0.8, water: [512, 288], cards: 5}, {sharp: 1.5, drawn: 1, grass: 0.378, near: 0.6, coarse: 2, shade: 0, water: [512, 288], cards: 5}, {sharp: 1.5, drawn: 0.9, grass: 0.2, near: 0.45, coarse: 2, shade: 0, water: [512, 288], turns: 3, cards: 4}]; // the last one is for a phone that is warm and slows itself down
function setPhone(n) { const q = LIGHT[n]; resize(); W.thick(q.grass); quality3.coarse = q.coarse; quality3.near = q.near; screen.shade = q.shade; screen.turns = quality.steady ? q.turns || 2 : q.turns ? 6 : 4; if (backdrop) backdrop.every = quality.steady ? 8 : 12; screen.fresh = true; if (sun.shadow.mapSize.x !== 1024) { sun.shadow.mapSize.set(1024, 1024); sun.shadow.map?.dispose(); sun.shadow.map = null; } W.water.getRenderTarget().setSize(...q.water); }
export const quality = {level: 0, steady: false /* phones: 30 pictures a second instead of 60 */, most: PHONE ? LIGHT.length - 1 : 3, set(n, steady = false) { this.level = n; this.steady = steady; if (PHONE) return setPhone(n); resize(); W.thick([1, 0.667, 0.378, 0.2][n]); quality3.coarse = n > 1 ? 1 : 0; detail.lines = n < 3; quality3.near = [1, 0.8, 0.6, 0.45][n]; screen.shade = n > 2 ? 0 : 0.8; screen.antialias(n > 2 && !window.GPU ? 0 : 4) /* with WebGPU another number of samples means every drawing program anew */; screen.turns = [2, 2, 3, 4][n]; /* mirror and shadows in turns: a third of all drawing orders, and what holds a computer back is the orders, not the points */ const s = n > 1 ? 1024 : 2048; if (sun.shadow.mapSize.x !== s) { sun.shadow.mapSize.set(s, s); sun.shadow.map?.dispose(); sun.shadow.map = null; } W.water.getRenderTarget().setSize(...[[960, 540], [800, 450], [512, 288], [320, 180]][n]); }};
export function resize() { const b = canvas.parentElement, w = b.clientWidth || innerWidth, h = b.clientHeight || innerHeight, most = PHONE ? LIGHT[quality.level].sharp : [1.75, 1.25, 1, 0.75][quality.level], r = Math.min(devicePixelRatio || 1, most, Math.sqrt((PHONE ? 1.5e6 : 3.4e6) / (w * h))); renderer.setPixelRatio(1); renderer.setSize(Math.round(w * r), Math.round(h * r), false); const less = PHONE ? Math.min(1, LIGHT[quality.level].drawn / r) : 1; screen.size(Math.round(canvas.width * less), Math.round(canvas.height * less), less < 1); camera.aspect = w / h; camera.updateProjectionMatrix(); screen.fresh = true; own3?.sharp?.(PHONE ? Math.min(2, quality.level) : quality.level); }
// The title screen (OWN.IN_FRONT: the menu stands in front of the level itself instead): opened when it is first asked for, put away when the level is drawn again. The level then comes out of the white it ended in.
let night = null, opening = null, arrive = 0;
export const titleReady = () => OWN.IN_FRONT ? Promise.resolve() : opening ||= (OWN.openTitle || openTitle)({scene, camera, renderer, screen, sun, hemi: sky, sky: sky3, lamps: lights, W, land, water, mixed, still, quality: quality3, light(x, L = 0.1, at = {sun: 0.13, moon: 0}) { focus.set(x, 3, 0); Object.assign(path, at); views.fresh ||= frameNo++ % 6 === 0; light(L); return hourNow; } /* a level's own title: its light at x, in the morning or at another hour (L: 0 day, 1 dusk, 2 night; at: how far sun and moon are on their way) */}).then(n => { night = n; });
export const titleOn = (event, i) => night?.on(event, i);
function endTitle() { if (!night) return; night.end(); night = opening = null; for (const o of aside.splice(0)) o.visible = true; views.snap = views.fresh = true; lastTrees = ''; seenAt = 1e9; arrive = window.KEEP ? 0 : 1; }
export const arriving = () => { arrive = window.KEEP ? 0 : 1; views.snap = views.fresh = true; }; // the same without a title screen before it: up from the floor below
// What a travel portal shows: a small picture of the place at the other end, really drawn there. Taken when the portal comes on the screen, and again from time to time while you stand near it, so that you see an attack on the wall before you go.
const LOOKS = {w: PHONE ? 256 : 512, h: PHONE ? 316 : 632, high: 7.2, every: PHONE ? 15 : 4}, looks = {}, other = new T.PerspectiveCamera(20, LOOKS.w / LOOKS.h, 0.5, 900); let lookAge = 0;
function lookThrough(dt) {
  lookAge += dt; const at = [WAY.home, way.x].find(x => seen(x, 24)); if (at === undefined || way.moved < 0.05) return; const to = at === WAY.home ? way.x : WAY.home, key = at === WAY.home ? 'home' : 'out', l = looks[key] ||= {target: null, to: 0, age: 0, light: 0}, close = Math.abs(p.x - at) < 200;
  if (l.to === to && now >= l.age && now - l.age < (close ? LOOKS.every : 20) && Math.abs(l.light - clock.light) < 0.5) return;
  l.target ||= new T.WebGLRenderTarget(LOOKS.w, LOOKS.h, {type: T.HalfFloatType, samples: PHONE || quality.level > 1 ? 0 : 4, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter}); l.target.again = true; const missing = window.GPU?.count.skipped; l.to = to; l.age = now; l.light = clock.light;
  W.sees = null; gold.light.visible = false; const fx = focus.x, fy = focus.y, was = span, x = X(to === WAY.home ? 20 : front(1) - 30), dist = 24; span = 16; focus.set(x, 3.2, 0); other.position.set(x, 4.2, dist); other.fov = 2 * Math.atan(LOOKS.high / 2 / (dist + 1)) * 180 / Math.PI; other.lookAt(x, 3.2, 0); other.updateProjectionMatrix(); other.updateMatrixWorld();
  W.update(x, q => q / S < STONE_TO + 40 && inside(q / S, 30), 1, 1, 0); W.stand(x, 24); W.lay(x, 30); W.graze(x, 14, 20); shared.uCam.value = x; areas3?.update(x, 400, 1, 1 - clamp01(clock.light * 0.6));
  dressTown(); showBanners(); showThings(0); for (const s of slots) if (s.gate) turnDoor(s, 0, still); showPeople(0);
  const gateFine = light(hourOf(0), 0, fx, !!shared.uCanal);
  ways3.hide();
  const r = renderer, auto = r.autoClear, sh = r.shadowMap.needsUpdate; r.autoClear = true; const shades = r.shadowMap.needsUpdate = !PHONE || !sun.shadow.map; W.far.position.set(x * 0.9, 0, dist * 0.9 - 8); scene.updateMatrixWorld(); paintBlades(r, other); r.setRenderTarget(l.target); if (PHONE) slightly(scene, 0, () => r.render(scene, other)); else r.render(scene, other); if (window.GPU && GPU.count.skipped !== missing) l.age = now - 19.5; /* something in it has no program yet: taken again soon */ r.setRenderTarget(null); r.autoClear = auto; r.shadowMap.needsUpdate = sh; if (shades) screen.fresh = true; /* its shadows are of the other place */ else screen.spare = true; /* phones: without shadows, or mirror, shadows and all eight strips of the far land had to be drawn anew in this same picture: 1,300 drawing orders instead of 240, a stop every two seconds of each dusk in a town with a portal (Arnaud, 1 January 2027) */
  // A portal render borrowed the lamps and pool positions at its destination.
  // Restore them this frame even on a phone between scheduled light updates.
  shared.uFine.value = gateFine;
  if(shared.uFine.value>0)fresh3=true;
  focus.set(fx, fy, 0); span = was; seenAt = 1e9; for (const a of actors.values()) a.used = false; ways3.look(at, l.target.texture);
  const free = eye.close > 0.01 || guide || state !== 'play', half = Math.tan(camera.fov * Math.PI / 360) * camera.aspect, sees = z => (camera.position.z - z) * half; W.update(seenAt = fx, q => q / S < STONE_TO + 40 && inside(q / S, 30), quality3.near, quality3.coarse, eye.close); W.stand(fx, free ? 1e4 : sees(-17) + 16); W.lay(fx, free ? 1e4 : sees(-150) + 6); W.graze(fx, free ? 99 : sees(-7), free ? 99 : sees(-18.5)); shared.uCam.value = fx; areas3?.update(fx, canvas.height, quality3.coarse, 1 - clamp01(clock.light * 0.6));
}
let litBackdrop = null, unlit = 0; // phones: hour of the day, haze and lamps move on in every third picture. Each new colour has to go to 20 drawing programs
export function draw3(dt, showTitle) {
  titleView = showTitle;
  dt = Math.min(dt, 0.1); if (showTitle && !OWN.IN_FRONT) { W.sees = null; shared.uFine.value = shared.uBlood.value = 0; titleReady(); night?.draw(dt); return; }
  if (opening && !night) return; endTitle(); if (own3.paint?.(dt)) return; /* a level's own place after the last fight */ frameNo++; const t = state === 'won' ? performance.now() / 1000 : now;
  shared.uTime.value = still ? 0 : t; shared.uWind.value = still ? 0 : 0.45; fresh3 = jumped = views.snap; moveCamera(dt); intro.move(dt, arrive); if (backdrop) {
    // Eight strips make one backdrop. Catch the steep part of the sunset
    // fade before the warm horizon disappears, then ease back at full night.
    const handoff = FINE && clock.light > 1.50 && clock.light < 2;
    const rapid = handoff && (clock.part === 'day' || (clock.light > 1.75 && clock.light < 1.95));
    const interval = rapid ? .04 : .12;
    // The boss's change of the far land: every 8 pictures. The red moon: every 4, with half the points. Before, both cost a strip in every picture, for 6 s, just when the fight begins.
    const change = changing3(dt), red = clock.turn != null; backdrop.sharp = red ? 0.7 : 1;
    backdrop.swift = red || (change && OWN.SKY_MOVES) || OWN.skyTurns?.() || (handoff && dt*1.5 >= interval);
    backdrop.moonrise = !backdrop.swift && (change || (handoff && dt*2.5 >= interval));
  }
  backdrop?.look(camera, side3() && !own3.flat?.() ? behind3 = line3() : 0); if (arrive > 0) { arrive = Math.max(0, arrive - Math.min(dt, 0.05) / 1.3); screen.last.uniforms.white.value = arrive * arrive * (3 - 2 * arrive); } views.white = arrive; shared.uCam.value = focus.x - more3() * 0.6;
  shared.uTownL.value = X(-edge(-1)); shared.uTownR.value = X(edge(1)); shared.uStage.value = town.stage; shared.uFrom.value = town.from; shared.uSpread.value = X(spreadOf(town));
  const key = trees.map(t => t.cut ? 1 : 0).join('') + edge(-1) + '/' + edge(1); W.falls(dt); if (key !== lastTrees) { if (lastTrees.length === key.length) trees.forEach((t, i) => { if (t.cut && lastTrees[i] === '0' && !inside(t.x, 40) && seen(t.x)) W.fell(t, i, (nearestTo(t.x)?.x ?? p.x) > t.x ? -1 : 1, trees); }); lastTrees = key; W.trees(trees, x => inside(x, 40)); }
  // What the camera sees from the side, in metres to each side: at the road, and further back. From behind her, or while the eye is led somewhere, everything is drawn.
  const free = eye.close > 0.01 || guide || intro.on || state !== 'play', half = Math.tan(camera.fov * Math.PI / 360) * camera.aspect, sees = z => (camera.position.z - z) * half; span = free ? 46 : Math.min(46, sees(-6) + 9); W.sees = free ? null : sees;
  W.sheet?.look(renderer, camera, focus.x, sees(-behind3) + 1, !free && !!backdrop?.on); W.graze(focus.x, free ? 99 : sees(-7), free ? 99 : sees(-18.5)); if (frameNo % 20 === 1 || Math.abs(focus.x - seenAt) > 1.5 || free !== wasFree) { W.update(seenAt = focus.x, x => x / S < STONE_TO + 40 && inside(x / S, 30), quality3.near, quality3.coarse, eye.close, more3()); wasFree = free; W.stand(focus.x, free ? 1e4 : sees(-17) + 16); W.lay(focus.x, free ? 1e4 : sees(-150) + 6); } W.motes.material.uniforms.high.value = screen.h; areas3?.update(focus.x, screen.h, quality3.coarse, 1 - clamp01(clock.light * 0.6), more3()); areas3?.thaw?.(OWN.warm?.() || 0); areas3?.tear(null, dt); for (const a of actors.values()) a.used = false;
  if (way) lookThrough(dt); { const loose = own3.set?.(dt); if (loose === 'over') { seenAt = 1e9; W.stand(); } } dressTown(); showBanners(); showThings(dt); for (const s of slots) if (s.gate) turnDoor(s, dt, still); showPeople(dt); if (!intro.on) /* it moves the hall itself */ hall3?.update(dt, now, {beat: players3 ? players3.beat : undefined, show: seen(HALL.at, 48), dark: DARK(clock.light), lod: Math.min(1, fine(X(HALL.at))) /* its coarsest shape has corners on its round edges */, snap: fresh3}); if (players3 && hall3.root.visible) players3.show(hallPlayers(), hall3.seat, hallPlays(), dt, now); own3.water?.(still ? 0 : dt, pastimes); pastimes?.end(); own3.boss?.(dt); showChosen(dt); for (const [o, a] of actors) if (!a.used) retire(o, a);
  own3.end?.(dt, now, second.lone || hero);
  // The target changes once all strips are painted. Give the next ones the same sky.
  const strips = clock.turn != null && backdrop?.on, relight = strips ? backdrop.target !== litBackdrop : frameNo % 3 === 1;
  litBackdrop = strips ? backdrop.target : null;
  unlit += dt; if (!PHONE || relight || fresh3 || views.fresh || state !== 'play' || film3()) { light(hourOf(unlit), unlit); unlit = 0; } else if (!strips) sky3.u.t.value = shared.uTime.value;
  // Some levels set their own reflection strength here.
  if (before) scene.environmentIntensity = before.base;
  own3.late?.(dt, now);
  if (before) scene.environmentIntensity *= before.reflection;
  W.far.position.set(camera.position.x * 0.9, 0, camera.position.z * 0.9 - 8); 
  elf3?.update(dt, intro.on); drawnLight(); eye.town = (eye.town ?? 0) + ((inside(p.x, 60) ? 1 : 0) - (eye.town ?? 0)) * 0.04; screen.apart(camera, behind || state === 'ending' || state === 'won' ? 0 : camera.position.z + eye.town * 7 + (own3.deep?.() || 0), sky3.now, baseLight.apart?.(mood,OWN.APART || 1) ?? (OWN.APART || 1)); own3.staged?.(dt, now, actors.values()); intro.look(dt, hourNow); if (warm3) { warm3.step(); if (!warm3.left()) warm3 = null; } if (backdrop) { backdrop.sky = sky3.mesh; backdrop.lights = [sun, sky]; if (!backdrop.tiles.length && W.ground?.isMesh) backdrop.tiles.push(W.ground); if (!backdrop.rear.length && W.far) backdrop.rear.push(W.far); backdrop.stays.length = 0; backdrop.stays.push(hero.root, ...[own3.golem?.root, cards?.body].filter(Boolean)); } cards?.shoot(actors.values(), screen.bones); screen.render(scene, camera); cards?.done(); own3.unstage?.();
}
export const ending3 = () => own3.ending; // for pictures and tests
export const debug = {get fine() { return shared.uFine.value; }, cards, backdrop, get golems() { return own3.golems; }, get warm() { return warm3; }, renderer, scene, camera, W, screen, sun, sky, sky3, M, get hero() { return hero; }, second, get golem() { return own3.golem; }, get own() { return own3; }, get eye3() { return eye3; }, focus, eye, get night() { return night; }, get pastimes() { return pastimes; }, slots, model, figure};
if (PHONE) quality.set(window.GPU ? 0 : quality.most) /* with WebGPU an iPhone 16 Pro holds 60 with the finest picture, with WebGL about 43 (30 December 2026) */; /* one hardly sees the difference, and the change to it while playing was a drop to 33 pictures a second */ else { resize(); screen.turns = 2; } addEventListener('resize', resize);
