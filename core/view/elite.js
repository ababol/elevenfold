// The elite of the red moon, by Astra: a level's own models/elite.glb (with the thing it throws inside) and view/elite-moves.js (its movements and the effect of its big attack, both only functions of time).
//   const make = await loadElite();         once, while the level loads its late models
//   const e = make();                       one of them for each elite that is alive. e.root and e.fx.root go into the scene; it looks along +z
//   each picture: e.root stands in its place, then
//     e.update(dt, {clip: 'walk', t: seconds since the clip began, run: metres walked})      clips: idle walk hurt arrive strike special dazed fall; e.clips[clip].time, e.hits = {strike, special, drop}
//     e.fx.root stands on the road where the big attack began (y = height of the road, z = 0) and is turned the way the elite faces; e.fx.draw(m.at, m.spots, z => height of the road there against that place)
//     e.lit(camera, renderer, light)      e.lod(0..2), e.warn(k), e.flash(k)
import * as T from 'three';
import * as MM from './models.js';
import {flat, prepare} from './flat.js';
export const RED = '#ff3b2f', RED_L = '#ffb09a';
const NAME = 'elite', SHOT = 'elite-shot';
const {PI, sin, cos, min, max, abs, floor} = Math, TAU = PI * 2, V = () => new T.Vector3(), Q = () => new T.Quaternion();
const clamp = (v, a = 0, b = 1) => min(b, max(a, v)), soft = t => { t = clamp(t); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t, frac = v => v - floor(v);
const UP = V(), tip = V(), aim = V(), A = V(), B = V(), C = V(), U = V(), pole = V(), rest = V(), knee = V(), n0 = V(), n1 = V(), d0 = V(), d1 = V(), c = V(), qP = Q(), q1 = Q(), q2 = Q(), q3 = Q(), eu = new T.Euler(), m0 = new T.Matrix4(), m1 = new T.Matrix4(), at = V(), atQ = Q();
const frame = (m, a, n) => m.makeBasis(a, n, c.crossVectors(a, n));

/** H: legs that stand on the ground, for motion.js. All places are metres of the model file, seen from its origin. */
function helper(f) {
  const J = f.J, home = {}; for (const j of f.joints) home[j.name] = new T.Vector3(...j.world);
  const where = name => { let b = J[name]; at.set(0, 0, 0); atQ.identity(); for (; b && b.isBone; b = b.parent) { at.multiply(b.scale).applyQuaternion(b.quaternion).add(b.position); atQ.premultiply(b.quaternion); } return at; };
  const H = {
    /** where the joint is NOW, and where a point fixed to it (its place at rest) is now */
    now(joint, p) { if (!p) return where(joint).toArray(); const b = J[joint]; let q = b; U.set(...p).sub(home[joint]); for (; q && q.isBone; q = q.parent) U.multiply(q.scale).applyQuaternion(q.quaternion).add(q.position); return U.toArray(); },
    rest: joint => home[joint].toArray(),
    /** Two parts (hip and knee, or shoulder and elbow) so that the end comes to `goal`. end = the place of that end at rest (the sole, a claw tip); goal = where it has to be now. Bends the way it is bent at rest; a leg that is straight at rest needs way = the direction of the knee.
     *  Set everything ABOVE the hip first (body, @position). foot = the joint of the foot: then `end` is a point of the sole and the foot keeps its own slope `pitch` (radians, + = toes down, heel up) and `yaw` on the ground. */
    limb(hip, kneeJ, end, goal, {foot, pitch = 0, yaw = 0, way = [0, 0, 1]} = {}) {
      const h = J[hip], k = J[kneeJ]; h.quaternion.identity(); k.quaternion.identity(); tip.set(...end); aim.set(...goal);
      if (foot) { q3.setFromEuler(eu.set(pitch, yaw, 0, 'YXZ')); aim.add(U.copy(home[foot]).sub(tip).applyQuaternion(q3)); tip.copy(home[foot]); }
      A.copy(where(hip)); qP.copy(atQ); const l1 = home[hip].distanceTo(home[kneeJ]), l2 = home[kneeJ].distanceTo(tip);
      d0.subVectors(tip, home[hip]).normalize(); rest.subVectors(home[kneeJ], home[hip]); rest.addScaledVector(d0, -rest.dot(d0)); if (rest.length() < .02) { rest.set(...way); rest.addScaledVector(d0, -rest.dot(d0)); } rest.normalize(); n0.crossVectors(d0, rest).normalize();
      U.subVectors(aim, A); const far = clamp(U.length(), abs(l1 - l2) + .01, (l1 + l2) * .9995); U.normalize(); pole.copy(rest).applyQuaternion(qP); pole.addScaledVector(U, -pole.dot(U)); if (pole.lengthSq() < 1e-6) pole.set(0, 0, 1); pole.normalize(); n1.crossVectors(U, pole).normalize();
      const x = (l1 * l1 - l2 * l2 + far * far) / (2 * far), up = Math.sqrt(max(0, l1 * l1 - x * x)); knee.copy(U).multiplyScalar(x).addScaledVector(pole, up);
      d0.subVectors(home[kneeJ], home[hip]).normalize(); frame(m0, d0, n0).transpose(); d1.copy(knee).normalize(); q1.setFromRotationMatrix(frame(m1, d1, n1).multiply(m0));
      d0.subVectors(tip, home[kneeJ]).normalize(); frame(m0, d0, n0).transpose(); d1.copy(U).multiplyScalar(far).sub(knee).normalize(); q2.setFromRotationMatrix(frame(m1, d1, n1).multiply(m0));
      h.quaternion.copy(qP).invert().multiply(q1); k.quaternion.copy(q1).invert().multiply(q2); if (foot) { q3.setFromEuler(eu.set(pitch, yaw, 0, 'YXZ')); J[foot].quaternion.copy(q2).invert().multiply(q3); } eu.order = 'XYZ';
    },
    /** One foot in its step. phase = metres walked / stride + the offset of this foot; duty = share of the cycle it stands (.5 to .75 walking, .3 running). Gives z (metres to add to its rest place; while it stands it moves exactly with the ground), y 0..1 (times the height you want), t 0..1 through the air, down */
    step(phase, duty, stride) { const p = frac(phase); if (p < duty) return {z: (.5 - p / duty) * duty * stride, y: 0, t: 0, down: true}; const t = (p - duty) / (1 - duty), e = t * t * (3 - 2 * t); return {z: (e - .5) * duty * stride, y: sin(PI * t), t, down: false}; },
    soft, mix, clamp, frac,
    /** 0 before a, 1 after b, soft in between */ ramp: (t, a, b) => soft((t - a) / (b - a)),
    /** a hit that rings out: 1 at t = 0, swinging, dying away */ ring: (t, rate = 22, fade = 6) => t < 0 ? 0 : Math.exp(-t * fade) * cos(t * rate),
  }; return H;
}
/* ---------- for the effect of its big attack: small helpers without randomness and without memory, everything is set again for each picture ----------
   Coordinates inside: x = to the player's camera (+) or away (-), y = up from the road, z = along the road in the direction the elite faces. Origin: the road where the attack began. */
const D = new T.Object3D(), TINT = new T.Color(), HIDE = new T.Matrix4().makeScale(0, 0, 0);
function makeKit(rule) { const live = [];
  const kit = {rule,
    /** always the same "random" number 0..1 for number i (and a second number j) */ rand: (i, j = 0) => { const v = Math.sin(i * 127.1 + j * 311.7 + 17.3) * 43758.5453; return v - Math.floor(v); },
    clamp: (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix: (a, b, k) => a + (b - a) * k, /** soft 0 to 1 while t goes from a to b */ ramp: (t, a, b) => { const v = Math.min(1, Math.max(0, (t - a) / (b - a))); return v * v * (3 - 2 * v); },
    /** colour that shines by itself, without light and line. alpha < 1 = see-through; add = light on light (use little: it vanishes by day) */
    paint: (color, {alpha = 1, add = false, both = true} = {}) => new T.MeshBasicMaterial({color, transparent: alpha < 1 || add, opacity: alpha, depthWrite: alpha >= 1 && !add, side: both ? T.DoubleSide : T.FrontSide, blending: add ? T.AdditiveBlending : T.NormalBlending, toneMapped: false}),
    /** up to n copies of one small shape in ONE draw call: sparks, leaves, petals, pages, dust. In draw: m.start(); m.put([x, y, z], {size: 1 or [x, y, z], turn: [x, y, z], color}) for each one seen now; m.end() */
    many(geometry, material, n) { const m = new T.InstancedMesh(geometry, material, n); m.frustumCulled = false; let i = 0; for (let k = 0; k < n; k++) { m.setMatrixAt(k, HIDE); m.setColorAt(k, TINT.set('#fff')); }
      m.start = () => { i = 0; }; m.put = (at, {size = 1, turn, color} = {}) => { if (i >= n) return; D.position.set(...at); D.rotation.set(...(turn || [0, 0, 0])); Array.isArray(size) ? D.scale.set(...size) : D.scale.setScalar(Math.max(1e-4, size)); D.updateMatrix(); m.setMatrixAt(i, D.matrix); if (color) m.setColorAt(i, TINT.set(color)); i++; }; m.end = () => { m.count = i; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }; return m; },
    /** one more copy of the thing it throws (second model in models/elite.glb) with all its joints, lit and drawn like the monsters: {root, J, rest(), lod(0..2), flash: {x, y, z, w}}. It looks along +z. root.visible = false hides it. flash.set(r, g, b, k) paints it in one plain colour (k = how much): good for ghosts and glowing things */
    copy() { const f = flat(MM.figure(SHOT), MM.M[SHOT].solid); f.edge.value = .9; f.rest = () => { for (const j of f.joints) { const b = f.J[j.name]; b.position.set(...j.at); b.quaternion.identity(); b.scale.setScalar(1); } }; live.push(f); return f; }};
  return {kit, lit(camera, renderer, light) { for (const f of live) if (f.root.visible) f.lit(camera, renderer, f.root.getWorldPosition(new T.Vector3()).setY(1.4 + f.root.getWorldPosition(new T.Vector3()).y), light, 2); }}; }
const at0 = V(), inv = new T.Matrix4(), LATE = .4; // an effect is drawn until so long after the rule's `until`
function attack(effect, rule, e) {
  const k = makeKit(rule), fx = effect(T, k.kit), root = fx.root, joint = j => { const b = e.J[j]; if (!b) throw Error('no joint ' + j); return b; }, here = m => at0.applyMatrix4(m).applyMatrix4(inv).toArray(); root.visible = false;
  const now = {/** where a joint of the elite is now, in the coordinates of the effect */ at: j => at0.setFromMatrixPosition(joint(j).matrixWorld).applyMatrix4(inv).toArray(),
    /** the same for a point fixed to the joint, given as its place at rest in the model file */ point: (j, p) => { const b = joint(j), w = e.f.joints.find(q => q.name === j).world; at0.set(p[0] - w[0], p[1] - w[1], p[2] - w[2]); return here(b.matrixWorld); }};
  return {root, lit: k.lit, draw(t, s, ground = () => 0) { root.visible = t >= 0 && t < rule.until + LATE; if (!root.visible) return; root.updateMatrixWorld(true); e.root.updateMatrixWorld(true); inv.copy(root.matrixWorld).invert(); fx.draw(t, {...s, ground}, now); }};
}
export async function loadElite(base = '', rule = BIG) { await MM.load([NAME], base); for (const n of [NAME, SHOT]) if (MM.M[n]) prepare(MM.M[n]); const M = await import('./elite-moves.js'); return () => one(M, rule); }
function one(M, rule) {
  const f = flat(MM.figure(NAME), MM.M[NAME].solid), root = new T.Group(), H = helper(f), bones = f.joints.map(j => f.J[j.name]); f.edge.value = .9; root.add(f.root); let time = 0, was = '', from = null, mixed = 1, fresh = true;
  const e = {root, f, clips: M.clips, hits: M.hits, size: M.size, get J() { return f.J; }, /** the next movement begins at once, not blended with the last */ rest() { fresh = true; }, warn(k) { f.hot.value = k; }, lod: n => f.lod(n),
    flash(k) { f.flash.set(1, 1, 1, k); },
    update(dt, o) {
      time += dt; const k = M.clips[o.clip], s = {run: 0, ...o, time: o.time ?? time, t: o.t ?? 0};
      if (o.clip !== was) { from = !fresh && was && !o.snap ? bones.map(b => [b.position.clone(), b.quaternion.clone()]) : null; mixed = from ? 0 : 1; was = o.clip; } mixed = o.snap ? 1 : min(1, mixed + dt / (k.blend ?? .15)); fresh = false;
      for (const j of f.joints) { const b = f.J[j.name]; b.position.set(...j.at); b.quaternion.identity(); b.scale.setScalar(1); }
      M.pose(f.J, o.clip, s.t, s, H);
      if (mixed < 1 && from) { const e = soft(mixed); bones.forEach((b, i) => { b.position.lerpVectors(from[i][0], b.position, e); b.quaternion.copy(q1.copy(from[i][1]).slerp(b.quaternion, e)); }); }
    },
    lit(camera, renderer, light) { if (root.visible) f.lit(camera, renderer, UP.copy(root.position).setY(root.position.y + 1.4), light, 3); if (e.fx.root.visible) e.fx.lit(camera, renderer, light); }};
  // Two big attacks (rule.also): each has its own effect, M.effect and M.effectAlso, and only one is seen at a time. e.fx.also says which
  const one = attack(M.effect, rule, e), two = rule.also && M.effectAlso && attack(M.effectAlso, rule.also, e); if (!two) { e.fx = one; return e; }
  const both = new T.Group(); both.visible = false; both.add(one.root, two.root);
  e.fx = {root: both, also: false, lit(...l) { (this.also ? two : one).lit(...l); }, draw(t, s, ground) { const [on, off] = this.also ? [two, one] : [one, two]; off.root.visible = false; both.visible = true; on.draw(t, s, ground); both.visible = on.root.visible; }}; return e;
}
