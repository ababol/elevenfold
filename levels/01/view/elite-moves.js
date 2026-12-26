// Level 1: how the elite moves, and what one sees of its big attack. By Astra. ATTACKS: rules/elite-attacks.js. Loaded by view/elite.js
import {RED, RED_L} from './elite.js';
const garden = ATTACKS['01'];
export const stride = 2.04, size = {hw: 20, h: 73, aim: 42};
export const hits = {strike: .7, special: garden.stab, drop: .9};
export const clips = {
  arrive: {time: 1.8}, idle: {time: 4, loop: true},
  walk: {loop: true, stride, speed: 1.9, time: stride / 1.9},
  strike: {time: 1.2, blend: .1}, special: {time: garden.time, blend: .1},
  hurt: {time: .35, blend: .045}, dazed: {time: 2.4, loop: true}, fall: {time: 1.5, blend: .08}
};
const {sin,cos,PI}=Math, tau=2*PI;
export function pose(J, clip, t, s, H) {
  const R=(a,b)=>H.ramp(t,a,b);
  const pulse=(a,b,c,d)=>R(a,b)*(1-R(c,d));
  // Absolute pitch of thorax, upper arms and cutting edges. The points can
  // stay planted while the mantle and head shiver independently.
  let y=0, z=0, x=0, lean=0, nod=0, look=.34, tilt=-.1, feel=0;
  let tail=0, roll=0, otherFlip=0, wing=0, fan=0, open=0, turn=0, flip=0, reach=0, down=0;
  let arm=-.19, blade=.04, farArm=arm, farBlade=blade;
  const phase=s.run/stride, beat=tau*phase;
  if(clip==='idle'){
    lean=-.044*pulse(.02,.85,.85,1.58);
    look+=.56*pulse(1.63,1.88,2.41,2.81);
    tilt-=.24*pulse(1.8,2.07,2.48,2.86);
    feel=.19*pulse(2.84,3.04,3.05,3.33)-.07*pulse(3.1,3.29,3.31,3.64);
  }
  if(clip==='walk'){
    const rock=sin(beat*2-.55);
    z=.083*rock; x=.083*sin(beat-.75);
    y=-.06-.065*cos(beat*2);
    lean=.091*rock; nod=-.058*rock;
    wing=.127+.059*sin(beat*2-1); fan=.08+.041*sin(beat*2-1.6);
    arm+=.06*sin(beat+.3); farArm-=.06*sin(beat+.3);
    blade+=.071*sin(beat-.7); farBlade-=.071*sin(beat-.7);
    feel=-.112*sin(beat*2-.7);
  }
  if(clip==='arrive'){
    const bow=1-R(.16,.68), show=pulse(.25,.78,1.05,1.72), settle=pulse(1.28,1.54,1.54,1.8);
    y=-.225*bow+.14*show-.08*settle;
    z=-.21*bow; lean=.395*bow-.31*show+.11*settle;
    look+=.47*pulse(.56,.82,1.03,1.5);
    tilt+=.27*show; nod=.24*bow-.12*show;
    wing=.29*bow+1.22*pulse(.32,.85,1.14,1.8);
    fan=1.09*pulse(.4,.99,1.1,1.74); open=.51*show;
    arm-=1.29*show; farArm-=.55*show;
    blade+=.9*show; farBlade+=1.55*show;
    feel=.47*bow-.31*show+.18*settle;
  }
  if(clip==='strike'){
    const prep=pulse(0,.22,.24,.46), high=pulse(.11,.475,.598,hits.strike);
    const cut=pulse(.598,hits.strike,.81,1.19), snap=pulse(.7,.74,.74,.82);
    const recover=pulse(.85,1.015,1.015,1.2);
    y=-.13*prep+.088*high-.047*cut-.013*snap;
    z=-.203*high-.089*cut; lean=.12*prep-.435*high+.65*cut-.05*recover;
    nod=.32*high-.28*cut; look-=.29*high;
    arm+=.15*prep-1.38*high+.28*cut-.21*recover;
    blade+=.23*prep+.64*high+2.18*cut+.059*snap-.18*recover;
    farArm+=.25*high-.43*cut; farBlade+=.16*high+.32*cut;
    wing=.16*high+.4*pulse(.655,.793,.8,1.16);
    fan=.29*pulse(.69,.85,.85,1.2); feel=-.34*high+.56*cut-.28*recover;
  }
  if(clip==='special'){
    const dip=pulse(0,.17,.17,.37), lift=pulse(.095,.411,.719,hits.special);
    const pin=pulse(.719,hits.special,1.703,1.836), free=pulse(1.7,1.847,1.85,2.07);
    const weak=pulse(1.847,2.012,2.049,garden.time);
    const power=pulse(.85,.91,1.64,1.705)*sin(57*(t-.85));
    turn=tau*R(.144,.702);
    tail=.447*pulse(.12,.29,.585,.87);
    flip=PI*pulse(.236,.476,1.829,2.035);
    otherFlip=-PI*pulse(.43,.652,1.736,1.884);
    y=-.195*dip+.18*lift-.224*pin+.087*free-.18*weak;
    z=-.108*dip-.066*lift-.173*free;
    lean=.185*dip-.352*lift+.56*pin-.53*free+.37*weak;
    arm+=-1.108*lift+.375*pin-.53*free+.052*weak;
    farArm=arm+.54*lift;
    blade+=.74*lift+2.60*pin+1.29*free+.54*weak;
    farBlade=blade+.77*lift-.41*weak;
    reach=.48*lift;
    wing=1.225*pulse(.082,.42,.711,.984)+.39*pin+.032*power+.52*free+.14*weak;
    fan=.826*pulse(.118,.51,.736,1.018)+.19*pin+.22*free;
    open=.49*lift+.077*pin;
    nod=.245*lift-.212*pin+.029*power+.24*weak;
    look+=.34*pin+.77*weak; tilt-=.47*weak;
    feel=-.52*lift+.42*pin+.065*power-.47*free+.47*weak;
  }
  if(clip==='hurt'){
    const kick=pulse(0,.071,.071,.35);
    y=-.121*kick; z=-.15*kick; lean=-.32*kick;
    nod=-.27*kick; wing=.36*pulse(.031,.14,.14,.35);
    arm-=.48*kick; farArm+=.183*kick; blade+=.87*kick; feel=.49*kick;
  }
  if(clip==='dazed'){
    const w=tau*t/2.4;
    y=-.158+.04*cos(2*w); x=.094*sin(w); lean=.513+.056*sin(2*w);
    look=.855+.33*sin(w); tilt=-.3+.38*cos(w); nod=.128;
    arm=-.555+.072*sin(w); blade=1.45+.183*sin(w-.48);
    farArm=-.86; farBlade=.65; feel=.56+.2*cos(2*w);
    wing=.79+.14*sin(w); fan=.14; open=.24;
  }
  if(clip==='fall'){
    const rear=pulse(0,.22,.275,.594), fold=R(.245,.838), bounce=pulse(.835,.906,.906,1.08);
    down=fold; roll=.102*fold;
    y=.064*rear-1.015*fold+.112*bounce;
    lean=-.32*rear+1.175*R(.532,.839)-.1*bounce;
    z=-.164*rear+.092*fold;
    nod=-.27*rear-.71*R(.532,.839); look-=.34*fold; tilt+=.09*fold;
    arm-=.86*rear+.47*fold+.16*bounce; farArm=arm-.099*fold;
    blade+=1.16*rear+.078*fold+.41*bounce; farBlade+=.5*fold;
    wing=.86*pulse(.19,.62,.65,1.064)+.005*fold;
    fan=.62*pulse(.25,.72,.72,1.184)+.198*fold;
    feel=.68*fold-.45*bounce;
  }
  J.body.position.x+=x; J.body.position.y+=y; J.body.position.z+=z;
  J.bustle.rotation.set(roll,turn,0,"YXZ");
  J.tail.rotation.x=tail;
  J.chest.rotation.x=lean-roll;
  J.head.rotation.set(nod,look,tilt,'YXZ');
  for(const e of ['L','R']){
    const near=e==='L', d=near?1:-1;
    const a=near?arm:farArm, b=near?blade:farBlade;
    J['arm'+e].rotation.set(a-lean,d*reach,0,'YXZ');
    J['claw'+e].rotation.set(b-a,near?flip:otherFlip,0,'XYZ');
    J['wing'+e].rotation.set(wing-roll,-d*open,0,'YXZ');
    J['fan'+e].rotation.set(fan-roll,-d*open*1.23,0,'YXZ');
    J['plume'+e].rotation.x=feel+d*.072;
    for(const back of [false,true]){
      const foot=(back?'heel':'foot')+e;
      const at=H.rest(foot); at[1]=0;
      const dir=back?-1:1;
      const goal=[at[0]+d*1.077*down,0,at[2]+d*.096+dir*.064-(back?.571:1.41)*down];
      let pitch=0;
      if(clip==='walk'){
        const step=H.step(phase+(near?0:.5)+(back?.49:0),.63,stride);
        goal[2]+=step.z; goal[1]=.244*step.y;
        pitch=.39*step.y*cos(PI*step.t);
      }
      if(clip==='arrive' && near!==back){
        goal[2]-=.451*(1-R(.022,.467)); goal[1]=.23*pulse(.026,.25,.25,.47);
      }
      H.limb((back?'hind':'leg')+e,(back?'hock':'shin')+e,at,goal,{foot,pitch});
    }
  }
}

/* ---------- its big attack ---------- */
export const effect = (() => {
const {sin,cos,PI,max,min,abs}=Math;

// Sample the edges once. The only thing that changes after lock is the
// terrain under each spot, so draw never needs to allocate a danger list.
function interval(rule,i) {
  const s={at:[rule.reach[0]]}, bite=rule.bite(i);
  const area=rule.danger(bite,s).find(d=>d.n===i);
  let lo=bite, hi=rule.until;
  while(true) {
    const mid=(lo+hi)*.5;
    if(mid===lo || mid===hi) break;
    if(rule.danger(mid,s).some(d=>d.n===i)) lo=mid;
    else hi=mid;
  }
  return {area,land:rule.land(i),bite,end:hi};
}

function shape(T,points,indices) {
  const g=new T.BufferGeometry(), p=[], c=[];
  for(const [x,y,z,shade] of points) {
    p.push(x,y,z);
    c.push(...new T.Color(shade).toArray());
  }
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('color',new T.Float32BufferAttribute(c,3));
  g.setIndex(indices);
  return g;
}

// Folded silhouettes for the side camera. A raised spine splits the leaf
// into a dark face and a lit underside, with notches along both edges.
function fan(T,outline,mid) {
  const n=outline.length, ix=[];
  for(let j=0;j<n;j++) ix.push(n,j,(j+1)%n);
  return shape(T,[...outline,mid],ix);
}
function blade(T) {
  return fan(T,[
    [0,0,0,'#0c3231'],[0,.21,-.19,'#296542'],[0,.49,-.285,'#428446'],
    [0,.408,-.15,'#184b37'],[0,.712,-.224,'#98c941'],[0,.602,-.091,'#4e9445'],
    [0,1,.058,'#e1ec72'],[0,.64,.14,'#a6d94d'],[0,.751,.226,'#bfdb52'],
    [0,.401,.198,'#6aad49'],[0,.465,.302,'#98c65d'],[0,.192,.197,'#52924e']
  ],[.054,.335,0,'#14543e']);
}
function fern(T) {
  const p=[[0,0,0,'#124536'],[0,.96,.21,'#c7dd70'],[0,.44,.145,'#679743']], f=[0,1,2];
  for(let d=-1;d<=1;d+=2) for(let j=0;j<4;j++) {
    const k=p.length, h=.055+.194*j, z=.18*h, w=d*(.453-j*.074);
    p.push([.01,h,z,'#1c643e'],[.01,h+.197,z+.045,'#5b9549'],
      [.01,h+.203,z+w*.75,'#80b945'],[0,h+.367,z+w,'#cfe56e']);
    f.push(k,k+1,k+2,k+1,k+2,k+3);
  }
  return shape(T,p,f);
}
function flower(T) {
  const p=[], f=[];
  for(let i=0;i<5;i++) {
    const a=2*PI*i/5, k=p.length;
    for(const [off,r] of [[-.67,.52],[-.35,1],[.31,.91],[.67,.52]])
      p.push([.01,r*sin(a+off),r*cos(a+off),r<.6?'#de7896':'#ffdded']);
    p.push([.07,0,0,'#ffb747']);
    f.push(k,k+1,k+4,k+1,k+2,k+4,k+2,k+3,k+4);
  }
  return shape(T,p,f);
}
// A bramble breaks the surface twice. The lighter seam turns across
// the back at the crest, then disappears just before the diving tip.
function runner(T) {
  const p=[], f=[];
  for(let j=0;j<=10;j++) {
    const u=j/10, a=PI*u, y=sin(a)*.96-.134, z=.5-.5*cos(a)+.11*sin(a);
    const r=.103-.046*u, x=.05*sin(3*a), k=p.length;
    for(const [w,c] of [[-1,'#0a1e31'],[-.32,'#155343'],[.47+.28*sin(7*u),'#64aa44'],[1,'#c6eb64']])
      p.push([x+(1-abs(w))*r,y+w*r*sin(a),z-w*r*cos(a),c]);
    if(k) for(let i=k;i<k+3;i++) f.push(i-4,i-3,i,i-3,i,i+1);
  }
  for(const j of [1,2,4,5,7,8,9]) {
    const [x,y,z]=p[j*4+2], a=j*PI/10, k=p.length;
    p.push([x,y-.061*cos(a),z-.046*sin(a),'#24482e'],[x,y+.065*cos(a),z+.042*sin(a),'#588438'],
      [x+.04,y+.176*sin(a)+.056*cos(a),z-.134*cos(a)+.05*sin(a),'#ffed94']);
    f.push(k,k+1,k+2);
  }
  return shape(T,p,f);
}
// A fissure with a raised, broken rim and one fork out towards the camera.
function crack(T) {
  const p=[],f=[];
  for(const [z,x,w] of [[0,0,.026],[.28,.19,.146],[.42,-.22,.095],[.68,.112,.129],[1,0,.04]]) {
    const k=p.length;
    p.push([x-w,.016,z,'#170f25'],[x+w,.018,z,'#301727'],[x+w+.09,.071,z,'#855137']);
    if(k) f.push(k-3,k-2,k+1,k-3,k+1,k,k-2,k-1,k+2,k-2,k+2,k+1);
  }
  p.push([.63,.045,.134,'#3f1b1a'],[.58,.025,.278,'#603029'],[.921,.022,.226,'#32202b']);
  f.push(3,4,15,4,15,16,15,16,17);
  return shape(T,p,f);
}
function chip(T) {
  return fan(T,[[0,-.31,-.34,'#30152a'],[0,.26,-.46,'#754533'],[0,.56,.11,'#fac575'],
    [0,.28,.54,'#bf774a'],[0,-.39,.38,'#6d4032']],[.084,.092,.02,'#96573e']);
}
function torn(T) {
  return fan(T,[[0,0,0,'#873452'],[0,.39,-.341,'#eb5490'],[0,.86,-.38,'#ff94ad'],
    [0,.69,-.027,'#ec3d7c'],[0,1,.196,'#ffdfb6'],[0,.76,.404,'#ffc0b7'],[0,.33,.323,'#f5699b']],
    [.031,.49,.006,'#e04173']);
}
// A pair of narrow, hooked streaks trailing the downward strike.
function slash(T) {
  const p=[],f=[];
  for(let i=0;i<=6;i++) {
    const v=i/6, k=p.length, z=.16+.84*sin(PI*.72*v);
    p.push([0,v,z,RED],[0,v,z-.133*sin(PI*v),RED_L]);
    if(i) f.push(k-2,k-1,k,k-1,k,k+1);
  }
  return shape(T,p,f);
}

// A rolled growing tip with a lit outer ridge. The starting point is
// buried at the foot of the stem, the last turn hooks back into the crown.
function fiddlehead(T) {
  const p=[], f=[];
  for(const [z,y,r] of [[0,0,.068],[.41,.4,.081],[.51,.85,.063],[.38,1.26,.051],
      [.48,1.72,.045],[.735,1.965,.044],[.93,2.01,.04],[1.069,1.899,.038],
      [1.052,1.735,.033],[.935,1.68,.026],[.87,1.748,.019],[.921,1.834,0]]) {
    const k=p.length, dx=z>.94?0:r, dy=z>.94?r:0;
    p.push([0,y-dy,z-dx,'#174637'],[.045,y,z,'#4ba255'],[0,y+dy,z+dx,'#d7e667']);
    if(k) f.push(k-3,k-2,k+1,k-3,k+1,k,k-2,k-1,k+2,k-2,k+2,k+1);
  }
  return shape(T,p,f);
}

function effect(T,kit) {
  const {rule,ramp,mix,rand,clamp}=kit;
  const root=new T.Group(), plants=[];
  for(let i=0;i<3;i++) {
    const rose=kit.copy();
    rose.lod(0);
    rose.root.visible=false;
    root.add(rose.root);
    plants.push({...interval(rule,i),rose,dir:i===0?1:-1,high:[.747,1.206,1.155][i]});
  }
  const paint=kit.paint('#ffffff');
  paint.vertexColors=true;
  const batches=[];
  function batch(g,n) {
    const b=kit.many(g,paint,n);
    root.add(b); batches.push(b);
    return b;
  }
  const roots=batch(runner(T),12), splits=batch(crack(T),10);
  const leaves=batch(blade(T),46), shoots=batch(fern(T),26), flowers=batch(flower(T),9);
  const soil=batch(chip(T),56), petals=batch(torn(T),30), trails=batch(slash(T),2);
  const curls=batch(fiddlehead(T),14);
  const pos=[0,0,0],turn=[0,0,0],size=[1,1,1],opt={turn,size,color:new T.Color()};
  function put(b,x,y,z,angle,h,l,age=0,spin=0,tone=0) {
    pos[0]=x; pos[1]=y; pos[2]=z;
    turn[0]=angle; turn[1]=spin;
    size[0]=b===splits ? h : 1; size[1]=h; size[2]=l;
    // Cool shadow foliage, yellow-green new growth and purple bracts.
    const red=tone===1?.14:tone===2?1.18:tone===3?.64:1;
    const green=tone===1?.43:tone===3?.115:tone===4?.54:1;
    const blue=tone===1?.9:tone===2?.55:tone===3?4.8:1;
    opt.color.setRGB(mix(red,1.85,age),mix(green,.49,age),mix(blue,.42,age));
    b.put(pos,opt);
  }
  const wilt=rule.until-.9;
  // The travelling arches lead the shoots. They dive away to leave the
  // gaps clear when the jaws appear. Distances are fractions of the run.
  const crests=[
    // start, finish, delay, span, height
    [0,.28,0,2.24,1.48], [.137,.47,.018,1.88,1.74],
    [.07,.35,.195,1.64,1.18], [.321,.69,-.056,2.49,1.57],
    [.518,.826,.027,1.91,1.21], [.622,1.04,-.023,2.19,1.77]
  ];
  // Both sickle tips meet the road here in the planted pose.
  const stabZ=1.979;
  function groundRun(t,s) {
    const from=stabZ, far=rule.spot(s,2), run=far-from, duration=plants[0].land-rule.stab;
    const clock=t-rule.stab, age=ramp(t,wilt+.09,wilt+.49);
    for(let j=0;j<crests.length;j++) {
      const row=crests[j], start=row[0], finish=row[1];
      const u=clamp((clock-duration*start-row[2])/(duration*(finish-start)+.158));
      if(!u || u===1) continue;
      const front=from+run*mix(start,finish,u*(2-u));
      const span=min(row[3],front-from);
      const h=.945*row[4]*sin(PI*u)**.73*(1+.035*sin(29*u));
      const at=front-span;
      put(roots,-1.12+.128*(j%3),s.ground(at),at,0,h,span,0,0,j===2?1:0);
    }
    // Uneven torn paving. Each fracture throws up a different handful
    // of leaves, with an occasional second flush on the near bank.
    let prev=from;
    for(let j=0;j<10;j++) {
      const end=from+run*(j===9?1:(j+.66+.68*rand(j,9))/10);
      const at=prev, len=end-at;
      prev=end;
      const lag=clock-duration*(at-from)/run;
      const sink=ramp(t,wilt+.17,rule.until-.16*rand(j));
      if(lag<=0 || sink===1) continue;
      const y=s.ground(at), grow=clamp(lag*run/(duration*len));
      put(splits,.013,y,at,0,(1-sink)*min(1,grow*4),len*grow*1.05);
      burst(lag,at,y,3,j,.51,.69,false);
      const heap=rand(j,5), spot=at+len*(.12+.57*heap);
      for(let k=0;k<3;k++) {
        const a=lag-.104*rand(j,k+30)-.018*k;
        if(a<=0) continue;
        const near=k===2, d=k===0?-1:1;
        const h=(near?.114+.268*heap:.17+.435*heap)*ramp(a,0,.104)*(1-sink)
          *(1+.124*sin(38*a)*Math.exp(-5*a)+.038*sin(11*a+j));
        const angle=d*(.26+.73*rand(j,k)+.15*sin(10*a+j)+.45*age);
        put(k===1?shoots:leaves,near?.09:-.52,y,spot+.077*k,angle,h,d*h,age,0,near?1:j%4);
      }
    }

    // Large fans at the back grow in knots centred on the marks.
    // The upper canopy curls away from the escape lanes.
    for(let j=0;j<8;j++) {
      const i=j>>1, d=j%2?1:-1;
      const centre=i===3?mix(from,rule.spot(s,0),.38):rule.spot(s,i);
      const z=centre+d*(.106+.319*rand(j,24));
      const y=s.ground(z), x=-1.16+.285*rand(j,13);
      const a=clock-max(0,duration*(centre-from)/run-.143+.186*rand(j,26));
      if(a<=0) continue;
      const sink=ramp(t,wilt+.091*rand(j,45),rule.until-.07);
      const pulse=sin(28*a)*Math.exp(-5*a), sway=sin(6*a+j*2);
      const lift=(1-sink)*ramp(a,0,.134)*(1+.23*pulse+.035*sway);
      const height=(1.03+.68*rand(j,12))*lift;
      const bend=d*(.041+.19*rand(j,3)+.139*sway+.49*age);
      const coil=lift*(.55+.297*rand(j,18));
      put(curls,-.48,y,z,bend-.18*d,coil,d*.65*lift,age,0,j===3?3:2);
      put(leaves,x+.095,y,z,bend+.18*d,height,d*height*.91,age,0,j%3===0?3:1);
      if(j%4!==1) put(roots,x+.16,y,z-.43,0,.61*height,.96*lift,age,0,1);
      for(let k=0;k<2;k++) {
        const v=a-.042*k-.039*rand(j,2+k);
        if(v<=0) continue;
        const spread=ramp(v,0,.168);
        const angle=d*(.39*k-.49+.91*(1-spread)+.32*pulse+.14*sway+.62*age);
        const h=height*spread*(k===0?.63+.34*rand(j,32):.39+.32*rand(j,34));
        put(shoots,x+.26+k*.11,y,z,angle,h,d*h*.79*spread,age,0,k===0?0:2);
      }
      if(j===2 || j===4 || j===7) {
        const bloom=.194*lift*ramp(a,.167,.246)*(1-age);
        const turn=bend-.18*d;
        put(flowers,-.45,y+2*coil*cos(turn)-d*.61*lift*sin(turn),
          z+2*coil*sin(turn)+d*.61*lift*cos(turn),turn,bloom,bloom,age,0,4);
      }
    }
  }

  function burst(age,z,y,n,key,width,height,petal,paired=false) {
    if(age<0 || age>(petal?.65:.435)) return;
    for(let j=0;j<n;j++) {
      const v=age/((petal?.405:.231)+rand(key,j)*.2);
      if(v>=1) continue;
      const side=j%2?1:-1;
      const h=4*v*(1-v), r=rand(j,key+42);
      const size=(.098+.218*r)*(1-v*v);
      const dz=width*side*(.21+rand(j,key+12)*.77)*(1-(1-v)**2);
      const dy=h*height*(.26+.73*r);
      put(petal?petals:soil,paired?(j%4<2?.91:-.91):-.75+.27*r,y+.035+dy,z+dz,side*(j+v*5),size,size,0,v*3+j);
    }
  }

  function grow(t,s,i,w) {
    const {rose,land,bite,end,area,high,dir}=w;
    const {J,root:r}=rose;
    r.visible=t>=land && t<rule.until;
    if(!r.visible) return;
    rose.rest();
    const z=rule.spot(s,i), ground=s.ground(z);
    const age=t-land;
    const emerge=ramp(age,0,.104);
    const spring=sin(PI*ramp(age,.047,.293));
    const sway=sin(17*age+i)*ramp(age,.18,.32);
    const curl=ramp(t,wilt+i*.046,wilt+.52);
    const sink=ramp(t,wilt+.18+.034*i,rule.until);
    const dive=ramp(t,bite-.118,bite-.039)*(1-ramp(t,end-.04,end+.258));
    const snap=ramp(t,bite-.06,bite)*(1-ramp(t,end+.063,end+.329));
    const squash=sin(PI*ramp(t,bite-.025,bite+.114));
    const stretch=max(.001,emerge*(1-sink));
    const fat=i===0, giant=i===1;
    const recoil=giant?ramp(age,.215,.455)*(1-dive):0;
    const width=fat?1.13:giant?.97:.81;
    const tall=mix(high+(giant?.062:.086)*spring,1,dive);
    const scale=stretch*(tall-(giant?.283:.11)*squash);
    const reach=stretch*mix(width,1+.074*squash,dive);
    r.position.set(-.295,ground-.29*sink,z);
    r.scale.set(.74*stretch,scale,dir*reach);
    // Only the central jaw crosses the road centreline. Distribute the
    // reach over the links, keeping its roots and both side buds planted.
    const press=giant?ramp(t,bite-.053,bite)*(1-ramp(t,bite+.01,bite+.062)):0;
    J.root.position.x+=.10*press;
    J.stem.position.x+=.30*press;
    J.neck.position.x+=.26*press;
    J.head.position.x+=.20*press;
    const tint=(fat?.071:giant?.033:.096)*(1-curl);
    rose.flash.set(mix(fat?.96:.32,.71,curl),mix(giant?.44:.068,.376,curl),
      mix(fat?.026:giant?.41:.87,.144,curl),tint+.65*curl);

    // Low and hungry, tall and winding back, or crooked and impatient.
    // Both ends face the centre. Air bites never get a damage streak.
    const peck=i===2 ? ramp(age,.135,.18)*(1-ramp(age,.202,.269))
                        +ramp(age,.305,.352)*(1-ramp(age,.375,.457)) : 0;
    const lean=(fat?-.65:giant?-.41:-.93)+.104*sway;
    const arch=(fat?.91:giant?.61:1.04)-.127*spring;
    const tip=(fat?-.42:giant?-.16:-.51)-.105*sway;
    const a=mix(lean-.39*curl-.26*recoil,-1.377,dive);
    const b=mix(arch+.167*curl-.33*recoil,0,dive);
    const c=mix(tip+.184*peck-.221*recoil,1.377,dive);
    const lunge=ramp(t,bite-.109,bite-.05)*(1-ramp(t,end-.04,end+.258));
    const look=(fat?-.87:giant?-1.31:-.29)+.12*sway+.15*spring+.33*peck;
    const aim=mix(look-.25*recoil+1.79*curl,PI/2,lunge);
    const gape=Math.asin(area.r/(.659*1.42))-(fat?.047:giant?.209:.262);
    const half=mix(.09,gape,ramp(age,.006,.098)*(1-snap)*(1-.59*curl)*(1-peck));
    J.root.rotation.x=a;
    J.stem.rotation.x=b-a;
    J.neck.rotation.x=c-b;
    J.head.rotation.set(aim-c,(fat?.11:giant?.32:.173)*(1-dive),i===2?.32*(1-dive):0);
    J.head.scale.set(1, mix(fat?1.27:giant?1:.86,1,dive),1);
    J.top.rotation.x=-half;
    J.jaw.rotation.x=half;
    burst(age,z,ground,11,101+i,1.14,1.38,false);
    burst(t-bite,z,ground,8,121+i,.96,.83,false);
    burst(t-bite,z,ground,10,131+i,1.08,1.81,true);
    const spent=ramp(t,wilt,wilt+.49);
    for(let d=-1;d<=1;d+=2) {
      // The base leaves unfold behind the mark. Their longest points
      // still fall short of the gap between two neighbouring flowers.
      for(let j=0;j<3;j++) {
        const f=ramp(age,.019+j*.021,.149+j*.018);
        const size=f*(1-sink)*(.709+.181*j+.136*rand(i,j+d));
        const ang=d*(.16+.098*sin(9*age+d*4+j+i)+f*(1.087-.343*j)+.147*spring+.185*spent-.23*squash);
        put(leaves,-.64-.04*j,ground+.12*j*stretch,z+.073*d,ang,size,d*size,spent,0,j===2 && d===dir ? 1 : 0);
      }
      if(t>=bite && t<end) {
        const live=(t-bite)/(end-bite);
        put(trails,-.396,ground+area.y0,z,0,(area.y1-area.y0)*(1-live)**1.35,d*area.r);
      }
      const arm=d>0?J.armA:J.armB;
      const top=d>0?J.budA:J.budB;
      const lip=d>0?J.lipA:J.lipB;
      const wait=d>0?.054:.103;
      const nip=ramp(t,bite+wait-.057,bite+wait)*(1-ramp(t,end+.073,end+.32));
      const wave=sin(age*12+d*2+i);
      const chatter=ramp(sin(age*(28+4*i)+3.6*d+i),-.68,.32);
      const open=(1-nip)*(.035+.88*chatter)*(1-curl);
      const length=max(.001,ramp(age,0,.28+.045*d)*(1-.76*curl));
      // Keep the chattering buds out of the main gape, even in profile.
      const armHeight=(fat?(d>0?.66:.87):giant?.767:.84)+.058*wave;
      const armWidth=fat?.87:giant?.97:.91;
      arm.scale.set(length,length*armHeight,length*armWidth);
      top.scale.setScalar(1.905);
      lip.scale.setScalar(1.905);
      const hook=ramp(age,.054,.225)*(1-sink)*(1-.83*spent);
      const whip=ramp(t,bite-.07,bite+.042)*(1-ramp(t,end,end+.218));
      const bend=d*(.024+.068*wave-.34*whip-.65*spent);
      put(curls,-.571,ground,z,bend,hook*(.62+.304*rand(i,d+2)),hook*d*(.79+.085*wave),spent);
      arm.rotation.x=d*(.008+.063*wave-.204*nip-.197*curl);
      const angle=d*(-.026+.18*wave-.68*nip+.9*curl);
      const blossom=.218*ramp(t,2.8+.049*i+.036*d,3.051+.047*i)*(1-ramp(t,wilt,wilt+.39));
      if(blossom>0) {
        const h=(d>0?.83:1.04)*armHeight, offset=.818*armWidth*d, a=arm.rotation.x;
        put(flowers,-.38,ground+scale*(.067+length*(h*cos(a)-offset*sin(a))),
          z+reach*dir*length*(offset*cos(a)+h*sin(a)),angle,blossom,blossom,spent,0,d===dir?4:0);
      }
      top.rotation.x=angle+open;
      lip.rotation.x=angle-open;
    }
  }
  function draw(t,s,now) {
    for(let j=0;j<batches.length;j++) batches[j].start();
    if(t>=rule.stab && t<rule.until) {
      groundRun(t,s);
      burst(t-rule.stab,stabZ,s.ground(stabZ),12,33,.93,.92,false,true);
      burst(t-(rule.time-.59),stabZ,s.ground(stabZ),9,91,.76,.73,false,true);
    }
    for(let i=0;i<3;i++) grow(t,s,i,plants[i]);
    for(let j=0;j<batches.length;j++) batches[j].end();
  }
  return {root,draw};
}
return effect;
})();
