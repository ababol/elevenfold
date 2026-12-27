// The Root Hydra, boss of level 3: everything one sees of it. The rules say where it stands, what it does and where each head is (rules/hydra.js).
// STAND-IN until Astra's model is in: tubes and balls, to try the rules.
import * as T from 'three';
import {X, Y, clamp01, lerp, smooth} from './kit.js';
export async function loadHydra() {}
export function createHydra({scene, halo}) {
  const root = new T.Group(), bark = new T.MeshStandardMaterial({color: '#6b4a34', roughness: 0.9}), leaf = new T.MeshStandardMaterial({color: '#4f8f86', roughness: 0.8}), sap = new T.MeshBasicMaterial({color: '#9fe8ff'}); scene.add(root);
  const trunk = new T.Mesh(new T.SphereGeometry(2, 20, 14), bark); trunk.scale.set(1.2, 1.5, 0.8); root.add(trunk);
  const necks = [0, 1, 2].map(() => { const beads = Array.from({length: 14}, () => { const m = new T.Mesh(new T.SphereGeometry(0.42, 10, 8), bark); root.add(m); return m; }), head = new T.Mesh(new T.ConeGeometry(0.8, 2, 8), leaf), mouth = halo('#5fc8ff', 3); head.add(mouth); root.add(head); return {beads, head, mouth}; });
  const A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3();
  return {root, lit() {}, update(b, dt, {near}) {
    root.visible = near && !(b.mode === 'fallen' && !b.crumble); if (!root.visible) return; const bx = X(b.x), by = Y(b.y); trunk.position.set(bx, by + 2.2, -1.2);
    b.heads.forEach((h, i) => { const n = necks[i], x = X(h.x), y = Y(h.y); A.set(bx + b.face * (0.6 - i * 0.5), by + 4, -1); C.set(x, y, 0); B.set((A.x + C.x) / 2 - b.face * 0.8, Math.max(A.y, C.y) + 2.2, -0.8);
      n.beads.forEach((m, k) => { const t = k / 13, u = 1 - t; m.position.set(u * u * A.x + 2 * u * t * B.x + t * t * C.x, u * u * A.y + 2 * u * t * B.y + t * t * C.y, u * u * A.z + 2 * u * t * B.z + t * t * C.z); m.scale.setScalar(1.25 - 0.45 * t); m.material = h.cut && k > 11 ? sap : bark; });
      const grown = h.cut ? smooth(0.35, 0, h.cut) : 1; n.head.visible = grown > 0; n.head.scale.setScalar(grown); n.head.position.set(x, y, 0.2); n.head.rotation.z = Math.atan2(p.x - h.x, -(h.y - p.y + 20) * -1) + Math.PI; n.mouth.visible = b.breathing && !h.cut; });
  }};
}
export function frame(view) { return view; }
