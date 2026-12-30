// Level 3: how the elite moves, and what one sees of its big attack. By Astra. ATTACKS: rules/elite-attacks.js. Loaded by view/elite.js
import {RED, RED_L} from './elite.js';
const rule=ATTACKS['03'];
// Read the transitions once. Push starts before the embers can burn.
function firstAfter(start,test) {
  let lo=start,hi=start;
  for(let i=1;i<=128;i++){
    hi=start+(rule.until-start)*i/128;
    if(test(hi)) break;
    lo=hi;
  }
  for(let i=0;i<42;i++){
    const mid=(lo+hi)/2;
    if(test(mid)) hi=mid; else lo=mid;
  }
  return Math.round(hi*1e9)/1e9;
}
const drawIn=firstAfter(0,t=>rule.push(t,null,rule.mouth)<0);
const full=firstAfter(drawIn,t=>rule.push(t,null,rule.mouth)>=0);
const blow=firstAfter(full,t=>rule.push(t,null,rule.near)>0);
const fire=firstAfter(blow,t=>rule.danger(t).length>0);
const cool=firstAfter(fire,t=>!rule.danger(t).length);
const spent=firstAfter(cool,t=>!rule.push(t,null,rule.near));
export const storm={drawIn,full,blow,fire,cool,spent};

export const size = {hw: 32, h: 68, aim: 36}, stride = 1.84;
export const hits = {strike: .7, special: blow, drop: .9};
export const clips = {
  arrive: {time: 1.8}, idle: {time: 4, loop: true},
  walk: {loop: true, stride, speed: 1.9, time: stride/1.9},
  strike: {time: 1.2, blend: .1}, special: {time: rule.time, blend: .1},
  hurt: {time: .35, blend: .05}, dazed: {time: 2.4, loop: true}, fall: {time: 1.5, blend: .08}
};

const {sin,cos,PI,atan2,acos,hypot,min,max} = Math;
const down = [.27,.86,0];
// Pose in the sagittal plane, including when both hands are above the head.
// The elbow stays on the same side of the reach line as we pass vertical.
function reach(J,H,side,front,target,lean,softEnd=0) {
  const [a,b,c] = (front ? ['arm','elbow','paw'] : ['hip','knee','foot']).map(k=>k+side);
  const [,y,z]=H.now(a), [ty,tz,pitch]=target;
  const u=J[b].position,v=J[c].position;
  const l=hypot(u.y,u.z), r=hypot(v.y,v.z);
  let d=min(l+r,max(.01+Math.abs(l-r),hypot(ty-y,tz-z)));
  // A fast sweep needs a little flex even at full extension.
  if(softEnd && d>l+r-softEnd){
    const excess=hypot(ty-y,tz-z)-(l+r-softEnd);
    d=l+r-softEnd*Math.exp(-excess/softEnd);
  }
  const dir=atan2(tz-z,y-ty), sign=front ? 1 : -1;
  let a1=atan2(u.z,-u.y)-dir+sign*acos(H.clamp((l*l+d*d-r*r)/(2*l*d),-1,1));
  let a2=atan2(v.z,-v.y)-dir-sign*acos(H.clamp((r*r+d*d-l*l)/(2*r*d),-1,1));
  // A folded ankle can tuck underneath the chest, but the joint above it
  // has to clear the floor. Let the paw slide in as the weight comes down.
  const limit=front ? .58 : .415;
  if(y-l*cos(atan2(u.z,-u.y)-a1)<limit) {
    a1=atan2(u.z,-u.y)+sign*acos((y-limit)/l);
    a2=atan2(v.z,-v.y)-sign*acos((limit-ty)/r);
  }
  J[a].rotation.x=a1-lean;
  J[b].rotation.x=a2-a1;
  J[c].rotation.x=pitch-a2;
}

export function pose(J, clip, t, s, H) {
  const ease=(a,b)=>H.ramp(t,a,b);
  const pulse=(a,b,c,d)=>ease(a,b)-ease(c,d);
  function keys(...rows) {
    for(let i=1;i<rows.length;i++){
      const [a,...v]=rows[i-1],[b,...w]=rows[i];
      if(t<=b) return v.map((u,k)=>H.mix(u,w[k],ease(a,b)));
    }
    return rows[rows.length-1].slice(1);
  }
  // Body pitch, hip displacement, gaze in world space, jaw and bellows aperture
  let lean=0,dy=0,dz=0,gaze=0,jaw=0,air=0;
  let left=down,right=down,rear=[.24,-1.14,0],brace;
  const rest=[0,0,0,0,0,0];
  if(clip==='idle'){
    air=.071*pulse(.1,1.56,1.66,2.52);
    gaze=.061*pulse(2.62,3.16,3.35,4);
  }
  if(clip==='walk'){
    const a=2*PI*s.run/stride;
    dy=-.068-.047*cos(2*a-.52);
    lean=.035*sin(2*a+.26);
    gaze=.03*sin(2*a-.9);
    air=.033*sin(2*a-1.6);
    J.body.position.x+=.085*sin(a-.14);
    J.head.rotation.y=.048*sin(a+.45);
  }
  if(clip==='arrive'){
    [lean,dy,dz,gaze,jaw,air]=keys(
      [0,.17,-.28,-.21,.35,.04,-.11],[.32,.08,-.13,0,.12,0,-.08],
      [.81,-.65,-.06,-.08,-.43,.67,.193],[1.09,-.59,-.083,-.04,-.31,.61,.138],
      [1.38,.119,-.2,.03,.155,.132,-.132],[1.8,...rest]);
    left=keys([0,.27,.39,0],[.17,.54,.73,.243],[.32,...down],[.87,1.94,1.21,.51],
      [1.1,1.88,1.22,.42],[1.35,...down]);
    right=keys([.32,...down],[.74,1.57,.79,.64],[1.09,1.4,.76,.5],[1.31,...down]);
  }
  if(clip==='strike'){
    // Plant the near hind foot first, then drive the left paw past the muzzle.
    [lean,dy,dz,gaze,jaw,air]=keys([0,...rest],[.115,.084,-.116,-.04,.18,0,-.053],
      [.46,-.418,-.14,-.655,.055,.258,.073],[.556,-.431,-.164,-.84,.136,.32,.083],
      [.7,.218,-.068,-.793,.129,.19,-.084],[.75,.229,-.074,-.79,.215,.084,-.121],
      [.926,.229,-.074,-.79,.215,.084,-.121],[1.2,...rest]);
    // Keep the muzzle above the wrist and the claws ahead of the nose.
    J.head.position.z-=.208*pulse(.566,.7,.88,1.17);
    brace=keys([.055,...rear],[.196,.452,-1.502,.18],[.361,.24,-1.901,0],
      [.944,.24,-1.901,0],[1.083,.455,-1.514,.14],[1.2,...rear]);
    const extended=[.324,1.165,.098];
    left=keys([.1,...down],[.47,3.36,1.32,-.73],[.558,3.39,1.075,-.74],
      [.7,...extended],[.88,...extended],[.96,.724,1.20,.18],[1.046,.586,.99,.25],[1.2,...down]);
    right=keys([.125,...down],[.49,1.312,.21,.67],[.565,1.22,.11,.61],
      [.692,.27,-.036,0],[.88,.27,-.036,0],[1.023,.53,.44,.18],[1.2,...down]);
    const arc=pulse(.554,.634,.634,.70);
    left[1]+=.272*arc;
    left[2]+=.51*arc;
  }
  if(clip==='special'){
    // Keep every sole planted. The haunches sink to let the chest lift.
    [lean,dy,dz,gaze,jaw,air]=keys([0,...rest],
      [drawIn,.153,-.117,.102,.382,.18,-.099],
      [full,-.147,-.149,-.085,-.285,.035,.414],
      [blow-.032,-.159,-.146,-.103,-.301,.014,.426],
      [blow,.008,-.15,-.186,.042,.538,.209],
      [fire,.127,-.154,-.452,.182,.774,-.172],
      [fire+.085,.14,-.126,-.345,.061,.705,-.13],
      [cool,.139,-.161,-.402,.14,.625,-.157],
      [spent,.192,-.168,-.24,.302,.402,.075],
      [spent+.203,.15,-.175,-.051,.577,.331,.154],
      [rule.time,...rest]);
    const puff=pulse(drawIn,full,blow-.025,fire);
    const exhale=pulse(blow-.03,fire,cool,spent);
    const tired=pulse(cool,spent+.163,spent+.25,rule.time);
    const beat=2*PI*(t-fire)/(cool-fire);
    J.head.scale.set(1+.26*puff,1+.145*puff,1+.072*puff);
    J.head.position.y+=.105*puff-.128*tired;
    J.head.position.z+=.105*exhale;
    J.head.rotation.y=.27*exhale*sin(beat-.52);
    J.head.rotation.z=.19*tired;
    gaze+=.048*exhale*sin(beat*2);
    jaw+=.041*exhale*sin(beat*2-.45);
    for(const side of ['L','R']) J['eye'+side].position.z-=.21*pulse(spent,spent+.114,spent+.215,spent+.318);
  }
  if(clip==='hurt'){
    [lean,dy,dz,gaze,jaw,air]=keys([0,...rest],[.081,-.127,-.12,-.222,-.265,.28,-.093],
      [.207,.034,-.11,-.11,.115,.08,.04],[.35,...rest]);
  }
  if(clip==='dazed'){
    const a=2*PI*t/2.4;
    lean=-.474+.073*sin(2*a);
    dy=-.528+.034*sin(a);
    dz=-.116;
    gaze=.414+.196*sin(2*a-.73);
    jaw=.38+.111*cos(2*a);
    air=-.103+.037*sin(a-.9);
    J.head.rotation.z=.273*cos(a);
    J.head.rotation.y=.22*sin(a);
    left=[.858+.134*cos(a),1.08+.19*sin(a),.97+.19*cos(a)];
    right=[.995-.155*cos(a),.79-.14*sin(a),.54-.25*cos(a)];
  }
  if(clip==='fall'){
    // A final intake, a moment off balance, then the hindquarters give way.
    [lean,dy,dz,gaze,jaw,air]=keys([0,...rest],
      [.092,.062,-.14,-.04,.144,.085,-.052],
      [.45,-.934,-.396,-.112,-.491,.744,.264],
      [.637,-.823,-.288,-.24,-.202,.612,.25],
      [.9,.124,-.577,.14,.481,.105,.073],
      [.972,-.023,-.34,.005,.187,.219,.12],
      [1.105,.12,-.565,.099,.49,.036,.036],
      [1.5,.12,-.565,.099,.49,.036,-.176]);
    left=keys([.09,...down],[.414,2.23,.961,.38],[.626,2.014,.553,.82],
      [.864,.27,1.219,0],[.9,.27,1.119,0],[1.14,.27,1.119,0]);
    right=keys([.09,...down],[.437,1.786,.593,.79],[.632,2.396,.827,.294],
      [.891,.27,1.007,0]);
    const sway=pulse(.125,.425,.425,.709)-pulse(.455,.631,.631,.893);
    const flop=ease(.739,.90)-.49*pulse(.9,.983,.983,1.105);
    J.head.rotation.z=.32*sway+.84*flop;
    J.head.rotation.y=-.219*sway+.23*flop;
    J.head.position.y-=.203*flop;
    J.head.position.z+=.158*flop;
    for(const side of ['L','R']) J['eye'+side].position.z-=.21*ease(.764,.874);
  }
  // Clear the cheeks with the inside edge of each bracer on the upswing.
  for(const side of ['L','R']){
    const wrist=side==='L'?left:right;
    const spread=H.ramp(wrist[0],.72,1.96)*(side==='L'?1:-1);
    J['arm'+side].position.x+=.014*spread;
    J['elbow'+side].position.x+=.21*spread;
    J['paw'+side].position.x+=.052*spread;
  }
  J.body.rotation.x=lean;
  J.body.position.y+=dy;
  J.body.position.z+=dz;
  J.head.rotation.x=gaze-lean;
  J.jaw.rotation.x=jaw;
  J.lid.rotation.x=air;
  J.bag.scale.y=1+air*3.54;
  J.bag.rotation.x=air*.345;
  for(const side of ['L','R']){
    if(clip==='walk'){
      for(const front of [true,false]){
        const phase=s.run/stride+(side==='L'?0:.5)+(front?0:.19);
        const f=H.step(phase,.629,stride);
        const foot=(front?'paw':'foot')+side;
        const [x,y,z]=H.rest(foot);
        H.limb((front?'arm':'hip')+side,(front?'elbow':'knee')+side,
          [x,0,z],[x,(front ? .247 : .204)*f.y,z+f.z],
          {foot,pitch:f.y*(.32-.46*f.t)});
      }
    } else {
      reach(J,H,side,true,side==='L'?left:right,lean,clip==='strike' && side==='L' ? .062 : 0);
      reach(J,H,side,false,side==='L' && brace ? brace : rear,lean);
    }
  }
}

/* ---------- its big attack ---------- */
export const effect = (() => {
const {sin,cos,PI,min,max,sqrt}=Math;
const TAU=2*PI;
const {drawIn,full,blow,fire,cool,spent}=storm;
const unfurl=.22, burnOut=.25;

// Spine samples in fractions of mouth-to-tip distance and flame height.
// The third column is half the breadth of each roll, also in heights.
const crests=[
  [[0,.5,.054],[.185,.481,.105],[.38,.401,.143],[.609,.36,.19],
   [.827,.396,.223],[.921,.575,.144],[.894,.763,.128],[.77,.894,.104],
   [.643,.786,.06],[.658,.662,.04],[.741,.65,.028],[.78,.74,0]],
  [[0,.5,.025],[.12,.505,.062],[.259,.54,.129],[.44,.609,.162],
   [.541,.763,.114],[.472,.904,.078],[.349,.892,.053],[.324,.804,.036],
   [.373,.761,.02],[.404,.802,0]],
  [[0,.5,.028],[.14,.294,.065],[.355,.179,.104],[.536,.142,.133],
   [.668,.252,.089],[.642,.37,.06],[.541,.395,.046],[.513,.33,.023],[.574,.299,0]],
  [[0,.5,.034],[.15,.502,.087],[.32,.594,.156],[.47,.563,.126],
   [.573,.592,.113],[.712,.7,.066],[.841,.689,0]]
];

// Each strip has its own sharp edge and shares one dynamic buffer with the rest.
function ribbons(T,kit,root,capacity,alpha=1){
  const geom=new T.BufferGeometry(), mat=kit.paint('#ffffff',{alpha});
  mat.vertexColors=true;
  mat.forceSinglePass=true;
  const pos=new T.BufferAttribute(new Float32Array(capacity*6),3);
  const rgb=new T.BufferAttribute(new Float32Array(capacity*6),3);
  pos.setUsage(T.DynamicDrawUsage);
  rgb.setUsage(T.DynamicDrawUsage);
  geom.setAttribute('position',pos);
  geom.setAttribute('color',rgb);
  const ix=new Uint16Array(capacity*6);
  geom.setIndex(new T.BufferAttribute(ix,1).setUsage(T.DynamicDrawUsage));
  const mesh=new T.Mesh(geom,mat);
  mesh.frustumCulled=false;
  root.add(mesh);
  let count=0,indices=0;
  function start(){count=indices=0}
  function pair(first,x,y,z,y2,z2,c,d){
    const j=count;
    pos.setXYZ(j,x,y,z);
    pos.setXYZ(j+1,x,y2,z2);
    rgb.setXYZ(j,c.r,c.g,c.b);
    rgb.setXYZ(j+1,d.r,d.g,d.b);
    if(!first){
      ix[indices++]=j-2;ix[indices++]=j-1;ix[indices++]=j;
      ix[indices++]=j;ix[indices++]=j-1;ix[indices++]=j+1;
    }
    count+=2;
  }
  function finish(){
    mesh.visible=indices>0;
    geom.setDrawRange(0,indices);
    if(indices){pos.needsUpdate=rgb.needsUpdate=geom.index.needsUpdate=true}
  }
  return {start,pair,finish,mesh};
}

function sample(path,u,c){
  const w=u*(path.length-1),i=Math.floor(w);
  const a=path[max(0,i-1)][c],b=path[i][c],d=path[min(i+1,path.length-1)][c],e=path[min(i+2,path.length-1)][c];
  const v=w-i;
  return b+.5*v*(d-a+v*(2*a-5*b+4*d-e+v*(3*b-a-3*d+e)));
}

function effect(T,kit){
  const root=new T.Group();
  const {rule,ramp,mix,clamp,rand}=kit;
  const hot=rule.danger(rule.full ?? fire)[0]; // the whole zone: it grows with the flame
  const start=max(rule.near,hot.z-hot.r), end=min(rule.far,hot.z+hot.r);
  const height=hot.y1-hot.y0;
  const lip=[0,1.708,1.987], chin=[0,1.744,1.973], nose=[0,1.96,2.185];
  const flame=ribbons(T,kit,root,850);
  const red=new T.Color(RED),rose=new T.Color(RED_L);
  const russet=new T.Color('#921e1c'),orange=new T.Color('#ff7019'),honey=new T.Color('#ffb324');
  const ivory=new T.Color('#fff5c3'),white=new T.Color('#fffdee');
  const N=38;
  const ys=new Float32Array(N+1),zs=new Float32Array(N+1),widths=new Float32Array(N+1);
  // 4 spines × 4 colour bands × 38 quads plus 92 quads for the jet.
  function blaze(t,s,mouthY,mouthZ,reachZ,bloom,burn){
    const cycle=(t-fire)/(cool-fire);
    const flare=1-ramp(cycle,0,.19);
    const scud=cycle*2.35;
    for(let k=0;k<crests.length;k++){
      const path=crests[k],depth=k===3 ? -.55 : -.47+.112*k;
      const progress=(scud+k*.379)%1;
      const sweep=k===0 ? 1 : k===3 ? .955 : .26+.74*ramp(progress,0,.79);
      const volume=k===0 ? 1 : k===3 ? .87+.15*sin(TAU*scud) : ramp(progress,0,.16)*(1-ramp(progress,.68,1));
      const size=k===0 || k===3 ? 1 : .65+.51*progress;
      const flow=1-.17*ramp(cycle,.87,1);
      for(let j=0;j<=N;j++){
        const u=j/N;
        const roll=TAU*(u*1.67-cycle*3.1+.3*k);
        const reach=sample(path,u,0);
        const wave=sin(roll)*sin(PI*u);
        const offset=k===0 || k===3 ? .021*wave : .022*wave+.16*progress*ramp(u,0,.55);
        zs[j]=mouthZ+(end-mouthZ)*(reach+offset)*sweep;
        ys[j]=mouthY+(sample(path,u,1)*height+hot.y0-mouthY)*min(1,sweep*1.2)+height*.045*wave*sweep;
        widths[j]=height*sample(path,u,2)*volume*size*flow*(1+.19*cos(roll)+.1*flare);
      }
      // Keep the outside of the leading roll tangent to the damage limits
      // while the centre of the roll and the jaw both move.
      let yScale=1,zScale=1;
      if(k===0){
        let peak=0,front=0;
        for(let j=1;j<N;j++){
          const dy=ys[j+1]-ys[j-1],dz=zs[j+1]-zs[j-1];
          const radius=widths[j]/max(.0001,sqrt(dy*dy+dz*dz));
          peak=max(peak,ys[j]+Math.abs(dz)*radius);
          front=max(front,zs[j]+Math.abs(dy)*radius);
        }
        yScale=(hot.y1-mouthY)/(peak-mouthY);
        zScale=(end-mouthZ)/(front-mouthZ);
      }
      // Draw the spiral from its stem to its tip. As the breath breaks,
      // the trailing edge follows the same path and carries the curl away.
      const tip=.42+.76*ramp(t,fire,blow+unfurl);
      const peel=burn*(k===0 ? 1 : k===3 ? 1.45 : 1.26);
      const carry=.68*ramp(peel,.48,1);
      const span=(reachZ-mouthZ)/(end-mouthZ);
      for(let layer=0;layer<=3;layer++){
        for(let j=0;j<=N;j++){
          const u=j/N,h=max(0,j-1),f=min(N,j+1);
          // The long straight section spends more time burning than the
          // tight turn at the tip, leaving a detached hook at the far edge.
          const release=.86*u*(2-u)*min(1,sweep*1.35);
          const taper=(1-ramp(u,tip-.18,tip))*(1-ramp(peel,release,release+.14));
          const y=ys[j],z=zs[j],dy=ys[f]-ys[h],dz=zs[f]-zs[h];
          const radius=taper*widths[j]/max(.0001,sqrt(dy*dy+dz*dz));
          const vy=dz*radius,vz=-dy*radius;
          const drift=.27*sin(TAU*(u*2-cycle*3)+k);
          const w=layer===0 ? 1 : layer===1 ? .835 : layer===2 ? .417 : .116;
          const shift=layer<2?0:layer===2?-.08+drift:.38+drift;
          const scale=w*(1-ramp(u,1.001-layer*.134,1.002))*(layer===3 ? .68+.32*sin(u*18-scud*10) : 1);
          const l=shift-scale,v=shift+scale;
          const a=mix(clamp(mouthZ+(z+l*vz-mouthZ)*zScale*span,start,reachZ),end,carry);
          const b=mix(clamp(mouthZ+(z+v*vz-mouthZ)*zScale*span,start,reachZ),end,carry);
          const ya=y+l*vy,yb=y+v*vy;
          flame.pair(!j,depth+.013*layer,s.ground(a)+mix(mouthY,clamp(ya+max(0,ya-mouthY)*(yScale-1),hot.y0,hot.y1),bloom),a,
            s.ground(b)+mix(mouthY,clamp(yb+max(0,yb-mouthY)*(yScale-1),hot.y0,hot.y1),bloom),b,
            layer===0?russet:layer===1?orange:layer===2?honey:ivory,
            layer===0?red:layer===1?orange:layer===2?honey:white);
        }
      }
    }
  }

  // A jet joins the open jaws to the rolling front. The bottom current
  // scours the road back to the near edge of the burn.
  function jet(t,s,my,mz,mx,reachZ,bloom,burn){
    const cycle=(t-fire)/(cool-fire);
    const scour=ramp(bloom,.35,1);
    for(let k=0;k<2 && scour>0;k++){
      for(let j=0;j<=32;j++){
        const p=j/32,z=mix(mix(mz,start,scour),reachZ,p);
        const phase=TAU*(p*1.45-cycle*3.25);
        const lift=.085+.25*p+.088*sin(phase);
        const w=(.161+.096*cos(phase))*sin(PI*p)**.65;
        const y=hot.y0+lift+.043*sin(phase*1.6)+.124*(1-ramp(p,0,.24));
        const cut=1-ramp(burn,.74*p,.74*p+.18);
        const h=s.ground(z),v=cut*(k===0 ? max(w,y*max(0,1-26*(p-.375)**2)) : w*.53);
        flame.pair(!j,-.58+k*.03,h+mix(my,max(hot.y0,y-v),scour),z,h+mix(my,max(hot.y0,y+v),scour),z,
          k===0?red:orange,k===0?russet:honey);
      }
    }
    for(let j=0;j<=28;j++){
      const p=j/28,z=mix(mz-.045,reachZ,p*(1-.33*bloom));
      const y=mix(my,hot.y0+height*.401,p*bloom)+.091*bloom*sin(PI*p)*sin(TAU*(p-cycle*2));
      const w=(.073+.121*sin(PI*p)**.7)*(1-p)*ramp(t,blow,fire)*(1-ramp(burn,.53*p,.53*p+.11));
      flame.pair(!j,mix(mx,-.057,p),s.ground(z)+y-w,z,s.ground(z)+y+w,z,honey,white);
    }
  }

  // Creased, notched leaves and long diamond cinders. Reuse a single transform.
  function batch(points,index,shade,number){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(points,3));
    g.setIndex(index);
    const colors=[];
    for(const light of shade)colors.push(light,light,light);
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    const m=kit.paint('#ffffff');
    m.vertexColors=true;
    const group=kit.many(g,m,number);
    root.add(group);
    return group;
  }
  const leaves=batch([0,0,-1,.16,0,.19,0,.4,-.23,0,.32,.49,0,0,1.22,
    0,-.43,.16,0,-.21,-.51,0,-.16,-.32],
    [0,1,2,2,1,3,3,1,4,4,1,5,5,1,7,7,1,6,6,1,0],
    [1,1,.62,1,1,.22,.52,.24],64);
  const cinders=batch([0,0,-1,0,.42,.33,0,0,1,0,-.42,.33],
    [0,1,2,2,3,0],[.5,1,1,.72],36);
  const at=[0,0,0],turn=[0,0,0],size=[1,1,1],args={size,turn,color:'#ffffff'};
  function emit(batch,x,y,z,length,breadth,angle,twist,color){
    if(length<.002)return;
    at[0]=x;at[1]=y;at[2]=z;
    turn[0]=angle;turn[1]=0;turn[2]=twist;
    size[0]=size[1]=breadth;size[2]=length;
    args.color=color;
    batch.put(at,args);
  }

  const wind=ribbons(T,kit,root,390,.78);
  const sky=new T.Color('#96d4d7'),mist=new T.Color('#fff5cc'),ash=new T.Color('#72859d');
  const inlet=[0,2.52,-.72];
  // Two streams along the stones, one lifted over the ears into the fan.
  // The long breath is a row of gulps, each as quick as a short breath, begun
  // before the one before has ended. At most three at a time (see the sizes above).
  const GULPS=4,gulp=.75,later=(full-drawIn-gulp)/(GULPS-1);
  function inhale(t,s,now,my,mz){
    for(let g=0;g<GULPS;g++){
      const u=(t-drawIn-g*later)/gulp;
      if(u>0 && u<1)gulpOf(u,g*31,t,s,now,my,mz);
    }
  }
  function gulpOf(u,seed,t,s,now,my,mz){
    const target=now.point('bag',inlet);
    for(let k=0;k<3;k++){
      const high=k===2,aim=high?target[2]:mz;
      for(let j=0;j<=32;j++){
        const f=j/32,z=mix(edge-.4-k*1.3,aim,f);
        const h=high?ramp(f,.18,.81)*target[1]+.864*sin(PI*ramp(f,.49,1)):my*ramp(f,.48,1);
        const y=s.ground(z)+.112+.178*k+h+.076*sin(f*13-u*12+k);
        const w=.079*sin(PI*f)*sin(PI*u)*(.58+.42*cos(14*(f-u)+k));
        wind.pair(!j,high?-.54:-.24,y-w,z,y+w,z,sky,mist);
      }
    }
    for(let j=0;j<11;j++){
      const f=clamp((u-rand(j+seed,8)*.39)*1.78);
      const z=mix(edge,rule.near,f);
      const y=s.ground(z)+.048+sin(PI*f)*(.084+.145*rand(j+seed,6));
      const breadth=.077*sin(PI*f);
      emit(cinders,-.23,y,z,breadth*3.16,breadth,.087*sin(7*f+j),0,'#e3cda1');
    }
    for(let j=0;j<21;j++){
      const onset=.41*rand(j+seed,1);
      const p=clamp((u-onset)/(.99-onset-.14*rand(j+seed,2)));
      const a=sin(PI*p);
      const high=j%3!==0;
      const f=p*(.73+.27*p);
      const z=mix(mix(end,edge,rand(j+seed,4)),high?target[2]:mz,f);
      const lift=high ? target[1]*ramp(f,.27,.823)+1.08*sin(PI*ramp(f,.48,1)) :
        my*ramp(f,.52,1);
      const y=s.ground(z)+.14+lift+a*(.52*rand(j+seed,3)+.21*cos(p*11+j));
      const len=(.117+rand(j+seed,6)*.103)*min(1,a*3);
      if(rule.push(t,s,z)<0 || p>.5)
        emit(leaves,-.49+rand(j+seed,5)*.8,y,z,len,len,p*9+j,.83*sin(j+p*8),
             j%3===0?'#62c3bd':j%3===1?'#e7a14d':'#fff0ae');
    }
  }

  function debris(t,s,my,mz,reachZ,bloom,burn){
    const hotNow=t<cool;
    const tail=max(0,t-cool);
    for(let j=0;j<40;j++){
      const speed=1.6+rand(j,1)*1.25;
      const p=(min(cool-fire,t-fire)*speed+rand(j,3))%1;
      const a=sin(PI*p),leaf=j%4===0;
      const drift=rand(j,7);
      const z0=mix(mz,reachZ-.155,p);
      const z=min(edge-.1,z0+tail*rule.push(blow,s,z0)*.42);
      const arc=height*(.093+.811*rand(j,2));
      const y0=mix(my,arc,ramp(p,0,.4)*bloom)+.128*bloom*sin(p*9+j);
      const y=y0+tail*(1+drift)-9*tail*tail;
      const scale=bloom*min(1,a*4)*(1-ramp(tail,.245+.16*drift,rule.until-cool));
      const w=(leaf ? .152 : .057+drift*.064)*scale;
      const color=hotNow && burn<=p*.8 ? (leaf ? (j%3 ? red : rose) : (j%2 ? white : honey)) :
        y>.08?'#ffd478':tail<.48?'#e5a152':'#6d5749';
      const x=-.051+rand(j,6)*.24;
      const angle=leaf?p*11+j+tail*6:.17*cos(j+p*17)+tail*2;
      emit(leaf?leaves:cinders,x,s.ground(z)+clamp(y,w*.42,height-w),z,
           w*(leaf?1:1.75),leaf?w:w*.63,y<.07?0:angle,leaf?cos(p*12+j):0,color);
    }
  }

  function smoke(t,s,now){
    const tip=now.point('head',nose);
    // Only ash remains in the dying eddies.
    if(t<spent){
      const f=ramp(t,cool,spent);
      for(let k=0;k<3;k++){
        for(let j=0;j<=26;j++){
          const p=j/26,a=mix(f,1,p);
          const z=mix(start,end,a);
          const y=s.ground(z)+height*(.135+.19*k+.12*a+.09*sin(TAU*a-k+f));
          const w=(1-f)*.103*sin(PI*p);
          wind.pair(!j,-.26,y-w,z,y+w,z,ash,ivory);
        }
      }
    }
    for(let k=0;k<2;k++){
      const age=clamp((t-cool-k*.135)/(rule.until-cool-k*.135));
      const top=ramp(age,0,.61),bottom=ramp(age,.27,1);
      for(let j=0;j<=29;j++){
        const u=j/29,p=mix(bottom,top,u);
        const z=tip[2]+.83*(1-(1-p)**4)+.238*sin(p*11+age*2+k*2)*p;
        const y=tip[1]+p*p*(1.51-k*.39)+.106*sin(p*8);
        const w=.088*sin(PI*u)*sin(PI*age)*(1+p);
        wind.pair(!j,.02+k*.05,y-w*.47,z+w,y+w*.47,z-w,ash,mist);
      }
    }
  }

  // Pale gusts continue past the hot front where the rule only pushes.
  let edge=end,limit=end*2;
  while(rule.push(blow,null,limit)>0)limit*=2;
  for(let i=0;i<32;i++){
    const mid=(edge+limit)*.5;
    if(rule.push(blow,null,mid)>0)edge=mid;
    else limit=mid;
  }
  function gust(t,s,my,mz){
    const reach= mix(mz,edge,ramp(t,blow,fire+.11));
    const fade=1-ramp(t,cool,spent);
    for(let k=0;k<4;k++){
      for(let j=0;j<=26;j++){
        const p=j/26;
        const z=mix(mz,reach,p);
        const y=s.ground(z)+mix(my,.123+k*.332,ramp(p,0,.53))+.093*sin(p*9-t*15+k);
        const pulse=.5+.5*cos(p*18-t*28+k);
        const w=.042*fade*sin(p*PI)*pulse*pulse*rule.push(t,s,z)/rule.push(blow,s,start);
        wind.pair(!j,-.18,y-w,z,y+w,z,sky,ivory);
      }
    }
  }
  function draw(t,s,now){
    root.visible=t>=drawIn && t<rule.until;
    if(!root.visible)return;
    const muzzle=now.point('head',lip),lower=now.point('jaw',chin);
    const mz=(muzzle[2]+lower[2])*.5;
    const my=(muzzle[1]+lower[1])*.5-s.ground(mz);
    flame.start();wind.start();leaves.start();cinders.start();
    if(t<full)inhale(t,s,now,my,mz);
    if(t>=blow && t<spent)gust(t,s,my,mz);
    if(t>=blow){
      // The thin ivory jet leads the fire. The full-size roll keeps its
      // original outline until the last quarter second of the burn.
      const reachZ=mix(mz,end,1-(1-clamp((t-blow)/unfurl))**1.55);
      const bloom=ramp(t,fire,blow+unfurl);
      const burn=clamp(1+(t-cool)/burnOut);
      if(t>=fire && t<cool)blaze(t,s,my,mz,reachZ,bloom,burn);
      if(t<cool)jet(t,s,my,mz,(muzzle[0]+lower[0])*.5+.102,reachZ,bloom,burn);
      if(t>=fire)debris(t,s,my,mz,reachZ,bloom,burn);
    }
    if(t>=cool)smoke(t,s,now);
    flame.finish();wind.finish();leaves.end();cinders.end();
  }
  return {root,draw};
}
return effect;
})();
