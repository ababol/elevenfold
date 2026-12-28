// The controls of the Pruning Hand, in one place: used by the game (view/hand.js) and by the preview page Astra animates with.
// Model space: metres, y up, z towards us, the player stands on the side of -x. All turns are in degrees. Nothing here needs three.js itself: pass it in as T.
//   x, y     the whole machine, arm and hand, moves along the road / up (y below 0: it squats)
//   lean     the hand tips over its wrist: + towards the player (93 = flat on the road), - drawn back
//   turn     the hand turns about its upright axis: + palm towards the player
//   nod      the hand tips towards us (+) or away (-)
//   sink     the hand alone moves up or down in its wrist
//   f        five fingers from the player's side to the far side, each {curl, tip, side, nip}: curl = whole finger bends towards us, tip = its second half bends more,
//            side = the finger swings sideways, + towards the player, nip = shears 0 open .. 1 closed
//   petals   0 shut over the seed .. 1 open
//   spin     how far the two wrist gears have turned
export const HAND_AT = [3.62, 1.52, -2.05], HAND_SIZE = 0.9, FAN = [-1.47, -0.72, -0.21, 0.32, 0.80];
const SHEAR = [[0.706, -0.237, 0.667], [0.517, -0.508, 0.689], [0.334, -0.699, 0.633], [-0.42, -0.596, 0.684], [-0.5, -0.479, 0.722]], NIP = 0.24, D = Math.PI / 180;
export const rest = () => ({x: 0, y: 0, lean: -3, turn: 0, nod: 0, sink: 0, petals: 0, spin: 0, f: FAN.map(() => ({curl: 30, tip: 33, side: 0, nip: 0.7}))});
/* ---------- clips: {name: [{phase, len, keys: [{t, ease, ...controls}]}]} ----------
   t runs 0..1 inside a phase, len is in seconds. A key names only the controls it changes; f may be a list of five or one object for all five.
   ease says how it comes INTO the key: 'in' | 'out' | 'both' | 'line' | 'hit' (hangs, then snaps). */
const EASE = {line: t => t, in: t => t * t * t, out: t => 1 - (1 - t) ** 3, both: t => t * t * (3 - 2 * t), hit: t => t ** 6};
const EACH = ['curl', 'tip', 'side', 'nip'], ONE = ['x', 'y', 'lean', 'turn', 'nod', 'sink', 'petals', 'spin'];
const value = (key, name, i) => i === undefined ? key[name] : Array.isArray(key.f) ? key.f[i]?.[name] : key.f?.[name];
// The controls at time t (0..1) of phase n of a clip. Before the first key that names a control it comes from the end of the phase before.
export function sample(clip, n, t, from = rest(), o = rest()) {
  const get = (name, i, start) => { let v = start; for (let k = 0; k <= n; k++) { let t0 = 0, v0 = v; const at = k < n ? 1 : t; for (const key of clip[k].keys) { const to = value(key, name, i); if (to === undefined) continue; if (key.t <= at) { v0 = to; t0 = key.t; continue; } const u = (at - t0) / Math.max(1e-4, key.t - t0); v0 += (to - v0) * (EASE[key.ease] || EASE.both)(u); break; } v = v0; } return v; };
  for (const name of ONE) o[name] = get(name, undefined, from[name]); for (let i = 0; i < 5; i++) { for (const name of EACH) o.f[i][name] = get(name, i, from.f[i][name]); } return o;
}
export function blend(a, b, k) { const o = {f: []}; for (const n of ONE) o[n] = a[n] + (b[n] - a[n]) * k; for (let i = 0; i < 5; i++) { o.f[i] = {}; for (const n of EACH) o.f[i][n] = a.f[i][n] + (b.f[i][n] - a.f[i][n]) * k; } return o; }
/* ---------- controls -> joints. H and A: {root, J: {joint name: Object3D}} of aurora/hand.glb and aurora/arm.glb; feet: resting place of the petals ---------- */
export function rig(T, H, A) {
  const q = new T.Quaternion(), ax = new T.Vector3(), Z = new T.Vector3(0, 0, 1), sh = SHEAR.map(v => new T.Vector3(...v).normalize()), feet = {petalL: H.J.petalL.position.clone(), petalR: H.J.petalR.position.clone()}; H.root.scale.setScalar(HAND_SIZE);
  const petals = [['petalL', 1], ['petalR', -1]];
  return C => {
    H.root.position.set(HAND_AT[0] + C.x, HAND_AT[1] + C.y + C.sink, HAND_AT[2]); H.root.rotation.set(C.nod * D, C.turn * D, C.lean * D); A.root.position.set(C.x, C.y, -0.55);
    FAN.forEach((a, i) => { const f = C.f[i], J = H.J; ax.set(Math.cos(a), -Math.sin(a), 0); J[`f${i}a`].quaternion.setFromAxisAngle(ax, f.curl * D).premultiply(q.setFromAxisAngle(Z, f.side * D)); J[`f${i}b`].quaternion.setFromAxisAngle(ax, f.tip * D); J[`f${i}c`].quaternion.setFromAxisAngle(sh[i], NIP * f.nip); J[`f${i}d`].quaternion.setFromAxisAngle(sh[i], -NIP * f.nip); });
    const shut = 1 - C.petals; for (const [n, d] of petals) { const r = feet[n], P = H.J[n]; P.position.set(r.x + d * (0.62 * shut - 3.16 * C.petals), r.y + .68*C.petals, r.z + 0.5 * shut); P.rotation.set(0, d * 0.25 * shut, d * (.84*C.petals - .5*shut)); P.scale.x = 1 + 0.35 * shut; }
    A.J.gearB.rotation.z = -C.spin * 1.2; A.J.gearS.rotation.z = C.spin * 1.6 + 0.02;
  };
}
