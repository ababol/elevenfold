// Loads an ordinary .glb (Astra's models) in the form the game draws: afterwards still(name), many(name, list), figure(name) and flat(...) work on it.
//   await loadGlb({mill: 'plain/mill.glb', bull: {url: 'plain/bull.glb', size: 1.2, turn: 0, tint: {'Mane *': '#c43a28'}, kinds: {'Horn *': 'shell'}, hot: ['Hoof *'], detail: true}});
// pivots: {name: [x, y, z]} where a joint turns, in the metres of the file. Needed for files packed with recentred meshes: there the last part of each chain has its place in the middle of its mesh.
// Every named node that carries or holds geometry is a joint; its pivot is the place of the node. Front is +z, the ground is y = 0, metres.
// Colour = material colour x vertex colour. The surface (wood, iron, brass ...) follows from the name of the material; "glow | ..." shines.
import * as T from 'three';
import {GLTFLoader} from '../vendor/GLTFLoader.js';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.module.js';
import {M, lighten} from './models.js';
import {KINDS} from './mat.js';
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), KIND = Object.fromEntries(KINDS.map((k, i) => [k[0], i]));
const WORDS = [[/^glow\b/i, 'ember'], [/brass|gold/i, 'brass'], [/iron|steel|bronze|metal|copper/i, 'iron'], [/oak|wood|larch|plank|timber|board|^ash$|^heart/i, 'wood'], [/bark|trunk/i, 'bark'], [/roof|tile/i, 'tile'], [/plaster|flour|chalk|lime\b/i, 'plaster'], [/stone|granite|marble|flint/i, 'stone'], [/cloth|flax|canvas|web|linen|strap|harness|felt|mane|coat|fur/i, 'cloth'], [/glass/i, 'pane'], [/leaf|leaves|straw|wheat|awn|foliage/i, 'leafy']];
const fits = (rule, name) => rule.endsWith('*') ? name.startsWith(rule.slice(0, -1)) : rule === name, pick = (map, name) => map && Object.entries(map).find(([k]) => fits(k, name))?.[1];
export async function loadGlb(files, base = '', onPart = () => {}) {
  await Promise.all(Object.entries(files).map(async ([name, o]) => {
    if (typeof o === 'string') o = {url: o}; if (M[name]) return onPart(name);
    const r = await fetch(base + o.url); if (!r.ok) throw Error(`${name}: ${r.status}`); const g = await loader.parseAsync(await r.arrayBuffer(), ''); M[name] = convert(name, g.scene, o); onPart(name);
  })); return M;
}
export function convert(name, scene, {exact, loose, size = 1, turn = 0, tint, kinds, hot = [], joints: keep = true, pivots = {}} = {}) {
  const top = new T.Group(); top.scale.setScalar(size); top.rotation.y = turn; top.add(scene); top.updateMatrixWorld(true);
  const joints = [{name: 'base', parent: null, at: [0, 0, 0], world: [0, 0, 0]}], of = new Map(), used = new Set(['base']), P = new T.Vector3();
  (function walk(o, parent) { let at = parent; const holds = o !== scene && o.name && !(o.isMesh && o.parent?.isGroup && o.parent.children.every(c => c.isMesh) && o.parent !== scene); // the pieces of one mesh with many materials belong to their parent
    if (keep && holds) { let n = o.userData.name || o.name, i = 2; while (used.has(n)) n = `${o.name}_${i++}`; used.add(n); P.setFromMatrixPosition(o.matrixWorld); if (pivots[n]) P.fromArray(pivots[n]).applyMatrix4(top.matrixWorld); at = joints.length; joints.push({name: n, parent: joints[parent].name, world: P.toArray(), at: P.toArray().map((v, k) => v - joints[parent].world[k])}); }
    of.set(o, at); for (const c of o.children) walk(c, at); })(scene, 0);
  const bags = {solid: [], glass: []}; scene.traverse(o => { if (!o.isMesh) return; for (const [m, from, count] of Array.isArray(o.material) ? o.geometry.groups.map(g => [o.material[g.materialIndex], g.start, g.count]) : [[o.material, 0, Infinity]]) bags[m.transparent && m.opacity < 0.9 ? 'glass' : 'solid'].push({o, m, from, count, joint: of.get(o)}); });
  const out = {name, solid: [], leaf: [], glass: [], joints};
  for (const part in bags) { const bag = bags[part]; if (!bag.length) continue; let nv = 0, ni = 0; for (const b of bag) { nv += b.o.geometry.attributes.position.count; const all = b.o.geometry.index?.count ?? b.o.geometry.attributes.position.count; b.count = Math.min(b.count, all - b.from); ni += b.count; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), kj = new Float32Array(nv * 2), si = new Uint8Array(nv * 4), sw = new Uint8Array(nv * 4), idx = new Uint32Array(ni), N3 = new T.Matrix3(), c = new T.Color(); let v = 0, e = 0;
    for (const {o, m, from, count, joint} of bag) { const g = o.geometry; if (!g.attributes.normal) g.computeVertexNormals(); const a = g.attributes, glow = /^glow\b/i.test(m.name), word = pick(kinds, m.name) || WORDS.find(w => w[0].test(m.name))?.[1] || 'plain', kind = hot.some(h => fits(h, m.name)) ? KIND.warn : word === 'plain' ? 0 : KIND[word] ?? 0, tone = pick(tint, m.name); N3.getNormalMatrix(o.matrixWorld);
      c.copy(m.color); if (tone) c.set(tone); if (glow && m.emissive && m.emissive.getHex() && !tone) { c.copy(m.emissive); c.multiplyScalar(1 / Math.max(c.r, c.g, c.b, 0.01)); }
      for (let i = 0; i < a.position.count; i++) { P.fromBufferAttribute(a.position, i).applyMatrix4(o.matrixWorld).toArray(pos, (v + i) * 3); P.fromBufferAttribute(a.normal, i).applyMatrix3(N3).normalize().toArray(nor, (v + i) * 3); const q = !glow && a.color; col.set([c.r * (q ? a.color.getX(i) : 1), c.g * (q ? a.color.getY(i) : 1), c.b * (q ? a.color.getZ(i) : 1)], (v + i) * 3); kj[(v + i) * 2] = kind; kj[(v + i) * 2 + 1] = joint; si[(v + i) * 4] = joint; sw[(v + i) * 4] = 255; }
      for (let i = 0; i < count; i++) idx[e++] = v + (g.index ? g.index.getX(from + i) : from + i); v += a.position.count; }
    // Shapes a part can grow into (morph targets): kept by name, so that parts which share a name change together.
    const shapes = {}; let first = 0; for (const {o} of bag) { const g = o.geometry, N = g.attributes.position.count, names = Object.entries(o.morphTargetDictionary || {}); N3.getNormalMatrix(o.matrixWorld); const L3 = new T.Matrix3().setFromMatrix4(o.matrixWorld);
      for (const [n, k] of names) { const s = shapes[n] ||= [new Float32Array(nv * 3), new Float32Array(nv * 3)], a = g.morphAttributes.position[k], b = g.morphAttributes.normal?.[k]; for (let i = 0; i < N; i++) { P.fromBufferAttribute(a, i).applyMatrix3(L3).toArray(s[0], (first + i) * 3); if (b) P.fromBufferAttribute(b, i).applyMatrix3(N3).toArray(s[1], (first + i) * 3); } } if (names.length) out.shaped = [...out.shaped || [], joints[of.get(o)].name]; first += N; }
    const q = new T.BufferGeometry(); if (Object.keys(shapes).length) { q.morphTargetsRelative = true; const list = i => Object.entries(shapes).map(([n, s]) => { const a = new T.BufferAttribute(s[i], 3); a.name = n; return a; }); q.morphAttributes = {position: list(0), normal: list(1)}; } for (const [k, d, n] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['_kj', kj, 2]]) q.setAttribute(k, new T.BufferAttribute(d, n)); q.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); q.setAttribute('skinWeight', new T.BufferAttribute(sw, 4, true)); q.setIndex(new T.BufferAttribute(idx, 1)); q.computeBoundingBox(); q.computeBoundingSphere(); out[part].push(q); }
  return lighten(out, exact, loose);
}
