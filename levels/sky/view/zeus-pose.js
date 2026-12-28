// The face leads the rise. The palms lead the arms, with the elbows trailing below.
import {ladder} from './zeus-ladder.js';
import * as T from 'three';
import {kingX,KING_PX,KING_SCALE} from './zeus-rig.js';
import {clamp01,smooth,lerp} from './kit.js';
const {sin,max}=Math;
const kingSunX=kingSun({phase:1,face:1}).x;
// These weights are shared by the skeleton, fitted skin, and camera.
// Time from release. The idle after a sweep still carries its momentum.
export function roadTime(b){
  if(b.phase===1){
    if(b.mode==='sway')return -b.t;
    if(b.mode==='wipe')return kingAge(b);
    if(b.mode==='idle'&&b.wiped&&b.swept&&b.t>0)return TUNE.boss.wipe+kingAge(b);
  }
  return -1;
}
export function extension(b){
  if(b.mode==='windup')return smooth(0,b.long-TUNE.boss.locks+.04,kingAge(b));
  if(b.mode==='stuck')return 1;
  if(b.mode==='shake'&&b.phase===1||b.mode==='roar'&&b.phase===2)return smooth(1.38,.13,kingAge(b));
  return 0;
}
export function ready(b){
  if(b.phase!==1||b.mode==='roam'||b.mode==='roar')return 0;
  if(b.mode==='idle'&&!b.hits&&b.long>=1.2)return smooth(0,.69,kingAge(b));
  return 1;
}
export function impact(b){
  if(b.mode==='windup')return smooth(.285,0,b.t);
  if(b.mode==='stuck')return 1;
  return smooth(.72,.12,kingAge(b));
}
export function summit(b){
  if(b.phase!==3)return 0;
  if(b.mode==='roar')return 0;
  return b.mode==='fallen'?smooth(3.66,2.1,kingAge(b)):1;
}
function arm(rig,side,sign) {
  const {j,child,apply}=rig, shoulder=child('shoulder'+side,j.torso), cloak=child('cloak'+side,j.torso);
  const upper=j['upper'+side], fore=j['elbow'+side], palm=j['palm'+side], back=child('wrist'+side,palm), thumb=child('thumb'+side,palm);
  const shoulderY=shoulder.position.y;
  const digits=Array.from({length:4},(_,i)=>child('digit'+side+i,palm));
  const wrist=new T.Vector3(), elbow=new T.Vector3(), base=new T.Vector3(), dir=new T.Vector3(), pole=new T.Vector3();
  const axis=new T.Vector3(), q=new T.Quaternion(), temp=new T.Matrix4();
  const sweepAngle=new T.Euler(0,sign*1.79,-sign*1.57,'YXZ');
  function link(b,end,from,to,size,weight) {
    dir.subVectors(end.bind,b.bind);
    const length=dir.length();
    axis.copy(dir).normalize();
    q.setFromUnitVectors(axis,dir.set(0,1,0));
    b.matrix.makeRotationFromQuaternion(q);
    dir.subVectors(to,from);
    temp.makeScale(size,dir.length()/length,size);
    b.matrix.premultiply(temp);
    // Swing from the bind axis during the blow. Going via vertical would
    // flip the bracelet when the forearm passes straight down.
    dir.normalize();
    q.setFromUnitVectors(axis,dir).multiply(rotation.setFromUnitVectors(pole.set(0,1,0),axis));
    if(weight<1)q.slerp(rotation.setFromUnitVectors(pole,dir),1-weight);
    b.matrix.premultiply(temp.makeRotationFromQuaternion(q)).setPosition(from);
  }
  // Pose the same bones from the waking stretch through to the ladder.
  const rotation=new T.Quaternion(),target=new T.Euler(),cap=new T.Object3D();
  const pivot=new T.Vector3(),tip=new T.Vector3(),size=new T.Vector3();
  return (s,x,y,z,t,weight=0)=>{
    const left=sign<0, up=s.hands, shrug=s.shrug*(1+.14*sign);
    shoulder.position.y=shoulderY+shrug;
    shoulder.rotation.z=sign*(.09*up+.22*shrug);
    cloak.position.y=-3.1-s.drop*13;
    cloak.rotation.z=sign*s.drop*.72;
    apply(shoulder); apply(cloak);
    const width=.96+.1*s.stand;
    base.setFromMatrixPosition(shoulder.matrix);
    palm.rotation.set(.04-1.74*up,sign*(.21-.48*up),sign*(.18-.79*up),'ZXY');
    palm.scale.setScalar(width);
    wrist.set(sign*.44,-.26,-1.15).multiplyScalar(width).applyQuaternion(palm.quaternion);
    wrist.x+=x; wrist.y+=y; wrist.z+=z;
    if(!left && s.offer){
      wrist.lerp(dir.set(s.wristX,s.palmY-.86/KING_SCALE,-1.92/KING_SCALE),s.offer);
      palm.scale.multiplyScalar(1-smooth(.25,.78,s.offer));
    }
    dir.subVectors(wrist,base).normalize();
    pole.set(sign*.71,-1,-.28);
    pole.addScaledVector(dir,-pole.dot(dir)).normalize();
    const length=base.distanceTo(wrist);
    elbow.lerpVectors(base,wrist,.48).addScaledVector(pole,Math.sqrt(max(1,25*width*width-length*length*.25))+.18*sin(t*1.6+sign));
    if(!left && s.offer) elbow.lerp(dir.set(s.wristX+7.82,.81+s.breath+1.68*(1-s.offer)+.72*s.rise,-2.36),s.offer);
    let plant=0,grip=0,reach=0;
    if(weight){
      const b=s.b,near=sign===b.face,wind=b.mode==='windup',age=kingAge(b);
      const turn=extension(b),fall=impact(b),returning=b.mode==='shake'||b.mode==='roar';
      const front=near?turn:0,back=near?0:turn;
      const road=near&&b.phase===1?s.road:-1;
      const push=near&&b.phase===1?s.coil:0;
      // Brace the opposite shoulder outside the hair before he leans over.
      const brace=!near&&b.phase===1?smooth(0,.68,s.coil):0;
      const swing=smooth(-.1,TUNE.boss.wipe,road);
      const rise=wind?kingAge(b)/(b.long-TUNE.boss.locks+.04):0;
      const load=near&&wind?smooth(0,.84,rise):front;
      const lift=wind?load*(1-fall):0;
      const sweep=smooth(-.92,-.22,road)*smooth(1.34,.6,road);
      plant=sweep*weight;
      reach=near?(wind?smooth(.14,1,rise):b.mode==='stuck'?1:returning?smooth(1.31,.24,age):0):0;
      grip=reach*(wind?smooth(TUNE.boss.locks+.08,TUNE.boss.locks-.16,b.t):1);
      const aim=wind?s.target:kingX(b.spot-b.x);
      const follow=wind?sign*aim-kingX(ZEUS.reach[0]+ZEUS.reach[1])*.5:0;
      const socket=kingX(kingSunX),top=ARM.top*KING_PX;
      // The forward plate tilts back first. Its rim levels at the landing.
      const cx=sign*(lerp(5.43,socket,load)+2.47*back+1.52*brace+(.29+.15*follow)*lift+(.83*swing-.04)*push);
      const cy=lerp(7.46,top-.78,load)+(.56-.08*follow)*lift-.46*back-(.39+.72*swing)*push;
      const cz=lerp(-4.84,-1.68,load)-.32*back+1.44*push;
      const roll=sign*(-.14*(1-load)+.24*lift-.13*push);
      cap.position.set(cx,cy,cz);
      cap.rotation.set(.04,-sign*.12*(1-load),roll,'YXZ');
      cap.scale.set(.69-.21*load,.55-.17*load,.63-.25*load);
      shoulder.matrix.decompose(pivot,rotation,size);
      cap.position.lerp(pivot,1-weight);
      cap.scale.lerp(size,1-weight);
      cap.quaternion.slerp(rotation,1-weight);
      cap.updateMatrix();
      shoulder.matrix.copy(cap.matrix);
      base.lerp(dir.set(cx+sign*(.23+.6*load),cy-.68,cz+.12+.66*load),weight);
      s.roots[left?0:1].copy(base);
      // The free hand bears his weight. Its wrist never follows the chest.
      tip.set(sign*9.68,2.38,-3.68);
      pivot.set(sign*(8.08+.93*back+.54*brace),4.37-.12*back,-4.75-1.24*back);
      if(near){
        const tense=wind?s.tremble:0;
        const high=top+3.19+.16*(wind?s.grip:0)+.044*tense;
        const low=ARM.wrist*KING_PX-.78;
        const lifted=wind?lerp(high,low,fall):low+2.28*(1-fall);
        const pull=wind?.69:1.55;
        tip.lerp(dir.set(aim+.034*tense,lifted,-.64+.11*s.tug),reach);
        tip.x+=sign*pull*sin(Math.PI*reach);
        const lead=wind?smooth(.045,.91,rise):b.mode==='stuck'?1:returning?smooth(1.18,.19,age):0;
        const mid=lerp(ARM.end*KING_PX,sign*aim,.51);
        const height=lerp(top,ARM.wrist*KING_PX,.51)-1.08;
        const bend=wind?lerp(top+1.23,height,smooth(.31,.03,b.t)):height+2.65*(1-fall);
        pivot.lerp(dir.set(sign*mid,bend,-.79),lead);
        pivot.x+=sign*1.13*sin(Math.PI*lead);
        if(road>-1){
          const after=max(0,road-TUNE.boss.wipe),follow=after*24*Math.exp(-10*after);
          tip.lerp(dir.set(aim+sign*(follow/KING_SCALE-WIPE.half*KING_PX),.51/KING_SCALE+1.46*sin(Math.PI*sweep)+.42*follow,-.26),sweep);
          pivot.lerp(dir.set(sign*(4.64+5.25*swing),3.62-1.12*swing,-2.91+1.31*swing),push);
        }
      }
      wrist.lerp(tip,weight);
      elbow.lerp(pivot,weight);
      // Rotate the knuckles over the thumb to close. Roll onto the little
      // finger for the horizontal push, keeping the palm inside its field.
      rotation.setFromEuler(target.set(1.47-.58*reach-.09*grip,sign*(.08-.18*reach),sign*(-.13+.56*reach),'ZXY'));
      rotation.slerp(q.setFromEuler(sweepAngle),sweep);
      palm.quaternion.slerp(rotation,weight);
      size.setScalar(.85-.09*reach).lerp(dir.set(.46,.79,.78).divideScalar(KING_SCALE),sweep);
      palm.scale.lerp(size,weight);
      // The collar folds lie under the mantle.
      const cloth=cloak.matrix.elements;
      for(let i=0;i<12;i++)cloth[i]*=1-weight;
    }
    palm.position.copy(wrist);
    apply(palm);apply(back);
    thumb.rotation.set(-.3*up+.46*grip,sign*(.27*plant+.68*grip),-sign*(.14*plant+.55*grip));
    apply(thumb);
    for(let i=0;i<4;i++){
      const d=digits[i];
      d.rotation.set(.13-.84*up+.069*sin(t*2.7+i)+grip*(1.21+.05*i)-plant*(1.09+.04*i),
        sign*((i-1)*.07*up-(i-1.5)*.33*plant),sign*(i-1)*.15*up);
      d.scale.x=1+.31*plant;
      apply(d);
    }
    link(upper,fore,base,elbow,lerp(width,.9-.13*reach-.07*plant,weight),weight);
    link(fore,palm,elbow,wrist,lerp(width,.87-.1*reach-.12*plant,weight),weight);
  };
}
export function animate(rig) {
  const {j,child,apply,u}=rig, head=j.neck, trunk=j.torso, jaw=child('jaw',head), mouth=child('laugh',head), teeth=child('teeth',head);
  const left=arm(rig,'L',-1), right=arm(rig,'R',1);
  const face=['L','R'].map((side,i)=>({eye:child('eye'+side,head),iris:child('iris'+side,head),lid:child('lid'+side,head),beard:child('beard'+side,head),sign:i?1:-1}));
  const s={lip:new T.Vector3(),roots:[new T.Vector3(),new T.Vector3()],base:new T.Vector3(),elbow:new T.Vector3(),wrist:new T.Vector3(),sit:0,stand:0};
  const arms={left,right};
  const sleeves=Object.keys(j).filter(name=>/^(cloak|shoulder|upper|elbow|palm|wrist|digit|thumb)/.test(name)).map(name=>j[name]);
  let trail=0,previous=-1;
  function pose(b,t,dt,fresh,quiet,rise) {
    jaw.position.z=jaw.bind.z;
    if(b.phase===2||b.mode==='roar'&&b.phase>1)return ladder(b,t,quiet,s,rig,arms);
    const m=b.mode,age=kingAge(b),f=b.face,fallen=m==='fallen';
    const asleep=m==='roam'||m==='roar';
    // The forearm arrives just before the cheek. The eyes drift shut on the way down.
    const doze=fallen?smooth(4.02,5.65,age):0;
    s.breath=fallen?smooth(5.65,6.25,age)*sin(t*1.38)*(quiet?.045:.145):0;
    const awake=s.awake=fallen?1-smooth(4.37,5.46,age):m==='roam'?0:m==='roar'?smooth(.14,2.77,age):1;
    const hair=summit(b),arm=extension(b),strike=impact(b)*arm,rest=ready(b);
    const hide=hair;
    const offer=s.offer=fallen?smooth(3.75,5.52,age):0;
    // Give the wrist a little weight behind her movement. At the lock the
    // last of the lag is gone, even if the player immediately turns back.
    const wind=m==='windup',lock=TUNE.boss.locks;
    if(wind){
      const offset=b.spot-b.x;
      if(fresh||s.b!==b||previous<0||previous>age)trail=offset;
      else trail+=(offset-trail)*(1-Math.exp(-dt*13));
      s.target=kingX(lerp(offset,trail,smooth(lock,lock+.13,b.t)));
    }
    previous=wind?age:-1;
    s.grip=wind?arm*smooth(lock,lock-.17,b.t)*(1-impact(b)):0;
    s.tremble=quiet?0:s.grip*smooth(lock-.12,lock-.22,b.t)*sin(67*(lock-b.t));
    const aim=wind?lerp(p.x,b.spot,arm):p.x;
    const look=(clamp01(.5+(aim-b.x)/480)*2-1)*(1-offer);
    const road=s.road=roadTime(b),coil=s.coil=smooth(-1,-.29,road)*smooth(1.32,.56,road);
    const drive=smooth(-.12,.46,road);
    const glance=m==='idle'&&rest&&road<0?smooth(.14,.46,age)*smooth(.02,.26,b.t)*smooth(1.48,.85,age):0;
    const sunSide=b.hits?-b.last:f;
    if(m!=='sway'||fresh||s.b!==b)s.searching=hair&&m==='idle'&&!onHair(p);
    const searching=s.searching;
    // On the crown he watches the fingers, then finds her again on the way back.
    const release=hair&&m==='idle'&&b.wiped&&b.swept&&b.long===.9;
    s.restart=fresh;
    s.chase=hair&&b.low&&(m==='sway'||m==='wipe'||m==='idle'&&age<b.long&&Math.abs(b.spot-b.x)>=WIPE.slide[1]-1);
    const watch=s.chase?(m==='sway'?smooth(.03,.31,age):m==='wipe'?1:smooth(b.long,.28,age)):0;
    const grin=s.chase?(m==='wipe'?smooth(0,.18,age):m==='idle'?smooth(.62,.07,age):0):0;
    const comb=s.comb=b.low?0:hair&&m==='sway'?smooth(0,.52,age):hair&&m==='wipe'?1:release?smooth(.78,.11,age):0;
    const cross=s.cross=comb?(1+f*(b.spot-b.x)/WIPE.hair)*.5:0;
    const squint=comb*smooth(.28,.025,Math.abs(cross-.5));
    const seek=lerp(lerp(searching?.75*sin(b.lean*3.1):look,f*(cross*2-1)*1.76,comb),look,watch);
    s.brow=u.brow.value;
    const stunned=(m==='dizzy'||fallen)&&b.scored?smooth(2.36,1.14,age):0;
    const calmEyes=hair*(1-stunned);
    s.frown=.47*calmEyes+.28*watch-.57*grin;
    const squeeze=m==='slap'?1:m==='dizzy'||fallen?smooth(.27,0,age):0;
    const daze=fallen?1:b.hits/LEVEL.hits[2];
    const sway=stunned*(quiet?.25:1)*(.49+.94*daze)*sin(age*(4.2+daze));
    const breath=asleep?sin(t*1.55):0;
    const strain=strike*smooth(0,.28,m==='stuck'?age:0)*(.23*sin(age*4.5)**4+.38*smooth(180,88,Math.abs(p.x-b.x)));
    const jerk=m==='shake'?sin(age*16)*smooth(.76,.14,age)*smooth(0,.14,age):0;
    const turn=b.phase===1&&b.hits&&m!=='roar'?lerp(-b.last,look,coil):look;
    s.crown=hair;
    s.b=b;s.torso=trunk.matrix;s.left=j.shoulderL.matrix;s.right=j.shoulderR.matrix;
    s.time=asleep?t:0;
    s.tug=m==='stuck'?smooth(TUNE.boss.tug,0,b.t)*(quiet?.29:1)*sin(age*45):0;
    s.sit=s.stand=s.wind=s.drop=s.hands=s.shrug=s.light=s.laugh=0;
    s.daze=stunned;s.beard=1-.23*hair;
    s.rise=rise;
    s.wristX=fallen?kingX(gate.foot+HAND.run+HAND.wide-b.x)+.31/KING_SCALE:0;
    s.palmY=fallen?HAND.high*KING_PX+rise+.45*smooth(5.5,4.7,age):0;
    // The trunk turns under the pinned shoulder. The crown stays in world space.
    const headY=fallen?lerp(3.13,4.91,smooth(3.16,4.47,age))-1.54*doze+.92*rise+.84*s.breath
                       :10.85-7.12*(1-awake)+.12*breath;
    const chestY=fallen?5.1-1.14*offer+.8*rise:10.75-9.52*(1-awake)+.12*breath;
    const x=lerp(.43*turn,-f*2.25,arm)*(1-hair);
    trunk.position.set(x,lerp(lerp(lerp(chestY-1.24*rest,headY-1.82,offer),9.12,arm),5.1,hair),-7.41-.59*hair);
    trunk.rotation.set(.01,.25*turn*(1-arm)+.19*f*arm,.09*turn*(1-arm)-.09*f*arm,'YXZ');
    if(coil){
      trunk.position.x=lerp(trunk.position.x,f*(.73*drive-.76),coil);
      trunk.position.y-=coil*(.56+.51*drive);
      trunk.rotation.y=lerp(trunk.rotation.y,f*(.29-.55*drive),coil);
      trunk.rotation.z=lerp(trunk.rotation.z,f*(.045-.11*drive),coil);
    }
    trunk.scale.set(.99+.09*hair,.93+.07*hair,1);
    apply(trunk);
    const follow=wind?smooth(.09,1,arm):m==='shake'?smooth(1.48,.27,age):arm;
    const hx=lerp((.82-1.6*rest)*turn+1.36*(1-awake),-f*(2.7-.41*strain+.31*jerk),follow);
    const hy=lerp(headY-.98*rest,8.28+.47*(1-strike)+.38*strain+.31*jerk,follow);
    head.position.set(lerp(lerp(hx,.57,doze),.38*sway-.24*f*comb,hair),lerp(hy,HAIR.high*KING_PX-3.46-.25*squeeze-.14*squint,hair),-5.51-.19*arm+.17*hair);
    head.scale.set(1.19+.44*hair,1.19+.23*hair,1.19+.29*hair).addScalar(.12*(1-awake));
    const yaw=lerp(lerp(lerp(.41*turn,.28*sunSide,glance),-.12,doze),.35*f+.12*look,arm);
    const lean=fallen?lerp(.11*turn,.85,doze):lerp(.17*turn-.38*(1-awake),.12*f,arm);
    head.rotation.set(lerp(.17-.18*strain-.32*doze,-.09,hair),lerp(yaw,(.15-.111*comb)*seek,hair),lerp(lean,.13*sway+.049*f*comb,hair),'YXZ');
    if(coil){
      head.position.x=lerp(head.position.x,f*(.68*drive-.56),coil);
      head.position.y-=coil*(.62+.42*drive);
      head.rotation.x+=coil*.26;
      head.rotation.y=lerp(head.rotation.y,.16*f+.32*look,coil);
      head.rotation.z=lerp(head.rotation.z,-f*(.09+.075*drive),coil);
    }
    if(wind)head.rotation.x+=.12*arm*(1-impact(b));
    apply(head);
    s.face=head.matrix;
    s.lip.set(0,-1.23,2.3).applyMatrix4(head.matrix);
    u.laugh.value=.18*doze+.47*grin;
    jaw.position.y=-1.15-.13*strain;
    jaw.position.z-=.61*doze;
    jaw.rotation.x=0;
    jaw.scale.setScalar(.001+.83*s.beard);
    apply(jaw);
    mouth.position.set(0,-1.27+.041*hair,2.14+.25*arm+.43*hair);
    const pout=m==='dizzy'&&!b.scored?sin(Math.PI*age/b.long):0;
    mouth.scale.set(.15+.66*arm+.29*hair+.29*pout+.43*grin,
      .02+1.98*arm+1.72*hair+.75*stunned-.73*pout-.25*watch,1-.29*arm);
    teeth.position.set(0,-1.1,2.65);
    teeth.scale.set(.001+.67*strike,.001+1.34*strike,.54);
    apply(mouth);apply(teeth);
    for(let i=0;i<2;i++){
      const {eye,iris,lid,beard,sign}=face[i];
      const blink=asleep?1-smooth(.974,1,sin(t*1.76)):1-squeeze-.59*squint;
      const wide=(fallen||i?awake:awake*awake)*blink*(1+.23*coil);
      eye.position.z=1.69+.12*(arm+hair);
      eye.scale.setScalar(smooth(.03,.24,wide));
      eye.scale.y=max(.001,wide*(1+.46*(arm+hair)-.34*calmEyes));
      iris.scale.set(eye.scale.x,wide*(1+.08*(arm+hair)-.094*calmEyes),eye.scale.z);
      const above=(.136+.036*comb)*seek-(.19-.11*comb)*sign-.054*sign*stunned;
      const beside=lerp(.23*clamp01(Math.abs(p.x-b.x)/116)*look+.09*f*arm,.32*sunSide,glance);
      const down=clamp01((p.y-GROUND_Y+HAIR.high)/HAIR.high);
      iris.position.set(sign*.84+lerp(beside,lerp(above,.26*look-.034*sign,watch),hair),.13+lerp(-.068+.08*strain+.094*glance-(wind?.15*arm*(1-impact(b)):0),.19-.063*calmEyes-.242*watch*down,hair),eye.position.z);
      lid.scale.setScalar(1-smooth(.05,.4,wide));
      beard.rotation.z=sign*(asleep?.05*sin(t*1.7+i):0);
      beard.scale.setScalar(.001+s.beard);
      apply(eye);apply(iris);apply(lid);apply(beard);
    }
    u.sun.value.set(0,0,0,0);
    u.sleep.value=1-awake;
    u.flash.value=u.drop.value=0;
    if(hide>.999){
      for(let i=0;i<sleeves.length;i++)sleeves[i].matrix.makeScale(0,0,0);
    }else{
      const y=fallen?.88-1.12*offer:3.12+.24*breath-4*(1-awake)-6*hide;
      left(s,-9.18,y+.41*breath-4.2*offer,-4.1,s.time,rest);
      right(s,9.18,y,-4.1,s.time,rest);
      const fade=1-smooth(0,.55,hide);
      if(fade<1)for(let i=0;i<sleeves.length;i++){
        const a=sleeves[i].matrix.elements;
        for(let k=0;k<12;k++)a[k]*=fade;
      }
    }
    return s;
  }
  return pose;
}
