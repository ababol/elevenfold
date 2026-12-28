// The clockwork gate that opens beside the beaten hand. Its back tread settles onto the far side of the road.
import * as T from 'three';
import {M, still} from './models.js';
import {split} from './parts.js';
import {smooth, lerp, X, S} from './kit.js';
import {morning} from './areas.js';

const {sin, cos, abs, max, min, PI} = Math, degree = PI/180;
const duration = HAND.fall;
const elapsed = b => gate.open ? duration : duration - b.crumble;
const first = 1.335, beat = .327, radius = 1.99, half = radius*PI/2;
const pressAt = i => first + beat*i;
const path = u => 10.36*(u/5-.5);
const angle = d => max(-PI/2,min(PI/2,d/radius));
const drop = d => max(0,abs(d)-half);
const along = (x,y) => y > 0 ? radius*Math.atan2(x,y) : Math.sign(x)*(half-y);
const frontAt = d => first + .39 + beat*(.5+d/10.36)*5;
// The front tread projects 2.8 m from the gate. Rest it at the back
// edge of the road instead of leaving open water beneath the doorway.
const depth = t => -3.4 - 4.7*smooth(1.28,3.8,t);
const sill = t => -.04 - .89*smooth(1.28,3.8,t);
const tiny = k => max(.001,k);
const up = new T.Vector3(0,0,1);
const clawOrder = [4,3,2,1,5];
const sockets = [-2.32,-1.15,0,1.15,2.32];

function pieces(g) {
  const pos=g.attributes.position, parent=new Int32Array(pos.count).fill(-1), seen=new Map(), index=g.index.array;
  for (const i of index) {
    if (parent[i]!==-1) continue;
    const key = pos.getX(i) + '/' + pos.getY(i) + '/' + pos.getZ(i);
    parent[i]=seen.get(key) ?? i; seen.set(key,parent[i]);
  }
  function root(i) {
    while (parent[i]!==i) i=parent[i]=parent[parent[i]];
    return i;
  }
  for (let j=0;j<index.length;j+=3) {
    const a=root(index[j]);
    parent[root(index[j+1])]=a;
    parent[root(index[j+2])]=a;
  }
  const groups=new Map();
  for(let i=0;i<pos.count;i++) if (parent[i]>=0) {
    const a=root(i);
    if(!groups.has(a)) groups.set(a,[]);
    groups.get(a).push(i);
  }
  return [...groups.values()].map(ids=>{
    const box=new T.Box3(), pt=new T.Vector3();
    for(const i of ids) box.expandByPoint(pt.fromBufferAttribute(pos,i));
    const {x,y,z}=box.getCenter(pt), size=box.getSize(new T.Vector3());
    return {x,y,z,size,ids};
  });
}
// The model has a continuous cast arch and a separate brass edging.
// Give each vertex a time along the arc. Ahead of the arriving shear,
// the unlaid section is pinched into its moving heel.
function cast(geometry) {
  const {position:pos,color}=geometry.attributes, h=pos.array.slice(), colors=color.array.slice();
  const groups = pieces(geometry);
  for (const g of groups) {
    const {x,y,z,size} = g;
    g.last = 1;
    g.ax = x; g.ay = y; g.az = z;
    let at = 0, span = .65;
    if (size.y > 3.8 && z > .15) {
      g.angles = new Float32Array(g.ids.length);
      g.radius = size.x > 4 ? 2.18 : 1.4;
      at = frontAt(-5.18);
      span = 1.89;
      for (let n=0;n<g.ids.length;n++) {
        const j = g.ids[n]*3;
        g.angles[n] = along(h[j],h[j+1]-3.52);
      }
    } else if (abs(x)<.1 && z>-.1 && z<.15 && size.y>1.2) {
      // The resin core and its reflection grow tall first, then part
      // the folded blades across the two sides of the doorway.
      g.bud = true; at = 3.08 + z; span = 1.24;
      g.ay = 3.1; g.az = .55;
    } else if (y>5) {
      at = 2.58 + z*.1; g.ay = 5.57; g.az = .54;
    } else if (y<1.17 && abs(x)<.1 && size.z<.75) {
      at = 1.13 + (2.6-z)*.27; span = .72;
      g.tread = true; g.ay = 1.64; g.az = 1.21;
    } else if (y<1.1) {
      at = 1.37 + .16*(x>0); span = .6;
      g.ax = x*.54; g.ay = 1.59; g.az = .32;
    } else if (abs(x)>1.5 && y<2.8) {
      const lamp = abs(x)>2.1;
      at = (lamp ? 1.45+y*.25 : 1.55) + (x>0 ? .38 : 0);
      if (lamp && y>1.85 && y<2.05) at=3.63 + (x>0 ? .14 : 0);
      g.ay = lamp ? max(.42,y-.72) : 1.06;
      g.az = lamp ? 1.4 : z*.54;
    } else {
      at = 2.51 + (z< -1 ? .22 : 0);
      g.ax = 0; g.ay = 3.52; g.az = -.63;
      span = 1.06;
    }
    g.at = at; g.span = span;
  }
  return t => {
    let dirty = false, brass=false;
    for (const g of groups) {
      const k = smooth(g.at,g.at+g.span,t);
      if (g.last===k) continue;
      g.last = k; dirty = true;
      const d = min(5.18,path((t-first-.39)/beat)), a = angle(d);
      const ax = g.angles ? g.radius*sin(a) : g.ax;
      const ay = g.angles ? 3.52+g.radius*cos(a)-drop(d) : g.ay;
      const sx = g.bud ? smooth(.035,1,k) : k;
      const hinge = 1.48*(1-smooth(.22,.96,k));
      const open = smooth(0,.28,k);
      const sy = g.bud ? 1-(1-k)**3 : k;
      for (let n=0;n<g.ids.length;n++) {
        const i=g.ids[n], j=i*3;
        if (g.tread) {
          const heat=1-smooth(.22,.91,k);
          color.setXYZ(i,lerp(colors[j],.64,heat),lerp(colors[j+1],.32,heat),lerp(colors[j+2],.062,heat));
          brass=true;
        }
        if (k===1) { pos.setXYZ(i,h[j],h[j+1],h[j+2]); continue; }
        if (g.angles) {
          const w = smooth(g.angles[n],g.angles[n]+.57,path((t-first-.39)/beat));
          pos.setXYZ(i,lerp(ax,h[j],w),lerp(ay,h[j+1],w),lerp(.61,h[j+2],w));
        } else if (g.tread) {
          const y=h[j+1]-g.y, z=h[j+2]-g.z;
          const curl=.24*h[j]*h[j]*(1-k);
          pos.setXYZ(i,h[j]*open,lerp(ay,g.y,k)+open*(y*cos(hinge)-z*sin(hinge)+curl),
            lerp(g.az,g.z,k)+open*(y*sin(hinge)+z*cos(hinge)));
        } else pos.setXYZ(i,lerp(ax,h[j],sx),lerp(ay,h[j+1],sy),lerp(g.az,h[j+2],k));
      }
    }
    if (dirty) pos.needsUpdate=true;
    if (brass) color.needsUpdate=true;
  };
}

// The small toothed backing unrolls from the circular seed cage.
// Left teeth seat first. The right edge stays folded under its shear.
function ratchet(geo) {
  const pos=geo.attributes.position, points=[];
  for(const i of new Set(geo.index.array)) {
    const x=pos.getX(i), y=pos.getY(i), z=pos.getZ(i), r=Math.hypot(x,y);
    points.push({i,x,y,z,r,phi:Math.atan2(x,y),last:1});
  }
  let complete=true;
  return (t,spin)=>{
    if(complete && t>=3.8) return;
    complete=t>=3.8;
    let dirty=false;
    for(const q of points) {
      const a=q.phi-spin;
      const at=2.12+.85*(.5+.5*sin(a))+.28*max(0,-cos(a));
      const k=t>=3.8 ? 1 : smooth(at,at+.55,t);
      if (q.last===k) continue;
      dirty=true; q.last=k;
      const r=lerp(1.02,q.r,k)/q.r;
      pos.setXYZ(q.i,q.x*r,q.y*r,q.z*k);
    }
    if(dirty) pos.needsUpdate=true;
  };
}

export function makeExit(scene,beam,halo) {
  split('way-out','wheel','way-out-wheel','way-out');
  const root=still('way-out'), wheel=still('way-out-wheel');
  const light=new T.Mesh(new T.PlaneGeometry(2.6,5.4),beam('#ffd9a0',{sheet:true,bands:9}));
  const glow=halo('#ffd59a',11);
  const form=cast(M['way-out'].solid[0]), teeth=ratchet(M['way-out-wheel'].solid[0]);
  wheel.position.set(...M['way-out-wheel'].pivot);
  glow.position.set(0,3.1,.3); light.position.set(0,3.05,-.35);
  root.add(wheel,glow,light); root.visible=false; scene.add(root);
  let forming=false;
  return (b,now)=>{
    if (!gate) {
      if (forming) { form(duration); teeth(duration,0); }
      forming=false;
      root.visible=false; morning.k=0;
      return;
    }
    const t=elapsed(b), shine=smooth(3.69,4.54,t);
    morning.k=smooth(2.39,duration,t);
    root.visible=t>1.08;
    if (!root.visible) return;
    root.position.set(X(gate.x),sill(t),depth(t));
    form(t); forming=t<duration;
    wheel.visible=t>2.12;
    if(wheel.visible) teeth(t,now*.15);
    wheel.scale.setScalar(1+.036*sin(PI*smooth(3.21,3.82,t)));
    wheel.rotation.z=now*.15;
    glow.visible=light.visible=shine>0;
    light.material.uniforms.a.value=1.1*shine;
    glow.scale.setScalar(11*shine+.01);
  };
}
