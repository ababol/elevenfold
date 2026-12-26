// The animals of the garden, moved by their joints: stand, graze, look up, walk, run, fall. Made like view/foes.js: pose() says where the joints should be, ease brings them there,
// and the hoofs are placed on the ground with the legs worked out from them, so nothing slides: s.run must be metres walked.
//   const a = animal('deer'); scene.add(a.root); each picture: a.update(dt, {mode: 'graze', run: 0}); a.lit(camera, renderer, position, light)
//   modes: stand, graze, alert, walk, run, fall. The root stays at y = 0 and turns with rotation.y; jumps and the fall are inside the pose.
import * as T from 'three';
import {figure, M} from './models.js';
import {flat} from './flat.js';
const {PI, sin, cos, min, max, abs, floor} = Math, TAU = PI * 2, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), mix = (a, b, t) => a + (b - a) * t, soft = t => { t = clamp(t); return t * t * (3 - 2 * t); }, frac = v => v - floor(v);
/** metres one full cycle of the feet covers, and the speed (metres a second) at which each gait looks right */
export const GAIT = {deer: {walk: 1.15, run: 3.3, walks: .9, runs: 6.5}, hare: {walk: .42, run: 1.5, walks: .55, runs: 4.6}};
// where the soles stand at rest: front and back, metres
const FOOT = {deer: {F: [.115, .37], B: [.11, -.46]}, hare: {F: [.05, .15], B: [.077, -.05]}};
const V = () => new T.Vector3(), Q = () => new T.Quaternion(), v0 = V(), v1 = V(), v2 = V(), n0 = V(), n1 = V(), pole = V(), kneeAt = V(), a0 = V(), a1 = V(), c0 = V(), q0 = Q(), qRoot = Q(), qA = Q(), qB = Q(), qF = Q(), m0 = new T.Matrix4(), m1 = new T.Matrix4(), eu = new T.Euler(), aim = V(), tip = V();
const spot = (f, name) => f.spots?.[name] || ((f.spots ||= {})[name] = new T.Vector3(...f.joints.find(j => j.name === name).world)), turn = (q, r) => r ? q.setFromEuler(eu.set(r[0], r[1], r[2])) : q.identity(), put = (g, name, q) => { eu.setFromQuaternion(q); g[name] = [eu.x, eu.y, eu.z]; }, frame = (m, a, n) => m.makeBasis(a, n, c0.crossVectors(a, n));
function limb(f, g, a, b, rest, goal) {
  const A = spot(f, a), B = spot(f, b), la = A.distanceTo(B), lb = B.distanceTo(rest);
  v0.subVectors(rest, A).normalize(); pole.subVectors(B, A); pole.addScaledVector(v0, -pole.dot(v0)).normalize(); n0.crossVectors(v0, pole).normalize();
  v1.subVectors(goal, A); const d = clamp(v1.length(), abs(la - lb) + .01, (la + lb) * .9995); v1.normalize(); q0.setFromUnitVectors(v0, v1); pole.applyQuaternion(q0); n1.copy(n0).applyQuaternion(q0);
  const x = (la * la - lb * lb + d * d) / (2 * d), h = Math.sqrt(max(0, la * la - x * x)); kneeAt.copy(v1).multiplyScalar(x).addScaledVector(pole, h);
  a0.subVectors(B, A).normalize(); a1.copy(kneeAt).normalize(); frame(m0, a0, n0).transpose(); qA.setFromRotationMatrix(frame(m1, a1, n1).multiply(m0));
  a0.subVectors(rest, B).normalize(); a1.copy(v1).multiplyScalar(d).sub(kneeAt).normalize(); frame(m0, a0, n0).transpose(); qB.setFromRotationMatrix(frame(m1, a1, n1).multiply(m0));
  put(g, a, qA); qF.copy(qB); put(g, b, qB.premultiply(q0.copy(qA).invert()));
}
// one leg: its sole stands at rest + (y, z); pitch turns the last part (hoof, cannon) about the sole: + = heel up
function leg(f, g, which, side, y, z, pitch) {
  const e = side === 'L' ? 1 : -1, R = FOOT[f.kind][which], a = 'leg' + which + side, b = 'shin' + which + side, foot = 'foot' + which + side, B = spot(f, 'body'), mv = g['@body'] || [0, 0, 0], F = spot(f, foot); turn(qRoot, g.body).invert(); v2.set(F.x - R[0] * e, F.y, F.z - R[1]);
  const c = cos(pitch), s = sin(pitch); aim.set(R[0] * e, y, R[1] + z).add(v2.set(v2.x, v2.y * c - v2.z * s, v2.y * s + v2.z * c)); tip.copy(F); aim.sub(B); aim.x -= mv[0]; aim.y -= mv[1]; aim.z -= mv[2]; aim.applyQuaternion(qRoot).add(B); limb(f, g, a, b, tip, aim); turn(qB, [pitch, 0, 0]).premultiply(qRoot).premultiply(qF.invert()); put(g, foot, qB);
}
// a foot in its step: z from + to - while it stands (at the speed of the ground), then forward through the air
const OUT = {y: 0, z: 0, t: 0, down: true};
function step(phase, duty, stride) { const p = frac(phase); if (p < duty) { OUT.z = (.5 - p / duty) * duty * stride; OUT.y = 0; OUT.t = 0; OUT.down = true; } else { const t = (p - duty) / (1 - duty), e = t * t * (3 - 2 * t); OUT.z = (e - .5) * duty * stride; OUT.y = sin(PI * t); OUT.t = t; OUT.down = false; } return OUT; }
const LEGS = [['B', 'L'], ['F', 'L'], ['B', 'R'], ['F', 'R']];
const POSE = {
  deer(g, s, f) {
    const br = sin(s.time * 1.5), m = s.mode, ear = (n, k) => max(0, sin(s.time * .9 + n) * 4 - 3.2) * k; // an ear that turns now and then
    g.earL = [0, .5 * ear(0, 1), 0]; g.earR = [0, -.5 * ear(2.4, 1), 0]; g.tail = [.05 * br, .5 * ear(4, 1) * sin(s.time * 22), 0]; g['@body'] = [0, .004 * br, 0]; g.body = [0, 0, 0]; g.neck = [.02 * br, 0, 0]; g.head = [-.02 * br, 0, 0]; const put4 = fn => { for (const [w, e] of LEGS) { const [y, z, p] = fn(w, e); leg(f, g, w, e, y, z, p); } };
    if (m === 'graze') { const c = sin(s.time * 5.5), look = sin(s.time * .45) * .16; g['@body'] = [0, -.035, .02]; g.body = [.10, 0, 0]; g.neck = [1.92 + .02 * sin(s.time * .8), look, 0]; g.head = [-.62 + .035 * c, look * .5, 0]; g.earL = [-.2, .25 + .4 * ear(0, 1), 0]; g.earR = [-.2, -.25 - .4 * ear(2, 1), 0]; put4((w, e) => w === 'F' ? [0, e === 'L' ? .15 : -.05, 0] : [0, e === 'L' ? -.03 : .04, 0]); g.slow = 3.2; return; }
    if (m === 'alert') { g['@body'] = [0, .012, 0]; g.neck = [-.16, .1 * sin(s.time * .7), 0]; g.head = [.1, .35 * sin(s.time * .7), 0]; g.earL = [.15, .25, .1]; g.earR = [.15, -.25, -.1]; g.tail = [-.7, 0, 0]; put4(() => [0, 0, 0]); g.slow = 12; return; }
    if (m === 'walk') { const a = s.run / GAIT.deer.walk, w = a * TAU; g['@body'] = [0, -.018 + .012 * sin(w * 2), 0]; g.body = [.012 * sin(w * 2 + .8), .02 * sin(w), .02 * sin(w)]; g.neck = [.16 + .05 * sin(w * 2 + 1.2), 0, 0]; g.head = [-.10 - .04 * sin(w * 2 + 1.5), 0, 0]; const P = {BL: 0, FL: .75, BR: .5, FR: .25}; put4((w2, e) => { const o = step(a + P[w2 + e], .62, GAIT.deer.walk); return [o.y * .085, o.z, o.down ? 0 : (w2 === 'F' ? .75 : .42) * sin(PI * min(1, o.t * 1.15))]; }); return; }
    if (m === 'run') { // a bounding gallop: hind legs push nearly together, all four gathered under the body in the air
      const a = s.run / GAIT.deer.run, w = a * TAU; g['@body'] = [0, .05 + .11 * sin(w - 1.1), 0]; g.body = [.13 * sin(w + .55), 0, .02 * sin(w)]; g.neck = [.34 - .16 * sin(w + .4), 0, 0]; g.head = [-.26 + .08 * sin(w + .4), 0, 0]; g.earL = [-.5, .1, 0]; g.earR = [-.5, -.1, 0]; g.tail = [-1.2 + .15 * sin(w * 2), 0, 0];
      const P = {BL: 0, BR: .93, FL: .52, FR: .43}; put4((w2, e) => { const o = step(a + P[w2 + e], .27, GAIT.deer.run), u = sin(PI * o.t); return [o.down ? 0 : (w2 === 'F' ? .30 : .26) * u ** .8, o.z * .95 + (w2 === 'F' ? .05 : .06), o.down ? 0 : (w2 === 'F' ? 1.25 : .75) * u]; }); g.slow = 26; return; }
    if (m === 'fall') { const u = soft(s.t / .55), v = soft((s.t - .1) / .6), d = Math.exp(-max(0, s.t - .5) * 5) * sin(max(0, s.t - .5) * 16) * .05; g['@body'] = [.18 * u, mix(0, -.705, u * u) + abs(d), 0]; g.body = [0, 0, -1.48 * u]; g.neck = [.75 * v, 0, .16 * v]; g.head = [.3 * v, 0, .20 * v]; g.tail = [.2, 0, 0]; g.earL = [-.3 * v, 0, 0]; g.earR = [-.3 * v, 0, 0];
      for (const [e, k] of [['L', 1], ['R', -1]]) { g['legF' + e] = [-.35 * u + .12 * k * u, 0, .03 * u]; g['shinF' + e] = [.75 * u, 0, 0]; g['footF' + e] = [.55 * u, 0, 0]; g['legB' + e] = [.22 * u + .1 * k * u, 0, 0]; g['shinB' + e] = [.25 * u, 0, 0]; g['footB' + e] = [-.12 * u, 0, 0]; } g.slow = 30; return; }
    put4(() => [0, 0, 0]);
  },
  hare(g, s, f) {
    const br = sin(s.time * 3.1), m = s.mode, put4 = fn => { for (const [w, e] of LEGS) { const [y, z, p] = fn(w, e); leg(f, g, w, e, y, z, p); } }, tw = max(0, sin(s.time * 1.1) * 4 - 3.1); g['@body'] = [0, .0025 * br, 0]; g.body = [0, 0, 0]; g.neck = [0, 0, 0]; g.head = [.015 * sin(s.time * 11) * (sin(s.time * .8) > 0 ? 1 : 0), 0, 0]; g.earL = [0, .35 * tw, 0]; g.earR = [0, -.1 * tw, 0]; g.tail = [0, 0, 0];
    if (m === 'graze') { g['@body'] = [0, -.02, .01]; g.body = [.12, 0, 0]; g.neck = [.95, .12 * sin(s.time * .6), 0]; g.head = [-.25 + .05 * sin(s.time * 9), 0, 0]; g.earL = [-.55, .1 + .3 * tw, 0]; g.earR = [-.55, -.1, 0]; put4((w) => [0, w === 'F' ? .02 : 0, 0]); g.slow = 5; return; }
    if (m === 'alert') { // up on its hind legs, both ears high
      g['@body'] = [0, .075, -.035]; g.body = [-.95, 0, 0]; g.neck = [.42, 0, 0]; g.head = [.42, .3 * sin(s.time * .9), 0]; g.earL = [.12, .2, 0]; g.earR = [.12, -.2, 0]; for (const e of ['L', 'R']) { leg(f, g, 'B', e, 0, 0, 0); g['legF' + e] = [.35, 0, 0]; g['shinF' + e] = [-.5, 0, 0]; g['footF' + e] = [.8, 0, 0]; } g.slow = 11; return; }
    if (m === 'walk' || m === 'run') { const run = m === 'run', L = GAIT.hare[m], a = s.run / L, w = a * TAU, h = run ? .13 : .05; // hops: both hind feet push, the front ones land one after the other
      g['@body'] = [0, h * (.55 + .75 * sin(w - 1.0)), 0]; g.body = [(run ? .36 : .20) * sin(w + .6), 0, 0]; g.neck = [-(run ? .20 : .12) * sin(w + .5) + (run ? .12 : 0), 0, 0]; g.head = [-(run ? .10 : .06) * sin(w + .5), 0, 0]; const back = run ? -1.05 : -.25; g.earL = [back + .12 * sin(w + .2), 0, 0]; g.earR = [back + .12 * sin(w), 0, 0];
      const P = {BL: 0, BR: .97, FL: .55, FR: .47}; put4((w2, e) => { const o = step(a + P[w2 + e], run ? .25 : .36, L), u = sin(PI * o.t); return [o.down ? 0 : (w2 === 'F' ? .55 : .75) * h * u ** .8, o.z * .9 + (w2 === 'F' ? 0 : .03), w2 === 'F' ? (o.down ? 0 : .9 * u) : o.down ? .5 * soft((frac(a + P[w2 + e]) / (run ? .25 : .36) - .5) * 2) : 1.0 * u]; }); g.slow = 30; return; }
    if (m === 'fall') { const u = soft(s.t / .35), v = soft((s.t - .05) / .4); g['@body'] = [.05 * u, mix(0, -.085, u * u), 0]; g.body = [0, 0, -1.5 * u]; g.neck = [.2 * v, 0, -.1 * v]; g.head = [.15 * v, 0, -.12 * v]; g.earL = [-.7 * v, 0, 0]; g.earR = [-.9 * v, 0, 0]; for (const e of ['L', 'R']) { g['legF' + e] = [.2 * u, 0, 0]; g['shinF' + e] = [.1 * u, 0, 0]; g['footF' + e] = [.5 * u, 0, 0]; g['legB' + e] = [.35 * u, 0, 0]; g['shinB' + e] = [.35 * u, 0, 0]; g['footB' + e] = [.5 * u, 0, 0]; } g.slow = 34; return; }
    put4(() => [0, 0, 0]);
  }};
export function animal(kind, name = kind) {
  const f = flat(figure(name), M[name].solid); f.kind = kind; let time = Math.random() * 9, mode = '', t = 0; const g = {}, s = {};
  return {root: f.root, f, kind, get time() { return time; }, set time(v) { time = v; }, black(on) { f.flash.set(.02, .03, .05, on ? 1 : 0); },
    /** o: mode, run (metres walked so far). snap = go straight to the pose */
    update(dt, o, snap) { time += dt; if (o.mode !== mode) { mode = o.mode; t = 0; } else t += dt; for (const k in g) delete g[k]; Object.assign(s, {time, run: 0, t}, o); if (o.t !== undefined) s.t = o.t; POSE[kind](g, s, f); const k = snap ? 1 : 1 - Math.exp(-dt * (g.slow || 14));
      for (const j of f.joints) { const b = f.J[j.name], r = g[j.name], p = g['@' + j.name]; b.rotation.x += ((r ? r[0] : 0) - b.rotation.x) * k; b.rotation.y += ((r ? r[1] : 0) - b.rotation.y) * k; b.rotation.z += ((r ? r[2] : 0) - b.rotation.z) * k; b.position.x += (j.at[0] + (p ? p[0] : 0) - b.position.x) * k; b.position.y += (j.at[1] + (p ? p[1] : 0) - b.position.y) * k; b.position.z += (j.at[2] + (p ? p[2] : 0) - b.position.z) * k; } },
    lit: (c, r, p, l) => f.lit(c, r, p, l, kind === 'deer' ? 1.5 : .5)};
}
