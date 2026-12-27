// The same four feet, poll and mask in two skeletons. Work in metres in
// the stag's frame (+Z forward). The camera, ink and shadow see one pose.
import {tooFar} from './nearest.js';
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
    const light=name==='body' || name==='rump';
    const cast=light ? (name==='body'?2.63:2.26) : 1.06+(/Thigh/.test(name)?.58:/Foot/.test(name)?0:.24)
      +.11*name.startsWith('hind')+.08*name.endsWith('L');
    strips.push({offsets:Int32Array.from(offsets),at,cast,light,last:0});
  }
  return t=>{
    for(const r of strips) {
      // Negative time is the last change. The hooves go bronze first,
      // then the flanks take on the warm white of the passage.
      const dye=t<0 ? -ease(-t,r.cast,r.cast+(r.light?.89:.5)) : ease(t,r.at,r.at+.64);
      if(r.last===dye) continue;
      r.last=dye;
      for(const i of r.offsets) {
        if(dye<0) {
          color.array[i]=mix(home[i],r.light?3.6:.83,-dye);
          color.array[i+1]=mix(home[i+1],r.light?2.54:.32,-dye);
          color.array[i+2]=mix(home[i+2],r.light?1.26:.046,-dye);
          continue;
        }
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
  let her,stag,a,s,A,S,hit,low,idle,open,ending,active=0;
  const base=M(), unit=M();
  function prepare(f,palace) {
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
    ending=lastHunt(forms,her,a,A,hit,proud,sample(her,'open',1,true),clipHer,dye,stitch(f,A,palace.top));
    stagHit=bank(stag);
    bowed=sample(stag,'open',1);
    idle=sample(stag,'idle',0);
    blend(her,a,a,0); blend(stag,s,s,0);
  }
  function clear(b) {
    if (!active) return;
    if(active===4) ending.reset();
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
  function finish(b,palace,near) {
    // A completed save needs the open gate alone. It never has to
    // manufacture an impact pose or run the movement backwards.
    if(palace.t>=3.96) {
      clear(b);
      her.root.visible=false;
      return;
    }
    if(active && active!==4) clear(b);
    if(active!==4) ending.strike(b);
    active=4;
    ending.draw(b,palace,near);
  }
  function finishBow(bow) { return ending.bend(bow); }
  return {prepare,clear,pose,bowPose,finish,finishBow};
}

// Split the bronze by connected ornament, so a shaft, cornice or scroll
// never tears in two. All pivots below are in the gate's bind space.
function hinges(model) {
  const {joints}=model;
  if (joints.some(j=>j.name==='post0')) return;
  const g=model.solid[0], {position:p,skinIndex:skin}=g.attributes;
  const body=joints.findIndex(j=>j.name==='body');
  const first=joints.length;
  function socket(name,x,y,z) { joints.push({name,parent:'body',at:[x,y,z],world:[x,y,z]}); }
  for(let i=0;i<4;i++) socket('post'+i,i<2?-1.61:1.61,0,i%2?2.41:-2.41);
  socket('arch',0,5.75,0); socket('roof',0,6,0); socket('crown',0,6.45,0);
  socket('passage',1.85,3,0); socket('lamp',0,7.88,0);
  const links=Int32Array.from({length:p.count},(_,i)=>i);
  function find(i) {
    while(links[i]!==i) i=links[i]=links[links[i]];
    return i;
  }
  for(let i=0;i<g.index.count;i+=3) {
    const j=find(g.index.getX(i));
    links[find(g.index.getX(i+1))]=j;
    links[find(g.index.getX(i+2))]=j;
  }
  const boxes=[], top=model.roofParts=new Int8Array(p.count).fill(-1);
  for(let i=0;i<p.count;i++) {
    const j=find(i);
    (boxes[j] ||= new T.Box3()).expandByPoint(v.fromBufferAttribute(p,i));
  }
  for(let i=0;i<p.count;i++) {
    const j=skin.getX(i);
    if(j!==body && joints[j].parent!=='body') continue;
    if(joints[j].name.startsWith('door')) continue;
    const box=boxes[find(i)];
    const {x,y,z}=box.getCenter(v);
    const key=x>1.5 && Math.abs(z)<2 && y<4.4 ? 7 :
      y>7.7 && Math.abs(z)<.5 ? 8 : y>6.48 ? 6 : y>5.86 ? 5 :
      y>4.65 || box.max.x-box.min.x>2.5 || box.max.z-box.min.z>2.5 ? 4 :
      (x>0?2:0)+(z>0?1:0);
    // Keep the glowing glass on its original lamp joint. Only the
    // bronze cap and uprights of its frame belong to the mask.
    const frame=key===8 && (box.max.y>8.15 || box.min.y<7.7);
    if(key===6 || frame) {
      top[i]=z>2 && Math.abs(x)>1 ? (x<0?2:3) : box.min.y>7.5 ? 1 : 0;
    }
    skin.setX(i,first+(frame?6:key));
  }
  skin.needsUpdate=true;
}

export function royalGate(model,figure,halo,scene) {
  hinges(model);
  const f=figure('way-out'), J=f.J, light=halo('#ffd98a',7);
  const posts=[J.post0,J.post1,J.post2,J.post3], doors=[J.doorL,J.doorR];
  light.position.set(1,2.4,0); f.root.add(light); scene.add(f.root);
  f.root.visible=false;
  const out={show,t:0,x:0,turn:Q(),top:canopy(f,model.roofParts)};
  function show(g,b,seen) {
    f.root.visible=!!seen;
    if(!g) { out.top.fold(0); return; }
    const t=out.t=g.open || !b.crumble ? 4.65 : b.long-b.crumble;
    const yaw=.43*(1-ease(t,3.38,4.62));
    out.turn.setFromAxisAngle(up,yaw);
    out.x=(g.x-b.x)*.05+2.4;
    f.root.position.set(g.x*.05+2.4,0,0);
    f.root.quaternion.copy(out.turn);
    f.root.visible=seen && t>1.13;
    for(let i=0;i<4;i++) {
      const k=t-.106*(b.face<0?i:3-i), n=posts[i];
      const width=ease(k,1.13,1.98);
      n.scale.set(width,ease(k,1.13,2.48),width);
    }
    const arch=ease(t,2.08,3.02), roof=ease(t,2.5,3.42);
    J.arch.scale.setScalar(arch);
    J.roof.scale.set(roof,ease(t,2.84,3.6),roof);
    out.top.fold(t);
    const open=ease(t,3.91,4.62);
    for(let i=0;i<2;i++) {
      const n=doors[i], k=t-.13*i, fall=ease(k,1.93,3.04);
      n.position.y=4.18*(1-fall);
      n.position.z=(i?-1:1)*mix(.25,2.08,fall);
      n.position.x=-2.26*fall;
      n.rotation.y=(i?-1:1)*(1.45*open+.67*(1-fall));
      n.scale.set(ease(k,1.93,2.68),fall,ease(k,1.96,2.84));
    }
    const white=ease(t,3.02,3.94);
    J.passage.scale.set(white,ease(t,3.02,3.68),white);
    J.lamp.scale.setScalar(ease(t,3.69,4.05));
    light.visible=t>3.74; light.scale.setScalar(8*ease(t,3.74,4.56));
  }
  return out;
}

// One bend per bay of the great bow. The upper return traces the lintel,
// the buried return comes round the sill. Both end inside the far post.
const upper=[[-1.7,4.5],[-1.72,5.55],[-1.15,6.12],[-.45,6.27],[.4,6.27],[1.22,6.12],[1.7,5.58],[1.7,4.85],[1.7,4.24]];
const lower=[[-1.7,4.5],[-1.7,3.22],[-1.7,1.8],[-1.68,.54],[-1.12,.15],[0,.12],[1.15,.15],[1.68,.54],[1.7,1.38]];
function gild(f,time) {
  const m=f.mesh.material, before=m.onBeforeCompile;
  m.customProgramCacheKey=()=> 'hunt-filigree';
  m.onBeforeCompile=(shader,r)=>{
    before.call(m,shader,r);
    shader.uniforms.uWeave=time;
    shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
      uniform float uWeave;`).replace('#include <color_vertex>',`#include <color_vertex>
      if(uWeave>0.) {
        float k = smoothstep(0.,.78,uWeave-1.53-.042*(position.x+12.48));
        vColor.rgb=mix(vColor.rgb,vec3(.88,.4,.046)*(.58+min(1.,vColor.r*3.)),k);
      }`);
  };
}
function lastHunt(forms,her,a,A,hit,proud,sunk,clip,dye,drape) {
  const garden=forms.garden, time={value:0}, base=M().makeRotationY(-YAW);
  const old=garden.limbs.map(f=>bank(f)), rest=garden.limbs.map(f=>bank(f));
  const rows=garden.limbs.map((f,i)=>{
    gild(f,time);
    f.root.updateMatrix(); f.root.parent.updateMatrix();
    return {f, inv:M().multiplyMatrices(f.root.parent.matrix,f.root.matrix).invert(),
      links:bays.map(name=>rest[i].by[name]), arc:i?lower:upper};
  });
  const ends=[V(),V()], middle=V(), tip=V(), goal=V(), cursor=V(), rot=Q(), tilt=Q();
  const face=[A.head,A.mask], tail=[A.tail1,A.tail2,A.tail3,A.tail4];
  const exposed={mode:'open',garden:true,t:1,length:3,face:-1,seed:.3};
  let portal,side,slack,facing;
  function strike(b) {
    const live=her.s.garden && her.s.mode==='open' && garden.out;
    facing=live ? her.root.scale.x : -b.face;
    side=Math.sign(facing) || -b.face;
    if(!live) {
      blend(her,sunk,sunk,0);
      garden.out=garden.motion.reset(exposed);
    }
    read(her,hit);
    for(let i=0;i<2;i++) {
      read(rows[i].f,old[i]); ends[i].copy(garden.out.ties[i]);
    }
    slack=garden.out.sag; middle.copy(garden.out.string);
  }
  function reset() {
    drape(0);
    time.value=0;
    for(const row of rows) for(const n of row.links) n.o.matrixAutoUpdate=true;
  }
  // Gate coordinates to mirrored archer space. The door threshold is
  // on the hit mark, with the royal pavilion extending down the ride.
  function point(out,x,y,z) {
    out.set(x,y,z).applyQuaternion(portal.turn);
    out.x=(out.x+portal.x)*side;
    return out;
  }
  function tuck(n,x,y,z,k,from,to) {
    n.p.lerp(point(goal,x,y,z),ease(k,from,to));
    size(n,1-ease(k,mix(from,to,.34),to));
  }
  function draw(b,palace,near) {
    portal=palace;
    const t=time.value=palace.t;
    her.root.visible=near;
    if(!her.root.visible) return;
    her.root.position.set(b.x*.05,0,0);
    forms.side=her.root.scale.x=mix(facing,side,ease(t,0,.62));
    her.root.rotation.y=0; her.rig.rotation.y=-YAW;
    her.flash.w=b.flash>0?.5:0;
    her.shine=her.shines.value=hit.shine*(1-ease(t,0,.43));
    her.glow.visible=her.shine>.01; her.glow.scale.setScalar(5*her.shine);
    her.hurt.value=hit.hurt*(1-ease(t,.27,1.33));
    const stand=ease(t,.08,1.12);
    blend(her,hit,proud,stand);
    her.J.body.position.y+=.36*pulse(t,.32,1.08,1.82);
    her.J.head.rotation.x-=.28*pulse(t,.42,1.15,2.1);
    her.J.arrow.visible=her.J.bow.visible=her.J.plate0.visible=her.J.plate1.visible=false;
    resolve(a,base);
    // Transfer her weight over the threshold before her legs set.
    const stride=side*portal.x*ease(t,.47,1.81);
    for(const n of a.list) n.p.x+=stride;
    for(let i=0;i<4;i++) {
      const h=A[legs[i]], post=(i+2)%4;
      const k=t-.106*(side>0?post:3-post);
      const x=(i<2?1:-1)*side*1.61, z=i%2?2.41:-2.41;
      const step=ease(k,.52,1.42);
      h.foot.p.lerp(point(goal,x,.27,z),step);
      h.foot.p.y+=.48*pulse(k,.52,.99,1.42);
      h.shin.p.lerp(point(goal,x,h.hock?3:2.63,z),ease(k,.66,1.74));
      if(h.hock) h.hock.p.lerp(point(goal,x,1.45,z),ease(k,.64,1.57));
      h.p.lerp(point(goal,x,4.72,z),ease(k,.89,2.03));
      align(h,h.p,h.shin.p,h.shin.o.position,1);
      h.s.x=h.s.z=1-.46*ease(k,1.09,1.89);
      const next=h.hock || h.foot;
      align(h.shin,h.shin.p,next.p,next.o.position,1);
      if(h.hock) align(h.hock,h.hock.p,h.foot.p,h.foot.o.position,1);
      size(h.foot,1-ease(k,1.24,1.78));
      if(h.hock) size(h.hock,1-ease(k,1.39,1.94));
      size(h.shin,1-ease(k,1.49,2.21)); size(h,1-ease(k,1.78,2.44));
    }
    for(let i=0;i<4;i++) tuck(tail[i],1.61*side,3.9-i*.78,2.41,t+.12*i,1.17,2.33);
    for(let i=0;i<A.arms.length;i++) tuck(A.arms[i],-1.65*side,4.76,i<4?2.41:-2.41,t-.06*(i%4),1.01,2.49);
    for(const n of A.skirts) {
      const left=n.o.name.startsWith('skirtL');
      const k=t-(left?0:.13);
      n.p.lerp(point(goal,-2.26,4.67,left?1:-1),ease(k,1.22,2.71));
      hinge(n,-1.12*ease(k,1.4,2.36));
      size(n,1-ease(k,2.24,3.06));
    }
    tuck(A.rump,1.85,3.15,.25,t,1.53,3.16);
    A.body.p.lerp(point(goal,1.85,3,0),ease(t,1.94,3.58));
    A.body.r.slerp(identity,ease(t,2.26,3.43));
    A.body.s.y*=1+.59*pulse(t,2.46,3.36,3.96);
    size(A.body,1-ease(t,3.29,3.87));
    tuck(A.torso,0,5.81,0,t,1.61,3.26);
    tuck(A.neck,0,7.24,0,t,1.56,3.32);
    for(const n of A.train) {
      const k=t+.055*n.order;
      const gather=ease(k,1.87,3.36);
      n.p.lerp(point(goal,(n.order-1)*.52*side,7.77-(n.order-1)*.49,.6*n.order),gather);
    }
    const upright=ease(t,2.04,2.74);
    for(const n of face) {
      const mask=n===A.mask;
      const height=mask ? mix(7.92,8.05,upright) : mix(7.39,7.58,upright);
      n.p.lerp(point(goal,0,height,mask ? .72*upright : 0),ease(t,1.35,3.39-.52*upright));
      n.p.y+=1.01*pulse(t,1.04,2.31,3.43-.28*upright);
      n.r.slerp(identity,ease(t,1.41,3.12-.34*upright));
    }
    drape(t,portal,side);
    tilt.setFromAxisAngle(up,YAW);
    for(const n of a.list) { n.p.applyQuaternion(tilt); n.r.premultiply(tilt); }
    write(a); clip(); dye(-t);
  }
  function bend(bow) {
    const t=portal.t, stand=ease(t,.08,1.12);
    const o=bow.motion.reset(bowRest);
    for(let i=0;i<2;i++) {
      const row=rows[i], f=row.f;
      read(f,rest[i]);
      blend(f,old[i],rest[i],stand);
      o.ties[i].lerp(ends[i],1-stand);
      if(t<.89) {
        for(const n of row.links) n.o.matrixAutoUpdate=true;
        continue;
      }
      const arc=row.arc;
      rot.identity();
      point(tip,arc[0][0]*side,arc[0][1],2.41).applyMatrix4(row.inv);
      for(let j=0;j<8;j++) {
        const node=row.links[j].o, k=t-.034*j;
        const u=ease(k,.89,2.57);
        if(!j) {
          cursor.copy(node.position);
          cursor.add(v.set(side*portal.x*ease(t,.89,1.81),0,0).applyQuaternion(q.copy(f.root.quaternion).invert()).divide(f.root.scale));
          cursor.lerp(tip,u);
        }
        point(goal,arc[j+1][0]*side,arc[j+1][1],2.41).applyMatrix4(row.inv);
        d.subVectors(goal,tip); tip.copy(goal);
        const length=d.length()/3.2;
        rot.multiply(node.quaternion);
        // Turn towards the road first, then curl the tips down. This
        // selects the inward arc even for a tip turning through 180°.
        q.setFromAxisAngle(v.set(0,0,1),i?PI/2:-PI/2);
        tilt.copy(rot).slerp(q,pulse(k,.89,1.83,2.57)*.57);
        q.setFromUnitVectors(axis,d.normalize());
        tilt.slerp(q,u);
        const fold=ease(t+.055*j,2.39,3.54);
        const thin=max(.0001,mix(1,.48,u)*(1-fold));
        const span=mix(1,length,u), mat=row.links[j].mat;
        // Pinch the last line of each shrinking strip into its gold
        // fitting. A long zero-width strip can still leave an ink line.
        const along=span*max(.0001,1-ease(fold,.68,1));
        mat.compose(cursor,tilt,v.set(along,thin,thin));
        node.matrixAutoUpdate=false;
        if(!j) node.matrix.copy(mat);
        else node.matrix.multiplyMatrices(inv.copy(row.links[j-1].mat).invert(),mat);
        node.matrixWorldNeedsUpdate=true;
        cursor.add(v.set(3.2*span,0,0).applyQuaternion(tilt));
      }
    }
    o.string.lerp(middle,1-stand); o.sag=mix(slack,o.sag,stand);
    o.wine=1-ease(t,.13,.73);
    return o;
  }
  return {strike,draw,bend,reset};
}

// The pavilion has a hipped roof, a lantern and two bronze figures on
// the front eave. Store its actual surface before bending any of it.
function canopy(f,kind) {
  const g=f.mesh.geometry, {position:p,color:c}=g.attributes;
  const roof=[], surfaces=[[],[],[],[]];
  for(let i=0;i<p.count;i++) {
    const type=kind[i];
    if(type<0) continue;
    const pos=V().fromBufferAttribute(p,i), rgb=V().fromBufferAttribute(c,i);
    const {x,y}=pos;
    const u=min(1,max(0,(7.58-y)/1.42));
    const at=type>1 ? 3.03+.13*min(1,(8.4-y)/2) : type===1 ? 3.02 : 2.26+.29*u;
    const start=type>1 ? V().set(x<0?-1.84:1.47,8.64,.72)
      : type===1 ? V().set(0,7.77,0) : V().set(0,6.16,0);
    roof.push({i,pos,rgb,type,at,u,start});
  }
  for(let j=0;j<g.index.count;j+=3) {
    const i=g.index.getX(j), k=kind[i];
    if(k<0) continue;
    const b=g.index.getX(j+1), h=g.index.getX(j+2);
    surfaces[k].push({tri:new T.Triangle(V().fromBufferAttribute(p,i),V().fromBufferAttribute(p,b),V().fromBufferAttribute(p,h)),
      r:V().fromBufferAttribute(c,i),s:V().fromBufferAttribute(c,b),t:V().fromBufferAttribute(c,h)});
  }
  let last=-1;
  function fold(t) {
    if(t===last) return;
    if(t<2.26 || t>=3.82) {
      if(last>=2.26 && last<3.82) {
        for(const a of roof) { a.pos.toArray(p.array,3*a.i); a.rgb.toArray(c.array,3*a.i); }
        p.needsUpdate=c.needsUpdate=true;
      }
      f.J.crown.scale.setScalar(t>=3.82?1:0);
    } else {
      f.J.crown.scale.setScalar(1);
      for(const a of roof) {
        const k=ease(t,a.at,a.at+(a.type ? .59 : .54));
        v.lerpVectors(a.start,a.pos,k);
        if(a.type>1) v.y+=.14*pulse(t,3.18,3.51,3.82);
        v.toArray(p.array,3*a.i);
        const turn=a.type ? ease(t,3.32,3.77) : harden(t,a.u);
        if(a.type) v.set(1.7,.78,.08);
        else v.set(.88,.01,.038);
        v.lerp(a.rgb,turn).toArray(c.array,3*a.i);
      }
      p.needsUpdate=c.needsUpdate=true;
    }
    last=t;
  }
  return {surfaces,fold};
}

function harden(t,u) { return ease(t,2.92+.52*u,3.21+.52*u); }

// Project each section onto the bronze at load time. The three cords
// of velvet each have four strands, with four overlapping links per
// strand. Their longitudinal coordinate runs from the ridge to the hem.
function stitch(f,A,top) {
  const {position:p,color:c,skinIndex}=f.mesh.geometry.attributes;
  const pieces=[], mat=M(), sample=V(), bary=V(), gold=V().set(2.6,1.34,.09);
  const sockets=f.joints.map(j=>j.name.startsWith('mesh_')?j.parent:j.name);
  // Only the six long branches go out to the corners. The ears and
  // velvet hood are separate islands even where they meet the brow.
  const twigs=new Set(), links=new Map(), idx=f.mesh.geometry.index;
  const counts=new Uint32Array(sockets.length);
  for(let i=0;i<p.count;i++) counts[skinIndex.getX(i)]++;
  function root(i) {
    while(links.has(i)) i=links.get(i);
    return i;
  }
  for(let i=0;i<idx.count;i+=3) {
    if(sockets[skinIndex.getX(idx.getX(i))]!=='head') continue;
    const a=root(idx.getX(i)), b=root(idx.getX(i+1)), d=root(idx.getX(i+2));
    if(a!==b) links.set(b,a);
    if(a!==d) links.set(d,a);
  }
  for(let i=0;i<p.count;i++) {
    if(sockets[skinIndex.getX(i)]==='head' && Math.abs(p.getX(i))>.96) twigs.add(root(i));
  }
  for(const n of [...A.train,A.head,A.mask]) {
    const name=n.o.name, cloth=name.startsWith('hair');
    const bind=V().fromArray(f.joints.find(j=>j.name===name).world), points=[];
    const count=cloth ? sockets.reduce((sum,key,j)=>sum+(key===name?counts[j]:0),0)/4 : 0;
    for(let i=0;i<p.count;i++) {
      if(sockets[skinIndex.getX(i)]!==name) continue;
      const pos=V().fromBufferAttribute(p,i), rgb=V().fromBufferAttribute(c,i);
      const {x,y,z}=v.subVectors(pos,bind);
      const tine=n===A.head && twigs.has(root(i));
      const type=cloth ? 0 : tine ? (x<0?2:3) : 1;
      const u=cloth ? min(1,max(0,(n.order-1-z/1.53)/4)) : min(1,max(0,(.59-z)/1.55));
      const guide=V();
      if(cloth) {
        const strand=Math.floor(points.length/count), half=(strand<2?1:-1);
        const lane=name.charCodeAt(4)-65;
        const across=(x-(.45-.30*strand))*.66;
        const angle=(lane*2+strand%2+.5)*PI/6+across;
        const r=.29+1.98*u;
        guide.set(half*r*Math.sin(angle),7.6-1.42*(2*u-u*u)+y*.14,r*1.17*Math.cos(angle));
      } else if(tine) {
        guide.set(Math.sign(x)*(1.56+.3*(x*x-1)),6.39+1.92*u,2.42+.18*(y-1));
      } else guide.set(x*.63,7.95+.49*y,.31+.19*z);
      let nearest=Infinity;
      const end=V(), tone=V();
      for(const face of top.surfaces[type]) {
        if(tooFar(face.tri,guide,nearest)) continue;
        face.tri.closestPointToPoint(guide,sample);
        const dist=sample.distanceToSquared(guide);
        if(dist>=nearest || !face.tri.getBarycoord(sample,bary)) continue;
        nearest=dist;
        end.copy(sample);
        tone.copy(face.r).multiplyScalar(bary.x).addScaledVector(face.s,bary.y).addScaledVector(face.t,bary.z);
      }
      // Fan the two branches in the plane of the face before they
      // turn down to the near corners of the angled pavilion.
      if(tine) guide.set(x*.92+(x<0?-1.65:1.13)*u,
        7.97+Math.sin(PI*u)*.56+.64*(y-.66*u),.62+.24*u+.19*x*x);
      const at=cloth ? 2.05+.39*u : tine ? 2.53+.12*(1-u) : 3.11-.09*y;
      points.push({i,pos,rgb,guide,end,tone,at,u,tine});
    }
    pieces.push({n,points,bind,cloth});
  }
  // Only the paired positions and colours are needed after loading.
  top.surfaces=null;
  let dirty=false, last=0;
  return (t,gate,side)=>{
    const prior=last;
    last=t;
    if(t<=2.05 || t>=3.81) {
      if(t>=3.81) for(const b of pieces) b.n.o.visible=false;
      if(!dirty) return;
      for(const b of pieces) for(const a of b.points) {
        a.pos.toArray(p.array,3*a.i); a.rgb.toArray(c.array,3*a.i);
      }
      dirty=false;
    } else {
      for(const b of pieces) {
        const n=b.n;
        // Go back through the live joint to bind space, so the ink
        // and the canal reflection use the very same folded surface.
        mat.compose(n.p,n.r,n.s).invert();
        for(const a of b.points) {
          if(t<=a.at && prior<=a.at) continue;
          const k=ease(t,a.at,a.at+(b.cloth ? .74 : .63));
          const set=b.cloth ? harden(t,a.u) : a.tine ? ease(t,3.18+.21*(1-a.u),3.76) : ease(t,3.33,3.77);
          v.lerpVectors(a.guide,a.end,set);
          if(b.cloth) v.y+=.23*(1-set)+.28*pulse(t,a.at,a.at+.41,a.at+.9);
          v.applyQuaternion(gate.turn);
          v.x=(v.x+gate.x)*side;
          v.applyMatrix4(mat).add(b.bind).lerp(a.pos,1-k).toArray(p.array,3*a.i);
          v.copy(a.rgb);
          if(a.tine) v.lerp(gold,k);
          v.lerp(a.tone,set).toArray(c.array,3*a.i);
        }
      }
      dirty=true;
    }
    p.needsUpdate=c.needsUpdate=true;
  };
}
