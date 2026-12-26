// Level 5: how the elite moves, and what one sees of its big attack. By Astra. ATTACKS: rules/elite-attacks.js. Loaded by view/elite.js
import {RED, RED_L} from './elite.js';
const rule=ATTACKS['05'];
// The rule exposes a flight interval through ball(), including its first
// instant. Find the opening boundary once, without a second firing schedule.
export function launches(rule) {
  return [0,1,2].map(i=>{
    let lo=0, hi=rule.time;
    for(let n=0;n<54;n++) {
      const t=(lo+hi)*.5;
      if(rule.ball(i,t)) hi=t; else lo=t;
    }
    return hi;
  });
}
const fire=launches(rule);
export const size = {hw: 17, h: 68, aim: 36}, stride = 1.32;
export const hits = {strike: .7, special: fire[0], drop: .9};
export const clips = {arrive: {time: 1.8}, idle: {time: 4, loop: true}, walk: {loop: true, stride, speed: 1.9, time: 1}, strike: {time: 1.2, blend: .1}, special: {time: rule.time, blend: .1}, hurt: {time: .35, blend: .05}, dazed: {time: 2.4, loop: true}, fall: {time: 1.5, blend: .08}};
export function pose(J, clip, t, s, H) {
  const {sin, cos, PI} = Math, {ramp,step,limb} = H;
  const r = (a,b) => ramp(t,a,b);
  const arc = (a,b,c,d) => r(a,b)*(1-r(c,d));
  // Absolute pitch for each link keeps the oyster level and the claw aimed.
  let height=0, push=0, lean=0, chin=0, coat=0, fan=0, stream=0, split=0;
  let arm=0, fist=0, pinch=0, port=.24, reach=.08, dish=0, open=0, load=.001;
  let roll=0, yaw=0, guard=1, spread=0, sway=0, out=.16;
  const cycle=(s.run||0)/stride, phase=cycle*2*PI;
  if (clip==='idle') {
    height=.043*arc(0,.84,.9,1.8);
    pinch=-.29*arc(2,2.16,2.25,2.66);
    stream=.076*arc(2.69,3.2,3.24,3.94);
    split=.051*arc(2.84,3.45,3.46,4);
  }
  if (clip==='walk') {
    height=-.052+.046*cos(2*phase-PI);
    sway=.066*sin(phase);
    lean=.07+.039*sin(phase*2);
    arm=.126*cos(phase);
    fist=.08+.082*sin(phase-.6);
    out=.26;
    port=.24-.14*cos(phase);
    reach=.08+.06*sin(phase);
    fan=.13*sin(2*phase-1.5);
    coat=.046*sin(phase*2-.55);
    stream=.064*sin(2*phase-2);
    split=.053*cos(phase);
  }
  if (clip==='arrive') {
    const bow=1-r(.16,.65), hail=arc(.27,.79,1.02,1.77), stamp=arc(.35,.52,.52,.7);
    height=-.205*bow+.059*hail-.07*stamp;
    push=-.16*(1-r(0,.47));
    lean=.46*bow-.18*hail;
    chin=.62*bow-.232*hail;
    arm=.41*bow-.98*hail;
    fist=.295*bow+.16*hail;
    pinch=.295*arc(.37,.72,.95,1.09);
    port=.24+.08*bow+.3*hail;
    reach=.08+.24*bow-.81*hail;
    stream=.19*(1-r(.3,.72))-.21*arc(.7,1.02,1.14,1.8);
    fan=.55*arc(.12,.67,.91,1.52);
  }
  if (clip==='strike') {
    const wind=arc(.025,.485,.553,.7), slam=arc(.553,.7,.805,1.2);
    const snap=arc(.60,.7,.8,1.14), jolt=arc(.7,.74,.74,.84);
    height=.054*wind-.048*slam-.027*jolt;
    push=-.048*wind+.125*slam;
    lean=-.31*wind+.39*slam+.062*jolt;
    chin=-.23*wind+.245*slam+.136*arc(.71,.81,.81,1.15);
    out=.16*(1-wind-slam);
    arm=-1.49*wind+.235*slam-.052*jolt;
    fist=-.23*arc(.135,.5,.602,.7)+.634*snap-.057*jolt;
    pinch=.11*arc(.12,.46,.54,.665);
    port=.24+.25*wind+.59*slam;
    reach=.08+.43*wind+.23*slam;
    stream=-.25*arc(.22,.55,.62,.795)+.28*arc(.735,.851,.87,1.2);
    coat=.15*arc(.6,.76,.76,1.15);
    fan=.29*arc(.69,.85,.85,1.2);
  }
  if (clip==='special') {
    const last=fire[2], end=rule.time;
    const set=arc(.06,.68,last+.04,end-.28), ready=arc(.4,.91,last+.03,end-.32);
    const order=arc(.1,.66,last-.03,last+.21);
    const salute=arc(last+.195,last+.39,last+.46,end-.035);
    const spent=arc(last+.42,last+.613,last+.64,end);
    let kick=0, whip=0, snap=0, drawBack=0;
    for (let i=0;i<fire.length;i++) {
      const f=fire[i], force=i===2?1.32:1;
      kick+=force*arc(f,f+.043,f+.065,f+.224);
      snap+=arc(f-.062,f,f+.012,f+.075);
      whip+=force*arc(f+.041,f+.114,f+.12,f+.255);
      drawBack+=arc(f-.105,f,f+.005,f+.09);
    }
    height=.053*set-.132*kick-.164*spent;
    push=.024*set-.178*kick;
    lean=-.098*set-.142*kick+.052*snap+.32*spent;
    chin=-.13*set+.21*ready-.27*kick+.09*whip-.12*salute+.52*spent;
    out+=.405*arc(.04,.31,last+.23,end-.31);
    const tuck=arc(.11,.41,last+.23,end-.328);
    J.arm.position.y-=.388*tuck+.024*order;
    J.mantle.position.y+=.077*order;
    J.arm.position.z-=.18*tuck;
    J.arm.position.x+=.105*tuck;
    J.port.position.x-=.115*tuck;
    J.reach.position.x-=.11*tuck;
    arm=2.102*order-.135*kick-.446*salute+.19*spent;
    fist=-1.18*order-.135*kick+.32*arc(last+.03,last+.2,last+.25,last+.39)-.29*salute+.22*spent;
    pinch=-.22*order+.12*whip-.22*salute;
    port=.24-.96*set+.11*kick+.415*drawBack;
    reach=.08-.765*set+.445*ready-.14*kick-.414*drawBack;
    dish=.57*ready-.18*arc(.13,.5,.5,.875)-.13*kick+.08*whip;
    open=1.83*arc(.285,.682,last+.068,last+.365)+.19*kick;
    // Feed the top pearl into the hinge first, then the front and back ones.
    const feed0=r(fire[0]-.064,fire[0]), feed1=r(fire[1]-.064,fire[1]);
    const feed2=r(last-.064,last);
    J.top.position.z-=.30*feed0*set;
    J.top.position.y-=.245*feed0*set;
    J.front.position.z-=.37*feed1*set;
    J.front.position.y+=.10*feed1*set;
    J.top.scale.setScalar(1-.999*feed0*(1-r(last+.1,end)));
    J.front.scale.setScalar(1-.999*feed1*(1-r(last+.1,end)));
    const charge=arc(.448,.782,last-.043,last);
    load=.001+.97*charge;
    J.pearls.position.y-=.271*(1-charge)*set-.09*feed2*set;
    J.pearls.position.z-=.185*feed2*set;
    stream=.21*arc(.18,.58,.64,.98)-.225*whip+.19*spent;
    fan=.29*set+.255*whip-.13*spent;
    guard=1-arc(0,.325,end-.35,end);
  }
  if (clip==='hurt') {
    const shock=arc(0,.073,.085,.35);
    push=-.16*shock; height=-.076*shock; lean=-.27*shock;
    chin=-.36*arc(.015,.102,.102,.337);
    arm=.28*shock; fist=.19*shock; pinch=.26*shock;
    stream=.105*arc(.038,.133,.133,.35);
  }
  if (clip==='dazed') {
    const a=2*PI*t/2.4;
    height=-.155+.046*sin(2*a);
    lean=.52+.135*sin(a); chin=.9+.26*sin(2*a-.7);
    sway=.1*cos(a);
    out=.58;
    arm=1.38+.099*cos(a); fist=.48+.056*sin(a); pinch=.55;
    port=-.49+.12*sin(a); reach=.72+.07*cos(a);
    dish=.48; open=.66+.25*sin(3*a);
    stream=.15+.22*sin(2*a-.91); split=.1*cos(a);
    coat=.18+.115*sin(a); fan=.61+.27*sin(2*a);
  }
  if (clip==='fall') {
    // Brace, buckle and hit the floor. The shell follows the shoulders,
    // then the heavy wrist strikes on its own delayed beat.
    const rear=arc(0,.27,.39,.62), buckle=r(.39,.75), flat=r(.45,.755);
    const rebound=arc(.755,.824,.824,.921), settle=r(.60,.91);
    height=.042*rear-.526*buckle+.063*rebound;
    lean=-.27*rear+1.53*flat-.13*rebound;
    chin=-.41*rear+.686*flat-.21*rebound;
    push=-.07*rear-.185*flat+.044*rebound;
    spread=.482*buckle;
    // Fold the lower plate under the shell as the legs spread.
    J.waist.rotation.x=.74*flat;
    J.waist.scale.y=1-.50*flat;
    J.chest.position.y+=.005*flat;
    J.chest.scale.z=1-.21*flat;
    J.mantle.rotation.x=-1.38*settle+.085*arc(.91,.995,.995,1.10);
    J.mantle.position.y-=.445*settle;
    J.mantle.position.z-=.46*settle;
    out+=.68*r(.31,.595)+.27*arc(.36,.525,.664,.817);
    const swing=r(.31,.688), land=r(.768,.944), clack=arc(.944,.999,.999,1.091);
    arm=.28*rear+2.99*swing-.841*land+.068*clack;
    fist=.09*rear-.39*swing+.68*land-.097*clack;
    roll=1.17*r(.52,.948);
    yaw=1.05*r(.5,.905);
    pinch=.18*swing-.25*land;
    port=.24-1.08*flat; reach=.08+.33*flat; dish=.12*flat;
    coat=.128*buckle;
    J.coat.scale.y=1-.24*buckle;
    fan=.34*arc(.38,.614,.614,.806)-.735*r(.61,.835)+.147*arc(.835,.907,.907,1.03);
    J.fan.scale.y=1-.47*flat;
    stream=.095*rear+.37*arc(.54,.77,.77,1.04)-.047*settle;
  }
  // Low guard belongs to idle and walk, including the blends into them.
  if (clip==='arrive') guard=r(1.15,1.8);
  if (clip==='strike') guard=1-arc(0,.27,.895,1.2);
  if (clip==='hurt') guard=1-arc(0,.075,.09,.35);
  if (clip==='dazed') guard=0;
  if (clip==='fall') guard=1-r(0,.225);
  // Keep the closed oyster out of the pincer opening.
  port+=.728*guard;
  reach+=.083*guard;
  J.port.position.x-=.153*guard;
  arm+=.187*guard;
  fist+=.063*guard;
  out+=.06*guard;
  J.base.position.y+=height;
  J.base.position.x+=sway;
  J.base.position.z+=push;
  J.chest.rotation.x=lean;
  J.head.rotation.x=chin-lean;
  J.arm.rotation.x=arm-lean;
  J.arm.rotation.z=out;
  J.port.rotation.x=port-lean;
  if (clip==='dazed') {
    // Telescope the hem above the front legs and ease the pitch of the
    // breastplates. Undo that change at each child to keep the original pose.
    J.waist.position.y+=.10;
    J.waist.scale.y=.82;
    J.waist.scale.z=.91;
    const lift=.045, forward=.11, bend=.16, angle=lean-bend;
    J.chest.position.y+=lift;
    J.chest.position.z+=forward;
    J.chest.rotation.x=angle;
    for (const joint of [J.head,J.mantle,J.arm,J.port]) {
      const {y,z}=joint.position;
      joint.position.y=y*cos(bend)-z*sin(bend)-lift*cos(angle)-forward*sin(angle);
      joint.position.z=z*cos(bend)+y*sin(bend)+lift*sin(angle)-forward*cos(angle);
      joint.rotation.x+=bend;
    }
  }
  // Undo the shoulder's outward roll in the wrist itself. Compose
  // Rz(-out) Rx(pitch) Ry(yaw) Rz(roll) in the rig's XYZ order.
  const pitch=fist-arm, u=sin(out), v=cos(out), a=cos(yaw), b=sin(yaw);
  const c=cos(pitch), d=sin(pitch);
  J.fist.rotation.x=Math.atan2(u*b+v*d*a,c*a);
  J.fist.rotation.y=Math.asin(v*b-u*d*a);
  J.fist.rotation.z=roll-Math.atan2(u*c,v*a+u*d*b);
  J.thumb.rotation.x=-pinch;
  J.reach.rotation.x=reach-port;
  J.dish.rotation.x=dish-reach;
  J.lid.rotation.x=-open;
  J.pearls.scale.setScalar(load);
  J.coat.rotation.x=coat;
  J.fan.rotation.x=fan;
  J.whiskL.rotation.x=stream+split-chin;
  J.whiskR.rotation.x=stream-split-chin;
  for (const [k,d] of [['bow',1],['aft',-1]]) for (const [side,x] of [['L',1],['R',-1]]) {
    let y=0, z=0;
    if (clip==='walk') {
      const foot=step(cycle+(x*d<0 ? .5 : 0),.59,stride);
      z=foot.z; y=.187*foot.y;
    }
    if (clip==='arrive') {
      const u=x*d>0?r(.02,.44):r(.44,.81);
      y=.18*sin(PI*u); z=-.38*(1-u);
    }
    if (clip==='fall') z=d*.298*r(.414,.772)-.16*r(.45,.755);
    const sole=[x*.68,0,.69*d];
    limb(k+side,k+'Knee'+side,sole,[x*(.68+spread),y,.69*d+z],{foot:k+'Toe'+side});
  }
}

/* ---------- its big attack ---------- */
export const effect = (() => {
function effect(T, kit) {
  const {rule, ramp, clamp, rand}=kit;
  const {cos,sin,PI,min,max,abs}=Math;
  const root=new T.Group(), fire=launches(rule), shots=fire.map(()=>kit.copy());
  for(const shot of shots) root.add(shot.root);
  const start=rule.ball(0,fire[0]);
  const muzzleLife=.217, sprayLife=.30, burstLife=.393;
  const burns=[.392,.177,.177];
  const blue=new T.Color('#1681c1'), foam=new T.Color('#fffbed');
  const sea=new T.Color('#38deed'), frost=new T.Color('#a5ffff');
  const red=new T.Color(RED), light=new T.Color(RED_L);
  const pink=new T.Color('#ff97e4');

  // Three samples determine the parabola of each hop. Only the decorative
  // tail uses these coefficients. Its tip stops at the last bounce.
  const paths=[];
  for(let k=0;k<rule.hops;k++) {
    const y0=rule.ball(0,fire[0]+k*rule.beat).y;
    const mid=rule.ball(0,fire[0]+(k+.5)*rule.beat).y;
    paths.push({y0,bend:4*(mid-y0*.5)});
  }
  // Shared triangle stream for the cut edges of the wakes and splashes.
  const xyz=new T.BufferAttribute(new Float32Array(640*9),3);
  const rgb=new T.BufferAttribute(new Float32Array(640*9),3);
  const geo=new T.BufferGeometry(), mat=kit.paint('#fff');
  geo.setAttribute('position',xyz);
  geo.setAttribute('color',rgb);
  mat.vertexColors=true;
  const water=new T.Mesh(geo,mat);
  water.frustumCulled=false;
  root.add(water);
  let count=0;
  function pt(x,y,z,c) {
    xyz.setXYZ(count,x,y,z);
    rgb.setXYZ(count++,c.r,c.g,c.b);
  }
  function quad(x,y,z,Y,Z,v,w,V,W,c,d=c) {
    pt(x,y,z,c); pt(x,Y,Z,d); pt(x,v,w,c);
    pt(x,Y,Z,d); pt(x,V,W,d); pt(x,v,w,c);
  }

  // A red bow on the leading surface. The narrow wake follows the
  // curve of the current bounce, ending at the last contact.
  function pearl(i,t,s,b) {
    const age=t-fire[i], u=age/rule.beat;
    const k=min(rule.hops-1,Math.floor(u+1e-10)), dt=max(0,age-k*rule.beat);
    const compression=(k?1-ramp(dt,0,.073):0)+ramp(dt,rule.beat-.031,rule.beat);
    const sy=1-.23*compression, sz=1+.066*compression;
    const y=s.ground(b.z)+b.y+.45*sy;
    const x=-.16-.61*(1-ramp(age,0,.145));
    const obj=shots[i].root;
    obj.position.set(x,y,b.z);
    obj.scale.set(1,sy,sz);
    obj.rotation.x=.12*sin(PI*2*u+i)*(1-compression);
    let py,pz,qy,qz;
    for(let n=0;n<=18;n++){
      const a=(n/9-1)*1.99, outer=.493, inner=outer-.118*cos(a*.79);
      const h=sy*sin(a)*(1-.09*compression), w=cos(a);
      const Y=y+h*outer, Z=b.z+w*outer, v=y+h*inner, W=b.z+w*inner;
      if(n) quad(x+.274,py,pz,qy,qz,Y,Z,v,W,red,abs(a)<.46?light:red);
      py=Y;pz=Z;qy=v;qz=W;
    }
    const length=min(dt,.169), path=paths[k];
    for(let n=0;n<=9;n++) {
      const f=n/9, p=(dt-length*f)/rule.beat, z=b.z-rule.hop*length*f/rule.beat;
      const mid=s.ground(z)+(1-p)*(path.y0+p*path.bend)+.45;
      const r=.37*(1-f)**1.22;
      if(n) quad(x-.32,py,pz,qy,qz,mid-r,z,mid+r,z,sea,pink);
      py=mid-r;pz=z;qy=mid+r;qz=z;
    }
  }

  // The foam at the muzzle opens in flutes, like the Admiral's shell.
  function report(age,ground) {
    const f=age/muzzleLife;
    const radius=.31+.60*(1-(1-f)**3);
    const z=start.z+.484+f*.42, y=ground+start.y+.45+.212*f;
    let py,pz,qy,qz;
    for(let j=0;j<=32;j++) {
      const a=PI*j/16, h=sin(a), w=cos(a);
      const depth=-.22;
      const r=radius*(1+.087*cos(8*a+.6));
      const d=min(.78*r,(.363+.124*cos(5*a))*(1-f));
      const Y=y+h*r,Z=z+w*.48*r-h*.24*r;
      const v=y+h*(r-d),W=z+(w*.48-h*.24)*(r-d);
      if(j%4===2)bubble(-.19,Y+.13*h*f,Z+.21*f*(w+.15),(.104+.025*w)*(1-f));
      if(j)quad(depth,py,pz,qy,qz,Y,Z,v,W,foam,sea);
      py=Y;pz=Z;qy=v;qz=W;
    }
  }

  // A bubble is a thin blue cup with a glint across one shoulder.
  const shell=new T.BufferGeometry(), shapes=[], colors=[];
  function corner(i,r,c) {
    const a=PI*i/4;
    shapes.push(0,sin(a)*r,cos(a)*r);
    colors.push(c.r,c.g,c.b);
  }
  for(let i=0;i<8;i++){
    const c=i<3?foam:i===4?frost:sea, r=i<3 ? .50:.79;
    corner(i,1,c);corner(i+1,1,c);corner(i,r,c);
    corner(i,r,c);corner(i+1,r,c);corner(i+1,1,c);
  }
  shell.setAttribute('position',new T.Float32BufferAttribute(shapes,3));
  shell.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const drops=kit.many(shell,mat,42);
  root.add(drops);
  const position=[0,0,0], dims=[1,1,1], drop={size:dims,turn:[0,0,0]};
  function bubble(x,y,z,r,stretch=1) {
    position[0]=x;position[1]=y;position[2]=z;
    dims[1]=stretch*r;dims[2]=r;
    drops.put(position,drop);
  }

  // Each finger of the crown curls over like a little breaking wave.
  function crest(z,y,side,width,height,thick,f) {
    let py,pz,qy,qz;
    for(let n=0;n<=7;n++) {
      const u=n/7, bend=1.94*u, r=thick*(1-u)**.62;
      const h=y+height*sin(bend), w=z+side*width*(.32*u+.68*(1-cos(bend)));
      const Y=h+r*u, Z=w-side*r*(1-u);
      if(n)quad(-.29,py,pz,qy,qz,h,w,Y,Z,n<4?blue:sea,n<3?sea:foam);
      py=h;pz=w;qy=Y;qz=Z;
    }
    const tip=thick*.265*(1-f);
    bubble(-.24,py,pz,tip);
  }
  function crown(z,ground,age,burst,seed) {
    const f=age/(burst ? burstLife:sprayLife), lift=(.18+.82*ramp(f,0,.24))*(1-ramp(f,.27,1));
    const size=burst?1.52:1;
    const w=size*(.18+.78*(1-(1-f)**2)), h=size*lift, y=ground+.014;
    for(let side=-1;side<=1;side+=2) {
      crest(z+side*w*.17,y,side,w*.72,h*(.78+.12*side),h*.46,f);
      crest(z+side*w*.11,y,side,w*.26,h*(.42-.08*side),h*.32,f);
      crest(z+side*w*.38,y,side,w*.82,h*.23,h*.22,f);
      quad(-.267,y,z,y+.174*h,z,y,z+side*w*1.41,y+.004,z+side*w*1.41,sea,foam);
    }
    // The last pearl breaks apart in two iridescent shell-shaped arcs.
    if(burst && f<.67) {
      const u=f/.67, radius=.38+.85*u, cy=y+.405+.49*u;
      for(let side=-1;side<=1;side+=2) {
        let py,pz,qy,qz;
        for(let n=0;n<=10;n++){
          const a=(n/10-.45)*2.1, d=.263*(1-u)*sin(PI*n/10);
          const Y=cy+radius*sin(a), Z=z+side*radius*cos(a);
          const v=Y-d*sin(a), W=Z-side*d*cos(a);
          if(n)quad(-.09,py,pz,qy,qz,Y,Z,v,W,foam,pink);
          py=Y;pz=Z;qy=v;qz=W;
        }
      }
    }
    const count=burst?10:4;
    for(let j=0;j<count;j++){
      const side=j%2?1:-1, speed=.49+rand(seed,j)*.91;
      const r=(.044+.104*rand(j,seed))*size*(1-ramp(f,.36,1));
      const up=(.26+3.32*f*(1-f))*(1.67-.65*speed)*size;
      bubble(-.13,y+up,z+side*speed*w,r,1.31-.53*f);
    }
  }

  // A glint on the next round in the open oyster.
  const rear=[-.86,1.63,1.085];
  function glint(i,t,now) {
    const f=clamp((fire[i]-t)/burns[i]), r=sin(PI*f)*.28;
    const p=i===2?now.point('pearls',rear):now.at(i?'front':'top');
    const x=p[0]+.31,y=p[1]+.063,z=p[2]+.087;
    for(let j=0;j<4;j++) {
      const a=j*PI*.5+.46*f;
      pt(x,y+r*sin(a),z+r*cos(a),frost);
      pt(x,y+r*.24*sin(a+PI*.5),z+r*.24*cos(a+PI*.5),foam);
      pt(x,y-r*.24*sin(a+PI*.5),z-r*.24*cos(a+PI*.5),foam);
    }
  }
  function draw(t,s,now) {
    root.visible=t>=0 && t<rule.until+.3;
    count=0;
    drops.start();
    for(let i=0;i<shots.length;i++) {
      const b=root.visible ? rule.ball(i,t):null, age=t-fire[i];
      shots[i].root.visible=!!b;
      if(age<0 && age>-burns[i]) glint(i,t,now);
      if(b) pearl(i,t,s,b);
      if(age>=0 && age<muzzleLife) report(age,s.ground(start.z));
      for(let k=1;k<=rule.hops;k++) {
        const d=t-(fire[i]+rule.beat*k), burst=k===rule.hops;
        if(d<0 || d>=(burst ? burstLife:sprayLife))continue;
        const z=start.z+k*rule.hop;
        crown(z,s.ground(z),d,burst,k*7+i);
      }
    }
    drops.end();
    geo.setDrawRange(0,count);
    xyz.needsUpdate=rgb.needsUpdate=true;
    water.visible=count>0;
  }
  return {root,draw};
}
return effect;
})();
