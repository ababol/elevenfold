import {veil, bounce, dust} from './bear-light.js';
import {X,smooth} from './kit.js';
import {figure,M} from './models.js';
import {flat} from './flat.js';
export function makeBear(scene){
  const f=flat(figure('../aurora/bear'), M['../aurora/bear'].solid);
  scene.add(f.root);

  f.veil=veil(f);
  f.bounce=bounce(f);
  f.dust=dust(scene);
  return f;
}
const {sin,cos,PI}=Math, sides=[['L',1],['R',-1]], tau=2*PI;
const mix=(a,b,k)=>a+(b-a)*k;
function gait(J,k,s,front,phase,weight,heave,roll){
  // Separate stance and recovery. The planted sole travels back in local
  // space at road speed. Pick the other knee solution for the foreleg.
  const j=front?'arm':'leg', root=J[j+k], mid=J[j+'2'+k], paw=J[j+'3'+k];
  const a=front?2.03:1.18,b=1.30,c=front?-.46:.23,d=front?.51:-.58;
  const u=(phase+(s<0?.5:0)+(front?.2:0))%1, v=(u-.6)/.4;
  const stride=1.75*weight, lift=v>0?sin(PI*v):0;
  const z=(v>0?smooth(0,1,v):1-u/.6)-.5;
  const h=a+b+heave-.6*lift*weight, w=c+d+stride*z;
  const l=Math.hypot(a,c), m=Math.hypot(b,d);
  const bend=(front?-1:1)*Math.acos(Math.max(-1,Math.min(1,(h*h+w*w-l*l-m*m)/(2*l*m))));
  const hip=-Math.atan2(w,h)-Math.atan2(m*sin(bend),l+m*cos(bend));
  root.rotation.set(hip+Math.atan2(c,a),0,-roll);
  mid.rotation.x=bend+Math.atan2(d,b)-Math.atan2(c,a);
  paw.rotation.x=-root.rotation.x-mid.rotation.x+.44*lift*weight;
}
// The five pieces have distinct approach paths. Each stays on the same
// joint while it departs, letting the bear shrug it off.
function iron(J,t,act){
  function mount(j,s,delay,x,y,z){
    const u=act===1?0:act===2?smooth(1.05+delay,1.87+delay,t):1-smooth(.94+delay*.35,1.95+delay*.35,t);
    const v=1-u, out=act===3;
    j.scale.setScalar(Math.max(.0001,smooth(.01,.38,u)));
    j.position.x+=s*v*x;
    j.position.y+=v*(out?y+3:y);
    j.position.z-=v*z;
    j.rotation.set(v*2,s*v*2.7,s*v*1.1);
  }
  mount(J.crown,1,.85,0,9,6);
  for(const [k,s] of sides){
    mount(J['plate'+k],s,.32+s*.13,9,5,4);
    mount(J['claw'+k],s,.6-s*.14,7,5,-4);
  }
}
export function poseBear(f,b){
  const {root,J}=f,t=b.bear||0,act=b.act||1, beat=northBeats[act];
  const ramp=(a,c)=>smooth(a,c,t), hold=(a,c,d,e)=>ramp(a,c)*(1-ramp(d,e));
  const dt=t-(b.down??100), hitTime=t-(b.recoil??-10);
  const flinch=smooth(0,.085,hitTime)*(1-smooth(.085,.53,hitTime));
  const kneel=smooth(.6,1.79,dt),sleep=smooth(1.59,2.77,dt);
  const pull=t-beat.catch;
  const jerk=hold(beat.catch+.38,beat.catch+.74,beat.catch+.76,beat.catch+1.23);
  const catchUp=smooth(.09,.89,pull)*(1-kneel);
  const resist=catchUp*(.05*sin(5*t)+.014*sin(38*t));
  const shake=catchUp*(.15+.85*hold(beat.catch+.61,beat.catch+1.12,beat.catch+1.31,beat.catch+1.72));
  const open=ramp(beat.catch+.91,beat.catch+1.22)*(1-smooth(.15,.83,dt));
  // Wind and swipe change the outline before the hit. Heavy is the
  // upright iron stance, free is the amount of light between plates.
  const wind=act===1?hold(2.38,3.37,3.48,3.85):0;
  const heavy=act===2?hold(.51,1.78,5.24,5.75):act===3?1-ramp(1.47,2.63):0;
  const roaring=act===2?hold(.81,1.51,2.48,3.38):act===3?hold(.44,.96,1.4,2.15):0;
  const swipe=act===2?hold(4.01,5.06,5.39,5.74):0;
  const free=act===3?ramp(1.32,2.53)*(1-smooth(.4,2.82,dt)):0;
  const leap=act===3?hold(3.21,4.24,5.55,6.19):0;
  const dive=act===3?hold(5.27,5.86,5.97,6.23):0;
  const squash=hold(beat.land-.06,beat.land+.08,beat.land+.12,beat.land+.61);
  const land=t-beat.land;
  const lag=smooth(.03,.24,land)*(1-smooth(.24,.76,land));
  const brace=act===2?hold(2.61,3.21,3.27,4.01):0;
  const crouch=(act===1?hold(2.03,2.39,2.4,2.79):act===3?hold(2.6,3.16,3.22,3.57):0);
  const walk=act===1?1-ramp(2.13,2.53):0, phase=t/1.2+.22;
  const up=wind*.81+heavy*.92+catchUp-.754*brace;
  const roll=.061*sin(phase*tau)*walk;
  const breath=.048*cos(t*3.23);
  const sit=heavy+catchUp+.5*wind;
  const heave=-.38*sit-.46*up+.28*jerk+resist-.33*brace+breath+.095*sin(phase*2*tau)*walk-.37*crouch-.44*squash;
  const lean=1.06*up+.093*jerk+resist*.52+flinch*.13+.12*roaring-.145*dive+.078*leap*cos(7*t);
  for(const j of f.joints) J[j.name].position.fromArray(j.at);
  root.position.set(X(b.x),leap*(5.53+.24*sin(9*t)),-1.7);
  root.rotation.y=-1.38+.45*catchUp+.22*wind+.29*heavy-.11*swipe+.04*sleep;
  root.scale.setScalar(1.31);
  J.hip.position.y+=heave-1.42*sleep;
  J.hip.rotation.set(0,.064*sin(phase*tau+.6)*walk,roll);
  // Sink onto the bent knees while the sternum pulls the shoulders up.
  J.spine.position.y+=.32*up;
  J.belly.scale.set(.55+.6*up,.55+.66*up,.55+.55*up);
  J.belly.position.y-=.53*up;
  J.belly.position.z-=.04*up;
  J.spine.rotation.x=-lean+.038*crouch+.04*squash;
  J.head.rotation.set(lean+.17+.03*up+.065*sin(phase*2*tau-.6)*walk+.16*lag+.18*jerk+.055*shake*sin(17*t)-.54*roaring-.42*flinch+.107*sleep+.04*sin(t*3),.17-.19*up+.055*sin(2*t)+.33*shake*sin(t*16),.055*cos(t*2.7)+.08*sleep);
  J.jaw.rotation.x=-.167+.78*roaring+.44*flinch;
  J.eyes.scale.y=1-.92*smooth(1.71,2.4,dt);
  J.head.position.y-=.53*sleep+.29*lag;
  J.jaw.rotation.x-=.061*sleep;
  J.head.position.y-=1.62*up;
  J.head.position.z+=1.38*up;
  J.head.scale.set(.91-.09*up,.93-.11*up,1.01-.10*up);
  J.neck.rotation.x=.79*up;
  J.neck.scale.set(1+.15*up,1+.21*up,1+.39*up);
  J.breast.position.set(.68*up,-.62-.78*up-.13*catchUp,3.55+.84*up+.08*catchUp);
  J.breast.rotation.set(-.38*up,.07*up,.55*up);
  J.breast.scale.setScalar(.54+.37*up+.054*catchUp);
  f.veil(t,free,leap,sleep,lag);
  f.bounce(open*(.84+.1*sin(t*7)));
  f.dust(X((b.landing??b.x)-beat.reach),t-beat.land);
  J.heart.scale.setScalar(.0001+smooth(.08,.7,open)*(1+.036*sin(8*t)+.12*flinch));
  for(const [k,s] of sides){
    // Slide around the chest, with the central pair leading slightly.
    for(let i=0;i<4;i++){
      const rib=J['rib'+i+k], spread=smooth(.08*Math.abs(i-1.5),1,open);
      rib.rotation.z=s*spread*(i===1||i===2?.55:.31);
      rib.position.z+=(i-1.5)*.14*spread;
    }
    for(const j of ['fur','ruff','flake','rump','armMail','legMail']){
      const shell=J[j+k], lining=J[j+'Glow'+k];
      shell.position.x+=s*.33*free;
      shell.rotation.x=.037*sin(t*4+s)+.24*lag-.07*flinch;
      lining.scale.set(.001+free,.001+1.093*free,.001+1.08*free);
    }
    const arm=J['arm'+k],elbow=J['arm2'+k],paw=J['arm3'+k];
    for(const j of ['arm','leg']){
      gait(J,k,s,j==='arm',phase,walk,heave-(j==='arm'?.17*(squash+crouch):0)+s*roll*(j==='arm'?1.55:1.13),roll);

    }
    const raise=1-(1-wind)*(1-heavy)*(1-catchUp);
    J['leg'+k].scale.set(1+.12*up,1,1+.12*up);
    J['leg'+k].position.x+=.4*s*sit;
    J['leg'+k].position.z+=(.24-.61*s)*sit;
    arm.position.x+=s*.27*up;
    arm.position.z+=(s>0?-.35:.34)*up;
    arm.position.y+=s*.43*catchUp;
    const hanging=heavy+catchUp;
    elbow.scale.y=1+.15*up*(1-swipe);
    arm.position.y-=.08*up;
    arm.rotation.x=mix(arm.rotation.x,(lean-.33+.03*s+(s>0?.17:0)*catchUp)*hanging-.30*wind-(s>0?1.54:.05)*swipe-.22*flinch,raise);
    arm.rotation.z+=s*(.14*hanging+.28*wind+.21*swipe);
    elbow.rotation.x=mix(elbow.rotation.x,-.36*hanging-.19*wind,raise);
    paw.rotation.x=mix(paw.rotation.x,1.89*hanging+1.87*wind,raise);
    paw.rotation.y=-.31*s*raise;
    arm.rotation.x+=.22*jerk+.11*heavy*sin(t*3+s)+.06*shake*sin(23*t+s);
    elbow.rotation.x-=.21*jerk+.08*sin(4*t+s)*raise;
    paw.rotation.x+=.13*jerk;
    // The far wrist folds away from the flight of the arrow.
    if(s<0){
      elbow.rotation.x+=.33*catchUp;
      paw.rotation.x-=.21*catchUp;
    }
    if(s>0) {
      arm.rotation.x=mix(arm.rotation.x,lean-.08,brace);
      elbow.rotation.x=mix(elbow.rotation.x,.08,brace);
      paw.rotation.x=mix(paw.rotation.x,-.075,brace);
      paw.rotation.y*=1-brace;
    }
    // The spine compresses as the hind paws pass under the chest.
    const stride=7*t+.49*s, stretch=cos(stride), tuck=(1-stretch)*.5;
    const reach=leap*(.28+.73*stretch);
    arm.rotation.x-=reach+(.79+.1*s)*sleep;
    elbow.rotation.x+=leap*(.12-.43*tuck)-.35*sleep;
    paw.rotation.x+=leap*(.72+.28*stretch)+(1.14+.1*s)*sleep;
    J['leg'+k].rotation.x+=leap*(.1+1.02*stretch)-.66*sleep;
    J['leg2'+k].rotation.x+=1.36*sleep+leap*(.38*tuck-.28);
    J['leg3'+k].rotation.x-=.7*sleep+leap*(.32+.41*stretch);
  }
  iron(J,t,act);
  // A pauldron rides on the shoulder socket. Only the leading edge
  // follows the upper arm, so it stays seated through the claw swing.
  for(const [k,s] of sides){
    const plate=J['plate'+k], arm=J['arm'+k];
    plate.position.x+=arm.position.x-s*1.55;
    plate.position.y+=arm.position.y-.85;
    plate.position.z+=arm.position.z-4.45;
    plate.rotation.x+=.62*lean+.24*arm.rotation.x;
  }
}
