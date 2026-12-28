// The king watches the climb and draws one open hand across his beard.
import * as T from 'three';
import {KING_PX} from './zeus-rig.js';
import {X,Y,S,lerp,smooth} from './kit.js';
const {sin,max,min}=Math;
const leavingArm=b=>b.mode==='roar'&&b.phase===2?1-smooth(.16,1.94,kingAge(b)):0;
const sinking=b=>b.mode==='roar'&&b.phase===3?smooth(.08,.81,kingAge(b)):0;

const aim=new T.Vector3(),turnHand=new T.Quaternion(),rotate=new T.Euler();
const axis=new T.Vector3(0,1,0),linkMatrix=new T.Matrix4();
// Keep the carved arm and its bracelet from rest to full reach.
function reachBone(bone,next,from,to,width){
  aim.subVectors(next.bind,bone.bind);
  const length=aim.length();
  bone.matrix.makeRotationFromQuaternion(turnHand.setFromUnitVectors(aim.normalize(),axis));
  aim.subVectors(to,from);
  bone.matrix.premultiply(linkMatrix.makeScale(width,aim.length()/length,width));
  linkMatrix.makeRotationFromQuaternion(turnHand.setFromUnitVectors(axis,aim.normalize()));
  bone.matrix.premultiply(linkMatrix).setPosition(from);
}
// The planted wrist turns in front of the wool. The elbow leads both
// the lift and the return, leaving the fingers to finish the stroke.
function brush(b,s,j,palm,sign,apply){
  const age=kingAge(b),back=b.mode==='idle',t=b.mode==='sway'?-b.t:age;
  const home=back?age/b.long:0;
  const shoulder=smooth(-TUNE.boss.sway[1],-.49,t)*smooth(.96,.18,home);
  const rise=smooth(-.98,-.31,t)*smooth(.97,.03,home);
  const place=smooth(-.88,-.2,t)*smooth(.91,.017,home);
  const fingers=smooth(-.74,-.13,t)*smooth(1,.17,home);
  const x=(b.spot-b.x)*KING_PX,level=b.level*KING_PX;
  const high=smooth(CURLS[0][1],CURLS[3][1],b.level);
  const cross=.5-.5*sign*(b.spot-b.x)/WIPE.beard;
  const drive=smooth(0,1,cross);
  const cap=sign<0?j.shoulderL:j.shoulderR,upper=sign<0?j.upperL:j.upperR,fore=sign<0?j.elbowL:j.elbowR;
  const plate=cap.matrix.elements;
  plate[12]+=sign*shoulder*(.32-1.42*drive);
  plate[13]+=shoulder*(1.12*high-.84-.4*drive);
  plate[14]+=shoulder*(.42+.44*drive);
  s.base.setFromMatrixPosition(cap.matrix);
  s.elbow.setFromMatrixPosition(fore.matrix);
  s.base.z+=1.92*rise;
  s.base.y-=.85*rise;
  // Carry the elbow through the two stops while the wrist tracks the rule.
  const trail=back?home*10*Math.exp(-12*home):0;
  const out=10.42-8.72*lerp(cross,drive,.46)-trail;
  const bend=lerp(1.34,-3.15,high)*(1-.89*drive);
  const forward=smooth(.025,.55,cross);
  s.elbow.lerp(aim.set(sign*out,level+bend,-2.62+3.06*forward),rise);
  const arc=rise*(1-place);
  s.elbow.x+=sign*arc*(back?8.3:2.6);
  if(back)s.elbow.z=lerp(.44,s.elbow.z,smooth(.29,.92,home));
  const follow=back?home*13*Math.exp(-15*home):0;
  s.wrist.copy(palm.position);
  s.wrist.lerp(aim.set(x+sign*(WIPE.half*KING_PX*1.22-follow),level-.09,.39),place);
  if(back)s.wrist.z=lerp(.39,palm.position.z,smooth(.54,.98,home))+3.15*place*(1-place);
  s.wrist.y+=sin(Math.PI*place)*(back?-.62:.29);
  palm.position.copy(s.wrist);
  palm.quaternion.slerp(turnHand.setFromEuler(rotate.set(.05,-sign*2.06,-sign*1.59,'YXZ')),fingers);
  palm.scale.lerp(aim.set(.57,.78,.76),fingers);
  apply(palm);
  for(const name in j){
    const bone=j[name];
    if(bone.parentBone!==palm)continue;
    if(name.startsWith('digit')){
      const i=bone.position.x*sign;
      bone.rotation.x-=fingers*(.78+.06*i);
      bone.rotation.y+=fingers*.19*i;
    }else if(name.startsWith('thumb'))bone.rotation.set(.05-.22*fingers,-sign*.41*fingers,-sign*.28*fingers);
    apply(bone);
  }
  reachBone(upper,fore,s.base,s.elbow,.96-.165*rise);
  reachBone(fore,palm,s.elbow,s.wrist,.96-.14*place);
}

export function ladderView(frame,b,k){
  const x=X(p.x-b.x), turn=leavingArm(b);
  // Let the player settle on the new crown before closing in.
  const approach=b.phase===3?smooth(.56,4.52,kingAge(b)):0;
  const low=two.on?min(Y(two.kits[0].p.y),Y(two.kits[1].p.y)):Y(p.y);
  const climbing=smooth(0,HAIR.high*S,low);
  const up=smooth(0,CURLS[1][1]*S,low);
  const distance=lerp(lerp(37.8-3.5*up,31.3,turn),27.8-1.6*climbing,approach);
  const safe=.47*distance-1.6;
  frame.cx=lerp(frame.cx,X(b.x)+max(x-safe,min(x+safe,(ARM.end*S+1.15)*b.face*turn)),k);
  frame.cy=lerp(frame.cy,lerp(lerp(10.55+1.41*up,7.24,turn),6.21+1.15*climbing,approach),k);
  frame.high=lerp(frame.high,1.35-.05*(turn+approach),k);
  frame.dist=lerp(frame.dist,distance,k);
  return frame;
}

export function ladder(b,t,quiet,s,rig,arms){
  const {j,apply,u}=rig, head=j.neck, trunk=j.torso;
  const m=b.mode, age=kingAge(b);
  const back=m==='idle'&&b.phase===2&&b.wiped&&b.swept&&b.level>0;
  const comb=b.phase===2&&(m==='sway'||m==='wipe'||back);
  s.sleeve=!comb?0:back?smooth(b.long,b.long-.17,age):m==='wipe'?1:smooth(0,.17,age);
  const enjoy=!comb?0:back?smooth(.57,.05,age):m==='wipe'?1:smooth(0,.48,age);
  s.brow=u.brow.value;
  s.focus=enjoy;
  u.combing.value=-b.face*s.sleeve;
  const look=lerp(max(-1,min(1,(p.x-b.x)/165)),(b.spot-b.x)/WIPE.beard,enjoy);
  const turn=leavingArm(b), hair=sinking(b), f=b.face;
  // The mantle and the long beard travel together. The head follows
  // a fraction later, then the short locks roll forward over the crown.
  const sink=m==='roar'&&b.phase===3;
  const plunge=s.plunge=sink?smooth(.09,.79,age):0;
  s.depth=14.32*plunge;
  s.surface=sink?smooth(.70,.93,age):0;
  // The last arrow can catch him halfway through a laugh.
  if(s.b!==b||s.lastDraw===undefined)s.lastDraw=s.lastLaugh=s.lastChin=s.lastLift=0;
  const release=sink?smooth(.36,0,age):0;
  const draw=m==='gulp'?smooth(0,.64,age/b.long):m==='laugh'?smooth(.47,.33,age):release*s.lastDraw;
  const laugh=m==='laugh'?smooth(.31,.53,age)*smooth(1.3,1,age):release*s.lastLaugh;
  const sting=m==='shake'?smooth(.88,.16,age):0;
  const shake=sting*sin(age*20)*(quiet?.19:1);
  const pause=m==='roar'&&b.phase===2?age-3.88:m==='idle'&&b.phase===2&&!b.bare?age+1.12:-1;
  const breath=.11*smooth(0,.92,pause)*smooth(2.12,.92,pause)*(quiet?.36:1);
  // One breath before he spots her. Tilt his face without lifting the landing.
  const inhale=hair*smooth(2.28,3.54,age)*smooth(5.14,3.68,age)*(quiet?.46:1);
  const glance=hair*smooth(3.21,3.92,age);
  const settle=sink?smooth(b.long-.84,b.long-.09,age):0;
  const seek=settle&&!onHair(p)?.75*sin(b.lean*3.1):max(-1,min(1,(p.x-b.x)/240));
  const blink=smooth(.56,.65,pause)*smooth(.78,.65,pause)
    +hair*smooth(3.02,3.15,age)*smooth(3.39,3.22,age);
  const covered=comb||(m==='idle'||m==='gulp')&&!b.bare||m==='roar'&&b.phase===2;
  const tuck=m==='idle'&&b.bare?.42*smooth(.28,0,b.t):covered?.42:m==='shake'?.42*smooth(.12,.77,age):0;
  const chin=sink?release*s.lastChin:lerp(tuck,b.rungs.length>1?1.32:1,draw)*(1-turn);
  const lift=sink?release*s.lastLift:laugh*(quiet?.66:1)*(.82+.18*sin(18*age));
  if(!sink){s.lastChin=chin;s.lastLift=lift;s.lastDraw=draw;s.lastLaugh=laugh;}
  s.b=b;
  s.torso=trunk.matrix; s.face=head.matrix;
  s.left=j.shoulderL.matrix; s.right=j.shoulderR.matrix;
  s.sit=0; s.awake=1;
  s.stand=s.wind=s.drop=s.tug=0;
  s.daze=s.offer=s.rise=s.light=s.time=0;
  s.tousle=b.phase===2?b.hits-(m==='shake'?smooth(.72,.02,age):0):sink?(LEVEL.hits[1]-1)*(1-hair):0;
  s.laugh=laugh+.23*s.tousle;
  s.time=.71*s.tousle;
  s.rattle=shake;
  s.inhale=inhale;
  s.quiet=quiet;
  s.crown=sink?smooth(.21,.89,age):0;
  s.chin=chin;
  s.beard=.85+.15*turn-.08*hair;
  s.shrug=.12;
  trunk.position.set(-f*2.25*turn,13.21-4.09*turn,-7.41-.59*hair);
  trunk.rotation.set(.01,.19*f*turn,-.09*f*turn,'YXZ');
  trunk.scale.set(1.05-.06*turn+.03*hair,1.12-.19*turn-.12*hair,1);
  apply(trunk);
  // Keep the cheek down on the beard as the shoulders slip away.
  const descent=13.41-HAIR.high*KING_PX+3.46;
  const dip=lerp(s.depth,descent,sink?smooth(.49,.74,age):0);
  head.position.set(lerp(.13*look+.51*shake,-2.62*f,turn)*(1-hair),
    13.41+breath-.72*chin+.21*lift-4.98*turn-dip,-5.7+.36*hair);
  head.rotation.set(.16+.23*chin-.48*lift-.25*hair-.047*inhale,
    lerp(lerp(.27*look+.33*shake,.35*f+.1*look,turn)-.12*look*hair-.047*look*glance,.15*seek,settle),
    lerp(-.04*look+.18*shake,.12*f,turn)*(1-hair),'YXZ');
  head.scale.set(.99+.2*turn+.64*hair,.99+.2*turn+.43*hair,.99+.2*turn+.49*hair);
  apply(head);
  s.lip.set(0,-1.23,2.3).applyMatrix4(s.face);
  u.laugh.value=.18*(1-hair-turn)+.82*laugh+.54*draw+.26*enjoy;
  u.sun.value.set(0,0,0,0);
  u.flash.value=u.sleep.value=u.drop.value=0;
  j.jaw.position.y=-1.15-.08*inhale;
  j.jaw.rotation.x=0;
  j.jaw.scale.setScalar(.47+.32*chin+.36*turn+.17*hair);
  j.laugh.position.set(0,-1.33-.13*lift+.11*enjoy,2.36+.11*lift);
  j.laugh.scale.set(.82+.53*laugh-.72*draw-.38*hair+.12*inhale+.26*enjoy,1.09-.14*enjoy+.86*lift-draw+.91*turn+.3*hair+.38*inhale,1-.42*lift);
  j.teeth.position.set(0,-1.07,2.63);
  j.teeth.scale.set(.001+1.16*laugh+.67*turn,.001+.93*laugh+1.34*turn,1);
  apply(j.jaw);apply(j.laugh);apply(j.teeth);
  for(let i=0;i<2;i++){
    const sign=i?1:-1;
    const eye=i?j.eyeR:j.eyeL, iris=i?j.irisR:j.irisL, lid=i?j.lidR:j.lidL, side=i?j.beardR:j.beardL;
    const wide=(1-.27*enjoy)*(1-blink)*(1-smooth(.25,.68,max(laugh,sting)));
    eye.position.z=1.69+.12*(turn+hair);
    // Close the lids over iris and sclera together, keeping their depth matched.
    const aperture=smooth(.03,.24,wide);
    eye.scale.set(aperture,(1.32+.14*(hair+turn)-.34*settle)*wide+.001,aperture);
    iris.scale.set((.9+.1*glance)*aperture,(1+.08*glance-.094*settle)*wide+.001,(.97+.03*glance)*aperture);
    const target=lerp(sign*(.84-.19*glance)+(.17-.076*glance)*look,sign*.65+.136*seek,settle);
    iris.position.set(lerp(sign*.79+.28*look,target,hair),
      .072+.042*enjoy-.065*draw+.09*max(0,chin-1)+.05*hair+.198*glance-.063*settle,eye.position.z+.04*(1-hair));
    lid.scale.setScalar(1.001-aperture);
    side.rotation.z=sign*((.09+.36*laugh)*(1-turn-hair)+.075*inhale);
    side.scale.setScalar(s.beard+.19*draw);
    apply(eye);apply(iris);apply(lid);apply(side);
  }
  // The elbow comes forward as the planted palm slides out to the side.
  const leaving=b.phase===2&&m==='roar';
  const spread=leaving?smooth(.91,1.74,age):1;
  const rest=leaving?smooth(1.78,1.04,age):0;
  s.hands=-.81*smooth(.72,1,spread);
  for(let i=0;i<2;i++){
    const sign=i?1:-1, palm=i?j.palmR:j.palmL;
    const hand=i?arms.right:arms.left;
    hand(s,sign*10.55,2.96,-4.75,0,rest);
    if(rest===1)continue;
    palm.quaternion.slerp(turnHand.setFromEuler(rotate.set(1.45,.04*sign,-.08*sign,'ZXY')),1-rest);
    apply(palm);
    for(const name in j){
      const bone=j[name];
      if(bone.parentBone===palm){
        bone.quaternion.slerp(turnHand.setFromEuler(rotate.set(.05,0,0)),1-rest);
        apply(bone);
      }
    }
    if(s.sleeve&&sign===-f)brush(b,s,j,palm,sign,apply);
    const cloak=i?j.cloakR:j.cloakL;
    cloak.rotation.z=sign*.79*spread;
    const unfold=(1-rest)*smooth(.28,.92,spread);
    cloak.scale.set(1.83*unfold,1.88*unfold,unfold);
    apply(cloak);
    cloak.scale.setScalar(1);
  }
  // Keep the entire carved pose until the highest rim is underwater.
  // Leave the submerged joint origins intact when trimming its draw range.
  if(sink){
    for(const name in j){
      const bone=j[name];
      if(bone===head||bone===trunk||bone.parentBone===head)continue;
      const a=bone.matrix.elements;
      a[13]-=s.depth;
      if(plunge>=1)for(let k=0;k<12;k++)a[k]=0;
    }
    trunk.position.y=lerp(trunk.position.y-s.depth,5.1,smooth(.79,1.43,age));
    apply(trunk);
  }
  return s;
}
