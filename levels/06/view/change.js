// The Long Whisker. Both rigs share one swimming frame, with the origin
// midway along the lantern. +Z points through the lips, +Y towards the sky.
import * as T from 'three';
import {X, Y, lerp, smooth} from './kit.js';
import {poseLantern, poseInk} from './shape-motion.js';
import {poseCatfish} from './boss.js';

const {sin, cos, PI, max, min, abs} = Math;
const V = () => new T.Vector3(), back = new T.Quaternion(), one = V().setScalar(1);
const pulse = (k,a,b,c) => smooth(a,b,k)*(1-smooth(b,c,k));
const sides = ['L','R'], ribs = ['rib1','rib2','rib3','rib4','rib5'];
const point = V(), offset = V(), aim = V(), inv = new T.Matrix4(), matrix = new T.Matrix4();

// Neither GLB has a coarse LOD. Pack the triangles once by the time they
// fold out of sight. A single range then clips the skin, line and shadow.
function retirement(f, end) {
  const geo=f.mesh.geometry, idx=geo.index, kj=geo.attributes._kj;
  const times=f.joints.map(j=>end(j.name.startsWith('mesh_')?j.parent:j.name));
  const groups=new Map();
  for(let i=0;i<idx.count;i+=3){
    const t=times[kj.getY(idx.array[i])];
    if(!groups.has(t)) groups.set(t,[]);
    groups.get(t).push(idx.array[i],idx.array[i+1],idx.array[i+2]);
  }
  let count=0;
  const cuts=Array.from(groups.keys()).sort((a,b)=>b-a).map(t=>{
    const ids=groups.get(t);
    idx.array.set(ids,count);
    count+=ids.length;
    return {t,count};
  });
  idx.needsUpdate=true;
  return k=>{
    let n=0;
    for(const cut of cuts) {
      if(k>=cut.t) break;
      n=cut.count;
    }
    geo.setDrawRange(0,n);
  };
}
function catEnd(name) {
  if(name==='plate2') return .19;
  if(name==='plate0') return .54;
  if(name==='plate1'||name.startsWith('barbel')) return .58;
  if(name==='dorsal') return .617;
  if(name.startsWith('fin')) return .78;
  if(name.startsWith('tail')) return .806;
  if(name.startsWith('whisker')) return .762;
  if(name==='body') return .766;
  return .808;
}
function paperEnd(name) {
  if(name.startsWith('rib')) return peelAt(ribs.indexOf(name))+.256;
  if(name.startsWith('fin')) return name==='finTop'?.664:.566;
  if(name.startsWith('eye')) return .643;
  if(name==='pearl') return .602;
  if(name.startsWith('whisker')) return .716;
  return .747;
}
const peelAt=i=>.289+abs(2-i)*.067+(i<2?.026:0);

// Save the last live pose, including any unfinished turn or bounce. Only
// this boundary condition depends on the old animation's spring history.
function rig(f) {
  const links = [f.root,f.rig,...Object.values(f.J)].map(j => ({
    j, bind:j.position.clone(), p:V(), s:V(), q:new T.Quaternion()
  }));
  function save() {
    for (const l of links) {
      l.p.copy(l.j.position); l.s.copy(l.j.scale); l.q.copy(l.j.quaternion);
    }
  }
  function blend(t) {
    for (const {j,p,q,s} of links) {
      j.position.lerp(p,t); j.quaternion.slerp(q,t); j.scale.lerp(s,t);
    }
  }
  function reset() {
    for (const {j,bind} of links) {
      j.position.copy(bind); j.quaternion.identity(); j.scale.copy(one);
    }
  }
  return {f,save,blend,reset};
}

// Parameterise the actual gold cords once, including the three turns in
// each hook. During the cast their rings travel on a curve in crown space.
function cords(f) {
  const {position:at,_kj} = f.mesh.geometry.attributes, home = at.array.slice();
  const links = f.joints.map(j => f.J[j.name]);
  const strands = sides.map((side,i) => {
    const sign = i ? -1 : 1, chain = [];
    for (let j=1;j<=5;j++) chain.push(V().fromArray(f.joints.find(q=>q.name==='whisker'+side+j).world));
    for (const [x,y,z] of [[-.89,-.04,.67],[-.4,-.65,.49],[.26,-.54,-.11]])
      chain.push(chain.at(-1).clone().add(V().set(x*sign,y,z)));
    const beads = [];
    for (let j=0;j<at.count;j++) {
      const joint = links[_kj.getY(j)];
      const owner = joint.name.startsWith('mesh_') ? joint.parent : joint;
      if (!owner.name.startsWith('whisker'+side)) continue;
      const v = V().fromBufferAttribute(at,j);
      let best=Infinity, u=0, radial=V();
      for (let n=0;n<7;n++) {
        const d=point.subVectors(chain[n+1],chain[n]);
        const t=max(0,min(1,offset.subVectors(v,chain[n]).dot(d)/d.lengthSq()));
        offset.addScaledVector(d,-t);
        if (offset.lengthSq()<best) { best=offset.lengthSq(); u=(n+t)/7; radial.copy(offset); }
      }
      beads.push({j,joint,u,radial,start:V(),hit:V()});
    }
    return {sign,beads,base:chain[0], links:chain.slice(0,5).map((_,n)=>f.J['whisker'+side+(n+1)])};
  });
  const crown = f.J.crown, pivot = V().fromArray(f.joints.find(j=>j.name==='crown').world);
  let written=false;
  function save() {
    f.root.updateMatrixWorld(true);
    inv.copy(crown.matrixWorld).invert();
    for (const strand of strands) {
      let prev=null;
      for (const {j,joint,start,hit} of strand.beads) {
        if (joint!==prev) {
          prev=joint;
          matrix.multiplyMatrices(inv,joint.matrixWorld).multiply(f.mesh.skeleton.boneInverses[_kj.getY(j)]);
        }
        start.copy(hit.fromBufferAttribute(at,j)).applyMatrix4(matrix).add(pivot);
      }
    }
  }
  function draw(k,face,moon) {
    const cast=smooth(.055,.242,k), release=smooth(.33,.46,k), fold=smooth(.653,.762,k);
    if (!cast) {
      if(written) {
        for(const strand of strands) for(const {j,hit} of strand.beads) at.setXYZ(j,hit.x,hit.y,hit.z);
        at.needsUpdate=true; written=false;
      }
      return;
    }
    if (fold===1) return;
    written=true;
    for (const strand of strands) for (const joint of strand.links) joint.quaternion.identity();
    f.root.updateMatrixWorld(true);
    inv.copy(crown.matrixWorld).invert();
    for (const {sign,base,beads} of strands) {
      const near=sign===-face;
      aim.copy(moon).applyMatrix4(inv).add(pivot);
      const hook=near ? 1-release : 0;
      aim.lerp(point.set(sign*3.1,-.8,1.3),1-hook);
      const reach=1-fold;
      for (const {j,u,start,radial} of beads) {
        const v=4*u*(1-u), t=u*reach;
        point.lerpVectors(base,aim,t);
        point.x+=sign*v*reach*(1.15+.6*hook);
        point.y+=v*reach*(.42+1.6*hook);
        point.z+=v*reach*(2.9-2*hook);
        point.addScaledVector(radial,reach).lerp(start,1-cast);
        at.setXYZ(j,point.x,point.y,point.z);
      }
    }
    at.needsUpdate=true;
  }
  function reset() {
    written=false;
    for (const strand of strands) for (const {j} of strand.beads)
      at.setXYZ(j,home[j*3],home[j*3+1],home[j*3+2]);
    at.needsUpdate=true;
  }
  return {save,draw,reset};
}

// The light travels through the throat before the paper pushes through.
// Keep the original material, its shadow pass and its ink hull.
function surface(f,code,panels=false) {
  const u = {value:0}, m=f.mesh.material, before=m.onBeforeCompile;
  m.onBeforeCompile=(s,r)=>{
    before.call(m,s,r);
    s.uniforms.changeK=u;
    if(code===lightSkin){
      s.vertexShader='attribute float coat; varying vec3 swim; flat varying float zone_;\n'+s.vertexShader
        .replace('#include <project_vertex>', 'swim=transformed; zone_=coat;\n#include <project_vertex>');
      s.fragmentShader='varying vec3 swim; flat varying float zone_;\n'+s.fragmentShader;
    }
    if(panels){
      s.vertexShader='attribute vec2 rollAt; varying vec2 vRoll;\n'+s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRoll=rollAt;');
      s.fragmentShader='varying vec2 vRoll;\n'+s.fragmentShader;
    }
    s.fragmentShader='uniform float changeK;\n'+s.fragmentShader.replace(/}\s*$/, `
      if(changeK>0.) {
        float k=changeK;
        ${code}
      }
    }`);
  };
  m.customProgramCacheKey=()=>f.model+'-change';
  return u;
}
// The jaw, cheek and trunk bend about different pivots. Use their posed
// coordinates so there is only one lunar disc as it crosses those joints.
const lightSkin = `
  float travel=smoothstep(.39,.536,k);
  float z=swim.z-.37;
  float d=length(vec2(z-mix(5.58,0.,travel),swim.y+.25-.32*travel));
  vec3 c=gl_FragColor.rgb;
  float side=smoothstep(.36,.491,k);
  float h=swim.y;
  vec3 blue=mix(vec3(.18,.56,.67),vec3(.024,.20,.38),smoothstep(-1.78,-.32,h));
  blue=mix(blue,vec3(.008,.04,.16),smoothstep(.15,1.66,h));
  if(zone_==1.) c=mix(c,blue,side*.81);
  if(zone_==2.) c=mix(c,blue,side*.67*(1.-smoothstep(.35,1.2,h)));
  if(zone_==3.) c=mix(c,vec3(.012,.16,.28)+c*.9,side*.9);
  // Match the crest of each hoop, then travel down individual rays.
  float at=.561+min(abs(z),1.86)*(z>0. ? .048 : .069);
  if(z>1.86) at+=min(.055,(z-1.86)*.016);
  if(zone_==3.) at=.689+clamp((-z-2.1)*.012,0.,.043);
  if(zone_==4.) at=.661+clamp((abs(swim.x)-1.8)*.026,0.,.066);
  float paper=smoothstep(at-.019,at+.013,k);
  if(zone_>0. && ki!=13){
    vec3 orange=vec3(.92,.211,.024)*(.65+.4*clamp(1.-abs(h)*.42,0.,1.));
    if(zone_==2.) orange=mix(vec3(.26,.038,.018),vec3(1.,.34,.054),
      smoothstep(.015,.33,gl_FragColor.g+.17*gl_FragColor.r));
    if(zone_>2.) orange=mix(vec3(.12,.043,.095),vec3(1.,.51,.13),smoothstep(.07,.49,c.g));
    c=mix(c,orange,paper);
    c+=vec3(.48,.31,.043)*(1.-smoothstep(.002,.012,abs(k-at)));
  }
  if(zone_==1. || zone_==2.){
    float r=.79+.35*travel;
    float moon=smoothstep(.40,.424,k)*(1.-smoothstep(.538,.60,k));
    vec3 gold=mix(vec3(1.09,.91,.49),vec3(.99,.44,.038),smoothstep(r-.18,r-.1,d));
    c=mix(c,gold,moon*(1.-smoothstep(r-.06,r+.04,d)));
  }
  gl_FragColor.rgb=c;`;

// Walk the connected skin from the lowest vertex to separate the gills
// and brass trim. Straighten this continuous hide around the new spine.
// Store rounded cross sections in bind space for both the ink and shadow.
function belly(f) {
  const geo=f.mesh.geometry, {position:at,_kj}=geo.attributes, index=geo.index.array;
  const n=at.count, home=at.array.slice(), parent=new Int32Array(n);
  const coat=new T.BufferAttribute(new Float32Array(n),1);
  const ids=[], map=new Map(), profile=[], trim=[];
  const root=i=>{while(i!==parent[i]) i=parent[i]=parent[parent[i]]; return i;};
  let low=-1;
  for(let i=0;i<n;i++){
    const j=f.joints[_kj.getY(i)], name=j.name.startsWith('mesh_')?j.parent:j.name;
    parent[i]=i;
    if(name==='body'){
      const key=at.getX(i)+','+at.getY(i)+','+at.getZ(i);
      if(!map.has(key)) map.set(key,i);
      parent[i]=map.get(key);
      ids.push(i);
      if(low<0||at.getY(i)<at.getY(low)) low=i;
      coat.setX(i,1);
    } else if(name==='jaw'||name==='crown'||name==='tongue'||name==='bead') coat.setX(i,2);
    else if(name.startsWith('tail')) coat.setX(i,3);
    else if(name.startsWith('fin')||name==='dorsal') coat.setX(i,4);
  }
  geo.setAttribute('coat',coat);
  for(let i=0;i<index.length;i+=3){
    if(coat.getX(index[i])!==1) continue;
    const r=root(index[i]);
    parent[root(index[i+1])]=r; parent[root(index[i+2])]=r;
  }
  const c=cos(1.09), s=sin(1.09);
  for(const i of ids){
    const p=i*3, y=home[p+1]-.65, z=home[p+2]+.52;
    point.set(home[p]/2.12,(c*y-s*z)/2.07,(s*y+c*z)/4.21).normalize();
    const skin=root(i)===root(low), width=skin?1:.56;
    const along=point.z*4.12;
    (skin?profile:trim).push({p,x:point.x*2.28*width,y:point.y*2.14*width,z:along-2.15});
  }
  function reshape(parts,t,r){
    for(const {p,x,y,z} of parts){
      at.array[p]=lerp(home[p],r*x,t);
      at.array[p+1]=lerp(home[p+1],2.35+c*r*y+s*z,t);
      at.array[p+2]=lerp(home[p+2],-.43-s*r*y+c*z,t);
    }
  }
  let fill=0, radius=1, fold=0;
  return k=>{
    const t=smooth(.363,.529,k), tuck=smooth(.364,.465,k);
    // Keep an unbroken lining until both end caps are in place.
    const r=.8+.2*smooth(.414,.54,k)+.045*pulse(k,.47,.534,.596)-.69*smooth(.703,.765,k);
    if(tuck===fold && t===fill && (!t || r===radius)) return;
    if(tuck!==fold) reshape(trim,tuck,1);
    if(t!==fill || r!==radius) reshape(profile,t,r);
    fill=t; radius=r; fold=tuck;
    at.needsUpdate=true;
  };
}

// A pair of narrow bamboo hoops belongs to each paper section. Set the
// middle one first, then alternate towards the cheek and the tail.
const snapAt=[.636,.575,.538,.607,.669];
function swallow(cat,paper,k,b,time,rope,moon,camera,sky3) {
  const f=cat.f, J=f.J, g=paper.f, G=g.J, face=b.face;
  const straighten=smooth(.24,.513,k), seat=smooth(.42,.86,k);
  const proud=pulse(k,.67,.835,.97), gather=pulse(k,.015,.1,.23);
  const pitch=.16*gather-.52*pulse(k,.105,.305,.51)-.15*proud;
  const yaw=face*(PI/2-.5+.18*straighten+.2*pulse(k,.357,.58,.855));
  const y=Y(b.y)+2.45+.12*sin(time*1.7)*min(1,b.high/30)+.88*proud-.32*gather;
  const x=X(b.x)-face*2.7*(1-seat), z=-1.2-.66*(1-seat);
  const head=smooth(.683,.808,k), open=smooth(.145,.3,k)*(1-smooth(.365,.447,k));
  const tail=smooth(.615,.715,k);
  f.root.visible=k<.808; g.root.visible=k>.524;
  if (f.root.visible) {
    cat.reset();
    f.root.rotation.y=yaw; f.rig.rotation.x=pitch;
    f.root.position.set(x,y,z);
    const bend=1.09*straighten, size=1-.12*gather;
    J.body.rotation.x=bend;
    J.body.scale.setScalar(size);
    J.body.position.set(0,0,2.52).sub(point.set(0,2.35,-.43).applyQuaternion(J.body.quaternion).multiplyScalar(size));
    J.crown.rotation.x=-bend-.43*open;
    J.jaw.rotation.x=-bend+.62*open;
    const cheek=1-.999*head;
    J.crown.scale.setScalar(cheek);
    J.bead.scale.setScalar(1-smooth(.365,.415,k));
    J.jaw.scale.set(cheek,cheek*(1-.5*smooth(.364,.489,k)),cheek);
    // Keep the fork on the end of the blue tail as its four-metre stem
    // shortens to the two metres between the lantern's hinges.
    const tuck=smooth(.393,.69,k), close=smooth(.704,.806,k);
    J.tail1.rotation.x=-bend+.33*pulse(k,.21,.42,.65)+.106*tuck;
    point.set(0,.15,-1.92).sub(J.body.position).applyQuaternion(back.copy(J.body.quaternion).invert());
    J.tail1.position.lerp(point,tuck);
    J.tail1.scale.set(1-close,(1+.19*tuck)*(1-close),1-.46*tuck-.16*close);
    J.tail2.rotation.x=-.35*pulse(k,.31,.51,.69);
    J.tail3.rotation.x=.45*pulse(k,.4,.6,.77);
    J.tail3.scale.set(1,1-.6*close,1+.32*tuck);
    J.dorsal.scale.setScalar(1-smooth(.495,.617,k));
    J.plate2.scale.setScalar(.0001);
    J.plate0.scale.setScalar(1-smooth(.39,.54,k));
    J.plate1.scale.setScalar(1-smooth(.43,.58,k));
    for (const side of sides) {
      const fin=J['fin'+side+'1'], sign=side==='L'?1:-1;
      const sweep=smooth(.365,.47,k), fold=smooth(.69,.78,k);
      point.set(sign*1.83,-1.34,2.18).sub(J.body.position).applyQuaternion(back.copy(J.body.quaternion).invert());
      fin.position.lerp(point,sweep);
      fin.rotation.x=-bend*sweep-.35*sweep-.42*fold;
      fin.scale.set(1-fold,1-fold,(1+.31*sweep)*(1-fold));
      J['barbel'+side+'1'].scale.setScalar(1-smooth(.38,.57,k));
      const eye=J['eye'+side];
      eye.position.multiplyScalar(1/cheek);
      eye.scale.setScalar((1-smooth(.696,.755,k))/cheek);
    }
    const start=1-smooth(.012,.19,k);
    cat.blend(start);
    f.hurt.value=(1-smooth(.13,.5,k))*.25;
    f.glow.visible=false;
    // The sky disc and its solid double coincide until the line is taut.
    const pull=smooth(.24,.391,k), gulp=smooth(.375,.459,k);
    const dir=sky3.u.sunD.value, distance=camera.position.z/max(.1,-dir.z);
    const a=moon.position.copy(camera.position).addScaledVector(dir,distance);
    point.set(0,0,6.6-3.1*gulp).applyQuaternion(f.rig.quaternion).applyQuaternion(f.root.quaternion).add(f.root.position);
    a.lerp(point,pull); a.y+=1.75*sin(PI*pull);
    moon.visible=k>.155 && k<.459;
    moon.scale.setScalar((distance*.023*(1-pull)+.96*pull)*smooth(.155,.208,k)*(1-gulp));
    moon.material.color.setRGB(2.4,2.-.72*pull,2.35-2.05*pull);
    rope.draw(k,face,a);
  }
  if (!g.root.visible) return;
  const settle=smooth(.814,.969,k), shell=.015+.985*smooth(.62,.741,k);
  g.root.position.set(x,y,z); g.root.rotation.y=yaw;
  g.rig.rotation.x=lerp(pitch,g.rig.rotation.x,settle);
  G.body.position.multiplyScalar(settle);
  G.body.rotation.z*=settle;
  G.body.scale.lerp(one,1-settle);
  // Only the face rides the cheek. Cancel its parent scale at the
  // five hoop sockets so every ring has an independent radial stroke.
  G.body.scale.x*=shell; G.body.scale.y*=shell*(1+.064*proud);
  for(let i=0;i<5;i++){
    const r=G[ribs[i]], t=k-snapAt[i];
    const radius=.001+smooth(-.014,.042,t)*(.999+.093*(1-smooth(.042,.091,t)));
    r.scale.set(lerp(radius,r.scale.x,settle)/shell,lerp(radius,r.scale.y,settle)/shell,1);
    r.rotation.y*=settle;
  }
  G.tail1.scale.set(tail/shell,tail/shell,1);
  G.tailFin.scale.y*=smooth(.66,.774,k)*(1+.148*pulse(k,.739,.794,.862));
  G.finTop.scale.setScalar(smooth(.59,.739,k));
  for (const side of sides) {
    const fin=G['fin'+side], t=smooth(side==='L'?.615:.629,.78,k);
    fin.scale.set(t,t*t*(1+.14*proud),t);
    fin.rotation.x-=.77*(1-t)+.21*proud;
    G['whisker'+side+'1'].scale.setScalar(smooth(.635,.777,k));
  }
  g.halo.material.opacity=.3*smooth(.80,.963,k);
  g.paper.value*=.8+.2*smooth(.788,.956,k);
}

export function fishChange({scene,camera,sky3,halo,behindRoad,renderer}) {
  const moon=new T.Mesh(new T.SphereGeometry(1,24,16),new T.MeshBasicMaterial({fog:false}));
  moon.visible=false; scene.add(moon);
  const target={mode:'float',face:1,open:0,length:1,t:1};
  const tear=V();
  let cat,paper,brush,rope,round,lit,wet,sheen,peel,run,trimCat,trimPaper;
  let active=0,previous=0,facing=0;
  function prepare(f,g,h) {
    cat=rig(f); paper=rig(g); brush=rig(h);
    trimCat=retirement(f,catEnd); trimPaper=retirement(g,paperEnd);
    rope=cords(f); round=belly(f);
    lit=surface(f,lightSkin);
    wet=surface(g,stain,true); sheen=surface(h,wetInk); peel=panels(g); run=drips(g);
    poseLantern(g,target,0,1); poseInk(h,target,0,1,1);
    g.s.motion.mode=h.s.motion.mode='';
    paper.reset(); brush.reset();
    g.halo=halo('#ff9a3a',12); g.halo.position.set(0,0,-1); g.root.add(g.halo);
    g.bead=halo('#fff0c0',3.6); g.J.pearl.add(g.bead);
    renderer.compileAsync(moon,camera,scene).catch(()=>{});
  }
  function restore() {
    if (!active || active===boss.phase && changingFish()) return;
    cat.reset(); paper.reset(); brush.reset();
    if (active===2) { rope.reset(); round(0); trimCat(0); }
    else { peel(0); run(0,1); trimPaper(0); }
    lit.value=wet.value=sheen.value=0; moon.visible=false;
    cat.f.life.yaw=null;
    if (boss.shape===1) cat.f.life.motion.reset(boss);
    paper.f.s.motion.mode='';
    if (brush.f.s.motion) brush.f.s.motion.mode='';
    active=previous=0;
  }
  function draw(near,time) {
    const b=boss;
    if (!near || !paper || !changingFish()) {
      previous=near ? b.shape : 0; facing=b.face;
      return false;
    }
    const f=cat.f, g=paper.f, k=1-b.t/b.length;
    if (!active) {
      if (b.phase===3) {
        if (previous!==2 || !g.s.motion.mode) {
          target.mode=b.struckPose; target.face=b.face; target.open=b.struckOpen;
          poseLantern(g,target,time,1);
          g.root.position.set(X(b.from),b.fell*.05+2.45,-1.2);
        }
        if (previous===2 && facing!==b.face) g.root.rotation.y*=-1;
        paper.save();
      } else {
        if (previous!==1 || f.life.yaw===null) {
          target.mode=b.struckPose; target.face=b.face; target.open=b.struckOpen;
          target.deep=0; target.arm=b.arm; target.phase=1;
          f.life.motion.reset(target);
          poseCatfish(f,target,time,0);
          f.root.position.set(X(b.x),f.lift,-.4);
        } else if (facing!==b.face) f.root.rotation.y*=-1;
        cat.save(); rope.save();
      }
      active=b.phase;
    }
    target.face=b.face; target.open=0; target.mode='float';
    paper.reset(); poseLantern(g,target,time,1);
    g.bead.visible=false; g.halo.visible=true; g.halo.scale.setScalar(12+sin(time*3)*.6);
    g.halo.material.color.setRGB(1,.32,.04);
    g.paper.value=1.35*(.97+.03*sin(time*13)); g.flash.w=0;
    f.flash.w=b.flash>0?.5:0;
    behindRoad(f.behind.value); behindRoad(g.behind.value);
    if(active===3) {
      const h=brush.f;
      target.mode='idle'; brush.reset(); poseInk(h,target,time,1,1);
      f.root.visible=false; g.flash.set(1,1,1,b.flash>0?.5:0); h.flash.w=0;
      behindRoad(h.behind.value);
      wet.value=sheen.value=k; trimPaper(k); peel(k); run(k,b.face);
      pour(paper,brush,k,b,tear);
      return true;
    }
    lit.value=k; trimCat(k); round(k);
    moon.visible=false;
    brush.f.root.visible=false;
    swallow(cat,paper,k,b,time,rope,moon,camera,sky3);
    return true;
  }
  function sky(P) {
    if(active===3 && P.x>0 && P.x<1) {
      camera.updateMatrixWorld();
      point.copy(tear).project(camera);
      P.y=.5+.5*point.x; P.z=.5+.5*point.y;
    }
    if(active===3) sky3.u.sunC.value.multiplyScalar(1-smooth(.22,.32,1-boss.t/boss.length));
    if (active===2) sky3.u.sunC.value.multiplyScalar(1-smooth(.16,.23,1-boss.t/boss.length));
  }
  function light(v) {
    return active===2 ? v*smooth(.69,.93,1-boss.t/boss.length) : v;
  }
  function frame(at) {
    if (!changingFish()) return at;
    const k=1-boss.t/boss.length, follow=smooth(0,.29,k)*(1-smooth(.71,1,k));
    const dx=X(boss.x)-at.cx;
    at.cx+=max(-11,min(11,dx))*.75*follow;
    at.dist*=1-.115*follow*(1-smooth(5,12,abs(dx)));
    return at;
  }
  return {prepare,restore,draw,sky,light,frame};
}

// A crooked split in the paper. Ink soaks down, then runs along the
// grain towards both ends. The narrow hot cut follows the wet edge.
const stain = `
  float z=vP.z-.37, y=vP.y;
  float notch=.12*sin(y*5.)+.06*sin(y*12.);
  float d=abs(z+notch)+.64*max(0.,abs(y+.37)-.31);
  float wick=max(0.,y+.34)*.8 + max(0.,-y-.34)*.31;
  float edge=min((k-.172)*5.-d,(k-.152)*13.-abs(y+.1));
  edge=max(edge,(k-.261)*18.-abs(z+notch)-wick);
  vec3 c=gl_FragColor.rgb;
  float rim=1.-smoothstep(.0,.125,abs(edge+.04));
  c=mix(c,vec3(2.4,1.42,.56),rim);
  vec3 wet=vec3(.012,.012,.034)+.034*c.bgr;
  c=mix(c,wet,smoothstep(-.018,.12,edge));
  // A sliver of dry paper catches the last of the lantern light
  // on the rolled lip. Keep the seal alive through the wash.
  if(vRoll.x>0.){
    float turn=smoothstep(vRoll.x,vRoll.x+.256,k);
    float lip=abs(vRoll.y+3.1-5.55*turn);
    c+=vec3(1.82,.74,.18)*(1.-smoothstep(.09,.55,lip))*smoothstep(.04,.24,turn)*(1.-smoothstep(.72,.93,turn));
  }
  if(vRoll.x<0. && ki==13) c=mix(gl_FragColor.rgb,vec3(1.48,.034,.01),smoothstep(.383,.504,k));
  gl_FragColor.rgb=c;`;

const wetInk = `
  float sheen=smoothstep(.35,.52,k)*(1.-smoothstep(.745,.956,k));
  if(ki==13 && vP.y>.64) gl_FragColor.rgb+=vec3(.39,.003,.001)*sheen;
  if(ki!=13) {
    float edge=pow(1.-abs(normal.z),2.);
    gl_FragColor.rgb+=sheen*(vec3(.006,.011,.036)+vec3(.19,.28,.46)*edge);
  }`;

// Peel each hoop from the bottom. The free edge winds around a moving
// spindle. The remaining paper keeps its original curvature above it.
function panels(f) {
  const {position:at,_kj}=f.mesh.geometry.attributes, home=at.array.slice();
  const strips=ribs.map((name,i)=>({ids:[],z:f.base[name].z,last:0,
    start:peelAt(i), sign:i%2?1:-1}));
  const cheeks=[];
  const curl=new T.BufferAttribute(new Float32Array(at.count*2),2);
  f.mesh.geometry.setAttribute('rollAt',curl);
  for(let i=0;i<at.count;i++){
    const j=f.joints[_kj.getY(i)], name=j.name.startsWith('mesh_')?j.parent:j.name;
    const r=ribs.indexOf(name);
    if(r>=0) {
      strips[r].ids.push(3*i);
      curl.setXY(i,strips[r].start,home[3*i+1]);
    } else if(name.startsWith('eye')) curl.setX(i,-1);
    if(name==='body'||name==='jaw') cheeks.push(3*i);
  }
  let skull=0;
  return k=>{
    let changed=false;
    for(const strip of strips){
      const {start,sign,ids,z}=strip, t=smooth(start,start+.256,k);
      if(t===strip.last) continue;
      strip.last=t; changed=true;
      const seam=-3.1+5.55*t, fold=smooth(.56,1,t), width=1-fold;
      for(const p of ids){
        const x=home[p],y=home[p+1],dz=home[p+2]-z;
        const under=max(0,seam-y), a=min(5.6,under*1.52);
        const r=.65+sign*dz*.47;
        const rolled=under>0 ? seam-r*sin(a) : y;
        const curl=sign*r*(1-cos(a));
        at.array[p]=x*width*(1+.07*sin(a));
        at.array[p+1]=lerp(rolled,.52,fold);
        at.array[p+2]=z+width*(dz+curl);
      }
    }
    // Draw the shell in towards the pearl without moving the eye sockets.
    const tuck=smooth(.526,.741,k);
    if(tuck!==skull) {
      skull=tuck; changed=true;
      for(const p of cheeks){
        at.array[p]=home[p]*(1-tuck);
        at.array[p+1]=home[p+1]*(1-tuck);
        at.array[p+2]=lerp(home[p+2],3.87,tuck);
      }
    }
    if(changed) at.needsUpdate=true;
  };
}

function drips(f) {
  const geometry=new T.SphereGeometry(1,8,7), at=geometry.attributes.position;
  for(let i=0;i<at.count;i++){
    const w=1-.62*at.getY(i);
    at.setXYZ(i,at.getX(i)*w,at.getY(i),at.getZ(i)*w);
  }
  const blot=new T.InstancedMesh(geometry,new T.MeshBasicMaterial({color:0x100e20}),7);
  const drop=new T.Object3D();
  blot.frustumCulled=blot.visible=false;
  f.J.body.add(blot);
  return (k,face)=>{
    let n=0;
    for(let i=0;i<7;i++){
      const rank=(i+1)>>1, z=.37+(i%2?1:-1)*rank*.68;
      const a=(k-.202-.033*i)/.259;
      if(a<=0||a>=1) continue;
      const run=smooth(0,.61,a), loose=smooth(.55,1,a);
      const length=(1.17+.28*cos(i*4))*run*(1-.82*loose);
      const w=(.14+.073*cos(i*3))*smooth(0,.18,a)*(1-smooth(.79,1,a));
      drop.position.set(-face*(2.44-.065*rank-.39*run),-.21-length-1.15*run-5.6*loose,z);
      drop.rotation.x=.15*sin(i*3.1+run*4); drop.scale.set(w,length,w);
      drop.updateMatrix(); blot.setMatrixAt(n++,drop.matrix);
    }
    blot.visible=n>0; blot.count=n;
    if(n) blot.instanceMatrix.needsUpdate=true;
  };
}

function pour(paper,brush,k,b,tear) {
  const f=paper.f, g=brush.f, J=f.J, G=g.J, face=b.face;
  const gather=pulse(k,0,.135,.31), lift=pulse(k,.16,.381,.64);
  const proud=pulse(k,.638,.805,.973), settle=smooth(.741,.973,k);
  const wash=smooth(.238,.46,k), release=smooth(.5,.837,k);
  const pitch=.27*gather-.24*lift+.165*pulse(k,.46,.61,.737)-.22*proud;
  const x=X(b.x)-face*3.4*smooth(.423,.932,k);
  const y=Y(b.y)+2.45+.3*release+.85*proud;
  const yaw=face*(PI/2-.32+.06*release);
  f.root.visible=k<.806; g.root.visible=k>.238;
  if(f.root.visible){
    f.root.position.set(x,y,-1.2); f.root.rotation.y=yaw;
    f.rig.rotation.x=pitch; J.body.position.set(0,0,0);
    J.body.scale.set(1+.11*gather,1-.23*gather+.095*lift,1-.057*lift);
    J.body.rotation.z=face*(.09*gather-.13*lift);
    for(let i=0;i<5;i++){
      const hoop=J[ribs[i]], pressure=pulse(k,.032+i*.016,.189+i*.012,.39+i*.013);
      hoop.scale.set(1+.17*pressure,1+.12*pressure,1);
    }
    for(const side of sides){
      const fin=J['fin'+side], eye=J['eye'+side];
      fin.rotation.x-=.55*gather+.42*lift;
      fin.scale.setScalar(1-smooth(.32,.566,k));
      eye.position.x*=1+.135*smooth(.414,.524,k);
      eye.scale.setScalar(1-smooth(.528,.643,k));
      J['whisker'+side+'1'].scale.setScalar(1-smooth(.481,.716,k));
    }
    J.tail1.scale.setScalar(1-smooth(.515,.747,k));
    J.finTop.scale.setScalar(1-smooth(.45,.664,k));
    J.pearl.scale.setScalar(1-smooth(.442,.602,k));
    paper.blend(1-smooth(.013,.215,k));
    f.halo.material.opacity=.3*(1-smooth(.19,.57,k));
    f.root.updateMatrixWorld(true);
    tear.set(-face*2.39,-.21,.37).applyMatrix4(J.body.matrixWorld);
  }
  if(!g.root.visible) return;
  g.root.position.set(x,y,-1.2); g.root.rotation.y=yaw;
  g.rig.rotation.x=lerp(pitch,g.rig.rotation.x,settle);
  G.body.position.multiplyScalar(settle); G.body.rotation.z*=settle;
  const size=lerp(.002,.836,wash)+.164*release;
  G.body.scale.set(size,size*(1+.095*proud),size);
  for(const side of sides){
    G['eye'+side].position.x*=1+.074*pulse(k,.411,.557,.696);
    G['eye'+side].scale.setScalar(smooth(.439,.556,k)*(1+.31*pulse(k,.608,.692,.764)));
    const tip=G['whisker'+side+'1'], unfurl=smooth(side==='L'?.542:.588,.811,k);
    tip.scale.setScalar(unfurl); tip.rotation.x+=.66*(1-unfurl);
    G['fin'+side].scale.setScalar(smooth(.438,.694,k));
  }
  G.tail1.scale.setScalar(smooth(.39,.588,k));
  G.tailFin.rotation.z+=.57*proud;
  G.finTop.scale.setScalar(smooth(.548,.718,k));
}
