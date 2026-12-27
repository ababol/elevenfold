// The land of the Sleeping Hills. STAND-IN: plain shapes that work, until Astra's land takes their place (sky/game/land.md).
// makeWorld() returns W with trees(), fell(), falls(), update() ... for core/view/view.js.
import {createLiquid} from '../water/canal-water.js';
import * as T from 'three';
import {X, rnd, clamp01, smooth} from './kit.js';
import {shared} from './mat.js';
import {M, still, many} from './models.js';
import {HILLS, uHills, update as updateHills} from './hills.js';
export const LAND = {from: -138, to: 340, water: -0.72, cast: 4.9};
export const NATURE = ['tree-a', 'tree-b', 'stump', 'rock-a', 'rock-b', 'rock-c', 'cliff-a'];
export async function loadLand() {}
// The canal of dew along the front of the road (Arnaud, 2026-12-24: every level has water or another liquid that mirrors): the ground makes room for it.
export const CANAL = {from: 2.38, to: 9.6, water: -0.32, bed: -1.7};
const wave = (x, z) => Math.sin(x * 0.17 + 1) * Math.cos(z * 0.21 + x * 0.05) + 0.5 * Math.sin(x * 0.31 + z * 0.24);
const land = (x, z) => smooth(-3.4, -9, z) * (0.7 + 0.7 * wave(x, z)) + smooth(-14, -50, z) * (3 + 2.4 * wave(x * 0.5, z * 0.4)) + smooth(1.75, 2.5, z) * -0.2 - smooth(9, 20, z) * 0.5;
export function groundAt(x, z) { const y = land(x, z), cut = smooth(CANAL.from + 0.02, CANAL.from + 0.3, z) * (1 - smooth(CANAL.to + 0.35, CANAL.to + 0.75, z)); return y + (CANAL.bed - y) * cut; }
export function makeWorld(scene, sky) {
  const W = {}; scene.add(sky.mesh);
  const xs = [], zs = []; for (let x = LAND.from; x <= LAND.to; x += 0.5) xs.push(x); for (const [a, b, d] of [[-110, -30, 7], [-30, -12, 1.6], [-12, 9.6, 0.6], [10, 44, 4]]) for (let z = a; z < b; z += d) zs.push(z); zs.push(CANAL.from, CANAL.from + 0.1, CANAL.from + 0.3, CANAL.to + 0.35, CANAL.to + 0.55, CANAL.to + 0.75); zs.sort((a, b) => a - b);
  const gp = [], gi = []; for (const z of zs) for (const x of xs) gp.push(x, groundAt(x, z), z); for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) { const a = j * xs.length + i, b = a + xs.length; gi.push(a, b, a + 1, b, b + 1, a + 1); }
  const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(gp, 3)); gg.setIndex(gi); gg.computeVertexNormals();
  const mat = new T.MeshStandardMaterial({color: '#f6dccb', roughness: 1, envMapIntensity: 0.6}); mat.onBeforeCompile = s => { s.uniforms.uHills = uHills; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + HILLS).replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(normal);{float e=.25,back=smoothstep(-7.,-3.,position.z)*smoothstep(2.6,1.9,position.z);objectNormal=normalize(objectNormal+vec3((hillY(position.x-e)-hillY(position.x+e))/(2.*e),0.,0.)*back);}').replace('#include <begin_vertex>', 'vec3 transformed=position;transformed.y+=hillY(position.x)*smoothstep(-7.,-3.,position.z)*smoothstep(2.6,1.9,position.z);'); }; mat.customProgramCacheKey = () => 'cloudground';
  const ground = W.ground = new T.Mesh(gg, mat); ground.receiveShadow = true; ground.frustumCulled = false; ground.renderOrder = 2; ground.layers.set(1); scene.add(ground);
  W.lay = (x, r = 1e4) => { const n = xs.length - 1, one = (zs.length - 1) * 6; let a = 0, b = n; while (a < n - 1 && xs[a + 1] < x - r) a++; while (b > a + 1 && xs[b - 1] > x + r) b--; gg.setDrawRange(a * one, (b - a) * one); }; W.thick = W.graze = () => {}; // there is no meadow here
  W.grass = {geometry: {}}; W.water = {material: {uniforms: Object.fromEntries(['deep', 'shallow', 'glint', 'fogColor'].map(k => [k, {value: new T.Color()}]))}, getRenderTarget: () => ({setSize() {}})}; W.farMats = []; W.far = new T.Group(); W.marks = [];
  const canal = W.canal = createLiquid(T, {preset: 'silver', x: (LAND.from + LAND.to) / 2, length: LAND.to - LAND.from, farZ: CANAL.from, nearZ: CANAL.to, y: CANAL.water, own: false, most: [960, 640]}); canal.uniforms.style.value.x = 0.98; canal.mesh.renderOrder = 1; canal.mesh.layers.set(1); scene.add(canal.mesh);
  let drop = 1; W.wet = (dt, x) => { canal.update(dt); if ((drop -= dt) < 0) { drop = 0.8 + Math.random() * 1.6; canal.ripple(x + (Math.random() - 0.5) * 24, 3.4 + Math.random() * 5, 0.25 + Math.random() * 0.3); } };
  // Trees that can be cut stand along the road. Inside the town they move behind its wall.
  const D = new T.Object3D(), KIND = {oak: 'tree-a', gold: 'tree-a', teal: 'tree-b', pink: 'tree-b'}, kindOf = o => KIND[o.kind] || 'tree-a', road = {}; for (const k of ['tree-a', 'tree-b', 'stump']) { road[k] = many(k, [], 0, {max: 90, shadow: true, wide: true}); scene.add(road[k]); }
  const sizeOf = i => 0.9 + rnd(i, 61) * 0.22, treeZ = (x, r) => -3.3 - r * 2.6; let grown = {}, stood = [0, 1e4];
  W.trees = (list, hidden) => { grown = {}; list.forEach((o, i) => { const k = o.cut ? 'stump' : kindOf(o), inn = hidden(o.x), r = rnd(i, 60); if (o.cut && inn) return; const x = X(o.x), z = inn ? -12.6 - r * 3 : treeZ(o.x, r); D.position.set(x, groundAt(x, z) - 0.08, z); D.rotation.set(0, r * 6.28, 0); D.scale.setScalar(sizeOf(i)); D.updateMatrix(); (grown[k] ||= []).push([x, D.matrix.clone()]); }); W.stand(); };
  W.stand = (x = stood[0], r = stood[1]) => { stood = [x, r]; for (const k in road) { let n = 0; for (const [at, matrix] of grown[k] || []) if (Math.abs(at - x) < r) { for (const m of road[k].children) m.setMatrixAt(n, matrix); n++; } for (const m of road[k].children) { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; } } }; // only the trees in the picture
  const falling = []; W.fell = (o, i, side) => { const m = still(kindOf(o)), r = rnd(i, 60), z = treeZ(o.x, r); m.position.set(X(o.x), groundAt(X(o.x), z), z); m.scale.setScalar(sizeOf(i)); scene.add(m); falling.push({g: m, t: 0, side}); };
  W.falls = dt => { for (const f of [...falling]) { f.t += dt; const k = clamp01(f.t / 1.1); f.g.rotation.z = -f.side * 1.42 * k ** 3; if (f.t > 1.9) f.g.position.y -= dt * 1.5; if (f.t > 3.8) { scene.remove(f.g); falling.splice(falling.indexOf(f), 1); } } };
  W.motes = new T.Points(new T.BufferGeometry(), new T.ShaderMaterial({uniforms: {high: {value: 720}}})); W.motes.visible = false; W.castle = new T.Group(); W.castle.userData = {haze: {value: new T.Color()}, hazeAmount: {value: 0}, first: {value: 0}, relod() {}};
  W.update = () => updateHills();
  return W;
}
