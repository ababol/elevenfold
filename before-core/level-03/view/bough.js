// The broken side of the Rook. Angles are absolute in the picture,
// measured down from a horizontal branch pointing to the left.
import * as T from 'three';
import {S, Y, lerp, smooth, clamp01} from './kit.js';
const {sin, cos, atan2, acos, hypot, max, min, abs, exp, PI} = Math;
const REST = [-.83, -.50, -.22, .04, .39], OUT = [-.62, -.30, -.04, .10, .19];
const REBOUND = [-1.21,-.51,-.14,-.16,-.095];
const INHALE = 12, RUSTLE = .115;
const TRAIL = [1.01,1.00,.97,.92,.84,.74,.62,.49,.33,.23];
const COIL = [-2.66, -2.01, -1.2, -.15, 1.07];
const HIGH = [-1.12,-.77,-.32,.08,.32], LOW = [.50,.43,.32,.13,.01];
const LAND=.23, FLARE=.39, FLOOR=.07;
const BLOOM = 1.7, SPROUT = .157, BUD = .069;
const FOLD = [-2.26,-1.23,-.22,.93,2.41], OPEN = 1.235, MIN_SIZE = .76;
const pivot = new T.Quaternion(), restPitch = new Float64Array(5);
const STEP = 1/240, WIND = .38, RELEASE = .245, RECOVER = .41;
const ROLL = 1.56, RAKE = .205, CLEAR = .095;
const CROWN = 1.29, ELBOW = 2.36, EXTEND = .39, PEEL = .127;
// Low fork of the last heartwood twig in tree5 local space.
const TIP_X = 2.2192, TIP_H = .9223*cos(ROLL)-.3187*sin(ROLL);
const reach = TIP_X*cos(RAKE)+TIP_H*sin(RAKE), drop = TIP_X*sin(RAKE)-TIP_H*cos(RAKE);
const socket = new T.Quaternion().setFromEuler(new T.Euler(0,-.35,-.97));
const upOffset = new T.Vector3(), up = new T.Vector3(0,1,0), pin = new T.Vector3(), chain = new T.Quaternion();
const axis = new T.Vector3(0,0,1), q = new T.Quaternion(), eu = new T.Euler(), before = new T.Quaternion();
const clamp = (x,r) => min(r,max(-r,x));
const group = (a,b,angle) => hypot(a+b*cos(angle),b*sin(angle));
const offset = (a,b,angle) => atan2(b*sin(angle),a+b*cos(angle));
const pulse = (x,start,end) => sin(PI*clamp01((x-start)/(end-start)));
// The first stone flattens the arm. It skips on three smaller stones.
const strike = k => pulse(k,0,.146)-.48*pulse(k,.146,.26)
  +.60*pulse(k,.33,.46)+.40*pulse(k,.57,.72)+.23*pulse(k,.8,.92);
export function branch(W) {
  const links = Array.from({length:5}, (_,i) => W.J['tree'+(i+1)]);
  const leaves = Array.from({length:10}, (_,i) => W.J['leaf'+i]);
  const len = new Float64Array(4), bias = new Float64Array(4), cant = new Float64Array(5);
  for (let i=0;i<4;i++) {
    const v = links[i+1].position, h = v.y*cos(ROLL)-v.z*sin(ROLL);
    cant[i]=atan2(-v.z,-v.x);
    len[i] = hypot(v.x,h);
    bias[i] = atan2(-h,-v.x);
  }
  // Save each piece's local vertices once. With one bone per vertex
  // a support test only needs the second row of its world matrix.
  const geo=W.mesh.geometry.attributes, sk=W.mesh.skeleton;
  const clouds=sk.bones.map((bone,i)=>{
    const points=[];
    for(let n=0;n<geo.position.count;n++) if(geo.skinIndex.getX(n)===i){
      pin.fromBufferAttribute(geo.position,n).applyMatrix4(sk.boneInverses[i]);
      points.push(pin.x,pin.y,pin.z);
    }
    return {bone, points:new Float32Array(points)};
  });
  return {links, leaves, len, bias, cant, clouds, landing:-10, hit:-10, airborne:false, aim:new Float64Array(5), pitch:new Float64Array(5),
    a:new Float64Array(15), v:new Float64Array(15), last:new Float64Array(5), breath:new Float64Array(6),
    end:-10, active:false, spare:0, x:0, y:0, z:0};
}

// Lock the toe of the rake to the road. Group the first four links in
// pairs. Their internal curvature is free, the elbow closes the triangle.
function rake(w, x, y, k, shock=0) {
  const L=w.len, a=w.aim, p=w.bias;
  const chatter = sin(55*k)*sin(21*k);
  const c=.06+ELBOW*smooth(.08,.69,k)+.026*chatter+.51*shock;
  const d=.09+.26*k+.44*shock;
  const u=group(L[0],L[1],c), v=group(L[2],L[3],d);
  // A little extension is needed to reach the very first stone.
  const span=(u+v)*.988, dot=x*reach+y*drop, den=span*span-reach*reach-drop*drop;
  const need=(Math.sqrt(dot*dot+den*(x*x+y*y))-dot)/den;
  // As the elbow rises above the shoulder it takes up the slack
  // again. Keep the final fork firmly planted through the bend.
  const length=1+EXTEND*smooth(.35,.71,k);
  const scale=length+.5*(need-length+hypot(need-length,.052));
  x=x/scale-reach; y=y/scale-drop;
  const r=hypot(x,y), dir=atan2(y,x);
  const l=dir+acos(clamp((r*r+u*u-v*v)/(2*u*r),1))+offset(L[0],L[1],c);
  const h=dir-acos(clamp((r*r+v*v-u*u)/(2*v*r),1))+offset(L[2],L[3],d);
  a[0]=l-p[0]; a[1]=l-c-p[1]; a[2]=h-p[2]; a[3]=h-d-p[3]; a[4]=RAKE;
  return scale;
}

function clearance(W,w,y,roof,ground,minimum) {
  // Use the current parent transform. view.js sets the bird's
  // translation after posing it, so take heights from the socket.
  W.root.updateWorldMatrix(true,true);
  const base=W.root.matrixWorld.elements[13];
  let low=0, high=0;
  for(let n=0;n<w.clouds.length;n++) {
    const {bone,points}=w.clouds[n], m=bone.matrixWorld.elements;
    const a=m[1], b=m[5], c=m[9], d=m[13]-base;
    for(let i=0;i<points.length;i+=3){
      const h=points[i]*a+points[i+1]*b+points[i+2]*c+d;
      if(h<low) low=h;
      if(h>high) high=h;
    }
  }
  const cap=high>roof-y?(roof-y)/high:1;
  const floor=low<ground-y?(y-ground)/(-low):1;
  W.root.scale.multiplyScalar(max(minimum,min(cap,floor)));
}

function spring(w,i,target,speed,drag) {
  w.v[i]+=STEP*((target-w.a[i])*speed*speed-2*drag*speed*w.v[i]);
  w.a[i]+=STEP*w.v[i];
}
export function wood(f,g,b,now,dt) {
  const W=g.wing, w=g.branch, J=f.J, T0=TUNE.boss;
  W.root.visible=!b.arm;
  if (b.arm) { g.tree=0; w.active=false; return; }
  const fresh=!w.active || g.snap;
  g.tree=g.snap?1:min(1,g.tree+dt/BLOOM);
  const warn=b.mode==='sweepWarn', sweep=b.swept>0;
  const fly=b.mode==='fly', air=fly || b.mode==='hop', fallen=b.mode==='fallen';
  const brace=b.mode==='flyWarn'||b.mode==='hopWarn'||b.mode==='beatWarn'||b.mode==='rainWarn';
  const t=b.t, yaw=abs(f.life.yaw), sign=f.root.scale.x<0?-1:1;
  if(fresh){ w.end=w.landing=w.hit=-10; w.airborne=false; }
  if(w.airborne&&!air&&b.slammed>0) w.landing=now;
  w.airborne=air;
  if(b.slammed>0){
    if(now-w.landing<.5) w.landing=now+b.slammed-.3;
    else w.hit=now+b.slammed-.3;
  }
  const after=now-w.landing, hit=now-w.hit;
  const touchdown=air?smooth(LAND,0,t):1-smooth(.16,.16+FLARE,after);
  const k=sweep?clamp01(1-b.swept/T0.sweep):0;
  J.wingR1.quaternion.copy(socket);
  W.root.quaternion.identity();
  W.root.position.copy(J.wingR2.position);
  // Measure the socket before view.js places the bird for this picture.
  chain.setFromAxisAngle(up,-yaw);
  pin.copy(W.root.position).applyQuaternion(socket).add(J.wingR1.position)
    .applyQuaternion(J.body.quaternion).add(J.body.position).applyQuaternion(chain).multiplyScalar(g.size);
  chain.multiply(J.body.quaternion).multiply(socket);
  pin.x+=sign*(f.shift+(b.onTop>T0.topTime-.9?.1*sin(now*60):0));
  pin.y+=Y(b.y);
  if(fallen) pin.y-=5.5*clamp01((.75-b.crumble)/.75)**2;
  // At zero yaw the rig mirrors. Pull the socket into the hollow
  // behind the neck first, so both versions share the same centre.
  // Anticipate the fast reversal at the stall. At both the stall
  // and touchdown the whole fan passes over the head before opening.
  const stall=fly?T0.fly*.65+T0.diveWarn-t:2;
  const brake=smooth(-.21,.025,stall)*(1-smooth(.10,.43,stall));
  const aperture=sweep?1:1-max(touchdown,brake,1-smooth(.12,OPEN,yaw));
  const fold=1-aperture;
  const side=sweep?-b.face:sign;
  const plane=PI*.5*fold;
  pivot.setFromAxisAngle(up,plane);
  // The body shift is filtered once per draw. Centre the socket on
  // the interval during the rapid retreat to the grate.
  const retreat=b.mode==='stoop'?T0.stoop-t:0;
  const rate=10*smooth(.08,.33,retreat);
  let centre=.5*dt*rate*max(0,4.05+f.life.shift);
  const braceAge=brace?(b.full&&b.mode==='beatWarn'?.8:T0[b.mode])-t:0;
  if(b.mode==='beatWarn'||b.mode==='rainWarn'){
    // Integrate the shift into the rain crouch or the gust stance.
    const u=clamp01(braceAge/.104);
    const integral=.104*u*u*u*(1-.5*u)+max(0,braceAge-.104);
    const shift=b.mode==='rainWarn'?-1.32:.33;
    const start=b.mode==='beatWarn'&&b.full?-4.05:0;
    const ideal=shift+(start-shift)*exp(-20*integral);
    centre=(ideal-f.life.shift)*sin(yaw);
  }
  const tuck=.57*(sweep?smooth(.78,1,k):1-smooth(0,.35,now-w.end));
  const steady=sweep?1:1-smooth(0,.26,now-w.end);
  // A new bud braces against the impact of the old wing breaking.
  const braceBud=(1-smooth(.03,.24,g.tree*BLOOM))*.68;
  if(fold>0||centre||tuck||steady||braceBud){
    const shift=upOffset.set(-pin.x*fold+(tuck-centre)*aperture,.79*fold,(-2.39-pin.z)*fold);
    shift.x+=steady*(-.5-pin.x);
    shift.y+=CROWN*(sweep?smooth(.42,.68,k):1-smooth(0,.15,now-w.end));
    shift.z+=steady*(-2.15-pin.z);
    shift.x+=braceBud*(-.26-pin.x);
    shift.y+=braceBud*(6.1-pin.y);
    shift.z+=braceBud*(-2.22-pin.z);
    pin.add(shift);
    W.root.position.add(shift.applyQuaternion(q.copy(chain).invert()).divideScalar(g.size));
  }
  const x=pin.x, y=pin.y;
  const dx=fresh||!dt?0:clamp((x-w.x)/dt,25);
  const dy=fresh||!dt?0:clamp((y-w.y)/dt,20);
  const dz=fresh||!dt?0:clamp((pin.z-w.z)/dt,12);
  w.x=x; w.y=y; w.z=pin.z;
  if (fresh) { w.active=true; w.v.fill(0); w.breath.fill(lung); w.spare=0; }
  if (sweep) w.end=now+b.swept;
  const since=now-w.end, recovering=!sweep&&since>=0&&since<RECOVER+.42;
  const a=w.a, v=w.v, pitch=w.pitch, breath=w.breath;
  // Let the draw travel along the bough. The last spray feels
  // the change of wind about half a second after the root.
  const wind=1-exp(-INHALE*dt);
  for(let i=0;i<6;i++) breath[i]+=((i?breath[i-1]:lung)-breath[i])*wind;
  for(let i=0;i<5;i++){
    let goal=lerp(REST[i],OUT[i],.5-.5*breath[i])+.017*sin(now*1.7-i*.78);
    if (air) {
      const high=lerp(HIGH[i],-.43+.15*i,smooth(7.5,10.5,y));
      goal=lerp(high,LOW[i],.5+.5*sin(now*(fly?6.2:9)-.15*i));
    }
    else if (brace) {
      const prep=b.mode==='rainWarn'?lerp(HIGH[i],REST[i],.3+.10*sin(now*46)):HIGH[i];
      goal=lerp(goal,prep,smooth(0,.106,braceAge));
    }
    else if (hit<.23) goal=HIGH[i];
    pitch[i]=goal;
    if(fresh) a[i]=w.last[i]=goal;
  }
  // The farther links and the leaves resist changes of direction at
  // the shoulder. Drive them even between attacks and during a turn.
  w.spare+=dt;
  while(w.spare>=STEP-1e-10){
    w.spare-=STEP;
    const u=dt?clamp01(1-w.spare/dt):1;
    for(let i=0;i<5;i++){
      const torque=(dy*.008+dx*.004+dz*.005)*(.34+.22*i);
      const target=lerp(w.last[i],pitch[i],u)+torque+(i?-.011*v[i-1]:0);
      spring(w,i,target,(air?21:15)-1.4*i,.72);
    }
    for(let i=0;i<10;i++) spring(w,5+i,clamp(-v[i>>1]*.047-dy*.011,.6),23-i*.6,.43);
  }
  w.last.set(pitch);
  const elapsed=T0.sweepWarn-t, progress=recovering?1:k;
  const shock=sweep?strike(k):0;
  let scale=1, roll=-.28, press=0;
  const age=g.tree*BLOOM;
  const load=warn?smooth(.045,WIND,elapsed):0;
  if(warn||sweep||recovering){
    const ground=CLEAR+.12*max(0,shock)+.012*sin(72*progress)*sin(27*progress);
    const stretch=rake(w,((20+T0.sweepReach*(1-progress))*S+pin.x)/g.size,(y-ground)/g.size,progress,shock);
    const pull=smooth(.46,.93,elapsed)*.135+smooth(.83,.94,elapsed)*.11;
    press=warn? smooth(RELEASE+.04,.048,t) : sweep?1:1-smooth(.018,.23,since);
    scale=lerp(scale,stretch,recovering?1-smooth(0,.14,since):press);
    roll=lerp(roll+.43*load,ROLL,press);
    for(let i=0;i<5;i++){
      let angle=a[i];
      if(warn){
        const e=elapsed-i*.021;
        const dip=.31*smooth(0,.084,e)*(1-smooth(.09,.225,e));
        angle=lerp(angle+dip,COIL[i]-pull+.026*sin(33*e)*load,smooth(.065,WIND,e));
        angle=lerp(angle,w.aim[i],smooth(RELEASE-.018*i,0,t));
      }else if(sweep) angle=w.aim[i];
      else {
        // Lead the release with the long links near the road. The
        // butt of the bough is already pointing up over the crown.
        const peel=smooth(0,PEEL-.009*i,since);
        const sink=smooth(.145+.009*i,RECOVER+.025*i,since);
        const lifted=lerp(w.aim[i]-(i?0:2*PI),REBOUND[i],peel);
        angle=lerp(lifted,angle,sink);
      }
      pitch[i]=angle;
    }
  }else for(let i=0;i<5;i++) pitch[i]=a[i];
  if(hit<.66&&!sweep&&!fallen) {
    // Pin the instant of the blow to the rule, including hit stop.
    for(let i=0;i<5;i++){
      const e=hit-i*.012;
      const beat=smooth(0,.155,e)*(1-smooth(.235,.54,e));
      pitch[i]=lerp(pitch[i],LOW[i],beat)-.14*sin(16*(e-.31))*smooth(.32,.44,e)*(1-smooth(.46,.60,e));
    }
    press=.86*smooth(.015,.16,hit)*(1-smooth(.24,.53,hit));
    roll=lerp(roll,1.27,press);
  }
  if(fallen) {
    const time=1.6-b.crumble;
    // The branch buckles under its own weight. The last fork
    // skips once, then rests while the body collapses behind it.
    const bounce=.54*sin(PI*clamp01((time-.34)/.29));
    const stretch=rake(w,8.35/g.size,(y-CLEAR-bounce)/g.size,.21);
    press=smooth(.01,.135,time);
    roll=lerp(roll,ROLL,smooth(.035,.22,time));
    scale=lerp(scale,stretch,press);
    for(let i=0;i<5;i++) pitch[i]=lerp(a[i],w.aim[i],smooth(.014*i,.28+.015*i,time));
  }
  if(age<BLOOM){
    // The stalk breaks through in three pushes. Uncurl each new
    // length from the bud, then send a tremor back down the branch.
    const surge=smooth(.03,.24,age)-smooth(.24,.43,age)
      +.72*(smooth(.43,.58,age)-smooth(.58,.8,age))
      +.43*(smooth(.78,.93,age)-smooth(.93,1.14,age));
    for(let i=0;i<5;i++){
      const e=age-i*SPROUT;
      const shake=max(0,age-1.11-.045*i);
      pitch[i]=lerp(-1.83+i*.81,pitch[i],smooth(.16,.76,e))
          -.33*surge+.22*sin(21*shake)*exp(-6*shake)*(1-smooth(1.48,BLOOM,age));
    }
    roll+=.71*(1-smooth(.5,1.34,age))-.2*surge;
  }
  restPitch.set(pitch);
  if(fold>0){
    // Wind the five lengths into a crook. Root leads on the way
    // out, the last two joints linger, then catch up and spring past.
    const leaving=side===-b.face&&!air || touchdown>0&&!air || brake>0&&stall>.08;
    roll=lerp(roll,0,fold);
    for(let i=0;i<5;i++) {
      const delayed=fold+(leaving?1:-1)*i*.12*fold*aperture;
      const spring=leaving?.15*sin(aperture*PI*2)*sin(PI*aperture):0;
      pitch[i]=lerp(pitch[i],FOLD[i],delayed)+spring;
    }
  }
  // At the mirror, remove the small twists between knuckles so
  // every pivot lands exactly in the centre plane.
  if(sweep && sign===b.face){
    W.root.position.add(upOffset.set(-2*pin.x,0,0).applyQuaternion(q.copy(chain).invert()).divideScalar(g.size));
  }
  W.root.quaternion.copy(chain).invert();
  W.root.scale.set(sign*side*scale,scale,scale);
  let parentSize=1;
  before.identity();
  for(let i=0;i<5;i++){
    const start=SPROUT*i;
    const size=.07+.93*smooth(start,start+.42,age)+.075*(smooth(start+.28,start+.42,age)-smooth(start+.42,start+.58,age));
    // Cancel the parent's scale before stretching the next internode.
    w.links[i].scale.setScalar(size/parentSize);
    parentSize=size;
    q.setFromEuler(eu.set(roll,w.cant[i]*fold,pitch[i],'ZYX')).premultiply(pivot);
    w.links[i].quaternion.copy(before.invert()).multiply(q);
    before.copy(q);
    for(let j=2*i;j<2*i+2;j++){
      const l=w.leaves[j];
      const bud=age-.59-j*BUD;
      const opening=smooth(0,.15,bud);
      const pop=opening-smooth(.15,.31,bud);
      l.scale.setScalar(max(.001,opening+.22*pop));
      const shake=recovering?.21*sin(since*44-j*.74)*exp(-4*since):0;
      const drag=a[5+j]+shake+.048*sin(now*3.1+j)+RUSTLE*breath[i+1];
      const twist=.9-.05*j+drag+.36*pop;
      const cant=-.3+.05*j+.32*drag-1.05*(1-opening);
      if(press>0){
        // Use the same side of the arc through the entire stroke.
        // Shortest-path slerp can flip when a leaf passes half a turn.
        const trail=j<4?1.18*smooth(.34,.64,progress):0;
        const closed=recovering?1-smooth(.071+.002*j,.229,since):press;
        const comb=(recovering?PI:-PI)-TRAIL[j]+.105+.052*sin(j+37*progress)+(j>=6?.122:.11*shock)-trail;
        const tilt=lerp(roll+twist,.42+.15*sin(j)+.64*trail,closed);
        const swing=lerp(pitch[i],comb,closed);
        q.setFromEuler(eu.set(tilt,0,swing,'ZYX')).premultiply(pivot);
        l.quaternion.copy(before).invert().multiply(q);
        l.quaternion.multiply(q.setFromAxisAngle(axis,cant*(1-closed)));
      }else if(fold>0){
        const fan=smooth(0,.84,fold);
        const lift=lerp(restPitch[i],-.49+.046*i,fan);
        const face=lerp(roll+twist,side*(j%2?1:-1)*1.19,fan);
        q.setFromEuler(eu.set(face,0,lift,'ZYX')).premultiply(pivot);
        l.quaternion.copy(before).invert().multiply(q);
        l.quaternion.multiply(q.setFromAxisAngle(axis,cant*(1-fan)));
      }else l.rotation.set(twist,0,cant);
    }
  }
  if(!sweep && (warn||recovering||air||brace||fallen||hit<.72||fold>0)){
    const roof=max(y+3.4,air?14.3:warn?13.25:recovering?12.3:10.85);
    clearance(W,w,y,roof,FLOOR,fallen?.04:MIN_SIZE);
  }
}
