// The same planted feet and articulated paper fans as the first two acts.
// All cues except the pendulum and breathing follow the boss clock.
import * as T from 'three';
import {smooth, lerp, X, Y} from './kit.js';
const {sin, cos, PI, max, exp} = Math;
const pulse = (a,b,c,t) => smooth(a,b,t)*smooth(c,b,t);
const fx = [.292,.285,.232,.169,.104,.057,0];
const fy = [.054,-.032,-.131,-.228,-.328,-.42,-.516];
const fz = [.378,.325,.234,.155,.089,.046,0];

export function flight(g) {
  const K = new Float64Array(169);
  const J=g.J, q=new T.Quaternion(), parent=q.clone(), e=new T.Euler();
  const headRest=J.head.position.clone(), up=new T.Vector3(0,1,0);
  let owner, yaw, retreat, back;
  return (b,dt,now,playerX=b.x) => {
    const m=b.mode, t=m.startsWith('t-')?b.long-b.t:0, u=t/(b.long||1);
    const begin=m==='t-begin', lurk=m==='t-lurk', warn=m==='t-warn', leap=m==='t-leap',
      land=m==='t-land', last=m==='t-last', hurt=m==='t-hurt'||last;
    // Finish turning while the wings fold after a hit. The rules only
    // update face one tick into the stalk, after the player changes sides.
    const follow=lurk||m==='t-hurt'&&t>1.22;
    const breath=sin(now*4), face=(follow&&Math.sign(playerX-b.x))||b.face||-1;
    const beat=begin?pulse(.1,.45,.65,u):0, blow=begin?pulse(.46,.61,.92,u):0;
    const arch=warn?smooth(.02,.38,u):0, wiggle=arch*sin(25*t);
    const reach=leap?smooth(0,.27,u)*smooth(1,.75,u):0;
    const squash=land?pulse(-.08,.06,.32,t):0;
    const stuck=land?smooth(.02,.23,t):0;
    const wrench=stuck*sin((t-.15)*7.6), pull=wrench*wrench;
    const rear=hurt?smooth(0,.2,t)*smooth(last?1.18:1.35,last?.8:1,t):0;
    const shake=rear*sin(23*t), cover=last?pulse(.32,.75,1.34,t):0;
    const ruffle=last?pulse(1.1,1.41,1.8,t):0;
    const hide=lurk?smooth(.98,.61,u):0;
    const open=beat+blow+arch*.48+reach*.78+rear;
    const stride=b.step*.15;
    K.fill(0);
    // Hip height, pitch, sway and retreat, then the shoulder hinge.
    K[0]=.05*breath-.33*hide-.68*squash-.22*reach+.81*rear+.08*wiggle+.16*pull;
    K[1]=.5*arch+.12*hide+.1*reach-1.08*rear-.12*beat-.11*pull;
    K[2]=.17*wiggle+.26*shake+.29*wrench;
    K[3]=-.16*arch-.75*rear-.63*stuck-.32*pull;
    K[4]=.08*wiggle+.22*shake+.19*wrench;
    K[5]=.08*arch-.04*pull+.2*rear;
    K[7]=-.49*arch+.21*hide+.46*rear-.21*beat-.08*pull;
    K[8]=-.14-.11*arch+.08*breath+.23*shake;
    K[9]=-.06+.44*rear+.06*pull+.18*leap;
    K[10]=-face*(.13-.18*hide+.08*arch-.12*rear);
    K[11]=1.06*rear;
    K[162]=.47*hide;
    K[31]=.48*hide;
    K[6]=.19*wrench;
    K[15]=.26+1.6*arch+.37*rear+.15*sin(now*5);
    K[16]=.26+.12*arch+.19*sin(now*5-1);
    K[17]=-.55-.61*arch;
    K[18]=-.71-.71*arch+.24*sin(now*6-2);
    K[19]=.32*sin(now*4);
    K[23]=-face;
    K[157]=rear;
    K[159]=cover;
    K[165]=rear;
    for(let j=0;j<2;j++){
      const s=1-j*2, near=s===-face, i=32+46*j;
      const arm=near?.38:-.26, elbow=near?.28:-.4, wrist=near?.03:-1.23;
      const shut=1-open;
      K[i]=lerp(1.48,1.23,open)-.68*beat-1.64*blow-1.28*rear+.12*shake+.09*pull+.18*ruffle*sin(t*34+s);
      K[i+1]=lerp(1.23,arm,open)+rear*(-.54-arm);
      K[i+2]=.055*breath+.17*pull+2.42*rear+.21*beat-.84*arch;
      K[i+3]=lerp(-1.137,elbow-arm,open)-rear*(elbow-arm);
      K[i+4]=lerp(.728,wrist-elbow,open)+rear*(-.19-wrist+elbow);
      K[i+6]=shut;
      K[i+8]=-.59*ruffle-.5*rear+.14*breath;
      for(let f=0;f<12;f++){
        const a=i+10+f*3, flap=(.025+.075*open+.14*ruffle)*sin(now*9-f*.68+s);
        K[a]=(fx[f]||0)*shut+flap;
        K[a+1]=(f<7?fy[f]:.11-.054*(f-7))*shut;
        K[a+2]=(fz[f]||0)*shut+flap*.48;
      }
      // Move the wrist against a fixed toe. The shoulder goes first.
      for(let h=0;h<2;h++){
        const l=124+14*j+7*h, step=stride+j*PI+h*1.88;
        const tug=max(0,s*wrench);
        K[l]=h?-.74*reach:.61*arch+1.57*reach+(.68+.33*s)*rear;
        K[l]+=.77*cos(step)*hide;
        if(land)K[l]+=h?-.88*stuck-.38*tug:.27+(.39*face-.145)*s;
        K[l+1]=h?.48*reach:(3.12+.31*s+.36*s*sin(21*t))*rear;
        K[l+1]+=.43*max(0,sin(step))*hide;
        K[l+2]=h?-.2*hide:-.47*arch-.56*squash-.34*stuck-.28*tug+.33*rear;
        K[l+3]=h?0:1.07*rear+.28*reach;
        K[l+4]=h?0:.48*reach+.3*rear;
        K[l+5]=.19*rear;
      }
    }
    const snap=owner!==b||dt>.25, ease=snap?1:1-exp(-dt*(leap?28:12));
    owner=b;
    yaw=lerp(yaw??0,face*(1.31+.035*hide-.91*beat-1.13*rear),follow&&!snap?1-exp(-dt*24):ease);
    back=lerp(back??0,1.45*hide+.58-.59*land,ease);
    retreat=lerp(retreat??0,land||leap?2.12:warn?1.3:.85,ease);
    const size=1+.1*hide-.36*(last?smooth(1.1,1.63,t):0);
    g.root.scale.set(size,size*(1-.245*rear),size*(1-.54*rear));
    g.root.position.set(X(b.x),Y(b.y)+.11*hide,-back);
    g.root.rotation.set(0,yaw,0);
    g.rig.position.z=-retreat;
    g.motion.drive(dt,K,leap?78:land?52:34);
    // The breast can face the viewer in recoil, but the mask and open
    // jaw turn out sideways. Cancel the roll passed down by the spine.
    J.head.position.copy(headRest);
    J.jaw.scale.z=1+.44*rear;
    if(rear>0){
      parent.setFromAxisAngle(up,yaw);
      parent.multiply(J.body.quaternion).multiply(J.chest.quaternion)
        .multiply(J.neck1.quaternion).multiply(J.neck2.quaternion);
      q.setFromEuler(e.set(-.82+.13*shake,face*1.48,0,'YXZ'));
      J.head.quaternion.slerp(parent.invert().multiply(q),rear);
      J.neck2.position.x+=face*rear*1.05;
      J.head.position.x+=face*rear*.91;
      J.head.position.y-=.23*rear;
      // Swing the fork outside the haunch before the hind legs meet.
      parent.setFromAxisAngle(up,yaw).multiply(J.body.quaternion).invert();
      q.setFromEuler(e.set(1.09,face*1.55,0,'YXZ'));
      J.tail1.quaternion.slerp(parent.multiply(q),rear);
      J.tail2.rotation.x=lerp(J.tail2.rotation.x,-.77,rear);
      J.tail3.rotation.x=lerp(J.tail3.rotation.x,-.78,rear);
    }
    g.root.updateMatrixWorld(true);
  };
}
