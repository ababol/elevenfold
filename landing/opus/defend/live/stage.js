// The game's real models, live, on a see-through canvas. Everything here is copied from the game; only this file is new.
//   import {createStage} from './live/stage.js';
//   const st = await createStage(canvas, {base: 'live/', light: 'day'});   base = path of this folder seen from the PAGE
//   const sella = await st.sella();            st.scene.add is done for you
//   sella.root.position.set(x, 0, 0);          metres; she is about 1.7 high, feet at y = 0, side view along x
//   sella.update(dt, {mode: 'run', run: way * 20, speed: 150, face: 1, time});   see POSES below
//   const castle = await st.castle(), ship = await st.zeppelin(), linnea = await st.musician(0);
//   st.camera ... your own; st.render(dt)      draws one picture. Nothing runs by itself.
// POSES (sella.update's second argument): {mode, face: 1 or -1, time (s), wind: 0..1, yaw?}
//   stand | run {run: metres * 20, speed: px/s, 150 = full} | air {vy: < 0 going up, > 0 falling, flip: 1 -> 0 during a double jump} | dodge {t: 0 -> 1} (roll)
//   catch | hurt | cheer | sit | fish | down;  bow: add {aim: [x, y], drawn: 0..1}  aim is a direction, y DOWN is positive, x positive = the way she faces. runaim = run + aim.
import * as T from 'three';
import {loadPeople, newPerson, detail, lightReady} from './view/people.js';
import {load, figure, still, have} from './view/models.js';
import {loadTextures, shared, solid, leaves, glass} from './view/mat.js';
import {arrow} from './view/arrow.js';
import * as SHIP from './view/zeppelin.js';
import {H} from './view/beats.js';
import {foe, poseFoe} from './view/foes.js';
export {T, arrow, SHIP, shared, H};
const LIGHTS = { // sun direction, colour, strength, light from above, from below, strength, exposure, night 0..1
  day: [[-.62, .62, .55], '#fff3da', 3.1, '#cfe8ff', '#a9b48a', 1.5, 1, 0],
  dusk: [[-.86, .3, .42], '#ffb36b', 3.2, '#c79bd0', '#c97f5a', 1.25, 1.05, .5],
  night: [[.42, .66, .5], '#a9c2ff', 2.1, '#5a6fc4', '#2a3a72', 1.1, 1.1, 1],
};
export async function createStage(canvas, {base = 'live/', light = 'day', alpha = true, shadows = false, sharp = 2, fov = 30} = {}) {
  const renderer = new T.WebGLRenderer({canvas, alpha, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.KEEP});
  renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.NeutralToneMapping; renderer.setClearColor(0, 0); renderer.shadowMap.enabled = shadows; renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(fov, 1, .1, 2000), sun = new T.DirectionalLight('#fff', 3), sky = new T.HemisphereLight('#cfe8ff', '#8fae7a', 1.4), key = new T.Vector3(0, 1, 0);
  camera.layers.enable(1); sun.layers.enable(1); sky.layers.enable(1); scene.add(sun, sun.target, sky); camera.position.set(0, 1, 8);
  if (shadows) { sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; Object.assign(sun.shadow.camera, {left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 120}); }
  // what shiny things mirror: a soft sky
  const pm = new T.PMREMGenerator(renderer), env = new T.Scene(), dome = new T.Mesh(new T.SphereGeometry(10, 24, 16), new T.ShaderMaterial({side: T.BackSide, uniforms: {a: {value: new T.Color()}, b: {value: new T.Color()}, s: {value: new T.Color()}, d: {value: key}}, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;uniform vec3 a,b,s,d;void main(){vec3 n=normalize(p);gl_FragColor=vec4(mix(b,a,smoothstep(-.3,.6,n.y))+s*pow(max(0.,dot(n,normalize(d))),24.)*3.,1.);}'})); env.add(dome);
  const st = {renderer, scene, camera, sun, sky, key, figures: [], time: 0, light: ''}, now = {dir: key, sun: sun.color, get strength() { return sun.intensity; }, hemi: [sky.color, sky.groundColor], get power() { return sky.intensity; }, exposure: 1, night: 0, fog: new T.Color('#cfeaf2')};
  /** 'day', 'dusk', 'night', or a mix: st.setLight('day', 'night', .4) */
  st.setLight = (a, b = a, k = 0) => {
    const A = LIGHTS[a], B = LIGHTS[b], c = new T.Color(), m = (to, i) => to.set(A[i]).lerp(c.set(B[i]), k), n = i => A[i] + (B[i] - A[i]) * k; key.set(...A[0]).lerp(new T.Vector3(...B[0]), k).normalize();
    m(sun.color, 1); sun.intensity = n(2); m(sky.color, 3); m(sky.groundColor, 4); sky.intensity = n(5); renderer.toneMappingExposure = now.exposure = n(6); sun.position.copy(sun.target.position).addScaledVector(key, 60);
    shared.uSunDir.value.copy(key); shared.uSunCol.value.copy(sun.color).multiplyScalar(sun.intensity * .3); shared.uNight.value = now.night = n(7);
    dome.material.uniforms.a.value.copy(sky.color); dome.material.uniforms.b.value.copy(sky.groundColor); dome.material.uniforms.s.value.copy(sun.color); const old = scene.environment; scene.environment = pm.fromScene(env, .04).texture; old?.dispose(); scene.environmentIntensity = .75;
  };
  st.setLight(light);
  let tex; const surfaces = () => tex ||= loadTextures(base); // stone, wood and leaves: needed for castle and zeppelin only (1 MB)
  const at = new T.Vector3(), track = (a, high = .85) => { scene.add(a.root); st.figures.push({a, high}); return a; };
  /** Sella: people/sella.glb, 477 KB */
  st.sella = async () => { await people(['sella']); return track(newPerson('sella', false, true)); };
  async function people(names, folder = 'people') { // the game's loader looks next to the page; here the folder is told
    const was = window.fetch, near = u => typeof u === 'string' && u.startsWith('people/') ? base + folder + u.slice(6) : u; void was; const L = T.DefaultLoadingManager, old = L.resolveURL; L.setURLModifier(near); try { await lightReady(); await loadPeople(names); } finally { L.setURLModifier(undefined); void old; }
  }
  /** a musician by floor (0 = ground floor Linnea, guitar ... 10): {root, play(beats), locked(beats)}; 370 to 820 KB each */
  st.musician = async n => {
    const id = 'm' + String(n).padStart(2, '0'), [mod] = await Promise.all([import(`./mates/${id}.js`), people([id], 'mates')]), p = track(newPerson(id, false, true)); let mode = 'play', b = 0;
    const home = f => { for (const j of f.joints) { const J = f.J[j.name]; J.position.fromArray(j.at); J.rotation.set(0, 0, 0); J.scale.setScalar(1); } };
    const s = {wind: .6, pose(f) { home(f); (mod[mode] || mod.play)(f.J, b, H); if (f.J.flame) f.J.flame.scale.setScalar(mode === 'locked' ? .001 : 1 + Math.sin(st.time * 9) * .06); f.root.rotation.y = p.turn || 0; }};
    return Object.assign(p, {turn: 0, STEP: mod.STEP, play(beats, dt = 1 / 60) { mode = 'play'; b = beats; p.update(dt, {...s, time: st.time}); }, locked(beats, dt = 1 / 60) { mode = 'locked'; b = beats; p.update(dt, {...s, time: st.time}); }, walk(beats, dt = 1 / 60) { mode = 'walk'; b = beats; p.update(dt, {...s, time: st.time}); }});
  };
  /** the flying castle, 2.5 MB: about 140 high at scale 1, the middle at 0; front to +z */
  st.castle = async ({lod = 0} = {}) => {
    await Promise.all([surfaces(), load(['castle'], base)]); const {M} = await import('./view/models.js'), box = M.castle.solid[0].boundingBox, g = new T.Group(), inner = still('castle', lod, {solid: solid({tag: 'castle', fog: false, detail: .6}), leaf: leaves({tag: 'castle', still: true, fog: false}), glass: glass({tag: 'castle', fog: false}), shadow: false}), k = 140 / (box.max.y - box.min.y);
    inner.position.y = -box.min.y - (box.max.y - box.min.y) * .5; inner.scale.setScalar(k); inner.position.multiplyScalar(k); g.add(inner); scene.add(g); return {root: g, box, scale: k};
  };
  /** the zeppelin, 2.1 MB: nose to +z, y up, origin under the keel. fly({power, speed, rudder, climb, door, ropes}) each picture, 0..1 */
  st.zeppelin = async () => {
    await Promise.all([surfaces(), load(['zeppelin'], base)]); const f = figure('zeppelin'), rest = Object.fromEntries(f.joints.map(j => [j.name, [...j.at]])); scene.add(f.root); f.lod(0);
    return Object.assign(f, {DOOR: SHIP.DOOR, RAIL: SHIP.RAIL, fly(o = {}) { for (const n in rest) { const j = f.J[n]; j.position.set(...rest[n]); j.rotation.set(0, 0, 0); j.scale.setScalar(1); } SHIP.pose(f.J, {t: st.time, power: .7, speed: .7, rudder: 0, climb: 0, door: 0, ropes: 0, rest, ...o}); }});
  };
  /** any model in models/ that has no joints: await st.prop('chest'); .scale and .position are yours. Real metres, feet at y = 0. {lod: 0..2} */
  st.prop = async (name, {lod = 0, wind = false} = {}) => { await Promise.all([surfaces(), load([name], base)]); const g = still(name, lod, {solid: solid({tag: 'prop', fog: false}), leaf: leaves({tag: 'prop', still: !wind, fog: false}), glass: glass({tag: 'prop', fog: false}), shadow: false}); scene.add(g); return g; };
  /** a monster: dewcap, tuskling, stinger, thornboar, pebbler, stiltwick. m.move(dt, {face: 1 or -1, vx: px/s, 45 px = 1 m, run: metres walked, moving, warn, act, stun, ground}) */
  st.foe = async (kind, tough = false) => { await Promise.all([surfaces(), load(['foe-' + kind], base)]); const f = track(foe(kind, tough), .6); f.lod?.(0); f.move = (dt, o = {}) => poseFoe(f, {face: 1, vx: 0, vy: 0, ground: true, t: 0, mode: o.warn ? 'warn' : o.act ? 'act' : o.stun ? 'stun' : 'walk', ...o}, {run: 0, moving: false, warn: false, act: false, stun: false, time: st.time, ...o}, dt); return f; };
  /** one of the town: builder-wren, builder-noor, farmer-mei, archer-ren, archer-idris, knight-marta, villager-tobin. Same update() as Sella */
  st.person = async name => { await people([name]); return track(newPerson(name, false, true)); };
  st.size = () => { const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, sharp)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  st.size();
  st.render = (dt = 0) => { st.time += dt; shared.uTime.value = st.time; camera.updateMatrixWorld(); for (const {a, high} of st.figures) if (a.root.visible && a.root.parent) a.lit(camera, renderer, a.root.getWorldPosition(at).setY(at.y + high), now); renderer.render(scene, camera); };
  st.lines = on => { detail.lines = on; };
  return st;
}
