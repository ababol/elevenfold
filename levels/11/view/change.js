// The same four feet, poll and mask in two skeletons. Work in metres in
// the stag's frame (+Z forward). The camera, ink and shadow see one pose.
import * as T from 'three';
import {YAW} from './hunt-bow.js';

const {PI, max, min} = Math;
const mix = (a,b,u) => a+(b-a)*u;
function ease(t,a,b) {
  const x = max(0,min(1,(t-a)/(b-a)));
  return x*x*(3-2*x);
}
const pulse = (t,a,b,c) => ease(t,a,b)*(1-ease(t,b,c));
const V = () => new T.Vector3(), Q = () => new T.Quaternion(), M = () => new T.Matrix4();
const identity=Q(), axis = V().set(1,0,0), up = V().set(0,1,0);
const v = V(), d = V(), q = Q(), inv = M(), relative = M(), one = V().setScalar(1);
const legs = ['hindThighR','hindThighL','foreThighR','foreThighL'];
const sides = ['L','R'];

// The copper beech has a closed core and thousands of independent
// four-corner leaf cards. Give only those cards new sockets, at the same
// bind pivots as the ribs. At rest they follow the body exactly.
export function partLeaves(model) {
  const {joints}=model, g=model.solid[0], idx=g.index;
  if (joints.some(j=>j.name==='beechL1')) return;
  const {position,skinIndex}=g.attributes;
  const uses=new Uint16Array(position.count);
  for (let i=0;i<idx.count;i++) uses[idx.getX(i)]++;
  const trunk=joints.find(j=>j.name==='body'), first=joints.length;
  const onBack=joints.map(j=>j===trunk || j.parent==='body' && j.name.startsWith('mesh_'));
  for (const side of sides) for (let i=1;i<=3;i++) {
    const rib=joints.find(j=>j.name==='rib'+side+i);
    joints.push({...rib,name:'beech'+side+i});
  }
  const chest=joints.find(j=>j.name==='chest');
  const onChest=joints.map(j=>j===chest || j.parent==='chest' && j.name.startsWith('mesh_'));
  for (const side of sides) joints.push({name:'door'+side,parent:'chest',at:[0,0,0],world:chest.world});
  for(let i=0;i<idx.count;i+=3) {
    const a=idx.getX(i);
    const j=skinIndex.getX(a);
    if(!(onBack[j] || onChest[j]) || i+5>=idx.count) continue;
    if(idx.getX(i+1)!==a+1 || idx.getX(i+2)!==a+2 || idx.getX(i+3)!==a ||
       idx.getX(i+4)!==a+2 || idx.getX(i+5)!==a+3) continue;
    if(uses[a]+uses[a+1]+uses[a+2]+uses[a+3]!==6) continue;
    // Leave the planks and the gold edging on the backbone.
    if(v.fromBufferAttribute(position,a).distanceTo(d.fromBufferAttribute(position,a+2))>.55) continue;
    const x=v.x+d.x, z=(v.z+d.z)*.5;
    const socket=first+(onChest[j] ? (x>0?6:7) : (x>0?0:3)+(z< -1.6?0:z<.94?1:2));
    for(let k=a;k<a+4;k++) skinIndex.setX(k,socket);
    i+=3;
  }
}

// Each corner carries two arrival times, a second turn on the road
// and the shade of its underside. Change only the lit vertex colour,
// before the normal daylight, shadow and ink passes. The stage prepares
// this material along with the rest of the stag before the fight.
function amber(f) {
  const {geometry:g,material:m}=f.mesh, {position,skinIndex,color}=g.attributes;
  const cues=new T.BufferAttribute(new Float32Array(position.count*4),4);
  const names=f.joints.map(j=>j.name.startsWith('mesh_')?j.parent:j.name);
  for(let i=0;i<position.count;i++) {
    const name=names[skinIndex.getX(i)], z=position.getZ(i), y=position.getY(i);
    const flank=name.startsWith('beech') || name.startsWith('rib');
    const door=name.startsWith('door');
    let arrival, shed, road=10;
    if(name.startsWith('hind')) {
      arrival=1.27+.092*y;
      shed=2.40-.048*y;
    } else if(name.startsWith('fore')) {
      arrival=2.1+.066*y+.09*(z-3);
      shed=2.16-.07*y;
    } else if(name==='neck') {
      arrival=2.71+.128*(y-8);
      shed=1.31-.093*(y-8);
    } else if(door || name==='chest') {
      arrival=2.56+.147*(z-3)+.102*(y-7);
      shed=1.38-.086*(y-7)-.055*(z-3);
      if(door) road=(name==='doorL'?2.62:2.71)+.047*(y-7);
    } else if(flank || name==='body' || name.startsWith('tail')) {
      arrival=2.18+.119*z+.024*(y-7);
      shed=1.73-.1*z-.043*(y-7);
      // Once grounded, turn the wave back towards the grip (+Z).
      if(flank) road=2.49+.054*z+.036*(y-7);
    } else continue;
    const red=color.getX(i);
    const variation=.068*Math.sin(z*4+y*2.7)+.035*Math.sin(y*8-z*3);
    cues.setXYZW(i,arrival+variation,shed-variation,road+variation,min(1,.34+min(.28,red*1.7)+.4*Math.abs(Math.sin(z*5.5-y*3))));
  }
  g.setAttribute('leafCue',cues);
  const before=m.onBeforeCompile, time={value:0};
  m.customProgramCacheKey=()=> 'hunt-beech';
  m.onBeforeCompile=(shader,renderer)=>{
    before.call(m,shader,renderer);
    shader.uniforms.uLeafTime=time;
    shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
      attribute vec4 leafCue;
      uniform float uLeafTime;`).replace('#include <color_vertex>',`#include <color_vertex>
      if (uLeafTime != 0. && leafCue.w > 0.) {
        float gap = uLeafTime > 0. ? abs(uLeafTime-leafCue.x)
          : min(abs(uLeafTime+leafCue.y),abs(uLeafTime+leafCue.z));
        float peel = 1.-smoothstep(.024,.292,gap);
        vec3 gold = mix(vec3(1.16,.19,.012),vec3(2.18,1.66,.25),leafCue.w);
        vColor.rgb = mix(vColor.rgb,gold*leafCue.w,peel);
      }`);
  };
  return time;
}

// Pose banks are built in the first quiet frame. Keep an extra slot for
// the exact last rendered impact pose (including a turn or a bent wrist).
function bank(f) {
  const list = [], by = {};
  for (const j of f.joints) {
    if (j.name.startsWith('mesh_')) continue; // material groups follow the named socket
    const n = by[j.name] = {o:f.J[j.name], parent:by[j.parent], p:V(), r:Q(), s:V(), mat:M(), visible:true};
    list.push(n);
  }
  return {list,by,weights:f.mesh.morphTargetInfluences?.slice(),yaw:0};
}
function read(f,a) {
  for (const n of a.list) {
    n.p.copy(n.o.position); n.r.copy(n.o.quaternion); n.s.copy(n.o.scale); n.visible=n.o.visible;
  }
  if (a.weights) for (let i=0;i<a.weights.length;i++) a.weights[i]=f.mesh.morphTargetInfluences[i];
  a.yaw=f.root.rotation.y; a.shine=f.shine || 0; a.hurt=f.hurt.value || 0;
  return a;
}
function blend(f,a,b,u) {
  for (let i=0;i<a.list.length;i++) {
    const n=a.list[i], m=b.list[i], o=n.o;
    o.position.lerpVectors(n.p,m.p,u);
    o.quaternion.slerpQuaternions(n.r,m.r,u);
    o.scale.lerpVectors(n.s,m.s,u);
    if (!n.visible || !m.visible) o.scale.multiplyScalar(max(.0001,mix(+n.visible,+m.visible,u)));
    o.visible=o.scale.x>.0002;
  }
  if (a.weights) for(let i=0;i<a.weights.length;i++) f.mesh.morphTargetInfluences[i]=mix(a.weights[i],b.weights[i],u);
}
function sample(f,mode,t,garden=false) {
  const s={mode,t,garden,seed:f.s.seed,phase:garden?3:1,face:-1,length:2.8,speed:0,run:0,aim:0};
  f.motion.reset(s);
  return read(f,bank(f));
}
// Resolve each socket before changing its parent's volume. A rib can
// hinge independently of the hedge closing around the spine.
function resolve(a,base) {
  for (const n of a.list) {
    n.o.updateMatrix();
    n.mat.multiplyMatrices(n.parent ? n.parent.mat : base,n.o.matrix);
    n.mat.decompose(n.p,n.r,n.s);
  }
}
function write(a) {
  for (const n of a.list) {
    n.s.x=max(.0001,n.s.x); n.s.y=max(.0001,n.s.y); n.s.z=max(.0001,n.s.z);
    n.mat.compose(n.p,n.r,n.s);
    n.o.matrixAutoUpdate=false;
    n.o.matrix.multiplyMatrices(n.parent ? inv.copy(n.parent.mat).invert() : relative.identity(),n.mat);
    n.o.matrixWorldNeedsUpdate=true;
  }
}
function size(n,u) {
  n.s.multiplyScalar(u);
}
function align(n,p,end,rest,amount) {
  // Swing and stretch this link from the smaller skeleton's two
  // endpoints to the larger one's, preserving its original roll.
  d.subVectors(end,p);
  v.copy(rest).applyQuaternion(n.r);
  n.p.lerp(p,amount);
  n.s.lerp(one.setScalar(d.length()/rest.length()),amount);
  n.r.premultiply(q.setFromUnitVectors(v.normalize(),d.normalize()).slerp(identity,1-amount));
}
function hinge(n,angle) { n.r.multiply(q.setFromAxisAngle(axis,angle)); }

function roots(A,S,t,fold) {
  for (let i=0;i<4;i++) {
    const name=legs[i], h=A[name], hip=S[name], knee=hip.shin, pad=hip.foot;
    const k=t-.124*i, hoof=ease(k,.48,1.14), shin=ease(k,.66,1.37), moss=ease(k,.92,1.73);
    align(hip,h.p,h.shin.p,knee.o.position,fold);
    align(knee,h.shin.p,h.foot.p,pad.o.position,fold);
    pad.p.lerp(h.foot.p,fold);
    pad.s.lerp(one.setScalar(.60),fold);
    pad.p.y+=.09*fold;
    // Unroll from the planted end, then thicken about the white leg.
    knee.p.lerp(pad.p,1-shin);
    hip.p.lerp(knee.p,1-moss);
    size(pad,hoof); size(knee,shin); size(hip,moss);
    const cover=ease(k,1.14,1.91);
    size(h,1-cover); size(h.shin,1-ease(k,1.03,1.68)); size(h.foot,1-ease(k,.86,1.48));
    if (h.hock) size(h.hock,1-ease(k,1.07,1.74));
  }
}
function mantle(A,S,t,fold,release=false) {
  const bulk=mix(1,.65,fold);
  const back=S.body, front=S.chest;
  back.p.lerp(A.rump.p,fold); front.p.lerp(A.body.p,fold);
  back.r.slerp(A.rump.r,fold); front.r.slerp(A.body.r,fold);
  const bark=ease(t,1.02,1.98), breast=ease(t,1.53,2.44);
  if (!release) back.p.z-=3.55*(1-bark); back.p.y-=2.36*(1-bark);
  if (!release) front.p.y-=1.56*(1-breast);
  size(back,bulk*bark); size(front,bulk*(release?1:breast));
  const brush=ease(t,1.38,2.09);
  S.tail1.p.lerp(A.tail1.p,fold);
  size(S.tail1,brush*bulk);
  S.tail2.p.copy(S.tail2.o.position).multiply(S.tail1.s).applyQuaternion(S.tail1.r).add(S.tail1.p);
  size(S.tail2,ease(t,1.63,2.22)*bulk);
  size(A.tail1,1-ease(t,1.69,2.17));
  size(A.tail2,1-ease(t,1.67,2.11));
  size(A.tail3,1-ease(t,1.62,2.04));
  size(A.tail4,1-ease(t,1.53,1.99));
  size(A.rump,1-ease(t,1.68,2.12)); size(A.body,1-ease(t,1.91,2.48));
  size(A.plate0,1-ease(t,1.74,2.24)); size(A.plate1,1-ease(t,1.45,1.99));
  for (let i=0;i<6;i++) {
    const n=S.ribs[i], side=i<3?1:-1, k=t-.178*(i%3)-.105*(i>=3);
    const curl=ease(k,1.07,2.09);
    n.p.copy(n.o.position).multiplyScalar(bulk).applyQuaternion(back.r).add(back.p);
    if (release) continue;
    n.p.x+=side*2.7*(1-curl); n.p.y-=2.8*(1-curl);
    n.p.z-=(5.4-1.6*(i%3))*(1-curl);
    n.r.multiply(q.setFromAxisAngle(up,side*1.14*(1-curl)));
    size(n,bulk*curl);
  }
  for (const n of A.skirts) size(n,1-ease(t,1.67,2.49));
}
// The mask pivots are not the centres of the two skulls. Bring the
// smaller pivot to the larger, letting the muzzle close underneath it.
function crown(A,S,t,fold,release=false) {
  const face=S.mask, head=S.head;
  const scale=mix(1,.51,fold);
  face.p.lerp(A.mask.p,fold); face.r.slerp(A.mask.r,fold);
  head.r.slerp(A.head.r,fold);
  head.p.copy(face.p).sub(v.copy(face.o.position).multiplyScalar(scale).applyQuaternion(head.r));
  const brow=ease(t,2.12,2.89);
  size(head,scale*brow);
  S.jaw.p.copy(S.jaw.o.position).multiply(head.s).applyQuaternion(head.r).add(head.p);
  size(S.jaw,scale*ease(t,2.32,2.94));
  S.neck.p.lerp(A.torso.p,fold);
  align(S.neck,S.neck.p,head.p,head.o.position,1);
  size(S.neck,ease(t,1.89,2.64));
  size(face,scale*ease(t,2.14,2.8));
  A.mask.p.lerp(face.p,ease(t,2.17,2.55));
  size(A.mask,1-ease(t,2.57,2.98));
  A.head.p.lerp(head.p,ease(t,2.16,2.83));
  size(A.head,1-ease(t,2.48,3.04));
  size(A.neck,1-ease(t,2.32,2.85)); size(A.torso,1-ease(t,2.14,2.7));
  for (const n of A.arms) size(n,1-ease(t,1.68,2.47));
  let prev=head;
  for(let i=0;i<3;i++) {
    const n=S.mane[i], k=t-.16*i;
    if (!i) n.p.copy(head.p);
    else n.p.copy(n.o.position).multiply(prev.s).applyQuaternion(prev.r).add(prev.p);
    hinge(n,-.37*pulse(k,2.22,2.95,4.03));
    size(n,scale*ease(k,2.04,2.69));
    prev=n;
  }
  for(const n of A.train) {
    const k=t-.089*n.order;
    n.p.lerp(head.p,ease(k,2.45,2.95));
    size(n,1-ease(k,2.32,2.89));
  }
  for (let i=0;i<2;i++) {
    const a=S.beams[i];
    prev=head;
    for (let j=0;j<3;j++) {
      const n=a[j], k=t-.161*i-.323*j;
      const unfurl=ease(k,2.18,3.52);
      n.p.copy(n.o.position).multiply(prev.s).applyQuaternion(prev.r).add(prev.p);
      hinge(n,(1-unfurl)*(.54-.31*j)-.075*pulse(k,3,3.49,3.91));
      size(n,scale*unfurl); prev=n;
    }
    const tine=a[3];
    tine.p.copy(tine.o.position).multiply(a[0].s).applyQuaternion(a[0].r).add(a[0].p);
    if (!release) size(tine,ease(t-.14*i,3.42,4.24));
  }
}
function index(a) {
  const J=a.by;
  for (const n of legs) {
    const h=J[n];
    h.shin=J[n.replace('Thigh','Shin')]; h.foot=J[n.replace('Thigh','Foot')]; h.hock=J[n.replace('Thigh','Hock')];
  }
  if (J.chest) {
    J.ribs=sides.flatMap(s=>[1,2,3].map(i=>J['rib'+s+i]));
    J.doors=[J.doorL,J.doorR];
    J.panels=sides.flatMap(s=>[1,2,3].map(i=>J['beech'+s+i]));
    J.mane=[J.mane1,J.mane2,J.mane3];
    J.steps=sides.map(s=>[1,2,3].map(i=>J['steps'+s+i]));
    J.beams=sides.map(s=>[J['antler'+s+1],J['antler'+s+2],J['antler'+s+3],J['tine'+s]]);
  } else {
    J.arms=sides.flatMap(s=>['shoulder','arm','fore','hand'].map(k=>J[k+s]));
    J.train=a.list.filter(n=>n.o.name.startsWith('hair'));
    for (const n of J.train) n.order=+n.o.name.slice(-1);
    J.skirts=a.list.filter(n=>n.o.name.startsWith('skirt'));
  }
  return J;
}
// The GLBs have no coarser LOD. Pack the index buffer once in growth
// order so the renderer can skip whole dormant sections in all passes.
function sections(f,a) {
  const g=f.mesh.geometry, idx=g.index, joints=g.attributes.skinIndex;
  const runs=[], byJoint=f.joints.map(j=>a.by[j.name] || a.by[j.parent]);
  for(let i=0;i<idx.count;) {
    const n=byJoint[joints.getX(idx.getX(i))], from=i;
    do i+=3; while(i<idx.count && byJoint[joints.getX(idx.getX(i))]===n);
    const name=n.o.name;
    const rank=/bow|guard|fork|string|arrow|Foot/.test(name)?0:/Shin|Hock|Thigh/.test(name)?1:
      /body|rump|rib|beech|tail|plate/.test(name)?2:/neck|chest|door|arm|torso|shoulder|hand|fore|skirt/.test(name)?3:
      /antler|steps|tine/.test(name)?5:4;
    runs.push({n,from,to:i,rank});
  }
  runs.sort((a,b)=>a.rank-b.rank);
  const old=idx.array.slice();
  let end=0;
  for (const r of runs) {
    idx.array.set(old.subarray(r.from,r.to),end);
    const count=r.to-r.from;
    r.from=end; r.to=end+=count;
  }
  idx.needsUpdate=true;
  return full=>{
    if(full) return g.setDrawRange(0,Infinity);
    let lo=end, hi=0;
    for(const r of runs) if (r.n.o.visible && r.n.s.x>.001) {
      lo=min(lo,r.from); hi=max(hi,r.to);
    }
    g.setDrawRange(lo,max(0,hi-lo));
  };
}
// White coat takes on the copper of the hedge a little before the bark
// reaches it. Only the four legs and two flanks change colour.
function copper(f,a) {
  const {color,skinIndex}=f.mesh.geometry.attributes, home=color.array.slice();
  const strips=[];
  for(const n of a.list) {
    const name=n.o.name;
    if (!/^(fore|hind)(Thigh|Shin|Hock|Foot)|^body$|^rump$/.test(name)) continue;
    const offsets=[];
    for (let i=0;i<color.count;i++) {
      const j=f.joints[skinIndex.getX(i)];
      if(j.name===name || j.name.startsWith('mesh_') && j.parent===name) offsets.push(3*i);
    }
    const at=name==='body'?1.67:name==='rump'?1.29:
      (name.startsWith('fore')?.24:0)+(name.endsWith('L')?.12:0)+(/Foot/.test(name)?.49:/Thigh/.test(name)?1:.73);
    strips.push({offsets:Int32Array.from(offsets),at,last:0});
  }
  return t=>{
    for(const r of strips) {
      const dye=ease(t,r.at,r.at+.64);
      if(r.last===dye) continue;
      r.last=dye;
      for(const i of r.offsets) {
        color.array[i]=home[i]*(1-.55*dye);
        color.array[i+1]=home[i+1]*(1-.90*dye);
        color.array[i+2]=home[i+2]*(1-.94*dye);
      }
      color.needsUpdate=true;
    }
  };
}
// Keep the full breast until its two leafy halves swing wide. The
// lower edges fold down first, landing either side of the front paws.
function doors(A,S,t) {
  const breast=S.chest;
  for(let i=0;i<2;i++) {
    const n=S.doors[i], side=i?-1:1, k=t-i*.095;
    const swing=ease(k,.85,1.76), drop=ease(k,1.56,2.15);
    n.p.copy(breast.p);
    n.p.x+=side*1.23*swing;
    n.p.z+=side*3.13*swing;
    n.p.y-=1.16*swing;
    n.r.copy(breast.r).multiply(q.setFromAxisAngle(up,-1.21*swing));
    n.s.copy(breast.s);
    n.s.y*=1-.17*swing;
    n.p.y=mix(n.p.y,1.05,drop);
    n.s.y*=1-.64*drop;
    n.r.slerp(identity,drop);
    const glide=ease(k,2.06,2.71), climb=ease(k,2.45,3.02);
    n.p.z=mix(n.p.z,5.08,glide);
    n.p.x=mix(n.p.x,A.handL.p.x,glide);
    n.p.y+=climb*3.8;
    size(n,1-ease(k,2.65,3.05));
  }
  size(breast,1-ease(t,1.01,1.94));
}
function petals(A,S,t,face) {
  for (let i=0;i<6;i++) {
    const n=S.ribs[i], side=i<3?1:-1, rank=2-i%3, k=t-.106*rank-(i>=3?.073:0);
    const open=ease(k,.93,1.62), drop=ease(k,1.59,2.09);
    n.p.x+=side*1.71*open;
    n.p.y+=.68*open;
    n.p.z-=(.69+rank*1.24)*open;
    n.r.multiply(q.setFromAxisAngle(v.set(0,0,1),side*1.39*open));
    n.p.y=mix(n.p.y,1.41,drop);
    n.r.slerp(identity,drop);
    n.s.y*=1-.57*drop;
    n.s.z*=1+.51*drop;
    const glide=ease(k,2.04,2.8), climb=ease(k,2.52,2.91);
    n.p.z=mix(n.p.z,5.13,glide);
    n.p.x=mix(n.p.x,A.handL.p.x,glide);
    n.p.y+=climb*(3.28+rank);
    n.s.y+=.33*climb;
    size(n,1-ease(k,2.62,2.91));
  }
  const rear=S.body, spread=pulse(t,.96,1.93,2.81);
  rear.p.z-=1.87*spread; rear.p.x+=face*1.15*spread;
  hinge(rear,-.76*spread);
  // Keep the brush tucked into the last pair of ribs on the way down.
  const tuck=ease(t,1.74,2.29);
  v.lerpVectors(S.ribs[0].p,S.ribs[3].p,.5);
  d.subVectors(S.tail2.p,S.tail1.p);
  S.tail1.p.z-=1.87*spread;
  S.tail1.p.lerp(v,tuck);
  S.tail2.p.copy(S.tail1.p).addScaledVector(d,1-tuck);
  size(S.tail1,1-tuck); size(S.tail2,1-tuck);
}
// Bring whole panels around the flanks. Contract the leaf clusters
// towards the ribs as they leave the spine so each stays a dense shape.
function foliage(S,t,release) {
  for (let i=0;i<6;i++) {
    const n=S.panels[i], rib=S.ribs[i], back=S.body;
    const k=release ? t-.106*(2-i%3)-(i>=3?.073:0) : t-.178*(i%3)-.105*(i>=3);
    const open=release ? ease(k,.93,1.64) : 1-ease(k,1.41,2.38);
    n.p.copy(n.o.position).multiply(back.s).applyQuaternion(back.r).add(back.p).lerp(rib.p,open);
    if (!release) n.p.y+=1.17*pulse(k,1.24,1.9,2.49);
    n.r.copy(back.r).slerp(rib.r,open);
    n.s.copy(back.s).lerp(v.copy(rib.s).multiplyScalar(release?.85:.73),open);
  }
}
function mirror(a) {
  for (const n of a.list) {
    n.p.x=-n.p.x;
    n.r.y=-n.r.y; n.r.z=-n.r.z;
  }
}
const bowRest={mode:'roam',garden:true,length:1,t:0,seed:.3,face:-1};
const bays=Array.from({length:8},(_,i)=>'limb'+(i+1));
function bowPose(bow,b) {
  // Seat every new bay on the previous tip, then let its curvature
  // take the load. The lower return continues beneath the road.
  // Let the first leaves reach the grip before the bow takes root.
  const t=b.long-b.t-.28, o=bow.motion.reset(bowRest);
  for(let i=0;i<2;i++) {
    const J=bow.limbs[i].J;
    let parent=1;
    for(let j=0;j<8;j++) {
      const n=J[bays[j]], k=t-(i?.08:.15)*j;
      const grown=max(.0001,ease(k,0,.63));
      n.scale.setScalar(grown/parent);
      n.rotation.z+=(i?-.16:.25)*pulse(k,0,.27,.79);
      parent=grown;
    }
  }
  o.wine=ease(b.long-b.t,1.75,2.71);
  return o;
}

export function makeChange(forms) {
  let clipHer,clipStag,dye,band,stagHit,bowed,spring,proud,wear;
  let her,stag,a,s,A,S,hit,low,idle,open,active=0;
  const base=M(), unit=M();
  function prepare(f) {
    if (her) return;
    her=f; stag=forms.made.stag;
    wear=.55*(LEVEL.hits[0]+LEVEL.hits[1])/LEVEL.hits.reduce((a,b)=>a+b,0);
    a=read(her,bank(her)); s=read(stag,bank(stag));
    A=index(a); S=index(s);
    clipHer=sections(her,a); clipStag=sections(stag,s); dye=copper(her,a); band=amber(stag);
    hit=bank(her);
    open=sample(her,'open',1);
    low=sample(her,'kneel',.81);
    spring=sample(her,'grow',0,true);
    proud=sample(her,'roam',0,true);
    stagHit=bank(stag);
    bowed=sample(stag,'open',1);
    idle=sample(stag,'idle',0);
    blend(her,a,a,0); blend(stag,s,s,0);
  }
  function clear(b) {
    if (!active) return;
    clipHer(true); clipStag(true); dye(0); band.value=0;
    for (const n of a.list) n.o.matrixAutoUpdate=true;
    for (const n of s.list) n.o.matrixAutoUpdate=true;
    blend(her,open,open,0); blend(stag,idle,idle,0);
    her.root.scale.x=1; her.rig.rotation.y=her.root.rotation.y=0;
    stag.shine=her.shine=0; her.hurt.value=b?.form==='bow' ? wear : 0;
    if (forms.garden) {
      const bow=forms.garden;
      bow.root.visible=bow.string.visible=false; bow.root.scale.x=1; bow.first=true;
      bow.motion.reset(bowRest);
    }
    her.yaw=null; her.s.mode=stag.s.mode=''; forms.side=null;
    active=0;
  }
  function release(b) {
    const t=b.long-b.t+(b.mode==='grow'?WILDS.change.burst:0);
    if (!active) {
      if (stag.s.mode) read(stag,stagHit);
      else { blend(stag,bowed,bowed,0); read(stag,stagHit); stagHit.yaw=b.face*PI/2; }
      active=3;
    }
    const turn=b.face*PI/2, recoil=pulse(t,0,.41,1.19);
    const depth=-1.2*(1-ease(t,.46,2));
    stag.root.position.copy(her.root.position); stag.root.position.z=her.root.position.z=depth;
    stag.root.rotation.y=mix(stagHit.yaw,turn,ease(t,0,.89));
    her.root.rotation.y=0; her.rig.rotation.y=-YAW;
    forms.side=her.root.scale.x=-b.face;
    stag.root.visible=t<3.2; her.root.visible=t>1.02;
    stag.flash.w=b.flash>0?.4:0; her.flash.w=0;
    her.shine=her.shines.value=0; her.glow.visible=false; her.hurt.value=wear;
    stag.hurt.value=stagHit.hurt*(1-ease(t,.28,1.77));
    stag.shine=stag.shines.value=stagHit.shine*(1-ease(t,0,.36));
    stag.glow.visible=t<.36; stag.glow.scale.setScalar(5*stag.shine);
    blend(stag,stagHit,bowed,ease(t,.03,.77));
    blend(her,spring,proud,.79*ease(t,1.19,2.32)+.21*ease(t,2.32,3.98));
    her.J.body.position.y+=.16*pulse(t,3.12,3.77,4.36);
    her.J.head.rotation.x-=.21*pulse(t,2.47,3.65,4.58);
    her.J.arrow.visible=her.J.bow.visible=her.J.plate0.visible=her.J.plate1.visible=false;
    stag.J.neck.rotation.x-=.27*recoil;
    const curl=pulse(t,.31,1.08,1.84);
    stag.J.antlerL1.rotation.x+=.66*curl;
    stag.J.antlerR1.rotation.x+=.53*curl;
    stag.J.body.rotation.x+=.094*pulse(t,.28,1.16,1.86);
    const tilt=PI/2-YAW;
    resolve(a,base.makeRotationY(tilt)); resolve(s,unit);
    if (b.face>0) mirror(a);
    const fold=.39*ease(t,.29,1.77)+.61*ease(t,1.49,2.45);
    const horns=4.8-3.17*ease(t,.02,2.56);
    const trunk=3.12-2.27*ease(t,1.07,3.23);
    const paws=2.84-2.53*ease(t,.89,3.18);
    roots(A,S,paws,fold);
    mantle(A,S,trunk,fold,true);
    doors(A,S,t);
    petals(A,S,t,b.face);
    foliage(S,t,true);
    crown(A,S,horns,fold,true);
    for(let i=0;i<2;i++) {
      for(let j=0;j<3;j++) {
        const step=S.steps[i][j], beam=S.beams[i][j];
        step.p.copy(beam.p); step.r.copy(beam.r);
        size(step,1-ease(t,.04+.06*(2-j),.58+.07*i));
      }
      size(S.beams[i][3],1-ease(t,.03,.43));
    }
    if (b.face>0) mirror(a);
    q.setFromAxisAngle(up,-tilt);
    for(const n of a.list) { n.p.applyQuaternion(q); n.r.premultiply(q); }
    write(a); write(s); dye(paws); band.value=-t; clipHer(); clipStag();
  }
  function pose(b) {
    if (active && active!==b.phase) clear(b);
    if (b.phase===3) return release(b);
    const C=WILDS.change, m=b.mode;
    const t=b.long-b.t+(m==='ram'?C.kneel:m==='rise'?C.kneel+C.ram:0);
    if (!active) {
      if (her.s.mode && !her.s.garden) read(her,hit);
      else { blend(her,open,open,0); read(her,hit); hit.yaw=b.face*(PI/2-.34); }
      active=2;
    }
    const turn=b.face*PI/2, yaw=mix(hit.yaw,turn,ease(t,.06,1.64));
    const stretch=.29*ease(t,1.07,2.29)+.71*ease(t,1.88,4.04)+.042*pulse(t,3.54,4.05,4.67);
    const depth=-1.2*ease(t,1.4,3.85);
    stag.root.position.copy(her.root.position); stag.root.position.z=her.root.position.z=depth;
    stag.root.rotation.y=turn; her.root.rotation.y=yaw; her.rig.rotation.y=0; her.root.scale.x=1;
    stag.root.visible=t>.48; her.root.visible=t<3.31;
    stag.glow.visible=false; stag.shines.value=stag.shine=stag.hurt.value=stag.flash.w=0;
    her.flash.w=b.flash>0?.5:0;
    her.hurt.value=hit.hurt*(1-ease(t,.31,1.86));
    her.shine=her.shines.value=hit.shine*(1-ease(t,0,.36));
    her.glow.visible=her.shine>.02; her.glow.scale.setScalar(5*her.shine);
    blend(her,hit,low,ease(t,.03,1.08));
    const breath=pulse(t,.93,1.53,2.56);
    her.J.torso.rotation.x-=.21*breath; her.J.head.rotation.x-=.23*breath;
    her.J.hairA1.rotation.x+=.23*breath;
    her.J.arrow.visible=false;
    her.J.bow.scale.multiplyScalar(max(.0001,1-ease(t,.21,1.38)));
    her.J.bow.visible=t<1.38;
    blend(stag,idle,idle,0);
    stag.J.body.rotation.x+=.12*pulse(t,1.51,2.77,3.95);
    stag.J.neck.rotation.x+=.23*pulse(t,1.71,2.74,4.06)-.077*pulse(t,3.66,4.08,4.66);
    stag.J.head.rotation.y*=ease(t,2.8,4.3);
    resolve(a,base.makeRotationY(yaw-turn)); resolve(s,unit);
    roots(A,S,t,1-stretch);
    mantle(A,S,t,1-stretch);
    doors(A,S,0);
    foliage(S,t,false);
    crown(A,S,t,1-stretch);
    q.setFromAxisAngle(up,turn-yaw);
    for(const n of a.list) { n.p.applyQuaternion(q); n.r.premultiply(q); }
    write(a); write(s); dye(t); band.value=t; clipHer(); clipStag();
  }
  return {prepare,clear,pose,bowPose};
}
