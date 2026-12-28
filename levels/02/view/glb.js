// Loads an ordinary .glb (Astra's models) in the form the game draws: afterwards still(name), many(name, list), figure(name) and flat(...) work on it.
//   await loadGlb({mill: 'plain/mill.glb', bull: {url: 'plain/bull.glb', size: 1.2, turn: 0, tint: {'Mane *': '#c43a28'}, kinds: {'Horn *': 'shell'}, hot: ['Hoof *'], detail: true}});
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
    const r = await fetch(base + o.url); if (!r.ok) throw Error(`${name}: ${r.status}`); const g = await loader.parseAsync(await r.arrayBuffer(), ''); M[name] = convert(name, g.scene, {...o, node: q => g.parser.associations.get(q)?.nodes !== undefined}); onPart(name);
  })); return M;
}
// Takes the part `joint` (and what hangs on it) out of a loaded model and returns it as a piece of its own, with its pivot at 0: a door, sails.
export function split(name, joint) {
  const m = M[name], at = m.joints.findIndex(j => j.name === joint); if (at < 0) return null; const mine = new Set([at]); m.joints.forEach((j, i) => { for (let q = j; q; q = m.joints.find(o => o.name === q.parent)) if (q === m.joints[at]) mine.add(i); });
  const g = m.solid[0], kj = g.attributes._kj, stay = [], go = []; for (let i = 0; i < g.index.count; i += 3) { const t = [g.index.getX(i), g.index.getX(i + 1), g.index.getX(i + 2)]; (mine.has(kj.getY(t[0])) ? go : stay).push(...t); }
  const q = new T.BufferGeometry(), map = new Map(), idx = go.map(v => map.get(v) ?? (map.set(v, map.size), map.size - 1)), w = m.joints[at].world; for (const k of ['position', 'normal', 'color', '_kj']) { const a = g.attributes[k], d = new Float32Array(map.size * a.itemSize); for (const [v, n] of map) for (let c = 0; c < a.itemSize; c++) d[n * a.itemSize + c] = a.array[v * a.itemSize + c] - (k === 'position' ? w[c] : 0); q.setAttribute(k, new T.BufferAttribute(d, a.itemSize)); }
  q.setIndex(idx); q.computeBoundingSphere(); g.setIndex(stay); return {geometry: q, at: w};
}
// The plain's buildings use one enamel palette. Keep its lighting (the
// renderer rounds the kind to an integer), and tag the finish in the spare
// fraction of the flat kind attribute. No extra vertex stream or draw.
function markFinish(name, material, pos, col, kj, idx, start, end) {
  const deck = name === 'l2-road-plank' || name === 'l2-road-mix';
  const stone = name === 'l2-road-stone' || name === 'l2-channel';
  const mill = name.startsWith('hall-');
  const wall = name.startsWith('town-wall-');
  for (let i = start; i < end; i += 3) {
    const a = idx[i], b = idx[i+1], c = idx[i+2], j = 3*a;
    const r = col[j], g = col[j+1], blue = col[j+2], y = pos[j+1];
    let finish;
    if (material === 'metal') finish = 7;
    else if (deck && (name !== 'l2-road-mix' || pos[j] <= 0)) finish = 4;
    else if (stone || deck) finish = 6;
    // Both stripes of the projecting awning, the canopy and its cap.
    else if (material === 'cloth' || (mill && (r > .16 && r > 4*g || g > 2*r && y > 3 ||
             y > 1.8 && y < 2.45 && pos[j+2] > 2.1 && r > .4))) finish = 5;
    else if (r > .18 && g > .42*r && blue < .45*g) finish = 7;
    else if (g > .055 && r < 1.65*g && blue < 1.2*g && r > .65*g) finish = wall ? 8 : 1;
    else if (blue > g && r < g) continue; // glazing
    else {
      // Narrow diagonal braces cover little of their bounding rectangle.
      const span = k => Math.max(pos[j+k],pos[3*b+k],pos[3*c+k])-Math.min(pos[j+k],pos[3*b+k],pos[3*c+k]);
      const w = span(0), h = span(1);
      finish = w > h ? 3 : 2;
      if (Math.max(w,h) > .3 && Math.min(w,h) < .48 && span(2) < .01) {
        // Flat timber faces. Store centre (10 bits, wrapping every 8 m)
        // and half width (6 bits) below the finish for worn edges.
        const k = w > h ? 1 : 0, width = Math.min(w,h);
        const mid = Math.min(pos[j+k],pos[3*b+k],pos[3*c+k]) + width*.5;
        const halfWidth = Math.round(width*128);
        if (halfWidth > 5) finish += (halfWidth*1024 + (Math.round(mid*128) & 1023))/65536;
      } else if (w > .32 && h > .48) {
        const u = (pos[3*b]-pos[j])*(pos[3*c+1]-y), v = (pos[3*c]-pos[j])*(pos[3*b+1]-y);
        if (Math.abs(u-v) < .42*w*h) {
          const across = k => (pos[3*k]-pos[j])*(pos[3*k+1]-y);
          finish = 2*(across(b)+across(c)) > u+v ? 9 : 10;
        }
      }
    }
    kj[2*a] = kj[2*b] = kj[2*c] = finish / 32;
  }
}
export function convert(name, scene, {exact, loose, size = 1, turn = 0, tint, kinds, hot = [], bright = 1, wash, joints: keep = true, node = q => !(q.isMesh && q.parent?.isGroup && q.parent !== scene)} = {}) {
  const built = /^(hall-|town-wall-|archer-tower-|gate-wall-|l2-(road-|fence|channel|cart|gate))/.test(name);
  const top = new T.Group(); top.scale.setScalar(size); top.rotation.y = turn; top.add(scene); top.updateMatrixWorld(true);
  const joints = [{name: 'base', parent: null, at: [0, 0, 0], world: [0, 0, 0]}], of = new Map(), used = new Set(['base']), P = new T.Vector3();
  (function walk(o, parent) { let at = parent; const holds = o !== scene && o.name && node(o); // the pieces of one part with many materials belong to that part
    if (keep && holds) { let n = o.userData.name || o.name, i = 2; while (used.has(n)) n = `${o.name}_${i++}`; used.add(n); P.setFromMatrixPosition(o.matrixWorld); at = joints.length; joints.push({name: n, parent: joints[parent].name, world: P.toArray(), at: P.toArray().map((v, k) => v - joints[parent].world[k])}); }
    of.set(o, at); for (const c of o.children) walk(c, at); })(scene, 0);
  const bags = {solid: [], glass: []}; scene.traverse(o => { if (!o.isMesh) return; for (const [m, from, count] of Array.isArray(o.material) ? o.geometry.groups.map(g => [o.material[g.materialIndex], g.start, g.count]) : [[o.material, 0, Infinity]]) bags[m.transparent && m.opacity < 0.9 ? 'glass' : 'solid'].push({o, m, from, count, joint: of.get(o)}); });
  const out = {name, solid: [], leaf: [], glass: [], joints};
  for (const part in bags) { const bag = bags[part]; if (!bag.length) continue; let nv = 0, ni = 0; for (const b of bag) { nv += b.o.geometry.attributes.position.count; const all = b.o.geometry.index?.count ?? b.o.geometry.attributes.position.count; b.count = Math.min(b.count, all - b.from); ni += b.count; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), kj = new Float32Array(nv * 2), si = new Uint8Array(nv * 4), sw = new Uint8Array(nv * 4), idx = new Uint32Array(ni), N3 = new T.Matrix3(), c = new T.Color(); let v = 0, e = 0;
    for (const {o, m, from, count, joint} of bag) { const g = o.geometry; if (!g.attributes.normal) g.computeVertexNormals(); const a = g.attributes, glow = /^glow\b/i.test(m.name), word = pick(kinds, m.name) || WORDS.find(w => w[0].test(m.name))?.[1] || 'plain', kind = hot.some(h => fits(h, m.name)) ? KIND.warn : word === 'plain' ? 0 : KIND[word] ?? 0, tone = pick(tint, m.name); N3.getNormalMatrix(o.matrixWorld);
      c.copy(m.color); if (tone) c.set(tone); c.multiplyScalar(bright); if (wash) c.multiply(new T.Color(wash)); if (glow && m.emissive && m.emissive.getHex() && !tone) { c.copy(m.emissive); c.multiplyScalar(1 / Math.max(c.r, c.g, c.b, 0.01)); }
      for (let i = 0; i < a.position.count; i++) { P.fromBufferAttribute(a.position, i).applyMatrix4(o.matrixWorld).toArray(pos, (v + i) * 3); P.fromBufferAttribute(a.normal, i).applyMatrix3(N3).normalize().toArray(nor, (v + i) * 3); const q = !glow && a.color; col.set([c.r * (q ? a.color.getX(i) : 1), c.g * (q ? a.color.getY(i) : 1), c.b * (q ? a.color.getZ(i) : 1)], (v + i) * 3); kj[(v + i) * 2] = kind; kj[(v + i) * 2 + 1] = joint; si[(v + i) * 4] = joint; sw[(v + i) * 4] = 255; }
      for (let i = 0; i < count; i++) idx[e++] = v + (g.index ? g.index.getX(from + i) : from + i);
      if (built && kind === 0 && part === 'solid') markFinish(name, m.name, pos, col, kj, idx, e-count, e);
      v += a.position.count; }
    const q = new T.BufferGeometry(); for (const [k, d, n] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['_kj', kj, 2]]) q.setAttribute(k, new T.BufferAttribute(d, n)); q.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); q.setAttribute('skinWeight', new T.BufferAttribute(sw, 4, true)); q.setIndex(new T.BufferAttribute(idx, 1)); q.computeBoundingBox(); q.computeBoundingSphere(); out[part].push(q); }
  return lighten(out, exact, loose);
}
