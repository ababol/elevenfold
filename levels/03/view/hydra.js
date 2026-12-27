// The Root Hydra. Each arm has the same straight bind pose. The rules own its far end.
import * as T from 'three';
import {X, Y, clamp01, lerp, smooth} from './kit.js';
import {load, M, figure} from './models.js';
import {prepare, flat} from './flat.js';

const {sin, cos, PI, atan2, hypot, exp, max, min, abs} = Math;
const arm = 'hydra-bough';
export async function loadHydra() {
  await load(['hydra', arm]);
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
  // Only ink the silhouette. No second draw of the internal folds, sparks or tiny leaves.
  for (const model of [m,M.hydra]) {
    prepare(model);
    model.outlines = model.solid.map((g,lod) => {
      const outline = new T.BufferGeometry(), ids = [], kj = g.attributes._kj;
      for (const key in g.attributes) outline.setAttribute(key,g.attributes[key]);
      for (let k=0;k<g.index.count;k+=3) {
        const v=g.index.getX(k), j=model.joints[kj.getY(v)].name;
        if (kj.getX(v)===13 || !(/^(maxilla|jaw|shield|root)/.test(j) ||
            lod<2 && /^(toe|stock|n0)/.test(j) || !lod && /^(antler|mane|gill)/.test(j))) continue;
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
  f.select = q => { f.lod(q); f.outline.geometry = M[name].outlines[q]; };
  root.add(f.root);
  return f;
}
const joints = (J, prefix, count) => Array.from({length: count}, (_, i) => J[prefix + i]);
function shoot(root, halo) {
  const f = make(arm, root), J = f.J, light = halo('#56dfff', 3.2);
  root.add(light);
  return {f, J, light, direction:0, tilt:0, gape:0, coil:0, cut:false, age:0, since:0, duration:0, sx:0, sy:0, spin:0, drift:0, shake:0, release:0, rings: joints(J,'n',17), petals: joints(J,'petal',6), chips: joints(J,'chip',10),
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
// A cut has two clocks. Reeling extends the bud timer but must never launch a
// second copy of a falling head. Its origin stays fixed even during a leap.
function cutPose(n,b,h,i,reset,dt,dir,bx,by) {
  const {J,d,light}=n, off=h.cut>0, fallen=b.mode==='fallen';
  const elapsed=fallen?4.65-b.crumble:h.long-h.cut;
  if (reset || !n.cut && off) {
    n.sx=X(h.x); n.sy=Y(h.y);
    n.spin=dir>=0?1:-1;
    n.drift=(b.phase===1 && !i ? 1 : -1)*n.spin*(1.58+.33*i);
    n.since=0;
    n.age=elapsed;
    n.shake=0;
  } else if (off) {
    if (h.long!==n.duration) n.since=n.age;
    n.age=n.since+elapsed;
  }
  n.duration=h.long;
  if (!off && n.cut && !reset) n.shake=.44;
  n.shake=max(0,n.shake-dt);
  n.cut=off;
  J.tip.scale.setScalar(0);
  for (let k=0;k<10;k++) n.chips[k].scale.setScalar(0);
  if (!off) {
    const shake=sin(21*(.44-n.shake))*n.shake;
    J.head.rotation.z+=shake*.69;
    J.mane.rotation.z-=shake;
    return;
  }
  const age=n.age, reel=b.mode==='reel'?2.3-b.t:-1;
  const grow=smooth(.45,0,h.cut), bloom=smooth(.24,0,h.cut);
  const kick=(1-grow)*smooth(0,.19,age);
  const whip=reel<0?0:sin(10*reel-i*1.65)*smooth(0,.22,reel)*smooth(1.76,.18,reel);
  d.x+=kick*(clamp01(abs(d.x)/4)*-Math.sign(d.x)*1.24+whip*2.7);
  d.y+=kick*((i===2 ? .35 : 1.16)+.42*sin(age*15)*exp(-age*3)+whip*1.65);
  d.z-=kick*.43;
  J.tip.position.copy(d);
  J.tip.rotation.set(.95,0,-n.spin*.96,'ZXY');
  J.tip.scale.setScalar(1.29*(1-bloom));
  J.bud.scale.setScalar(grow*1.68);
  for (let k=0;k<6;k++) {
    const petal=n.petals[k], turn=k*PI/3;
    petal.rotation.set(1.2-1.29*smooth(.45,.23,h.cut)+1.85*bloom,turn,0,'YXZ');
    petal.scale.setScalar(.20+1.23*grow);
  }
  light.position.copy(d).x+=bx;
  light.position.y+=by+.1;
  light.position.z+=.65;
  light.material.opacity=.19+grow*.27;
  // Tumble to the road in under half a second, then break at the point of contact.
  const flight=.34+.078*clamp01(n.sy/7);
  const t=clamp01(age/flight), fall=1-smooth(.86,1,t);
  const drift=n.drift;
  if (age<flight) {
    J.head.position.set(n.sx-bx+drift*t,n.sy-by+4.9*t*(1-t)+(.29-n.sy)*t*t,.54);
    J.head.rotation.z+=n.spin*t*3.86;
    J.head.rotation.y+=t*1.22;
    J.head.scale.multiplyScalar(fall);
    J.wind.scale.setScalar(0);
  } else {
    J.head.position.lerp(d,1-bloom);
    J.head.scale.multiplyScalar(bloom);
    J.head.rotation.z+=n.spin*(1-bloom)*.86;
    J.wind.scale.multiplyScalar(bloom);
  }
  const burst=(age-flight+.047)/.38;
  if (burst>=0 && burst<1) for (let k=0;k<10;k++) {
    const chip=n.chips[k], angle=k*2.4+i;
    chip.position.set(n.sx-bx+drift+cos(angle)*burst*2.67,
      .11-by+(3+3.45*abs(sin(k*6.8)))*burst*(1-burst),.4+.68*sin(angle)*burst);
    chip.rotation.set(k+burst*11,angle,angle+burst*13);
    chip.scale.setScalar(1.44*(1-burst*burst));
  }
}
function pose(n, b, i, dt, reset, time, bx, by, height, face, coarse, motion) {
  const h = b.heads[i], x = X(h.x), y = Y(h.y), p = b.phase, wide = p===3;
  const {J,f,a,d,light} = n, z = .56-i*.21;
  f.select(coarse);
  f.root.position.set(bx,by,0);
  f.flash.w = motion.flash;
  const drawing=b.breathing || b.mode==='stoop';
  const reach=n.release=drawing ? (b.breathing?1:smooth(.95,.18,b.t)) : reset?0:n.release*exp(-dt*12);
  let dir = wide ? (i===2 ? face : i===0 ? -1 : 1) : face;
  let pitch = -.15+.1*sin(time*1.53+i*2);
  const {gust,blow,rain,air,brace,sweep,lean,flinch,sleep,roar,fall,age2,age3}=motion;
  const sweeping=i===b.sweeper?sweep:0;
  let gape=.08+.054*sin(time*2.35+i), coil=0, strike=0;
  // The other jaws close and tuck in, leaving the striking jaw alone above them.
  const tuck=b.mode==='biteWarn' && i>=p ? smooth(.8,.19,b.t) : 0;
  pitch-=tuck*.59;
  gape*=1-tuck;
  // The pending list can lose a member on a cut. Never infer the attacker from the array index.
  if (b.mode==='biteWarn' || b.mode==='bite') for (let k=0;k<b.bites.length;k++) {
    const q=b.bites[k];
    if(q.h!==i) continue;
    const at=b.mode==='biteWarn'?b.t+q.at:q.at;
    coil=(b.mode==='biteWarn'?smooth(.8,.24,b.t):1)*smooth(-.14,.04,at);
    strike=smooth(.08,-.06,at)*smooth(-.55,-.25,at);
    dir=lerp(dir,face,max(coil,strike));
    pitch=lerp(pitch,-.6-.32*smooth(.28,.03,at),coil);
    pitch=lerp(pitch,-.35,strike);
    gape+=smooth(1,.17,at)*smooth(-.13,-.04,at);
  }
  if(h.stun>0) {
    pitch=-.34+.32*sin(h.stun*23);
    gape=.34+.17*cos(h.stun*19);
    coil=strike=0;
  }
  dir=lerp(dir,face,max(gust,blow,air,brace));
  pitch=lerp(pitch,.09, gust);
  pitch=lerp(pitch,-.12,blow);
  pitch=lerp(pitch,1.36+(1-i)*.22,rain);
  if(sweeping) {
    dir=lerp(dir,b.sweepDir,sweeping);
    pitch=lerp(pitch,b.mode==='sweep' ? .03 : -.47,sweeping);
  }
  pitch+=flinch*.21+air*.24-brace*.34;
  gape=gape*(1-gust)+.68*blow+.54*rain+.36*sweeping;
  if (reach>.0001) {
    dir = lerp(dir,p===3 && i===1 ? b.open.side : -b.open.side,reach);
    pitch = lerp(pitch,p>1 && i===2 ? -1.47 : p===2 && i===1 ? -.78 : 0,reach);
  }
  // During sleep fold the heads against opposite shoulders, under the moss.
  pitch=lerp(pitch,.51+.32*sin(b.t*7+i*.42),roar);
  pitch=lerp(pitch,i===1?-.22:.17,sleep);
  dir=lerp(dir,i===2?-face:face,sleep);
  gape=lerp(lerp(gape,.94,roar),.01,sleep);
  const follow=reset?1:1-exp(-dt*(strike||coil?38:17));
  dir=n.direction=lerp(n.direction,dir,follow);
  pitch=n.tilt=lerp(n.tilt,pitch,follow);
  coil=n.coil=lerp(n.coil,coil,follow);
  const scale = (.96+.09*(age2+age3))*(1-.055*reach-.17*sleep-.11*strike);
  const yaw = -PI/2+dir*(1.31-(p===1 ? .59 : .31)*reach-.39*i*strike-.17*i*coil);
  const mouth=n.gape=lerp(n.gape,lerp(gape,.91,reach),follow);
  J.gill.scale.set(1+.26*gust,1+1.16*gust,1+.63*gust);
  J.eye.scale.setScalar(1-sleep);
  J.eye.scale.y*=h.stun>0 ? .17 : 1-.93*smooth(.96,1,sin(time*1.72+i*3))*(1-reach);
  J.mane.scale.setScalar(1+.27*gust+.22*rain);
  J.head.position.set(x-bx,y-by,z);
  J.head.rotation.set(h.stun ? .39*sin(h.stun*17) : 0,yaw,pitch*dir,'ZYX');
  J.head.scale.setScalar(scale);
  J.maxilla.rotation.z = .53*mouth;
  J.jaw.rotation.z = -.61*mouth;
  J.wind.scale.setScalar(1.03*reach);
  J.antler.scale.setScalar(age2*(1-.48*coil-.52*strike));
  J.flower.scale.setScalar(age3*(1-.4*coil-.43*strike));
  J.mane.rotation.z = .09*sin(time*2.3+i)+.24*blow-.17*rain;
  light.position.set(x,y,z+.67);
  light.material.opacity = .4*reach;
  const side = lerp(face*(1-i),i===2?0:i===0?-1:1,age3);
  a.set(lean+side*1.1,height+.43,-1.62+(1-i)*.54);
  d.copy(J.head.position);
  d.x -= cos(yaw)*cos(pitch)*.57;
  d.y -= cos(yaw)*sin(pitch*dir)*.57;
  d.z += sin(yaw)*.57;
  cutPose(n,b,h,i,reset,dt,dir,bx,by);
  if (fall) {
    d.x=lerp(d.x,i===2?face*1.26:(i===0?-4.1:4.1),fall);
    d.y=lerp(d.y,.37,fall);
    d.z=lerp(d.z,-.55,fall);
    J.tip.position.copy(d);
    J.tip.scale.multiplyScalar(1-fall);
    light.material.opacity*=1-fall;
  }
  const span = abs(a.x-d.x);
  const arch = lerp(lerp(1.55+.24*i,i===2?2.45:3.85,age3),
    wide ? (i===1?9.47:i===0?2.14:1.04) : p===1?4.25-i*1.25:i===2?2.94:1.75,reach);
  n.b.set(a.x-.42*face,a.y+arch,-2.62+.76*(1-i));
  n.c.set(d.x-dir*min(span*.42+.52,3.8),d.y+arch,-1.15);
  if (reach>.0001) {
    n.c.x = lerp(n.c.x,d.x-dir*(wide && i===1 ? -.52 : i===2 && p>1 ? .78 : .4),reach);
    n.b.x += reach*face*(wide && i===1 ? 6.05 : p===1 ? 1.54-i*.81 : 1.46);
  }
  // Rear into an S, unroll from its base and let the tip trail the bite.
  n.b.x+=face*(3.52*coil+2.55*strike+1.4*gust-1.42*blow);
  n.c.x-=face*(5.36*coil+.85*strike+1.48*gust);
  n.b.y+=coil*1.64+rain*2.05-1.3*brace;
  n.c.y-=coil*1.22+rain*3.15+1.14*blow;
  if(sweeping) {
    n.b.y=lerp(n.b.y,.55,sweeping);
    n.c.y=lerp(n.c.y,.72,sweeping);
    n.b.x=lerp(n.b.x,-b.sweepDir*1.25,sweeping);
    n.c.x=lerp(n.c.x,d.x*.67,sweeping);
    n.b.z+=sweeping*2.86; n.c.z+=sweeping*1.56;
  }
  if (sleep) {
    n.b.x=lerp(n.b.x,-face*2.7,sleep);
    n.c.x=lerp(n.c.x,-face*2.2,sleep);
    n.b.y=lerp(n.b.y,2.68+.19*i,sleep);
    n.c.y=lerp(n.c.y,2.53+.22*i,sleep);
  }
  if (fall) {
    n.b.y=lerp(n.b.y,.45,fall);
    n.c.y=lerp(n.c.y,.29,fall);
    n.c.x=lerp(n.c.x,d.x*.75,fall);
  }
  curve(n,.94+(age2+age3)*.19);
}
export function createHydra({scene,halo,behindRoad}) {
  const root = new T.Group(), body = make('hydra',root), J = body.J;
  const legs = joints(J,'root',4), toes = joints(J,'toe',4), plates = joints(J,'shield',4);
  const arms = Array.from({length:3},()=>shoot(root,halo));
  scene.add(root);
  const front=new T.Vector2(1,0);
  const motion={sleep:0,roar:0,fall:0,age2:0,age3:0,gust:0, blow:0, rain:0, air:0, brace:0, sweep:0, impact:0, lean:0, flash:0, flinch:0};
  let last, time=0, face=0, previousStep=0, previousX=0, travel=0, moving=0, flash=0;
  return {root, lit(one) {
    if (!root.visible) return;
    one(body,2.4,5);
    for(let i=0;i<3;i++) one(arms[i].f,4.2,8.4);
  }, update(b,dt,{near,fresh,coarse}) {
    root.visible = near && !(b.mode==='fallen' && !b.crumble);
    if (!root.visible) { last=null; return; }
    const reset=fresh || last!==b;
    last=b;
    time=reset ? 0 : time+dt;
    face=reset ? b.face : lerp(face,b.face,1-exp(-dt*9));
    const bx=X(b.x), by=Y(b.y), p=b.phase, wide=p===3;
    const m=motion, mode=b.mode, follow=reset?1:1-exp(-dt*12);
    if(reset) { travel=X(b.step)*b.face; moving=0; flash=0; }
    else {
      travel+=X(b.step-previousStep)*Math.sign(b.x-previousX);
      if (dt>0) moving=lerp(moving,+(b.step>previousStep),follow);
    }
    previousStep=b.step; previousX=b.x;
    const gait=travel/3.36, bob=moving*cos(gait*PI*4);
    m.flash=b.flash>flash || reset ? min(.72,b.flash*6) : min(b.flash*6,m.flash*exp(-dt*21));
    flash=b.flash;
    m.flinch=clamp01((b.flinch||0)/.3);
    m.gust=lerp(m.gust,mode==='beatWarn'?smooth(1,.16,b.t):0,follow);
    m.blow=lerp(m.blow,b.slammed>0?1:0,reset?1:1-exp(-dt*24));
    m.rain=lerp(m.rain,mode==='rainWarn'?smooth(1,.28,b.t):0,follow);
    m.sweep=lerp(m.sweep,mode==='sweepWarn'?smooth(1.1,.26,b.t):+(mode==='sweep'),follow);
    m.brace=lerp(m.brace,mode==='hopWarn'?smooth(.6,.11,b.t):0,follow);
    m.air=clamp01(by/4.8);
    m.impact=max((b.stabbed||0)*5,m.blow);
    const waking=mode==='roar' && p===1;
    const sleep=m.sleep=mode==='roam'?1:waking?smooth(.66,1.56,b.t):0;
    const fall=m.fall=mode==='fallen'?smooth(4.33,2.14,b.crumble):0;
    const roar=m.roar=mode==='roar'?smooth(1,.54,b.t)*smooth(.03,.38,b.t):0;
    const age2=m.age2=p===1?0:p===2 && mode==='roar'?smooth(4.04,1.42,b.t):1;
    const age3=m.age3=!wide?0:mode==='roar'?smooth(4.48,1.38,b.t):1;
    const raised=age2-age3;
    const inhale=(lerp(sin(time*2.1),sin(time*1.18),sleep)+m.gust*1.7+
      (b.breathing?1.52*smooth(b.long,0,b.t):0))*(1-fall);
    const reel=b.mode==='reel'?2.3-b.t:0;
    const rock=sin(reel*9)*exp(-reel*1.9);
    const lift=smooth(.12,.5,reel)*smooth(2.27,1.63,reel);
    const lean=m.lean=rock*1.23+face*(m.blow*.91-m.gust*.69-.33*m.flinch+.58*m.sweep)+.23*moving*sin(gait*2*PI);
    const height=lerp(1.9+raised*1.63+age3*.55+rock*.56-lift*.64+.12*bob-
      (.68+.55*raised)*m.brace+.44*m.rain-.37*m.impact+.09*inhale-.69*sleep+.38*roar,.24,fall);
    const width=1.13-.25*raised+.26*age3+.14*sleep;
    body.root.position.set(bx,by,-1.64);
    body.select(coarse); body.flash.w=m.flash;
    J.stock.position.set(lean,height,0);
    J.stock.rotation.y=face*.19+.036*sin(time*1.6)*(1-fall);
    J.stock.rotation.z=rock*.39-lean*.17;
    J.stock.scale.set(width,lerp(.93+.2*raised+.45*age3+.04*inhale-.23*sleep,.51,fall),1);
    J.heart.scale.setScalar(lerp(.4,1+.07*inhale,age2)*(1-fall));
    for(let k=0;k<4;k++){
      const sign=k%2?1:-1, z=k<2?1:-1;
      plates[k].position.x=sign*lerp(-.29,.38,age2);
      // Diagonal pairs plant for 57% of a stride. Distance runs backwards when backing up.
      const unit=gait+(z*sign>0 ? .5 : 0), phase=unit-Math.floor(unit);
      const swing=clamp01((phase-.57)/.43), up=sin(PI*swing);
      const step=3.36*(.285-phase+smooth(0,1,swing))*moving;
      const footY=up*.69*moving+(.43-.24*sign*face)*m.air;
      const x=sign*((1.98+.36*age3-.47*raised)+z*.49-m.air*.68+m.brace*.28)+step;
      const dx=sign*width*1.15-x+lean+face*.17*z;
      legs[k].position.set(x,.16+footY,z*.89);
      legs[k].rotation.z=atan2(-dx,height-footY);
      const r=1+.31*age3-.17*raised;
      legs[k].scale.set(r,hypot(dx,height-footY)*.5,r);
      toes[k].position.set(x,footY,z*.89);
      toes[k].rotation.z=sign*(.34*up*moving-.38*m.air);
      toes[k].scale.set(r,1,r);
    }
    if (behindRoad) behindRoad(body.behind.value,-5.5,-.4,-3.6);
    for(let i=0;i<3;i++) {
      const n=arms[i];
      // During intake bring the mouths ahead of the lift slabs. Keep the hero
      // in front when a bite or the sweep crosses the player plane.
      if (behindRoad) n.f.behind.value.copy(body.behind.value).lerp(front, b.breathing?1:
        mode==='stoop'?smooth(.83,.23,b.t):n.release);
      pose(n,b,i,dt,reset,time,bx,by,height,face,coarse,motion);
    }
  }};
}
export function frame(view, eye, dt, snap) {
  const active = boss && boss.mode !== 'fallen' && boss.mode !== 'roam' && !two.on;
  const k = eye.wood = lerp(eye.wood || 0,+!!active,snap?1:1-exp(-dt*3));
  if (k && boss) {
    const x = X(boss.x), distance = abs(x-eye.px);
    const sweep=eye.hydraSweep=lerp(eye.hydraSweep||0,+(boss.mode==='sweepWarn'||boss.mode==='sweep'),snap?1:1-exp(-dt*5));
    view.cx = lerp(view.cx,lerp(eye.px,x,.53+.31*sweep),k);
    view.cy = lerp(view.cy,4.42+Y(boss.y)*.46+eye.py*.13,k);
    view.dist = lerp(view.dist,max(25.4+3*sweep,15+distance*1.21),k);
  }
  return view;
}
