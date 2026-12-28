// The face leads the rise. The palms lead the arms, with the elbows trailing below.
import * as T from 'three';
import {X,Y,S,clamp01,smooth,lerp} from './kit.js';
const {sin,cos,min,max}=Math;
export function height(b) {
  if(b.mode==='fallen') return 2*(1-smooth(.9,4.7,b.long-b.crumble));
  if(b.mode!=='roar'||b.phase===1) return b.phase-1;
  return b.phase-2+smooth(.36,b.long-.65,b.long-b.t);
}
function arm(rig,side,sign) {
  const {j,child,apply}=rig, shoulder=child('shoulder'+side,j.torso), cloak=child('cloak'+side,j.torso);
  const upper=j['upper'+side], fore=j['elbow'+side], palm=j['palm'+side], back=child('wrist'+side,palm), thumb=child('thumb'+side,palm);
  const shoulderY=shoulder.position.y;
  const digits=Array.from({length:4},(_,i)=>child('digit'+side+i,palm));
  const wrist=new T.Vector3(), elbow=new T.Vector3(), base=new T.Vector3(), dir=new T.Vector3(), pole=new T.Vector3();
  const axis=new T.Vector3(0,1,0), q=new T.Quaternion(), temp=new T.Matrix4();
  function link(b,end,from,to,size) {
    dir.subVectors(end.bind,b.bind);
    const length=dir.length();
    q.setFromUnitVectors(dir.normalize(),axis);
    b.matrix.makeRotationFromQuaternion(q);
    dir.subVectors(to,from);
    temp.makeScale(size,dir.length()/length,size);
    b.matrix.premultiply(temp);
    q.setFromUnitVectors(axis,dir.normalize());
    b.matrix.premultiply(temp.makeRotationFromQuaternion(q)).setPosition(from);
  }
  return (s,x,y,z,t)=>{
    const left=sign<0, grip=left?s.gripL:s.gripR, up=left?s.upL:s.upR;
    const shrug=s.shrug+up*.62;
    shoulder.position.y=shoulderY+shrug;
    shoulder.rotation.z=sign*(.26*shrug-.14);
    const plate=sign<0?s.plateL:s.plateR;
    shoulder.scale.setScalar(.79+.21*plate);
    cloak.rotation.z=sign*(s.sit*.48+.09*sin(t*1.43)*s.sit);
    cloak.position.y=cloak.bind.y-j.torso.bind.y-1.42*s.sit;
    apply(shoulder); apply(cloak);
    const size=.96+.1*s.stand, reach=s.reach;
    palm.rotation.set(.16-1.6*up+.5*reach,sign*(.21-.48*up-.9*grip),sign*(.18-.68*up+.18*grip),'ZXY');
    palm.rotation.z+=sign*grip*(1-s.hold)*1.12;
    palm.scale.setScalar(size);
    wrist.set(sign*.44,-.26,-1.15).multiplyScalar(size).applyQuaternion(palm.quaternion);
    wrist.x+=x; wrist.y+=y; wrist.z+=z;
    if(!left && s.offer){
      wrist.lerp(base.set(s.wristX,s.palmY-.86,-.15),s.offer);
      palm.scale.multiplyScalar(1-smooth(.25,.78,s.offer));
    }
    palm.position.copy(wrist);
    apply(palm); apply(back);
    thumb.rotation.set(-.3*up,sign*.91*grip,sign*.17*reach);
    apply(thumb);
    for(let i=0;i<4;i++){
      const d=digits[i];
      d.rotation.set(.13-.84*up+2.18*grip+.05*sin(t*2.7+i),
        sign*(i-1)*.07*up,sign*(i-1)*.14*up);
      apply(d);
    }
    // Put the shaft inside the curled fingers.
    (left?s.L:s.R).set(-sign*.51,-.89,1.78).applyMatrix4(palm.matrix);
    base.setFromMatrixPosition(shoulder.matrix);
    dir.subVectors(wrist,base).normalize();
    pole.set(sign*(.71-.52*reach),-1,-.28);
    pole.addScaledVector(dir,-pole.dot(dir)).normalize();
    const length=base.distanceTo(wrist);
    elbow.lerpVectors(base,wrist,.48).addScaledVector(pole,Math.sqrt(max(1,25*size*size-length*length*.25))+.18*sin(t*1.6+sign));
    // Carry the walkable palm on the same bronze-cuffed forearm used in combat.
    if(!left && s.offer) elbow.lerp(dir.set(s.wristX+6.65,.18+.72*s.rise,-2.16),s.offer);
    link(upper,fore,base,elbow,size);
    link(fore,palm,elbow,wrist,size);
  };
}
export function animate(rig) {
  const {j,child,apply,u}=rig, head=j.neck, trunk=j.torso, jaw=child('jaw',head), mouth=child('laugh',head), teeth=child('teeth',head);
  const left=arm(rig,'L',-1), right=arm(rig,'R',1);
  const face=['L','R'].map((side,i)=>({eye:child('eye'+side,head),iris:child('iris'+side,head),lid:child('lid'+side,head),beard:child('beard'+side,head),sign:i?1:-1}));
  const s={lip:new T.Vector3(),L:new T.Vector3(),R:new T.Vector3()};
  function pose(b,t,quiet,rise) {
    const m=b.mode, fallen=m==='fallen', roar=m==='roar', duration=b.long||1;
    const age=duration-(fallen?b.crumble:b.t), k=clamp01(age/duration);
    s.time=t;
    const h=height(b), sit=s.sit=min(1,h), stand=s.stand=max(0,h-1);
    const awake=s.awake=fallen?1-smooth(1.7,4.35,age):m==='roam'?0:roar&&b.phase===1?smooth(.14,1.98,age):1;
    const wind=s.wind=roar&&b.phase>1?sin(k*Math.PI):0;
    const cast=m==='cast',live=m==='live',side=b.side;
    const reach=s.reach=cast?smooth(0,.19,k)*(1-smooth(.34,.62,k)):0;
    const raise=cast?smooth(.32,.66,k)*(1-smooth(.81,.985,k)):0;
    const sling=cast?smooth(.82,.99,k):live?1-smooth(.09,.86,age):0;
    const snap=s.shock=b.shock>0?smooth(0,.24,3.2-b.shock)*smooth(0,.85,b.shock):0;
    const laugh=s.laugh=.76*wind*smooth(.28,.63,k)+.84*snap*smooth(1.67,2.4,b.shock);
    const draw=reach, bend=thunderBend(b);
    const beat=t*12, shake=laugh*(quiet ? .15:.67)*sin(beat), breath=sin(t*1.55), hit=b.flash/.35;
    s.shrug=.22*laugh+.27*shake;
    const sweep=roar && b.phase===3?smooth(.12,.42,k)*(1-smooth(.66,.93,k)):0;
    const hold=s.hold=b.phase===3?(cast?smooth(.66,.98,k):live?1:smooth(2.78,3.2,b.shock)):0;
    s.charge=b.phase===3&&live?smooth(1.18,1.61,age)+smooth(2.21,2.63,age):b.shock?2:0;
    s.giant=hold*(1-snap);
    s.plateL=b.phase===1&&b.broken!==-1?1:b.struck===-1&&(b.phase===1||roar&&b.phase===2)?hit:0;
    s.plateR=b.phase===1&&b.broken!==1?1:b.struck===1&&(b.phase===1||roar&&b.phase===2)?hit:0;
    s.offer=fallen?smooth(3.12,4.78,age):0;
    s.rise=rise;
    s.wristX=fallen?X(gate.foot+HAND.run+HAND.wide-b.x)+.31:0;
    s.palmY=fallen?HAND.high*S+rise+2.28*smooth(5.97,4.16,age):0;
    rig.u.plates.value.set(s.plateL,s.plateR);
    const startle=roar&&b.phase===2?smooth(0,.14,k)*smooth(.45,.22,k):0;
    const look=lerp(b.face*awake,b.struck||0,startle), open=b.phase===2?sit:0;
    u.shock.value=snap+.14*s.offer;
    s.puff=smooth(1.16,3.09,3.2-b.shock);
    const yawn=fallen?sin(Math.PI*min(1,age/3)):0;
    const arc=live&&b.phase===2?smooth(0,.89,age)*smooth(2.54,3.54,b.t):0;
    const ring=live&&b.phase!==2?smooth(1.93,.36,b.t)*smooth(0,.23,b.t):0;
    const bow=.85*ring+.72*startle+.91*raise-.93*sling-.39*reach+.18*shake+.13*breath+.43*wind;
    const x=.52*look+.7*side*(sling-raise);
    trunk.position.set(x,8.35+3.46*sit-1.6*stand-6.64*(1-awake)+bow-4.1*bend+.8*rise,-7.41);
    trunk.rotation.set(.01-.091*laugh-.11*hit+.16*bend,.23*look,.12*side*(raise-sling)+.042*shake-.12*side*bend,'YXZ');
    trunk.scale.set(.99+.12*draw+.14*stand,.93+.07*stand,1+.12*draw);
    apply(trunk);
    head.position.set(x+1.86*(1-awake)+.48*look+side*2.1*bend,8.15+3.78*sit-2.27*stand-4.46*(1-awake)+bow-5.7*bend+ .38*s.offer+.95*rise,-5.51+1.16*bend);
    head.scale.setScalar(1.25-.09*sit+.03*stand);
    const lean=-.62*(1-awake)+.16*look+.21*side*(raise-sling)+.18*side*bend;
    head.rotation.set(.15+.11*sit+.15*draw+.26*startle-.366*laugh+.064*shake-.22*hit-.2*yawn,.42*look,
      lean+.34*s.offer+.06*shake,'YXZ');
    apply(head);
    s.lip.set(0,-1.23,2.3).applyMatrix4(head.matrix);

    const smile=max(yawn,laugh,.6*draw,.85*snap,.75*startle);
    u.laugh.value=laugh;
    jaw.rotation.x=.21*smile+.113*shake-.05*draw;
    jaw.position.y=-1.15-.45*smile-.35*laugh-.23*shake;
    jaw.scale.y=1-.21*open;
    apply(jaw);
    mouth.position.set(0,-1.27-.145*laugh-.09*shake,-.02*shake+2.14+.23*laugh);
    mouth.scale.set(.001+smile*(1-.46*draw-.51*snap)+.39*laugh-.048*shake,.001+smile*1.19+.82*laugh+.38*shake,1-.42*laugh);
    teeth.position.set(0,-1.13+.06*laugh,2.24+.39*laugh);
    teeth.scale.set(.001+1.12*laugh,.001+.84*laugh,1);
    apply(mouth); apply(teeth);
    for(let i=0;i<2;i++){
      const {eye,iris,lid,beard,sign}=face[i];
      const blink=1-smooth(.974,1,sin(t*1.76));
      const wide=awake*blink*(1-smooth(.09,.58,laugh))*(1-.77*yawn)*(1-.68*hit);
      eye.scale.setScalar(smooth(.03,.24,wide));
      eye.scale.y=max(.001,wide);
      iris.scale.x=iris.scale.z=eye.scale.x;
      iris.scale.y=eye.scale.y;
      iris.position.x=sign*.84+.17*look;
      iris.position.y=eye.position.y-wide*(.048+.025*sit-.08*snap);
      lid.scale.setScalar(1-smooth(.05,.4,wide));
      beard.rotation.z=sign*(.05*sin(t*1.7+i)+.39*open+.34*laugh+.68*snap);
      apply(eye);apply(iris);apply(lid);apply(beard);
    }
    j.heart.rotation.z=.044*sin(t*1.55);
    j.heart.position.set(.13*look,thunderUp(b)*S-(1-sit)*4.88,lerp(-5.38,-2.14,sit));
    const jewel=b.phase===2?1:0;
    j.heart.scale.setScalar(jewel*(b.hits?.74:1.04)*(b.dent?.86:1));
    apply(j.heart);
    u.strike.value.set(hit?X(b.atX-b.x):0,hit?Y(b.atY):5.95);
    u.sleep.value=1-awake;
    u.flash.value=hit*(quiet ? .26:.84);
    // Gather in the beard, cock above the shoulder, then throw from the hips.
    for(let i=-1;i<=1;i+=2){
      const active=b.phase>1||i===side, v=i<0?s.L:s.R;
      const r=active?reach:0, a=active?raise:0, f=active?sling:0;
      const swipe=i<0?sweep:0;
      const up=min(1,a+swipe+hold+.81*snap+.8*ring+.85*startle);
      const grip=min(1,r+min(1,a*1.6)+hold+.74*bend);
      let px=lerp(8,10.48+sit,awake)+.55*sin(t*1.2+i);
      let py=lerp(-1.6,4.38+1.57*sit,awake)+.36*sin(t*1.58+i);
      px+=-9.17*r-1.44*a+3.52*f+1.56*snap+swipe*(.15+6*smooth(.34,.59,k));
      if(roar&&b.phase===2)px-=3.9*wind;
      py+=.69*r+6.14*a-.76*f+6.8*snap+6.3*swipe+2.19*wind+2.7*startle+3.3*ring;
      py+=arc*(b.arc===ZEUS.arcLow?-1.26:2.2);
      if(roar&&b.phase===2){
        const catchCape=smooth(.22,.44,k)*smooth(.73,.48,k);
        py=lerp(py,4.18,catchCape); px=lerp(px,4.12,catchCape);
      }
      if(i===side) {px=lerp(px,Math.abs(X(b.spot-b.x)),bend);py=lerp(py,3.6,bend);}
      px=lerp(px,4.29+.48*s.charge,hold); py=lerp(py,14.39+.29*s.charge,hold);
      v.set(i*px,py-(i<0?6*s.offer:0),-3.4+2.33*r+1.4*a+1.12*hold);
      if(i<0){s.upL=up;s.gripL=grip; left(s,v.x,v.y,v.z,t);}
      else {s.upR=up;s.gripR=grip; right(s,v.x,v.y,v.z,t);}
    }
    return s;
  }
  return pose;
}
