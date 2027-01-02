// The gear Sella and the aviator find, drawn on them (hers approved by Arnaud, 2026-12-23; the aviator chosen by Arnaud for player two, 2026-12-26). All files share her joints and her standing pose, so a piece is only its points: they are joined, material by material, on one skeleton.
//   const file = await dressed([0, -1, 3, -1, -1]);   // what she wears in each of SLOTS, by its place in LOOT; -1 = what she starts with
//   dressed(wear, 'aviator') is the same for player two
//   const sella = newPerson(file);  ...  file.free()  // free() once she is off the screen for good
// Files, in people/gear/: base.glb (face, neck, scarf, ring), SLOT-SET.glb and SLOT-plain.glb (helm-* has her hair in it), icon-SLOT-SET.webp. Each is loaded when it is first needed.
// The aviator stands on her joints and wears the same weapons, chests and pants. His own files are in people/aviator/: base, what he starts with, the helms (his hair is in them) and the gloves (his hands are in them).
import * as T from 'three';
import {GLTFLoader} from '../vendor/GLTFLoader.js';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.module.js';
import {mergeGeometries} from '../vendor/utils/BufferGeometryUtils.js';
import {oneCloth, blinkOf, sharedFaces, wakeFaces} from './people.js';
import {PHONE} from './mat.js';
const SETS = ['road', 'tideline', 'vesper', 'dawnglass', 'upland', 'bastion', 'stormward', 'meridian']; // the order of LOOT
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), files = new Map(), icons = new Map(), LIST = ['position', 'normal', 'color', 'skinIndex', 'skinWeight', '_glow']; if (PHONE) loader.register(p => sharedFaces(p));
const load = name => { if (!files.has(name)) { const p = loader.loadAsync(`people/${name}.glb`); files.set(name, p); p.catch(() => files.delete(name)); } return files.get(name); };
const folder = (who, slot, i) => who !== 'sella' && (i < 0 || slot === 'helm' || slot === 'gloves') ? who : 'gear';
const piece = (slot, i, who) => load(`${folder(who, slot, i)}/${slot}-${i < 0 ? 'plain' : SETS[i]}`), whole = (wear, who) => Promise.all([load(`${who === 'sella' ? 'gear' : who}/base`), ...SLOTS.map((s, n) => piece(s, wear[n], who))]);
/** a piece lies on the ground: fetch it, and what they wear now, so they can put it on at once */
export const warm = (slot, i, wear, who = 'sella') => Promise.all([piece(slot, i, who), whole(wear, who)]).catch(() => {});
export function icon(slot, i) { const name = `${slot}-${SETS[i]}`; if (!icons.has(name)) { const t = new T.TextureLoader().load(`people/gear/icon-${name}.webp`); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; icons.set(name, t); } return icons.get(name); }
const meshes = scene => { const list = []; scene.traverse(o => { if (o.isMesh) list.push(o); }); return list; };
// The same lists, in the same order and the same number formats in every part, or they cannot be joined.
function even(g, glow) {
  const o = new T.BufferGeometry(), n = g.attributes.position.count;
  for (const k of LIST) {
    const a = g.attributes[k]; if (k === '_glow') { if (glow) { const w = new Float32Array(n); if (a) for (let i = 0; i < n; i++) w[i] = a.getX(i); o.setAttribute(k, new T.BufferAttribute(w, 1)); } continue; }
    const size = k === 'position' || k === 'normal' ? 3 : 4, v = k === 'skinIndex' ? new Uint16Array(n * 4) : new Float32Array(n * size); for (let i = 0; i < n; i++) for (let c = 0; c < size; c++) v[i * size + c] = a.getComponent(i, c); o.setAttribute(k, new T.BufferAttribute(v, size));
  }
  return o.setIndex(new T.BufferAttribute(Uint32Array.from(g.index.array), 1));
}
export async function dressed(wear, who = 'sella') {
  const parts = await whole(wear, who), base = parts[0], scene = base.scene.clone(true), was = [], now = []; base.scene.traverse(o => was.push(o)); scene.traverse(o => now.push(o));
  const twin = new Map(was.map((o, i) => [o, now[i]])), first = was.find(o => o.isSkinnedMesh), bones = new T.Skeleton(first.skeleton.bones.map(b => twin.get(b)), first.skeleton.boneInverses.map(m => m.clone()));
  const groups = new Map(); let home = null; for (const part of parts) for (const m of meshes(part.scene)) { const k = m.material.name; if (k === 'face') continue; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(m); }
  for (const o of now) if (o.isMesh) { home ||= o.parent; if (o.material.name === 'face') o.bind(bones, o.bindMatrix); else o.removeFromParent(); }
  for (const [name, list] of groups) { const glow = list.some(m => m.geometry.attributes._glow), o = new T.SkinnedMesh(mergeGeometries(list.map(m => even(m.geometry, glow))), list[0].material); o.name = name; home.add(o); o.bind(bones, new T.Matrix4()); }
  oneCloth(scene); await wakeFaces(scene); return Object.assign(await blinkOf(base), {scene, free() { for (const m of meshes(scene)) if (m.material.name !== 'face') m.geometry.dispose(); }});
}
