// The maths for riders and crews: legs that stand on the ground, hands that hold things. Used by motion.js through the helpers H and R (see units.js and the brief). Do not change.
import * as T from 'three';
const {PI, sin, cos, min, max, abs, floor} = Math, TAU = PI * 2, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), mix = (a, b, t) => a + (b - a) * t, soft = t => { t = clamp(t); return t * t * (3 - 2 * t); }, frac = v => v - floor(v);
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
  const e = side === 'L' ? 1 : -1, R = [f.soles[which][0], f.soles[which][2]], a = 'leg' + which + side, b = 'shin' + which + side, foot = 'foot' + which + side, B = spot(f, 'body'), mv = g['@body'] || [0, 0, 0], F = spot(f, foot); turn(qRoot, g.body).invert(); v2.set(F.x - R[0] * e, F.y, F.z - R[1]);
  const c = cos(pitch), s = sin(pitch); aim.set(R[0] * e, y, R[1] + z).add(v2.set(v2.x, v2.y * c - v2.z * s, v2.y * s + v2.z * c)); tip.copy(F); aim.sub(B); aim.x -= mv[0]; aim.y -= mv[1]; aim.z -= mv[2]; aim.applyQuaternion(qRoot).add(B); limb(f, g, a, b, tip, aim); turn(qB, [pitch, 0, 0]).premultiply(qRoot).premultiply(qF.invert()); put(g, foot, qB);
}
// a foot in its step: z from + to - while it stands (at the speed of the ground), then forward through the air
const OUT = {y: 0, z: 0, t: 0, down: true};
function step(phase, duty, stride) { const p = frac(phase); if (p < duty) { OUT.z = (.5 - p / duty) * duty * stride; OUT.y = 0; OUT.t = 0; OUT.down = true; } else { const t = (p - duty) / (1 - duty), e = t * t * (3 - 2 * t); OUT.z = (e - .5) * duty * stride; OUT.y = sin(PI * t); OUT.t = t; OUT.down = false; } return OUT; }

/** H, the horse's helper. H.leg(g, 'F' or 'B', 'L' or 'R', y, z, pitch): puts that hoof at its rest place + (y up, z forward), pitch (radians) turns the cannon and hoof about the sole, + = heel up. Set g.body and g['@body'] BEFORE the legs.
 *  H.step(phase, duty, stride): one hoof in its gait: z from + to - while it stands (exactly at the speed of the ground), then forward through the air. Gives {y 0..1, z metres, t 0..1 in the air, down} */
export function horseHelp(f, soles) { f.soles = soles; return {leg: (g, w, e, y, z, pitch = 0) => leg(f, g, w, e, y, z, pitch), step: (p, d, s) => ({...step(p, d, s)}), all: (g, fn) => { for (const w of 'FB') for (const e of 'LR') { const [y, z, p] = fn(w, e); leg(f, g, w, e, y, z, p); } }, rest: n => [...f.joints.find(j => j.name === n).world]}; }

/** R, the helper for a person. unit = the group everything stands in (its metres are the metres of the model file), thing = the horse or catapult figure, person = newPerson(...), rest = {joint: [x, y, z]} */
export function handHelp(unit, thing, person, rest) {
  const J = person.J, P = new T.Vector3(), S = new T.Vector3(), H = new T.Vector3(), E = new T.Vector3(), U = new T.Vector3(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), o = {};
  for (const e of ['L', 'R']) { const hand = e === 'L' ? 'nock' : 'tool', a = new T.Vector3(...rest['fore' + e]), b = new T.Vector3(...rest[hand]); o[e] = {hand, l1: a.length(), l2: b.length(), d1: a.clone().normalize(), d2: b.clone().normalize()}; }
  const world = (j) => thing.joints.find(q => q.name === j).world;
  const R = {
    /** where a point of the model (its place at rest, in the metres of the model file) is NOW, when it is fixed to `joint` */
    at(joint, p) { const w = world(joint); thing.J[joint].updateWorldMatrix(true, false); P.set(p[0] - w[0], p[1] - w[1], p[2] - w[2]); thing.J[joint].localToWorld(P); unit.worldToLocal(P); return [P.x, P.y, P.z]; },
    /** the hand ('L' or 'R') goes to a point (metres of the model). out = the way the elbow points, in the PERSON's own directions (x = their left, y up, z forward). Set the chest BEFORE this. too far = the arm just stretches towards it */
    reach(e, p, out = [e === 'L' ? .6 : -.6, -.7, -.3], k = 1) {
      const a = J['arm' + e], f = J['fore' + e], q = o[e]; person.root.updateMatrixWorld(true); a.getWorldPosition(S); H.set(...p); unit.localToWorld(H); U.copy(H).sub(S); const far = clamp(U.length(), abs(q.l1 - q.l2) + .02, (q.l1 + q.l2) * .998); U.normalize(); H.copy(S).addScaledVector(U, far); const x = (q.l1 ** 2 - q.l2 ** 2 + far * far) / (2 * far), h = Math.sqrt(max(0, q.l1 ** 2 - x * x));
      E.set(...out).applyQuaternion(person.root.getWorldQuaternion(q1)); E.addScaledVector(U, -E.dot(U)).normalize().multiplyScalar(h).addScaledVector(U, x).add(S); // the elbow
      a.parent.getWorldQuaternion(q1).invert(); U.copy(E).sub(S).normalize().applyQuaternion(q1); q2.setFromUnitVectors(q.d1, U); k < 1 ? a.quaternion.slerp(q2, k) : a.quaternion.copy(q2); a.updateMatrixWorld(true);
      f.parent.getWorldQuaternion(q1).invert(); U.copy(H).sub(E).normalize().applyQuaternion(q1); q2.setFromUnitVectors(q.d2, U); k < 1 ? f.quaternion.slerp(q2, k) : f.quaternion.copy(q2); f.updateMatrixWorld(true);
    },
    /** what the right hand holds (joint tool, modelled along +z) points in this direction (metres of the model); roll turns it about its own length. Call it AFTER the arm is set */
    point(d, roll = 0) { person.root.updateMatrixWorld(true); const m = new T.Matrix4(), z = new T.Vector3(...d).normalize(), y = new T.Vector3(0, 1, 0); if (abs(z.y) > .98) y.set(0, 0, -Math.sign(z.y)); const x = y.clone().cross(z).normalize(); y.crossVectors(z, x); m.makeBasis(x, y, z); q2.setFromRotationMatrix(m).multiply(q1.setFromAxisAngle(new T.Vector3(0, 0, 1), roll)); unit.getWorldQuaternion(q1); q2.premultiply(q1); J.tool.parent.getWorldQuaternion(q1).invert(); J.tool.quaternion.copy(q2.premultiply(q1)); },
    /** where the hand is now, in metres of the model */
    hand(e) { person.root.updateMatrixWorld(true); J[o[e].hand].getWorldPosition(P); unit.worldToLocal(P); return [P.x, P.y, P.z]; },
    /** the person stands (or sits) here: soles at (x, y, z), looking along yaw (0 = +z, PI / 2 = +x). Crews only: a rider always sits on the joint `seat` */
    stand(x, z, yaw = 0, y = 0) { person.root.position.set(x, y, z); person.root.rotation.set(0, yaw, 0); },
  }; return R;
}
export {clamp, mix, soft, frac};
