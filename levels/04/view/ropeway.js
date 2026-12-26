// What the ropeway of rules/ropeway.js looks like: the cable, its towers, the great wheels at both ends, and the logs that hang from it.
import * as T from 'three';
import {S, rnd} from './kit.js';
import {M, many, still} from './models.js';
import {split} from './parts.js';
export function makeRopeway(scene) {
  split('log', 'hook', 'log-hang', 'log-trolley'); const at = M['log-hang'].pivot, group = new T.Group(), MAX = 64, D = new T.Object3D(), A = new T.Matrix4(), B = new T.Matrix4(); scene.add(group);
  const tops = many('log-trolley', [], 0, {max: MAX, wide: true, shadow: true}), hang = many('log-hang', [], 0, {max: MAX, wide: true, shadow: true}); group.add(tops, hang);
  // Half a tower: one leg behind the road, its arm reaches over it.
  if (!M['pylon-half']) { const src = M.pylon.solid[0], p = src.attributes.position, ix = src.index, keep = []; for (let i = 0; i < ix.count; i += 3) { const a = [0, 1, 2].map(k => ix.getX(i + k)), z = a.reduce((s, v) => s + p.getZ(v), 0) / 3, y = a.reduce((s, v) => s + p.getY(v), 0) / 3; if (z < -1.5 || y > 10.9) keep.push(...a); } const q = src.clone(); q.setIndex(keep); M['pylon-half'] = {...M.pylon, name: 'pylon-half', solid: [q]}; }
  const steel = new T.MeshStandardMaterial({color: '#2a2438', roughness: 0.55, metalness: 0.3}); let fresh = -1, parts = [], wheels = [];
  const line = (points, r) => { const N = points.length, p = new Float32Array(N * 15), n = new Float32Array(N * 15), ix = []; for (let i = 0; i < N; i++) { const a = points[Math.max(0, i - 1)], b = points[Math.min(N - 1, i + 1)], d = new T.Vector3().subVectors(b, a).normalize(), side = new T.Vector3(-d.z, 0, d.x).normalize(), up = new T.Vector3().crossVectors(side, d).normalize(); if (up.y < 0) up.negate(); for (let k = 0; k < 5; k++) { const t = k / 5 * 6.2832, o = side.clone().multiplyScalar(Math.cos(t)).addScaledVector(up, Math.sin(t)); o.toArray(n, (i * 5 + k) * 3); o.multiplyScalar(r).add(points[i]).toArray(p, (i * 5 + k) * 3); if (i) { const q = (k + 1) % 5; ix.push((i - 1) * 5 + k, i * 5 + k, (i - 1) * 5 + q, (i - 1) * 5 + q, i * 5 + k, i * 5 + q); } } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(n, 3)); g.setIndex(ix); const m = new T.Mesh(g, steel); m.frustumCulled = false; m.castShadow = r > 0.04; group.add(m); return m; };
  function build() {
    fresh = rope.fresh; for (const o of parts) { group.remove(o.m); if (o.own) o.m.geometry.dispose(); } parts = []; wheels = []; const step = 24, probe = {s: 0};
    const at2 = s => { probe.s = s; placeLog(probe); return new T.Vector3(probe.x * S, probe.up * S, probe.z); }, pts = []; for (let s = 0; s <= rope.len; s += step) pts.push(at2(s)); pts.push(at2(0.01));
    for (let i = 0; i < pts.length - 1; i += 60) { const cut = pts.slice(i, i + 61); for (const [dy, r] of [[-0.02, 0.055], [0.34, 0.028]]) parts.push({m: line(cut.map(v => v.clone().setY(v.y + dy)), r), own: true, x0: Math.min(...cut.map(v => v.x)), x1: Math.max(...cut.map(v => v.x))}); }
    const tower = (name, x, up, z, turn = 0) => { const m = still(name); m.position.set(x * S, 0, z); m.scale.set(1, up * S / 11.95, 1); m.rotation.y = turn; group.add(m); parts.push({m, x0: x * S - 3, x1: x * S + 3}); };
    for (let x = rope.edge + 350; x < rope.b - 100; x += 700) if (!RUINS.some(l => x > l.x - 60 && x < l.x + l.w + 60)) tower('pylon-half', x, ropeUp(x), ROPE.z - 3.02); for (let x = rope.edge + 700; x < rope.b; x += 1400) tower('pylon', x, ropeBack(x), ROPE.back);
    for (const [x, up] of [[rope.a, ropeUp(rope.a)], [rope.b, ropeUp(rope.b)]]) { const m = still('wheel', 0), r = (ROPE.z - ROPE.back) / 2, g = new T.Group(); m.scale.setScalar(r / 2.55); m.rotation.x = -Math.PI / 2; m.position.y = -0.3; const c = 2.24 * r / 2.55; m.position.z = 0; g.add(m); m.children.forEach(o => o.position.y = -2.24); g.position.set(x * S, up * S + 0.4, (ROPE.z + ROPE.back) / 2); group.add(g); wheels.push(g); parts.push({m: g, x0: x * S - 9, x1: x * S + 9}); }
  }
  return {group, update(x, wide, dt) {
    if (fresh !== rope.fresh) build(); for (const o of parts) o.m.visible = o.x1 > x - wide - 6 && o.x0 < x + wide + 6; for (const w of wheels) w.rotation.y = -rope.run * S / 7;
    let n = 0; for (const l of logs) { const px = l.x * S; if (Math.abs(px - x) > wide + 14 || n >= MAX) continue; D.position.set(px, l.up * S, l.z); D.rotation.set(0, -l.yaw, 0); D.scale.setScalar(1); D.updateMatrix(); A.copy(D.matrix); for (const m of tops.children) m.setMatrixAt(n, A);
      D.position.set(...at); D.rotation.set(0, 0, l.swing); D.updateMatrix(); B.multiplyMatrices(A, D.matrix); for (const m of hang.children) m.setMatrixAt(n, B); n++; }
    for (const g of [tops, hang]) for (const m of g.children) { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; }
  }};
}
