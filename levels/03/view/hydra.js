import {stir, uncoil, liftHead, eyes, ripple, shed} from './waking.js';
import {roots,earth} from './hydra-step.js';
import {wind} from './hydra-wind.js';
import {sapMaterial, knot, sprout, pulse} from './hydra-sap.js';
// The Root Hydra. Each arm has the same straight bind pose. The rules own its far end.
import * as T from 'three';
import {X, Y, clamp01, lerp, smooth} from './kit.js';
import {load, M, figure} from './models.js';
import {weave, threshold} from './hydra-gate.js';
import {prepare, flat} from './flat.js';

const {sin, cos, PI, atan2, hypot, exp, max, min, abs} = Math;
const arm = 'hydra-bough';
export async function loadHydra() {
  await Promise.all([load(['hydra']), load([arm], '', undefined, /^n0$/ /* bent below */)]);
  const m = M[arm], start = m.joints.findIndex(j => j.name === 'n0');
  for (const g of m.solid) {
    const {position, skinIndex, skinWeight} = g.attributes;
    for (let i = 0; i < position.count; i++) {
      if (skinIndex.getX(i) !== start) continue;
      const t = clamp01(position.getY(i) / 12) * 16, j = min(15, Math.floor(t));
      skinIndex.setXY(i, start + j, start + j + 1);
      skinWeight.setXY(i, 1 - (t - j), t - j);
    }
  }
  // The leaves and the moss of this wood are pale and greyish: the level's light makes a green much stronger than it was painted.
  for (const model of [m, M.hydra]) for (const g of model.solid) {
    const c = g.attributes.color;
    for (let i = 0; i < c.count; i++) {
      const r = c.getX(i), n = c.getY(i), b = c.getZ(i), green = clamp01((n - max(r, b * .92)) / (n + .001) * 2.6), l = r * .3 + n * .6 + b * .1, k = green * .62;
      // The packed green channel wraps to zero on the brightest cut wood.
      c.setXYZ(i, min(1,lerp(r, l * .98 + .012, k)), min(1,lerp(n, l * 1.1 + .016, k)), min(1,lerp(b, l * 1.02 + .016, k)));
    }
  }
  // Only ink the silhouette. No second draw of the internal folds, sparks or tiny leaves.
  for (const model of [m,M.hydra]) {
    prepare(model);
    model.outlines = model.solid.map((g,lod) => {
      const outline = new T.BufferGeometry(), ids = [], kj = g.attributes._kj;
      for (const key in g.attributes) outline.setAttribute(key,g.attributes[key]);
      for (let k=0;k<g.index.count;k+=3) {
        const v=g.index.getX(k), j=model.joints[kj.getY(v)].name;
        if (kj.getX(v)===13 || !(/^(jaw|shield)/.test(j) || (lod<2 && j==='maxilla') ||
            !lod && /^(root|toe|stock|antler|mane|gill)/.test(j))) continue;
        ids.push(v,g.index.getX(k+1),g.index.getX(k+2));
      }
      outline.setIndex(ids);
      return outline;
    });
  }
}
function make(name, root) {
  const f = flat(figure(name), M[name].solid);
  f.look.hulls[0][2] = true; // own the reduced ink geometry across LOD changes
  f.outline = f.look.hulls[0][0];
  const ink=f.outline.material.color, base=ink.clone(), white=new T.Color(1,1,1);
  f.hit = amount => {
    f.flash.w=amount;
    ink.copy(base).lerp(white,amount);
    f.look.U.uInk.value.copy(ink);
  };
  f.select = q => { f.lod(q); f.outline.geometry = M[name].outlines[q]; };
  root.add(f.root);
  return f;
}
const joints = (J, prefix, count) => Array.from({length: count}, (_, i) => J[prefix + i]);
function shoot(root, halo) {
  const f = make(arm, root), J = f.J, light = halo('#76dafa', 1.92);
  root.add(light);
  const puff=halo('#caefff',2.4);
  root.add(puff);
  return {f, J, light, puff,
    pose:null, breath:0, x:0, y:0, angle:0, look:0, flick:0, ageUp:0, fold:0, crest:0,
    sap:sapMaterial(f), progress:0, whip:0, shoulder:0, bend:0, trailX:0, trailY:0, turn:0, pitch:0, yaw:0, opened:0, direction:0, tilt:0, gape:0, coil:0, cut:false, age:0, since:0, duration:0, retreat:0, sprouting:false, sx:0, sy:0, spin:0, drift:0, shake:0, release:0, rings: joints(J,'n',17), petals: joints(J,'petal',6), blooms:joints(J,'bloom',6), sprigs:joints(J,'sprig',6), vines:joints(J,'fern',4), chips: joints(J,'chip',14),
    centre:new T.Vector3(), startB:new T.Vector3(), startC:new T.Vector3(), startD:new T.Vector3(), transition:0,
    a:new T.Vector3(), b:new T.Vector3(), c:new T.Vector3(), d:new T.Vector3()};
}

// The local Y axis follows the tangent. Keep the same side of the grain facing the road.
function curve(n, radius) {
  const {a,b,c,d,rings} = n;
  for (let j = 0; j <= 16; ++j) {
    const t = j / 16, u = 1-t, A = u*u, B = 2*u*t, C = t*t;
    const dx = A*(b.x-a.x)+B*(c.x-b.x)+C*(d.x-c.x);
    const dy = A*(b.y-a.y)+B*(c.y-b.y)+C*(d.y-c.y);
    const dz = A*(b.z-a.z)+B*(c.z-b.z)+C*(d.z-c.z);
    const bone = rings[j];
    bone.position.copy(a).multiplyScalar(A*u).addScaledVector(b,3*A*t).addScaledVector(c,3*C*u).addScaledVector(d,C*t);
    bone.rotation.set(atan2(dz,hypot(dx,dy)),0,atan2(-dx,dy),'ZXY');
    bone.scale.set(radius,hypot(dx,dy,dz)/4,radius);
  }
}
function foliage(n,i,growth,time,change,clock) {
  for (let j=0;j<6;j++) {
    const k=2+((j*5+i)%13), bone=n.rings[k], sprig=n.sprigs[j];
    sprig.position.copy(bone.position);
    const arch=change===4?smooth(1.28,3.99,clock):0;
    sprig.position.y+=.32*(1-arch);
    sprig.position.z+=.32;
    // Unwrap by strand so a flower never spins when it crosses the bottom.
    const radial=(i===0?1:-1)*PI*(1-k/16*(i===2?2:1.23));
    const rest=sin(k*4.63)*.87;
    sprig.rotation.z=lerp(rest,radial,arch);
    const opening=change===3?smooth(1.06+k*.114,1.93+k*.114,clock):growth;
    const spread=.71+.33*opening;
    sprig.scale.set(spread,spread*(.59+.45*opening),spread);
    const bloom=n.blooms[j];
    bloom.position.copy(sprig.position).z+=.28;
    bloom.rotation.copy(sprig.rotation);
    bloom.scale.setScalar(opening*1.14);
  }
  for (let j=0;j<4;j++) {
    const k=3+j*3, vine=n.vines[j];
    vine.position.copy(n.rings[k].position);
    vine.position.z+=.41;
    vine.rotation.z=.19*sin(time*1.72+k);
    vine.scale.setScalar((.9+.21*sin(i*7+k))*smooth(.32,1.8,vine.position.y));
  }
}
// A cut has two clocks. Reeling extends the bud timer but must never launch a
// second copy of a falling head. Its origin stays fixed while the body moves.
function cutPose(n,b,h,i,reset,dt,dir,bx,by) {
  const {J,d,light}=n, fallen=b.mode==='fallen', off=fallen || h.cut>0;
  const elapsed=fallen?TUNE.boss.nest-b.crumble:h.long-h.cut;
  if (reset || !n.cut && off) {
    n.sx=X(h.x); n.sy=Y(h.y);
    n.spin=dir>=0?1:-1;
    n.drift=(Math.sign(h.x-p.x)||-n.spin)*(1.36+.38*i);
    n.pitch=J.head.rotation.z;
    n.yaw=J.head.rotation.y;
    n.opened=n.gape;
    n.since=0;
    n.retreat=0;
    n.age=elapsed;
    n.shake=0;
  } else if (off) {
    if (h.long!==n.duration) {
      // A third hit can interrupt a bud that was already opening.
      n.since=n.age;
      n.retreat=n.progress;
    }
    n.age=n.since+elapsed;
  }
  n.duration=h.long;
  n.sap.set(-2,0,0,0);
  if (!off && n.cut && !reset) n.shake=.274;
  n.shake=max(0,n.shake-dt);
  n.cut=off;
  n.puff.material.opacity=0;
  J.tip.scale.setScalar(0);
  for (let k=0;k<14;k++) n.chips[k].scale.setScalar(0);
  if (!off) {
    const shake=sin(28*(.274-n.shake))*n.shake;
    J.head.rotation.z+=shake*.69;
    J.mane.rotation.z-=shake;
    return;
  }
  const age=n.age, reel=b.mode==='reel'?elapsed/h.long:-1;
  const change=b.mode==='roar' && b.phase>1;
  n.whip=reel<0?0:sin(23*reel-i*1.65)*smooth(0,.096,reel)*smooth(.765,.078,reel);
  knot(n,h,i,change,fallen,elapsed);
  // Tumble to the road in under half a second, then break at the point of contact.
  const flight=.36+.093*clamp01(n.sy/7);
  const t=clamp01(age/flight), fall=1-smooth(.91,1,t);
  const drift=n.drift;
  n.sprouting=age>=flight;
  if (!n.sprouting) {
    J.head.position.set(n.sx-bx+drift*t,n.sy-by+4.27*t*(1-t)+(.37-n.sy)*t*t,.54);
    const spin=smooth(.105,flight+.036,age);
    J.head.rotation.z=n.pitch-Math.sign(n.drift)*spin*4.48;
    J.head.rotation.y=n.yaw+.37*spin;
    J.maxilla.rotation.z=.53*n.opened*(1-smooth(.09,.26,age));
    J.jaw.rotation.z=-.61*n.opened*(1-smooth(.09,.26,age));
    J.head.scale.multiplyScalar(fall);
    J.wind.scale.setScalar(0);
  }
  if (b.phase===3 && !fallen) for(let k=7;k<14;k++) {
    const t=clamp01((n.progress-.658-.017*(k-7))/.231), chip=n.chips[k];
    if(t<=0 || t>=1) continue;
    const a=2.4*k+i;
    chip.position.copy(d);
    chip.position.x+=t*(2.08*cos(a)+.37*sin(8*t+k));
    chip.position.y+=t*(2.6+sin(a)-4*t);
    chip.position.z+=.62+.52*t*sin(a);
    chip.rotation.set(k+3*t,a,a+t*8);
    chip.scale.setScalar(1.22*sin(PI*t));
  }
  const burst=(age-flight+.027)/.43;
  n.puff.position.set(n.sx+drift,.51,.51);
  n.puff.material.opacity=smooth(0,.08,burst)*smooth(.46,.13,burst);
  if (burst>=0 && burst<1) for (let k=0;k<14;k++) {
    const chip=n.chips[k], angle=k*2.4+i;
    chip.position.set(n.sx-bx+drift+cos(angle)*burst*3.47,
      .11-by+(2+4.87*abs(sin(k*6.8)))*burst*(1-burst),.4+.68*sin(angle)*burst);
    chip.rotation.set(k+burst*11,angle,angle+burst*13);
    chip.scale.setScalar((1.32+.6*cos(k*8))*(1-burst*burst)*smooth(0,.064,burst));
  }
}
function pose(n, b, i, dt, reset, time, bx, by, height, face, coarse, motion) {
  const h = b.heads[i], phase = b.phase, wide = phase===3;
  const {opening,change,clock}=motion;
  if(opening) liftHead(n,motion,i,h,bx,by);
  const sleep=opening?n.fold:0;
  const x=opening?n.x:X(h.x), y=opening?n.y:Y(h.y);
  const {J,f,a,d,light} = n, z = opening?lerp(.56-i*.21,n.pose.z,sleep):.56-i*.21;
  if (change!==n.transition || reset) {
    n.transition=change;
    n.startB.copy(n.b); n.startC.copy(n.c); n.startD.copy(d);
    if(reset) {
      n.startD.set(x-bx,y-by,z);
      n.startB.set(0,height+2,-2);
      n.startC.set(x-bx,y-by+2,-1);
    }
  }
  light.scale.setScalar(1.92);
  f.select(coarse);
  f.root.position.set(bx,by,0);
  f.hit(motion.flash);
  const drawing=b.breathing || b.mode==='stoop';
  const reach=n.release=drawing ? (b.breathing?1:smooth(.95,.18,b.t)) : reset?0:n.release*exp(-dt*12);
  const swing=reset?1:1-exp(-dt*(13-3*i));
  n.turn=lerp(n.turn,face,swing);
  let dir = wide ? (i===2 ? n.turn : i===0 ? -1 : 1) : n.turn;
  let pitch = -.15+.1*sin(time*1.53+i*2);
  const {gust,blow,rain,sweep,lean,flinch,roar,age2,age3}=motion;
  const sweeping=i===b.sweeper?sweep:0;
  let gape=.08+.054*sin(time*2.35+i), coil=0, strike=0, unroll=0, followThrough=0, recover=0;
  // One watches the archer, one scents the paving and one listens overhead.
  const ease=motion.attend*(1-reach);
  const breath=sin(time*2.08-.92*i);
  const sniff=smooth(.03,.93,sin(2.07*time+.23));
  const yawn=smooth(.69,.992,cos((time-2.27)*.94));
  const snap=smooth(.945,.999,cos((time-1.42)*1.246));
  const listen=sin(time*1.35+.47);
  if(i===0){
    const target=atan2(motion.heroY+.95-y,abs(motion.heroX-x)+.36);
    pitch=lerp(pitch,max(-.62,min(.35,target))+.065*breath,ease);
    gape+=ease*(.06*breath+.32*smooth(.87,1,sin(time*2.36)));
  } else if(i===1){
    pitch+=ease*(-.47*sniff+.13*sniff*sin(14*time)+.56*yawn);
    dir*=1-ease*(.26*sniff+.12*yawn);
    gape+=ease*(.62*yawn+.12*sniff);
  } else {
    pitch+=ease*(.37+.29*listen-1.05*snap);
    dir*=1-ease*(.12+.09*listen);
    gape+=ease*(.68*snap*smooth(-.2,.27,sin((1.42-time)*1.246)*4));
  }
  // The other jaws close and tuck in, leaving the striking jaw alone above them.
  const tune=TUNE.boss;
  let due=false;
  for(let k=0;k<b.bites.length;k++) if(b.bites[k].h===i) due=true;
  const tuck=!due?(b.mode==='biteWarn'?smooth(tune.biteWarn,.19,b.t):
    b.mode==='bite' && b.bites.length?smooth(-.32,.08,b.bites[0].at):0):0;
  dir=lerp(dir,i===2?-face:face*.69,tuck);
  pitch-=tuck*(i===2?.17:.61);
  gape*=1-tuck;
  // The pending list can lose a member on a cut. Never infer the attacker from the array index.
  if (b.mode==='biteWarn' || b.mode==='bite') for (let k=0;k<b.bites.length;k++) {
    const q=b.bites[k];
    if(q.h!==i) continue;
    const at=b.mode==='biteWarn'?b.t+q.at:q.at;
    coil=(b.mode==='biteWarn'?smooth(tune.biteWarn-.06,.24,b.t):1)*smooth(-.14,.04,at);
    strike=smooth(.19,-.02,at)*smooth(-.55,-.25,at);
    unroll=smooth(.28,.055,at)*smooth(-.29,-.06,at);
    followThrough=smooth(.01,-.19,at)*smooth(-.56,-.27,at);
    recover=smooth(-.23,-.37,at)*smooth(-.84,-.43,at);
    dir=lerp(dir,face,max(coil,strike));
    const aim=atan2(-y,abs(X(q.x-h.x)));
    pitch=lerp(pitch,lerp(-.36,aim,smooth(.83,tune.aimed,at)),coil);
    pitch=lerp(pitch,-.81+.57*followThrough,strike);
    gape+=.96*smooth(.93,.27,at)*smooth(-.114,-.027,at);
  }
  if(h.stun>0) {
    pitch=-.34+.32*sin(h.stun*23);
    gape=.34+.17*cos(h.stun*19);
    coil=strike=0;
  }
  dir=lerp(dir,face,max(gust,blow));
  pitch=lerp(pitch,.09, gust);
  pitch=lerp(pitch,-.12,blow);
  pitch=lerp(pitch,1.36+(1-i)*.22,rain);
  if(sweeping) {
    const turn=b.mode==='sweep'?smooth(tune.sweep*.634,tune.sweep*.222,b.t):b.mode==='sweepWarn'?0:1;
    dir=lerp(dir,b.sweepDir*(1-2*turn),sweeping);
    pitch=lerp(pitch,b.mode==='sweep' ? .03 : -.47,sweeping);
  }
  pitch+=flinch*.21;
  gape=gape*(1-gust)+.68*blow+.54*rain+.36*sweeping;
  if (reach>.0001) {
    dir = lerp(dir,phase===3 && i===1 ? b.open.side : -b.open.side,reach);
    pitch = lerp(pitch,phase>1 && i===2 ? -1.47 : phase===2 && i===1 ? -.78 : 0,reach);
  }
  const draw=motion.charge, chosen=draw>0 && motion.muzzle===i;
  const fire=chosen?motion.kick:0;
  if(chosen){
    dir=lerp(dir,Math.sign(motion.aim-h.x)||face,smooth(0,.62,draw));
    pitch=lerp(pitch,atan2(-y,abs(X(motion.aim-h.x))),draw)+fire*.04*sin(61*time);
    gape=lerp(gape,.94,draw);
  } else if(draw){
    pitch-=draw*(.57+i*.09);
    dir=lerp(dir,-face,draw*(i===0?.23:1));
    gape*=1-draw;
  }
  // During sleep fold the heads against opposite shoulders, under the moss.
  if(opening) {
    pitch=lerp(pitch+.56*n.crest,.31+.11*i+.085*sin(17*motion.up+i),roar);
  } else pitch=lerp(pitch,.51+.32*sin(b.t*7+i*.42),roar);
  if(sleep) {
    pitch=lerp(pitch,n.angle,sleep);
    dir=lerp(dir,n.look,sleep);
  }
  gape=lerp(lerp(gape,.94,roar),opening?n.pose.mouth:.01,sleep);
  const follow=reset?1:1-exp(-dt*(strike||coil?38:17));
  dir=n.direction=lerp(n.direction,dir,follow);
  pitch=n.tilt=lerp(n.tilt,pitch,follow);
  coil=n.coil=lerp(n.coil,coil,follow);
  const scale = (.96+.09*(age2+age3))*(1-.055*reach-.17*sleep-.11*strike);
  const yaw = -PI/2+dir*(1.31-(phase===1 ? .14 : .16)*reach-.39*i*strike-.17*i*coil);
  const mouth=n.gape=lerp(n.gape,lerp(gape,.82,reach),follow);
  J.gill.scale.set(1+.26*gust,1+1.16*gust,1+.63*gust);
  J.eye.position.z=0;
  J.eye.scale.setScalar(1-sleep);
  const blink=smooth(.993,1,sin(time*(1.9-.316*i)+i*4.27));
  J.eye.scale.y*=h.stun>0 ? .17 : 1-.97*max(blink,i===1?ease*yawn:0)*(1-reach);
  J.mane.scale.setScalar(1+.27*gust+.22*rain);
  J.head.position.set(x-bx,y-by,lerp(z,-.39,tuck));
  J.head.rotation.set(h.stun ? .39*sin(h.stun*17) : 0,yaw,pitch*dir,'ZYX');
  J.head.scale.setScalar(scale);
  J.maxilla.rotation.z = .53*mouth;
  J.jaw.rotation.z = -.61*mouth;
  const throat=chosen?smooth(.24,.98,draw):0;
  J.wind.scale.setScalar(1.03*reach+.94*throat);
  J.antler.rotation.z=J.flower.rotation.z=0;
  J.antler.scale.setScalar(age2*(1-.48*coil-.52*strike));
  J.flower.scale.setScalar(age3*(1-.4*coil-.43*strike));
  J.mane.rotation.z = (1-reach)*(.09*sin(time*2.3+i)+ease*(i===2?.32*listen:i===1?-.24*sniff:.13*breath))+.24*blow-.17*rain;
  light.position.set(x,y,z+.67);
  light.material.opacity = .215*reach;
  if(opening) {
    J.mane.rotation.z+=-.46*n.flick+.21*sin(17*motion.up+i)*roar;
    eyes(n,motion,i,x,y,z);
  }
  // Two following joints carry the movement down the curve. Velocity
  // bends the tangent behind a travelling jaw but cannot move its centre.
  const followBase=reset || change?1:1-exp(-dt*17);
  n.shoulder=lerp(n.shoulder,lean,followBase);
  n.bend=lerp(n.bend,n.shoulder,reset || change?1:1-exp(-dt*11));
  n.trailX=lerp(n.trailX,Math.tanh(X(h.vx||0)*.071),reset?1:1-exp(-dt*13));
  n.trailY=lerp(n.trailY,Math.tanh(X(h.vy||0)*.071),reset?1:1-exp(-dt*13));
  const inertia=change?0:(1-reach)*(1-sleep);
  const side = lerp(n.turn*(1-i),i===2?0:i===0?-1:1,age3);
  a.set(n.shoulder+side*1.1,height+.43,-1.62+(1-i)*.54);
  d.copy(J.head.position);
  d.x -= cos(yaw)*cos(pitch)*.57;
  d.y -= cos(yaw)*sin(pitch*dir)*.57;
  d.z += sin(yaw)*.57;
  cutPose(n,b,h,i,reset,dt,dir,bx,by);
  if(opening) {
    ripple(n,motion);
    shed(n,i,motion);
  }
  n.sap.w=chosen?draw:0;
  const span = abs(a.x-d.x);
  const arch = lerp(lerp(1.55+.24*i,i===2?2.45:3.85,age3),
    wide ? (i===1?9.47:i===0?2.14:1.04) : phase===1?4.25-i*1.25:i===2?2.94:1.75,reach);
  n.b.set(a.x-.42*face,a.y+arch,-2.62+.76*(1-i));
  n.c.set(d.x-dir*min(span*.42+.52,3.8),d.y+arch,-1.15);
  if (reach>.0001) {
    n.c.x = lerp(n.c.x,d.x-dir*(wide && i===1 ? -.52 : i===2 && phase>1 ? .78 : .4),reach);
    n.b.x += reach*face*(wide && i===1 ? 6.05 : phase===1 ? 1.54-i*.81 : 1.46);
  }
  if(chosen){
    n.b.x-=face*(2.1*draw+.46*fire);
    n.c.x-=face*(1.55*draw+.72*fire);
    n.c.y+=draw*1.63+fire*.22*sin(time*34);
    n.b.y+=draw*2.15;
  } else if(draw){
    n.c.y-=draw*1.83;
    n.b.y-=draw*1.26;
  }
  // Rear into an S, unroll from its base and let the tip trail the bite.
  n.b.x+=face*(3.15*coil-2.7*unroll+3.8*followThrough+1.4*gust-1.42*blow);
  n.c.x-=face*(4.4*coil-3.1*unroll+1.48*gust+3.17*recover);
  n.b.y+=coil*1.61+unroll*(2.5+i*.41)-followThrough*2+rain*2.05;
  n.c.y-=tuck*2.35;
  n.c.y+=-coil*.66+unroll*1.36+3.15*strike-4.25*followThrough+recover*2-rain*3.15-1.14*blow;
  const layer=max(coil,strike,recover);
  n.b.y+=followThrough*(1.3+.49*i);
  // Long lunges need a bend even when the head is still at shoulder height.
  const bow=layer*smooth(6,15,span);
  n.b.y+=bow*3.1;
  n.c.y-=bow*1.82;
  n.b.x+=bow*(a.x-d.x)*.155;
  n.b.z=lerp(n.b.z,-.26-1.76*i,layer);
  n.c.z=lerp(n.c.z,.46-1.66*i,layer);
  if(sweeping) {
    n.b.y=lerp(n.b.y,.55,sweeping);
    n.c.y=lerp(n.c.y,.72,sweeping);
    n.b.x=lerp(n.b.x,-b.sweepDir*1.25,sweeping);
    n.c.x=lerp(n.c.x,d.x*.67,sweeping);
    n.b.z+=sweeping*2.86; n.c.z+=sweeping*1.56;
  }
  if(ease){
    const braid=sin(time*(1.48-.19*i)+i*2.39);
    n.b.x+=ease*face*(.82*braid+.25*breath);
    n.b.y+=ease*(.26*breath+.17*braid);
    n.c.x-=ease*face*(.92*braid+.37*sin(time*2.13+i*3));
    n.c.y+=ease*(.29*sin(2.08*time-.92*i-.72)+(i===2?listen*.62-snap*1.14:i===1?-.77*sniff:.24*braid));
  }
  if(inertia){
    n.b.x+=inertia*(1.55*(n.bend-lean)-.45*n.trailX);
    n.c.x+=inertia*(-1.16*n.trailX+.66*(n.bend-lean));
    n.c.y-=inertia*n.trailY*.83;
    n.b.z+=inertia*(face-n.turn)*.52;
  }
  if (sleep) {
    const lift=n.pose.lift;
    n.b.x=lerp(n.b.x,lerp(2.7,1.44+i*.35,lift),sleep);
    n.c.x=lerp(n.c.x,lerp(2.2,d.x+.48,lift),sleep);
    n.b.y=lerp(n.b.y,2.68+.19*i+.31*n.breath+.9*motion.bump-.74*lift,sleep);
    n.c.y=lerp(n.c.y,lerp(2.53+.22*i+.25*n.breath,d.y+1.02,lift)+.39*n.flick,sleep);
  }
  if (change===4) {
    // Let go of the fighting pose only as the wave reaches each joint.
    n.b.copy(n.startB); n.c.copy(n.startC); d.copy(n.startD);
    // Keep the clean cut retracting until the first traveling wave reaches it.
    const recoil=smooth(0,.21,clock)*smooth(1.05,.26,clock);
    d.x-=Math.sign(d.x)*1.25*recoil;
    d.y+=recoil;
    n.c.y+=.87*recoil;
  } else if (change) {
    const spread=change===3, release=smooth(0,.88+i*.07,clock);
    const stretch=smooth((spread?1.12:1.55)+.13*i,(spread?3.28:2.86)+.14*i,clock);
    const low=1-stretch, heave=sin(PI*stretch);
    const side=spread?(i===0?-1:i===1?1:face):face;
    const search=sin(clock*4.6+i*1.9);
    const rootX=spread?face*(3.25-i*1.7):face*(5.1-i*1.22);
    d.x=lerp(n.startD.x,lerp(rootX+.68*search,d.x,stretch)+side*heave*(i===2?.35:2.1),release);
    d.y=lerp(n.startD.y,lerp(1.02+i*.68+.27*search,d.y,stretch)+heave*(i===2?2.36:1.21),release);
    d.z=lerp(n.startD.z,lerp(.13-i*.49,d.z,stretch),release);
    n.b.x=lerp(n.startB.x,n.b.x+heave*side*1.73,release);
    n.b.y=lerp(n.startB.y,n.b.y-low*.9+heave*1.21,release);
    n.c.x=lerp(n.startC.x,lerp(rootX-face*1.58,n.c.x,stretch)+heave*side*1.7,release);
    n.c.y=lerp(n.startC.y,lerp(height+1.22+i*.68,n.c.y,stretch)+heave*2.23,release);
    n.b.z=lerp(n.startB.z,n.b.z,release);
    n.c.z=lerp(n.startC.z,n.c.z,release);
  }
  if(h.cut && change!==4) {
    J.tip.position.copy(d);
    const star=min(1,J.tip.scale.x/1.29);
    light.position.lerp(n.centre.set(bx+d.x,by+d.y+.1,d.z+.65),star);
  }
  curve(n,.96+(age2+age3)*.18);
  pulse(n);
  if(change===4) weave(n,i,clock,motion.offset,bx);
  // The bud follows the finished tip, including the gate and the droop
  // during a change. Never leave a folded snout at the old fight position.
  if(n.cut && n.sprouting) sprout(n);
  foliage(n,i,age3,time,change,clock);
}
export function createHydra({scene,halo,behindRoad}) {
  const root = new T.Group(), body = make('hydra',root), J = body.J;
  const legs = joints(J,'root',4), toes = joints(J,'toe',4), plates = joints(J,'shield',4);
  const beam=wind(root,halo), gait=roots(root,halo);
  const arms = Array.from({length:3},()=>shoot(root,halo));
  const clods=joints(J,'clod',12), shell=joints(J,'shell',4);
  for(const stone of clods) stone.scale.setScalar(0);
  J.pool.scale.setScalar(0);
  scene.add(root);
  const front=new T.Vector2(1,0), stage=new T.Vector2();
  const motion={opening:false, fire:0, release:0, last:0, bump:0, up:-1, grip:0, brace:0, heave:0, shout:0,
    heroX:0,heroY:0,attend:0,aim:0,charge:0,muzzle:-1,kick:0,offset:0,change:0,clock:0,sleep:0,roar:0,fall:0,age2:0,age3:0,gust:0, blow:0, rain:0, sweep:0, impact:0, lean:0, flash:0, flinch:0};
  let last, flashAge=.1, previousFlash=0, time=0, face=0;
  return {root, lit(one) {
    if (!root.visible) return;
    one(body,2.4,5);
    for(let i=0;i<3;i++) one(arms[i].f,4.2,8.4);
  }, update(b,dt,{near,fresh,coarse}) {
    root.visible = near;
    if (!root.visible) { last=null; return; }
    const waking=b.mode==='roar' && b.phase===1;
    const opening=motion.opening=b.mode==='roam' || waking;
    // Sample the whole introduction from the rules clock, bypassing pose filters.
    const reset=fresh || last!==b || opening;
    last=b;
    time=opening ? now : reset ? 0 : time+dt;
    beam(b,dt,time,reset,coarse);
    const bx=X(b.x), by=Y(b.y), phase=b.phase, wide=phase===3;
    const m=motion, mode=b.mode, follow=reset?1:1-exp(-dt*12);
    // Hit stop holds the rules clock. End the wash on the picture clock.
    flashAge=reset || b.flash>previousFlash ? .35-b.flash : flashAge+dt;
    previousFlash=b.flash;
    m.flash=b.flash?smooth(.103,.057,flashAge):0;
    m.heroX=X(p.x); m.heroY=Y(p.y);
    m.attend=lerp(m.attend,+(mode==='idle'),follow);
    m.flinch=clamp01((b.flinch||0)/.3);
    m.gust=lerp(m.gust,mode==='beatWarn'?smooth(TUNE.boss.beatWarn,.16,b.t):0,follow);
    m.blow=lerp(m.blow,b.slammed>0?1:0,reset?1:1-exp(-dt*24));
    m.rain=lerp(m.rain,mode==='rainWarn'?smooth(1,.28,b.t):0,follow);
    m.sweep=lerp(m.sweep,mode==='sweepWarn'?smooth(TUNE.boss.sweepWarn,.26,b.t):+(mode==='sweep'),follow);
    m.impact=max((b.stabbed||0)*5,m.blow);
    const change=m.change=mode==='fallen'?4:mode==='roar' && phase>1?phase:0;
    const clock=m.clock=change===4?TUNE.boss.nest-b.crumble:change?TUNE.boss.change[phase]-b.t:0;
    const offset=m.offset=change===4 && gate ? X(gate.x-b.x) : 0;
    if(change===4) threshold(J,clock,offset);
    else J.pool.scale.setScalar(0);
    const pulling=change===2, digging=change===3;
    const shock=pulling?sin(clock*49)*smooth(.18,.57,clock)*smooth(2.34,1.16,clock):0;
    const rip=pulling?smooth(.62,2.38,clock):0;
    const drop=digging?smooth(.21,.91,clock)*smooth(1.85,.94,clock):0;
    const crack=pulling?smooth(1.38,2.81,clock):0;
    const breath=pulling?smooth(1.84,3.04,clock)*smooth(4.22,3.24,clock):0;
    if(opening) {
      stir(m,b);
      uncoil(m,waking ? b.woke ?? 2.4-b.t : -1);
    }
    const sleep=opening?m.sleep:0;
    const grip=opening?m.grip:0;
    const fall=m.fall=mode==='fallen'?smooth(4.44,2.86,b.crumble):0;
    const roar=m.roar=opening?m.shout:mode==='roar'?smooth(1,.54,b.t)*smooth(.03,.38,b.t):0;
    const age2=m.age2=change===4?1:phase===1?0:pulling?rip:1;
    const age3=m.age3=change===4?1:!wide?0:digging?smooth(.34,1.39,clock):1;
    const raised=age2-age3;
    gait.update(b,dt,reset,change,bx,1.98+.36*age3-.47*raised);
    // Let the new leading toe turn first. The shoulder and three necks
    // filter this weight transfer again with their own response times.
    face=reset ? b.face : lerp(face,b.face,1-exp(-dt*10*smooth(.84,.5,gait.turn)));
    const inhale=(breath*2.34+lerp(sin(time*2.1),1.65*sin(now*1.54),sleep)+m.gust*1.7+
      (b.breathing?1.52*smooth(b.long,0,b.t):0))*(1-fall);
    const reel=b.mode==='reel'?TUNE.boss.reel-b.t:0;
    const rock=sin(reel*9)*exp(-reel*1.9);
    const lift=smooth(.12,.5,reel)*smooth(2.27,1.63,reel);
    if(b.beam){ m.aim=b.beam.x; m.muzzle=b.beam.h; }
    m.charge=b.beam?(mode==='beam'?1:smooth(TUNE.boss.beamWarn,.19,b.t)):reset?0:m.charge*exp(-dt*12);
    if(m.charge<.001) m.charge=0;
    m.kick=lerp(m.kick,+(mode==='beam'),reset?1:1-exp(-dt*17));
    const windLoad=.61*m.charge+.43*m.kick;
    let bite=0, dig=0;
    if(mode==='biteWarn' || mode==='bite') for(let k=0;k<b.bites.length;k++){
      const q=b.bites[k], at=q.at+(mode==='biteWarn'?b.t:0);
      if(b.heads[q.h].cut) continue;
      const back=smooth(TUNE.boss.biteWarn+.16,.56,at)*smooth(.08,.31,at);
      const drive=smooth(.245,-.044,at)*smooth(-.46,-.143,at);
      const pull=smooth(-.21,-.415,at)*smooth(-.75,-.45,at);
      bite+=-.53*back+.88*drive-.29*pull;
      dig=max(dig,back*.73+drive);
    }
    const drag=mode==='sweep'?smooth(TUNE.boss.sweep,TUNE.boss.sweep*.19,b.t):mode==='sweepWarn'?0:1;
    const lean=m.lean=face*(bite-windLoad)+shock*.15+rock*1.23+face*(m.blow*.91-m.gust*.69-.33*m.flinch+(.58-1.11*drag)*m.sweep)+gait.roll*1.72+(opening?m.bump*.55*sleep+.38*m.brace-.52*m.shout:0);
    const height=lerp(1.9-.94*drop+.114*shock+.23*breath+raised*1.63+age3*.55+rock*.56-lift*.64+gait.heave-.31*dig+
      .44*m.rain-.37*m.impact+.09*inhale-.69*sleep+(opening?m.bump*.51*sleep-.26*m.brace+.39*m.heave:0)+.38*roar,.24,fall);
    const width=1.13-.21*raised+.26*age3+.14*sleep+.12*grip;
    body.root.position.set(bx,by,-1.64);
    body.select(coarse); body.hit(m.flash);
    J.stock.position.set(lean+offset*fall,height,0);
    J.stock.rotation.y=face*.19+gait.rock+.036*sin(time*1.6)*(1-fall);
    J.stock.rotation.z=rock*.39-lean*.17-gait.roll;
    J.stock.scale.set(width+.42*fall,lerp(.93+.2*raised+.45*age3+.04*inhale-.23*sleep,.31,fall),1);
    const open=pulling?crack:age2;
    J.heart.scale.setScalar(lerp(.4,1+.07*inhale,open)*(1-.26*age3)*(1-.63*fall));
    for (let k=0;k<12;k++) clods[k].scale.setScalar(0);
    for(let k=0;k<4;k++){
      const sign=k%2?1:-1, z=k<2?1:-1;
      const spread=open*(1-.39*age3);
      plates[k].position.x=sign*lerp(-.29,.38,spread);
      plates[k].rotation.z=-sign*(.26*sin(PI*spread)+.09*breath);
      const cover=digging?smooth(.84+k*.24,2.78+k*.22,clock):age3;
      const split=(1-cover)*(pulling?smooth(1.38+abs(1.5-k)*.19,2.7,clock):open);
      shell[k].scale.set(1,1-.9*split,1);
      shell[k].position.set(0,-1.22*split,.21*cover-.52*split);
      shell[k].rotation.z=(k-1.5)*.24*sin(PI*split);
      const foot=gait.feet[k], up=foot.lift;
      const beat=clock-.49-((k*3+2)%4)*.358;
      const tear=pulling?smooth(0,.245,beat)*smooth(.606,.263,beat):0;
      const plant=digging?smooth(.05,.46,clock)*smooth(.83+k*.043,.47,clock):0;
      const footY=tear*1.14+shock*.065+plant*.5+up*.91;
      const x=foot.x-bx+offset*fall+sign*(1.17*fall+tear*.46-plant*.33+.43*grip);
      const dx=sign*width*1.15-x+lean+offset*fall+face*.17*z;
      legs[k].position.set(x,.16+footY,z*.89);
      legs[k].rotation.z=atan2(-dx,height-footY);
      const r=1+.31*age3-.17*raised;
      legs[k].scale.set(r*(1-.54*fall),hypot(dx,height-footY)*.5,r);
      toes[k].position.set(x,footY,z*.89);
      toes[k].rotation.z=sign*.43*up;
      toes[k].scale.set(r,1-.42*fall,r);
      toes[k].rotation.z+=sign*(tear*.48-plant*.21-.17*grip);
      if(!change) earth(clods,k,foot,bx,z,sign);
      for (let l=0;l<3;l++) {
        const u=(pulling?beat:clock-.75-k*.043)-l*.041;
        if ((!pulling && !digging) || u<0 || u>.6) continue;
        const stone=clods[k*3+l], t=u/.6;
        stone.position.set(x+sign*(.41+t*(l+.41)),(2+l*1.55)*t*(1-t),z*.89+.7*t);
        stone.rotation.set(t*9+l,k,t*14);
        stone.scale.setScalar((1.55-l*.27)*smooth(0,.09,t)*smooth(1,.48,t));
      }
    }
    if (behindRoad) {
      behindRoad(body.behind.value,-5.5,-.4,-3.6);
      if (pulling || digging) {
        behindRoad(stage,-5.5,2.67,1.39);
        body.behind.value.lerp(stage,smooth(.06,.61,clock)*smooth(.04,.77,b.t));
      }
    }
    for(let i=0;i<3;i++) {
      const n=arms[i];
      // Bring the row of targets and the low sweep clear of the lift slabs.
      if (behindRoad) n.f.behind.value.copy(body.behind.value).lerp(front, b.breathing?1:
        mode==='stoop'?smooth(.83,.23,b.t):max(i===b.sweeper?m.sweep:0,reset?0:n.release));
      pose(n,b,i,dt,reset,time,bx,by,height,face,coarse,motion);
    }
  }};
}
export function frame(view, eye, dt, snap) {
  const ending=boss?.mode==='fallen';
  const active = boss && (!ending || boss.crumble>0) && boss.mode !== 'roam' && !two.on;
  const k = eye.wood = ending ? (!two.on?smooth(0,1.36,boss.crumble):0) : lerp(eye.wood || 0,+!!active,snap?1:1-exp(-dt*3));
  if (k && boss) {
    const x = X(boss.x), distance = abs(x-eye.px);
    const sweep=eye.hydraSweep=lerp(eye.hydraSweep||0,+(boss.mode==='sweepWarn'||boss.mode==='sweep'),snap?1:1-exp(-dt*5));
    view.cx = lerp(view.cx,lerp(eye.px,x,.53+.31*sweep),k);
    view.cy = lerp(view.cy,4.42+Y(boss.y)*.46+eye.py*.13,k);
    view.dist = lerp(view.dist,max(25.4+3*sweep,15+distance*1.21),k);
    if (ending) {
      const glide=smooth(TUNE.boss.nest,2.93,boss.crumble)*k;
      view.dist-=glide*4.23;
      view.cx+=glide*(x-view.cx)*.66;
    }
    if(boss.mode==='roar' && boss.phase>1) {
      const t=TUNE.boss.change[boss.phase]-boss.t;
      const glide=smooth(0,1.68,t)*smooth(0,1.51,boss.t);
      view.dist-=glide*3.11;
      view.cx+=glide*(x-view.cx)*.41;
    }
  }
  return view;
}
