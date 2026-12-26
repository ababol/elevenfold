// Level 4: how the elite moves, and what one sees of its big attack. By Astra. ATTACKS: rules/elite-attacks.js. Loaded by view/elite.js
import {RED, RED_L} from './elite.js';
const rule = ATTACKS['04'];
// Extract the boundaries of this rule's single moving hit window once.
function first(lo, hi, test) {
  for (let i=0;i<54;i++) {
    const mid=(lo+hi)/2;
    if (test(mid)) hi=mid; else lo=mid;
  }
  return hi;
}
const brake=first(0,rule.stuck,t=>rule.way(t)>=rule.run);
const go=first(0,brake,t=>rule.danger(t).length>0);
const bite=first(brake,rule.stuck,t=>!rule.danger(t).length);
const hit=rule.danger(go)[0];
const stop=rule.stuck, free=rule.time-.3;
export const sawRun = {go, brake, bite, stop, free, hit,
  axle:hit.z-rule.way(go)+.15*hit.r,
  height:hit.y0+.463*(hit.y1-hit.y0)};

export const size = {hw: 32, h: 68, aim: 36}, stride = 1.84;
export const hits = {strike: .7, special: go, drop: .9};
export const clips = {
  arrive: {time: 1.8}, idle: {time: 4, loop: true},
  walk: {loop: true, stride, speed: 1.9, time: stride/1.9},
  strike: {time: 1.2, blend: .1}, special: {time: rule.time, blend: .1},
  hurt: {time: .35, blend: .05},
  dazed: {time: 2.4, loop: true}, fall: {time: 1.5, blend: .08}
};
const {sin, cos, PI, sqrt, max} = Math, TAU = 2*PI;
const legs = [['L',true],['R',true],['L',false],['R',false]];
export function rotation(t) {
  // Opposed rotations. Integrate a linear spin-up, constant speed, then lock.
  const onset=.166, spinEnd=go-.042;
  const seconds=(spinEnd-onset)/2 + brake-spinEnd + (bite-brake)/2;
  const elapsed=t<spinEnd ? max(0,t-onset)**2/(2*(spinEnd-onset))
    : t<brake ? (spinEnd-onset)/2+t-spinEnd
    : seconds-max(0,bite-t)**2/(2*(bite-brake));
  return TAU*8*elapsed/seconds;
}

export function pose(J, clip, t, s, H) {
  const {step, limb, ramp, mix, ring} = H;
  const up = (a,b) => ramp(t,a,b);
  const pulse = (a,b,c,d) => up(a,b)*(1-up(c,d));
  // Absolute pitch for the spine, the neck, the skull and the saw palms.
  let y=0, z=0, x=0, spine=0, neck=0, skull=0, saw=0, jaw=0, tail=0, bell=0, ears=0;
  let reachOut=0, roll=0, turn=0, pin=0;
  // Forward offset, lift and pitch of each shoe
  const feet = [[.305,0,0],[-.105,0,0],[-.275,0,0],[.135,0,0]];
  if (clip==='idle') {
    neck = -.049*pulse(0,.92,1,1.97);
    skull = -.063*pulse(.13,1.03,1.14,2.1);
    bell = .116*pulse(.29,1.16,1.24,2.2);
    ears = .48*pulse(2.42,2.55,2.57,2.87);
    tail = -.38*pulse(3.21,3.43,3.46,3.95);
  }
  if (clip==='walk') {
    const p=s.run/stride, a=p*TAU;
    for (let i=0;i<4;i++) {
      const f=step(p+[0,.5,.21,.71][i],.59,stride);
      feet[i]=[f.z+(i<2 ? .048:-.045),f.y*(i<2 ? .237:.183),f.y*(.18+.46*cos(PI*f.t))];
    }
    y=-.058-.047*cos(2*a-.9);
    x=.074*sin(a+.27);
    spine=.037*sin(2*a+.15);
    neck=.041*sin(2*a-.84);
    skull=.061*sin(2*a-1.42);
    bell=.21*sin(2*a-2.29);
    tail=-.28-.14*sin(2*a-1.94);
  }
  if (clip==='arrive') {
    const stepIn=up(0,.62), rise=pulse(.25,.79,1.13,1.53);
    const stamp=pulse(1,1.18,1.22,1.64);
    z=-.43*(1-stepIn)-.14*rise;
    y=-.295*(1-stepIn)-.117*rise-.135*stamp;
    spine=.16*(1-stepIn)-.397*rise+.099*stamp;
    neck=.6*(1-stepIn)-.48*rise+.19*stamp;
    skull=.54*(1-stepIn)-.715*pulse(.38,.805,1.03,1.45)+.172*stamp;
    jaw=.53*pulse(.51,.758,1.071,1.31);
    bell=.58*pulse(.56,.91,1.16,1.55)-.18*pulse(1.48,1.61,1.61,1.8);
    tail=-.94*rise; ears=.45*rise;
    for(let i=0;i<4;i++) {
      const f=up([.35,0,.03,.43][i],[1.175,.41,.42,.71][i]), k=sin(PI*f);
      feet[i][0]+=-.62*(1-f)+(i<2 ? .16:0)*k;
      feet[i][1]=k*(i===0 ? .68:.171)+ (i===1 ? .37*rise:0);
      feet[i][2]=k*(i===0 ? .67:.3);
    }
  }
  if (clip==='strike') {
    const brace=pulse(0,.17,.18,.333), coil=pulse(.116,.465,.654,.819);
    const lift=pulse(.68,.81,.873,1.2), thrust=pulse(.648,.786,.839,1.2);
    const snap=ring(t-.7,46,16)*up(.68,.704)*(1-up(1,1.18));
    z=-.314*coil+.195*thrust;
    y=-.174*coil-.062*lift-.035*snap;
    spine=-.08*brace+.144*coil-.184*lift;
    neck=-.126*brace+.938*coil-.331*lift;
    skull=-.18*brace+.807*coil-.625*lift-.062*snap;
    saw=1.758*pulse(.216,.506,.664,.814)-.21*lift;
    tail=-.8*pulse(.174,.43,.728,1.11);
    reachOut=.172*coil; ears=.49*coil; jaw=.23*lift;
    bell=-.78*coil+.7*pulse(.718,.873,.891,1.16);
    const plant=pulse(.116,.346,.73,1.094);
    feet[0][0]-=.349*plant;
    feet[0][1]=.272*lift+.165*sin(PI*plant); feet[0][2]=.44*lift;
    feet[1][1]=.16*lift;
  }
  if (clip==='special') {
    // Lift one foreleg then rake back. The two blades gather speed overhead.
    const rear=pulse(.03,.31,.43,.74), paw=up(.09,.669), k=sin(PI*paw);
    const lower=up(.42,go-.09), launch=up(go-.109,go);
    const runStride=3.9, phase=rule.way(t)/runStride, a=phase*TAU;
    const brakePose=up(brake,brake+.155), running=launch*(1-brakePose);
    const release=up(free,free+.116), down=lower*(1-release);
    const caught=up(bite-.098,stop-.078)*(1-release);
    const jam=up(bite-.048,stop-.064)*(1-up(stop-.013,stop+.18));
    const tug=pulse(stop+.091,stop+.236,stop+.269,stop+.349)
             +1.24*pulse(stop+.394,stop+.558,stop+.604,stop+.708);
    const pop=pulse(free,free+.116,free+.139,rule.time);
    const stall=brakePose*(1-release);
    const bounce=pulse(stop+.127,stop+.185,stop+.191,stop+.265);
    spine=-.31*rear+.121*down+.071*cos(a-.39)*running
          +.088*stall+.36*jam-.216*tug+.079*bounce-.23*pop;
    y=-.123*rear-.211*down+(.078-.058*sin(2*a+.04))*running
      -.062*stall+.168*jam+.085*tug-.08*bounce-.06*pop;
    z=-.21*rear-.35*lower*(1-launch)-.131*down+.159*jam-.208*tug-.242*pop;
    neck=-.291*rear+.756*down+.274*caught+.058*jam+.137*tug-.321*pop;
    skull=-.331*rear+.453*down-.226*caught-.065*jam+.018*tug-.526*pop;
    saw=2.58*up(.49,go)*(1-release)-.175*caught-.131*pop;
    reachOut=.07*down-.04*caught;
    tail=-.31*rear-.98*down-.101*sin(a)*running-.48*jam+.92*tug-.49*pop;
    ears=-.49*down+.68*tug-.6*pop;
    jaw=.217*rear+.237*tug+.424*pulse(free-.011,free+.099,free+.139,rule.time);
    bell=.475*down+.114*sin(a)*running-.783*stall-.307*caught+.92*tug+.624*pop;
    feet[0]=[.305-.46*paw+.251*k,.712*k,.775*k];
    feet[1][1]=.215*rear;
    for(let i=0;i<4;i++) {
      const fore=i<2;
      const f=step(phase+[.008,.208,.508,.708][i],.304,runStride);
      const flex=sin(TAU*f.t)*f.y;
      const swing=[f.z+(fore ? -.219 : -.39)-(fore ? .14 : .18)*flex,
        f.y*(fore ? .292 : .358),f.y*(.235+.78*cos(PI*f.t))];
      // Brace on the irons, buck over the planted saw, kick, then land.
      const off=up(free-.023+i*.056,free+.108+i*.056);
      const high=fore ? 0 : jam;
      const brace=[(fore ? (i===0 ? -.051 : -.365) : (i===2 ? -.502 : -.104))-.31*high,
        (i===2?1.063:.843)*high, .922*high];
      const rest=i===0 ? .305:feet[i][0];
      feet[i][0]=mix(mix(mix(feet[i][0],swing[0],launch),brace[0],brakePose),rest,off);
      feet[i][1]=mix(mix(feet[i][1],swing[1],launch),brace[1],brakePose)
                +(fore ? .31:.137)*sin(PI*off);
      feet[i][2]=mix(mix(feet[i][2],swing[2],launch),brace[2],brakePose)
                +(fore ? .48:.23)*sin(PI*off);
    }
    const spin=t<bite ? rotation(t) : 0;
    J.sawL.rotation.x=spin-.256*caught+.106*tug;
    J.sawR.rotation.x=-spin-.256*caught-.106*tug;
    // The second wrench is so hard that one hoof slips off the deck.
    const slip=pulse(stop+.4,stop+.581,stop+.599,stop+.725);
    feet[0][1]+=.33*slip;
    feet[0][2]+=.77*slip;
    feet[0][0]-=.238*slip;
    pin=up(go-.157,go)*(1-up(free-.042,free));
  }
  if (clip==='hurt') {
    const k=pulse(0,.084,.093,.35);
    y=-.099*k; z=-.184*k; spine=-.087*k;
    neck=-.249*k; skull=-.46*pulse(.017,.121,.121,.35);
    jaw=.21*k; bell=.49*pulse(.077,.16,.165,.35);
  }
  if (clip==='dazed') {
    const a=TAU*t/2.4;
    y=-.416+.045*cos(2*a); spine=-.33;
    z=-.295; x=.118*cos(a);
    neck=.65+.109*sin(2*a);
    skull=.538+.172*sin(2*a-.876);
    turn=.12*sin(a); roll=.179*cos(a); reachOut=.276;
    bell=-.46+.298*cos(a+.381);
    jaw=.37+.12*sin(2*a); ears=-.641+.21*cos(2*a);
    feet[2][0]=-.55; feet[3][0]=-.064;
  }
  if (clip==='fall') {
    const flinch=pulse(0,.182,.195,.49), buckle=up(.219,.541), crash=up(.546,.876);
    const bounce=pulse(.876,.967,.967,1.139);
    z=-.209*flinch+.076*buckle;
    y=-.093*flinch-.434*buckle-.572*crash+.067*bounce;
    spine=-.117*flinch+.282*buckle-.291*crash+.032*bounce;
    neck=-.272*flinch+.596*buckle-.224*crash-.139*bounce;
    skull=-.438*flinch+.489*buckle-.206*crash-.14*bounce;
    saw=.845*crash; reachOut=.252*buckle;
    tail=-.836*pulse(.287,.588,.689,1.28);
    bell=-1.02*buckle+.224*bounce;
    jaw=.096*crash;
    ears=-.751*up(.552,1.141);
    for(let i=0;i<4;i++){
      const d=i<2 ? buckle:crash;
      feet[i][0]+=(i<2 ? .18:-.862)*d;
      feet[i][1]=.094*sin(PI*d);
    }
  }

  J.body.position.x+=x; J.body.position.y+=y; J.body.position.z+=z;
  J.body.rotation.x=spine;
  J.neck.position.z+=reachOut;
  J.neck.rotation.x=neck-spine;
  J.head.rotation.set(skull-neck,turn,roll);
  J.rack.rotation.x=saw;
  J.bell.rotation.x=bell;
  J.tail.rotation.x=tail;
  J.jaw.rotation.x=jaw;
  J.earL.rotation.x=J.earR.rotation.x=ears;

  // If a planted shoe would pull a leg straight, give at the shoulder.
  const targets=legs.map(([side,fore],i)=>{
    const hip=(fore?'front':'rear')+side, k=(fore?'knee':'hock')+side, foot=(fore?'fore':'hind')+side;
    const [u,h,v]=H.rest(foot), [dz,dy,pitch]=feet[i];
    const goal=[u,h+dy,v+dz], [a,b,c]=H.now(hip);
    const reach=fore ? 1.507 : 1.466;
    J.body.position.y-=max(0,b-goal[1]-sqrt(max(0,reach*reach-(a-u)**2-(c-goal[2])**2)));
    return {hip,k,foot,goal,pitch};
  });
  if (pin) {
    // Fix the cutting edge to the road even as the shoulders pitch over it.
    const [,ay,az]=H.now('sawL');
    const dy=(sawRun.height-.26*up(bite-.036,stop-.068)-ay)*pin;
    const dz=(sawRun.axle-az)*pin;
    J.neck.position.y+=cos(spine)*dy+sin(spine)*dz;
    J.neck.position.z+=cos(spine)*dz-sin(spine)*dy;
  }
  for (const {hip,k,foot,goal,pitch} of targets)
    limb(hip,k,H.rest(foot),goal,{foot,pitch});
}

/* ---------- its big attack ---------- */
export const effect = (() => {
const {PI, sin, cos, min, max} = Math, TAU=2*PI;
const {go, brake, bite, stop, free, hit, axle}=sawRun;
const ivory='#fff6cd', gold='#ffbd48', amber='#e87d22', walnut='#301b1b';
function effect(T, kit) {
  const {rule, ramp, rand, mix, paint}=kit;
  const root=new T.Group();
  // One strip of colour per facet, all sharing a dynamic vertex buffer.
  function batch(capacity, order) {
    const geom=new T.BufferGeometry(), material=paint('#ffffff',{alpha:.999});
    material.vertexColors=true;
    const pos=new T.BufferAttribute(new Float32Array(capacity*9),3);
    const rgb=new T.BufferAttribute(new Float32Array(capacity*9),3);
    geom.setAttribute('position',pos);
    geom.setAttribute('color',rgb);
    const mesh=new T.Mesh(geom,material), color=new T.Color();
    mesh.renderOrder=order;
    mesh.frustumCulled=false;
    root.add(mesh);
    let i=0;
    return {
      start(){i=0;},
      ink(c){color.set(c);},
      fade(c,d,k){color.set(c).lerp(tint.set(d),k);},
      point(x,y,z){
        pos.setXYZ(i,x,y,z);
        rgb.setXYZ(i++,color.r,color.g,color.b);
      },
      end(alpha){
        mesh.visible=i>0 && alpha>0;
        material.opacity=alpha;
        geom.setDrawRange(0,i);
        pos.needsUpdate=rgb.needsUpdate=true;
      }
    };
  }
  const tint=new T.Color(), disk=batch(256,2), edge=batch(384,3), road=batch(512,1);
  let cx=0,cy=0,cz=0,ry=0,rz=0;
  function polar(b,a,r) {
    b.point(cx,cy+ry*r*cos(a),cz+rz*r*sin(a));
  }
  function sector(b,a,d,l,h,l2,h2) {
    polar(b,a,l); polar(b,a,h); polar(b,d,h2);
    polar(b,d,h2); polar(b,d,l2); polar(b,a,l);
  }
  function wheel(t,s,hub,live){
    const speed=ramp(t,.235,go-.16)*(1-ramp(t,bite-.105,bite+.018));
    disk.start(); edge.start();
    if(speed>0){
      const size=.79+.21*speed;
      // The leading and trailing edges reach the two sides of the hit interval.
      const cutting=ramp(t,go-.125,go)*(1-ramp(t,bite,bite+.018));
      const radius=(hit.y1-hit.y0)*.5;
      cz=mix(hub[2],rule.way(t)+hit.z,cutting);
      cy=mix(hub[1],s.ground(cz)+hit.y0+radius,cutting);
      rz=mix(radius*size,hit.r,cutting);
      ry=mix(radius*size,radius,cutting);
      // Opposite curls on the near and far faces, separated by the wooden skull.
      for(let side=-1;side<=1;side+=2){
        cx=side*(hub[0]+.084);
        const phase=side*rotation(t)*.49;
        for(let i=0;i<32;i++){
          const a=phase+TAU*i/32, d=a+TAU/32;
          disk.ink(live?'#a50b18':'#b78847');
          polar(disk,a,0); polar(disk,a,.735); polar(disk,d,.735);
          disk.ink(live?RED:ivory);
          sector(disk,a,d,.735,.91,.735,.91);
        }
        // Raked teeth and a sharp crescent of reflected light on each bevel.
        if(side<0)continue;
        const step=side*TAU/9;
        for(let i=0;i<9;i++){
          const a=phase+i*step;
          edge.ink(live?RED:gold);
          sector(edge,a,a+.59*step,.76,.874,.768,1);
          sector(edge,a+.59*step,a+step,.768,.855,.76,.874);
          edge.ink(live?RED_L:ivory);
          polar(edge,a,.873); polar(edge,a+.59*step,1); polar(edge,a+.36*step,.864);
        }
        for(let i=0;i<3;i++){
          edge.ink(ivory);
          for(let j=0;j<9;j++){
            const a=phase+TAU*i/3+step*.18*j;
            sector(edge,a,a+step*.18,.741+.06*j/9,.804,.741+.06*(j+1)/9,.804);
          }
        }
      }
    }
    disk.end(speed*.25); edge.end((live ? .54 : 0)+speed*(live ? .46 : .93));
  }
  const N=48;
  const groove=new Float32Array(N+1);
  // When the teeth reached each plank, found from the movement rule.
  for(let i=0;i<=N;i++){
    let lo=go,hi=stop;
    for(let k=0;k<24;k++){
      const m=(lo+hi)/2;
      if(rule.way(m)<rule.way(stop)*i/N)lo=m;else hi=m;
    }
    groove[i]=hi;
  }
  function kerf(t,s){
    road.start();
    const length=rule.way(stop),dist=rule.way(t);
    for(let i=0;i<N && i*length/N<dist;i++){
      const z=axle+length*i/N, end=axle+min(dist,length*(i+1)/N);
      const y=s.ground(z)+.017, h=s.ground(end)+.017;
      const cool=ramp(t-groove[i],.06,.87);
      const splinter=rand(i,18);
      const tip=.04+.143*splinter;
      const side=.17+.38*rand(i,14);
      road.fade(gold,'#714225',cool);
      road.point(side,y+.018,z);road.point(side,h+.019,end);
      road.point(side+.11,y+tip,z-.37*splinter);
      road.fade(ivory,'#492925',cool);
      road.point(side,y+.018,z);road.point(side+.11,y+tip,z-.37*splinter);
      road.point(side+.16,y+.013,z-.11*splinter);
      const w=.155+.122*rand(i,0), v=.155+.122*rand(i+1,0);
      for(let j=0;j<3;j++){
        const a=j===0?1:j===1?.71:.29;
        const b=j*.028;
        if(!j) road.ink(walnut);
        if(j===1)road.fade(amber,'#583223',cool);
        if(j===2)road.fade(ivory,'#241820',min(1,cool+.38*rand(i,17)));
        road.point(.35-w*a,y+b,z);road.point(.35+w*a,y+b,z);road.point(.35+v*a,h+b,end);
        road.point(.35+v*a,h+b,end);road.point(.35-v*a,h+b,end);road.point(.35-w*a,y+b,z);
      }
    }
    road.end(1-ramp(t,free,rule.until));
  }
  // Flattened, split tongues of fire swept back by the teeth.
  const spray=batch(540,4);
  function plume(z,y,reach,rise,width,curve,colour) {
    spray.ink(colour);
    let pz=z, py=y, pw=.006;
    for(let i=1;i<=9;i++){
      const u=i/9, nz=z-reach*(.32+.68*u)*u;
      const ny=y+rise*u*(1+curve*(1-u)), nw=width*(1-u)*sin(PI*u);
      spray.point(.572,py,pz-pw);spray.point(.572,py,pz+pw);spray.point(.572,ny,nz+nw);
      spray.point(.572,ny,nz+nw);spray.point(.572,ny,nz-nw);spray.point(.572,py,pz-pw);
      pz=nz;py=ny;pw=nw;
    }
  }
  // Faceted splinter, with a bright cut along one edge.
  const chipGeom=new T.BufferGeometry();
  chipGeom.setAttribute('position',new T.Float32BufferAttribute([
    0,0,-.7, 0,.44,.17, .35,.12,.08, 0,-.32,-.05, -.35,.12,.08, 0,.28,.62
  ],3));
  chipGeom.setIndex([0,2,1,0,3,2,0,4,3,0,1,4,1,2,5,2,3,5,3,4,5,4,1,5]);
  chipGeom.setAttribute('color',new T.Float32BufferAttribute([
    .32,.19,.1, 1,1,1, 1,.72,.44, .44,.29,.12, .78,.51,.28, 1,1,.87
  ],3));
  const chipMaterial=paint('#fff');
  chipMaterial.vertexColors=true;
  const chips=kit.many(chipGeom,chipMaterial,64);
  root.add(chips);
  const at=[0,0,0],turn=[0,0,0],size=[1,1,1],shape={turn,size,color:ivory};
  function shard(x,y,z,angle,length,width,c,twist){
    at[0]=x; at[1]=y; at[2]=z;
    turn[0]=angle; turn[1]=twist; turn[2]=twist*.6;
    size[0]=width;size[1]=width;size[2]=length;
    shape.color=c;
    chips.put(at,shape);
  }
  function grind(t,s,hub){
    chips.start();
    spray.start();
    if(t>.29 && t<go){
      // A few strokes at the crossing of the blades before the first cut.
      const strength=ramp(t,.29,.57)*(1-ramp(t,go-.09,go));
      for(let i=0;i<11;i++){
        const u=(t*5+rand(i,4))%1, a=TAU*rand(i,3);
        const d=.47+u*(.29+rand(i,5)*.62), k=(1-u)*strength;
        shard(.554,hub[1]-sin(a)*d,hub[2]+cos(a)*d,a,k*.49,k*.091,i%3?gold:ivory,0);
      }
    }
    // Files of sparks issue from the meeting tips, then break away.
    if(t>.31 && t<go){
      for(let j=0;j<2;j++){
        const a=t*3.4+j*PI, sy=hub[1]+.64*cos(a), sz=hub[2]+.64*sin(a);
        const intensity=ramp(t,.31,.525)*(1-ramp(t,go-.11,go));
        for(let i=0;i<5;i++){
          const u=(t*4.8+i*.19)%1;
          const ang=a+.81+.158*i, d=.99*u;
          const scale=(1-u)*intensity;
          shard(.559,sy+d*cos(ang),sz+d*sin(ang),ang-PI/2,
            scale*.69,.103*scale,i%2?ivory:gold,0);
        }
      }
    }
    const cut=ramp(t,go,go+.047)*(1-ramp(t,brake,stop));
    const lock=ramp(t,bite-.056,bite+.026)*(1-ramp(t,bite+.045,stop+.074));
    const loose=ramp(t,free,free+.031)*(1-ramp(t,free+.035,free+.169));
    const z=rule.way(t)+axle, y=s.ground(z)+.055;
    if(cut>0){
      const k=cut*(.91+.09*sin(58*t));
      plume(z,y,3.91*k,3.36*k,.178*k,.95,amber);
      plume(z,y,3.51*k,3.14*k,.088*k,1.04,ivory);
      plume(z,y,2.44*cut,1.83*k,.133*k,.72,gold);
      plume(z,y,2.64*cut,.463*k,.097*k,1.32,ivory);
    }
    const firstContact=t<go?0:1-ramp(t,go,go+.091);
    const flash=max(lock*1.52,loose*1.32,cut,firstContact);
    if(flash>0){
      for(let i=0;i<9;i++){
        const a=(i+.45)*PI/9, reach=(.35+.68*rand(i,22))*flash*(.82+.18*cos(t*53+i));
        const w=.103*flash;
        spray.ink(i%2?gold:ivory);
        spray.point(.583,y,z-w);spray.point(.583,y,z+w);
        spray.point(.583,y+sin(a)*reach,z+cos(a)*reach);
      }
    }
    // Ballistic chips are born in road space. They do not follow the animal.
    for(let i=0;i<118;i++){
      const burst=i>=80, release=i>=99;
      const birth=burst ? (release?free:bite)+rand(i,8)*.069 : mix(go,stop,(i+rand(i,1))/80);
      const age=t-birth, life=(.22+rand(i,2)*.34)*(release ? .55 : 1);
      if(age<=0 || age>=life)continue;
      const u=age/life, chip=burst||i%3===0;
      const launchZ=rule.way(birth)+axle;
      const span=burst ? (rand(i,7)-.5)*4.15 : -rand(i,7)*2.21;
      const lift=(.41+rand(i,6)*(burst?1.38:chip?1.85:3.64));
      const heightNow=lift*4*u*(1-u);
      const scale=(1-u*u)*(.58+.42*rand(i,9));
      const angle=chip?TAU*(u+rand(i,4)):Math.atan2(lift*4*(1-2*u),-span+3.4);
      shard(.46+rand(i,5)*.125,s.ground(launchZ)+.07+heightNow,launchZ+span*u,
        angle,scale*(chip ? .386 : .68),scale*(chip ? .244 : .091),
        chip?(i%2?'#e1a35f':'#ffe6ad'):(i%4?gold:ivory),chip?u*3:0);
    }
    // Each failed wrench dislodges a few short curls near the buried tooth.
    for(let i=0;i<10;i++){
      const pull=i<4 ? stop+.191 : stop+.513;
      const u=(t-pull-.043*rand(i,20))/.198;
      if(u<=0 || u>=1)continue;
      const width=(rand(i,11)-.5)*1.6;
      shard(.57,y+u*(1-u)*(.68+rand(i,21)),z-.18+width*u,
        i+u*5,.172*(1-u),.106*(1-u),'#ecbb75',u);
    }
    chips.end();spray.end(.975);
  }
  function draw(t,s,now){
    root.visible=t>=0&&t<rule.until;
    if(!root.visible)return;
    const live=t>=go&&t<bite;
    const hub=now.at('sawL');
    wheel(t,s,hub,live);
    kerf(t,s);
    grind(t,s,hub);
  }
  return {root,draw};
}
return effect;
})();
