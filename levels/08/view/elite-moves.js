// Level 8: how the elite moves, and what one sees of its big attack. By Astra. ATTACKS: rules/elite-attacks.js. Loaded by view/elite.js
import {RED, RED_L} from './elite.js';
const fin=ATTACKS['08'];
export const size = {hw: 38, h: 67, aim: 32}, stride = 1.65;
export const hits = {strike: .7, special: fin.up, drop: .9};
export const clips = {
  arrive: {time: 1.8},
  idle: {time: 4, loop: true},
  walk: {loop: true, stride, speed: 1.9, time: stride/1.9},
  strike: {time: 1.2, blend: .1},
  special: {time: fin.time, blend: .1},
  hurt: {time: .35, blend: .05},
  dazed: {time: 2.4, loop: true},
  fall: {time: 1.5, blend: .08}
};
const {sin, cos, PI} = Math, tau = 2*PI;
export function pose(J, clip, t, s, H) {
  const {step, limb, ramp} = H;
  const r = (a,b) => ramp(t,a,b);
  const pulse = (a,b,c,d) => r(a,b)*(1-r(c,d));
  let sink=0, slide=0, sway=0, pitch=0, roll=0;
  let nod=0, turn=.084, tilt=0, bite=0, fold=0;
  let tail=0, lash=0, flip=0, rudder=0, drag=0, clank=0, spread=0;
  let rear=0, fall=0, stamp=0, swim=0, narrow=0, phase=0;
  if (clip==='idle') {
    const glance=pulse(.18,1.92,2.29,3.91);
    turn+=.702*glance;
    J.head.position.z+=.073*glance;
    tilt=.127*glance;
    nod=-.043*glance;
  }
  if (clip==='walk') {
    phase=s.run/stride;
    const a=phase*tau;
    sway=.085*sin(a);
    roll=-.049*sin(a-.25);
    sink=-.062-.058*cos(2*a-.7);
    pitch=.037*sin(2*a-.9);
    nod=-.049*sin(2*a-1.42);
    // Lag the shoulders and dwell at each end of the swing.
    const sweep=sin(a-.96);
    turn=.504*sweep*(1.17-.17*sweep*sweep);
    tilt=.098*sweep;
    tail=-.22*sin(a-.65);
    lash=-.23*sin(a-1.49);
    flip=.087*sin(2*a-1.76);
    drag=.197*sin(2*a-1.8);
    clank=.142*sin(2*a-2.44);
  }
  if (clip==='arrive') {
    const low=1-r(.15,.64), roar=pulse(.27,.75,1.12,1.63);
    rear=pulse(.27,.71,.99,1.33);
    stamp=pulse(0,.32,.32,.57);
    sink=-.345*low+.054*roar-.093*pulse(1.19,1.34,1.34,1.71);
    slide=-.23*low-.16*roar;
    pitch=.137*low-.32*roar;
    nod=.19*low-.22*roar+.085*pulse(1.15,1.36,1.36,1.69);
    turn+=.748*roar;
    J.head.position.z+=.163*roar;
    J.head.position.y+=.092*roar;
    bite=.59*pulse(.38,.76,1.04,1.32);
    tilt=.213*roar;
    fold=-.66*(1-r(.05,.46))-.427*roar;
    flip=.36*low-.28*pulse(.52,.92,1.16,1.68);
    drag=.79*low+.32*pulse(.38,.69,.69,1.15)-.45*pulse(.78,1.17,1.17,1.55);
    clank=.19*sin(12*t)*pulse(0,.42,1.36,1.8);
  }
  if (clip==='strike') {
    const lift=pulse(.055,.465,.576,.694), blow=pulse(.573,.7,.798,1.19);
    const shock=pulse(.696,.728,.729,.785)-.45*pulse(.74,.787,.79,.87);
    rear=1.44*lift;
    slide=-.261*lift+.255*blow;
    sink=-.107*pulse(0,.114,.114,.32)+.137*lift-.171*blow-.026*shock;
    pitch=-.437*lift+.188*blow;
    nod=-.395*lift+.412*blow-.063*shock;
    turn+=.225*lift-.292*blow;
    tilt=.198*lift-.602*blow;
    bite=.42*pulse(.12,.48,.56,.675);
    fold=-.35*lift+.18*pulse(.62,.752,.772,1.16);
    flip=.24*lift+.262*pulse(.675,.831,.84,1.2);
    tail=.43*lift-.33*blow;
    lash=.34*pulse(.26,.567,.63,.77)-.3*pulse(.74,.89,.9,1.2);
    drag=-.32*lift+.94*pulse(.53,.69,.73,.96)-.245*pulse(.83,.99,1.01,1.2);
    clank=.34*pulse(.6,.76,.76,.96)-.18*pulse(.895,1.06,1.06,1.2);
  }
  if (clip==='special') {
    // Smell the surface, then spear it. Keep the legs folded in the slipstream.
    const u=fin.up, sniff=pulse(.02,.34,.52,.685);
    const dive=pulse(.525,.757,.783,.998);
    const cut=pulse(.819,.998,u-.086,u-.011);
    const breach=pulse(u-.067,u+.04,u+.242,u+.589);
    const snap=pulse(u+.186,u+.245,u+.25,u+.359);
    const land=pulse(u+.593,u+.647,u+.659,u+.79);
    const shake=pulse(u+.728,u+.82,u+1.061,fin.time-.137);
    const droop=pulse(u+.769,u+.939,fin.time-.153,fin.time);
    const shiver=shake*sin(38*(t-u-.72));
    const scent=pulse(.16,.233,.233,.307)+pulse(.34,.411,.411,.515);
    swim=pulse(.605,.73,u+.39,u+.594);
    rear=1.27*sniff;
    sink=.093*sniff-.239*land+.068*pulse(u+.707,u+.782,u+.782,u+.838)-.171*droop;
    pitch=-.39*sniff+.973*dive-1.383*breach+.129*land;
    nod=-.192*sniff-.116*scent+.205*dive-.127*breach+.184*snap+.16*land+.26*droop;
    turn+=.275*sniff+.061*cut*sin(t*16)+.279*breach+.264*shiver;
    tilt=.083*sniff-.093*dive+.069*breach+.19*shiver-.134*droop;
    bite=.086*scent+.712*pulse(u-.079,u+.064,u+.177,u+.224)+.303*droop;
    narrow=.68*pulse(.126,.438,.68,.827)+.94*land+.56*droop;
    fold=-.242*sniff-.77*dive-.317*breach+.238*land;
    J.sail.position.y+=.287*cut;
    tail=.22*sniff+.205*cut*sin(15*t)+.221*breach;
    flip=-.21*sniff-.22*dive+.32*breach+.319*pulse(u+.489,u+.61,u+.64,u+.842);
    lash=.26*cut*sin(15*t-.82)+.196*shake*sin(38*(t-u-.834));
    rudder=.412*cut;
    drag=-.351*sniff+1.21*dive+1.372*cut-.172*breach+.927*land;
    clank=.32*dive-.383*breach+.276*land+.23*shake*sin(24*(t-u-.82));
  }
  if (clip==='hurt') {
    const recoil=pulse(0,.085,.089,.35);
    slide=-.17*recoil;
    sink=-.082*recoil;
    nod=-.257*recoil;
    tilt=.148*recoil;
    drag=-.43*pulse(.02,.135,.135,.35);
    flip=.25*pulse(.08,.171,.171,.35);
  }
  if (clip==='dazed') {
    const a=t/2.4*tau;
    sink=-.247+.049*cos(2*a);
    pitch=-.119;
    roll=.094*sin(a);
    sway=.098*sin(a);
    nod=.41+.092*sin(2*a-.5);
    tilt=.35+.253*sin(a-1.32);
    turn+=.346+.132*cos(a);
    bite=.445+.061*cos(2*a);
    fold=-.438+.154*sin(a-.9);
    flip=-.134+.147*sin(a-.8);
    drag=.42+.47*sin(2*a-.82);
    clank=.26*sin(2*a-1.63);
  }
  if (clip==='fall') {
    // One stumbling step, then the hammer gets ahead of the collapsing chest.
    const reel=pulse(0,.122,.138,.37), step=r(.083,.4);
    const buckle=r(.415,.688), slam=r(.669,.81);
    const bounce=pulse(.81,.903,.903,1.034);
    const settle=r(.871,1.031);
    const slap=r(.941,1.173), kick=pulse(1.173,1.242,1.242,1.361);
    fall=r(.417,.81);
    sink=.059*reel-.107*step-.183*buckle-.426*slam+.159*bounce;
    slide=-.108*reel+.201*step+.139*buckle-.066*bounce;
    roll=-.127*reel+.1*pulse(.14,.326,.334,.487);
    sway=-.125*reel+.119*pulse(.14,.344,.344,.53);
    pitch=-.089*reel+.287*buckle-.287*slam-.071*bounce;
    turn+=.319*reel+.105*buckle+.123*slam;
    tilt=.164*reel+.573*buckle-.169*slam-.108*bounce-.273*settle;
    nod=-.198*reel+.14*buckle+.035*slam-.032*bounce+.094*settle;
    bite=.359*pulse(0,.144,.358,.544);
    fold=-1.008*r(.58,.933)+.123*pulse(.933,1.046,1.046,1.247);
    // Tail whips up, rolls over and slaps the road after the torso lands.
    flip=.35*pulse(.33,.664,.664,.985)-.4*slap+.074*kick;
    rudder=1.598*r(.75,1.178);
    tail=.22*reel-.013*slap;
    lash=-.959*slap;
    drag=-.41*reel+1.431*r(.218,.689)-.439*r(.791,1.078);
    clank=.32*pulse(.557,.745,.745,.95)-.153*r(.932,1.118);
    spread=.53*fall;
  }

  J.body.position.x+=sway;
  J.body.position.y+=sink;
  J.body.position.z+=slide;
  J.body.rotation.x=pitch;
  J.body.rotation.z=roll;
  // Extend the neck into the turn while keeping its root in the shoulders.
  if (clip==='walk' || clip==='idle' || clip==='arrive') {
    J.head.position.z+=.201*(turn-.084)**2;
    J.head.position.y+=.042*(turn-.084)**2;
  }
  J.head.rotation.x=nod;
  J.head.rotation.y=turn;
  J.head.rotation.z=tilt;
  J.jaw.rotation.x=bite;
  const shut=clip==='fall'?r(.63,.739):narrow;
  J.eyeL.scale.y=J.eyeR.scale.y=1-.988*shut;
  J.eyeL.scale.z=J.eyeR.scale.z=1-.84*shut;
  J.sail.rotation.x=fold;
  J.sail.position.y+=.105*fold*fold+.102*fall;
  J.tail.rotation.x=flip;
  J.tail.rotation.y=tail;
  J.fork.rotation.y=lash;
  J.fork.rotation.z=rudder;
  J.chain.rotation.x=drag-pitch;
  J.chain.rotation.z=.194+spread*.67;
  J.anchor.rotation.x=clank;

  for (const front of [true,false]) for (const side of [1,-1]) {
    const e=side===1?'L':'R', x=side*(front ? .83:.66), z=front ? .73:-.82;
    let dz=0, y=0, toe=0;
    if (clip==='fall') {
      if (front) {
        const step=side===1 ? r(.059,.35) : 0;
        y=.287*sin(PI*step);
        toe=.36*sin(tau*step);
        dz=.479*step*(1-fall)+(side===1 ? .851 : .254)*fall;
      } else {
        dz=-.502*r(.647,.81);
      }
    }
    if (clip==='walk') {
      const foot=step(phase+(side===1 ? 0 : .5)+(front ? 0 : .41),.625,stride);
      dz+=foot.z;
      y=foot.y*.216;
      toe=foot.y*cos(PI*foot.t)*.394;
    }
    const stance=front && clip==='fall' ? .786*fall : spread;
    if (front) {
      y+=rear*(side===1 ? .454:.33);
      dz-=rear*.137;
      toe+=.429*rear;
      if(side===1){ y+=stamp*.227; dz-=stamp*.23; }
    }
    if (swim) {
      // Draw the paws aft in body space. Unfold them just before touchdown.
      const tucked=z-(front ? .652 : .717);
      const h=front ? -.86 : -.834;
      dz=H.mix(dz,h*sin(pitch)+tucked*cos(pitch)-z,swim);
      y=H.mix(y,1.48+h*cos(pitch)-tucked*sin(pitch),swim);
      toe=H.mix(toe,pitch+1.91,swim);
    }
    limb((front?'arm':'leg')+e,(front?'elbow':'knee')+e,[x,0,z],
      [x+side*stance,y,z+dz],{foot:(front?'paw':'foot')+e,pitch:toe,yaw:side*(front ? .82 : 2.46)*fall});
  }
  // The arc passes behind a player in the centre of the bite, then returns
  // to the walking plane as the paws touch down. The rule owns z and y.
  if (clip==='special') J.base.position.x-=1.62*pulse(fin.up-.21,fin.up-.03,fin.up+.32,fin.up+.6);
}

/* ---------- its big attack ---------- */
export const effect = (() => {
// Fin in the road. Everything is drawn in the frame of the initial dive.
function effect(T, kit) {
  const {rule, ramp, rand} = kit;
  const root = new T.Group();
  const {sin, cos, PI, pow, atan2} = Math, TAU=2*PI;
  const white='#f0ffff', mint='#82ffec', surf='#21cedf', blue='#167cc6', deep='#2958ae';
  const colors = new Map();
  for (const c of [white,mint,surf,blue,deep,RED,RED_L,'#c28662','#ffdea0']) colors.set(c,new T.Color(c));

  // Paired samples across a ribbon. Each ribbon can twist out of the picture plane.
  function batch(capacity,alpha) {
    const geo=new T.BufferGeometry(), material=kit.paint('#ffffff',{alpha});
    material.vertexColors=true;
    const pos=new T.BufferAttribute(new Float32Array(6*capacity),3);
    const rgb=new T.BufferAttribute(new Float32Array(6*capacity),3);
    const idx=new Uint16Array(6*capacity);
    geo.setAttribute('position',pos);
    geo.setAttribute('color',rgb);
    geo.setIndex(new T.BufferAttribute(idx,1));
    const mesh=new T.Mesh(geo,material);
    mesh.frustumCulled=false;
    root.add(mesh);
    let count=0, indices=0;
    function vertex(x,y,z,c) {
      const col=colors.get(c);
      pos.setXYZ(count,x,y,z);
      rgb.setXYZ(count++,col.r,col.g,col.b);
    }
    function pair(first,x,y,z,c,X,Y,Z,C) {
      if(!first){
        idx[indices++]=count-2; idx[indices++]=count-1; idx[indices++]=count;
        idx[indices++]=count; idx[indices++]=count-1; idx[indices++]=count+1;
      }
      vertex(x,y,z,c); vertex(X,Y,Z,C);
    }
    function start(){count=indices=0;}
    function end(){
      geo.setDrawRange(0,indices);
      mesh.visible=indices>0;
      pos.needsUpdate=rgb.needsUpdate=geo.index.needsUpdate=true;
    }
    return {start,pair,end};
  }
  const sea=batch(440,.84), froth=batch(700,1);
  let road;
  // The surf breaks in layers, with a white lip on the outer curl.
  function spout(z,sign,x,base,lean,h,w,curl){
    if(h<.006)return;
    const floor=road(z+sign*base)+.026;
    for(let layer=0;layer<2;layer++) for(let i=0;i<=12;i++){
      const u=i/12, v=1-u, tip=pow(u,5);
      const dz=base+lean*u+curl*tip;
      const y=floor+h*(u-.187*tip*tip);
      const span=w*(1.12-.56*sin(PI*u)+.31*pow(u,4))*Math.sqrt(v);
      const edge=dz+span*.43;
      const px=x+.17*sin(PI*u)+.03*layer;
      if(!layer) sea.pair(!i,px,y,z+sign*(edge-span),deep,px,y,z+sign*edge,surf);
      else froth.pair(!i,px,y,z+sign*(edge-span*.43),surf,px,y+h*.076*u*v*3,z+sign*(edge+span*.064),u>.43?white:mint);
    }
  }
  function crown(z,progress,radius,height) {
    if(progress<=0||progress>=.97)return;
    const lift=ramp(progress,0,.175)*(1-ramp(progress,.29,.97));
    const width=radius*(.54+.92*progress);
    for(let k=0;k<2;k++){
      const sign=k?1:-1;
      const h=lift*height*(k ? .95 : 1.04), w=radius*lift;
      spout(z,sign,-.92,width*.38,width*.43,h,w*.92,width*.48);
      spout(z,sign,-.57,width*.69,width*.8,h*.59,w*.79,width*.38);
      spout(z,sign,.27,width*.81,width*.38,h*.32,w*.61,width*.2);
    }
  }
  // Twin hooked fangs on the inside of the live bite. Keep the centre clear.
  function biteEdge(hit,t) {
    for(let sign=-1;sign<=1;sign+=2){
      const h=hit.y1-hit.y0;
      for(let layer=0;layer<3;layer++) for(let i=0;i<=16;i++){
        const u=i/16, v=1-u;
        const y=road(hit.z)+hit.y0+u*h;
        const edge=hit.r*(1-.118*sin(PI*u)-.047*sin(2*PI*u)-.235*u**8);
        const w=hit.r*(.147+.048*cos(2*PI*u)+.037*sin(13*u+20*t))*pow(v,.38);
        const px=.44+.02*layer;
        const a=layer===0?edge-w*1.94:layer===1?edge-w:edge-w*.21;
        const b=layer===0?edge-w*.97:layer===1?edge-w*.2:edge;
        froth.pair(!i,px,y,hit.z+sign*a,layer===0?blue:RED,
          px,y,hit.z+sign*b,layer===0?mint:layer===1?RED:RED_L);
      }
    }
  }
  // Broken concentric ripples. Each end runs out to a point.
  function ripple(z,r,span,angle,w,bright) {
    for(let i=0;i<=24;i++){
      const u=i/24, a=angle+u*span, wave=sin(a*5)*.033;
      const dz=cos(a), x=sin(a)*.69, inner=r+wave-w*sin(PI*u);
      const Z=z+dz*(r+wave);
      const y=road(Z)+.045;
      froth.pair(!i,x*inner,y,z+dz*inner,bright?mint:blue,x*(r+wave),y+.15*w,Z,bright?white:surf);
    }
  }
  function pool(z,age,radius) {
    if(age<=0||age>=1)return;
    const r=radius*(.28+1.55*(1-(1-age)**2));
    const w=radius*.264*sin(PI*Math.sqrt(age));
    ripple(z,r,TAU*.87,age*3,w,false);
    ripple(z,r+.115,PI*1.29,-age*2,w*.56,true);
    ripple(z,r*.792,PI*1.52,age*2,w*.72,true);
  }
  function wake(t,s,z) {
    const k=ramp(t,.861,1.08)*(1-ramp(t,rule.up-.08,rule.up+.085));
    const length=Math.max(.4,z-rule.move(Math.max(.86,t-.49),s).z+.33);
    for(let sign=-1;sign<=1;sign+=2){
      for(let layer=0;layer<2;layer++) for(let i=0;i<=24;i++){
        const u=i/24, v=1-u, f=sin(23*u-25*t);
        const Z=z+.437-length*u;
        const x=sign*k*(.05+1.24*Math.sqrt(u)+.066*f);
        const h=k*(.114+.479*sin(PI*Math.sqrt(u))**2+.064*f)*v;
        const y=road(Z)+.023;
        if(!layer) sea.pair(!i,x*.48,y,Z,deep,x,y+h,Z-.06,mint);
        else froth.pair(!i,x,y+h*.73,Z+.081*k*v,surf,x+sign*.161*k*v,y+h+.053*k*v,Z-.103*k*v,white);
      }
    }
    // Low sand cuts on the outside of the wake.
    for(let side=-1;side<=1;side+=2){
      for(let i=0;i<=14;i++){
        const u=i/14, Z=z-length*u;
        const x=side*(.42+.98*Math.sqrt(u)), y=road(Z)+.057;
        const h=k*(.224+.084*cos(19*u+33*t))*sin(PI*u);
        sea.pair(!i,x,y,Z,'#c28662',x+side*h,y+h,Z-.21*h,'#ffdea0');
      }
    }
    spout(z,1,.21,.287,.19*k,.55*k,.456*k,.273*k);
    spout(z,-1,-.38,.118,.63*k,.56*k,.57*k,.48*k);
  }
  // The pointed end follows the local velocity. A single batch also carries sand.
  const dropGeo=new T.BufferGeometry();
  dropGeo.setAttribute('position',new T.Float32BufferAttribute([
    0,1.35,0, .61,-.3,0, 0,-.3,.74, -.61,-.3,0, 0,-.3,-.74, 0,-.96,0
  ],3));
  dropGeo.setIndex([0,2,1, 0,3,2, 0,4,3, 0,1,4, 5,1,2, 5,2,3, 5,3,4, 5,4,1]);
  const spray=kit.many(dropGeo,kit.paint(white),56);
  root.add(spray);
  const position=[0,0,0], options={turn:[0,0,0],size:[1,1,1],color:white};
  function shard(x,y,z,r,length,angle,color){
    position[0]=x; position[1]=y; position[2]=z;
    options.size[0]=options.size[2]=r;
    options.size[1]=length;
    options.turn[0]=angle;
    options.color=color;
    spray.put(position,options);
  }
  function splash(z,age,radius,height,life){
    if(age<=0||age>=life)return;
    for(let i=0;i<20;i++){
      const sand=i>=14, side=i%2?1:-1;
      const u=(age/life-.09*rand(i,1))/(.64+.26*rand(i,3));
      if(u<=0||u>=1)continue;
      const rise=height*(sand ? .28 : .49+.53*rand(i,2));
      const reach=radius*(.54+rand(i,5)*1.1);
      const Z=z+side*(radius*(.42+.33*rand(i,4))+reach*u);
      const y=road(Z)+4*rise*u*(1-u);
      const r=(sand ? .079 : .063+.054*rand(i,7))*sin(PI*Math.sqrt(u));
      const tilt=atan2(side*reach,4*rise*(1-2*u));
      shard(rand(i,8)*1.34-.82,y,Z,r,sand?r*.76:r*(1.12+1.23*Math.abs(2*u-1)),tilt,
        sand?'#ffcd85':i%3?white:mint);
    }
  }
  function bubble(x,y,z,r){
    for(let i=0;i<=12;i++){
      const a=i/12*TAU, dy=sin(a)*r, dz=cos(a)*r;
      const w=i===4||i===5 ? .52 : .82;
      froth.pair(!i,x,y+dy*w,z+dz*w,i<6?white:blue,x,y+dy,z+dz,mint);
    }
  }
  function plume(t,s,z) {
    for(let i=0;i<19;i++){
      const u=(t-.946-rand(i,9)*.815)/(.317+.24*rand(i,10));
      if(u<=0||u>=1)continue;
      const Z=rule.move(t-u*.402,s).z-.36-u*rand(i,2);
      const y=road(Z)+.126;
      const q=sin(PI*u);
      if(i%3===0)bubble(-.23,y+u*(.87+.51*rand(i,6)),Z,(.092+rand(i,4)*.083)*q);
      else shard(.41,y+q*(.12+.32*rand(i,7)),Z,.088*q,.103*q,-.66-1.6*u,i%2?white:'#ffdc95');
    }
    // A few spray flecks where the leading edge peels the surface apart.
    if(t<rule.up-.07){
      for(let i=0;i<4;i++){
        const u=(t*4+i*.25)%1, q=sin(PI*u), Z=z+.356-.97*u;
        shard(.31,road(Z)+.13+q*.339,Z,.058*q,.093*q,-.82-1.36*u,white);
      }
    }
  }
  function draw(t,s,now) {
    sea.start(); froth.start(); spray.start();
    road=s.ground;
    const up=rule.up, land=up+.6;
    if(t>=.695 && t<rule.until){
      const active=rule.danger(t,s)[0];
      const mark=rule.warn(t,s)[0];
      const bite=active || rule.danger(up,s)[0];
      const entry=rule.move(.75,s).z+.84, exit=rule.move(land,s).z;
      crown(entry,(t-.695)/.59,1.36,2.13);
      pool(entry,(t-.697)/.84,1.36);
      const sail=t>.861 && t<up+.085 ? now.at('sail')[2]-.175 : 0;
      if(t>.861&&t<up+.085)wake(t,s,sail);
      if(mark){
        const p=ramp(t,rule.lock[0],up), r=mark.r;
        ripple(mark.z,r,TAU*.92,p*3,.127,true);
        ripple(mark.z,r*(1.71-.71*p),PI*1.78,-p*3,.136,false);
        ripple(mark.z,r*(.89-.74*p),PI*1.55,2+p*4,.098,true);
      }
      if(t>.94 && t<up+.4)plume(t,s,sail);
      splash(entry,t-.706,1.26,1.92,.665);
      splash(bite.z,t-up,bite.r,bite.y1-bite.y0,.649);
      splash(exit,t-land,1.65,1.35,.614);
      if(active)biteEdge(active,t);
      crown(bite.z,(t-up)/.582,bite.r,(bite.y1-bite.y0)*1.13);
      pool(bite.z,(t-up)/.628,bite.r);
      crown(exit,(t-land)/.538,1.71,1.517);
      pool(exit,(t-land)/(rule.until-land),1.86);
    }
    sea.end(); froth.end(); spray.end();
  }
  return {root,draw};
}
return effect;
})();
