// Loads the garden's models. Each file holds up to three meshes, solid, leaf and glass, in versions 0 (near), 1 and 2 (far).
import * as T from 'three';
import {GLTFLoader} from '../vendor/GLTFLoader.js';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.module.js';
import {solid, leaves, glass, PHONE} from './mat.js';
export const M = {}, PARTS = ['solid', 'leaf', 'glass'];
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
export async function load(names, base = '', onPart = () => {}) {
  await Promise.all(names.map(async name => {
    if (M[name]) return onPart(name); const r = await fetch(`${base}models/${name}.glb`); if (!r.ok) throw Error(`${name}: ${r.status}`);
    const g = await loader.parseAsync(await r.arrayBuffer(), ''), info = {...g.scenes[0].userData, ...g.scene.userData}, make = (name, list = []) => { const m = {name, solid: [], leaf: [], glass: [], joints: list.map(j => ({name: j[0], parent: j[1], at: j.slice(2)}))}; for (const j of m.joints) { const p = m.joints.find(q => q.name === j.parent); j.world = p ? p.world.map((v, i) => v + j.at[i]) : [...j.at]; } return m; };
    const own = make(name, info.joints), shot = info.shot && make(name + '-shot', info.shot); // a file can hold a second model, whose meshes are called shot-solid0 ...: what this one throws
    g.scene.updateMatrixWorld(true); g.scene.traverse(o => { if (!o.isMesh) return; const [, of, part, n] = o.name.match(/^(shot-)?([a-z]+)(\d)/), m = of ? shot : own, q = o.geometry; q.applyMatrix4(o.matrixWorld);
      if (m.joints.length > 1) { const kj = q.attributes._kj, si = new Uint8Array(kj.count * 4), sw = new Uint8Array(kj.count * 4); for (let i = 0; i < kj.count; i++) { si[i * 4] = Math.round(kj.getY(i)); sw[i * 4] = 255; } q.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); q.setAttribute('skinWeight', new T.BufferAttribute(sw, 4, true)); }
      q.computeBoundingSphere(); q.computeBoundingBox(); m[part][+n] = q; if (PHONE && part === 'leaf' && m.joints.length < 2) outerFirst(q); });
    for (const m of [own, shot]) if (m) { for (const p of PARTS) m[p].forEach((q, i) => { q.userData.coarse = m[p][i + 1]; /* what the water mirrors, view/world.js */ q.userData.crown = m.leaf[0]; /* view/backdrop.js */ }); M[m.name] = m; } onPart(name);
  })); return M;
}
// three.js wants a ball around everything it draws and works it out, for a body with joints, point by point through all its bones when it is first seen: 7 to 23 ms on a Mac for a boss, in the very picture in which it changes. The ball of its points at rest does as well: nothing with joints is left out by it.
T.SkinnedMesh.prototype.computeBoundingSphere = function () { const g = this.geometry; g.boundingSphere || g.computeBoundingSphere(); (this.boundingSphere ||= new T.Sphere()).copy(g.boundingSphere); };
// How far the skin reaches round each joint, in metres: one point in seven is enough.
const reaches = new WeakMap();
export function reachOf(mesh) {
  const g = mesh.geometry, p = g.attributes.position; let r = reaches.get(p); if (r?.length === mesh.skeleton.bones.length) return r; r = new Float32Array(mesh.skeleton.bones.length).fill(-1); const I = g.attributes.skinIndex, W = g.attributes.skinWeight, V = new T.Vector3(), inv = mesh.skeleton.boneInverses;
  for (let i = 0; i < p.count; i += 7) for (let k = 0; k < 4; k++) if (W.getComponent(i, k) > 0.2) { const b = I.getComponent(i, k); r[b] = Math.max(r[b], V.fromBufferAttribute(p, i).applyMatrix4(mesh.bindMatrix).applyMatrix4(inv[b]).length()); }
  reaches.set(p, r); return r;
}
// Bodies with joints outside the picture are left out, by where their joints are now: a merchant, a gate and an Eye far away were a quarter of the triangles at the ruins (26 December 2026). Only while screen.js draws the level (joints.on); elsewhere (warming up, photos of small figures) all of them are drawn, as before.
export const joints = {on: false}; const BALL = new T.Sphere(), COLUMN = new T.Vector3(), inView = T.Frustum.prototype.intersectsObject;
T.Frustum.prototype.intersectsObject = function (o) {
  if (!o.isSkinnedMesh) return inView.call(this, o); if (!joints.on || o.geometry.attributes.skinIndex === undefined || o.morphTargetInfluences?.length) return true;
  const r = reachOf(o), B = o.skeleton.bones; for (let i = 0; i < r.length; i++) if (r[i] >= 0) { const e = B[i].matrixWorld, m = e.elements; if (m[0] !== m[0]) return true; BALL.center.setFromMatrixPosition(e); BALL.radius = 0.6 + r[i] * 1.1 * Math.max(COLUMN.setFromMatrixColumn(e, 0).length(), COLUMN.setFromMatrixColumn(e, 1).length(), COLUMN.setFromMatrixColumn(e, 2).length()); if (this.intersectsSphere(BALL)) return true; } return false;
};
export const MAT = {}; export const mats = () => Object.assign(MAT, MAT.solid ? {} : {solid: solid(), leaf: leaves(), glass: glass(), depthLeaf: null});
// A thing that stands still: shares geometry and materials with every other one.
const small = (name, n) => PHONE && n && (M[name].solid[0]?.index?.count || 9999) < 3300 ? n - 1 : n; // phones take coarser versions early; a planter would lose its flowers, and it hardly counts
export function still(name, lod = 0, o = {}) { if (!M[name]) throw Object.assign(Error('no model ' + name), {missing: true}); const g = new T.Group(); lod = small(name, lod); mats(); for (const p of PARTS) { const q = M[name][p][Math.min(lod, M[name][p].length - 1)]; if (!q) continue; const m = new T.Mesh(q, o[p] || MAT[p]); m.castShadow = p !== 'glass' && o.shadow !== false; m.receiveShadow = p !== 'glass'; m.name = p; g.add(m); } g.userData.model = name; return g; }
// One that moves by its joints, with its own flash and warning colour.
export function figure(name, lod = 0) {
  if (!M[name]) throw Object.assign(Error('no model ' + name), {missing: true});
  const src = M[name], J = {}, joints = src.joints, bones = joints.map(j => { const b = new T.Bone(); b.position.set(...j.at); b.name = j.name; J[j.name] = b; return b; }), root = new T.Group(), rig = new T.Group(), flash = {value: new T.Vector4(1, 1, 1, 0)}, hot = {value: 0}, meshes = [], fade = {value: 0}, tough = {value: 0}, edge = {value: 0}, hurt = {value: 0};
  joints.forEach((j, i) => (j.parent ? J[j.parent] : rig).add(bones[i])); root.add(rig); rig.updateMatrixWorld(true); const skel = new T.Skeleton(bones);
  for (const p of PARTS) { const q = src[p][Math.min(lod, src[p].length - 1)]; if (!q) continue; const mat = {solid, leaf: leaves, glass}[p](p === 'leaf' ? {still: true} : p === 'solid' ? {fades: true} : {}); mat.uniforms2.uFlash = flash; mat.uniforms2.uHot = hot; mat.uniforms2.uFade = fade; mat.uniforms2.uTough = tough; mat.uniforms2.uEdge = edge; if (mat.uniforms2.uHurt) mat.uniforms2.uHurt = hurt; const m = new T.SkinnedMesh(q, mat); m.bind(skel, new T.Matrix4()); m.castShadow = p !== 'glass'; m.receiveShadow = p !== 'glass'; m.name = p; rig.add(m); meshes.push(m); }
  return {root, rig, mesh: meshes[0], meshes, J, joints, flash: flash.value, hot, fade, tough, edge, hurt, yaw: 0, model: name, lod: n => { for (const m of meshes) m.geometry = src[m.name][Math.min(n, src[m.name].length - 1)]; }};
}
// Phones: near plants first, and of each plant its outer leaves first. What a leaf covers is then left out, else up to ten layers of leaves are worked out for one point. The camera always looks from the front.
export function nearFirst(array, n) { const z = Float32Array.from({length: n}, (_, i) => array[i * 16 + 14]), was = array.slice(0, n * 16); Array.from({length: n}, (_, i) => i).sort((a, b) => z[b] - z[a]).forEach((from, to) => array.set(was.subarray(from * 16, from * 16 + 16), to * 16)); }
function outerFirst(g) { const a = g.index?.array, p = g.attributes.position, n = a ? a.length / 3 : 0; if (!n) return; g.computeBoundingBox(); const c = g.boundingBox.getCenter(new T.Vector3()), far = new Float32Array(n); for (let i = 0; i < n; i++) far[i] = Math.max(...[0, 1, 2].map(k => { const v = a[i * 3 + k]; return Math.hypot(p.getX(v) - c.x, p.getZ(v) - c.z, (p.getY(v) - c.y) * .5); })); const was = a.slice(); Array.from({length: n}, (_, i) => i).sort((x, y) => far[y] - far[x]).forEach((from, to) => { for (let k = 0; k < 3; k++) a[to * 3 + k] = was[from * 3 + k]; }); }
// Many of the same, for woods and meadows. Nothing of it grows inside the music hall (rules/hall.js).
const outside = e => Math.abs(e.x / 0.05 - HALL.at) > HALL.half - 10 || e.z > -2.4 || e.z < -8.4;
export function many(name, list, lod = 0, o = {}) { const g = new T.Group(), D = new T.Object3D(); mats(); if (HALL) list = list.filter(outside); if (PHONE) { list.sort((a, b) => b.z - a.z); const n = PARTS.reduce((a, p) => a + (M[name][p]?.[lod]?.index?.count || 0), 0); if (n > 7200) lod++; /* more than 2400 triangles for a tree as high as a thumb are for a computer; small plants are light already */ } for (const p of PARTS) { const q = M[name][p][Math.min(lod, M[name][p].length - 1)]; if (!q) continue; const m = new T.InstancedMesh(q, o[p] || MAT[p], Math.max(1, o.max || list.length)); list.forEach((e, i) => { D.position.set(e.x, e.y || 0, e.z); D.rotation.set(e.tilt || 0, e.turn || 0, 0); D.scale.set(e.s ?? 1, (e.s ?? 1) * (e.tall ?? 1), e.s ?? 1); D.updateMatrix(); m.setMatrixAt(i, D.matrix); }); m.count = list.length; m.castShadow = p !== 'glass' && !!o.shadow; m.receiveShadow = p !== 'glass'; if (list.length && !o.wide) m.computeBoundingSphere(); else m.frustumCulled = false; g.add(m); } return g; }
// Changes how fine a still thing is drawn: 0 near, 1 and 2 far.
export function relod(g, n) { n = small(g.userData.model, n); if (g.userData.lod === n) return; g.userData.lod = n; const src = M[g.userData.model]; for (const m of g.children) if (src[m.name]) m.geometry = src[m.name][Math.min(n, src[m.name].length - 1)]; }
export const have = name => !!M[name];
