// Level 7: how the elite moves, and what one sees of its big attack. By Astra. ATTACKS: rules/elite-attacks.js. Loaded by view/elite.js
import {RED, RED_L} from './elite.js';
// The Moonsting
const twin=ATTACKS['07'];
export const gateY=2.52, gateZ=1.45;
// Read the span and boundaries once. The live target positions are supplied
// tracked and locked by the game. The two stabs differ only in their targets.
function windowOf(rule,i) {
  const s={at:[0,0]}, hit=rule.hit[i];
  let lo=hit, hi=rule.until;
  for(let n=0;n<55;n++) {
    const t=(lo+hi)/2;
    if(rule.danger(t,s).some(v=>v.n===i)) lo=t;
    else hi=t;
  }
  return {...rule.danger(hit,s)[0],hit,release:hi};
}

export const strikes=[windowOf(twin,0),windowOf(twin,1)];
export function sweep(t) {
  const u=Math.min(1,Math.max(0,(t-.19)/.62));
  return PI*.5-TAU*u*u*(3-2*u);
}
export const size = {hw: 27, h: 71, aim: 30}, stride = 1.28;
export const hits = {strike: .7, special: twin.hit[0], drop: .9, zone: twin.also.hit};
export const clips = {
  arrive: {time: 1.8}, idle: {time: 4, loop: true},
  walk: {loop: true, stride, speed: 1.9, time: stride / 1.9},
  strike: {time: 1.2, blend: .1}, special: {time: twin.time, blend: .1},
  zone: {time: twin.also.time, blend: .1},
  hurt: {time: .35, blend: .05}, dazed: {time: 2.4, loop: true},
  fall: {time: 1.5, blend: .08}
};
const {sin, cos, PI} = Math, TAU = 2*PI;
const bow = [.1,-.24,-.26,-.22,-.11,0,0];
// Pitch from +z of the first five links. Vary curvature, then turn the
// whole arc to put the last turquoise cuff exactly at the water's edge.
const links=[[-.58,.39],[-.21,.68],[.17,.64],[.51,.46],[.66,.14]];
const angles=links.map(([z,y])=>Math.atan2(y,z));
const lengths=links.map(([z,y])=>Math.hypot(z,y));
function reach(tail,z,y,k) {
  const d=Math.hypot(z,y);
  let lo=0, hi=1.08, x,h,c;
  for(let n=0;n<11;n++) {
    c=(lo+hi)*.5;
    x=h=0;
    for(let i=0;i<5;i++) {
      x+=lengths[i]*cos(c*angles[i]);
      h+=lengths[i]*sin(c*angles[i]);
    }
    if(Math.hypot(x,h)>d) lo=c;
    else hi=c;
  }
  const pitch=Math.atan2(h,x)-Math.atan2(y,z);
  for(let i=0;i<5;i++) tail[i]+=k*(pitch+angles[i]*(1-c));
}

export function pose(J, clip, t, s, H) {
  if(clip==='fall') return topple(J,t,H);
  const {ramp, step, limb, mix} = H;
  const r = (a,b) => ramp(t,a,b);
  const pulse = (a,b,c,d) => r(a,b)*(1-r(c,d));
  const run = s.run/stride, phase = run*TAU;
  let sink=0, push=0, sway=0, lean=0, nod=0, roll=0;
  let arm=0, yaw=0, claw=0, split=-.052, bite=0, fan=.001;
  // Absolute pitch at each join lets the sting trail the base by a few frames.
  const tail = [0,0,0,0,0,0,0];
  const arch = (pose,weight) => {
    for(let i=0;i<7;i++) tail[i]+=weight*pose[i];
  };
  if(clip==='idle') {
    const breath=pulse(0,.8,.86,1.8);
    lean=-.055*breath;
    nod=.06*breath;
    bite=.27*pulse(2,2.38,2.46,2.79);
    for(let i=3;i<7;i++) tail[i]=.018*(i-2)*pulse(2.84+.04*i,3.37,3.39,3.68+.05*i);
  }
  if(clip==='walk') {
    sway=.066*sin(phase-.22);
    sink=-.039+.043*sin(phase*2-.45);
    lean=.065+.05*cos(2*phase);
    nod=-.043*cos(2*phase-.5);
    split+=.062*sin(phase-.72);
    claw=.055*sin(2*phase-.86);
    for(let i=0;i<7;i++) tail[i]=.036*sin(2*phase-i*.54);
  }
  if(clip==='arrive') {
    const low=1-r(.33,.73), rise=pulse(.36,.86,1.14,1.76);
    sink=-.24*low+.13*rise-.06*pulse(.13,.31,.32,.5);
    push=-.4*(1-r(0,.56));
    lean=.44*low-.17*rise;
    nod=.25*low-.17*pulse(.48,.91,1.15,1.58);
    arm=.155*low-.37*rise;
    claw=.103*low-.26*rise;
    split+=.25*rise;
    yaw=.29*rise;
    bite=-.36*rise+.29*low+.319*pulse(1.18,1.26,1.3,1.63);
    arch(bow,rise);
    arch([-.28,-.45,-.17,.23,.28,.16,.28],1-r(.26,.65));
    for(let i=2;i<7;i++) tail[i]-=.15*pulse(.38+.04*i,.72+.04*i,1,1.45+.05*i);
  }
  if(clip==='strike') {
    const load=pulse(.02,.48,.56,.696), hit=pulse(.562,.70,.79,1.2);
    const jar=pulse(.70,.749,.75,.85);
    sink=.115*load-.185*hit+.055*jar;
    push=-.105*load+.22*hit-.055*jar;
    lean=-.235*load+.41*hit-.07*jar;
    nod=.09*load-.19*hit;
    arm=-.45*load+.26*hit;
    yaw=.14*load-.786*hit;
    claw=-.298*load+.23*hit-.09*jar;
    split=-.052*(1-hit)+.66*load;
    bite=-.297*load+.328*pulse(.615,.70,.89,1.18);
    arch(bow,load);
    for(let i=0;i<7;i++) tail[i]+=.087*pulse(.57+.012*i,.71+.012*i,.76+.02*i,1.08+.02*i);
  }
  if(clip==='special') {
    const [first,second]=twin.hit, end=twin.time;
    const w=strikes[t<(first+second)*.5?0:1];
    const u=t-w.hit, out=t-w.release;
    const set=pulse(0,.27,second+.32,end);
    const coil=pulse(.74,first-.19,first-.18,first-.05)+pulse(first+.22,second-.2,second-.18,second-.05);
    const jab=ramp(u,-.19,0)*(1-ramp(out,0,.24));
    const jolt=ramp(u,0,.048)*(1-ramp(u,.052,.15));
    const click=pulse(first+.39,first+.47,first+.5,first+.63)
               +pulse(first+.64,first+.70,first+.74,first+.84);
    const wilt=pulse(second+.2,second+.415,second+.45,end);
    sink=-.20*set+.075*coil-.12*jab+.044*jolt-.055*wilt;
    push=-.14*set-.105*coil+.31*jab-.044*jolt;
    lean=-.15*set+.43*jab+.60*wilt;
    nod=-.095*set-.26*jab+.33*wilt;
    arm=.12*set+.018*jab-.36*coil+.047*wilt;
    claw=.064*set-.04*jab-.25*coil+.026*wilt;
    split+=.18*set-.15*jab;
    yaw=.27*set;
    bite=-.19*set+.51*click+.36*jab;
    // Trace the rim, pull taut and feed the moon, then the cuff, through.
    const a=sweep(t);
    const loop=1-r(.775,1.045);
    const stab=ramp(u,-.19,-.014)*(1-ramp(out,.052,.252));
    const z=mix(mix(-.83,gateZ-.98+.43*cos(a),loop),gateZ-.055,stab);
    const y=mix(mix(3.43,gateY+.21+.39*sin(a),loop),gateY,stab)-.31*wilt*ramp(out,.125,.195);
    const weight=pulse(0,.225,second+.395,end);
    reach(tail,z+1.01-push,y-.92-sink,weight);
    tail[5]=weight*(-.168+.15*loop+.24*wilt);
    tail[6]=weight*(-.44*(1-stab)+.59*loop*sin(a)+.98*wilt);
    J.tail6.scale.setScalar(1-.999*ramp(stab,.40,.62));
    J.tail5.scale.setScalar(1-.999*ramp(stab,.73,1));
  }
  if(clip==='zone') {
    const {hit,time}=twin.also;
    const crouch=pulse(.03,.46,hit-.18,hit);
    const spread=pulse(.17,.93,hit-.13,hit+.05);
    const pin=pulse(hit-.14,hit,2.13,2.31);
    const strain=pulse(1.63,1.82,1.83,1.94)+1.35*pulse(1.96,2.13,2.14,2.27);
    const freeing=pulse(2.12,2.28,2.29,2.49);
    const sheepish=pulse(2.3,2.45,2.5,time);
    const quiver=pulse(.92,1.12,hit-.2,hit-.14)*sin(t*57);
    const rock=.063*strain+.023*pulse(hit,hit+.05,hit+.055,hit+.16);
    // Pivot the bow about the last cuff. The horn stays put through both tugs.
    sink=-.27*crouch-.355*pin+2.87*sin(rock)+.05*freeing-.16*sheepish;
    push=-.09*crouch+2.87*(1-cos(rock))-.46*sin(rock)-.1*freeing;
    lean=-.19*spread+.30*pin-.025*strain-.16*pulse(2.24,2.34,2.36,2.49)+.44*sheepish;
    nod=-.21*spread-.51*pin+.1*strain-.14*freeing+.24*sheepish;
    roll=.14*strain-.23*sheepish;
    // Reach forward with one open pincer and lift the other over it.
    const guard=pulse(.19,.79,hit-.135,hit-.008);
    arm=-1.04*guard+.08*pin-.31*freeing+.18*sheepish;
    yaw=.045*guard+.83*pin+.48*freeing+.25*sheepish;
    split+=.51*guard+.02*quiver+.16*strain-.15*freeing;
    claw=-.64*guard+.065*pin-.29*freeing+.09*sheepish;
    bite=-.76*guard+.28*pin-.31*strain+.28*freeing-.17*sheepish;
    J.armL.position.z+=.29*guard;
    J.armR.position.z+=.14*guard;
    J.armR.position.y+=.27*guard;
    // Lengthen the reach without changing either pincer.
    const front=1+.17*guard, highArm=1+.26*guard;
    J.armL.scale.setScalar(front);
    J.fistL.scale.setScalar(1/front);
    J.armR.scale.setScalar(highArm);
    J.fistR.scale.setScalar(1/highArm);

    // Absolute link directions, measured up from the road. Send the bend
    // from the root to the blade. Unhook the blade first on the recoil.
    const high=[1.97,1.58,1.29,1.14,1.33,1.64,1.68];
    const planted=[1.66,1.01,.31,-.085,-.85,-1.545,-1.68];
    for(let i=0;i<7;i++) {
      const rest=i<5?angles[i]:i===5?Math.atan2(-.1,.59):0;
      const up=r(.17+.046*i,.76+.054*i);
      const whip=r(hit-.18+.01*i,hit-.018+.003*i);
      const recoil=pulse(2.2-.011*i,2.33-.005*i,2.34+.006*i,2.57+.02*i);
      const raise=(rest-high[i]+.024*quiver)*up*(1-whip);
      tail[i]=raise+(rest-planted[i])*whip*(1-r(2.205-.011*i,2.37-.013*i))
             +rock*(i<6?1:0)-(.13+i*.057)*recoil;
    }
    // The amber plates telescope a little as the tail snaps over the hat.
    const stretch=pulse(hit-.126,hit-.026,2.23,2.415);
    const scale=1+.24*stretch;
    J.tail0.scale.setScalar(scale);
    for(let i=1;i<=6;i++) J['tail'+i].position.multiplyScalar((1+.37*stretch)/scale);
    J.tail6.scale.setScalar((1+.22*spread+.49*stretch)/scale);
  }
  if(clip==='hurt') {
    const flinch=pulse(0,.086,.099,.35);
    push=-.14*flinch;
    sink=-.067*flinch;
    lean=-.22*flinch;
    nod=-.16*flinch;
    arm=.17*flinch;
    claw=-.21*flinch;
    arch(bow,.56*flinch);
  }
  if(clip==='dazed') {
    const a=TAU*t/2.4;
    sink=-.22+.037*sin(2*a);
    lean=.41+.095*sin(a);
    sway=.11*sin(a);
    roll=.32*sin(a+.7);
    nod=.39+.18*sin(2*a-.56);
    arm=.44+.04*sin(2*a);
    yaw=.48;
    claw=.126+.041*cos(2*a);
    bite=-.23;
    split=.075*sin(a);
    arch([-.21,-.51,-.47,.07,.39,.61,.89],1);
    for(let i=2;i<7;i++) tail[i]+=.06*sin(a-.38*i);
  }
  J.body.position.x+=sway;
  J.body.position.y+=sink;
  J.body.position.z+=push;
  J.chest.rotation.x=lean;
  J.head.rotation.set(nod,0,roll);
  for(let i=0;i<7;i++) J['tail'+i].rotation.x=tail[i]-(tail[i-1]||0);
  J.shards.scale.setScalar(fan);

  for(const sign of [1,-1]) {
    const side=sign>0?'L':'R';
    const pitch=arm+sign*split;
    J['arm'+side].rotation.set(pitch-lean,sign*yaw,0,'XYZ');
    J['fist'+side].rotation.set(claw+.69*sign*split-pitch,-sign*yaw,0,'YXZ');
    J['hook'+side].rotation.x=bite;
    for(let i=0;i<3;i++) {
      const tag=i+side, [x,,z]=H.rest('toe'+tag);
      let dz=0, lift=0;
      if(clip==='walk') {
        const foot=step(run+(sign>0?0:.5)+i*.5,.575,stride);
        dz=foot.z;
        lift=.185*foot.y;
      } else if(clip==='arrive') {
        const delay=(i%2===(sign>0?1:0)?0:.23);
        const u=r(delay,delay+.31);
        dz=-.4*(1-u);
        lift=.21*sin(u*PI);
      }
      limb('leg'+tag,'shin'+tag,[x,0,z],[x,lift,z+dz],
           {foot:'toe'+tag});
    }
  }
}
// The abdomen rolls first. The tail follows on a wider arc and comes to
// rest in front of the shell, with the flat of the sting still in view.
const whip = [.03,-.08,-.12,-.19,-.245,-.38];
const slump = [-.29,-.42,-.42,-.21,.17,.38];
const loose = [-.35,-.265,-.23,-.52,-.35,.46];
function topple(J,t,H) {
  const r=(a,b)=>H.ramp(t,a,b);
  const pulse=(a,b,c,d)=>r(a,b)*(1-r(c,d));
  const kick=pulse(0,.154,.174,.37);
  const buckle=r(.24,.457);
  const turn=r(.405,.80), rebound=pulse(.80,.88,.88,.995);
  const spin=-PI*turn+.246*rebound;
  J.body.rotation.z=spin;
  J.body.position.x+=.54*turn;
  J.shards.scale.setScalar(.001);
  const lean=-.19*kick+.44*buckle+1.175*r(.456,.735)-.17*rebound-.114*r(.89,1.08);
  J.chest.rotation.x=lean;
  J.head.rotation.x=-.19*kick+.14*buckle-.18*turn+.20*rebound;
  for(const sign of [1,-1]) {
    const side=sign===1?'L':'R';
    const delay=sign===1?0:.062;
    const flap=pulse(.29+delay,.48+delay,.51+delay,.82+delay);
    const pitch=-.052*sign-.31*kick-.14*buckle-.36*flap+.29*turn-.52*r(.735,1.02);
    const yaw=.15*kick+.10*flap-.08*turn;
    const claw=-.052*.69*sign-.22*kick-.43*flap+.06*turn+.17*rebound-.548*r(.75,1.04);
    J['arm'+side].rotation.set(pitch-lean,sign*yaw,0,'XYZ');
    J['fist'+side].rotation.set(claw-pitch,-sign*yaw,0,'YXZ');
    J['hook'+side].rotation.x=-.26*kick+.22*buckle-.18*flap+.097*turn;
    for(let i=0;i<3;i++) {
      const tag=i+side;
      const fold=r(.36+delay+i*.024,.78+delay+i*.024);
      const clench=r(.74+delay+i*.025,1.05+delay+i*.025);
      const thigh=.39*buckle-1.23*fold-.12*clench-(sign===1 ? .36*pulse(.493,.528,.53,.598) : 0);
      const tuck=sign===1?pulse(.405,.561,.58,.735):0;
      const shin=.39*buckle-1.06*fold-.53*clench-1.12*tuck;
      J['leg'+tag].rotation.z=sign*thigh;
      J['shin'+tag].rotation.z=sign*(shin-thigh);
      J['toe'+tag].rotation.z=-sign*.48*clench;
    }
  }

  const flat=-1.55*r(.423,1.196);
  let prev=0;
  for(let i=0;i<6;i++) {
    const d=i*.019;
    const pitch=whip[i]*pulse(d,.135+d,.157+d,.36+d)
         +H.mix(slump[i],loose[i],r(.48+d,1.02+d))*r(.16+d,.40+d);
    J['tail'+i].rotation.set(pitch-prev,0,i===0?flat-spin:0,'ZXY');
    prev=pitch;
  }
  const sting=-.6*pulse(.10,.24,.26,.45)+.5*pulse(.27,.53,.56,.81)
              -.48*pulse(.77,1.07,1.11,1.31)+.079*r(1.11,1.31);
  J.tail6.rotation.set(-prev,0,-flat,'XYZ');
  J.tail6.rotateX(sting);

  // The pivot travels from the toes across the knees and onto the shell.
  // Rest-space extremities include the coarser shapes on phones.
  let floor=Infinity;
  for(const [joint,p] of contact) floor=Math.min(floor,H.now(joint,p)[1]);
  const impact=H.clamp((t-.704)/.196);
  J.body.position.y+=-floor+.002*r(.36,.51)*(1-r(.92,1.08))+.56*impact*(1-impact);
}
const contact=[
  ['toe2L',[1.2,0,-1.585]],['toe2R',[-1.2,0,-1.585]],['toe0L',[1.2,0,.505]],
  ['shin0L',[1.231,.131,.460]],['shin0L',[1.188,.725,.211]],
  ['shin0L',[1.162,.884,.148]],['shin0L',[1.149,.929,.281]],
  ['shin0L',[.992,1.059,.335]],['shin2L',[.997,1.151,-1.439]],
  ['head',[.367,2.526,-.199]],['head',[.36,2.523,-.203]],
  ['body',[.242,1.365,-.739]],['body',[.207,1.376,-.835]],
  ['body',[.159,1.384,-.904]],['body',[0,1.39,-.96]],
  ['tail0',[.514,1.084,-1.254]],['hookL',[.81,1.61,1.913]]
];

/* ---------- its big attack ---------- */
export const effect = (() => {
const {PI, sin, cos, min, max}=Math;
const plates=['cuff','stone','rootstone'];
function effect(T,kit) {
  const {rule,ramp,mix,clamp}=kit, root=new T.Group();
  const [first,second]=strikes;
  function pool(near) {
    const f=kit.copy(), frame=new T.Group(), b=f.J.ring;
    root.add(f.root,frame);
    if(near) {
      f.J.sting.scale.setScalar(.001);
      for(const name of plates) f.J[name].scale.setScalar(.001);
      frame.rotation.set(PI/2,-.63,0,'YXZ');
    } else frame.rotation.z=-.23;
    b.quaternion.copy(frame.quaternion);
    const geo=new T.BufferGeometry(), v=[], c=[], indices=[];
    const n=28, tint=new T.Color();
    for(let i=0;i<n;i++) {
      const a=i*2*PI/n, j=i*4, k=(j+4)%(4*n);
      for(const d of [0,.54+.12*sin(3*a),.765,.843]) v.push(d*sin(a),0,d*cos(a));
      for(const col of ['#07567a','#009d99','#62ffec','#efffff']) c.push(...tint.set(col).toArray());
      for(let m=0;m<3;m++) indices.push(j+m,j+m+1,k+m+1,j+m,k+m+1,k+m);
    }
    geo.setIndex(indices);
    geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(c,3));
    const mat=kit.paint('#ffffff',{alpha:.8});
    mat.vertexColors=true;
    const glass=new T.Mesh(geo,mat);
    frame.add(glass);
    return {f,place(y,z,r,t,flash) {
      f.root.visible=frame.visible=r>.002;
      f.root.position.set(near?0:-.39,y,z);
      frame.position.copy(f.root.position);
      b.scale.setScalar(r);
      frame.scale.setScalar(r);
      glass.rotation.y=t*3;
      mat.opacity=.78+.21*flash;
    }};
  }
  const inlet=pool(true), outlet=pool(false), J=outlet.f.J;
  const strokes=brush(T,kit,root);
  return {root,draw(t,s,now) {
    root.visible=t>.19 && t<rule.until-.05;
    if(!root.visible) return;
    const w=t<(first.hit+second.hit)/2?first:second;
    const slide=ramp(t,first.release+.23,rule.lock[1]);
    const z=mix(s.at[0],s.at[1]??s.at[0],slide), ground=s.ground(z);
    const finish=1-ramp(t,second.release+.17,rule.until-.05);
    const plunge=clamp((t-w.hit+.089)/.089);
    const lift=ramp(t,w.release,w.release+.137);
    const depth=plunge*plunge*(1-lift);
    const flash=ramp(t,w.hit-.16,w.hit-.05)*(1-ramp(t,w.release,w.release+.19));
    inlet.place(gateY,gateZ,.60*ramp(t,.56,.89)*finish,t,flash);
    outlet.place(ground+rule.high,z,w.r*ramp(t,.47,rule.lock[0])*finish,t,flash);
    // The lower horn touches ground at hit. Each stone ends at the glass
    // until the next one has emerged. The entire sting is behind Sella.
    strokes(t,z,ground,w,depth,finish);
    const length=(rule.high-w.y0)*depth;
    const show=max(.001,clamp(length/1.33));
    J.sting.scale.setScalar(show);
    J.sting.position.y=-length;
    const socket=.94*show;
    const step=(rule.high-w.y0-.94)/3;
    for(let i=0;i<3;i++) {
      const b=J[plates[i]], d=max(0,length-socket-i*step);
      const width=max(.001,clamp(d/.12));
      b.scale.set(width,max(.001,min(step,d)),width);
      b.position.y=-d;
    }
  }};
}

// Water, the two edges of the cut and chips of paving share a single buffer.
function brush(T,kit,root) {
  const {rand,ramp,rule,clamp}=kit, geo=new T.BufferGeometry();
  const pos=new T.BufferAttribute(new Float32Array(320*9),3);
  const rgb=new T.BufferAttribute(new Float32Array(320*9),3);
  geo.setAttribute('position',pos);
  geo.setAttribute('color',rgb);
  const mat=kit.paint('#ffffff');
  mat.vertexColors=true;
  const mesh=new T.Mesh(geo,mat);
  mesh.frustumCulled=false;
  root.add(mesh);
  const red=new T.Color(RED), ember=new T.Color(RED_L);
  const wave=new T.Color('#24e2d0'), glint=new T.Color('#defff1');
  const sand=new T.Color('#ffda90'), shade=new T.Color('#b46340');
  let n=0;
  function point(x,y,z,c) {
    pos.setXYZ(n,x,y,z);
    rgb.setXYZ(n++,c.r,c.g,c.b);
  }
  function tri(c,x,y,z,y2,z2,y3,z3) {
    point(x,y,z,c);point(x,y2,z2,c);point(x,y3,z3,c);
  }
  function strip(c,x,a,b,d,e,f,g,h,i) {
    tri(c,x,a,b,d,e,f,g);
    tri(c,x,f,g,h,i,a,b);
  }
  return function strokes(t,z,y,w,depth,finish) {
    n=0;
    // The thin thread drawn with the crescent thickens into the near pool.
    if(t<.94) {
      const arc=sweep(t)-PI*.5;
      let p=gateY+.48,q=gateZ,py=p,pz=q;
      for(let i=1;i<=28;i++) {
        const a=PI*.5+arc*i/28;
        const d=.105*(i/28)**.65*(1-ramp(t,.74,.94));
        const Y=gateY+.48*sin(a),Z=gateZ+.40*cos(a);
        const yy=Y-d*sin(a),zz=Z-d*cos(a);
        strip(i>23?glint:wave,.22,p,q,py,pz,yy,zz,Y,Z);
        p=Y;q=Z;py=yy;pz=zz;
      }
    }
    const age=t-w.hit, high=y+rule.high, bottom=y+w.y0;
    // A lip of water breaks where the tail threads each pool.
    const splash=ramp(age,-.115,-.04)*(1-ramp(age,0,.135))
               +ramp(t,w.release+.035,w.release+.12)*(1-ramp(t,w.release+.12,w.release+.235));
    for(let side=-1;side<=1;side+=2) {
      const r=side*w.r;
      if(splash>0) {
        const a=gateY+side*.27;
        tri(wave,.33,a,gateZ,a+side*.24*splash,gateZ-.56*splash,
            a+side*.12*splash,gateZ-.07*splash);
        tri(glint,.35,a,gateZ,a+side*.065*splash,gateZ,a+side*.42*splash,gateZ-.26*splash);
        const b=z+r*.64;
        tri(wave,.012,high,b,high+.13*splash,b+r*.38*splash,high+.48*splash,b+r*.57*splash);
        tri(glint,.014,high,b,high+.095*splash,b+r*.12*splash,high+.33*splash,b+r*.17*splash);
      }
      // The glass draws down into two pointed streams just before the cut.
      const gather=ramp(t,w.hit-.45,w.hit-.096)*(1-ramp(age,0,.123));
      const stream=gather*(.53+depth*2.08)*finish;
      if(stream>0) {
        const a=high-.07, b=z+r*.68;
        tri(wave,-.32,a,b-r*.17*gather,a,b+r*.1*gather,a-stream,b+r*.14);
        tri(glint,-.30,a,b,a,b+r*.083*gather,a-stream*.82,b+r*.14);
      }
      if(age>=0 && t<w.release) {
        const top=y+w.y1, k=1-.38*ramp(age,.016,w.release-w.hit);
        const mid=bottom+(top-bottom)*.41, edge=z+r;
        // A pair of narrow, hooked blades frames the exact hurt volume.
        strip(red,-.26,top,z+.92*r,mid,edge,bottom,edge,mid,edge-.19*r*k);
        tri(red,-.26,mid,edge,bottom,edge,bottom+.42*k,edge-.25*r*k);
        tri(ember,-.24,mid,edge,mid-.08,edge-.078*r*k,bottom,edge);
        tri(ember,-.24,mid,edge,mid+.08,edge-.06*r*k,top,z+.92*r);
      }
      if(age<0 || age>.42) continue;
      const burst=1-ramp(age,.025,.19);
      const foot=z+.56*r;
      tri(sand,.08,bottom+.025,foot,bottom+.31*burst,foot+.22*r*burst,
          bottom+.66*burst,foot+1.04*r*burst);
      tri(glint,.09,bottom+.03,foot,bottom+.155*burst,foot+.26*r*burst,
          bottom+.23*burst,foot+1.32*r*burst);
      for(let i=0;i<5;i++) {
        const id=i+side*7, u=clamp(age/(.24+.17*rand(id)));
        const size=(.07+.10*rand(id,2))*(1-u*u);
        const y0=bottom+size+4*u*(1-u)*(.39+.76*rand(id,1));
        const z0=foot+r*u*(.66+1.06*rand(id,4));
        const angle=rand(id,5)*PI+age*10;
        const a=cos(angle)*size,b=sin(angle)*size;
        tri(sand,.13,y0-a,z0-b,y0+b*.68,z0-a*.68,y0+a,z0+b);
        tri(shade,.13,y0-a,z0-b,y0-b*.63,z0+a*.63,y0+a,z0+b);
      }
    }
    geo.setDrawRange(0,n);
    pos.needsUpdate=rgb.needsUpdate=true;
    mesh.visible=n>0;
  };
}
return effect;
})();

// Ring of stings. Cross-sections from the turquoise cuff to the barb,
// measured from the back of the hook to its cutting edge.
export const effectAlso = (() => {
const cut=[
  [-.66,.25,  .16,.25],
  [-.78,.53,  .07,.50],
  [-.81,.83,  .01,.75],
  [-.76,1.12, .00,.99],
  [-.63,1.38, .05,1.22],
  [-.42,1.58, .15,1.43],
  [-.15,1.73, .29,1.62],
  [ .20,1.85, .46,1.80],
  [ .67,2,    .67,2]
];
const horn=[0,3.39,.65];
const lipHeight=.073;
function effectAlso(T,kit) {
  const {rule,ramp,clamp,rand}=kit, {around,hit,until}=rule;
  const root=new T.Group(), geo=new T.BufferGeometry();
  const pos=new T.BufferAttribute(new Float32Array(576*9),3);
  const rgb=new T.BufferAttribute(new Float32Array(576*9),3);
  geo.setAttribute('position',pos);
  geo.setAttribute('color',rgb);
  const mat=kit.paint('#ffffff');
  mat.fog=false;
  mat.vertexColors=true;
  // The ledge can cross the swing. Composite only the narrow motion
  // stroke over it, leaving the stings and the players at road depth.
  const ink=kit.paint('#ffffff',{alpha:.97});
  ink.fog=ink.depthTest=ink.depthWrite=false;
  ink.forceSinglePass=true;
  ink.vertexColors=true;
  geo.addGroup(0,0,0);
  geo.addGroup(0,0,1);
  const mesh=new T.Mesh(geo,[mat,ink]);
  mesh.frustumCulled=false;
  root.add(mesh);
  const red=new T.Color(RED), light=new T.Color(RED_L), blood=new T.Color('#b60930');
  const teal=new T.Color('#03978e'), ice=new T.Color('#86ffed'), deep=new T.Color('#103658');
  const cream=new T.Color('#ffdfa4'), clay=new T.Color('#bd624d');
  const amber=new T.Color('#ffad77'), plum=new T.Color('#552032');
  red.lerp(blood,.29);
  red.r*=1.8;
  light.multiplyScalar(1.45);
  ice.multiplyScalar(1.6);
  let n=0;
  function point(x,y,z,c) {
    pos.setXYZ(n,x,y,z);
    rgb.setXYZ(n++,c.r,c.g,c.b);
  }
  function panel(c,x,y,z,Y,Z,h,d,H,D) {
    point(x,y,z,c);point(x,Y,Z,c);point(x,h,d,c);
    point(x,h,d,c);point(x,H,D,c);point(x,y,z,c);
  }
  function shard(c,x,y,z,Y,Z,h,d) {
    point(x,y,z,c);point(x,Y,Z,c);point(x,h,d,c);
  }
  // Sweep back from the moving horn, keeping the broad end inside it.
  function slash(age,now) {
    const tip=now.point('tail6',horn), dy=tip[1]-2.47, dz=tip[2]-.72;
    const sweep=ramp(age,-.104,-.061)*(1-ramp(age,-.052,-.026));
    let a,b,d,e;
    for(let i=0;i<=16;i++) {
      const u=i/16, angle=1.25*sweep*(1-u), w=.057*sweep*u;
      const y=dy*cos(angle)+dz*sin(angle), z=dz*cos(angle)-dy*sin(angle);
      const A=2.47+y*(1+w), B=.72+z*(1+w);
      const D=2.47+y*(1-w), E=.72+z*(1-w);
      if(i) panel(i<5?light:red,tip[0],a,b,A,B,D,E,d,e);
      a=A;b=B;d=D;e=E;
    }
  }
  function sting(x,y,z,k,rise,flash) {
    // Hide the blade below the lip as it dives back through.
    const size=Math.abs(k), height=size-lipHeight/2, lean=(1-size)*.62;
    const base=y-2*height*(1-rise);
    let a,b,d,e,f,g;
    for(let i=0;i<cut.length;i++) {
      const row=cut[i], u=.15+.055*sin(i*.43)+.045*flash;
      const A=Math.max(y,base+height*row[1]), B=z+k*(row[0]+lean*(row[1]-.25));
      const F=Math.max(y,base+height*row[3]), G=z+k*(row[2]+lean*(row[3]-.25));
      const D=A+(F-A)*u,E=B+(G-B)*u;
      if(i) {
        panel(light,x,a,b,A,B,D,E,d,e);
        panel(red,x,d,e,D,E,F,G,f,g);
      }
      a=A;b=B;d=D;e=E;f=F;g=G;
    }
    const cuff=Math.max(y,base+.25*height);
    if(cuff>y) {
      panel(teal,x,y,z-.21*k,y,z+.32*k,cuff,z+.16*k,cuff,z-.36*k);
      panel(ice,x,y,z-.55*k,y,z-.21*k,cuff,z-.36*k,cuff,z-.66*k);
    }
  }
  function pool(x,y,z,r,t) {
    let a=x,b=z+r,d=x,e=z+(.76+.12*sin(7*t))*r;
    for(let i=1;i<=20;i++) {
      const angle=TAU*i/20;
      const A=x+.55*r*sin(angle),B=z+r*cos(angle);
      const w=.76+.12*sin(2*angle+7*t);
      const D=x+(A-x)*w,E=z+(B-z)*w;
      const col=i<11?ice:cream;
      point(x,y,z,deep);point(d,y,e,teal);point(D,y,E,teal);
      point(a,y,b,col);point(d,y,e,teal);point(A,y,B,col);
      point(A,y,B,col);point(d,y,e,teal);point(D,y,E,teal);
      a=A;b=B;d=D;e=E;
    }
  }
  // Two little opposed lips lift out of each pool. Pull them flat for
  // a breath before the full-sized horns break the surface.
  function lips(x,y,z,k,h) {
    for(let d=-1;d<=1;d+=2) {
      const w=d*k, a=z+.69*w, b=z+.47*w;
      const top=y+h*(d>0?.68:.4), mid=y+(top-y)*.38;
      panel(teal,x,y,z+.15*w,y,a,mid,z+.73*w,mid,b);
      shard(ice,x,mid,b,mid,z+.73*w,top,z+.64*w);
      shard(ice,x,y,z+.15*w,mid,b,y,z+.44*w);
    }
  }
  function burst(age,x,y,z,k,id) {
    const kick=1-ramp(age,.015,.17);
    if(kick>0) {
      for(let d=-1;d<=1;d+=2) {
        const w=d*k*kick;
        shard(ice,x,y,z,y+.28*kick,z+.43*w,y+.34*kick,z+1.06*w);
        shard(cream,x,y,z+.28*w,y+.22*kick,z+.61*w,y+.86*kick,z+.86*w);
      }
    }
    chips(age,x,y,z,k,id);
  }
  function chips(age,x,y,z,k,id) {
    for(let j=0;j<2;j++) {
      const i=id*7+j, u=clamp((age+.035)/(.32+.16*rand(i)));
      if(u>=1) continue;
      const size=(.15+.09*rand(i,1))*(1-u*u);
      const height=y+size+4*u*(1-u)*(.61+rand(i,2))*Math.abs(k);
      const center=z+k*(j===1?-1:1)*(.35+u*(.65+rand(i,3)));
      const a=rand(i,4)*PI+age*(j===1?-11:9), l=size*cos(a), m=size*sin(a);
      shard(cream,x,height-l,center-m,height-.56*l+.7*m,center-.56*m-.7*l,height+l+.42*m,center+m-.42*l);
      shard(clay,x,height-l,center-m,height+l+.42*m,center+m-.42*l,height+l,center+m);
      shard(plum,x,height-l,center-m,height-.47*m,center+.47*l,height+l,center+m);
    }
  }
  return {root,draw(t,s,now) {
    const age=t-hit;
    const free=t-2.17;
    root.visible=t>.4 && t<until && (age<.45 || free>=0);
    if(!root.visible) return;
    n=0;
    if(free>=0) chips(free,.22,s.ground(1.93),1.93,.78,3);
    const rise=ramp(age,-.019,0)*(1-ramp(age,.2,.31));
    const gather=ramp(t,.56,hit-.24)*(1-ramp(age,-.116,-.024));
    for(let side=-1;side<=1;side+=2) {
      for(let i=0;i<2;i++) {
        const k=i===0?1:.71, z=side*(around-(i===0?.67:2.17));
        const x=0, y=s.ground(z)+lipHeight;
        const open=ramp(t,.4+.14*(1-i),.84+.14*(1-i))*(1-ramp(age,.29,.45));
        if(open>0) pool(x,y,z-side*.14*k,.81*k*open,t);
        if(gather>0) lips(x,y,z-side*.14*k,k*side,gather*open*k);
        if(rise>0) sting(x,y,z,k*side,rise,1-ramp(age,0,.115));
        if(age>=0 && age<.45) burst(age,x+.14,y,z-side*.26*k,k*side,side*(i+1));
      }
    }
    geo.groups[0].count=geo.groups[1].start=n;
    if(age>-.104 && age<-.026) slash(age,now);
    geo.groups[1].count=n-geo.groups[1].start;
    geo.setDrawRange(0,n);
    pos.needsUpdate=rgb.needsUpdate=true;
    root.visible=n>0;
  }};
}
return effectAlso;
})();
