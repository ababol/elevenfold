// Brontes sets down his travelling forge, then hammers out three thunderbolts.
const rule = ATTACKS.sky, {sin, cos, PI, max, min} = Math;
export const size = {hw: 42, h: 78, aim: 43}, stride = 2.24;
export const hits = {strike: .7, special: rule.blows[0], drop: .9};
export const clips = {
  arrive: {time: 1.8}, idle: {time: 4, loop: true},
  walk: {loop: true, stride, speed: 2, time: stride/2},
  strike: {time: 1.2, blend: .1}, special: {time: rule.time, blend: .08},
  hurt: {time: .35, blend: .04}, dazed: {time: 2.4, loop: true}, fall: {time: 1.5, blend: .08}
};

// At contact the near heel, .496 m back from the hammer centre, rests on the anvil.
const dip=.264, heel=1.27-.496;
const gripY=1.18+.62*cos(dip)-heel*sin(dip);
const gripZ=rule.from+.2-.62*sin(dip)-heel*cos(dip);
const charge = ['bolt0','bolt1','bolt2'], hammer = ['handL0','handL1','handL2'], anvil = ['forge0','forge1','forge2'];
const way = [0,0,1];
const feet = ['L','R'].map((side,i) => {
  const x = i ? -.5 : .5;
  return {hip:'leg'+side, knee:'knee'+side, end:[x,0,0], goal:[x,0,0], opt:{way,foot:'boot'+side,pitch:0}};
});
const grip = [1.17,1.68,.58], hand = [0,0,0], wrist = {way,foot:'handL',pitch:0,yaw:0};

const farGrip=[-1.17,1.68,.58], reach=[0,0,0], farWrist={way,foot:'handR',pitch:0};
const pulse=(t,a,b,c,d)=>smooth(t,a,b)-smooth(t,c,d);
function smooth(t,a,b) {
  const x=max(0,min(1,(t-a)/(b-a)));
  return x*x*(3-2*x);
}

export function pose(J, clip, t, s, H) {
  const {ramp,limb,frac,soft,ring} = H;
  let dy=0, dz=0, lean=0, nod=0, sway=0, beard=0, blink=0;
  let y=1.77, z=.82, pitch=.48, yaw=0;
  const walk=clip==='walk', phase=s.run/stride, a=2*PI*phase;
  let assist=0, drag=0, twist=0, flare=0, forge=0, brace=0, width=1.17;
  let buckle=0, crash=0, look=.86, tilt=0, stomp=0, offArm=0;
  for(let i=0;i<3;i++) {
    const heat=clip==='special' ? pulse(t,rule.blows[i]-.064,rule.blows[i]-.004,rule.blows[2]+.59,rule.time):0;
    J[charge[i]].scale.setScalar(1-.999*heat);
    J[hammer[i]].scale.x=J[anvil[i]].scale.x=.86+.14*heat;
  }
  if (clip==='idle') {
    const breath=pulse(t,0,.91,1,2.1);
    lean=-.057*breath;
    nod=.08*breath;
    y+=.09*breath;
    blink=pulse(t,2.17,2.25,2.27,2.44);
    pitch-=.18*pulse(t,2.82,3.18,3.26,4);
  }
  if (clip==='arrive') {
    const rise=ramp(t,0,.68), show=pulse(t,.17,.81,1.04,1.62);
    stomp=ramp(t,.66,1.16);
    const stamp=pulse(t,1.02,1.18,1.22,1.68);
    dy=-.37*(1-rise)-.27*stamp;
    lean=.4*(1-rise)-.2*show+.17*stamp;
    nod=.31*(1-rise)-.34*show+.25*stamp;
    look+=.28*show;
    y+=1.75*show-.36*(1-rise)-.14*stamp;
    z+=.55*show;
    pitch-=1.62*show;
    offArm=.77*show;
    beard=.45*pulse(t,1.08,1.28,1.29,1.75);
  }
  if (clip==='strike') {
    const draw=pulse(t,0,.48,.54,.7), slam=pulse(t,.54,.7,.84,1.2);
    const bounce=pulse(t,.73,.81,.82,.98);
    const lead=pulse(t,.43,.652,.79,1.14);
    lean=-.255*draw+.54*lead;
    twist=-.17*draw+.135*lead;
    blink=.61*pulse(t,.626,.7,.74,.91);
    dy=-.31*slam+.09*bounce;
    dz=-.18*draw+.31*slam;
    nod=.07*draw+.31*slam;
    y+=1.97*draw-.14*slam;
    z+=.96*slam-1.11*draw-.71*sin(PI*draw);
    pitch-=2.29*draw-.18*slam+.17*bounce;
    beard=.52*pulse(t,.6,.77,.81,1.17);
    offArm=.93*slam;
  }
  if (clip==='hurt') {
    const recoil=pulse(t,0,.078,.099,.35);
    dy=-.13*recoil;
    lean=-.19*recoil;
    nod=-.32*recoil;
    blink=recoil;
    pitch-=.26*recoil;
  }
  if (clip==='dazed') {
    const turn=t*2*PI/clips.dazed.time;
    dy=-.33+.044*cos(2*turn);
    lean=.37+.12*sin(turn);
    nod=.45+.21*cos(2*turn);
    sway=.18*sin(turn);
    tilt=.34*cos(turn);
    look+=.34*sin(turn+.56);
    blink=1;
    y=1.27; pitch=.384;
    z+=.08*sin(turn);
    beard=-.4+.2*cos(2*turn-.67);
    offArm=.6;
  }
  if (clip==='fall') {
    const rear=pulse(t,0,.18,.23,.47), spring=pulse(t,.87,.949,.95,1.15);
    buckle=ramp(t,.18,.57);
    crash=ramp(t,.53,.87);
    dy=-.58*buckle+.115*spring+.135*sin(PI*buckle);
    dz=-.17*rear-.18*buckle;
    lean=-.27*rear+.32*buckle+.974*crash-.139*spring;
    nod=-.38*rear+.28*buckle+.076*crash;
    tilt=.34*crash;
    look+=.4*crash;
    blink=ramp(t,.54,.77);
    beard=-.47*crash;
    y+=.6*rear-.59*buckle-.528*crash+.14*spring;
    z+=.33*buckle+.55*crash;
    pitch-=.8*rear+.29*buckle+.204*crash;
    offArm=-.87*crash;
  }
  if (clip==='special') {
    // Throw the anvil over the far shoulder. Catch it again by the heel.
    const first=rule.blows[0], last=rule.blows[2];
    forge=pulse(t,.16,first-.42,last+.43,rule.time-.16);
    brace=pulse(t,0,.16,first-.34,first-.08)+pulse(t,last+.13,last+.43,rule.time-.16,rule.time);
    const plant=pulse(t,first-.56,first-.42,first-.39,first-.19);
    const haul=pulse(t,last+.19,last+.48,last+.54,last+.81);
    dy-=.25*plant+.32*haul;
    lean+=.35*plant+.38*haul;
    nod=-.32*sin(PI*forge)+.17*forge;
    beard=.33*plant-.31*haul;
    for(let i=0;i<rule.blows.length;i++) {
      const high=rule.high[i], u=t-rule.blows[i];
      const wind=pulse(u,i===0?-.98:-.65,-.29,-.16,0);
      const hit=pulse(u,-.16,0,.105,.36);
      const jar=ring(u,49,14)*ramp(u,-.02,.01)*(1-ramp(u,.13,.32));
      assist+=pulse(u,-.079,-.008,.111,.285);
      const drive=pulse(u,-.216,-.028,.084,.368);
      twist+=.145*drive-.16*wind;
      drag+=.11*drive-.086*wind;
      blink+=.35*pulse(u,-.061,.007,.048,.193);
      dy+=(high ? .052:-.23)*wind-.151*hit-.056*jar;
      dz-=.21*wind+.353*drive;
      lean-=(high ? .21:.07)*wind;
      lean+=.381*drive+.037*jar;
      nod-=(high ? .19:.08)*wind;
      nod+=.129*hit;
      flare+=pulse(u,-.055,0,.043,.31);
      beard+=.37*pulse(u,-.07,.08,.105,.37);
      y+=(high?2.16:-.51)*wind+(gripY-1.77)*hit+.043*pulse(u,.019,.067,.072,.118);
      z-=(high ? .98:1.75)*wind+(.82-gripZ)*hit;
      y+=.637*sin(PI*hit);
      pitch-=(high?2.26:.12)*wind+(.48+dip)*hit;
      yaw+=high?0:PI*wind;
      width-=.78*hit;
      if(high) {
        J.socketL.rotation.y=-.72*wind;
        z-=1.36*sin(PI*wind)+.16*wind;
      }
    }
  }
  if (walk) {
    const weight=cos(2*a-.71);
    dy=-.13-.097*weight;
    twist=.109*cos(a-.41);
    drag=.086*sin(2*a-1.42);
    blink=pulse(frac(phase/3),.64,.665,.672,.706);
    sway=.132*sin(a+.19);
    lean=.064+.046*sin(2*a);
    nod=.055*sin(2*a-.85);
    beard=.12*sin(2*a-1.6);
    y-=.129+.086*cos(2*a-1.67)-.068*sin(a);
    z-=.354*cos(a-.54);
    pitch+=.126*sin(a-.53);
    J.armR.rotation.x=-.44*cos(a);
  }
  J.body.position.set(sway,1.42+dy,dz);
  J.body.rotation.y=-.46*twist;
  J.chest.rotation.set(lean,1.46*twist,walk ? .039*sin(a-.55):0,'YXZ');
  J.armR.rotation.x+=offArm-lean;
  // Face slightly out of the picture on either march. The outer group turns in redmoon.js.
  const actor=J.base.parent?.parent?.parent;
  const facing=actor?.rotation.y ?? -1.39;
  J.head.position.y-=.185;
  J.head.rotation.set(nod-lean,-look*sin(facing)-twist,tilt,'XYZ');
  J.apron.rotation.set(-.48*buckle-.18*crash-drag,-twist*.64,walk ? .052*sin(a-.86):0);
  const cycle=walk ? a : 2*PI*t/clips[clip].time;
  const drift=sin(cycle*2);
  J.beard.rotation.x=beard+.044*drift;
  J.curlL.rotation.z=.074*drift+.16*flare;
  J.curlR.rotation.z=.064*cos(cycle*2)-.15*flare;
  J.tuftL.rotation.x=.066*drift+.35*beard;
  J.tuftR.rotation.x=-.062*drift+.37*beard;
  const ember=.83+.14*sin(5*cycle)+1.08*flare;
  J.heart.scale.setScalar(ember);
  J.coalL.scale.setScalar(ember*.87);
  J.coalR.scale.setScalar(ember*.87);
  J.sparkL.scale.setScalar(ember*.71);
  J.sparkR.scale.setScalar(ember*.71);
  J.lid.rotation.x=.29*blink;
  J.cheek.rotation.x=-.599*blink;
  // Track the player vertically even when she jumps above the smith.
  const tracking=actor && typeof p!=='undefined' && clip!=='fall' && clip!=='dazed';
  const range=tracking ? Math.max(1.2,Math.abs(.05*p.x-actor.position.x)):6;
  const below=tracking ? actor.position.y+3.45+dy-(312-p.y)*.05-.96:2.4;
  const gaze=Math.atan2(below,range)-nod;
  J.pupil.rotation.set(H.clamp(.37*gaze,-.135,.257),(.215+.08/range)*sin(facing),0);
  J.pupil.scale.setScalar(1-.13*blink);
  J.forge.position.set(sway,1.65+dy+.67*cos(lean)+1.34*sin(lean),dz+.67*sin(lean)-1.34*cos(lean));
  J.forge.position.x-=1.34*sin(twist);
  J.forge.rotation.set(lean,twist,0,'YXZ');
  if(buckle) {
    const drop=ramp(t,.24,.71);
    const tip=ramp(t,.18,.38), v=J.forge.position;
    v.z+=(-1.34-.72*buckle-v.z)*tip;
    v.y+=(2.32*(1-drop)+.154*pulse(t,.71,.79,.79,.93)-v.y)*tip;
    J.forge.rotation.x=lean*(1-tip)-.36*sin(PI*drop);
  }
  J.sling.scale.setScalar(1-.999*max(ramp(forge,0,.104),buckle));
  if(forge || brace) {
    const lift=sin(PI*forge), f=J.forge, v=f.position;
    v.x=v.x*(1-forge)-.98*lift+.39*forge;
    v.y=v.y*(1-forge)+lift*(2.08+2.06*forge);
    v.z+=(rule.from+.2-v.z)*forge;
    f.rotation.set(lean*(1-forge)+.11*lift,PI*forge,0);
    // The free hand eases out from the shoulder even as the torso rotates.
    const freeY=1.65+dy+1.12*cos(lean)-1.09;
    const freeZ=dz+1.12*sin(lean)+.58;
    reach[0]=-1.17+brace*(.54+.48*v.x-.87*lift);
    reach[1]=freeY+brace*(v.y+.57-.7*lift+.52*forge-freeY);
    reach[2]=freeZ+brace*(v.z-freeZ-.37*forge);
    J.socketR.rotation.y=1.42*brace;
    limb('armR','elbowR',farGrip,reach,farWrist);
  }
  if(assist) {
    // The second fist catches the butt of the shaft for the impact.
    const tuck=.57*assist;
    reach[0]=-1.17+1.56*assist;
    reach[1]=1.68+(y-1.68)*assist+tuck*sin(pitch);
    reach[2]=.58+(z-.58)*assist-tuck*cos(pitch);
    farWrist.pitch=pitch*assist;
    limb('armR','elbowR',farGrip,reach,farWrist);
    farWrist.pitch=0;
  }
  for(let i=0;i<2;i++) {
    const f=feet[i], p=frac(phase+.5*i), u=max(0,(p-.6)/.4);
    f.goal[1]=walk ? .28*sin(PI*u):0;
    f.goal[2]=walk ? stride/cos(.18)*(p<.6 ? .3-p : .6*soft(u)-.3) : i ? -.473:.473;
    f.opt.pitch=walk ? .206*sin(2*PI*u):0;
    if(!i && clip==='arrive') {
      f.goal[1]=.54*sin(PI*stomp);
      f.goal[2]-=.7*(1-stomp);
    }
    if(buckle) {
      f.goal[2]-=(i?1.057:1.993)*buckle;
      f.goal[1]=.446*buckle+.254*sin(PI*buckle);
      f.opt.pitch=.686*buckle;
    }
    limb(f.hip,f.knee,f.end,f.goal,f.opt);
  }
  hand[0]=width+sway; hand[1]=y; hand[2]=z;
  wrist.pitch=pitch; wrist.yaw=yaw;
  limb('armL','elbowL',grip,hand,wrist);
}

export {effect} from './elite-bolts.js';
