// Puts Sella's bow away while she dances, and gives it back. The bow has no joint of its own: it hangs on her left forearm like the glove. So its pieces (corners joined by triangles) are found by their place, and their skin weights become 0: all their corners fall into one point.
const GRIP = .062;
/** the corners of the bow in one geometry: pieces that hang on foreL, nock or held and reach further from the hand than a finger does */
function corners(mesh) {
  const G = mesh.geometry, P = G.attributes.position, I = G.attributes.skinIndex, W = G.attributes.skinWeight, ix = G.index?.array; if (!I || !W || !ix) return []; const bones = mesh.skeleton.bones, on = i => { let b = 0, w = -1; for (let k = 0; k < 4; k++) if (W.getComponent(i, k) > w) { w = W.getComponent(i, k); b = I.getComponent(i, k); } return bones[b]?.name; };
  const mine = new Uint8Array(P.count); for (let i = 0; i < P.count; i++) mine[i] = /^(foreL|nock|held)$/.test(on(i)) ? 1 : 0;
  const up = new Map(), at = i => P.getX(i).toFixed(3) + P.getY(i).toFixed(3) + P.getZ(i).toFixed(3), root = k => { while (up.get(k) !== k) { up.set(k, up.get(up.get(k))); k = up.get(k); } return k; }, key = i => { const k = at(i); if (!up.has(k)) up.set(k, k); return root(k); };
  for (let t = 0; t < ix.length; t += 3) if (mine[ix[t]]) { const a = key(ix[t]); up.set(key(ix[t + 1]), a); up.set(key(ix[t + 2]), root(a)); }
  const far = new Map(); for (let i = 0; i < P.count; i++) if (mine[i]) { const k = key(i); far.set(k, Math.max(far.get(k) || 0, on(i) === 'held' ? 9 : Math.abs(P.getZ(i)))); }
  const out = []; for (let i = 0; i < P.count; i++) if (mine[i] && far.get(key(i)) > GRIP) out.push([i, W.getX(i), W.getY(i), W.getZ(i), W.getW(i)]); return out;
}
export function putBowAway(root) {
  const done = new Map(), seen = new Set(), fresh = W => { if (W.isInterleavedBufferAttribute) W.data.needsUpdate = true; else W.needsUpdate = true; };
  return {
    away() { root.traverse(o => { if (!o.isSkinnedMesh || done.has(o.geometry)) return; const W = o.geometry.attributes.skinWeight, own = W?.data || W, list = seen.has(own) ? [] : corners(o); seen.add(own); done.set(o.geometry, [W, list]); if (list.length) { for (const c of list) W.setXYZW(c[0], 0, 0, 0, 0); fresh(W); } }); }, // her finer and lighter shapes take turns: each is done when it is first seen
    back() { for (const [W, list] of done.values()) if (list.length) { for (const [i, ...w] of list) W.setXYZW(i, ...w); fresh(W); } done.clear(); seen.clear(); },
  };
}
