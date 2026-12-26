// The Kraken's second and third form (models and water by Astra 6.3 high: tide/w5-*.glb, view/wild-water.js). The rules (DEEP in rules/kraken.js) say where the eye is and what it does; this file only shows it.
//   Part 2, standing sea: the sea stands behind the road as a wall, the hunter swims in it. What strikes comes out through the water.
//   Part 3, sea overhead: the wall rolls over (curl) and hangs over the road as a mirror (ceiling). The Kraken hangs out of it as a black flower.
import * as T from 'three';
import {X, Y, rnd, lerp, clamp01, smooth} from './kit.js';
import {figure, M, have} from './models.js';
import {flat, prepare} from './flat.js';
import {rig, lay, bez, pts, LINKS} from './boss.js';
import {wall, curl, ceiling, cascades} from './wild-water.js';
const {sin, cos, PI, max, min, abs, exp, sign} = Math, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), soft = t => smooth(0, 1, t), pulse = (t, a, b, c) => smooth(a, b, t) * (1 - smooth(b, c, t));
export const WILD_FILES = {'w5-hunter': true, 'w5-hunter-arm': false, 'w5-net-torn': true, 'w5-flower': true, 'w5-pillar-arm': false, 'w5-petal-arm': false}; // true: with its joints
export const wildReady = () => Object.keys(WILD_FILES).every(have);
export function readyWild() { if (!wildReady()) return; rig('w5-hunter-arm', 9); rig('w5-petal-arm', 9); rig('w5-pillar-arm', 16); for (const n in WILD_FILES) prepare(M[n]); }

const SEA_Z = -4, ROOF = 14.94, HUNTER = 1.47, A = V(), B = V(), C = V(), D = V(), OUT = V(), E = V(), OFF = V(), AX = V(), thick = [];
// What swims in the standing sea turns blue the deeper it is behind the front of the water: f.wet = (how much, z of the front).
function soak(f) {
  const uWet = f.wet = {value: new T.Vector2(0, SEA_Z)};
  for (const {material: m} of f.meshes) { const before = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m); m.customProgramCacheKey = () => key() + 'wet'; m.onBeforeCompile = (s, r) => { before.call(m, s, r); s.uniforms.uWet = uWet;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vWz;').replace('#include <project_vertex>', '#include <project_vertex>\nvWz = (modelMatrix * vec4(transformed, 1.)).z;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vWz; uniform vec2 uWet;').replace('#include <opaque_fragment>', '#include <opaque_fragment>\nif (uWet.x > 0.) gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * vec3(.49, .65, .92) + vec3(.002, .026, .057), uWet.x * smoothstep(.05, 3.8, uWet.y - vWz));'); }; }
}
export function makeWild(canal) {
  const root = new T.Group(), one = n => { const f = flat(figure(n), M[n].solid); f.root.traverse(o => { o.frustumCulled = false; }); f.root.visible = false; root.add(f.root); return f; }, some = (n, c) => Array.from({length: c}, () => one(n));
  const wet = f => { soak(f); return f; }, w = {root, hunter: wet(one('w5-hunter')), arms: some('w5-hunter-arm', 4).map(wet), strike: some('w5-hunter-arm', 3).map(wet), net: one('w5-net-torn'), flower: one('w5-flower'), post: one('w5-pillar-arm'), pillars: some('w5-pillar-arm', 3), hook: one('w5-petal-arm'), wall: wall({rise: 0, z: SEA_Z}), curl: curl(), roof: ceiling(), canal};
  w.falls = {t: {value: 0}, level: {value: ROOF}, mid: {value: 0}, drop: {value: -1}, thin: {value: 1}};
  w.rain = cascades(Array.from({length: 40}, (_, i) => [rnd(i, 1) * 60 - 30, -5 - rnd(i, 2) * 24, 0.12 + 1.5 * rnd(i, 3) ** 3, 19]), w.falls);
  for (const m of [w.wall.mesh, w.curl.mesh, w.roof.mesh, w.rain]) { m.visible = false; m.layers.set(1); root.add(m); }
  w.parts = [w.hunter, ...w.arms, ...w.strike, w.net, w.flower, w.post, ...w.pillars, w.hook]; w.wet = [w.hunter, ...w.arms, ...w.strike]; w.mirrored = [w.roof.mesh, w.rain, w.curl.mesh, w.wall.mesh, canal.mesh];
  return Object.assign(w, {side: 1, lens: 0, up: 0, fold: 0, lid: 0.6, tilt: 0, was: 0, sweepAt: 9, dashK: 0, coil: 0});
}
// Which water is up: k = how far a change has come (0 to 1), or 1 when it is over.
export function poseWild(w, b, now, dt, behind) {
  const turn = b.mode === 'roar', k = turn ? clamp01(1 - b.t / DEEP.turn) : 1, two = b.phase === 2, three = b.phase === 3, fallen = b.mode === 'fallen', gone = fallen ? 1 - b.crumble / 2.4 : 0, ease = r => 1 - exp(-dt * r), mid = X(b.x) - 6;
  if (w.was !== b.phase || dt > 0.5) { w.was = b.phase; w.side = b.side; w.lens = w.coil = w.dashK = 0; w.fold = 0; w.jumped = true; }
  for (const f of w.parts) f.root.visible = false; for (const m of [w.wall.mesh, w.curl.mesh, w.roof.mesh, w.rain]) m.visible = false;
  if (b.phase < 2 || b.mode === 'roam') return 0; const hurt = b.flash > 0 ? 1 : 0; for (const f of w.parts) f.flash.w = hurt ? 0.28 : 0;
  if (two) { hunter(w, b, now, dt, k, turn, mid, ease); net(w, b, k, turn); }
  if (three && turn && k < 0.7) hunter(w, b, now, dt, k, false, mid, ease, 26 * smooth(0.02, 0.65, k)); // it leaps up with the wave
  if (three) { wave(w, b, now, k, turn, mid); flower(w, b, now, dt, k, turn, gone, mid, ease); }
  for (const f of w.wet) f.wet.value.set(1, SEA_Z); for (const f of [...w.strike, w.flower, w.post, ...w.pillars, w.hook]) behind(f.behind.value); for (const f of [w.hunter, ...w.arms]) f.behind.value.set(1, 0);
  if (two && (b.mode === 'dash' || b.mode === 'dashWarn' || turn)) behind(w.arms[0].behind.value);
  return two && turn ? k : 1;
}
// The mirror overhead and the canal take turns: one mirror image in each picture. True if it drew.
export function mirrorWild(w, renderer, scene, camera) { if (!w?.root.visible || !w.roof.mesh.visible) return null; w.odd = !w.odd; if (!w.odd && w.seen) return null; w.seen = true; w.roof.mirror(renderer, scene, camera, w.mirrored); return true; }

/* ---------- part 2 ---------- */
const low = () => Y(SEA), away = (s, j) => s.t > 0 ? 0 : 1 - soft((-s.t - TUNE.boss.slamLie) / 0.45);
function hunter(w, b, now, dt, k, turn, mid, ease, leap = 0) {
  const u = w.wall.uniforms, H = w.hunter, J = H.J, L = low(), press = b.mode === 'press' ? b.rise : 0, ink = b.mode === 'inkWarn' ? b.cast?.k || 0 : 0;
  w.wall.mesh.visible = true; u.clock.value = now; u.mid.value = X(cam + 320); w.up = turn ? 30 * smooth(0.3, 0.92, k) : 30; u.rise.value = w.up; u.thin.value = 1;
  for (let i = 0; i < 2; i++) { const x = mid + (i ? 9.5 : -8), e = turn ? 5 * pulse(k, 0.28, 0.5, 0.85) : 0; u.pulls.value[i].set(x, L + w.up + e, e, 3.2); }
  // the lens: its eye pushes the water out
  w.lens = lerp(w.lens, max(press, 0.55 * soft(ink)), ease(9)); const ex = X(b.hx), ey = Y(SEA - b.hy); u.lens.value.set(ex, ey, 4.5, 2.74 * w.lens);
  // the body: tail behind it, turning as it changes sides
  w.side = lerp(w.side, b.side, ease(7)); const s = abs(w.side) < 0.2 ? 0.2 * (sign(w.side) || 1) : w.side, dash = b.mode === 'dash' ? 1 : 0, warn = b.mode === 'dashWarn' ? b.cast?.k || 0 : 0; w.dashK = lerp(w.dashK, dash, ease(10)); w.coil = lerp(w.coil, soft(warn), ease(12));
  const slam = b.slams.length && b.slams[0].t > 0 ? soft(1 - b.slams[0].t / TUNE.boss.slamWarn) : 0, size = HUNTER * (1 + 0.14 * w.lens), rise = turn ? (1 - smooth(0.42, 0.95, k)) * -13 : leap, shake = b.flash > 0 ? sin(now * 55) * 0.12 : 0;
  H.root.visible = !turn || k > 0.4; H.root.scale.set(size * s * (1 + 0.12 * w.dashK - 0.1 * w.coil), size * (1 + 0.16 * soft(ink) - 0.1 * w.dashK), size);
  const roll = (-0.3 + 0.08 * sin(now * 0.8) + 0.24 * w.dashK + 0.3 * w.lens - 0.35 * slam + 0.3 * w.coil) * s; H.root.rotation.set(0.05 * sin(now * 1.1), 0.18 * s * (1 - w.lens), roll + shake - 0.9 * s * smooth(0, 6, leap));
  E.set(0, 0, 1.52).multiply(H.root.scale).applyQuaternion(H.root.quaternion); H.root.position.set(ex - E.x, ey - E.y + rise, -5.35 - 1.1 * (1 - w.lens) - E.z + 1.6);
  const v = now * (2.1 + 5 * w.dashK), swing = 0.24 + 0.1 * w.dashK; for (let i = 1; i <= 3; i++) J['body' + i].rotation.set(0, 0.14, [-0.24, 0.5, 0.2][i - 1] * (1 - w.dashK) + sin(v - i * 0.95) * swing + w.coil * [0.35, 0.6, 0.7][i - 1]);
  J.flukeTop.rotation.z = 0.3 * sin(v - 3.9); J.flukeBottom.rotation.z = 0.3 * sin(v - 4.1); J.finTop.rotation.z = 0.25 * sin(now * 1.6) + 0.7 * w.lens - 0.38 * w.dashK + 0.4 * slam; J.finBottom.rotation.z = -0.2 * sin(now * 1.5) - 0.45 * w.lens + 1.1 * max(w.dashK, w.coil);
  look(w, b, J, ex, ey, s, ease); w.lid = lerp(w.lid, b.shut > 0.05 ? 1 : clamp01(1 - max(b.open, 0.45) + 0.4 * soft(ink)), ease(14)); J.lidTop.rotation.x = 1.04 * w.lid; J.lidBottom.rotation.x = -1.04 * w.lid; const brow = b.open > 0.5 ? -0.3 : 0.2; J.browL.rotation.z = brow; J.browR.rotation.z = -brow;
  // four arms: two reach ahead, two stream behind; the first is the blade of the rush
  for (let i = 0; i < 4; i++) { const f = w.arms[i], up = i % 2 ? 1 : -1, ahead = i < 2 ? -1 : 0.55, d = s * ahead, y = ey + rise, wob = sin(now * (1.1 + i * 0.17) + i * 2), z = -6.4 - i * 0.35; f.root.visible = H.root.visible;
    A.set(ex + 0.9 * s, y + up * 1.1, z); B.set(ex + d * 4.2, y + up * (2.9 + wob * 0.4), z - 0.5); C.set(ex + d * 8.4, y + up * (4.6 + wob * 0.7), z - 0.6); D.set(ex + d * 10.2, y + up * (2.4 + wob), z - 0.2);
    if (i < 2) { const p = w.lens; B.lerp(OFF.set(ex + d * 4.5 * up, y + up * 4.2, z), p); C.lerp(OFF.set(ex + up * 7.5, y + up * 5.4, z), p); D.lerp(OFF.set(ex + up * 9.5, y + up * 2.8 + wob * 0.4, z), p); }
    if (i === 1 && slam) { C.y += 4 * slam; D.y += 5 * slam; }
    if (i === 0) { const c = w.coil, q = w.dashK, h = L + 1.35; B.lerp(OFF.set(ex + s * 2.5, h + 2.2, -5), c); C.lerp(OFF.set(ex - s * 1.5, h + 1.6, -3.2), c); D.lerp(OFF.set(ex - s * 4.2, h + 0.2 + 0.08 * sin(now * 40), -0.9), c); B.lerp(OFF.set(ex + s * 3.2, h + 1.2, -4.8), q); C.lerp(OFF.set(ex - s * 1.2, h + 0.5, -0.9), q); D.lerp(OFF.set(ex - s * 4.4, h - 0.5, 0.2), q);
      if (turn) { const q2 = smooth(0.1, 0.35, k) * (1 - smooth(0.75, 0.98, k)); C.lerp(OFF.set(mid - 9, L + min(w.up, 14) + 2.4, -4.6), q2); D.lerp(OFF.set(mid - 8, L + min(w.up, 14) + 1.6, -2.6), q2); } }
    for (let j = 0; j < LINKS; j++) { const t = j / (LINKS - 1); bez(A, B, C, D, t, pts[j]); thick[j] = i === 0 ? 1.4 + 0.5 * w.dashK : 1.4; } lay(f, OUT.set(0, -0.3, 1), thick); }
  // arms that strike burst out of the wall and fall across the road
  const jets = u.jets.value; for (const j of jets) j.set(0, 0, 0, 0);
  for (let i = 0; i < 3; i++) { const f = w.strike[i], q = b.slams[i]; if (!q) continue; f.root.visible = true; const T0 = TUNE.boss.slamWarn, warnK = q.t > 0 ? soft((T0 - q.t) / 0.75) : away(q), fall = q.t > 0 ? soft((0.13 - q.t) / 0.13) : 1, x = X(q.x), shiver = q.t > 0 ? sin(now * 38) * 0.06 : 0, back = q.t > 0 ? 0 : 1 - warnK;
    A.set(x + 2.5, L + 5, -8.5); B.set(x + 1.6, L + lerp(12, 8, fall), -7.4); C.set(x + shiver, L + lerp(12.6, 6, fall) - back * 2, lerp(lerp(-6.4, -1.2, warnK), 0.4, fall)); D.set(x + shiver, L + lerp(lerp(9, 7.6, warnK), 0.35, fall) + back * 4, lerp(lerp(-6.6, 0.2, warnK), 1.7, fall)); if (back) { C.z = lerp(C.z, -6.5, back); D.z = lerp(D.z, -6.5, back); }
    for (let j = 0; j < LINKS; j++) bez(A, B, C, D, j / (LINKS - 1), pts[j]); lay(f, OUT.set(0, -1, 0.3), 1.9); jets[i].set(x + 0.5, L + lerp(10.4, 7.4, fall), 1.5, warnK); }
  if (w.dashK > 0.05 || w.coil > 0.4) jets[3].set(ex - s * (w.dashK > 0.3 ? -1.8 : 1.4), L + 1.7, 1.5, 0.5 * max(w.dashK, w.coil));
}
function look(w, b, J, ex, ey, s, ease) { const dx = clamp1((X(p.x) - ex) * 0.045) * 0.3 * sign(s), dy = clamp1((ey - Y(p.y - 20)) * 0.07) * 0.14; J.pupil.rotation.y = lerp(J.pupil.rotation.y, dx, ease(6)); J.pupil.rotation.x = lerp(J.pupil.rotation.x, dy, ease(6)); }
const clamp1 = v => max(-1, min(1, v));
// the net it has worn since it was caught flies off in four rags, the shackle breaks
function net(w, b, k, turn) {
  if (!turn || k < 0.12 || k > 0.85) return; const f = w.net, t = (k - 0.12) * DEEP.turn, x = X(b.x) - 2.4, y = low() + 9; f.root.visible = true; f.root.position.set(x, y, 0.2);
  [['rag1', -9, 5, -1.3], ['rag2', 8, 6, 1.1], ['rag3', -5, 11, 0.8], ['rag4', 5, 12, -0.9], ['shackle1', -11, 9, 5], ['shackle2', 10, 8, -6]].forEach(([n, vx, vy, spin], i) => { const j = f.J[n]; j.position.set([-1.5, 1.5, -1.5, 1.5, -0.4, 0.4][i] + vx * t * 0.8, [-1.2, -1.2, 1.6, 1.6, 0, 0][i] + vy * t - 7 * t * t, -1 + t); j.rotation.set(0.5 * t * spin, 0.7 * t, spin * t); j.scale.setScalar(i < 4 ? 0.8 : 1); });
}

/* ---------- part 3 ---------- */
function wave(w, b, now, k, turn, mid) {
  w.wall.mesh.visible = false; if (!turn) return; const c = w.curl.uniforms, u = w.wall.uniforms, on = smooth(0.02, 0.16, k);
  if (on < 1) { w.wall.mesh.visible = true; u.clock.value = now; u.mid.value = X(cam + 320); u.rise.value = 30; u.thin.value = 1 - on; u.lens.value.set(0, 0, 1, 0); for (const j of u.jets.value) j.set(0, 0, 0, 0); for (const j of u.pulls.value) j.set(0, 0, 0, 1); }
  c.t.value = now; c.mid.value = mid + 6 * (1 - k); c.roll.value = soft((k - 0.05) / 0.6); c.thin.value = on * (1 - smooth(0.72, 0.97, k)); w.curl.mesh.visible = c.thin.value > 0.01;
}
const FALLS = [[-22, -15, 1, 18], [-18, -9, 0.13, 18], [-3, -21, 0.82, 18], [21, -12, 0.72, 18]], EYE = V();
function flower(w, b, now, dt, k, turn, gone, mid, ease) {
  const u = w.roof.u, L = low(), fallen = gone > 0 || b.mode === 'fallen', come = turn ? smooth(0.55, 1, k) : 1, nx = X(b.x) + DEEP.pearlX * 0.05, NZ = -3.93;
  // the sea overhead: comes down out of the wave, breaks when the pearl does
  const roof = !turn || k > 0.5; w.roof.mesh.visible = roof && gone < 0.62; u.t.value = now; u.mid.value = X(cam + 320); u.level.value = lerp(27, ROOF, come); u.heart.value.set(nx, NZ); u.weight.value = 2.28 * come * (1 - soft(gone * 3)); u.moon.value.set(mid + 23.5, 6.2, -36); u.breaking.value = soft(gone / 0.6);
  const m = u.mouths.value; m[0].set(nx, NZ, 1.8, 0.26); for (let i = 1; i < 6; i++) m[i].set(0, 0, 1.39, 0);
  w.falls.t.value = now; w.falls.mid.value = X(cam + 320); w.rain.visible = fallen && gone < 0.999; w.falls.drop.value = lerp(-1.1, 1.5, gone); w.falls.thin.value = 1 - smooth(0.8, 1, gone);
  // the flower
  const f = w.flower, J = f.J, cast = b.cast?.what, q = b.cast?.k || 0, did = b.did, after = (n, long) => did?.what === n && did.t < long ? 1 - did.t / long : 0, hurt = b.flash > 0 ? 1 : 0; f.root.visible = come > 0.02 && gone < 0.9;
  const shut = fallen ? 1 : cast === 'ink' ? soft(q * 1.25) : cast === 'spit' ? 0.4 * soft(q) : 0; w.fold = lerp(w.fold, shut - 0.35 * after('ink', 0.5), ease(after('ink', 0.3) ? 22 : 9)); w.lid = lerp(w.lid, fallen || b.shut > 0.05 ? 1 : clamp01(1 - max(b.open, 0.3) + 0.6 * max(0, w.fold)), ease(14));
  const target = b.slams.find(s => s.t > 0), tip = target ? clamp1((X(target.x) - nx) / 9) * soft(1 - target.t / TUNE.boss.slamWarn) : cast === 'sweep' ? 0.8 * soft(q) : -after('sweep', 0.7); w.tilt = lerp(w.tilt, tip, ease(8));
  J.neck.rotation.z = 0.05 * sin(now * 0.7) + 0.13 * w.tilt; J.neck2.rotation.z = 0.04 * sin(now * 0.7 - 1) + 0.1 * w.tilt; J.head.rotation.set(0.03 * sin(now * 0.9), 0.05 * sin(now * 0.6) - 0.1 * b.open, 0.1 * w.tilt + hurt * 0.1 * sin(now * 55));
  look(w, b, J, X(eyeOf().x), Y(eyeOf().y), 1, ease); J.lidTop.rotation.x = 1.18 * w.lid; J.lidBottom.rotation.x = -1.18 * w.lid; J.browL.rotation.z = lerp(0.16, -0.28, hurt); J.browR.rotation.z = -J.browL.rotation.z;
  for (let i = 0; i < 8; i++) { const a = i * PI / 4; J['jaw' + i].quaternion.setFromAxisAngle(AX.set(-sin(a), cos(a), 0), 0.12 - 0.58 * clamp01(w.fold) + 0.03 * sin(now * 2 + i)); }
  for (let i = 0; i < 10; i++) { const h = [22, 43, -17, -32, -69][i >> 1] * PI / 180, a = i % 2 ? PI - h : h, rear = i < 2 || i === 6 || i === 7, right = cos(a) > 0 ? 1 : -1, pinch = w.tilt * right > 0 ? abs(w.tilt) * 0.5 : 0, s = max(-0.2, w.fold) + pinch * (rear ? 0.2 : 0.55), br = 0.07 * sin(now * 1.1 + i * 1.7), droop = turn ? 1 - come : 0; AX.set(-sin(a), cos(a), 0);
    J[`ray${i}A`].quaternion.setFromAxisAngle(AX, -(rear ? 1.39 : 0.61) * max(s, droop) + br); J[`ray${i}B`].quaternion.setFromAxisAngle(AX, -0.41 * s + br * 1.3); J[`ray${i}C`].quaternion.setFromAxisAngle(AX, -0.29 * s + 0.12 * sin(now * 1.1 + i * 1.7 - 1)); }
  f.root.position.set(nx, 13.55, NZ); f.root.updateMatrixWorld(true); EYE.setFromMatrixPosition(J.eye.matrixWorld); const e = eyeOf(); f.root.position.x += (X(e.x) - EYE.x) * 0.9; f.root.position.y += Y(e.y) - EYE.y; f.root.position.y += 13 * (1 - come) - 17 * gone * gone; if (gone) f.root.position.z = NZ - 5 * soft(gone * 2);
  // a pillar hangs from the sea above, trembles over its place and drops
  const column = (o, x, tipY, i, sway) => { o.root.visible = true; const top = u.level.value + 1.7; for (let j = 0; j < LINKS; j++) { const t = j / (LINKS - 1), y = lerp(max(top, tipY + 17.28), tipY, t); pts[j].set(x(y) + 0.12 * sin(t * 5 + now * 1.3 + i) * (sway ? 1 : 0), y, -0.45); } lay(o, OUT.set(0.35, 0, 1), 1, 16); };
  for (let i = 0; i < 3; i++) { const s = b.slams[i]; if (!s || turn) continue; const T0 = TUNE.boss.slamWarn, lowT = L - 1.3, hang = L + 9.4, ty = s.t > 0 ? s.t < 0.13 ? lerp(lowT, hang + 0.8, soft(s.t / 0.13)) : lerp(u.level.value + 1, hang, soft((T0 - s.t) / 0.5)) + 0.8 * smooth(0.4, 0.14, s.t) : lerp(L + 18, lowT, away(s)); const x = X(s.x) + (s.t > 0 ? 0.07 * sin(now * 38) : 0); column(w.pillars[i], () => x, ty, i, s.t > 0.13); m[2 + i].set(x, -0.45, 1.39, 0.42); }
  if (b.post.up > 0.02 && !fallen) { const up = soft(b.post.up); column(w.post, y => X(armX(clamp((y - L) * 20, 0, DEEP.top))), lerp(L + 19, L - 1.6, up), 9, false); m[1].set(X(b.post.x), -0.45, 1.39, 0.42); }
  // the low hook: a petal reaches down, draws back to the right and scythes along the sand, the wave runs ahead of it
  const a1 = cast === 'sweep' ? soft(q * 1.4) : 0, a2 = did?.what === 'sweep' && did.t < 0.8 ? did.t / 0.8 : -1; if (a1 || a2 >= 0) { const g = a2 >= 0 ? 1 - smooth(0.6, 1, a2) : a1, s = a2 >= 0 ? soft(a2 / 0.5) : 0; w.hook.root.visible = true;
    A.set(nx + 2.5, 9, -2.5); B.set(nx + lerp(3, lerp(8, 1, s), g), lerp(12, 5, g), lerp(-4, 1.2, g)); C.set(nx + lerp(3, lerp(9.5, -4, s), g), lerp(15, L + 1.2 + 1.5 * sin(PI * s), g), lerp(-5, 1.6, g)); D.set(nx + lerp(4, lerp(4.5, -11, s), g), lerp(18, L + 0.5, g), lerp(-5.5, 1.4, g)); for (let j = 0; j < LINKS; j++) bez(A, B, C, D, j / (LINKS - 1), pts[j]); lay(w.hook, OUT.set(0, -1, 0.4), 1.6); }
}
