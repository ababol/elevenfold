// The Pruning Hand, boss of level 9 (model by Astra: aurora/hand.glb and arm.glb). The rules say where it is, which side its cuff lies on, how high it is lifted, how far it is bent over, opened and in bloom.
import * as T from 'three';
import {figure, still, M} from './models.js';
import {flat} from './flat.js';
import {X, S, clamp01} from './kit.js';
import {halo, ribbon} from './magnets.js';
import {rig, sample, blend, rest, HAND_AT, FAN} from './hand-rig.js';
const {sin, cos, PI, max, min, exp} = Math;
const LUNGE = 1.4; // metres the whole machine throws itself forward in the slap, so that its fingers land where it hurts (TUNE.boss.swatReach)
let CLIPS = null; Promise.all(['boss', 'tide'].map(n => fetch(`moves/${n}-moves.json`).then(r => r.json()))).then(all => { CLIPS = Object.assign({}, ...all); }); // the moves of the hand, animated by Astra
export function hand() {
  const root = new T.Group(), side = new T.Group(), H = flat(figure('hand'), M.hand.solid), A = flat(figure('arm'), M.arm.solid); root.add(side); side.add(H.root, A.root); const pose = rig(T, H, A);
  const D = {root, side, H, A, pose, C: rest(), from: rest(), key: '', age: 0, mix: 1, parts: [H, A], flash: {w: 0}, hurt: {value: 0}, behind: {value: new T.Vector2(1, 0)}, seed: halo('#ffb12f', 5), light: new T.PointLight('#ffb040', 0, 12, 1.6)};
  D.light.layers.enable(1); D.seed.position.set(-0.46, 2.35, 2.2); D.light.position.set(-0.4, 2.3, 3.4); H.root.add(D.seed, D.light);
  D.shutter = new T.Mesh(new T.BoxGeometry(3.6, 2.3, 0.16), new T.MeshStandardMaterial({color: '#2c4650', metalness: 0.5, roughness: 0.45})); D.shutter.position.set(0, 1.4, 0.38); D.shutter.castShadow = true; side.add(D.shutter); D.spark = halo('#8ff0ff', 2.6); D.spark.position.set(0, 1.5, 0.6); side.add(D.spark);
  D.lit = (camera, renderer, pos, now) => { for (const f of D.parts) f.lit(camera, renderer, pos, now, 8); };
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
    case 'drink': return part('drink', 'drink', 1 - b.t / TIDE.drink);
    case 'open': return since('settle', 'settle');
    case 'jam': return {...since('strain', 'strain'), t: D.age / len('strain', 'strain') % 1};
    case 'idle': { const a = D.was === 'fall' && b.coat > 0.5 ? ['splash', 'land'] : AFTER[D.was]; return a && D.age < len(...a) ? since(...a) : null; }
  } return null;
}
export function poseHand(D, b, now, dt) {
  dt = min(dt, 0.1); const s = b.side < 0 ? 1 : -1, fell = b.mode === 'fallen' ? 1 - clamp01((b.crumble - 0.8) / (b.fell - 0.8)) : 0, drop = fell * fell * (3 - 2 * fell);
  D.root.position.set(X(b.x + b.side * HAND.wrist * (1 - drop)), b.lift * S - drop * 0.7, 0); D.side.scale.x = s; D.side.position.x = b.flash > 0.2 ? sin(now * 60) * 0.08 : 0;
  if (b.mode !== D.mode) { D.was = D.mode; D.mode = b.mode; D.age = 0; } let m = CLIPS && moveOf(D, b); const key = m ? m.key : 'rest'; if (key !== D.key || D.of !== b) { D.key = key; D.of = b; D.age = 0; D.from = D.C; D.mix = 0; m = CLIPS && moveOf(D, b); } else D.age += dt; D.mix = min(1, D.mix + dt / (m ? 0.1 : 0.35));
  let C = m ? sample(CLIPS[m.clip], m.n, m.t, m.clip === 'strain' ? sample(CLIPS.settle, 0, 1) : undefined) : rest(); const calm = !m || b.mode === 'open' ? 1 : 0; if (!m && b.coat) C.f.forEach((f, i) => { f.curl -= 34 * b.coat; f.tip -= 26 * b.coat; f.nip = 0.7 - 0.55 * b.coat; }); /* in its coat of iron it shows its claws */ // between its blows it breathes, and its fingers play
  C.lean += calm * (sin(now * 1.1) * 1.6 + clamp01(Math.abs(b.vx) / 160) * Math.sign(b.vx * b.side) * 7); C.f.forEach((f, i) => { f.curl += calm * sin(now * 1.4 - i * 0.7) * 4; f.nip = clamp01(f.nip + calm * 0.12 * sin(now * 2.2 + i * 1.9)); }); 
  if (m && m.clip === 'strain') C = blend(sample(CLIPS.settle, 0, 1), C, 0.45); // it pulls, but the seed stays where the rules let you hit it
  if (b.mode === 'open' || b.mode === 'jam') { C.x *= 0.3; C.petals = 0; } C.petals = max(C.petals, b.bloom); // the petals open only when the seed can be hurt
  if (m && m.clip === 'slap') { const part = CLIPS.slap[m.n].phase, u = m.t * m.t * (3 - 2 * m.t); C.x -= LUNGE * (part === 'strike' ? m.t * m.t : part === 'low' ? 1 : part === 'back' ? 1 - u : 0); }
  if (drop) { C.lean = 0; C.sink = 0; C.x = C.y = 0; C.f.forEach((f, i) => { f.curl = -43 * drop; f.tip = 14 * drop; f.side = FAN[i] * 20 * drop; f.nip = 0.2; }); }
  const P = D.C = blend(D.from, C, D.mix * D.mix * (3 - 2 * D.mix)); D.pose({...P, spin: P.spin + b.spin}); const J = D.H.J;
  if (drop) { D.H.root.rotation.set(-1.5 * drop, 0, D.H.root.rotation.z * (1 - drop)); D.H.root.position.set(HAND_AT[0] * (1 - drop), HAND_AT[1] - drop, HAND_AT[2] + drop); }
  D.H.seed.value = 0.35 + 0.65 * b.bloom; J.seed.scale.setScalar(0.42 + 0.58 * b.bloom + (b.jam ? 0.05 * sin(now * 9) : 0)); const glow = b.mode === 'fallen' ? 1 - drop * 0.6 : b.bloom; D.seed.material.opacity = 0.05 + 0.82 * glow; D.seed.scale.setScalar(3 + 3.2 * glow); D.light.intensity = 2 + 26 * glow;
  D.shutter.position.y = 1.4 + P.y - (1 - b.cuff) * 2.7; D.shutter.visible = b.cuff > 0.02; D.spark.visible = !!b.jam || b.mode === 'open'; D.spark.material.opacity = b.jam ? 0.95 : 0.35 + 0.25 * sin(now * 6); D.A.root.visible = drop < 0.98; if (drop) D.A.root.position.y = -drop * 5;
  for (const f of D.parts) { f.flash.w = D.flash.w; f.hurt.value = D.hurt.value; f.behind.value.copy(D.behind.value); f.hot.value = ['swatWarn', 'liftWarn', 'snip', 'swat', 'fall'].includes(b.mode) ? 1 : 0; }
}
