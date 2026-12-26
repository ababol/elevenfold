// The controls of the Iron Bloom (part 3 of the Pruning Hand), in one place: used by the game (view/tide.js) and by the preview page Astra animates with.
// Model space: metres, y up, z towards us, the player stands on the side of -x (the game mirrors x and tilt). All turns are in degrees. Nothing here needs three.js itself: pass it in as T.
//   x, y    the whole flower moves along the road / up
//   tilt    it leans in the picture: + towards the player
//   dive    its face tips down to the road: 0 looks at us, 72 the bud points down
//   ring    how far the ring of gears has turned (the ring of blades turns back at 0.72 of it)
//   back    the needle draws back into the heart, in metres
//   squash  the flower is pressed flat (+) or stretched (-), 0.15 is a lot
//   p       five petals (shears), counterclockwise: 1 upper right, 2 top, 3 left, 4 lower left, 5 lower right; {a, b}: a = the whole petal bends towards us, b = its outer half bends more. 50/31 = folded into a bud, 0/0 = wide open, -12/0 = bent open
const AXES = [[0.43837, -0.89879], [0.99027, 0.13917], [0.17365, 0.98481], [-0.88295, 0.46947], [-0.71934, -0.69466]], D = Math.PI / 180;
export const ONE = ['x', 'y', 'tilt', 'dive', 'ring', 'back', 'squash'], EACH = ['a', 'b'];
export const rest = () => ({x: 0, y: 0, tilt: 0, dive: 0, ring: 0, back: 0, squash: 0, p: AXES.map(() => ({a: 0, b: 0}))});
const EASE = {line: t => t, in: t => t * t * t, out: t => 1 - (1 - t) ** 3, both: t => t * t * (3 - 2 * t), hit: t => t ** 6};
const value = (key, name, i) => i === undefined ? key[name] : Array.isArray(key.p) ? key.p[i]?.[name] : key.p?.[name];
// Clips are written as in hand-rig.js: {name: [{phase, len, keys: [{t, ease, ...controls}]}]}; p may be a list of five or one object for all five.
function channel(clip, n, t, name, i, start) { let v = start; for (let k = 0; k <= n; k++) { let t0 = 0, v0 = v; const at = k < n ? 1 : t; for (const key of clip[k].keys) { const to = value(key, name, i); if (to === undefined) continue; if (key.t <= at) { v0 = to; t0 = key.t; continue; } v0 += (to - v0) * (EASE[key.ease] || EASE.both)((at - t0) / Math.max(1e-4, key.t - t0)); break; } v = v0; } return v; }
export function sample(clip, n, t, from = rest(), o = rest()) {
  for (const name of ONE) o[name] = channel(clip, n, t, name, undefined, from[name]); for (let i = 0; i < 5; i++) { for (const name of EACH) o.p[i][name] = channel(clip, n, t, name, i, from.p[i][name]); } return o;
}
export function blend(a, b, k) { const o = {p: []}; for (const n of ONE) o[n] = a[n] + (b[n] - a[n]) * k; for (let i = 0; i < 5; i++) { o.p[i] = {}; for (const n of EACH) o.p[i][n] = a.p[i][n] + (b.p[i][n] - a.p[i][n]) * k; } return o; }
// J: {joint name: Object3D} of aurora/iron-bloom.glb, root: its root, high: height of the heart over the road in metres
export function rig(T, root, J) {
  const ax = AXES.map(v => new T.Vector3(v[0], v[1], 0));
  const inner = ax.map((_, i) => J[`petal${i + 1}a`]), outer = ax.map((_, i) => J[`petal${i + 1}b`]);
  return (C, high) => { root.position.set(C.x, high + C.y, -0.6); root.rotation.set(C.dive * D, 0, C.tilt * D); root.scale.set(1 + C.squash * 0.5, 1 - C.squash, 1); J['ring-gears'].rotation.z = C.ring * D; J['ring-blades'].rotation.z = -0.72 * C.ring * D;
    for (let i = 0; i < 5; i++) { inner[i].quaternion.setFromAxisAngle(ax[i], C.p[i].a * D); outer[i].quaternion.setFromAxisAngle(ax[i], C.p[i].b * D); } };
}
