// The last turn of the Pruning Hand. Both rigs travel together until
// the teeth close. The back tread settles onto the far side of the road.
import * as T from 'three';
import {M, still} from './models.js';
import {split} from './parts.js';
import {smooth, lerp, X, S} from './kit.js';
import {morning} from './areas.js';
import {rest, sample} from './bloom-rig.js';

const {sin, cos, abs, max, min, PI} = Math, degree = PI/180;
const duration = TIDE.fall;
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
  return (b,now,hand)=>{
    if (!gate) {
      if (forming) { form(duration); teeth(duration,0); }
      forming=false;
      root.visible=false; morning.k=0;
      return;
    }
    const t=elapsed(b), shine=smooth(3.69,4.54,t);
    morning.k=smooth(2.39,duration,t);
    root.visible=t>1.08;
    if (hand) {
      hand.light.intensity = (2+26*(b.aperture || 0))*(1-smooth(.2,1.42,t));
      hand.H.root.worldToLocal(hand.light.position.set(X(b.x),lerp(TIDE.low*S,3.52,smooth(.32,1.63,t)),3));
    }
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

// Sample the same strain key as the live magnet. No remembered draw
// pose is needed. The hinge transforms below are all local to the flower.
export function lastBloom(f,ribs,axes,works) {
  const lay = hingesFor(f);
  const R=f.root, J=f.J, neutral=rest(), C=rest(), yaw=new T.Quaternion();
  const petals=clawOrder.map((n,i)=>{
    const joint=J['petal'+n+'a'], foot=joint.position.clone(), angle=sockets[i];
    return {joint,foot,twist:Math.atan2(foot.x,foot.y)-angle,
      x:2.1*sin(angle),y:2.1*cos(angle),at:.81+i*.34};
  });
  const strays=[1,2,3,4].map(n=>{
    const j=J['drift'+n], foot=j.position.clone(), side=Math.sign(foot.x);
    return {j,foot,x:side*(foot.y>0 ? 2.35 : 1.84),y:foot.y>0 ? -1.55 : -2.11};
  });
  const shell=J['body-mesh'], ring=J['ring-gears'], back=J['ring-blades'];
  const bones=[J.heart,J.seed,J['cage-gear'],shell,ring,back,...ribs,...petals.map(a=>a.joint),...strays.map(a=>a.j)];
  const home=bones.map(j=>j.position.clone()), hinges=ribs.map(j=>j.position.x);
  let active=false;
  function reset() {
    for(let i=0;i<bones.length;i++) {
      const j=bones[i];
      j.position.copy(home[i]); j.scale.setScalar(1); j.quaternion.identity();
    }
    f.seed.position.set(0,0,1.6); f.seed.visible=f.halo.visible=true;
    lay(0,0); f.owner=null; active=false;
  }
  return (b,now,clips)=>{
    if (!b || gate.open) {
      if (active) reset();
      if (b) R.visible=false;
      return;
    }
    active=true;
    const t=elapsed(b), straighten=smooth(.14,1.27,t), land=smooth(.32,1.63,t);
    const close=smooth(.32,1.25,t), free=smooth(2.94,3.98,t);
    const jam=b.lastStrain>=0 && clips;
    if (jam) sample(clips.strain,0,b.lastStrain%1,neutral,C);
    else {
      C.x=C.y=C.dive=C.ring=C.squash=0; C.tilt=3*sin(now*.8);
      for(let i=0;i<5;i++) {
        const s=sin(now*1.5-i*1.25); C.p[i].a=4*s; C.p[i].b=2.4*s;
      }
    }
    const start=jam ? TIDE.hover*S + C.y*(TIDE.hover-TIDE.low)*S/2.21 : TIDE.hover*S;
    const height=lerp(start+.12*sin(now*1.3),3.52+sill(t),land)+.28*sin(PI*straighten);
    C.x=X(b.x)+C.x*b.look*(1-straighten)+(b.flash>.2 ? sin(now*60)*.1 : 0);
    C.y=0; C.dive*=1-straighten; C.tilt*=b.look*(1-straighten); C.squash*=1-straighten;
    const hitAngle = C.ring*degree + b.rotor;
    C.ring=360*b.winds + (hitAngle+.1*min(t,1))/degree - 22*land;
    for (let i=0;i<5;i++) {
      const q=C.p[i], ease=smooth(.14,1.01,t);
      const flat=1-smooth(first,first+.34,t);
      q.a=lerp(q.a,-5*flat,ease); q.b=lerp(q.b,5*flat,ease);
    }
    f.pose3(C,height);
    R.position.z=lerp(-.6,depth(t)+1.16,straighten);
    R.visible=t<4.08;
    f.flash.w=b.flash>0 ? .5 : 0;
    f.hot.value=0; f.hurt.value=.8*(1-smooth(.2,2.4,t));
    const withdraw=smooth(.15,1.06,t);
    J.needle.position.set(0,0,0);
    J.needle.rotation.z=-b.needle-206*degree;
    J.needle.scale.setScalar(tiny(.8*(1-max(0,min(1,C.p[0].a/50)))*(1-withdraw)));
    const gather = smooth(.74,2.25,min(t,first));
    ring.rotation.z=lerp(ring.rotation.z,2*PI*b.winds+PI*Math.round(hitAngle/PI),smooth(.46,1.66,min(t,first)));
    ring.position.set(0,-2.84*gather,-1.6+.98*gather);
    ring.scale.set(1-.48*gather,1-.93*gather,1-.82*gather);
    shell.scale.setScalar(tiny(1-smooth(1.75,3.18,t)));
    for(let i=0;i<4;i++) {
      const {j,foot,x,y}=strays[i], at=.32+i*.19, fly=smooth(at,at+1.66,min(first,t));
      j.position.set(lerp(foot.x,x,fly),lerp(foot.y,y,fly)+.55*sin(PI*fly),lerp(foot.z,.27,fly));
      j.rotation.z=(i===2 ? now*.4 : .1*sin(now*.7+(i===3 ? 4 : i*2)))+fly*1.5;
    }
    works.carry(t,R,ring,strays);
    const hold=min(first,t);
    for (let i=0;i<5;i++) {
      const {joint,foot,twist,x,y,at}=petals[i], settle=1-smooth(pressAt(i),pressAt(i)+.35,t);
      const turn=smooth(at,at+.89,hold)*settle, lock=smooth(at+.5,at+1.35,hold)*settle;
      joint.position.set(lerp(foot.x,x,turn),lerp(foot.y,y,turn),-.62*lock);
      joint.quaternion.premultiply(yaw.setFromAxisAngle(up,(twist-1.42)*turn-.88*lock));
      joint.scale.set(1-.42*turn,1-.16*turn,1).multiplyScalar(1-lock);
    }
    const heldSpin=-.72*(360*b.winds*degree+hitAngle+.1-22*degree*smooth(.32,1.63,first));
    lay(t,back.rotation.z,heldSpin);
    // Draw the cage closed over the bud. Pull the four leaves away
    // from the seam as the amber grows into the full-height opening.
    const iris=lerp(b.iris,0,close);
    J.heart.position.y=-.42*smooth(1.7,3.01,t);
    J.heart.position.z=-2.3*smooth(3.68,4.04,t);
    J.heart.scale.setScalar(tiny(1-smooth(3.56,4.08,t)));
    J['cage-gear'].rotation.z=19.77*degree*iris;
    J['cage-gear'].scale.setScalar(tiny(1-smooth(2.47,3.59,t)));
    for (let i=0;i<4;i++) {
      const j=ribs[i];
      j.position.x=hinges[i]*(1+1.58*free);
      j.quaternion.setFromAxisAngle(axes[i],-83*degree*(iris+free));
      j.scale.setScalar(tiny(1-smooth(3.34,4.03,t)));
    }
    J.seed.scale.set(1+.19*free,1+1.06*free,1);
    f.seed.position.y=J.heart.position.y;
    f.seed.material.opacity=(.08+.85*iris+.37*free)*(1-smooth(3.56,4.06,t));
    f.seed.scale.setScalar(2.4+3.4*iris+2*free);
    f.halo.material.opacity=.22*(1-smooth(1.15,3.25,t));
  };
}

// Lay a small chain of hinges down the length of each half of a shear.
// At rest every hinge inherits precisely the original blade transform.
// The same skinning weights drive the surface, outline and shadow.
function hingesFor(f) {
  const geo=f.mesh.geometry, {position:p,skinIndex:ids,skinWeight:weights,_kj}=geo.attributes;
  const bones=f.mesh.skeleton.bones.slice(), home=new T.Vector3();
  const add=(parent,x,y,z)=>{
    const bone=new T.Bone();
    parent.add(bone);
    bone.position.set(x,y,z).sub(home.setFromMatrixPosition(parent.matrixWorld));
    const pivot=bone.position.clone();
    const index=bones.length;
    bones.push(bone);
    return {bone,pivot,index};
  };
  f.root.updateMatrixWorld(true);
  const links=7;
  const strips=clawOrder.map((n,i)=>{
    const foot=f.J['petal'+n+'a'].position, phi=Math.atan2(foot.x,foot.y);
    const sx=sin(phi), sy=cos(phi);
    const halves=['a','b'].map(letter=>{
      const joint=f.J['petal'+n+letter];
      const chain=[];
      for(let j=0;j<=links;j++) {
        const r=.95+3.9*j/links, d=path(i+j/links);
        const h=add(joint,r*sx,r*sy,0);
        h.angle=phi-angle(d)-PI/2;
      h.r=r;
      h.to=Math.hypot(radius*sin(angle(d)),radius*cos(angle(d))-drop(d));
      h.arc=Math.atan2(radius*sin(angle(d)),radius*cos(angle(d))-drop(d))-phi;
        chain.push(h);
      }
      return chain;
    });
    return {sx,sy,phi,halves,points:[],at:pressAt(i),last:-1};
  });
  // Press the three broad arcs into the wheel's narrower toothed channel.
  // The hinges follow the rotating broken ring until it reaches the wheel.
  const hoops=[], sectors=24;
  for(let i=0;i<sectors;i++) {
    const a=2*PI*i/sectors;
    const h=add(f.J['ring-gears'],0,0,-1.6);
    h.x=cos(a); h.y=sin(a); hoops.push(h);
  }
  const back=f.J['ring-blades'];
  const saws=[[1.89,3.27,4.05],[-3.25,1.12,4.21],[1.62,-4.99,-4.86],[5.7,-.5,-4.91]].map(([x,y,z])=>add(back,x,y,z));
  for(const saw of saws) { saw.points=[]; saw.last=0; }
  const color=geo.attributes.color;
  const range={start:0,count:0};
  for(let i=0;i<p.count;i++) {
    const name=f.joints[_kj.getY(i)].name, x=p.getX(i), y=p.getY(i);
    if(name.startsWith('ring-blades')) {
      const n=p.getZ(i)>0 ? (x>0 ? 0 : 1) : (x>3.56 ? 3 : 2);
      ids.setX(i,saws[n].index);
      const r=color.getX(i),g=color.getY(i),b=color.getZ(i);
      if(max(r,g,b)>.125) saws[n].points.push({i,r,g,b});
    } else if(name.startsWith('ring-gears')) {
      const pos=sectors*(1+Math.atan2(y,x)/(2*PI));
      const n=Math.floor(pos), w=Math.round((pos-n)*255);
      ids.setXY(i,hoops[n%sectors].index,hoops[(n+1)%sectors].index);
      weights.array[4*i]=255-w; weights.array[4*i+1]=w;
    } else if(name.startsWith('petal')) {
      const strip=strips[clawOrder.indexOf(+name[5])];
      const chain=strip.halves[name[6]==='a'?0:1];
      const u=max(0,min(1,(x*strip.sx+y*strip.sy-.95)/3.9));
      const j=min(links-1,Math.floor(links*u)), w=Math.round((links*u-j)*255);
      ids.setXY(i,chain[j].index,chain[j+1].index);
      weights.array[4*i]=255-w; weights.array[4*i+1]=w;
      const r=color.getX(i),g=color.getY(i),b=color.getZ(i);
      // Leave the dark steel untouched. Only the porcelain and
      // lacquer need new colours as the cutting edges turn inwards.
      if(max(r,g,b)>.125) strip.points.push({i,u,r,g,b,brass:r>g*1.6 || abs(x*strip.sy-y*strip.sx)>1.16});
    }
  }
  f.root.updateMatrixWorld(true);
  const skeleton=new T.Skeleton(bones);
  f.mesh.bind(skeleton,f.mesh.bindMatrix);
  for(const [outline] of f.look.hulls) outline.bind(skeleton,outline.bindMatrix);
  ids.needsUpdate=weights.needsUpdate=true;
  // Choose four sockets in circular order from the last hit angle.
  // This keeps the saws on the outside, even after several full turns.
  const dock=[-4.77,-1.94,1.49,4.77], order=[1,0,3,2];
  const nearest = spin => {
    let v=Infinity, which=0;
    for(let i=0;i<4;i++) {
      const q=saws[order[i]].pivot;
      const a=Math.atan2(q.x,q.y)-spin;
      const gap=1-cos(a+2.42);
      if(gap<v) { v=gap; which=i; }
    }
    return which;
  };
  return (t,spin,held=0)=>{
    const col=geo.attributes.color;
    let low=col.count, high=-1;
    for(const strip of strips) {
      const a=t-strip.at, k=smooth(0,.43,a), inlay=smooth(.38,.72,a);
      if(strip.last===a || (a<0 && strip.last<0) || (a>.74 && strip.last>.74)) continue;
      const prev=strip.last;
      strip.last=a;
      for(const chain of strip.halves) for(let j=0;j<=links;j++) {
        const {bone,pivot,r,to,arc,angle}=chain[j];
        const fold=smooth(.045*j/links,.365+.06*j/links,a);
        if (!fold) {
          bone.position.copy(pivot); bone.rotation.z=0; bone.scale.setScalar(1);
          continue;
        }
        const around=strip.phi+arc*fold;
        const rad=lerp(r,to,fold)+.38*sin(PI*fold);
        bone.position.set(pivot.x-r*strip.sx+rad*sin(around),pivot.y-r*strip.sy+rad*cos(around),
          -.09*fold-1.08*inlay);
        bone.rotation.z=angle*fold;
        bone.scale.set(1-.55*k-.27*inlay,1-.32*k-.16*inlay,1-.74*k);
      }
      if((prev<=.12 && a<=.12) || (prev>=.57 && a>=.57)) continue;
      for(const q of strip.points) {
        if(min(a,prev)>.39+.18*q.u || max(a,prev)<.12+.18*q.u) continue;
        const v=smooth(.12+.18*q.u,.39+.18*q.u,a);
        low=min(low,q.i); high=max(high,q.i);
        col.setXYZ(q.i,lerp(q.r,q.brass ? .64 : .014,v),lerp(q.g,q.brass ? .29 : .076,v),lerp(q.b,q.brass ? .048 : .069,v));
      }
    }
    const crimp=smooth(2.69,3.38,t);
    for(const h of hoops) {
      const v=.57*crimp;
      h.bone.position.set(4.29*v*h.x,4.29*v*h.y,0);
      h.bone.scale.set(1-v,1-v,1);
    }
    const offset=nearest(held);
    for(let j=0;j<4;j++) {
      const i=order[(j+offset)%4], {bone,pivot}=saws[i];
      const k=smooth(.56+i*.24,2.53+i*.24,min(t,first));
      const r0=Math.hypot(pivot.x,pivot.y);
      const ratio=lerp(1,2.24/r0,smooth(0,.81,k));
      const d=dock[j], at=frontAt(d);
      const hold=smooth(first,1.87+.07*j,t), seat=smooth(at-.25,at+.2,t);
      const a=angle(d)+spin;
      const rim=lerp(2.45,2.15,seat);
      bone.position.set(lerp(pivot.x*ratio,rim*sin(a)-sin(spin)*drop(d),hold),
        lerp(pivot.y*ratio,rim*cos(a)-cos(spin)*drop(d),hold),
        lerp(lerp(pivot.z,1.85,smooth(0,.81,k)),2.4-1.45*seat,hold));
      bone.rotation.z=hold*PI*.78;
      bone.scale.set(1-.41*seat,1-.41*seat,1-.91*seat);
      if(saws[i].last!==seat) {
        saws[i].last=seat;
        for(const q of saws[i].points) {
          low=min(low,q.i); high=max(high,q.i);
          col.setXYZ(q.i,lerp(q.r,.59,seat),lerp(q.g,.28,seat),lerp(q.b,.053,seat));
        }
      }
    }
    if(high>=low) {
      // Merge with any changes still waiting for a visible frame.
      if(col.updateRanges.length) {
        low=min(low,range.start/3); high=max(high,(range.start+range.count)/3-1);
      } else col.updateRanges.push(range);
      range.start=3*low; range.count=3*(high-low+1);
      col.needsUpdate=true;
    }
  };
}

// The wheel on the far bank travels with the broken cuff. Keep both
// levels of detail, with faces ordered from the hub along the spokes
// and from the three copper arcs out to the teeth.
function forge(source) {
  const geo=new T.BufferGeometry(), p=source.attributes.position;
  for(const name in source.attributes) geo.setAttribute(name,source.attributes[name]);
  // The plates slide out of the hub and fan into six spokes.
  const at=p.clone(), spoke=new Uint8Array(p.count), plates=[];
  geo.setAttribute('position',at);
  for (const q of pieces(source)) {
    const r=Math.hypot(q.x,q.y);
    if (r<2 || r>4.96 || q.size.length()<1) continue;
    const a=1.29+Math.round((Math.atan2(q.y,q.x)-1.29)*3/PI)*PI/3;
    const begin=2.1+.19*(1+sin(a));
    plates.push({ids:q.ids,begin,last:-1});
    for(const i of q.ids) spoke[i]=1;
  }
  const idx=source.index.array, faces=[];
  for(let i=0;i<idx.length;i+=3) {
    const a=idx[i], b=idx[i+1], c=idx[i+2];
    const x=(p.getX(a)+p.getX(b)+p.getX(c))/3, y=(p.getY(a)+p.getY(b)+p.getY(c))/3;
    const r=Math.hypot(x,y), phase=1-cos(3*Math.atan2(x,y));
    const at=spoke[a] ? 2.03 : r<4.92 ? 1.79+.18*r : 2.33+.21*phase+.38*(r-5);
    faces.push({i,at});
  }
  faces.sort((a,b)=>a.at-b.at);
  const out=new Uint32Array(idx.length), times=new Float32Array(faces.length);
  for(let n=0;n<faces.length;n++) {
    const {i,at}=faces[n];
    times[n]=at;
    out[3*n]=idx[i]; out[3*n+1]=idx[i+1]; out[3*n+2]=idx[i+2];
  }
  geo.setIndex(new T.BufferAttribute(out,1));
  geo.boundingSphere=source.boundingSphere;
  let previous=-1;
  return {geo,pose(t){
    if(previous===t) return;
    previous=t;
    let dirty=false;
    for(const plate of plates) {
      const k=smooth(plate.begin,plate.begin+.64,t);
      if(plate.last===k) continue;
      plate.last=k; dirty=true;
      const c=cos((1-k)*.64)*k, s=sin((1-k)*.64)*k;
      for(const i of plate.ids) {
        const x=p.getX(i), y=p.getY(i);
        at.setXYZ(i,c*x-s*y,c*y+s*x,k*p.getZ(i));
      }
    }
    if(dirty) at.needsUpdate=true;
    let lo=0, hi=times.length;
    while(lo<hi) {
      const mid=(lo+hi)>>1;
      if(times[mid]<=t) lo=mid+1; else hi=mid;
    }
    geo.setDrawRange(0,3*lo);
  }};
}

export function foundry(marks) {
  const near=marks.filter(m=>m.near && m.x>236);
  const mark=near.find(m=>m.q.userData.model==='wheel');
  const g=mark.g, end=g.position.clone(), size=g.scale.x, tilt=g.rotation.y;
  const pier=g.children[1], mesh=mark.q.children[0];
  const gears=M.wheel.solid.map(forge);
  const others=near.filter(m=>m!==mark).map(m=>({g:m.g,y:m.g.position.y}));
  const pos=new T.Vector3(), move=new T.Vector3();
  return {
    pose(b) {
      const fell=b.mode==='fallen', t=fell ? elapsed(b) : 0;
      const sink=34*(fell ? 1-smooth(1.38,3.54,t) : smooth(0,1,b.storm));
      for(const w of others) w.g.position.y=w.y-sink;
      const detail=gears[mark.q.userData.lod===0 ? 0 : 1];
      // Use the prepared geometry during ordinary play as well, so
      // its buffers are already resident before the final arrow.
      mesh.geometry=detail.geo;
      if(!fell || t>=3.55) {
        detail.pose(duration);
        g.position.copy(end); g.position.y-=sink;
        g.scale.setScalar(size); g.rotation.y=tilt; pier.scale.setScalar(1);
        return;
      }
      const fly=smooth(first,3.52,t);
      pos.set(X(b.x),3.52+sill(t),depth(t)-.72);
      g.position.lerpVectors(pos,end,fly);
      g.position.y+=sin(PI*fly)*2.45;
      g.rotation.y=tilt*fly;
      g.scale.setScalar(lerp(.69,size,fly));
      const strut=tiny(smooth(2.42,3.37,t));
      const base=tiny(smooth(2.99,3.52,t));
      pier.scale.set(base,strut,base);
      detail.pose(t);
    },
    carry(t,R,ring,strays) {
      const leave=smooth(first,1.98,t), seal=smooth(2.61,3.32,t);
      const s=g.scale.x*5.58/4.28;
      move.copy(g.position).sub(R.position);
      ring.position.lerp(move,leave);
      ring.rotation.order='YXZ';
      ring.rotation.y=g.rotation.y*leave;
      ring.rotation.z+=.77*smooth(first,3.38,t);
      ring.scale.x=lerp(ring.scale.x,s,leave);
      ring.scale.y=lerp(ring.scale.y,s,leave);
      ring.scale.z=lerp(ring.scale.z,.55,leave)*(1-.96*seal);
      const z=leave*(1.63-1.6*seal);
      ring.position.x+=sin(g.rotation.y)*z;
      ring.position.z+=cos(g.rotation.y)*z;
      for(let i=0;i<4;i++) {
        const {j}=strays[i];
        if (i===3 || i===1) {
          // The lower two leaves travel no farther than the feet of
          // the arch. Their forward ends rock down onto the first tread.
          const side=i===3 ? -1 : 1, fold=smooth(first,1.96,t);
          pos.set(side*2.28,-2.62,.65);
          j.position.lerp(pos,fold);
          j.rotation.z=lerp(j.rotation.z,side*.44,fold);
          const latch=smooth(1.71,2.2,t);
          j.position.z-=.64*latch;
          j.scale.set(1-.48*latch,1-.48*latch,1-.82*latch);
          continue;
        }
        const fly=smooth(first+.04*i,i===2 ? 2.26 : 2.48,t);
        const spoke=1.29+i*2*PI/3;
        const begin=2.1+.19*(1+sin(spoke));
        const extend=smooth(begin,begin+.64,t);
        const a=mark.q.rotation.z+spoke+.64*(1-extend);
        const r=i===2 ? 0 : g.scale.x*(.63+2.55*extend);
        pos.set(r*cos(a),r*sin(a),1.3-2.1*seal).applyQuaternion(g.quaternion).add(move);
        j.position.lerp(pos,fly);
        const align=smooth(first,2.54,t);
        const aim=a-2.71;
        // Choose the shorter turn once at takeoff, even if a spoke
        // crosses the angle seam as the plate catches it.
        const delta=aim-j.rotation.z;
        const turns=Math.round((mark.q.rotation.z-mark.spin*t+spoke+.64-2.71)/(2*PI));
        j.rotation.z+=i===2 ? fly*1.28 : align*(delta-2*PI*turns);
        const stretch=sin(PI*smooth(1.9,3.21,t));
        const width=lerp(1,i===2 ? 1.94 : 1.04,fly)*(1-.72*seal);
        j.scale.set(width*(1+(i===0 ? .98*stretch : 0)),width,width);
      }
    },
    depth(hide,b) {
      if(b.mode!=='fallen') return;
      const k=smooth(first,1.85,elapsed(b));
      hide.x=lerp(hide.x,1,k); hide.y*=1-k;
    }
  };
}
