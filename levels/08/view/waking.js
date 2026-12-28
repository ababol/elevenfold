import {wakeOf} from './wake.js';
import {X} from './kit.js';
const unit = {x:1,y:1,z:1}, mix = (a,b,t) => a+(b-a)*t;
const {sin, PI, min, max} = Math;
// The names are prepared once. A chain runs from shoulder to tip.
const chain = name => [name+'1',name+'2',name+'3',name+'4',name+'5'];
const arms = ['armA','armB','armC','armD','armE','armF'].map(chain);
const feelers = ['longL','longR'].map(chain), hood = {};

function restPose(f) {
  for (const j of f.joints) {
    const bone = f.J[j.name];
    bone.rotation.set(0,0,0);
    bone.position.fromArray(j.at);
    bone.scale.setScalar(1);
  }
  f.season.value.set(0,0,0);
}

// A developer jump can skip the entire exit from the pose. A normal
// handoff keeps the final rotations, which already play the idle motion.
export function leaveSleep(f,b) {
  if (!f.doze || b.mode === 'roam' || b.mode === 'roar' && b.phase === 1) return;
  if (f.doze !== 'settled' || b.mode !== 'idle' || b.phase !== 1 || b.woke == null) {
    restPose(f);
    f.life.shine = undefined;
    f.life.yaw = null;
  }
  f.season.value.set(0,0,0);
  f.doze = false;
}

export function sleeping(f, b, now, hoodAngle) {
  const J = f.J, o = f.life;
  if (!f.doze || b.mode==='roam' && o.name!=='roam') {
    restPose(f);
    o.off1 = o.off2 = o.off3 = 0;
    o.go = o.tuck = o.spin = o.t = o.look[0] = o.look[1] = 0;
    o.move = null; o.x = b.x;
    f.rig.position.set(0,0,0); f.rig.rotation.set(0,0,0);
    f.root.rotation.y = o.yaw = .27 - PI/2;
    f.root.scale.setScalar(TALL);
    f.ahead = f.shift * sin(o.yaw);
    f.hurt.value = 0;
    for (let i=1;i<=3;i++) J['crack'+i].scale.setScalar(.0001);
  }
  o.name = b.mode;
  const w = wakeOf(b), clock = w.asleep ? now : now-w.up;
  f.doze = w.up >= 2.15 ? 'settled' : 'sleeping';
  nautShell(b,now,w.up,hood);
  const {stir, shock, search, blink, flare} = hood;
  const t = ((b.lastLit || w.lit)-EYE.knocks[1])*EYE.wake;
  const air = nautBreath(clock), swell = nautBreath(clock-.24);
  J.body_mesh.scale.set(1+.025*air,.795+.033*air,.86);
  J.body_mesh.position.y = -.5+.06*air+.03*stir+.08*shock;
  J.body.rotation.x = hood.body;
  J.body.position.y = 1.9+hood.high;
  J.shell.position.y = hood.shellY;
  J.shell.rotation.set(hood.roll,0,.02*sin(now*.8)*hood.lift);
  J.head.position.set(0,hood.y-1.9-2.55,hood.z-.06-.955);
  J.hood.rotation.x = hood.angle;
  J.hood.scale.set(1.12,1.21,1);
  J.eyeL.scale.set(1,.001+.61*blink,1);
  J.eyeR.scale.copy(J.eyeL.scale);
  J.pupilL.rotation.y = -.16*blink;
  J.hole.scale.setScalar(o.shine = .24+.09*swell+.44*stir+.27*shock+.77*flare);
  // The flat material's existing glow multiplier for the upper shell.
  f.season.value.set(2,1,.19+.1*swell+.4*stir+.44*shock+1.6*flare);
  f.open = false;
  for (let i=0;i<6;i++) {
    const n=arms[i], a=J[n[0]];
    const reach = i===2 ? search : 0;
    a.position.y = -.53 + .18*(i%3) + .09*air+.3*shock+.2*stir;
    a.position.z = 2.83 + .82*reach;
    a.rotation.y = -.5*reach;
    a.scale.setScalar(.59+.15*stir+.83*reach);
    a.rotation.x = .28-.065*air-.36*shock-.28*reach;
    J[n[1]].rotation.x = -.52+.49*reach;
    J[n[2]].rotation.x = -1+reach*(1+.7*sin(t*12));
  }
  for (let i=0;i<2;i++) {
    const n=feelers[i], a=J[n[0]];
    a.position.y = -.63+.06*air+.32*shock;
    a.scale.setScalar(.39+.22*stir+.13*shock);
    a.rotation.x = -.35;
    for (let i=2;i<=5;i++) J[n[i-1]].rotation.x = .88;
  }
  if (!w.asleep) rise(f,b,now,w.up,hoodAngle);
}

// The last pulse goes inwards for a fifth of a second. Then the cap
// comes off, the shell rocks upright and the wrists follow the shoulders.
function rise(f,b,now,u,HOOD) {
  const J=f.J, o=f.life, br=sin(now*1.1);
  const {brace,lift,crest,threat,loose}=hood, snap=nautEase(u,.19,.32);
  const mantle=J.body_mesh;
  mantle.scale.lerp(unit,lift);
  mantle.position.y*=1-lift;
  J.head.position.y=mix(J.head.position.y,.87,snap)-.26*brace+.4*nautPulse(u,.19,.39,.83);
  J.head.position.z=mix(J.head.position.z,1.9,snap)-.23*brace+.46*threat;
  J.head.rotation.x=.03*br*loose-.21*nautPulse(u,.18,.39,.96)-.09*threat;
  J.jaw.rotation.x=(.06+.05*br)*lift+.57*nautPulse(u,.29,.59,1.75);
  const fly=nautPulse(u,.185,.365,1.46);
  J.hood.scale.lerp(unit,snap);
  J.hood.rotation.x=mix(J.hood.rotation.x,.02*br+HOOD*nautEase(b.hood,0,1)*nautEase(u,.81,1.6),snap)+.13*brace-.6*fly-.18*threat;
  const startled=nautPulse(u,.20,.33,1.14);
  const wide=nautEase(u,.202,.287);
  J.eyeL.scale.set(1+.12*startled,.001+.999*wide+.38*startled,1+.2*startled);
  J.eyeR.scale.copy(J.eyeL.scale);
  o.look[0]=loose*Math.min(.45,Math.max(-.45,-Math.atan2((b.y-p.y)*.05-1.7,max(1,(p.x-b.x)*b.face*.05-4))));
  J.pupilL.rotation.set(0,-.14-.085*threat,-.2*o.look[0]);
  J.pupilR.rotation.set(0,.14+.085*threat,.2*o.look[0]);
  const flash=nautPulse(u,.21,.4,1.15);
  o.shine=mix(o.shine,b.hood<.35?min(1.2,1.12+.12*sin(now*5)):.62,lift)+.62*flash;
  J.hole.scale.setScalar(o.shine);
  f.season.value.set(2,1,mix(f.season.value.z,1,snap)+1.4*flash);
  f.open=(u<1 || b.hood<.35) && u>.19;
  f.light=(nautEase(u,.19,.35)+.63*flash)*(1-nautEase(b.hood,0,1)*nautEase(u,.5,1));
  f.homeGlow=nautEase(u,.84,1.77);
  for(let i=0;i<6;i++) {
    const n=arms[i], e=i<3?1:-1, j=i%3, wave=now*(1.3+j*.23)+i*1.9;
    const t=u-.055*j-(i>=3?.04:0);
    const fan=nautEase(t,.32,.72), reach=fan*(1-nautEase(t,.77,.99));
    const a=J[n[0]], m=J[n[1]], tip=J[n[2]];
    a.position.y=mix(a.position.y,-.11+.2*j,fan);
    a.scale.lerp(unit,fan);
    a.scale.z+=.51*reach;
    a.position.z+=.78*reach;
    a.rotation.set(mix(a.rotation.x,.1*sin(wave)*loose,fan)-reach*(.44+.25*j)-.12*crest,
      e*(reach*(.17+.11*j)+.09*sin(wave*.8)*loose),0);
    m.rotation.set(mix(m.rotation.x,.16*sin(wave-.9)*loose,fan)-.18*nautPulse(t,.46,.74,1.035),
      e*.1*sin(wave*.7-.6)*loose,0);
    tip.rotation.x=mix(tip.rotation.x,.26*sin(wave-1.8)*loose,nautEase(t,.54,1.18))+.51*reach;
  }
  for (let j=0;j<2;j++) {
    const n=feelers[j], e=j===0?1:-1, a=J[n[0]], spread=nautEase(u,.32,.94);
    a.position.y=mix(a.position.y,.2,spread);
    a.scale.lerp(unit,spread);
    for(let i=1;i<=5;i++) {
      const part=J[n[i-1]], wave=now*.9+e-i*.75;
      const t=u-.055*i, extend=nautEase(t,.24,.64);
      part.rotation.set(mix(part.rotation.x,.05*sin(wave)*loose,extend)+.14*nautPulse(t,.27,.54,.88),
        -e*(.06*sin(wave*.8)*loose+.13*nautPulse(t,.31,.64,1.15)),0);
    }
  }
}

// Feed the trench's existing batch of tiny bubbles.
export function exhale(b, now, mini, D, n, limit) {
  const age = (now+3)%4;
  if (age < 2.8 && n < limit) {
    D.position.set(X(b.x)-TALL*(7.44+.38*age+.13*sin(5*age)),1.6+age*2.9,2.1);
    D.scale.setScalar(.33*min(1,age*5,(2.8-age)*4));
    D.updateMatrix(); mini.setMatrixAt(n++,D.matrix);
  }
  const t = ((b.lastLit || b.lit || 0)-EYE.knocks[0])*EYE.wake, strength = nautStrength(b);
  for (let i=0;i<6 && strength && n<limit;i++) {
    const u=t-.06-.042*i;
    if (u<=0 || u>.89) continue;
    D.position.set(X(b.x)-TALL*(7.23+(1.8+.41*i)*sin(u*2.55)+.23*sin(8*u+i)),1.8+u*(8-.91*i),3);
    D.scale.setScalar((.24+.16*(i%2))*strength*min(1,u*14,(.89-u)*6));
    D.updateMatrix(); mini.setMatrixAt(n++,D.matrix);
  }
  return n;
}
