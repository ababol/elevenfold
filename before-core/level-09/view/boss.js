// The Gate Rook, boss of level 3: a bronze bird as high as a house with a turbine in its chest (model by Astra: wood/boss.glb).
// The rules say where it stands and what it does (boss.mode, boss.t); every joint is worked out here from that. Its front is +z before it is turned along the road.
import * as T from 'three';
import {figure, M} from './models.js';
import {flat} from './flat.js';
import {leg, spot} from './foes.js';
import {split} from './parts.js';
import {createRookMotion} from './rook-motion.js';
const {PI, sin, cos, min, max, abs, exp} = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), mix = (a, b, t) => a + (b - a) * t, soft = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const LOST = 'wingR2'; // the part of a wing that breaks off before the last phase
const SHIFT = {stoop:-2.3, breathe:-2.3, stab:.6};
export function rook() {
  const f = flat(figure('boss'), M.boss.solid);
  f.life = {name:'', t:0, spin:0, turn:0, yaw:null, shift:0, legs:{}, feet:[0,0,0,0],
    base:f.J.body.position.y, motion:createRookMotion(T,f.J), state:{}};
  return f;
}
export function poseRook(f, b, now, dt) {
  const o = f.life, d = min(dt, 0.1), T0 = TUNE.boss, name = b.mode === 'fallen' ? 'fallen' : b.stabbed > 0 ? 'stab' : b.slammed > 0 && b.mode !== 'hop' && b.mode !== 'fly' ? 'beat' : b.flash > 0 ? 'hurt' : b.flinch > 0 ? 'flinch' : b.mode;
  if (name !== o.name) { o.name = name; o.t = 0; } else o.t += d;
  const s = Object.assign(o.state,b), m = o.motion, fly = b.mode==='fly', hop = fly || b.mode==='hop';
  s.vx = dt>0 && o.x!=null ? (b.x-o.x)/(20*dt) : 0;
  s.vy = dt>0 && o.y!=null ? (o.y-b.y)/(20*dt) : 0;
  o.x=b.x; o.y=b.y;
  if (o.mode!==b.mode) { o.mode=b.mode; o.length=max(0,b.t); }
  s.length = b.mode==='breathe' ? b.long+.1 : b.mode==='beatWarn' ? T0.beatWarn*(b.full?.8:1) : T0[b.mode] || o.length;
  if (b.mode==='fallen') { s.t=b.crumble; s.length=1.6; }
  m.update(dt,s);
  o.height=o.base+m.body.y; o.pitch=m.body.pitch; o.roll=m.body.roll;
  const spin=m.turbine.speed, k=1-b.t/T0.hop, feet=o.feet, stab=name==='stab';
  const air=fly ? soft((T0.fly-b.t-.10)/.22)*(1-soft((.5-b.t)/.45)) : hop ? soft(k/.14)*(1-soft((k-.82)/.18)) : 0;
  feet[0]=stab?.7:name==='stabWarn'?.25*soft((T0.stabWarn-b.t)/(.6*T0.stabWarn)):0; feet[2]=stab?-.3:0;
  const fast=stab?42:b.slammed?30:b.flash||b.flinch?22:name==='stabWarn'?14:b.breathing||name==='stoop'?9:7;
  const body = spot(f, 'body'), g = {'@body': [0, o.height - body.y, 0], body: [o.pitch, 0, o.roll]}; f.J.body.position.set(body.x, o.height, body.z); f.J.body.rotation.set(o.pitch, 0, o.roll);
  ['L', 'R'].forEach((n, i) => { const F = spot(f, 'claw' + n), w = o.legs[n] ||= [0, 0, 0], want = [mix(feet[i * 2], -0.78, air), 1.05 * air, 0.73 * air], q = 1 - exp(-d * (hop ? 16 : fast)); want.forEach((v, k) => w[k] += (v - w[k]) * q); leg(f, g, 'body', 'thigh' + n, 'shin' + n, [F.x, 0, F.z], 0, w[1], w[0], 'claw' + n, w[2]); for (const k of ['thigh', 'shin', 'claw']) f.J[k + n].rotation.set(...g[k + n]); });
  o.spin += (spin - o.spin) * (1 - exp(-d * 4)); o.turn += o.spin * d; f.J.turbine.rotation.z = o.turn;
  const yaw = (b.face > 0 ? 1 : -1) * (PI / 2 - (name === 'stab' ? 0.08 : b.breathing || name === 'stoop' ? 0.2 : 0.32)); if (o.yaw === null) o.yaw = yaw; o.yaw += (yaw - o.yaw) * (1 - exp(-d * (hop ? 9 : 5))); f.root.rotation.y = o.yaw;
  o.shift += ((SHIFT[name] || (b.breathing ? SHIFT.breathe : 0)) - o.shift) * (1 - exp(-d * (name === 'stab' ? 30 : 6))); f.shift = o.shift * sin(o.yaw);
  // armour it loses on the way: the back plate, then one on each shoulder
  const life = b.mode === 'fallen' ? 0 : 1 - bossHurt(); [['plate2', 0.8], ['plate0', 0.6], ['plate1', 0.4]].forEach(([n, at]) => f.J[n].scale.setScalar(life > at ? 1 : 0.0001)); f.J[LOST].scale.setScalar(b.arm ? 1 : 0.0001);
}
// The wing that broke off: only the triangles of its joints, turning about the shoulder. It falls beside the road and stays there.
export function brokenWing() {
  if (!M['boss-wing']) { const src = M.boss; split('boss', LOST, 'boss-wing'); M['boss-wing'].solid = src.solid.map((g, i) => { const q = g.clone(); q.setIndex(M['boss-wing'].solid[i].index); return q; }); } // still in its old place: it moves by the same joints
  const f = flat(figure('boss-wing'), M['boss-wing'].solid), at = spot(f, LOST), turn = new T.Group(); f.root.remove(f.rig); f.rig.position.copy(at).negate(); turn.add(f.rig); f.root.add(turn); f.turn = turn; f.high = at.y; f.age = 0; f.lie = lying(at); return f;
}
// How it comes to rest: flat on the ground, its long side along the road. The wing's own axes are found from its points.
let bed = null;
function lying(at) {
  if (bed) return bed; const g = M['boss-wing'].solid[0], pos = g.attributes.position, pts = [], mid = new T.Vector3();
  for (const i of new Set(g.index.array)) { const v = new T.Vector3().fromBufferAttribute(pos, i).sub(at); pts.push(v); mid.add(v); } mid.divideScalar(pts.length);
  const axis = (skip, v = new T.Vector3(0.3, 0.5, 0.8)) => { for (let n = 0; n < 24; n++) { const w = new T.Vector3(); for (const q of pts) { const d = q.clone().sub(mid); w.addScaledVector(d, d.dot(v)); } if (skip) w.addScaledVector(skip, -w.dot(skip)); v = w.normalize(); } return v; }; // the longest direction, by repeated multiplication
  const long = axis(), wide = axis(long), up = new T.Vector3().crossVectors(wide, long); if (up.y < 0) { up.negate(); wide.negate(); }
  const q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(long, up, wide.clone()).transpose()); const low = Math.min(...pts.filter((_, i) => i % 5 === 0).map(v => v.clone().applyQuaternion(q).y));
  return bed = {q, y: -low - 0.05};
}
const start = new T.Quaternion();
export function dropWing(f, dt) { f.age += dt; const t = f.age, fall = min(1, t / 0.7), hop = t > 0.7 && t < 1.1 ? sin((t - 0.7) / 0.4 * PI) * 0.4 : 0, tip = soft((t - 0.1) / 0.8); f.turn.position.y = mix(f.high, f.lie.y, fall * fall) + hop; f.turn.quaternion.slerpQuaternions(start, f.lie.q, tip); }
