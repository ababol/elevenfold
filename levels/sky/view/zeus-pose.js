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
    const {laugh,draw,clap,roll,tickle,stand}=s;
    const left=sign<0, pinch=left?s.pinch:0, snap=left?s.snap:0, rest=left?s.rest:0, wipe=left?s.wipe:0;
    const cock=left?s.cock:0, flick=left?s.flick:0, point=left?s.point:0, spark=left?s.spark:0;
    const up=laugh+point+wipe, reach=pinch+spark+flick;
    // The shoulders rise together, a beat after the jaw drops.
    const shrug=s.shrug*(1+.14*sign);
    shoulder.position.y=shoulderY+shrug;
    shoulder.rotation.z=sign*(.09*laugh-.07*draw+.26*shrug);
    apply(shoulder); apply(cloak);
    const size=.96+.1*stand, rx=.04-1.74*up+.61*reach+.13*pinch-.04*clap+.33*rest-.22*tickle+.24*cock;
    const yaw=sign*(.21-.48*up-.146*rest+.48*cock-1.79*clap+.58*roll+.78*spark);
    const tilt=sign*(.18-.16*rest-.79*laugh-.64*point-.83*wipe-1.76*clap+.29*tickle*sin(t*12)-.17*wipe*sin(t*5)+.51*roll);
    palm.rotation.set(rx,yaw,tilt,'ZXY');
    palm.scale.setScalar(size);
    wrist.set(sign*.44,-.26,-1.15).multiplyScalar(size).applyQuaternion(palm.quaternion);
    wrist.x+=x; wrist.y+=y; wrist.z+=z;
    if(!left && s.offer){
      wrist.lerp(base.set(s.wristX,s.palmY-.86,-.15),s.offer);
      palm.scale.multiplyScalar(1-s.offer);
    }
    palm.position.copy(wrist);
    apply(palm); apply(back);
    thumb.rotation.set(-.3*up+.1*snap-.16*clap,sign*(-.47*pinch+1.01*snap+.79*wipe),sign*(.17*reach-.1*snap));
    apply(thumb);
    for(let i=0;i<4;i++){
      const d=digits[i], index=i===0;
      const curl=(index?-.66*point-.38*spark-.69*pinch-.98*flick+.42*snap+1.23*cock:1.04*point+1.24*reach+.33*cock);
      // Leave a lane into the cloud between the two middle fingertips.
      const spread=(1.5-i)*rest;
      d.rotation.set(.13-.84*laugh-.45*rest+curl+.32*roll-.88*clap+(index?-.53:.84)*wipe+.05*sin(t*2.7+i)+tickle*.29*sin(t*12+i),
        sign*(i-1)*.07*(laugh+tickle)-.54*pinch*(index?1:-.12)*(1-snap),sign*(i-1)*.12*laugh+.2*spread);
      apply(d);
    }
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
  const s={finger:new T.Vector3(),lip:new T.Vector3(),tear:new T.Vector3(),laugh:0,draw:0,pinch:0,snap:0,cock:0,flick:0,point:0,spark:0,clap:0,roll:0,rest:0,wipe:0,tickle:0,daze:0,sit:0,stand:0};
  let speed=1, pause=0;
  function set(key,value){s[key]+=speed*(value-s[key]);}
  function pose(b,t,dt,fresh,quiet,rise) {
    const m=b.mode, fallen=m==='fallen', roar=m==='roar', duration=b.long||1;
    const age=duration-(fallen?b.crumble:b.t), k=clamp01(age/duration);
    if(fresh)pause=0;
    if(m==='hold')pause=age;
    else pause*=Math.exp(-dt*1.6);
    t-=pause;
    s.time=t;
    const h=height(b), sit=s.sit=min(1,h), stand=s.stand=max(0,h-1);
    const awake=s.awake=fallen?1-smooth(.6,3.8,age):m==='roam'?0:roar&&b.phase===1?smooth(.14,1.98,age):1;
    const wind=roar&&b.phase>1?sin(k*Math.PI):0;
    speed=fresh?1:1-Math.exp(-dt*10);
    set('laugh',m==='laugh'?1:m==='tickled' ? .71:wind*smooth(0,.52,stand));
    set('draw',m==='inhale'?k:m==='hold'?1:0);
    set('pinch',+(m==='pinchWarn'||m==='pinch'));
    set('snap',+(m==='pinch'));
    set('cock',m==='flickWarn'?smooth(0,.64,k):0);
    set('flick',+(m==='flick'));
    set('spark',+(m==='spark'||m==='sparkWarn'));
    set('roll',m==='ballWarn'?1:m==='ball'?1-smooth(0,.41,age):0);
    set('clap',+(m==='clapWarn'||m==='clap'));
    set('point',+(m==='boltWarn'));
    set('rest',+(m==='lay'||m==='rest'));
    set('wipe',+(m==='wipe'));
    set('tickle',+(m==='tickled'));
    set('daze',+(m==='dazed'));
    const {laugh,draw,pinch,point,roll,rest,wipe,daze}=s;
    const beat=t*12, force=laugh*(quiet ? .25:1);
    const breath=sin(t*1.55), shake=force*sin(beat), hit=b.flash/.35;
    s.shrug=.22*laugh+.39*force*sin(beat-.91);
    s.offer=fallen?smooth(2.85,4.52,age):0;
    s.rise=rise;
    s.wristX=fallen?X(gate.foot+HAND.run+HAND.wide-b.x)+.31:0;
    s.palmY=fallen?handAt(gate.x)*S+rise:0;
    const look=clamp01((b.x-p.x)/450), open=s.open=b.open*(b.shut>0?0:1);
    s.inhale=m==='inhale'?k:m==='hold'?1:0;
    s.wind=wind;
    const yawn=fallen?sin(Math.PI*min(1,age/3)):rest*(.52+.46*sin(t*2.7));
    const bend=.42*draw-.51*roll+.29*s.clap-.52*s.spark-.27*s.cock-.33*daze+.17*shake+.13*breath+.43*wind;
    const x=-1.24-.13*stand+.59*(1-sit)-.52*pinch+hit*.24;
    trunk.position.set(x,6.51+4.17*sit+2.42*stand-5.3*(1-awake)+bend+.8*rise,-7.41);
    trunk.rotation.set(.01-.091*laugh-.11*hit,-.11+.045*sit,-.09*(1-sit)+.042*shake-.083*pinch+.072*s.cock-.091*s.flick-.05*s.spark+.075*point,'YXZ');
    trunk.scale.set(.99+.12*draw+.14*stand,.93+.07*stand,1+.12*draw);
    apply(trunk);
    head.position.set(x+2.28*(1-sit)+.85*(sit-stand)-.55*look+2.29*wipe+.42*daze*sin(t*3)+.58*s.offer,6.36+3.94*sit+2.47*stand-2.67*(1-awake)+bend+.33*open-.49*rest+1.57*s.offer+.95*rise,-5.51);
    head.scale.setScalar(1.31-.16*sit+.03*stand);
    const lean=-.57*(1-sit)-.21*(sit-stand)-.13*s.spark+.1*s.cock-.12*s.flick-.06;
    head.rotation.set(.11+.1*sit+.1*draw-.366*laugh+.064*shake-.22*hit-.2*yawn,-.074-.43*look+.14*laugh+.16*wipe,
      lean+.34*s.offer+.06*shake+.18*daze*sin(t*3)+.19*point-.16*roll+.13*wipe,'YXZ');
    apply(head);
    s.face=head.matrix;
    s.lip.set(0,-1.23,2.3).applyMatrix4(head.matrix);
    s.tear.set(-.95,-.14,1.98).applyMatrix4(head.matrix);
    const smile=max(yawn,laugh,.6*draw);
    u.laugh.value=laugh;
    jaw.rotation.x=.21*smile+.113*shake-.05*draw;
    jaw.position.y=-1.15-.45*smile-.35*laugh-.23*shake;
    jaw.scale.y=1-.21*open;
    apply(jaw);
    mouth.position.set(0,-1.27-.145*laugh-.09*shake,-.02*shake+2.14+.23*laugh);
    mouth.scale.set(.001+smile*(1-.46*draw)+.39*laugh-.048*shake,.001+smile*1.19+.82*laugh+.38*shake,1-.42*laugh);
    teeth.position.set(0,-1.13+.06*laugh,2.24+.39*laugh);
    teeth.scale.set(.001+1.12*laugh,.001+.84*laugh,1);
    apply(mouth); apply(teeth);
    for(let i=0;i<2;i++){
      const {eye,iris,lid,beard,sign}=face[i];
      const blink=1-smooth(.974,1,sin(t*1.76));
      const wide=(i?awake:awake*sit)*blink*(1-smooth(.09,.58,laugh))*(1-.77*yawn)*(1-.68*hit);
      eye.scale.setScalar(smooth(.03,.24,wide));
      eye.scale.y=max(.001,wide);
      iris.scale.x=iris.scale.z=eye.scale.x;
      iris.scale.y=eye.scale.y;
      iris.position.x=sign*.84-.062-.147*look+.12*daze*sin(t*5);
      iris.position.y=eye.position.y-wide*(.048+.025*sit-.08*daze*cos(t*5));
      lid.scale.setScalar(1-smooth(.05,.4,wide));
      beard.rotation.z=sign*(.05*sin(t*1.7+i)+.39*open+.34*laugh);
      apply(eye);apply(iris);apply(lid);apply(beard);
    }
    const e=sunAt();
    s.sun=j.heart.position;
    j.heart.position.set(X(e.x-b.x),Y(e.y),-1.07);
    s.jewel=fallen?1-smooth(.16,1.35,age):roar?smooth(.14,.55,k)*awake:awake;
    j.heart.scale.setScalar(.78*s.jewel);
    apply(j.heart);
    u.sun.value.set(j.heart.position.x,j.heart.position.y,-1.07,s.jewel*(.09+.91*open));
    u.sleep.value=1-awake;
    u.flash.value=hit*(quiet ? .12:.46);
    // The rules give the centre of the palm. Its backwards offset finds the wrist.
    const lx=X(b.hand.x-b.x),ly=Y(b.hand.y);
    left(s,lx,ly-3.4*(1-awake)-6*s.offer,-3.54+.45*rest+.54*pinch+1.36*wipe+2.55*s.clap,t);
    s.finger.set(.5,-1.92,1.2).applyMatrix4(j.digitL0.matrix);
    const meet=m==='clap'?1:m==='clapWarn'?smooth(.72,1,k):0;
    const rx=lerp(7.43+2*sit+stand+1.3*laugh-1.26*draw,lerp(3,-1.63,meet),s.clap);
    right(s,lerp(rx,lx+3,roll),lerp(1.36+.14*sit+4.75*stand+4.65*laugh+.31*breath-3*(1-awake),ly,max(roll,s.clap)),-2.14+1.11*s.clap,t);
    return s;
  }
  return pose;
}
