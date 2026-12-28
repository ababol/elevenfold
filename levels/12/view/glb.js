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
// One file may hold several models, written one after the other: {url: 'orbit/glass-shards.glb', nth: 3} is the fourth. A page may hold 512 files, so small models share one.
const packs = new Map(), whole = async url => { const r = await fetch(url); if (!r.ok) throw Error(`${url}: ${r.status}`); return r.arrayBuffer(); };
async function one(url, nth) { if (nth === undefined) return whole(url); if (!packs.has(url)) packs.set(url, whole(url).then(b => { const v = new DataView(b), out = []; for (let at = 0, n; at < b.byteLength; at += n) { n = v.getUint32(at + 8, true); out.push(b.slice(at, at + n)); } return out; })); return (await packs.get(url))[nth]; }
export async function loadGlb(files, base = '', onPart = () => {}) {
  await Promise.all(Object.entries(files).map(async ([name, o]) => {
    if (typeof o === 'string') o = {url: o}; if (M[name]) return onPart(name);
    const g = await loader.parseAsync(await one(base + o.url, o.nth), ''); M[name] = convert(name, g.scene, o); onPart(name);
  })); return M;
}
export function convert(name, scene, {exact, size = 1, turn = 0, tint, kinds, hot = [], joints: keep = true, pivots = {}} = {}) {
  const top = new T.Group(); top.scale.setScalar(size); top.rotation.y = turn; top.add(scene); top.updateMatrixWorld(true);
  const joints = [{name: 'base', parent: null, at: [0, 0, 0], world: [0, 0, 0]}], of = new Map(), used = new Set(['base']), P = new T.Vector3();
  (function walk(o, parent) { let at = parent; const holds = o !== scene && o.name && !(o.isMesh && o.parent?.isGroup && o.parent.children.every(c => c.isMesh) && o.parent !== scene); // the pieces of one mesh with many materials belong to their parent
    if (keep && holds) { let n = o.userData.name || o.name, i = 2; while (used.has(n)) n = `${o.name}_${i++}`; used.add(n); P.setFromMatrixPosition(o.matrixWorld); if (pivots[n]) P.fromArray(pivots[n]).applyMatrix4(top.matrixWorld); at = joints.length; joints.push({name: n, parent: joints[parent].name, world: P.toArray(), at: P.toArray().map((v, k) => v - joints[parent].world[k])}); }
    of.set(o, at); for (const c of o.children) walk(c, at); })(scene, 0);
  const bags = {solid: [], glass: []}; scene.traverse(o => { if (!o.isMesh) return; for (const [m, from, count] of Array.isArray(o.material) ? o.geometry.groups.map(g => [o.material[g.materialIndex], g.start, g.count]) : [[o.material, 0, Infinity]]) bags[m.transparent && m.opacity < 0.9 ? 'glass' : 'solid'].push({o, m, from, count, joint: of.get(o)}); });
  const out = {name, solid: [], leaf: [], glass: [], joints};
  for (const part in bags) { const bag = bags[part]; if (!bag.length) continue; let nv = 0, ni = 0; for (const b of bag) { nv += b.o.geometry.attributes.position.count; const all = b.o.geometry.index?.count ?? b.o.geometry.attributes.position.count; b.count = Math.min(b.count, all - b.from); ni += b.count; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), kj = new Float32Array(nv * 2), si = new Uint8Array(nv * 4), sw = new Uint8Array(nv * 4), idx = new Uint32Array(ni), N3 = new T.Matrix3(), c = new T.Color(); let v = 0, e = 0;
    for (const {o, m, from, count, joint} of bag) { const g = o.geometry; if (!g.attributes.normal) g.computeVertexNormals(); const a = g.attributes, glow = /^glow\b/i.test(m.name), word = pick(kinds, m.name) || WORDS.find(w => w[0].test(m.name))?.[1] || 'plain', lamp = glow && kinds?.['*'] ? /\b(?:lamp|lantern) ([abc])\b/.exec(m.name) : null, tile = glow && kinds?.['*'] ? /\btile ([a-f])\b/.exec(m.name) : null, kind = glow && kinds?.['*'] ? (lamp ? 40 + 'abc'.indexOf(lamp[1]) : tile ? 44 + 'abcdef'.indexOf(tile[1]) : 43) /* lamps that blink in turn, and things that always shine: see flat.js */ : hot.some(h => fits(h, m.name)) ? KIND.warn : word === 'plain' ? 0 : KIND[word] ?? 0, tone = pick(tint, m.name); N3.getNormalMatrix(o.matrixWorld);
      // Fractional tags keep the plain surface index in the shared material table.
      let surface = kind;
      if (kind === 0) {
        if (name.startsWith('bridge')) surface = .4375;
        else if (name.startsWith('archer-tower-')) surface = .0625;
        else if (m.name === 'vitreous enamel' || name.startsWith('tower-')) surface = .125;
        else if (m.name === 'silver willow') surface = .25;
        else if (m.name === 'night enamel') surface = .375;
      }
      c.copy(m.color); if (tone) c.set(tone); if (glow && m.emissive && m.emissive.getHex() && !tone) { c.copy(m.emissive); c.multiplyScalar(1 / Math.max(c.r, c.g, c.b, 0.01)); }
      for (let i = 0; i < a.position.count; i++) { P.fromBufferAttribute(a.position, i).applyMatrix4(o.matrixWorld).toArray(pos, (v + i) * 3); P.fromBufferAttribute(a.normal, i).applyMatrix3(N3).normalize().toArray(nor, (v + i) * 3); const q = !glow && a.color; col.set([c.r * (q ? a.color.getX(i) : 1), c.g * (q ? a.color.getY(i) : 1), c.b * (q ? a.color.getZ(i) : 1)], (v + i) * 3); kj[(v + i) * 2] = surface; kj[(v + i) * 2 + 1] = joint; si[(v + i) * 4] = joint; sw[(v + i) * 4] = 255; }
      for (let i = 0; i < count; i++) idx[e++] = v + (g.index ? g.index.getX(from + i) : from + i); v += a.position.count; }
    const q = new T.BufferGeometry(); for (const [k, d, n] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['_kj', kj, 2]]) q.setAttribute(k, new T.BufferAttribute(d, n)); q.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); q.setAttribute('skinWeight', new T.BufferAttribute(sw, 4, true)); q.setIndex(new T.BufferAttribute(idx, 1)); q.computeBoundingBox(); q.computeBoundingSphere(); out[part].push(q); }
  return lighten(out, exact);
}
