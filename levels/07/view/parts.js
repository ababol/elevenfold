// Cuts one moving part out of a loaded model, as a model of its own that turns about its joint.
import {M} from './models.js';
// split('small-a', 'trunk', 'small-a-top'): the triangles of trunk and everything that hangs on it; rest: the name of what stays behind (keeps its place).
export function split(name, joint, out, rest) {
  const src = M[name], at = src.joints.find(j => j.name === joint), under = src.joints.map(j => { for (let q = j; q; q = src.joints.find(o => o.name === q.parent)) if (q === at) return true; return false; });
  const take = want => src.solid.map(g => { const k = g.attributes._kj, idx = []; for (let i = 0; i < g.index.count; i += 3) if (under[k.getY(g.index.getX(i))] === want) idx.push(g.index.getX(i), g.index.getX(i + 1), g.index.getX(i + 2)); const q = g.clone(); q.setIndex(idx); if (want) { q.translate(...at.world.map(v => -v)); q.computeBoundingSphere(); } return q; });
  M[out] = {...src, name: out, leaf: [], glass: [], solid: take(true), pivot: at.world}; if (rest) M[rest] = {...src, name: rest, leaf: [], glass: [], solid: take(false)};
}
