// The Binding Griffin, boss of level 10 (model by Astra: silk/boss.glb, movements by Astra: view/griffin-motion.js).
// The rules say where it stands and what it does (boss.mode, boss.t, boss.beak). Here that is turned into the movements of the model: a warning in the rules is followed by the movement itself, and the head brings the beak to the height at which the rules let it be hit.
import * as T from 'three';
import {figure, M} from './models.js';
import {flat} from './flat.js';
import {binding} from './waking.js';
import {createGriffinMotion} from './griffin-motion.js';
import {windPose} from './griffin-wind.js';
const {PI, max} = Math;
const YAW = 1.36, BACK = 0.8; // turned a little towards you; its middle lies behind the place of the rules, so that the beak is where they say
const LAST = {turn: 0.55, sweep: 0.4, quill: 1.2, land: 0.5, hurt: 0.6, roar: 1.4, stamp: 0.5, flock: 0.9}, AFTER = {turnWarn: 'turn', sweepWarn: 'sweep', quillWarn: 'quill', pounce: 'land', stampWarn: 'stamp', flockWarn: 'flock'}, EARLY = {sweepWarn: 0.08, quillWarn: 0.16, stampWarn: 0.23, flockWarn: 0.18}; // the claw and the first quill come this long after the movement starts
export function griffin(name = 'boss') {
  const f = flat(figure(name), M.boss.solid); f.deep = 0; f.motion = createGriffinMotion(T, f.J, {offset: 0, windPose}); f.tip = new T.Vector3();
  if (name === 'boss') f.binding = binding(f, M.boss.solid);
  f.life = {of: null, yaw: 0, mode: '', open: 0, length: 1, act: null, left: 0, flash: 0, x: 0, y: 0}; return f;
}
// What it shows now: the movement that is still running, or else what the rules say.
function showing(o, b, dt) {
  const start = act => { o.act = act; o.left = LAST[act]; }; if (o.act) { o.left -= dt; if (o.left <= 0) o.act = null; }
  if (b.mode !== o.mode) { if (AFTER[o.mode] && b.mode === 'idle' && o.act !== AFTER[o.mode]) start(AFTER[o.mode]); else if (b.mode !== 'idle') o.act = null; o.mode = b.mode; o.length = max(b.t, 0.01); }
  if (EARLY[b.mode] && b.t <= EARLY[b.mode] && !o.act) start(AFTER[b.mode]);
  if (b.flash > o.flash && b.mode !== 'fallen' && b.mode !== 'roar') start('hurt'); if (b.mode === 'blade') return ['foldWarn', 0, 1]; /* stays folded while the blade is drawn in its place */ o.flash = b.flash;
  if (b.mode === 'fallen') return ['fallen', 1, 1]; if (o.act) return [o.act, o.left, LAST[o.act]];
  if (b.mode === 'idle') return [b.guard ? 'guard' : headDown(b) ? 'low' : 'high', 3, 3]; if (b.mode === 'roam') return ['idle', 3, 3]; return [b.mode, max(0, b.t), o.length];
}
export function poseGriffin(f, b, now, dt) {
  const o = f.life, yaw = (b.face > 0 ? 1 : -1) * YAW, fresh = o.of !== b; if (fresh) Object.assign(o, {of: b, yaw, mode: b.mode, length: max(b.t, TUNE.boss[b.mode] || 0, 0.01), act: null, flash: 0, x: b.x, y: b.y});
  if (f.binding && nesting(b)) {
    o.mode = b.mode; o.act = null; o.open = o.flash = 0; o.yaw = -YAW; o.x = b.x; o.y = b.y;
    f.root.rotation.set(0, o.yaw, 0); f.rig.position.z = -BACK;
    f.binding(b, now); f.root.updateMatrixWorld(true); return;
  }
  if (b.mode === 'blade' || b.mode === 'foldWarn') o.turned = false; else if (b.mode === 'unfold' && !o.turned) { o.turned = true; o.yaw = yaw; } /* as flat paper it turns round at once: seen from the front it would vanish */ o.yaw += (yaw - o.yaw) * (1 - Math.exp(-dt * 7)); f.root.rotation.set(0, o.yaw, 0);
  let [mode, t, length] = showing(o, b, dt);
  if (mode === 'gustWarn') length = TUNE.boss.gustWarn;
  if (mode === 'low' && b.phase === 1 && (b.blown > 0 || o.wind === b)) {
    const age = b.blown > 0 ? .3 - b.blown : TUNE.boss.gap[0] + 1 - b.t;
    if (age >= 0 && age < .45) { mode = 'gust'; length = .45; t = length - age; o.wind = b; }
    else o.wind = null;
  } else o.wind = null;
  const free = ['roam', 'roar', 'pounce', 'fallen', 'turnHall', 'lampsOut', 'blade', 'foldWarn'].includes(b.mode), step = max(dt, 1 / 240);
  const s = {mode, t, length, vx: b.mode === 'blade' ? 0 : (b.x - o.x) / 20 / step, vy: (o.y - b.y) / 20 / step, phase: b.phase, face: b.face, side: -b.face, headY: free ? undefined : b.beak / 20, flash: b.flash}; o.x = b.x; o.y = b.y;
  if (fresh) f.motion.reset(s); else if (dt > 0 || mode === 'gustWarn' || mode === 'gust') f.motion.update(dt, s);
  const open = b === boss && beakOpen() ? 1 : 0; o.open = fresh ? open : o.open + (open - o.open) * (1 - Math.exp(-dt * 14)); f.J.jaw.rotation.x += o.open * (0.62 + 0.08 * Math.sin(now * 7)); // wide open exactly while it can be hurt
  f.rig.position.z = -BACK; f.root.updateMatrixWorld(true);
}
export const beakOf = f => f.J.beakTip.getWorldPosition(f.tip); // for its light: always at the tip that is drawn
