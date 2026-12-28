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
    const left=sign<0, b=s.b, attack=b.face===sign, pair=b.pair;
    const fist=attack?s.fist:0, strike=attack?s.strike:0;
    const slap=(attack||pair)?s.slap:0, land=(attack||pair)?s.land:0;
    const up=s.hands*(1-slap), shrug=s.shrug*(1+.14*sign)+.7*(fist-strike);
    shoulder.position.y=shoulderY+shrug;
    shoulder.rotation.z=sign*(.09*up+.22*shrug);
    cloak.position.y=-3.1-s.drop*13;
    cloak.rotation.z=sign*s.drop*.72;
    apply(shoulder); apply(cloak);
    // When the cuff jams, it pins this shoulder too. The trunk twists behind it.
    if(strike>0){
      const lock=1-.12*sin(5*t);
      temp.makeRotationZ(sign*(.06+.05*lock)).setPosition(sign*6.37,7.92+s.tug*.69,-5.18);
      for(let n=0;n<16;n++)shoulder.matrix.elements[n]=lerp(shoulder.matrix.elements[n],temp.elements[n],strike);
    }
    const size=.96+.1*s.stand;
    x=lerp(x,sign*10.8,fist);
    y=lerp(y,13.2+.22*sin(t*4),fist);
    x=lerp(x,X(b.spot-b.x),strike);
    y=lerp(y,.68+s.tug,strike);
    const grasp=attack?0:s.grasp;
    x=lerp(x,X(b.spot-b.x)+sign*1.96,grasp);
    y=lerp(y,2.1+s.tug,grasp);
    z=lerp(z,-3.39,grasp);
    const feel=s.seek;
    x=lerp(x,sign*(5.72+.67*sin(t*5)),feel);
    y=lerp(y,14.22+.54*sin(t*4+sign),feel);
    const aim=X(b.spot-b.x)+(pair?sign*1.63:0);
    x=lerp(x,sign*(6.9+1.3*sin(5*t)),slap);
    y=lerp(y,17.92+.48*sin(6*t+sign),slap);
    x=lerp(x,aim,land); y=lerp(y,b.summit?16.55:1.55,land);
    z=lerp(z,-2.61,max(strike,slap));
    palm.rotation.set(.04-1.74*up-1.22*(fist-strike)-.73*slap+.92*land+.81*feel,
      sign*(.21-.48*up-.71*fist-1.16*grasp-1.53*slap-1.1*feel),sign*(.18-.79*up-.45*fist-.97*slap+.82*land),'ZXY');
    palm.scale.setScalar(size);
    wrist.set(sign*.44,-.26,-1.15).multiplyScalar(size).applyQuaternion(palm.quaternion);
    wrist.x+=x; wrist.y+=y; wrist.z+=z;
    if(!left && s.offer){
      wrist.lerp(base.set(s.wristX,s.palmY-.86,-.15),s.offer);
      palm.scale.multiplyScalar(1-smooth(.25,.78,s.offer));
    }
    palm.position.copy(wrist);
    apply(palm); apply(back);
    thumb.rotation.set(-.3*up,sign*.91*fist,sign*.21*fist);
    apply(thumb);
    for(let i=0;i<4;i++){
      const d=digits[i];
      d.rotation.set(.13-.84*up+2.29*fist+.69*grasp-.73*slap-.38*land+.069*sin(t*2.7+i)+.23*slap*sin(6*t+i)*(1-land),
        sign*(i-1)*.07*up,sign*(i-1)*(.15*up+.085*slap));
      apply(d);
    }
    base.setFromMatrixPosition(shoulder.matrix);
    dir.subVectors(wrist,base).normalize();
    pole.set(sign*(.71+1.4*slap),-1,-.28);
    pole.addScaledVector(dir,-pole.dot(dir)).normalize();
    const length=base.distanceTo(wrist);
    elbow.lerpVectors(base,wrist,.48).addScaledVector(pole,Math.sqrt(max(1,25*size*size-length*length*.25))+.18*sin(t*1.6+sign));
    elbow.lerp(dir.set(sign*9.67,3.98+s.tug,-3.69),strike);
    // Carry the walkable palm on the same bronze-cuffed forearm used in combat.
    if(!left && s.offer) elbow.lerp(dir.set(s.wristX+6.65,.18+2.53*(1-s.offer)+.72*s.rise,-2.16),s.offer);
    link(upper,fore,base,elbow,size);
    link(fore,palm,elbow,wrist,size);
  };
}
export function animate(rig) {
  const {j,child,apply,u}=rig, head=j.neck, trunk=j.torso, jaw=child('jaw',head), mouth=child('laugh',head), teeth=child('teeth',head);
  const left=arm(rig,'L',-1), right=arm(rig,'R',1);
  const face=['L','R'].map((side,i)=>({eye:child('eye'+side,head),iris:child('iris'+side,head),lid:child('lid'+side,head),beard:child('beard'+side,head),sign:i?1:-1}));
  const s={lip:new T.Vector3(),sit:0,stand:0};
  function pose(b,t,quiet,rise) {
    s.b=b; s.torso=trunk.matrix; s.left=j.shoulderL.matrix; s.right=j.shoulderR.matrix;
    const m=b.mode, fallen=m==='fallen', roar=m==='roar', age=kingAge(b);
    const k=clamp01(age/b.long), h=height(b), sit=s.sit=min(1,h), stand=s.stand=max(0,h-1);
    const awake=s.awake=fallen?1-smooth(5.2,6.7,age):m==='roam'?0:roar&&b.phase===1?smooth(.14,2.77,age):1;
    const wind=s.wind=roar&&b.phase>1?sin(k*Math.PI):0;
    const shrug=roar&&b.phase===2?smooth(0,.27,k)*smooth(.66,.44,k):0;
    s.drop=roar&&b.phase===2?smooth(.21,.57,k):+(b.phase>1);
    const fist=s.fist=m==='windup'?smooth(0,.51,k):m==='stuck'?1:m==='shake'||roar&&b.phase===2?smooth(1.11,.03,age):0;
    const strike=s.strike=m==='windup'?smooth(.79,1,k):m==='stuck'?1:m==='shake'||roar&&b.phase===2?smooth(.73,.02,age):0;
    s.tug=m==='stuck'?.31*sin(age*5)**4:0;
    s.grasp=m==='stuck'?smooth(.42,1.48,age)*smooth(5,4.27,age):roar&&b.phase===2?smooth(.66,0,age):0;
    const strain=s.grasp*(.5+s.tug);
    const draw=m==='gulp'?smooth(0,.7,k):m==='laugh'?smooth(.38,0,age):0;
    const laugh=s.laugh=m==='laugh'?smooth(0,.16,k)*smooth(1,.71,k):roar&&b.phase===2?smooth(.59,.75,k)*smooth(.98,.86,k):0;
    const seek=s.seek=roar&&b.phase===3?smooth(.14,.41,k)*smooth(.94,.7,k):0;
    const slap=s.slap=m==='feel'?smooth(0,.54,k):m==='slap'?1:m==='dizzy'||fallen?smooth(1.42,.21,age):0;
    const land=s.land=m==='feel'?smooth(.83,1,k):m==='slap'?1:m==='dizzy'||fallen?smooth(1,0,age):0;
    const stoop=s.stoop=b.summit?0:land*(m==='slap'?smooth(.03,.72,k):m==='feel'?0:1);
    const daze=s.daze=(m==='dizzy'||fallen)&&b.scored?smooth(2.94,1.77,age):0;
    const sway=daze*sin(age*4), pull=m==='shake'?sin(k*Math.PI)*sin(k*17):0;
    const gulp=draw*.82, tremor=(quiet?.25:1)*laugh*sin(13*t);
    const bend=.12*sin(t*1.55)+.71*wind-.68*strike+1.08*(fist-strike)+gulp+.26*tremor-1.18*strain-1.01*land-4.2*stoop;
    const breath=sin(t*1.55), shock=daze*smooth(1.8,.4,age);
    s.time=t; s.beard=1-.23*s.sit;
    s.hands=max(laugh,shrug,.65*seek,draw*.32);
    s.shrug=.22*laugh+.68*shrug+.28*tremor;
    s.offer=fallen?smooth(4.36,6.23,age):0;
    s.rise=rise;
    s.wristX=fallen?X(gate.foot+HAND.run+HAND.wide-b.x)+.31:0;
    s.palmY=fallen?HAND.high*S+rise+2.28*smooth(6.89,5.25,age):0;
    const look=(clamp01(.5+(p.x-b.x)/480)*2-1)*(1-s.offer);
    const x=.43*look+.66*sway+.52*b.face*strike+1.14*b.face*s.grasp;
    // Settle the neck and rib cage together, rolling the near shoulder into the pillow.
    const headY=10.85+1.46*sit+.36*stand-7.12*(1-awake)+bend+.95*rise+1.53*s.offer;
    const chestY=10.75+1.83*sit+.42*stand-9.52*(1-awake)+bend+.8*rise;
    trunk.position.set(x,lerp(chestY,headY-1.82,s.offer),-7.41);
    trunk.rotation.set(.01-.091*laugh,.16*look+.41*s.grasp*b.face,.09*look-.12*b.face*strike+.18*b.face*(fist-strike)+.1*pull+.13*sway,'YXZ');
    trunk.scale.set(.99+.09*stand,.93+.07*stand,1);
    apply(trunk);
    head.position.set(x+.39*look+1.36*(1-awake),headY,-5.51);
    head.scale.setScalar(1.19+.12*(1-awake));
    const lean=.17*look-.38*(1-awake)+.19*(strike-fist*.54)*b.face;
    head.rotation.set(.17-.39*laugh-.27*draw+.47*stoop-.31*shock-.34*seek-.32*slap,
      .41*look+.47*seek*sin(age*3),lean+.11*s.offer+.22*sway+.14*pull+.07*tremor,'YXZ');
    apply(head);
    s.face=head.matrix;
    s.lip.set(0,-1.23,2.3).applyMatrix4(head.matrix);
    const smile=max(.51*s.offer,shock,laugh,.35*draw,.68*shrug,.24*seek,.53*strike*(1-strain));
    u.laugh.value=laugh+.43*s.offer;
    jaw.position.y=-1.15;
    jaw.scale.setScalar(.001+.83*s.beard);
    apply(jaw);
    mouth.position.set(0,-1.27-.145*laugh+.064*seek*sin(26*t),2.14+.23*laugh);
    mouth.scale.set(.15+smile*(1-.5*shock)+.59*seek,.02+smile*1.19+.82*laugh,1-.42*laugh);
    teeth.position.set(0,-1.13+.06*laugh,2.24+.39*laugh);
    teeth.scale.set(.001+1.12*laugh,.001+.84*laugh,1);
    apply(mouth); apply(teeth);
    for(let i=0;i<2;i++){
      const {eye,iris,lid,beard,sign}=face[i];
      const blink=1-smooth(.974,1,sin(t*1.76));
      const wide=(1+.21*shock)*(i?awake:awake*awake)*blink*(1-smooth(.09,.58,laugh))*(1-.68*shock);
      eye.scale.setScalar(smooth(.03,.24,wide));
      eye.scale.y=max(.001,wide);
      iris.scale.x=iris.scale.z=eye.scale.x;
      iris.scale.y=eye.scale.y;
      iris.position.x=sign*.84+.162*look*(1-seek)-.119*sign*seek;
      iris.position.y=eye.position.y-wide*(.068+.025*sit+.14*stoop-.045*shock);
      lid.scale.setScalar(1-smooth(.05,.4,wide));
      beard.rotation.z=sign*(.05*sin(t*1.7+i)+.34*laugh);
      beard.scale.setScalar(.001+s.beard);
      apply(eye);apply(iris);apply(lid);apply(beard);
    }
    j.heart.scale.setScalar(0);
    apply(j.heart);
    const clap=b.summit?b.slammed/.45:0;
    s.light=(quiet?.25:1)*(.68*laugh+.27*draw+1.52*clap*clap);
    u.sun.value.set(s.lip.x,s.lip.y+(clap?3.82:0),-2.61,s.light);
    u.sleep.value=1-awake;
    u.flash.value=strain; u.drop.value=s.drop;
    const spread=9.18+sit+1.26*s.hands;
    const palm=3.12+sit*1.46+stand*2.25+s.hands*6+.24*breath-4*(1-awake);
    left(s,-spread,palm+.41*breath-4.2*s.offer,-4.1,t);
    right(s,spread,palm,-4.1,t);
    return s;
  }
  return pose;
}
