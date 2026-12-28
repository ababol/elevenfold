import {rnd, X, smooth as S, lerp} from './kit.js';
const {sin,cos,PI,abs,max}=Math;
const pulse=(k,a,b,c)=>S(a,b,k)*S(c,b,k);

// The hinge is four metres behind the road. Keep the same side of
// the sheet throughout, including when its occupant turns around.
function setPage(f,b,tear,lean,fold,tilt) {
  const {hinge,main,wings,doors,gap,mark,ray}=f, p=b.page, d=b.side;
  const hole=X(p.hole), cx=X(p.x), offset=d*(hole-cx);
  const reveal=.085*S(.18,.31,tear)+.915*S(.48,.81,tear), open=S(.56,.93,tear);
  const split=S(.18,.64,tear);
  const hold=1-S(.51,.78,tear);
  const grip=cx+d*7.48;
  const seam=6.56+1.11*pulse(tear,.31,.47,.61);
  const flat=S(.63,1,b.up), slide=S(.32,.94,fold);
  gap.position.set(lerp(grip,cx,split),seam*(1-reveal),-5.75);
  gap.scale.set(split,(reveal+.018*(1-reveal))*(1-slide),1);
  hinge.visible=reveal>0 && slide<1;
  const pleat=1.48*S(.03,.81,fold)+1.32*(1-S(.28,.74,tear));
  const edge=hole+d*(8.7-offset)*cos(pleat);
  hinge.position.set(hole+(grip-edge)*hold,seam-6.56*reveal+.04,-4-1.42*(1-reveal)-6*slide);
  hinge.rotation.x=tilt;
  hinge.scale.set(1-.95*slide,reveal,lerp(.24,1,open)*(1-.89*flat)*(1-.86*S(0,.35,fold)));

  main.scale.x=cos(pleat);
  const count=offset>3.9?4:3;
  for(let i=0;i<5;i++){
    const m=wings[i], side=i<count?-d:d;
    const w=i<count?(8.7+offset)/count:(8.7-offset)/(5-count);
    m.position.set(side*(2.8+(i%count+.5)*w)*cos(pleat),0,-w*.5*sin(pleat));
    m.rotation.y=side*(i%2?-1:1)*pleat;
    m.scale.set(w/4,1,.32+.68*open);
  }
  for(let i=0;i<2;i++) {
    const s=i*2-1;
    doors[i].position.set(s*1.7*cos(pleat),1.58,.37);
    doors[i].scale.x=-s*cos(pleat);
    doors[i].rotation.y=s*(2.29*open+.17*sin(lean*12)*S(.85,.2,lean)+.83*flat);
  }
  const light=open*(1-S(.43,.88,b.up));
  mark.position.set(hole,.085,0); mark.material.opacity=.85*light;
  ray.position.set(hole,0,0); ray.material.opacity=.19*light;
  ray.scale.z=1-sin(tilt)*1.25;
  ray.scale.y=cos(tilt);
}

// Joint targets are filtered by the griffin's existing springs. Feet use
// road-space goals, with the original two-link elbow and ankle solver.
export function makeRace(f) {
  let pawJoint,pawZ;
  let butt,polish,recoil,rear,spread,crouch,pressed,shake,air,flap,yaw,clock,run,stride,skid,reach,sit,look,hook,twitch;
  const state={mode:'palace',phase:2,headY:3,length:1,t:1,face:1,pose(key,wings,legs) {
    key[0]=.66*rear-.41*crouch-.89*pressed+.12*flap+.15*run*sin(2*stride);
    key[1]=-.87*rear+.08*crouch-.14*reach;
    key[3]=-.56*rear+.18*run+.68*butt-.22*recoil;
    key[4]=-.16*state.face*butt;
    key[5]=.12*rear-.1*crouch;
    key[7]=.58*rear+.18*crouch+.38*pressed-.24*look;
    key[8]=.4*rear+.22*pressed;
    key[9]=-.39*rear-.38*look-.62*pressed+.32*shake;
    key[10]=.48*shake-.36*state.face*look+.43*polish;
    key[11]=key[12]=0;
    key[15]=.11+.33*air+.9*pressed;
    key[16]=.54*pressed+.2*flap+.21*run*sin(stride);
    key[17]=-.62+.58*pressed;
    key[18]=-.84+.6*pressed+.73*twitch;
    key[19]=shake*.45-.75*butt*state.face;
    key[165]=rear;
    key[157]=max(rear,reach);
    for(const l of legs) {
      const i=l.i, near=l.s===key[23], a=stride+2*PI*l.offset;
      const row=sin(clock*23+l.s*1.5);
      // A planted foot travels backwards as the shoulder moves on.
      const step=-.49*run*cos(a);
      key[i]=(l.front?.86*rear+1.38*reach+pressed+skid*(.41+.79*row):-.72*air-.73*pressed+.4*skid)+step;
      key[i+1]=(l.front?2.54*rear+skid*(.3+1.15*row)+1.87*reach+sit*.59*row:.06*rear)+air*(.72+l.s*.21)+.76*run*max(0,sin(a));
      key[i+2]=l.front?.45*rear-.54*pressed-.4*crouch-.6*reach-.34*skid:.38*pressed-.2*crouch;
      key[i+3]=l.front?.65*rear+.33*air-.62*reach:.62*air;
      key[i+4]=.48*rear+.53*reach;
      if(l.front&&near) key[i+1]+=.45*pressed*(1+twitch);
    }
    for(const w of wings){
      const i=w.b, front=w.s===key[23];
      const arm=lerp(1.23,front?.39:-.29,spread),elbow=lerp(.093,front?.34:-.41,spread);
      const wrist=lerp(.821,front?.01:-1.32,spread);
      key[i]=1.49-.71*spread+.39*flap;
      key[i+1]=arm;
      key[i+2]=.44*rear+.46*spread+.23*run;
      key[i+3]=elbow-arm; key[i+4]=wrist-elbow;
      key[i+6]=1-spread;
      for(let j=0;j<12;j++) {
        const a=i+10+j*3;
        key[a]=key[a]*(1-spread)+.11*spread*sin(clock*17-j*.64);
        key[a+1]*=1-spread; key[a+2]*=1-spread;
      }
    }
  }};

  function restorePaw() {
    if(!pawJoint) return;
    pawJoint.scale.setScalar(1);
    pawJoint.position.z=pawZ;
    pawJoint=null;
  }
  function race(g,b,dt,now,fresh) {
    const k=1-b.t/b.long, mode=b.mode, d=-b.side;
    const tear=mode==='s-tear'?k:1, racing=mode==='s-race';
    const lean=racing?k:tear<1?0:1, fall=mode==='s-fall'?k:b.up===1?1:0;
    const last=mode==='s-last', hurt=mode==='s-hurt'||last;
    const rise=mode==='s-rise'?k:0, smug=mode==='s-smug';
    const tilt=b.up*PI/2+.011*sin(lean*43)*sin(PI*lean)+.11*pulse(tear,.53,.74,1);
    setPage(f,b,tear,lean,smug?S(.7,1,k):rise,tilt);
    const age=hurt||smug?b.long-b.t:10;
    clock=now;
    const shove=racing?b.shoved:0;
    skid=pulse(shove,0,.31,.422);
    recoil=skid*(b.push||-d)*d;
    hook=S(.06,.29,tear)*S(.72,.49,tear);
    const distance=abs(X(b.x-b.page.hole));
    const narrow=S(3.2,1.5,distance)*S(.76,1,tear);
    const thin=narrow*(b.inside?1:1-S(0,.35,fall));
    butt=racing?pulse(distance,1.35,2.1,3.15)*(1-skid):0;
    sit=thin*S(2.15,1.45,distance);
    polish=smug?sin(k*11)*sin(PI*k):0;
    pressed=b.inside?0:S(.8,.997,fall)*(1-S(.31,.6,rise));
    reach=b.inside?0:pulse(fall,0,.42,1);
    run=S(.78,1,tear)*(1-S(0,.3,fall))*(1-skid)*(1-sit);
    stride=now*(b.round?15.7:14);
    twitch=sin(now*26)*pressed;
    look=pulse(tear,.61,.8,.93)+.87*pulse(lean,.67,.85,.98)+skid+.21*polish;
    rear=max(hook,1.04*skid,.84*sit);
    air=.6*pulse(tear,.07,.29,.45)+reach;
    spread=max(.91*pulse(tear,.02,.28,.76),skid,.73*reach,.85*pulse(rise,.3,.64,1));
    crouch=pulse(tear,0,.1,.23)+.65*run+.23*butt;
    shake=sin(rise*38)*pulse(rise,.41,.69,1);
    flap=(.55*sin(now*11)+.16*sin(now*20))*spread;
    const target=d*(1.36-1.13*hook-.32*skid-1.32*thin+.15*pressed-.83*butt+.21*polish);
    if(fresh) yaw=target;
    yaw=lerp(yaw,target,1-Math.exp(-dt*17));
    const jump=S(.08,.31,tear)*S(.87,.53,tear);
    const y=3.92*jump+1.1*pulse(tear,.31,.47,.61)+1.46*reach+1.48*pulse(rise,.16,.51,.86);
    const x=lerp(X(b.x),X(b.page.x)-d*7.91,hook)+d*(.79*reach+.28*recoil);
    const z=-.21-4.39*jump+.56*pressed;
    g.root.position.set(x,y,z); g.root.rotation.set(0,yaw,0);
    g.root.scale.set(1-.3*thin,1-.64*pressed+.27*pulse(rise,.52,.65,.82),1+.08*pressed);
    g.rig.position.z=-.8;
    state.face=d;
    restorePaw();
    if(fresh) g.motion.reset(state);
    else g.motion.update(dt,state);
    g.J.jaw.rotation.x=0;
    // Rotate the forearms inward in the window. One claw buffs the other.
    g.J.foreL1.rotation.z-=.46*sit;
    g.J.foreR1.rotation.z+=.46*sit;
    g.J.foreL4.rotation.y+=sit*(.54+.4*polish);
    g.J.foreR4.rotation.y-=sit*(.54-.4*polish);
    g.J.head.scale.set(1+.28*pressed,1+.89*pressed,1+.17*pressed);
    // One forefoot escapes the edge and drums against the ground.
    const paw=d<0?g.J.foreL4:g.J.foreR4;
    pawJoint=paw; pawZ=paw.position.z;
    paw.scale.multiplyScalar(1+.85*pressed);
    paw.position.z+=1.02*pressed;
    paw.rotation.x-=pressed*(.44+.33*twitch);
    g.J.tail1.scale.setScalar(1+.36*pressed);
    g.J.tail1.rotation.x+=pressed*(.16*twitch+.16*sin(now*13));
    g.J.tail3.rotation.x+=pressed*.42*sin(now*14);
    g.J.tail4.rotation.x+=pressed*.37*sin(now*22);
    // Spare the tail from the press, leaving it bent up like a bookmark.
    const tail=g.J.tail1;
    tail.matrixAutoUpdate=pressed===0;
    tail.updateMatrix();
    if(pressed) {
      const m=tail.matrix.elements, lift=1+pressed*(last?3.5:2.05);
      m[1]*=lift; m[5]*=lift; m[9]*=lift;
    }
    g.root.updateMatrixWorld(true);
    const size=S(.84,1,tear)*(1-S(0,.38,fall));
    f.bib.visible=size>0;
    f.bib.material.color.setScalar(1.13+2.6*S(.28,.42,shove));
    f.bib.position.set(x+d*(.53-.53*thin-.53*skid),y+1.86+.84*skid+.09*run*sin(stride*2)+.47*sit,-.46);
    f.bib.scale.set(size*(.98-.19*thin),size,.22*size);
    f.bib.rotation.set(.08*skid,.12*d,d*(.08*run-.32*skid));
    f.crimp.visible=pressed>0;
    f.crimp.position.set(X(b.x)-d*.84,.07,-.32);
    f.crimp.scale.set(d*pressed*.76,pressed*(1.28+.058*twitch),pressed*.66);
    scatter(f,b,tear,age,shove);
  }
  race.restore=restorePaw;
  return race;
}

function scatter({scraps,chip},b,tear,age,shove) {
  const rip=tear<1, cx=X(b.page.x);
  scraps.visible=rip?tear>.32:age<.94||shove>0;
  if(!scraps.visible) return;
  for(let i=0;i<scraps.count;i++) {
    const seed=rnd(i,4);
    const t=rip?(tear-.32-.26*rnd(i,2))/.33:shove?1-shove/.42:(age-.043*rnd(i,2))/(.33+.52*seed);
    const size=(.07+.33*rnd(i,5))*(t<=0||t>=1||shove&&i>17?0:S(1,.49,t));
    if(rip) chip.position.set(cx+7.5*b.side*(1-S(.32,.54,tear))+(rnd(i,6)-.5)*23*S(.3,.55,tear),6.45+seed+8*t*(.69-t),-4.1+t*1.6);
    else if(shove) chip.position.set(X(b.x)+b.push*(seed*4*t-1.3),2+seed+10*t*(.82-t),.9);
    else chip.position.set(cx+22*(rnd(i,6)-.5),.12+(3+seed*9)*t*(1-t),3*sin(i));
    chip.rotation.set(i+t*6,i*5-t*11,t*8);
    chip.scale.set(size,shove?size*2.7:size*1.52,size);
    chip.updateMatrix();
    scraps.setMatrixAt(i,chip.matrix);
  }
  scraps.instanceMatrix.needsUpdate=true;
}
