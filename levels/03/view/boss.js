// The Gate Rook, boss of level 3: a bronze bird as high as a house with a turbine in its chest (model by Astra: wood/boss.glb).
// The rules say where it stands and what it does (boss.mode, boss.t); every joint is worked out here from that. Its front is +z before it is turned along the road.
import * as T from 'three';
import {figure, M} from './models.js';
import {flat} from './flat.js';
import {leg, spot} from './foes.js';
import {split} from './parts.js';
import {createRookMotion} from './rook-motion.js';
import {carry, grow} from './rook-phases.js';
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
  const tree=!b.arm&&!!f.grow, flip=tree&&b.face>0; // with the wing of wood the whole bird is mirrored when it looks right, so that this wing is always on the far side
  s.vx = dt>0 && o.x!=null ? (b.x-o.x)/(20*dt) : 0;
  s.vy = dt>0 && o.y!=null ? (o.y-b.y)/(20*dt) : 0;
  o.x=b.x; o.y=b.y;
  if (o.mode!==b.mode) { o.swept=o.mode==='beatWarn'&&b.mode==='idle'; o.mode=b.mode; o.length=max(0,b.t); }
  s.length = b.mode==='breathe' ? b.long+.1 : b.mode==='beatWarn' ? T0.beatWarn*(b.full?.8:1) : T0[b.mode] || o.length;
  if (b.mode==='fallen') { s.t=b.crumble; s.length=1.6; }
  // Turn into the return leg during the stall. The rule still needs
  // its velocity sign for movement, damage and falling feathers.
  const dive=fly&&b.phase>1?b.dive||0:0, low=fly&&b.phase>1?b.low||0:0;
  if((dive||low)&&b.way)s.face=Math.sign(b.way[2]-b.way[1])||b.face;
  const face=s.face; if(tree){s.vx*=-face;s.face=-1;}
  m.update(dt,s); s.face=face;
  o.height=o.base+m.body.y; o.pitch=m.body.pitch; o.roll=m.body.roll; const heavy=f.grow?carry(f,b,d)*(b.phase>1):0;
  const spin=m.turbine.speed, k=1-b.t/T0.hop, feet=o.feet, stab=name==='stab';
  const air=fly ? soft((T0.fly-b.t-.10)/.22)*(1-soft((.5-b.t)/.45)) : hop ? soft(k/.14)*(1-soft((k-.81)/.15)) : 0;
  const gust=b.mode==='beatWarn', coil=b.mode==='hopWarn', spread=b.mode==='flyWarn', aim=b.mode==='stabWarn';
  const warning=gust||coil||spread||aim||b.mode==='rainWarn';
  const tuck=soft(dive*3)*(1-soft(low*4)), reach=soft(low*2);
  const thrust=aim?soft((.125-b.t)/.113):stab?1:0;
  const t=T0.stabWarn-b.t;
  // Two arcs of the leading talons, then catch the weight under the thrust.
  const paw=aim?soft(t/.16)*(1-soft((t-.663)/.090)):0;
  const rake=soft((t-.18)/.12)-soft((t-.3)/.13)+soft((t-.45)/.12)-soft((t-.57)/.105);
  feet[0]=mix((2.52-.49*rake)*paw,.7,thrust); feet[2]=-.3*thrust;
  // The rain crouch sits back on the rear leg, front claw anchored.
  if(b.mode==='rainWarn')feet[0]=-o.shift;
  const push=hop?1-soft((s.length-b.t)/.16):0;
  const fast=stab?42:aim?31:warning?21:b.slammed?30:b.flash||b.flinch?22:b.breathing||name==='stoop'?9:7;
  const body = spot(f, 'body'), g = {'@body': [0, o.height - body.y, 0], body: [o.pitch, 0, o.roll]}; f.J.body.position.set(body.x, o.height, body.z); f.J.body.rotation.set(o.pitch, 0, o.roll);
  for(let i=0;i<2;i++){
    const n=i?'R':'L', F=spot(f,'claw'+n), w=o.legs[n] ||= [0,0,0], q=1-exp(-d*(hop?(b.t<.32?29:16):fast));
    const toes=gust?.38*soft(b.t/.12):coil?.23:spread?.13*soft((.15-b.t)/.13):.32*push;
    const plant=aim&&!i&&t>.68?1-exp(-d*59):q;
    w[0]+=(mix(feet[i*2],-.78+.85*tuck+2.06*reach,air)-w[0])*q;
    w[1]+=((i?0:paw*(1.49-1.08*rake))+(1.05+.67*tuck-.64*reach)*air-w[1])*plant;
    w[2]+=(mix(toes-(i?0:paw*(.38-.34*rake)),.73-.61*tuck-1.09*reach,air)-w[2])*plant;
    // Tip of the long talon is 1.37 m ahead of the bearing.
    const toe=sin(w[2]), heel=max(0,max(1.37*toe-.012,1.003*toe)-w[1]);
    leg(f,g,'body','thigh'+n,'shin'+n,[F.x,0,F.z],0,w[1]+heel,w[0],'claw'+n,w[2]);
    for(const k of ['thigh','shin','claw'])f.J[k+n].rotation.set(...g[k+n]);
  }
  o.spin += (spin - o.spin) * (1 - exp(-d * 4)); o.turn += o.spin * d; f.J.turbine.rotation.z = o.turn;
  const sweep=gust||o.swept&&b.slammed>.22;
  const turn=aim?mix(.035,.08,thrust):b.mode==='rainWarn'?.17:spread?1.21:
    sweep||coil?.17:dive||stab?.08:b.breathing||name==='stoop'?.2:.32;
  const yaw=(s.face>0?1:-1)*(PI/2-turn);
  if(o.yaw===null)o.yaw=yaw;
  const step=(yaw-o.yaw)*(1-exp(-d*(dive?31:warning||stab?18:hop?9:5)));
  o.yaw+=clamp(step,-19*d,19*d);
  f.root.rotation.y=o.yaw; const size=f.grow?f.grow.size:1; f.root.scale.set(tree&&o.yaw>0?-size:size,size,size);
  const shift=sweep?.33:aim?mix(-.59-.76*soft(t/.14)*(1-soft((t-.634)/.069)),SHIFT.stab,thrust):b.mode==='rainWarn'?-1.32:
    coil?-.23:spread?-.25:b.mode==='stoop'?SHIFT.stoop:SHIFT[name]||(b.breathing?SHIFT.breathe:0), more=heavy*(b.mode==='stoop'||b.breathing?-1.75:aim?-.5:stab?1:0);
  const weight=warning?soft((s.length-b.t)/.104):b.mode==='stoop'?soft((s.length-b.t-.08)/.25):1;
  o.shift+=(shift+more-o.shift)*(1-exp(-d*weight*(stab||thrust?30:warning?20:b.mode==='stoop'?10:6)));
  f.shift=o.shift*sin(o.yaw);
  // armour it loses on the way: the back plate, then one on each shoulder
  const life = 1 - bossHurt(); [['plate2', 0.8], ['plate0', 0.6], ['plate1', 0.4]].forEach(([n, at]) => f.J[n].scale.setScalar(life > at ? 1 : 0.0001)); f.J[LOST].scale.setScalar(b.arm ? 1 : 0.0001);
  if(f.grow)grow(f,b,now,d);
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
