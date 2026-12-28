// The face leads the rise. The palms lead the arms, with the elbows trailing below.
import * as T from 'three';
import {X,S,clamp01,smooth,lerp} from './kit.js';
const {sin,min,max}=Math;
export function height(b) {
  if(b.mode==='fallen') return 2*(1-smooth(2.6,6.35,b.long-b.crumble));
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
    const left=sign<0, up=s.hands, brush=left?s.brush:0, cover=left?s.cover:0;
    const reach=brush+cover, shrug=s.shrug*(1+.14*sign);
    shoulder.position.y=shoulderY+shrug;
    shoulder.rotation.z=sign*(.09*up+.26*shrug);
    apply(shoulder); apply(cloak);
    const size=.96+.1*s.stand;
    palm.rotation.set(.04-1.74*up-1.05*reach,sign*(.21-.48*up-.74*reach),sign*(.18-.79*up-1.18*brush-.41*cover),'ZXY');
    palm.scale.setScalar(size);
    wrist.set(sign*.44,-.26,-1.15).multiplyScalar(size).applyQuaternion(palm.quaternion);
    wrist.x+=x; wrist.y+=y; wrist.z+=z;
    if(!left && s.offer){
      wrist.lerp(base.set(s.wristX,s.palmY-.86,-.15),s.offer);
      palm.scale.multiplyScalar(1-smooth(.25,.78,s.offer));
    }
    palm.position.copy(wrist);
    apply(palm); apply(back);
    thumb.rotation.set(-.3*up,sign*.55*reach,sign*.17*reach);
    apply(thumb);
    for(let i=0;i<4;i++){
      const d=digits[i], adjust=left?s.adjust:0;
      d.rotation.set(.13+(i<2?-.88:1.04)*adjust-.84*up+.24*brush-.56*cover+.05*sin(t*2.7+i),
        sign*(i-1)*.07*up,sign*(i-1)*(.15*up+.07*cover));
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
  const s={lip:new T.Vector3(),path:new T.Matrix4(),sit:0,stand:0};
  function pose(b,t,quiet,rise) {
    const m=b.mode, fallen=m==='fallen', roar=m==='roar', age=b.long-(fallen?b.crumble:b.t);
    const k=clamp01(age/b.long), h=height(b), sit=s.sit=min(1,h), stand=s.stand=max(0,h-1);
    const awake=s.awake=fallen?1-smooth(5.2,6.7,age):m==='roam'?0:roar&&b.phase===1?smooth(.14,1.98,age):1;
    const wind=s.wind=roar&&b.phase>1?sin(k*Math.PI):0;
    const check=roar&&b.phase===2?smooth(.09,.31,k)*smooth(.62,.47,k):0;
    const pout=roar&&b.phase===3?smooth(.04,.31,k)*smooth(.83,.58,k):0;
    const grin=roar&&b.phase===2?smooth(.56,.74,k)*smooth(.98,.86,k):0;
    const laugh=s.laugh=m==='ruffled'?sin(k*Math.PI)*.72:grin*.71;
    const lift=s.lift=m==='lift'?smooth(0,.63,k)*(1-smooth(.83,1,k)):0;
    const comb=s.comb=m==='comb'?smooth(0,.48,k)*(1-smooth(.85,1,k)):0;
    const rain=m==='rain'?sin(k*Math.PI):0;
    const study=fallen?smooth(.74,1.39,age)*smooth(2.2,1.96,age):0;
    const shock=fallen?smooth(1.94,2.18,age)*smooth(3.21,2.69,age):0;
    const bend=lift*1.12+comb*.76+rain*.49+.13*sin(t*1.55)+.52*wind-.49*sin(b.strike/.44*Math.PI)-1.12*study+.87*shock;
    const breath=sin(t*1.55), hit=b.flash/.35;
    s.time=t;
    s.adjust=m==='rain'&&!b.row?sin(Math.PI*smooth(.03,.78,k)):0;
    s.hands=max(laugh,stand*(1-smooth(0,1.5,fallen?age:0))*(.42+.58*rain),lift);
    s.brush=fallen?smooth(.08,.81,age)*(1-smooth(2,2.88,age)):check?check:m==='comb'?sin(Math.PI*smooth(0,.55,k)):0;
    s.cover=fallen?smooth(2.74,3.42,age)*smooth(6.11,4.91,age):0;
    s.shrug=.22*laugh+.55*(lift+comb+rain);
    s.offer=fallen?smooth(4.36,6.23,age):0;
    s.rise=rise;
    s.wristX=fallen?X(gate.foot+HAND.run+HAND.wide-b.x)+.31:0;
    s.palmY=fallen?HAND.high*S+rise+2.28*smooth(6.89,5.25,age):0;
    const look=clamp01(.5+(p.x-b.x)/480)*2-1;
    const x=.86*look+lift*b.face*.89;
    trunk.position.set(x,7.53+3.15*sit+2.42*stand-6.3*(1-awake)+bend+.8*rise,-7.41);
    trunk.rotation.set(.01-.091*laugh-.11*hit,.22*look,.09*look*(1-sit)-.21*lift*b.face,'YXZ');
    trunk.scale.set(.99+.14*stand,.93+.07*stand,1);
    apply(trunk);
    head.position.set(x+.25*look+1.36*(1-awake),7.68+2.62*sit+2.47*stand-4*(1-awake)+bend+.97*s.offer+.95*rise,-5.51);
    head.scale.setScalar(1.31-.16*sit+.03*stand);
    const lean=look*(.32-.22*sit)-.3*(1-awake)+.19*lift*b.face;
    head.rotation.set(.09+.1*sit-.366*laugh-.22*hit-.2*lift+.49*study-.21*shock+.23*pout-.21*check,.44*look*(1-2.27*pout)-.18*check,lean+.34*s.offer+.22*pout,'YXZ');
    apply(head);
    s.face=head.matrix;
    s.lip.set(0,-1.23,2.3).applyMatrix4(head.matrix);
    const smile=max(shock,laugh,.3*comb,.68*check,.24*pout);
    u.laugh.value=laugh;
    s.beard=fallen?0:(1-.63*sit)*(1-stand);
    jaw.position.y=-1.15;
    jaw.scale.setScalar(.001+.83*s.beard);
    apply(jaw);
    mouth.position.set(0,-1.27-.145*laugh+.064*pout*sin(26*t),2.14+.23*laugh);
    mouth.scale.set(.15+smile*(1-.5*shock)+.59*pout,.02+smile*1.19+.82*laugh,1-.42*laugh);
    teeth.position.set(0,-1.13+.06*laugh,2.24+.39*laugh);
    teeth.scale.set(.001+1.12*laugh,.001+.84*laugh,1);
    apply(mouth); apply(teeth);
    for(let i=0;i<2;i++){
      const {eye,iris,lid,beard,sign}=face[i];
      const blink=1-smooth(.974,1,sin(t*1.76));
      const wide=(1+.21*shock)*(i?awake:awake*max(sit,lift))*blink*(1-smooth(.09,.58,laugh))*(1-.68*hit);
      eye.scale.setScalar(smooth(.03,.24,wide));
      eye.scale.y=max(.001,wide);
      iris.scale.x=iris.scale.z=eye.scale.x;
      iris.scale.y=eye.scale.y;
      iris.position.x=sign*.84+.162*look*(1-pout)-.119*sign*pout;
      iris.position.y=eye.position.y-wide*(.068+.025*sit+.14*study-.045*shock);
      lid.scale.setScalar(1-smooth(.05,.4,wide));
      beard.rotation.z=sign*(.05*sin(t*1.7+i)+.34*laugh);
      beard.scale.setScalar(.001+s.beard);
      apply(eye);apply(iris);apply(lid);apply(beard);
    }
    j.heart.scale.setScalar(0);
    apply(j.heart);
    u.sun.value.set(s.lip.x,s.lip.y,-2.61,(comb+(m==='shower'?sin(k*Math.PI):0))*(quiet ? .46:1.26));
    u.sleep.value=1-awake;
    u.flash.value=hit*(quiet ? .07:.21);
    const brace=m==='spent'?1-smooth(.7,1,k):m==='sweep'?1:m==='lift'||m==='comb'?smooth(.6,.9,k):
      (m==='ruffled'||roar&&b.phase>1)?1-smooth(0,.52,age):0;
    const up=max(s.hands,brace*.68,shock*.92), meet=s.brush+s.cover+s.adjust;
    const lx=lerp(-9.24-sit-up*1.3+2.7*rain,s.lip.x-.97-1.53*s.adjust-1.23*check,meet);
    const ly=lerp(2.41+sit*1.62+stand*3.1+up*5.12+.19*breath-3*(1-awake),s.lip.y-1.41+2.78*s.cover+2.44*s.adjust+1.92*check,meet);
    left(s,lx,ly,lerp(-4.3,-1.48,meet),t);
    const reach=roar&&b.phase===2?smooth(0,.19,k)*smooth(.47,.32,k):pout;
    const rx=lerp(9.17+sit+up*1.4-3.1*rain,s.lip.x+2.63,reach);
    const ry=lerp(1.77+sit*2.38+stand*3.12+up*5.12+.31*breath-3*(1-awake),s.lip.y-1.87,reach);
    right(s,rx,ry,-4.1+2.5*reach,t);
    return s;
  }
  return pose;
}
