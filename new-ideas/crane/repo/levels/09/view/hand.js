// The Pruning Hand, boss of level 9 (model by Astra: aurora/hand.glb and arm.glb). The rules say where it is, which side its cuff lies on, how high it is lifted, how far it is bent over, opened and in bloom.
import * as T from 'three';
import {ownLamp} from './own-lamps.js';
import {figure, still, M} from './models.js';
import {flat} from './flat.js';
import {X, S, clamp01, smooth, lerp} from './kit.js';
import {halo, ribbon} from './magnets.js';
import {rig, sample, blend, rest, HAND_AT, FAN} from './hand-rig.js';
const {sin, cos, PI, max, min, exp} = Math;
const LUNGE = 1.4; // metres the whole machine throws itself forward in the slap, so that its fingers land where it hurts (TUNE.boss.swatReach)
let CLIPS = null; Promise.all(['boss', 'tide'].map(n => fetch(`moves/${n}-moves.json`).then(r => r.json()))).then(all => { CLIPS = Object.assign({}, ...all); }); // the moves of the hand, animated by Astra
export function hand() {
  const root = new T.Group(), side = new T.Group(), H = flat(figure('hand'), M.hand.solid), A = flat(figure('arm'), M.arm.solid); root.add(side); side.add(H.root, A.root); const pose = rig(T, H, A);
  const D = {root, side, H, A, pose, C: rest(), from: rest(), key: '', age: 0, mix: 1, parts: [H, A], flash: {w: 0}, hurt: {value: 0}, behind: {value: new T.Vector2(1, 0)}, seed: halo('#ffb12f', 5), light: ownLamp('#ffb040', 12)};
  D.light.layers.enable(1); D.seed.position.set(-0.46, 2.35, 2.2); D.light.position.set(-0.4, 2.3, 3.4); H.root.add(D.seed, D.light);
  D.shutter = new T.Mesh(new T.BoxGeometry(3.6, 2.3, 0.16), new T.MeshStandardMaterial({color: '#2c4650', metalness: 0.5, roughness: 0.45})); D.shutter.position.set(0, 1.4, 0.38); D.shutter.castShadow = true; side.add(D.shutter); D.spark = halo('#8ff0ff', 2.6); D.spark.position.set(0, 1.5, 0.6); side.add(D.spark);
  D.lit = (camera, renderer, pos, now) => { for (const f of D.parts) f.lit(camera, renderer, pos, now, 8); };
  // The phone warm-up traverses invisible children too. Have both coarse
  // meshes resident before the first hit that needs them.
  for (const part of D.parts) {
    const coarse = M[part.model].solid[1];
    if (!coarse) continue;
    const mesh = new T.SkinnedMesh(coarse, part.mesh.material);
    mesh.bind(part.mesh.skeleton, part.mesh.bindMatrix);
    mesh.visible = false;
    part.root.add(mesh);
  }
  D.anchor = new T.Vector3(); D.inverse = new T.Quaternion();
  D.turn = new T.Quaternion(); D.angles = new T.Euler();
  D.change = rest(); D.settled = rest(); D.neutral = rest();
  return D;
}
// Which move, which part of it and how far (0..1), from the state of the fight. The body says what comes next; the length of a wind-up is the length of the warning in the rules.
const LOOPS = {snip: ['shears', 'stab', () => 0.24], cogs: ['gears', 'throw', () => TUNE.boss.cogLoop]}, AFTER = {fall: ['slam', 'land'], swatLow: ['slap', 'back'], snip: ['shears', 'back'], cogs: ['gears', 'back'], row: ['rake', 'back'], crest: ['heave', 'back']};
function moveOf(D, b) {
  const T = TUNE.boss, i = b.phase - 1, part = (clip, phase, t) => ({clip, n: max(0, CLIPS[clip].findIndex(c => c.phase === phase)), t: clamp01(t), key: clip + phase}), len = (clip, phase) => CLIPS[clip].find(c => c.phase === phase).len, since = (clip, phase) => part(clip, phase, D.age / len(clip, phase));
  switch (b.mode) {
    case 'roar': return part('roar', 'roar', 1 - b.t / 1.3);
    case 'liftWarn': return part('slam', 'wind', 1 - b.t / T.liftWarn);
    case 'up': return b.t > len('slam', 'hang') ? since('slam', 'launch') : part('slam', 'hang', 1 - b.t / len('slam', 'hang'));
    case 'fall': return part('slam', 'drop', 1 - b.lift / HAND.up);
    case 'swatWarn': return part('slap', 'wind', 1 - b.t / T.swatWarn[i]);
    case 'swat': return part('slap', 'strike', 1 - b.t / T.swat);
    case 'swatLow': return part('slap', 'low', 1 - b.t / 0.5);
    case 'snip': case 'cogs': { const [clip, loop, all] = LOOPS[b.mode]; return b.thrown || b.wound ? part(clip, loop, 1 - b.t / all()) : part(clip, 'wind', 1 - b.t / T.wind); }
    case 'row': return b.thrown ? since('rake', 'push') : part('rake', 'wind', 1 - b.t / TIDE.rowWind); // the second part of the fight: moves/tide-moves.json
    case 'crest': return b.thrown ? since('heave', 'throw') : part('heave', 'wind', 1 - b.t / TIDE.crestWind);
    case 'open': return since('settle', 'settle');
    case 'jam': return {...since('strain', 'strain'), t: (T.jam[i] - b.t) / len('strain', 'strain') % 1};
    case 'idle': { const a = D.was === 'fall' && b.coat > 0.5 ? ['splash', 'land'] : AFTER[D.was]; return a && D.age < len(...a) ? since(...a) : null; }
  } return null;
}
export function poseHand(D, b, now, dt) {
  dt = min(dt, 0.1); const s = b.side < 0 ? 1 : -1, fell = b.mode === 'fallen' ? 1 - clamp01((b.crumble - 0.8) / (b.fell - 0.8)) : 0, drop = fell * fell * (3 - 2 * fell);
  D.root.position.set(X(b.x + b.side * HAND.wrist * (1 - drop)), b.lift * S - drop * 0.7, 0); D.side.scale.x = s; D.side.position.x = b.flash > 0.2 ? sin(now * 60) * 0.08 : 0;
  const changing = b.mode === 'drink' || b.mode === 'rise';
  let P, glow = b.bloom, pulse = b.jam ? 1 : 0;
  if (changing) {
    const t = TIDE[b.mode] - b.t;
    P = changePose(D, b, now, t);
    D.mode = b.mode; D.key = ''; D.C = P;
    glow = P.petals; pulse = 1 - smooth(0, .35, t);
  } else {
    if (D.of !== b || D.mode === 'drink' || D.mode === 'rise') {
      D.mode = D.was = null; D.key = ''; D.of = null;
    }
    const fresh = D.of !== b;
    if (fresh) D.hurt.value = bossHurt() * .85;
    if (b.mode !== D.mode) { D.was = D.mode; D.mode = b.mode; D.age = 0; } let m = CLIPS && moveOf(D, b); const key = m ? m.key : 'rest'; if (key !== D.key || D.of !== b) { D.key = key; D.of = b; D.age = 0; D.from = D.C; D.mix = 0; m = CLIPS && moveOf(D, b); } else D.age += dt; D.mix = min(1, D.mix + dt / (m ? 0.1 : 0.35));
    let C = m ? sample(CLIPS[m.clip], m.n, m.t, m.clip === 'strain' ? sample(CLIPS.settle, 0, 1) : undefined) : rest(); const calm = !m || b.mode === 'open' ? 1 : 0; if (!m && b.coat) C.f.forEach((f, i) => { f.curl -= 34 * b.coat; f.tip -= 26 * b.coat; f.nip = 0.7 - 0.55 * b.coat; }); /* in its coat of iron it shows its claws */ // between its blows it breathes, and its fingers play
    C.lean += calm * (sin(now * 1.1) * 1.6 + clamp01(Math.abs(b.vx) / 160) * Math.sign(b.vx * b.side) * 7); C.f.forEach((f, i) => { f.curl += calm * sin(now * 1.4 - i * 0.7) * 4; f.nip = clamp01(f.nip + calm * 0.12 * sin(now * 2.2 + i * 1.9)); });
    if (m && m.clip === 'strain') C = blend(sample(CLIPS.settle, 0, 1), C, 0.22); // it pulls, but the seed stays where the rules let you hit it
    if (b.mode === 'open' || b.mode === 'jam') { C.x *= 0.3; C.petals = 0; } C.petals = max(C.petals, b.bloom); // the petals open only when the seed can be hurt
    if (m && m.clip === 'slap') { const part = CLIPS.slap[m.n].phase, u = m.t * m.t * (3 - 2 * m.t); C.x -= LUNGE * (part === 'strike' ? m.t * m.t : part === 'low' ? 1 : part === 'back' ? 1 - u : 0); }
    if (drop) { C.lean = 0; C.sink = 0; C.x = C.y = 0; C.f.forEach((f, i) => { f.curl = -43 * drop; f.tip = 14 * drop; f.side = FAN[i] * 20 * drop; f.nip = 0.2; }); }
    P = D.C = fresh ? C : blend(D.from, C, D.mix * D.mix * (3 - 2 * D.mix)); if (fresh) D.mix = 1;
  }
  if (D.restore) D.restore();
  P.spin += b.spin;
  D.pose(P);
  P.spin -= b.spin;
  D.light.position.set(-.4,2.3,3.4);
  const J = D.H.J;
  // Work in the crane frame so the two leaves stay on the pole, even
  // as the palm twists away. The rig resets their closed pose each step.
  const closing = b.magnet?.cover && b.magnet.part==='rest' && b.magnet.t<.36;
  if (b.phase < 3 && !changing && !drop && (closing || b.jam)) {
    const g = b.magnet, palm = D.H.root, strain = smooth(0,1,b.bloom);
    palm.position.y += strain*(.4 + .11*sin(12*now));
    palm.rotation.z += strain*.115*sin(10*now);
    D.inverse.copy(palm.quaternion).invert();
    for (let i=0;i<2;i++) {
      const d = i ? -1 : 1, leaf = i ? J.petalR : J.petalL;
      const u = b.jam ? clamp01((g.t-.29-i*.08)/(.29+i*.04)) : 1-clamp01((g.t-.04)/.32);
      const lift = b.jam ? u*u : u*(2-u);
      D.anchor.set(HAND.wrist*S-.27*d,craneHeight(g)-1.37,-2.92)
        .sub(palm.position).applyQuaternion(D.inverse).divideScalar(palm.scale.x);
      D.angles.set(0,.35*d,1.71*d);
      D.turn.setFromEuler(D.angles).premultiply(D.inverse);
      leaf.position.lerp(D.anchor,lift);
      leaf.quaternion.slerp(D.turn,lift);
    }
  }
  if (drop) { D.H.root.rotation.set(-1.5 * drop, 0, D.H.root.rotation.z * (1 - drop)); D.H.root.position.set(HAND_AT[0] * (1 - drop), HAND_AT[1] - drop, HAND_AT[2] + drop); }
  D.H.seed.value = 0.35 + 0.65 * glow; J.seed.scale.setScalar(0.42 + 0.58 * glow + pulse * .05 * sin(now * 9)); if (b.mode === 'fallen') glow = 1 - drop * .6; D.seed.material.opacity = 0.05 + 0.82 * glow; D.seed.scale.setScalar(3 + 3.2 * glow); D.light.intensity = 2 + 26 * glow;
  D.shutter.position.y = 1.4 + P.y - (1 - b.cuff) * 2.7; D.shutter.visible = b.cuff > 0.02; const spark = changing ? 1 - smooth(0, .55, TIDE[b.mode] - b.t) : 0;
  D.spark.visible = spark > 0;
  D.spark.material.opacity = spark ? .95 * spark : b.jam ? 0.95 : 0.35 + 0.25 * sin(now * 6); D.A.root.visible = drop < 0.98; if (drop) D.A.root.position.y = -drop * 5;
  // Keep the returning gold visible through the hit reaction.
  const flash = b.phase<3 && b.magnet?.cover ? D.flash.w*smooth(.28,.4,b.flash)*.64 : D.flash.w;
  for (const f of D.parts) { f.flash.w = flash; f.hurt.value = D.hurt.value; f.behind.value.copy(D.behind.value); f.hot.value = !changing && ['swatWarn', 'liftWarn', 'snip', 'swat', 'fall'].includes(b.mode) ? 1 : 0; }
}

// Reconstruct the jam from its rule time even if this is the first frame
// drawn on a joining phone. The wrist never changes sides during a cue.
function changePose(D, b, now, t) {
  const P = D.change, start = D.settled, rise = b.mode === 'rise';
  if (CLIPS) {
    sample(CLIPS.settle, 0, 1, D.neutral, start);
    sample(CLIPS.strain, 0, b.strain / CLIPS.strain[0].len % 1, start, P);
  } else {
    P.x = P.y = P.turn = P.nod = P.sink = P.spin = 0; P.lean = -3;
    for (let i = 0; i < 5; i++) Object.assign(P.f[i], D.neutral.f[i]);
  }
  const gather = smooth(.03, 1, t), lift = smooth(.65, 2.55, t);
  const settle = smooth(3.55, 4.26, t), recoil = gather * (1 - lift);
  P.x = lerp(.3 * lerp(start.x, P.x, .45), 0, gather);
  P.lean = lerp(lerp(start.lean, P.lean, .45), rise ? 0 : -3, gather)
    + (rise ? 4 : 12) * recoil + (rise ? 0 : 1.6 * sin(now * 1.1) * settle);
  P.turn = lerp(start.turn, P.turn, .45) * (1 - gather);
  P.nod = lerp(lerp(start.nod, P.nod, .45), rise ? -8 : 8, gather) * (1 - lift);
  P.sink = lerp(start.sink, P.sink, .45) * (1 - gather) - .32 * recoil;
  P.y = lerp(start.y, P.y, .45) * (1 - gather);
  P.petals = b.aperture * (1 - smooth(rise ? 1.9 : .15, rise ? 3 : 1.15, t));
  P.spin = lerp(start.spin, P.spin, .45) * (1 - lift) - .48 * recoil;
  for (let i = 0; i < 5; i++) {
    const f = P.f[i], a = start.f[i], close = smooth(.08, 1.18, t);
    const open = rise ? 0 : smooth(1.10 + i * .30, 2.64 + i * .30, t);
    const stretch = sin(PI * open);
    f.curl = lerp(lerp(a.curl, f.curl, .45), rise ? 0 : 19, close)
      - 23 * open - 9 * stretch + settle * 4 * sin(now * 1.4 - i * .7);
    f.tip = lerp(lerp(a.tip, f.tip, .45), rise ? 0 : 24, close) - 17 * open - 10 * stretch;
    f.side = lerp(lerp(a.side, f.side, .45), rise ? 0 : FAN[i] * 6, close) * (1 - open) - FAN[i] * 4 * stretch;
    f.nip = lerp(lerp(a.nip, f.nip, .45), .79, close) - .64 * open + settle * .12 * sin(now * 2.2 + i * 1.9);
  }
  return P;
}
