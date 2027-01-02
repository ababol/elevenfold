// Everyone who walks on two legs, in the style of Comet Scarf Sella (drawn by Astra, chosen by Arnaud on 2026-12-23). Files: people/JOB-FACE.glb, people/sella.glb and people/aviator.glb (player two).
//   await loadPeople(['sella', 'villager-wren']);  const a = newPerson('villager-wren');  scene.add(a.root);
//   a.update(dt, state);                          // state: see posePerson
//   a.lit(camera, renderer, position, light);     // before each picture
import * as T from 'three';
import {GLTFLoader} from '../vendor/GLTFLoader.js';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.module.js';
import {mergeGeometries} from '../vendor/utils/BufferGeometryUtils.js';
import {Look} from './ink.js';
import {PHONE, spare} from './mat.js';
import {piece} from './models.js';
import {MeshoptSimplifier as Simplifier} from '../vendor/meshopt_simplifier.module.js';
const PI = Math.PI, loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), files = new Map(); if (PHONE) loader.register(p => sharedFaces(p));
export const FACES = ['wren', 'tobin', 'noor', 'idris', 'mei', 'ren', 'marta', 'aldo'], JOBS = ['wanderer', 'villager', 'builder', 'farmer', 'archer', 'knight', 'mender'];
export const detail = {lines: true}; // the drawn lines go when the computer is slow
export const lightReady = () => Simplifier.ready;
export const havePerson = name => files.has(name);
export const loadPeople = names => Promise.all(names.map(async name => { if (!files.has(name)) await dress(name, await loader.loadAsync(`people/${name}.glb`)); }));
async function dress(name, g) {
  const more = await blinkOf(g); oneCloth(g.scene); if (PHONE) { await Simplifier.ready; const all = []; g.scene.traverse(o => { if (o.isSkinnedMesh) all.push(o.geometry); }); for (const q of all) await piece(() => { lighter(q); }); } const own = DYES[name.split('-')[0]]; if (own) await piece(() => { dye(g.scene, own); }); if (PHONE && name === 'sella') g.scene.traverse(o => { if (o.material?.map) o.material.map.userData.keep = true; }); /* title/alive.js paints with hers */ if (PHONE && !/^(small|teen|mate)-?/.test(name)) await wakeFaces(g.scene); spare(g.parser.extensions.KHR_binary_glTF?.body); files.set(name, Object.assign(more, {scene: g.scene}));
}
/** All musicians of the Twelve, in a build that has them (tools/build.js, --band): {level: {play, locked}}. Then newPerson('mate-3') is the one of level 3. Elsewhere null. */
let band = null; export const loadBand = () => !NAMES.band ? Promise.resolve(null) : band ||= Promise.all([import('./mates.js'), fetch('people/band.glb').then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })]).then(async ([{AT, MATES}, all]) => {
  for (const [n, [from, size]] of Object.entries(AT)) if (!files.has(`mate-${n}`)) await dress(`mate-${n}`, await loader.parseAsync(all.slice(from, from + size), 'people/')); spare(all); return MATES; // one after the other: the page stays awake
}).catch(e => { band = null; throw e; });
// How a figure wants to be drawn, and its picture with closed eyes.
export async function blinkOf(g) {
  const {json} = g.parser, extra = json.extras || {}; if (!extra.blink) return {extra, shut: null}; const ready = t => { t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; return t; };
  if (!PHONE) return {extra, shut: ready(await g.parser.getDependency('texture', 1))};
  const shut = ready(await faceOf(g.parser, 1)); return {extra, get shut() { if (asleep(shut)) { shut.userData.wake().catch(() => {}); return null; } return shut; }}; // unpacked when they blink for the first time
}
/* ---------- faces on phones ---------- */
// An unpacked face is 1 to 2 MB, and every file brings its own two, although all jobs of a town face wear the same ones: 190 pictures, 69 different. iOS closes a page over 2,048 MB, and the first evening on an iPhone ran at 1,650 (1 January 2027). So here each
// picture exists once, is unpacked when somebody wears it, and is let go as soon as the graphics chip has it. Thrown away (the opening shot does that with the band), it sleeps until somebody wears it again. (Should the chip lose it, a phone with WebGPU loads the page anew: mat.js. With WebGL it is sent once more, so there it stays unpacked.)
const faces = new Map();
async function faceOf(parser, i) {
  const {json} = parser, t = json.textures[i], image = json.images[t.extensions?.EXT_texture_webp?.source ?? t.source], how = json.samplers?.[t.sampler] || {}, bytes = new Uint8Array(await parser.getDependency('bufferView', image.bufferView));
  let sum = 2166136261; for (const b of bytes) sum = Math.imul(sum ^ b, 16777619); const key = [sum, bytes.length, how.wrapS, how.wrapT].join(); if (!faces.has(key)) faces.set(key, sleeper(new Blob([bytes], {type: image.mimeType}), how)); return faces.get(key);
}
const WRAP = {33071: T.ClampToEdgeWrapping, 33648: T.MirroredRepeatWrapping, 10497: T.RepeatWrapping};
function sleeper(blob, how) {
  const t = new T.Texture(null, undefined, WRAP[how.wrapS] ?? T.RepeatWrapping, WRAP[how.wrapT] ?? T.RepeatWrapping); t.flipY = false; let coming = null; // version 0: nothing is sent to the chip
  const shut = () => { const b = t.image; if (b instanceof ImageBitmap && !t.userData.keep && window.GPU) { t.source.data = {width: b.width, height: b.height}; b.close(); } };
  t.userData.wake = () => coming ||= createImageBitmap(blob, {premultiplyAlpha: 'none', colorSpaceConversion: 'none'}).then(b => { t.image = b; t.onUpdate = () => { t.onUpdate = null; shut(); }; t.needsUpdate = true; }, e => { coming = null; throw e; });
  t.addEventListener('dispose', () => { if (!t.version || t.userData.keep || !window.GPU) return; t.onUpdate = null; shut(); t.source.data = null; t.version = 0; coming = null; }); return t;
}
const asleep = t => !!t?.userData.wake && !t.version;
/** for GLTFLoader.register: takes the place of its own reader for these pictures */
export const sharedFaces = parser => ({name: 'EXT_texture_webp', loadTexture: i => parser.json.images[parser.json.textures[i].extensions?.EXT_texture_webp?.source ?? parser.json.textures[i].source]?.bufferView === undefined ? null : faceOf(parser, i)});
/** unpacks the faces of a figure now, so that it can be shown at once */
export const wakeFaces = scene => { const all = []; scene.traverse(o => { if (asleep(o.material?.map)) all.push(o.material.map.userData.wake()); }); return Promise.all(all); };
// Cloth, leather and metal become one mesh: fewer things to draw for a big army. How shiny each point is stays with the point.
export function oneCloth(scene) {
  const list = []; scene.traverse(o => { if (o.isMesh && /^(cloth|leather|metal)$/.test(o.material.name)) list.push(o); }); if (!list.length) return; const glows = list.some(o => o.geometry.attributes._glow);
  const all = list.map(o => { const g = o.geometry, n = g.attributes.position.count, s = new Float32Array(n * 2); for (let i = 0; i < n; i++) { s[i * 2] = o.material.roughness; s[i * 2 + 1] = o.material.metalness; } g.setAttribute('_shine', new T.BufferAttribute(s, 2)); const lit = g.attributes._glow, w = new Float32Array(n); if (glows) { if (lit) for (let i = 0; i < n; i++) w[i] = lit.getX(i); g.setAttribute('_glow', new T.BufferAttribute(w, 1)); } return g; });
  const one = mergeGeometries(all); if (!one) return console.warn('Clothes stay apart'); list[0].geometry = one; list[0].material.name = 'cloth'; for (const o of list.slice(1)) o.removeFromParent();
}
// The same figure once more, with joints and materials of its own.
function copyOf(scene) {
  const twin = scene.clone(true), was = [], now = []; scene.traverse(o => was.push(o)); twin.traverse(o => now.push(o)); const of = new Map(was.map((o, i) => [o, now[i]]));
  was.forEach((o, i) => { if (!o.isMesh) return; const m = now[i], old = o.material; m.material = old.clone(); m.material.name = old.name; if (o.isSkinnedMesh) m.bind(new T.Skeleton(o.skeleton.bones.map(b => of.get(b)), o.skeleton.boneInverses), o.bindMatrix); }); return twin;
}
// A job's purple in the colour of the level, where it would vanish before the land: DYES.archer = {h: 0.105, s: 0.86} (hue and strength), set by levels/NN/view/level.js.
export const DYES = {}; const C = new T.Color(), HSL = {};
function dye(scene, {h, s}) {
  scene.traverse(o => { const c = o.isMesh && /^(cloth|leather|metal)$/.test(o.material.name) && o.geometry.attributes.color; if (!c) return;
    for (let i = 0; i < c.count; i++) { C.setRGB(c.getX(i), c.getY(i), c.getZ(i)).getHSL(HSL, T.SRGBColorSpace); if (HSL.h > 0.66 && HSL.h < 0.9 && HSL.s > 0.1) { C.setHSL(h, s, Math.min(0.72, HSL.l * 1.35 + 0.1), T.SRGBColorSpace); c.setXYZ(i, C.r, C.g, C.b); } } });
}
// Phones: the same body in about a quarter of the triangles, for when it is small on the screen: 30,000 of them, and the line round it, stood on a hundred points of height. All points stay as they are, so joints, colours and pictures fit; only fewer triangles use them.
const SMALL = 0.36, TINY = 0.1; // up to which part of the picture's height. TINY: she herself in a boss fight, 20 points high; she still had 10,000 triangles there, and the line round her as many
let rests = 0; // the tool's memory is given back once nobody else comes
export function lighter(g, part = .25, off = .03, as = 'light') {
  if (g.userData[as]) return g.userData[as]; const p = g.attributes.position, c = g.attributes.color, n = p.count; if (!g.index || !Simplifier.supported || g.index.count < 1500) return g;
  clearTimeout(rests); rests = setTimeout(() => Simplifier.rest(), 3000); const at = new Float32Array(n * 3), more = new Float32Array(n * 3); for (let i = 0; i < n; i++) { at.set([p.getX(i), p.getY(i), p.getZ(i)], i * 3); if (c) more.set([c.getX(i), c.getY(i), c.getZ(i)], i * 3); }
  const [index] = Simplifier.simplifyWithAttributes(new Uint32Array(g.index.array), at, 3, more, 3, [.4, .4, .4], null, Math.round(g.index.count / 3 * part) * 3, off, ['Permissive']); spare(at, more);
  const b = new T.BufferGeometry(); Object.assign(b.attributes, g.attributes); b.setIndex(new T.BufferAttribute(new g.index.array.constructor(index), 1)); g.boundingSphere || g.computeBoundingSphere(); b.boundingSphere = g.boundingSphere; b.boundingBox = g.boundingBox; b.userData = {...g.userData, [as]: b, fine: g}; return g.userData[as] = b;
}
export function newPerson(name, friend = false, light = PHONE) { // friend: player two. light: the lighter body while they are small on the screen (once await lightReady() is done). name: or a file made by dressed() in gear.js
  const file = typeof name === 'string' ? files.get(name) : name; if (!file) return null;
  const {extra} = file, own = {line: .5, tone: .5, rim: .6, soft: .12, fill: .10, near: .5, flat: 0, colour: '#33262b', ...extra.look}, root = Object.assign(new T.Group(), {userData: {friend}}), J = {}, meshes = [], body = copyOf(file.scene); root.add(body);
  body.traverse(o => { if (o.isBone) J[o.name] = o; if (o.isMesh) meshes.push(o); }); let face; if (PHONE && meshes.some(o => asleep(o.material.map))) { body.visible = false; wakeFaces(body).finally(() => { body.visible = true; }); } // nobody is seen without a face
  for (const o of meshes) {
    const m = o.material, line = m.name === 'line'; o.frustumCulled = o.isSkinnedMesh; /* models.js, joints */ o.castShadow = !line; o.receiveShadow = m.name !== 'face'; m.side = T.DoubleSide; m.shadowSide = T.BackSide; m.flatShading = !!own.flat && !/face|line/.test(m.name); m.envMapIntensity = .8; m.emissive.set('#ffffff'); m.emissiveIntensity = 0;
    if (o.geometry.attributes._shine) shine(m); if (o.geometry.attributes._glow) glow(m); if (m.name === 'face') { face = {m, open: m.map}; m.map.anisotropy = 8; m.roughness = 1; } if (m.name === 'face' || m.name === 'skin') skinLight(m, own.skin ?? .5);
    o.userData.ink = line ? {hull: false, tone: .3} : m.name === 'face' ? {tone: own.face ?? .85, back: .012} : m.name === 'hair' ? {tone: 1, back: own.hairBack ?? .010} : {tone: 1, back: .004};
  }
  const joints = Object.keys(J).map(name => ({name, at: J[name].position.toArray()})), f = {root, J, friend, joints: joints.filter(j => !j.name.startsWith('sway_')), yaw: 0}; for (const j of ['armL', 'armR', 'foreL', 'foreR']) J[j].rotation.order = 'YXZ'; J.held.scale.setScalar(.001);
  const wrist = J.nock.position.y, sways = Object.keys(J).filter(n => n.startsWith('sway_')).map(n => ({b: J[n], at: new T.Vector3(), was: new T.Vector3(), v: new T.Vector3(), a: new T.Vector3(), soft: /scarf|cape|tail|cloak/i.test(n) ? 1 : .55})), P = new T.Vector3(), Q = new T.Quaternion(), D = new T.Vector3();
  const look = new Look(root, {level: own}); look.U.uInk.value.set(own.colour); for (const [ink] of look.hulls) { ink.material.color.set(own.colour); ink.layers.set(1); }
  let fresh = true, next = 2 + Math.random() * 3, tip = -(own.tool || 0); J.tool.rotation.x = tip;
  // the string hand: it takes the string at the bow and pulls it to her chin, elbow high and behind. (posePerson folds that arm into the chest; Sella's arms have turned joints in between, the *_basis nodes: they are no bones, so they are looked up in the body, and lengths are measured from joint to joint.)
  const turned = !!body.getObjectByName('nock_basis'); root.updateMatrixWorld(true); const inside = (a, b) => b.worldToLocal(a.getWorldPosition(new T.Vector3())); // inside: where joint a sits in the space of joint b
  const PULL = .40; const chin = new T.Vector3(0, .01, own.chin ?? .17); let kept = null, hold = 0, pulled = 0; const S = new T.Vector3(), H = new T.Vector3(), E = new T.Vector3(), back = new T.Vector3(), up = new T.Vector3(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), d1 = inside(J.foreR, J.armR), d2 = inside(J.tool, J.foreR), l1 = d1.length(), l2 = d2.length(); d1.normalize(); d2.normalize();
  function stringHand(dt, s) {
    hold += ((s.aim ? 1 : 0) - hold) * (1 - Math.exp(-dt * (s.aim ? 22 : 9))); pulled = Math.max(s.aim ? s.drawn || 0 : 0, pulled - dt * 2.5); if (hold < .01) return; kept = [J.armR.rotation.clone(), J.foreR.rotation.clone()];
    J.armR.getWorldPosition(S); if (turned) J.nock.getWorldPosition(H); else J.foreL.localToWorld(H.set(0, wrist + PULL * pulled, 0)); J.armL.getWorldPosition(back); up.copy(H).sub(back); J.nock.getWorldPosition(E); back.sub(J.foreL.localToWorld(E.set(0, wrist, 0))).normalize(); if (!turned) H.lerp(J.chest.localToWorld(E.copy(J.head.position).multiplyScalar(.5).addScaledVector(J.armR.position, .5).setX(.05).add(chin)), T.MathUtils.smoothstep(pulled, 0, 1));
    up.copy(H).sub(S); const far = T.MathUtils.clamp(up.length(), Math.abs(l1 - l2) + .02, (l1 + l2) * .995); up.normalize(); H.copy(S).addScaledVector(up, far); const along = (l1 * l1 - l2 * l2 + far * far) / (2 * far), off = Math.sqrt(Math.max(0, l1 * l1 - along * along));
    (turned ? E.set(-.7, -.62, -.05) : E.set(-.6, .12, .25)).applyQuaternion(J.chest.getWorldQuaternion(q1)).add(back); E.addScaledVector(up, -E.dot(up)).normalize(); E.multiplyScalar(off).addScaledVector(up, along).add(S);
    J.armR.parent.getWorldQuaternion(q1); up.copy(E).sub(S).normalize().applyQuaternion(q2.copy(q1).invert()); J.armR.quaternion.slerp(q2.setFromUnitVectors(d1, up), hold); J.armR.updateMatrixWorld(true); J.foreR.parent.getWorldQuaternion(q1);
    up.copy(H).sub(E).normalize().applyQuaternion(q2.copy(q1).invert()); J.foreR.quaternion.slerp(q2.setFromUnitVectors(d2, up), hold); J.armR.updateMatrixWorld(true);
  }
  function moveBody(dt, s) {
    if (face && asleep(face.open)) face.open.userData.wake().catch(() => {}); // thrown away by somebody else who wore it
    if (kept) { J.armR.rotation.copy(kept[0]); J.foreR.rotation.copy(kept[1]); kept = null; }
    (s.pose || posePerson)(f, s, dt); J.nock.position.y += wrist + .2; root.updateMatrixWorld(true); if (!turned && (s.aim ? s.drawn : 0) > .3) { J.nock.position.y += (PULL - .42) * s.drawn; J.nock.updateMatrixWorld(true); } stringHand(dt, s);
    if (face && extra.blink && me.blinks && !window.KEEP) { next -= dt; face.m.map = next < 0 && file.shut || face.open; if (next < -.13) next = 2.5 + Math.random() * 3.5; }
    // hair and scarf ends: each hangs from its joint like a soft pendulum that follows how the joint moves
    for (const w of sways) { w.b.getWorldPosition(P); if (fresh) { w.was.copy(P); w.at.set(0, 0, 0); w.v.set(0, 0, 0); } D.copy(P).sub(w.was).divideScalar(Math.max(dt, 1e-3)); w.was.copy(P); if (D.length() > 30) D.set(0, 0, 0); const wind = (s.wind ?? 1) * .035 * Math.sin((s.time || 0) * 1.7 + P.x * 3 + w.b.id); w.a.set(-D.x * .085 * w.soft + wind * w.soft, 0, -D.z * .085 * w.soft + wind * .4); w.a.y = 0;
      const n = Math.max(1, Math.ceil(dt / .012)), h = dt / n; for (let i = 0; i < n; i++) { w.v.addScaledVector(w.at, -70 * h).addScaledVector(w.a, 70 * h).multiplyScalar(Math.exp(-6.5 * h)); w.at.addScaledVector(w.v, h); } w.at.clampLength(0, .75 * w.soft + .25);
      w.b.parent.getWorldQuaternion(Q).invert(); D.copy(w.at).applyQuaternion(Q); w.b.rotation.set(-D.z * 1.1 + Math.max(-.4, Math.min(.4, -D.y)) * .4, 0, D.x * 1.1); }
    fresh = false;
  }
  const flash = {w: 0}, bodies = light ? meshes.filter(o => o.isSkinnedMesh).map(o => [o, o.geometry, lighter(o.geometry), name === 'sella' || name.scene ? lighter(lighter(o.geometry), .3, .07, 'tiny') : null]) : []; let lines = true; for (const [o, , light] of bodies) o.geometry = light; for (const [ink, o, copies] of look.hulls) if (!copies) ink.geometry = o.geometry; // who never asks for her light (the merchant) stays with the light body
  const me = {root, J, friend, flash, look, own, blinks: true, get yaw() { return f.yaw; }, set yaw(v) { f.yaw = v; }, rest() { fresh = true; },
    update(dt, s) { // own.tool: how far the tool tips up while standing or walking; toolWork, toolSwing, toolGuard: while digging, hammering and guarding
      const to = s.mode === 'work' ? own.toolWork || 0 : s.mode === 'swing' ? (own.toolSwing || 0) + (s.axe ? 0 : wrist3(s)) : s.mode === 'slash' ? 0 : s.mode === 'guard' ? -(own.toolGuard ?? 0) : -(own.tool || 0); tip += (to - tip) * (1 - Math.exp(-dt * (s.mode === 'swing' ? 45 : 12))); moveBody(dt, s); J.tool.rotation.x = tip;
      if (own.shield && s.mode === 'cheer') { J.armL.rotation.set(-1, 0, .35); J.foreL.rotation.set(-.35, 0, 0); } // both arms up would push the shield through the head
      for (const o of meshes) o.material.emissiveIntensity = flash.w;
    },
    lit(cam, renderer, at, light) { if (bodies.length) { const high = 1.7 / (2 * Math.max(.1, at.distanceTo(cam.position)) * Math.tan(cam.fov * PI / 360) / cam.zoom); for (const [o, fine, light, tiny] of bodies) o.geometry = high < TINY && tiny || (high < SMALL ? light : fine); } look.update(cam, renderer, 1.7, at, light); if (lines !== detail.lines || !lines) { lines = detail.lines; for (const [ink] of look.hulls) ink.visible = lines; } }}; return me;
}

/* ---------- moving joints ---------- */
export function ease(f, goal, dt, speed = 16) {
  const k = 1 - Math.exp(-dt * speed);
  for (const j of f.joints) { const b = f.J[j.name], g = goal[j.name], p = goal['@' + j.name]; b.rotation.x += ((g ? g[0] : 0) - b.rotation.x) * k; b.rotation.y += ((g ? g[1] : 0) - b.rotation.y) * k; b.rotation.z += ((g ? g[2] : 0) - b.rotation.z) * k; for (let i = 0; i < 3; i++) { const e = 'xyz'[i], at = j.at[i] + (p ? p[i] : 0); b.position[e] += (at - b.position[e]) * k; } }
}
// A carpenter's hammer: it lands when s.beat passes a whole number, bounces off, goes up slowly, waits a moment behind the head and comes down fast. One beat in five is for the next nail, and then the work goes on lower or higher.
function blow(s) {
  const n = Math.floor(s.beat), a = s.beat - n, sm = (x, y) => T.MathUtils.smoothstep(a, x, y), next = (n + 1) % 5 !== 0, hit = n % 5 !== 0;
  const up = next ? sm(0.16, 0.72) * (1 - ((T.MathUtils.clamp((a - 0.84) / 0.16, 0, 1)) ** 2)) : 0, bounce = hit && a < 0.2 ? Math.sin(a / 0.2 * PI) * 0.16 : 0;
  return {up: Math.max(up, bounce), rest: next ? 0 : Math.sin(a * PI), high: [0.5, 0, 1][Math.floor(n / 5) % 3], shock: hit ? Math.exp(-a * 16) : 0};
}
const wrist3 = s => { const b = blow(s); return 0.85 - b.up * 1.0 - b.rest * 0.4; };
function hammering(g, s) {
  const {up, rest, high, shock} = blow(s), low = 1 - high;
  g.armR = [-0.75 - high * 0.55 - up * (1.4 - high * 0.35) + rest * 0.35, 0, -0.12 - up * 0.22]; g.foreR = [-0.3 - up * 0.6 - rest * 0.5, 0, 0];
  g.armL = [-0.95 - high * 0.5 - rest * 0.25, 0, 0.1 - rest * 0.2]; g.foreL = [-0.45 + rest * 0.2, 0, 0]; // this hand holds the nail
  g.chest = [0.16 + low * 0.3 - up * 0.34 + shock * 0.1, 0.12 - up * 0.42, 0]; g.head = [0.1 + up * 0.12 - high * 0.18, up * 0.25, 0]; g['@hips'] = [0, -0.05 - low * 0.12 - shock * 0.03, 0];
  g.legL = [-0.5 - low * 0.35, 0, 0.07]; g.shinL = [0.42 + low * 0.55, 0, 0]; g.legR = [0.34 - low * 0.1, 0, -0.08]; g.shinR = [0.2 + low * 0.45, 0, 0];
}
// s: {mode, run (distance run), speed, t, aim: [x, y] or null, drawn 0..1, vy, flip, face, time, seed}. Figures look along +z.
export function posePerson(f, s, dt) {
  const g = {}, breath = Math.sin(s.time * 1.8 + (s.seed || 0) * 9) * 0.02; let turn = 0.5, fast = 16, spin = 0, lift = 0;
  g.chest = [0.02 + breath, 0, 0]; g.head = [0, 0, 0]; g.armL = [-0.32, 0, 0.16]; g.foreL = [-0.5, 0, 0]; g.armR = [0.06, 0, -0.14]; g.foreR = [-0.28, 0, 0]; g.legL = [-0.04, 0, 0.05]; g.legR = [0.06, 0, -0.05]; g.shinL = [0.05, 0, 0]; g.shinR = [0.05, 0, 0]; g.coatL = [0.08 + breath, 0, 0.03]; g.coatR = [0.08 + breath, 0, -0.03]; g.tail = [0, 0, 0];
  const legs = (a, k) => { const c = Math.sin(a), d = Math.cos(a); g.legL = [-c * k, 0, 0.02]; g.legR = [c * k, 0, -0.02]; g.shinL = [Math.max(0, d) * k * 1.5 + 0.12, 0, 0]; g.shinR = [Math.max(0, -d) * k * 1.5 + 0.12, 0, 0]; };
  if (s.mode === 'run' || s.mode === 'runaim') { const a = s.run * 0.082, k = Math.min(1, s.speed / 150) * 0.85 + 0.12; legs(a, k); g['@hips'] = [0, Math.abs(Math.cos(a)) * 0.05 - 0.04, 0]; g.hips = [0.1 * k, Math.sin(a) * 0.12, 0]; g.chest = [0.16 * k, -Math.sin(a) * 0.2, 0]; g.head = [-0.18 * k, Math.sin(a) * 0.08, 0]; g.armL = [-0.35 + Math.sin(a) * 0.3 * k, 0, 0.18]; g.foreL = [-0.75, 0, 0]; g.armR = [-Math.sin(a) * 0.9 * k, 0, -0.15]; g.foreR = [-0.9 * k, 0, 0]; g.coatL = [0.55 * k + Math.sin(a) * 0.12, 0, 0.05]; g.coatR = [0.55 * k - Math.sin(a) * 0.12, 0, -0.05]; g.tail = [-0.25 * k, 0, 0]; turn = 0.32; fast = 26; }
  else if (s.mode === 'air') { const up = s.vy < 0; g.legL = up ? [-0.95, 0, 0] : [-0.35, 0, 0.06]; g.shinL = up ? [1.2, 0, 0] : [0.35, 0, 0]; g.legR = up ? [0.25, 0, 0] : [0.3, 0, -0.06]; g.shinR = up ? [0.7, 0, 0] : [0.5, 0, 0]; g.armL = [-0.6, 0, 0.5]; g.armR = up ? [0.5, 0, -0.6] : [-0.4, 0, -1]; g.coatL = [up ? 0.15 : 0.95, 0, 0.12]; g.coatR = [up ? 0.2 : 1.05, 0, -0.12]; g.chest = [up ? 0.02 : 0.15, 0, 0]; turn = 0.38; if (s.flip > 0) { spin = (1 - s.flip) * 2 * PI; g.legL = [-1.3, 0, 0]; g.legR = [-1.2, 0, 0]; g.shinL = g.shinR = [1.7, 0, 0]; } }
  else if (s.mode === 'dodge') { spin = s.t * 2 * PI; lift = -0.2; g.chest = [0.7, 0, 0]; g.head = [0.4, 0, 0]; g.legL = [-1.5, 0, 0]; g.legR = [-1.4, 0, 0]; g.shinL = g.shinR = [1.9, 0, 0]; g.armR = [-1, 0, 0]; g.coatL = g.coatR = [0.5, 0, 0]; fast = 40; }
  else if (s.mode === 'catch') { g.armR = [-1.5, 0.3, 0]; g.foreR = [-0.5, 0, 0]; g.armL = [-0.9, -0.2, 0.3]; g.chest = [0.05, 0.35, 0]; g.legL = [-0.35, 0, 0.1]; g.shinL = [0.3, 0, 0]; g.legR = [0.35, 0, -0.1]; fast = 40; }
  else if (s.mode === 'hurt') { g.chest = [-0.4, 0, 0]; g.head = [-0.3, 0, 0]; g.armL = [-0.8, 0, 0.9]; g.armR = [-0.7, 0, -0.9]; g.legL = [-0.5, 0, 0]; g.legR = [0.2, 0, 0]; fast = 40; }
  else if (s.mode === 'swing' && !s.axe) hammering(g, s), fast = 70;
  else if (s.mode === 'swing') { const a = (0.74 + s.beat) % 1, k = a < 0.6 ? a / 0.6 : 1 - (a - 0.6) / 0.4 * 1.0, up = a < 0.6 ? k : Math.max(0, 1 - (a - 0.6) * 7); g.armR = [-0.7 - up * 1.7, 0, -0.1]; g.foreR = [-0.35 - up * 0.5, 0, 0]; g.chest = [0.3 - up * 0.35, 0, 0]; g.legL = [-0.3, 0, 0.05]; g.shinL = [0.25, 0, 0]; g.legR = [0.25, 0, -0.05]; fast = 24; turn = 0.3; }
  else if (s.mode === 'work') { const a = Math.sin(s.time * 2.2 + (s.seed || 0) * 6); g.chest = [0.55 + a * 0.12, 0, 0]; g.head = [-0.2, 0, 0]; g.armR = [-1 - a * 0.25, 0, 0.1]; g.armL = [-1.15 - a * 0.25, 0, -0.1]; g.foreR = [-0.4, 0, 0]; g.foreL = [-0.3, 0, 0]; g.legL = [-0.3, 0, 0]; g.shinL = [0.3, 0, 0]; }
  else if (s.mode === 'guard') { g.chest = [0.10 + breath, 0.10, 0]; g.head = [-0.06, -0.05, 0]; g.armL = [-0.62, -0.05, 0.06]; g.foreL = [-0.42, 0, 0]; g.armR = [0.55, 0, -0.34]; g.foreR = [-1.0, 0, 0]; g.legL = [-0.5, 0, 0.07]; g.shinL = [0.42, 0, 0]; g.legR = [0.34, 0, -0.09]; g.shinR = [0.22, 0, 0]; g['@hips'] = [0, -0.035, 0]; }
  else if (s.mode === 'slash') { const k = s.t < .4 ? 0 : 1; g.chest = [k ? 0.22 : -0.08, k ? 0.32 : -0.38, 0]; g.head = [k ? -0.12 : 0.04, k ? -0.25 : 0.3, 0]; g.armL = [-0.35, 0, 0.42]; g.foreL = [-0.45, 0, 0]; g.armR = k ? [-1.05, 0.12, -0.05] : [-2.35, 0, -0.42]; g.foreR = k ? [-0.12, 0, 0] : [-0.75, 0, 0]; g.legL = [-0.6, 0, 0.06]; g.shinL = [0.45, 0, 0]; g.legR = [0.5, 0, -0.06]; g.shinR = [0.15, 0, 0]; g['@hips'] = [0, -0.05, 0]; fast = 40; }
  // The merchant: hands folded in front of the belt; offer: one hand held out over the goods.
  else if (s.mode === 'keep' || s.mode === 'offer') { const k = s.mode === 'offer' ? 1 : 0; turn = 0.12; fast = 6; g.chest = [0.03 + breath, k * -0.12, 0]; g.head = [0.05 + k * 0.08, Math.sin(s.time * 0.37) * 0.18 * (1 - k) + (s.look || 0), 0]; g.armL = [-0.42, 0, -0.16]; g.foreL = [-1.05, 0, -0.3]; g.armR = k ? [-0.75, 0, -0.42] : [-0.42, 0, 0.16]; g.foreR = k ? [-0.7 + Math.sin(s.time * 2) * 0.05, 0, 0] : [-1.05, 0, 0.3]; }
  else if (s.mode === 'cheer') { const a = Math.sin(s.time * 9 + (s.seed || 0) * 6); g.armL = [-2.6, 0, 0.4 + a * 0.15]; g.armR = [-2.6, 0, -0.4 - a * 0.15]; g.foreL = g.foreR = [-0.2, 0, 0]; lift = Math.max(0, a) * 0.12; turn = 0.9; }
  else if (s.mode === 'sit' || s.mode === 'talk') { // by the fire: s.says = 1 while it is this one's turn to speak
    const a = s.time * 2.1 + (s.seed || 0) * 9, k = s.says ? 1 : 0; g.head = [k ? 0.03 + Math.sin(a * 1.7) * 0.07 : -0.03 + Math.max(0, Math.sin(a * 0.6)) ** 6 * 0.2, Math.sin(a * 0.5) * 0.12, k * Math.sin(a) * 0.06]; fast = 9; turn = 0.42;
    if (s.mode === 'sit') { g['@hips'] = [0, -0.585, 0]; g.chest = [0.16 + breath, 0, 0]; g.legL = [-1.95, 0, 0.14]; g.legR = [-1.75, 0, -0.14]; g.shinL = [1.45, 0, 0]; g.shinR = [1.1, 0, 0]; g.armL = [-0.85, 0, 0.1]; g.foreL = [-0.6, 0, 0]; g.armR = [-0.8, 0, -0.1]; g.foreR = [-0.6, 0, 0]; g.coatL = [-0.9, 0, 0.1]; g.coatR = [-0.9, 0, -0.1]; }
    if (k) { g.armR = [-0.95 + Math.sin(a) * 0.22, 0, -0.32 - Math.sin(a * 1.3) * 0.15]; g.foreR = [-1.15 + Math.sin(a * 1.3) * 0.3, 0, 0]; }
  }
  // Fallen, waiting for the friend (two players): on her back, one knee up, a hand on her belly.
  else if (s.mode === 'down') { fast = 9; turn = 0; g.chest = [0.05 + breath * 2, 0, 0]; g.head = [0.12, 0.45 + Math.sin(s.time * 0.7) * 0.12, 0]; g.armL = [-0.25, 0, 1.0]; g.foreL = [-0.3, 0, 0]; g.armR = [-0.35, 0, 0.12]; g.foreR = [-1.25, 0, 0]; g.legL = [-0.08, 0, 0.1]; g.legR = [-0.85, 0, -0.05]; g.shinL = [0.1, 0, 0]; g.shinR = [1.35, 0, 0]; }
  // Free time (Arnaud, 2026-12-24). fish: on the edge of the bank, legs over it, rod in the right hand (s.pull = 1: a fish is on). roast, eat: sitting by the fire. stir: standing at the pot.
  else if (s.mode === 'fish') { const k = s.pull ? 1 : 0; fast = 7; g['@hips'] = [0, -0.6, 0]; g.chest = [0.14 + breath - k * 0.24, 0, 0]; g.head = [0.12 - k * 0.2, Math.sin(s.time * 0.5 + (s.seed || 0) * 9) * 0.12, 0]; g.legL = [-1.42, 0, 0.12]; g.legR = [-1.36, 0, -0.12]; g.shinL = [1.25 + Math.sin(s.time * 1.1) * 0.08, 0, 0]; g.shinR = [1.2 - Math.sin(s.time * 1.1) * 0.08, 0, 0]; g.armR = [-0.82 - k * 0.45, 0.1, 0.1]; g.foreR = [-0.78 - k * 0.3, 0, 0]; g.armL = [-0.7 - k * 0.4, -0.15, -0.12]; g.foreL = [-0.85 - k * 0.2, 0, 0]; g.coatL = [-0.9, 0, 0.1]; g.coatR = [-0.9, 0, -0.1]; }
  else if (s.mode === 'roast' || s.mode === 'eat') { const a = s.time * 2.1 + (s.seed || 0) * 9, k = s.says ? 1 : 0, bite = s.mode === 'eat' ? Math.max(0, Math.sin(s.time * 0.9)) ** 3 : 0; fast = 8; turn = s.mode === 'roast' ? 0.25 : 0.5; g['@hips'] = [0, -0.585, 0]; g.chest = [0.16 + breath, 0, 0]; g.head = [0.06 + k * Math.sin(a * 1.7) * 0.07 + bite * 0.12, Math.sin(a * 0.3) * 0.12, k * Math.sin(a) * 0.05]; g.legL = [-1.95, 0, 0.14]; g.legR = [-1.75, 0, -0.14]; g.shinL = [1.45, 0, 0]; g.shinR = [1.1, 0, 0]; g.coatL = [-0.9, 0, 0.1]; g.coatR = [-0.9, 0, -0.1];
    if (s.mode === 'roast') { g.armR = [-1.3 + Math.sin(s.time * 0.8) * 0.04, 0, 0.05]; g.foreR = [-0.45, 0, 0]; g.armL = [-0.85, 0, 0.1]; g.foreL = [-0.6, 0, 0]; } else { g.armL = [-0.75 - bite * 0.3, 0, -0.2]; g.foreL = [-1.05 - bite * 0.55, 0, 0]; g.armR = [-0.7 - bite * 0.2, 0, 0.25]; g.foreR = [-1.0 - bite * 0.4, 0, 0]; } }
  else if (s.mode === 'stir') { const a = s.time * 2.6; turn = 0.3; fast = 10; g.chest = [0.2 + breath, 0, 0]; g.head = [0.16, Math.sin(s.time * 0.4) * 0.2, 0]; g.armR = [-1.72 + Math.sin(a) * 0.07, 0.1, 0.12 + Math.cos(a) * 0.07]; g.foreR = [-0.62 + Math.cos(a) * 0.08, 0, 0]; g.armL = [-0.15, 0, 0.12]; g.foreL = [-0.35, 0, 0]; }
  const drawn = s.aim ? s.drawn : 0;
  if (s.aim) { // side on, bow arm out along the shot, string hand at the cheek
    const e = Math.atan2(-s.aim[1], Math.abs(s.aim[0]) + 1e-6), tw = -0.75; g.chest = [(g.chest[0] || 0) * 0.3 - e * 0.22, tw, 0]; g.head = [-e * 0.4, -tw * 0.85, 0]; g.armL = [-PI / 2 - e * 0.8, -tw, 0]; g.foreL = [0, 0, 0]; g.armR = [0.1, 0.35, -PI / 2 + 0.1 - e * 0.25]; g.foreR = [0, 0, 2.55]; turn = 0.12; fast = 45;
  }
  const J = f.J; J.held.scale.setScalar(s.aim && drawn > 0.3 ? 1 : 0.001); g['@nock'] = [0, drawn * 0.5, 0];
  const yaw = s.yaw ?? (s.face > 0 ? 1 : -1) * (PI / 2 - turn); let d = yaw - f.yaw; f.yaw += d * (1 - Math.exp(-dt * (s.aim ? 40 : 14))); f.root.rotation.y = f.yaw;
  ease(f, g, dt, fast); J.nock.position.y = -0.2 + (drawn > 0.3 ? 0.42 * drawn : 0); J.base.position.y = lift; if (spin) { J.base.position.y = lift + 0.75 - Math.cos(spin) * 0.75; J.base.position.z = Math.sin(spin) * -0.75; J.base.rotation.x = spin; } else { J.base.rotation.x = 0; J.base.position.z = 0; }
  if (s.mode === 'down' || f.lies) { f.lies = (f.lies || 0) + ((s.mode === 'down' ? 1 : 0) - (f.lies || 0)) * (1 - Math.exp(-dt * 9)); if (f.lies > 0.01) { J.base.rotation.x = -1.5 * f.lies; J.base.position.y += 0.16 * f.lies; J.base.position.z = 0.75 * f.lies; } else f.lies = 0; }
}

/* ---------- materials ---------- */
/* skin: the shaded side stays warm and light, as drawn faces have it */
function skinLight(m, k) { const before = m.onBeforeCompile, key = m.customProgramCacheKey?.bind(m); m.onBeforeCompile = (s, r) => { before?.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <aomap_fragment>', `#include <aomap_fragment>
  { float most = dot(reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, vec3(.333)); reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(1.05, .98, .95) * dot(reflectedLight.indirectDiffuse / max(diffuseColor.rgb, vec3(.01)), vec3(.333)) * ${k.toFixed(2)}; ${m.name === 'face' ? 'reflectedLight.directSpecular *= 0.; reflectedLight.indirectSpecular *= .2;' : ''} }`); }; m.customProgramCacheKey = () => (key ? key() : '') + 'sk' + k + m.name; }
function glow(m) { const before = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { before?.call(m, s, r); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float _glow; varying float vGlo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlo = _glow;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlo;').replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, diffuseColor.rgb * 1.7, clamp(vGlo, 0., 1.));'); }; m.customProgramCacheKey = () => 'glo' + m.flatShading + m.name; }
function shine(m) { const before = m.onBeforeCompile, key = m.customProgramCacheKey?.bind(m); m.onBeforeCompile = (s, r) => { before?.call(m, s, r); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 _shine; varying vec2 vShine;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvShine = _shine;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vShine;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vShine.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vShine.y;'); }; m.customProgramCacheKey = () => 'shine'; }
