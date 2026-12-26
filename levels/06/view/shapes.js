// The second and third shape of the Long Whisker (models by Astra: fishing/lantern-moon.glb, living-ink.glb) and what they throw. The rules are in rules/shapes.js, the movements in shape-motion.js (by Astra).
// Each figure's origin is the middle of its body; the front is +z.
import * as T from 'three';
import {figure, M} from './models.js';
import {flat} from './paper.js';
const {min, max, abs} = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v));
const V = () => new T.Vector3(), a = V(), b_ = V(), q = new T.Quaternion(), up = new T.Quaternion();
function chain(f, side) { // a whisker: five links that can be laid along a curve
  const name = i => `whisker${side}${i}`, links = [1, 2, 3, 4, 5].map(i => f.J[name(i)]), rest = links.map((l, i) => i < 4 ? links[i + 1].position.clone() : links[4].position.clone()), long = rest.map(r => r.length()), total = long.reduce((x, y) => x + y, 0), turn = links.map(() => new T.Quaternion()), pts = links.map(V); pts.push(V());
  // from its root to `to` (metres, in the frame of the body), hanging or arching by `bow` on the way
  return {root: links[0].position, lay(to, bow) { const from = links[0].position; let len = 0; for (let i = 0; i <= 5; i++) { const t = i / 5, s = 1 - t; pts[i].set(0, 0, 0).addScaledVector(from, s * s * s).addScaledVector(a.copy(from).lerp(to, 0.3).add(bow), 3 * s * s * t).addScaledVector(a.copy(from).lerp(to, 0.72).addScaledVector(bow, 0.8), 3 * s * t * t).addScaledVector(to, t * t * t); if (i) len += pts[i].distanceTo(pts[i - 1]); }
    const k = clamp(len / total, 0.75, 1.45); up.identity(); links.forEach((l, i) => { a.copy(pts[i + 1]).sub(pts[i]).normalize(); b_.copy(rest[i]).normalize(); turn[i].setFromUnitVectors(b_, a); l.quaternion.copy(q.copy(up).invert().multiply(turn[i])); up.copy(turn[i]); if (i < 4) links[i + 1].position.copy(rest[i]).multiplyScalar(k); }); }};
}
// Each point of a whisker follows two links, the more the nearer it is to the next one: the five stiff links bend like a rope.
function soften(name) { const m = M[name]; if (m.soft) return; m.soft = true; const J = m.joints, link = J.map(j => { const n = /^whisker[LR][1-5]$/; return n.test(j.name) ? j.name : n.test(j.parent) ? j.parent : null; }), id = n => J.findIndex(j => j.name === n);
  for (const g of m.solid) { const P = g.attributes.position, kj = g.attributes._kj, si = g.attributes.skinIndex, sw = g.attributes.skinWeight; for (let i = 0; i < P.count; i++) { const n = link[Math.round(kj.getY(i))]; if (!n) continue; const k = +n.at(-1), me = J[id(n)], next = J[id(n.slice(0, -1) + (k + 1))], prev = J[id(n.slice(0, -1) + (k - 1))]; a.fromArray(me.world); if (next) b_.fromArray(next.world); else { b_.fromArray(prev.world); b_.subVectors(a, b_).add(a); }
      b_.sub(a); const long = b_.length(), t = clamp(b_.normalize().dot(V().fromBufferAttribute(P, i).sub(a)) / long), other = t < 0.5 ? prev : next, w = other ? abs(t - 0.5) : 0; si.setXYZW(i, id(n), other ? id(other.name) : 0, 0, 0); sw.setXYZW(i, 1 - w, w, 0, 0); } si.needsUpdate = sw.needsUpdate = true; } }
export function shape(name) { soften(name); const f = figure(name); flat(f, f.meshes.map(m => m.geometry)); f.lod = () => {}; f.L = chain(f, 'L'); f.R = chain(f, 'R'); f.base = Object.fromEntries(Object.entries(f.J).map(([k, j]) => [k, j.position.clone()])); f.s = {}; return f; }
