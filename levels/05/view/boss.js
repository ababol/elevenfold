// The Net Kraken, boss of level 5 (models by Astra: tide/kraken-head.glb and one straight arm, tide/kraken-arm.glb, that is bent here).
// The rules say where its eye is and what its arms do (boss.rise, boss.post, boss.slams); this file only shows it. It stands on its arms and rises when it looks for you.
import * as T from 'three';
import {prepareWake, doze, rope} from './waking.js';
import {motion, animate} from './kraken-motion.js';
import {X, Y, rnd, lerp, clamp01, smooth} from './kit.js';
import {figure, M} from './models.js';
import {convert} from './glb.js';
import {flat, prepare} from './flat.js';
const {sin, cos, PI, max, min, abs, exp} = Math, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), soft = t => smooth(0, 1, t);
export const LINKS = 15;
const LONG = 9; // bones in an arm, its length in metres
const quiet = motion();
const SIZE = 1.45; // of the head
const plainHead = () => { const g = new T.Group(), mat = (n, c) => Object.assign(new T.MeshStandardMaterial({color: c}), {name: n}), part = (n, geo, m, at = [0, 0, 0], p = g) => { const o = new T.Group(); o.name = n; o.position.set(...at); o.add(new T.Mesh(geo, m)); p.add(o); return o; }; const h = part('head', new T.SphereGeometry(2.2, 32, 24).scale(1, 1.25, 1).translate(0, 2.9, 0), mat('mantle', '#33284f')); part('eye', new T.TorusGeometry(1.25, 0.22, 10, 36).translate(0, 0, 0.1), mat('brass', '#3f8f5c'), [0, 2.9, 2.0], h); part('iris', new T.CircleGeometry(1.15, 32), mat('glow | eye', '#7dffa8'), [0, 2.9, 2.15], h); part('pupil', new T.CircleGeometry(0.42, 24).scale(0.5, 1.7, 1), mat('ink', '#06210f'), [0, 2.9, 2.2], h); return g; };
const plainArm = () => { const g = new T.Group(); g.add(new T.Mesh(new T.CylinderGeometry(0.06, 0.75, LONG, 14, 60).translate(0, LONG / 2, 0), Object.assign(new T.MeshStandardMaterial({color: '#d9482f'}), {name: 'coral'}))); return g; };
// The straight arm gets a row of bones; every point follows the two nearest ones.
export function rig(name = 'kraken-arm', LONG = 9) {
  const m = M[name]; if (m.bent) return; m.bent = true; m.joints = Array.from({length: LINKS}, (_, i) => ({name: 'b' + i, parent: null, at: [0, LONG * i / (LINKS - 1), 0], world: [0, LONG * i / (LINKS - 1), 0]}));
  for (const g of m.solid) { const p = g.attributes.position, si = new Uint8Array(p.count * 4), sw = new Uint8Array(p.count * 4), k = g.attributes._kj; for (let i = 0; i < p.count; i++) { const at = clamp01(p.getY(i) / LONG) * (LINKS - 1), a = min(LINKS - 2, Math.floor(at)), w = Math.round((at - a) * 255); si[i * 4] = a; si[i * 4 + 1] = a + 1; sw[i * 4] = 255 - w; sw[i * 4 + 1] = w; k.setY(i, 0); } g.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4, true)); g.boundingSphere = new T.Sphere(V(0, 4, 0), 1e3); }
}
export function readyBoss() { if (!M['kraken-head']) M['kraken-head'] = convert('kraken-head', plainHead()); if (!M['kraken-arm']) M['kraken-arm'] = convert('kraken-arm', plainArm(), {joints: false}); rig(); prepare(M['kraken-head']); prepare(M['kraken-arm']); }

export const bones = Array.from({length: LINKS}, (_, i) => 'b' + i), thicks = []; export const pts = Array.from({length: LINKS}, () => V()), t0 = V(), side = V(), nor = V(), mat4 = new T.Matrix4();
// Lays an arm along the points in pts; `out` is the side its suckers look to.
export function lay(f, out, thick = 1, LONG = 9) {
  for (let i = 0; i < LINKS; i++) {
    const b = f.J[bones[i]], a = pts[max(0, i - 1)], c = pts[min(LINKS - 1, i + 1)]; t0.subVectors(c, a); const long = t0.length() / (LONG / (LINKS - 1)) / (i && i < LINKS - 1 ? 2 : 1); t0.normalize();
    nor.copy(out).addScaledVector(t0, -out.dot(t0)); if (nor.lengthSq() < 1e-4) nor.set(0, 0, 1).addScaledVector(t0, -t0.z); nor.normalize(); side.crossVectors(t0, nor); b.quaternion.setFromRotationMatrix(mat4.makeBasis(side, t0, nor)); { const w = thick.length ? thick[i] : thick; b.scale.set(w, long, w); }; b.position.copy(pts[i]);
  }
}
export const bez = (a, b, c, d, t, to) => { const u = 1 - t; return to.set(0, 0, 0).addScaledVector(a, u * u * u).addScaledVector(b, 3 * u * u * t).addScaledVector(c, 3 * u * t * t).addScaledVector(d, t * t * t); };
const AUX = V(), A = V(), B = V(), C = V(), D = V(), OUT = V();
export function kraken() {
  const head = flat(figure('kraken-head'), M['kraken-head'].solid), arm = () => { const f = flat(figure('kraken-arm'), M['kraken-arm'].solid); f.root.traverse(o => { o.frustumCulled = false; }); return f; }, root = new T.Group();
  const legs = Array.from({length: 7}, arm), strike = Array.from({length: 3}, arm), post = arm(); for (const f of [head, ...legs, ...strike, post]) root.add(f.root); head.root.scale.setScalar(SIZE);
  const eye = head.joints.find(j => j.name === 'eye')?.world || [0, 2.9, 2]; return {root, head, wake: prepareWake(root, head), move: motion(), legs, strike, post, eye, look: V(), yaw: -0.95, lid: 0, parts: [head, ...legs, ...strike, post], hits: 0, sink: 0};
}
export function poseKraken(k, b, now, dt) {
  const waking = b.mode === 'roam' || b.phase === 1 && b.mode === 'roar';
  // A developer jump can leave sleep without ever passing through the roar.
  const jump = k.wake.active && !waking && b.woke == null;
  const ease = r => jump ? 1 : 1 - exp(-dt * r), fallen = b.mode === 'fallen', sink = fallen ? soft((2.0 - b.crumble) / 2.0) : 0, e = b.eye || eyeOf(), low = Y(SEA), hurt = b.flash > 0 ? 1 : 0, angry = b.mode === 'roar' ? 1 : 0;
  const m = k.move;
  if (waking && !k.wake.active) Object.assign(m, quiet);
  if (!waking) animate(m, b, now, dt);
  k.wake.active = waking;
  const {slam, drop, sweep, follow, breath, fill, snap, recoil, spit, kick, reach, roar, tremble} = m;
  const dx = X(p.x) - X(e.x), dy = Y(p.y - 20) - Y(e.y), free = 1 - smooth(0.35, 0.6, b.rise);
  const want = b.open > 0.4 ? -0.78 : -0.55 + 0.06 * sin(now * 0.7);
  k.yaw += (want - k.yaw) * ease(5);
  const h = k.head, J = h.J, shake = hurt || fallen ? sin(now * 55) * 0.12 : 0;
  const roll = 0.03 * sin(now * 0.9) - 0.34 * slam + 0.21 * drop - 0.49 * sweep + 0.42 * follow
    - 0.28 * breath + 0.35 * snap - 0.16 * recoil - 0.19 * spit + 0.24 * kick + 0.36 * reach
    - 0.23 * roar + 0.018 * tremble + 0.16 * hurt + sink * 0.35;
  const stretch = 1 + 0.014 * sin(now * 1.7) + 0.09 * slam - 0.26 * drop - 0.22 * sweep
    + 0.32 * breath - 0.39 * fill - 0.29 * snap + 0.13 * recoil + 0.1 * spit - 0.13 * kick + 0.1 * roar;
  const width = 1 / Math.sqrt(stretch) + 0.19 * fill;
  h.root.scale.set(SIZE * width, SIZE * stretch, SIZE / (width * stretch));
  h.root.rotation.set(-0.1 * (roar + breath) + 0.09 * (kick + drop), k.yaw + 0.24 * sweep - 0.21 * follow + 0.18 * roar, roll, 'ZXY');
  // Transform the lens pivot with the complete root transform, then translate it onto the aim point.
  const ex = free * (0.32 + shake + 0.78 * slam - 0.6 * drop + 2.1 * sweep - 1.72 * follow
    + 1.23 * breath - 0.5 * snap + 0.65 * recoil - 1.91 * reach + 0.1 * tremble);
  const ey = free * (0.09 * sin(now * 1.4) + 2.15 * slam - 1.03 * drop - 1.39 * sweep - 0.48 * follow
    + 1.72 * breath - 0.45 * fill - 1.57 * snap + 0.6 * recoil + 0.32 * reach + roar * (1.36 + 0.12 * sin(now * 27)));
  const pivot = k.look.fromArray(k.eye).multiply(h.root.scale).applyQuaternion(h.root.quaternion);
  const HX = X(e.x) + ex * (1 - m.fire) - pivot.x, HY = lerp(Y(e.y) + ey, Y(SEA - 70), m.fire * free) - pivot.y - sink * 9 * free;
  h.root.position.set(HX, HY, lerp(-pivot.z, -2.4, free * (1 - m.fire)));

  // The pupil tracks independently of the cast. Keep the target open during spit.
  if (J.pupil) {
    J.pupil.rotation.order = 'YXZ';
    const away = b.open > 0.4 || b.mode !== 'roam';
    J.pupil.rotation.y = lerp(J.pupil.rotation.y, away ? max(-0.2, min(0.32, dx * 0.05)) : 0.25 * sin(now * 0.6), ease(6));
    J.pupil.rotation.x = lerp(J.pupil.rotation.x, away ? max(-0.14, min(0.14, -dy * 0.05)) : 0, ease(6));
  }
  const shut = b.shut > 0.05 && b.mode !== 'roam';
  const lid = fallen || shut ? 1 : clamp01(1 - max(b.open, 0.32) + 0.35 * breath - 0.5 * snap - 0.94 * m.fire);
  k.lid = lerp(k.lid, lid, ease(14 + m.fire * 23));
  if (J.lidTop) J.lidTop.rotation.x = k.lid * 1.04;
  if (J.lidBottom) J.lidBottom.rotation.x = -k.lid * 1.04;
  if (J.crack) J.crack.scale.setScalar(b.phase > 1 || b.hits > 0 ? 1 : 0.001);
  const brow = fallen ? -0.76 : hurt || shut ? -0.5 : angry || b.mode.endsWith('Warn') ? 0.25 : 0.1 * b.open;
  const fin = fallen ? 0.86 : hurt ? 0.6 : max(-0.44, min(0.86, 0.09 * sin(now * 1.7) - 0.44 * (roar + slam + kick) + 0.86 * (breath + spit) - 1.2 * snap));
  if (J.browL && J.browR) J.browR.rotation.z = -(J.browL.rotation.z = lerp(J.browL.rotation.z, brow, ease(10)));
  if (J.finsL && J.finsR) J.finsR.rotation.y = -(J.finsL.rotation.y = lerp(J.finsL.rotation.y, fin, ease(12)));

  doze(k, b, now, dx, dy, SIZE);
  stance(k, b, now, h.root.position.x, h.root.position.y, low, sink);
  // the arm you climb: straight up out of the sand, exactly where the rules have it
  k.post.root.visible = b.post.up > 0.02 || (k.postWas || 0) > 0.02; k.postWas = b.post.up; if (k.post.root.visible) { const H = KRAKEN.arm * 0.05, down = (1 - soft(b.post.up)) * (H + 3.5), TOP = 10; for (let j = 0; j < LINKS; j++) { const q = j / TOP, up = min(1, q) * KRAKEN.arm, c = max(0, j - TOP) / (LINKS - 1 - TOP) * 3.5; // ten links stand, the last ones roll over to the far side
    pts[j].set(X(armX(up)) + 0.3 + (b.post.up < 1 ? sin(now * 30 + j) * 0.05 : 0) + (c ? 0.62 * (1 - cos(c)) * (1 - c * 0.08) : 0), low - 0.6 + min(1, q) * (H + 0.45) + (c ? 0.62 * sin(c) * (1 - c * 0.08) : 0) - down, -0.35 + 0.1 * sin(now * 1.3 + q * 4) * min(1, q)); thicks[j] = lerp(1.0, 1.75, min(1, q)); } lay(k.post, OUT.set(-0.55, 0, 1), thicks); }
  // an arm that strikes stands up out of the water behind the road, leans over it and falls across it
  for (let i = 0; i < k.strike.length; i++) { const f = k.strike[i], s = b.slams[i]; f.root.visible = !!s; if (!s) continue; const warn = s.t > 0, k0 = warn ? soft((TUNE.boss.slamWarn - s.t) / 0.5) : 1 - soft((-s.t - TUNE.boss.slamLie) / 0.45), fall = warn ? soft((0.13 - s.t) / 0.13) : 1, x = X(s.x), tremble = warn ? sin(now * 38) * 0.06 : 0;
    A.set(x + 0.7, low - 1.6 - (1 - k0) * 7, -7.5); B.set(x + 0.5, lerp(low + 9.5, low + 5.2, fall) - (1 - k0) * 8, -7.6); C.set(x + tremble, lerp(low + 11.5, low + 3.4, fall) - (1 - k0) * 9, lerp(-3.5, 0.6, fall)); D.set(x + tremble, lerp(low + 6.4, low + 0.45, fall) - (1 - k0) * (warn ? 9 : 3), lerp(0.4, 3.1, fall));
    for (let j = 0; j < LINKS; j++) { const t = j / (LINKS - 1); bez(A, B, C, D, t, pts[j]); if (fall > 0.5) pts[j].y = max(pts[j].y, pts[j].z > -4 ? low + 0.42 * (1 - t) + 0.12 : -99); } lay(f, OUT.set(0, -1, 0.3), 1.15);
  }
  k.flash = hurt ? 0.28 : 0; for (const f of k.parts) f.flash.w = f === k.head || hurt ? k.flash : 0; k.sink = sink;
}

function stance(k, b, now, HX, HY, low, sink) {
  const m = k.move, {slam, drop, sweep, cut, breath, spit, kick, reach, roar, snap} = m;
  // it stands on seven arms: out of the bottom of its head, down to the sand, the tips rolled up
  const high = max(0.6, HY - low + 0.9);
  for (let i = 0; i < k.legs.length; i++) {
    const f = k.legs[i];
    const a = (i / 6) * PI, back = i % 2 ? -1 : 1, dirx = cos(a), wide = 3.4 + rnd(i, 3) * 2.2 + (6 - min(6, high)) * 0.45, wob = sin(now * (0.7 + rnd(i, 1) * 0.5) + i * 2), up = i === 0 || i === 6 || i === 3; const zz = (up ? -2.2 : 1.1) * back * 0.7;
    A.set(HX + dirx * 1.3, HY + 0.9, -2.4 + zz * 0.5);
    if (up) { const s = i === 3 ? (rnd(i, 7) - 0.5) * 4 : 0; B.set(HX + dirx * 4.2 + s, HY + 1.2, -3.6); C.set(HX + dirx * 5.4 + s + wob * 0.5, HY + 6.4 + wob * 0.5, -3.8); D.set(HX + dirx * 2.9 + s + wob * 0.9, HY + 6.9 + roar * 1.2, -3.2); }
    else { B.set(HX + dirx * (wide * 0.9), HY + 1.4 + wob * 0.2, -2.4 + zz); C.set(HX + dirx * wide * 1.05, low + 0.3, -2.4 + zz * 1.6); D.set(HX + dirx * (wide + 2.2) + wob * 0.4, low + 0.35 + sink * 0.1, -2.6 + zz * 1.8); }
    const sign = i < 3 ? 1 : -1;
    if (i === 3) {
      C.y -= 2 * snap;
      D.y -= 2 * snap;
    } else {
      // Fan the outside pairs up past the crown. The nearest left arm goes underground.
      const fan = up ? 1 : 0.76, lift = i === 2 || i === 4 ? 0 : up ? m.fan : lerp(m.fan, slam, 0.68);
      B.lerp(AUX.set(HX + sign * 5, HY + 0.2, -3), lift);
      C.lerp(AUX.set(HX + sign * (up ? 7.6 : 9.5), HY + 6 * fan, -3), lift);
      D.lerp(AUX.set(HX + sign * (up ? 6.5 : 8.9), HY + 10 * fan + wob * 0.3, -3), lift);
      if (i === 4) {
        B.lerp(AUX.set(HX - 4, low + 4, -2.4), slam);
        C.lerp(AUX.set(HX - 6, low + 2, -3), slam);
        D.lerp(AUX.set(HX - 6, low - 3, -3), slam);
      }
      const tuck = breath + (up ? 0 : 0.44 * spit);
      B.lerp(AUX.set(HX + sign * 3, HY + 0.6, -2.6), tuck);
      C.lerp(AUX.set(HX + sign * 3.2, low + 0.3, -2.8), tuck);
      D.lerp(AUX.set(HX + sign * 1.5, low - 0.5, -2.5), tuck);
      const burst = (m.spread + (up ? 0 : 0.56 * kick) + 0.75 * roar + 0.6 * drop) * (i === 2 || i === 4 ? 0.3 : 1);
      B.lerp(AUX.set(HX + sign * 4, HY + 0.9, -2.6), burst);
      C.lerp(AUX.set(HX + sign * 7, low + (up ? 5 : 0.3), -3), burst);
      D.lerp(AUX.set(HX + sign * (up ? 7 : 9), low + (up ? 7 : 1), -3), burst);
      if (up) {
        // At high tide the upper pair cup the face and flick out above the water.
        B.lerp(AUX.set(HX + sign * 4.4, HY + 0.9, -2.7), spit);
        C.lerp(AUX.set(HX + sign * 4.9, HY + 3.2, -2.4), spit);
        D.lerp(AUX.set(HX + sign * 2.8, HY + 5.3, -2.3), spit);
        B.lerp(AUX.set(HX + sign * 4, HY + 0.6, -2.8), kick);
        C.lerp(AUX.set(HX + sign * 6.3, HY + 2.4, -2.9), kick);
        D.lerp(AUX.set(HX + sign * 6.8, HY + 5.2, -3), kick);
      }
      if (i === 4) {
        const post = max(X(b.post.x), HX - 11);
        B.lerp(AUX.set(HX - 4, HY + 3.2, -2.6), reach);
        C.lerp(AUX.set(post, low + 3.1, -3), reach);
        D.lerp(AUX.set(post, low - 1.7, -3), reach);
      }
      if (i === 2) {
        // Turn back in depth before the blade reaches the road. Arch over the foam and press the tip into it.
        const x = X(b.x), arc = m.arc, q = m.whip, swing = sin(PI * q);
        const turn = smooth(0.52, 0.95, q), wave = X(m.wave), push = turn * (1 - smooth(2.1, 3.1, wave));
        B.lerp(AUX.set(x + 5 - 8 * (q + swing * 0.23) - 0.6 * push, low + 1.2 + push, lerp(-0.5 + 2.2 * swing, -2.1, turn)), arc);
        C.lerp(AUX.set(x + 11.6 - (15.1 + wave) * q - 0.8 * push, low + 0.36 + 2.5 * swing + q + 2.1 * push, lerp(0.1 + 3 * swing, -2.4, turn)), arc);
        D.lerp(AUX.set(x + 8.2 - (12.9 + wave) * q, low + 3.2 - 1.65 * q, lerp(-0.2 + 3.6 * swing, -2.3, turn)), arc);
      } else {
        const pull = max(sweep, cut * 0.86) * (i === 1 ? 0.42 : 1);
        B.lerp(AUX.set(HX + sign * 2.6, low + 2, -3), pull);
        C.lerp(AUX.set(HX + sign * 4, low + 0.25, -3), pull);
        D.lerp(AUX.set(HX + sign * 3.4, low + 0.05, -3), pull);
      }
    }
    if (sink) { D.y = lerp(D.y, low + 0.2, sink); C.y = lerp(C.y, low + 0.4, sink); B.y = lerp(B.y, low + 0.8, sink); }
    for (let j = 0; j < LINKS; j++) { const t = j / (LINKS - 1); bez(A, B, C, D, t, pts[j]);
      const backOff = smooth(3, 4.5, X(b.x) - pts[j].x);
      pts[j].z = lerp(pts[j].z, min(pts[j].z, -2.1), backOff);
      const c = max(0, t - 0.62) / 0.38; if (c > 0) { const turn = c * c * (up ? 3.4 : 2.6) * Math.sign(dirx || 1) * (up ? 1 : -1); pts[j].x += sin(turn) * -0.5 * c * (up ? 1.4 : 0.8); pts[j].y += (1 - cos(turn)) * 0.7 * c * (up ? -1 : i === 2 ? 1 - cut : 1); } }
    if (k.wake.rest) rope(k.wake, pts, i, HX, HY, low, now);
    lay(f, OUT.set(0, -0.2, 1), 1 - sink * 0.2); f.root.visible = sink < 0.98;
  }
}
