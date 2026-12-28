// The White Archer, boss of level 11: a huntress on the body of a white greyhound, taller than the tents (model and movements by Astra: hunt/archer.glb, hunt-archer.js).
// The rules say where she stands and what she does (boss.mode, boss.t); her front is +z before she is turned along the ride.
import * as T from 'three';
import {wakeOf} from './eye.js';
import {turnGuard} from './hunt-back.js';
import {drawn} from './figure.js';
import {createMotion} from './hunt-motion.js';
import {turned, sideOn} from './forms3.js';
const {PI, min, max, abs, exp} = Math;
export function archer() { const f = drawn('boss'); f.motion = createMotion(T, f.J, 'archer'); f.s = {mode: '', t: 0, length: 1, speed: 0, run: 0, ground: true, vy: 0, aim: 0, holds: true, seed: 0.3}; f.yaw = null; return f; }
// From the rules to the names the movements know. Her first arrow is a full draw.
function doing(b, o, walks) {
  const t = b.long - b.t; o.fixed = null;
  if (b.mode === 'idle' || b.mode === 'roam') return walks && b.form !== 'bow' ? 'walk' : 'roam';
    return b.mode;
}
// Read the rule clock even on the first frame of hit stop.
function counter(o, b) {
  o.struck = b.mode === 'open' ? b.struck : null;
  o.side = b.face;
  if (b.mode !== 'dread' && b.mode !== 'open') return;
  o.t = max(0, b.long - b.t);
  const a = back?.a ?? o.struck?.a;
  o.impact = a == null ? -1 : Math.cos(a) * b.face;
  o.rise = a == null ? 0 : -Math.sin(a);
}
export function poseArcher(f, b, now, dt, forms) {
  f.s.sleep = null;
  if (b.form !== 'archer') return poseWild(f, b, dt, forms); if (f.s.garden || f.s.wild) { f.s.garden = f.s.wild = false; f.rig.rotation.y = 0; f.root.scale.x = 1; f.yaw = null; f.s.mode = ''; }
  const o = f.s, d = min(dt, 0.1), walks = abs(b.speed) > 8, mode = firstHunt(b) ? 'roam' : doing(b, o, walks), first = !o.mode;
  const sweeping = mode === 'sweepWarn' || mode === 'sweep';
  const yaw = (b.face > 0 ? 1 : -1) * (PI / 2 - (mode === 'gallop' ? 0.12 : 0.34));
  if (mode !== o.mode) {
    f.cutSweep = mode === 'open' && (o.mode === 'sweepWarn' || o.mode === 'sweep');
    if (mode === 'dread' || f.cutSweep) f.beforeGuard = f.yaw;
    o.mode = mode; o.t = 0; o.length = max(0.1, b.mode === 'fallen' ? 2.4 : b.long || b.t);
  } else o.t += d;
  if (o.fixed) [o.t, o.length] = o.fixed;
  o.speed = abs(b.speed) * 0.05; o.run = b.step * 0.05; o.phase = b.phase; const from = bowAt(); o.aim = Math.atan2(from.y - (p.y - 20), max(30, abs(p.x - from.x))); // how far she aims up (+) or down (-)
  if (sweeping) {
    // Keep the outside hand on the camera side through a change of
    // direction. The rules lock her facing a quarter second before release.
    o.t = max(0, b.long - b.t);
    if (mode === 'sweepWarn') {
      const start = f.sweepTime == null || o.t < f.sweepTime;
      if (start || f.sweepFace !== b.face) {
        f.sweepFrom = f.yaw ?? yaw;
        f.sweepTurn = start ? 0 : o.t;
        f.sweepFace = b.face;
      }
      f.sweepTime = o.t;
      f.yaw = turnGuard(f.sweepFrom, yaw, (o.t - f.sweepTurn) * 1.8);
    } else f.yaw = yaw;
    o.flank = f.yaw / (PI / 2 - .34);
  } else f.sweepTime = null;
  counter(o, b);
  const u = o.t / o.length; if (f.J.arrow) f.J.arrow.visible = mode === 'draw' && u >= 0.55;
  if (b.mode === 'roam' || firstHunt(b)) {
    const w = wakeOf(b);
    o.up = w.asleep ? -1 : b.woke ?? b.long - b.t;
    o.sleep = LEVEL.doze(now - max(0, o.up), w.lit);
    o.t = 0;
    f.yaw = null;
    f.motion.reset(o);
  } else {
    if (first) f.motion.reset(o);
    f.motion.update(d, o);
  }
  if (mode === 'dread' || f.cutSweep) f.yaw = turnGuard(f.beforeGuard ?? yaw, yaw, o.t);
  else if (f.yaw === null || mode === 'open') f.yaw = yaw;
  else if (!sweeping) f.yaw += (yaw - f.yaw) * (1 - exp(-d * 6));
  f.root.rotation.y = f.yaw;
  const life = b.mode === 'fallen' ? 0 : 1 - bossHurt(); for (const [n, at] of [['plate0', 0.67], ['plate1', 0.34]]) f.J[n]?.scale.setScalar(life > at ? 1 : 0.0001); // armour she loses on the way
}
// Parts 2 and 3 (view/forms3.js). In part 3 she is moved as if she always looked left; looking right is the mirror image, with the bow she holds.
function poseWild(f, b, dt, forms) {
  const o = f.s, d = min(dt, 0.1); if (b.form === 'stag' && !['ram', 'rise', 'burst'].includes(b.mode)) { o.mode = ''; return; } // inside the stag
  const garden = sideOn(b), mode = b.mode === 'idle' ? 'roam' : b.mode, first = !o.mode || garden !== !!o.garden; o.wild = true; o.garden = garden; o.face = -1; o.mode = mode; o.phase = b.phase; o.hits = b.hits; o.length = mode === 'fallen' ? 4.35 : b.long || 1;
  if (mode === 'fallen') o.t = o.was === 'fallen' ? o.t + d : 0; else o.t = max(0, b.long - b.t); o.was = mode; o.speed = mode === 'gallop' ? abs(b.speed) * 0.05 : 0; o.run = b.step * 0.05; o.aim = Math.atan2(-Math.sin(b.aim), abs(Math.cos(b.aim))); if (f.J.arrow) f.J.arrow.visible = false;
  counter(o, b);
  if (first) f.motion.reset(o); else f.motion.update(d, o);
  if (garden) { f.root.rotation.y = 0; f.rig.rotation.y = -turned; f.root.scale.x = forms.turn(b, dt); f.yaw = b.face * turned; }
  else { const yaw = b.face * turned; if (f.yaw === null) f.yaw = yaw; f.yaw += (yaw - f.yaw) * (1 - exp(-d * 6)); f.rig.rotation.y = 0; f.root.scale.x = 1; f.root.rotation.y = f.yaw; }
  for (const n of ['plate0', 'plate1']) f.J[n]?.scale.setScalar(b.mode === 'fallen' || bossHurt() >= (n === 'plate0' ? 0.33 : 0.66) ? 0.0001 : 1);
}
