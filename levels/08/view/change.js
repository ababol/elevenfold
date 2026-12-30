// The whorl is a single continuous surface. Cut along existing triangle
// edges, once, before figure() binds the bones. Each lip gets a return of
// luminous nacre. All three passes (colour, line, shadow) share the cuts.
import {tooFar} from './nearest.js';
import * as T from 'three';
import {figure} from './models.js';
import {X} from './kit.js';
import {MOVES} from './isle-moves.js';
const {sin, cos, PI, max, min, abs} = Math;
const mix = (a,b,t) => a+(b-a)*t;
function ease(k,a,b) {
  const x = min(1,max(0,(k-a)/(b-a)));
  return x*x*(3-2*x);
}
const pulse = (k,a,b,c) => ease(k,a,b)*(1-ease(k,b,c));
const count = 11;
function sector(y,z) {
  const r = Math.hypot(y-4.59,z+2.05);
  if (r<1.46) return count;
  const a = Math.atan2(y-4.59,z+2.05) + .13*r;
  return Math.floor((a/(2*PI)+1)%1*count);
}
export function cutShell(model) {
  const g = model.solid[0], attr = g.attributes, p = attr.position, s = attr.skinIndex;
  const joints = model.joints, shell = joints.find(j=>j.name==='shell');
  const first = joints.length, plate = [], edges = new Map(), copies = new Map();
  const src = [], ids = [], triangles = [], sides = [];
  for (let i=0; i<=count; i++) {
    const a = (i+.5)*2*PI/count-.42, r = i===count ? 0 : i===0 || i===10 ? 3.85 : 2.8;
    const at = [0,r*sin(a),r*cos(a)];
    plate.push({a,at,edge:[],last:0});
    joints.push({name:'plate'+i,parent:'shell',at,world:at.map((v,k)=>v+shell.world[k])});
  }
  g.userData.plates = plate;
  function vertex(i,j) {
    const key = i*256+j;
    if (!copies.has(key)) {
      copies.set(key,src.length);
      src.push(i); ids.push(j);
    }
    return copies.get(key);
  }
  const pos = i => p.getX(i)*71.253+p.getY(i)*3.764+p.getZ(i);
  const index = g.index.array;
  for (let t=0; t<index.length; t+=3) {
    const u=index[t], v=index[t+1], w=index[t+2];
    let j=s.getX(u);
    if (joints[j].name==='shell_mesh') {
      const y=(p.getY(u)+p.getY(v)+p.getY(w))/3, z=(p.getZ(u)+p.getZ(v)+p.getZ(w))/3;
      j = first+sector(y,z);
      for (let k=0;k<3;k++) {
        const a=index[t+k], b=index[t+(k+1)%3], x=pos(a), y=pos(b);
        const key = min(x,y)*91.913+max(x,y), prev=edges.get(key);
        if (!prev) edges.set(key,{a,b,j});
        else if (prev.j!==j) sides.push(prev,{a,b,j});
      }
    }
    triangles.push(vertex(u,j),vertex(v,j),vertex(w,j));
  }
  const lip = src.length;
  for (const {a,b,j} of sides) {
    const k=src.length;
    src.push(a,b,a,b); ids.push(j,j,j,j);
    triangles.push(k,k+1,k+2,k+2,k+1,k+3);
  }
  for (const key in attr) {
    const old=attr[key], d=old.itemSize, buffer=new old.array.constructor(src.length*d);
    for (let i=0;i<src.length;i++) for (let k=0;k<d;k++) buffer[i*d+k]=old.array[src[i]*d+k];
    g.setAttribute(key,new T.BufferAttribute(buffer,d,old.normalized));
  }
  for (let i=0;i<src.length;i++) {
    attr.skinIndex.setX(i,ids[i]);
    if (i<lip) continue;
    plate[ids[i]-first].edge.push(i);
    attr._kj.setX(i,13);
    attr.color.setXYZ(i,.19,.04,.055);
    if ((i-lip)%4>=2) {
      const n=attr._sn;
      attr.position.setXYZ(i,p.getX(src[i])-.43*n.getX(i),p.getY(src[i])-.43*n.getY(i),p.getZ(src[i])-.43*n.getZ(i));
    }
  }
  g.setIndex(triangles);
  g.userData.seams = {start:lip*3,count:(src.length-lip)*3};
  attr.color.setUsage(T.DynamicDrawUsage);
  // The three already chipped pieces follow their parent sectors.
  for (const j of joints) if (/^(shard|crack)\d$/.test(j.name)) {
    const host=joints[first+sector(j.world[1],j.world[2])];
    j.parent=host.name; j.at=j.world.map((v,k)=>v-host.world[k]);
  }
  // No lower LOD in this file. Arrange the index buffer in retirement
  // order so folded skin and submerged plates leave all passes together.
  ranges(g,joints,n => {
    if (n.startsWith('plate')) return release[+n.slice(5)]+.31;
    if (/^(shard|crack)/.test(n)) return .61;
    if (n==='hole_mesh') return .37;
    if (n.startsWith('long')) return .74;
    return .65;
  });
}
function ranges(g,joints,when) {
  const index=g.index.array, bins=new Map();
  const times=joints.map(j=>when(j.name));
  for (let i=0;i<index.length;i+=3) {
    const t=times[g.attributes.skinIndex.getX(index[i])];
    if (!bins.has(t)) bins.set(t,[]);
    bins.get(t).push(index[i],index[i+1],index[i+2]);
  }
  let at=0;
  g.userData.ends=Array.from(bins.keys()).sort((a,b)=>a-b).map(t=>{
    const v=bins.get(t);
    index.set(v,at); at+=v.length;
    return {t,at};
  });
}
function trim(g,k,comes) {
  const list=g.userData.ends;
  let at=0;
  for (let i=0;i<list.length && k>=list[i].t;i++) at=list[i].at;
  if (comes) g.setDrawRange(0,at);
  else g.setDrawRange(at,g.index.count-at);
}
function lightEdge(g,q,heat) {
  if (q.last===heat) return;
  const col=g.attributes.color;
  for (let l=0;l<q.edge.length;l++) col.setXYZ(q.edge[l],.19+2.7*heat,.04+.85*heat,.055+.09*heat);
  if (!col.updateRanges.length) col.updateRanges.push(g.userData.seams);
  col.needsUpdate=true; q.last=heat;
}

function plates(f,k) {
  const list=f.mesh.geometry.userData.plates;
  for (let i=0;i<list.length;i++) {
    const q=list[i], j=f.J['plate'+i], a=q.a;
    const start=.075+.052*(i===count ? 10 : min(abs(i-2),count-abs(i-2))*1.76);
    const lift=pulse(k,start,start+.155,start+.34), set=ease(k,start,start+.25);
    const d=.81*lift+.045*set;
    const heat=pulse(k,start-.045,start+.12,start+.39)+.23*set;
    lightEdge(f.mesh.geometry,q,heat);
    j.position.set(q.at[0],q.at[1]+d*sin(a),q.at[2]+d*cos(a));
    j.rotation.set(-.085*lift,.09*lift*cos(a),-.09*lift*sin(a));
  }
}

const pivot=new T.Vector3(0,4.15,-.9);
export function prepareChange(f) {
  f.strike = f.joints.map(j=>({j:f.J[j.name],r:new T.Quaternion(),s:new T.Vector3(),p:new T.Vector3()}));
}
function save(f,b) {
  for (const q of f.strike) {
    q.r.copy(q.j.quaternion); q.p.copy(q.j.position); q.s.copy(q.j.scale);
  }
  f.damage0=f.hurt.value; f.damage1=.75*bossHurt();
  const fresh=f.life.yaw===null;
  f.yaw0=fresh ? b.face*(PI/2-.27) : f.root.rotation.y;
  f.spin0=f.rig.rotation.x;
  f.ahead0=fresh ? f.shift*sin(f.yaw0) : f.ahead||0;
}
function blend(f,k) {
  for (const q of f.strike) {
    q.j.quaternion.slerp(q.r,1-k);
    q.j.position.lerp(q.p,1-k); q.j.scale.lerp(q.s,1-k);
  }
  const o=f.life;
  o.yaw=mix(f.yaw0,o.yaw,k); f.root.rotation.y=o.yaw; f.root.scale.set(o.yaw>0 ? -TALL : TALL,TALL,TALL);
  o.spin=mix(f.spin0,Math.round(f.spin0/(2*PI))*2*PI,k);
  f.rig.rotation.x=o.spin;
  f.rig.position.copy(pivot).applyEuler(f.rig.rotation).negate().add(pivot);
  f.ahead=mix(f.ahead0,f.ahead,k);
}

// Absolute poses. Capture only the incoming pose, never feed yesterday's
// interpolation into today's. The idle sine waves run on the game clock.
export function changing(f,b,now,h) {
  const rise=b.mode==='rise', o=f.life;
  if (!rise && !(b.phase===2 && b.mode==='roar')) {
    if (f.changing===b && b.phase===2 && b.mode==='idle' && f.changeMode==='roar') f.changing=null;
    if (f.changing) {
      for (const q of f.strike) {
        const j=q.j;
        j.rotation.set(0,0,0); j.scale.setScalar(1);
      }
      for (const j of f.joints) f.J[j.name].position.fromArray(j.at);
      f.mesh.geometry.setDrawRange(0,Infinity);
      if (h) {
        h.mesh.geometry.setDrawRange(0,Infinity);
        rest(h,now);
      }
      o.yaw=null; o.spin=o.tuck=o.go=0; o.move=null;
      o.off1=o.off2=o.off3=o.t=0;
      o.look[0]=o.look[1]=0; o.shine=undefined;
      f.hurt.value=.75*bossHurt();
      f.changing=null;
    }
    if (f.phase!==b.phase || f.returning) plates(f,b.phase>1 ? 1 : 0);
    f.light=1; f.returning=false; f.phase=b.phase;
    return false;
  }
  if (f.changing!==b || f.changeMode!==b.mode) { save(f,b); f.changing=b; f.changeMode=b.mode; }
  const duration=rise ? TUNE.boss.rise : TUNE.boss.crack, k=1-b.t/duration;
  f.hurt.value=mix(f.damage0,f.damage1,ease(k,0,.39));
  const recoil=pulse(k,0,.115,.32), tuck=pulse(k,.27,.54,.814), stretch=pulse(k,.56,.792,.985);
  const J=f.J, br=sin(1.1*now);
  for (const j of f.joints) {
    const joint=J[j.name];
    joint.position.fromArray(j.at); joint.rotation.set(0,0,0); joint.scale.setScalar(1);
  }
  o.name=b.mode; o.move=null; o.go=0; o.x=b.x; o.tuck=tuck;
  o.yaw=b.face*(PI/2-.27+.25*pulse(k,.04,.43,.84)); f.ahead=f.shift*sin(o.yaw)*(1-tuck);
  if (rise && h) {
    f.returning=true;
    uncoil(f,h,b,k,now);
    return true;
  }
  const pitch=.02*br-.17*recoil+.12*tuck-.105*stretch;
  J.body.rotation.x=pitch;
  J.body.position.y+=.05*br+3.2*abs(pitch)+.33*recoil-.55*tuck+.16*stretch;
  J.shell.rotation.set(.018*br-.24*tuck+.09*stretch,0,.02*sin(now*.8));
  J.head.rotation.x=.03*br-.24*recoil+.35*tuck-.19*stretch;
  J.head.position.z-=1.5*tuck;
  J.head.scale.setScalar(1-.28*tuck);
  J.jaw.rotation.x=(.06+.05*br+.68*recoil+.32*stretch)*(1-tuck);
  J.hood.rotation.x=-1.34*tuck+.02*br;
  for (let i=0;i<6;i++) {
    const e=i<3?1:-1, w=now*(1.3+i%3*.23)+i*1.9, n='arm'+'ABCDEF'[i];
    const q=pulse(k,.245+.018*(i%3),.54,.79+.019*(i%3)), reach=.7*recoil+.58*stretch;
    J[n+1].rotation.set(.10*sin(w)+.9*q-reach,e*(.09*sin(w*.8)+.39*reach),0);
    J[n+2].rotation.set(.16*sin(w-.9)+.8*q-.35*reach,e*.1*sin(w*.7-.6),0);
    J[n+3].rotation.x=.26*sin(w-1.8)+.9*q-.32*stretch;
    J[n+1].scale.setScalar(1-.66*q);
  }
  for (let e=-1;e<=1;e+=2) {
    const n=e===1?'L':'R';
    J['pupil'+n].rotation.y=-e*.14;
    for (let i=1;i<=5;i++) {
      const w=now*.9+e-i*.75, j=J['long'+n+i];
      j.rotation.set(.05*sin(w)-.074*recoil+.16*tuck-.03*stretch,-e*(.06*sin(w*.8)+.24*tuck),0);
      if (i===1) j.scale.setScalar(1-.78*tuck);
    }
  }
  J.shard1.scale.setScalar(max(.0001,1-ease(k,.2,.4)));
  J.crack1.scale.copy(J.shard1.scale);
  J.crack2.scale.setScalar(.053+.947*pulse(k,.14,.31,.69));
  J.crack3.scale.setScalar(.0001);
  o.off1=.5; o.shine=1.12+.12*sin(now*5);
  J.hole.scale.setScalar(min(1.2,o.shine)+.27*recoil);
  f.open=true; f.light=1-ease(k,0,.225)+ease(k,.777,.966);
  f.returning=true; plates(f,k);
  blend(f,ease(k,0,.145));

  return true;
}

// On the way up, sample the actual idle keys directly. The unfurl ends
// on that frame, regardless of how often the picture was drawn.
const idle=MOVES.idle, point=new T.Vector3();
function channel(v,a,b,t,otherwise=0) {
  return v ? mix(v[a],v[b],t)*.001 : otherwise;
}
function rest(f,now) {
  const x=now%idle.len*30, i=Math.floor(x), a=i*3, b=(i+1)%idle.n*3, t=x-i;
  for (const q of f.joints) {
    const n=q.name, j=f.J[n], r=idle.turn[n], m=idle.move[n], s=idle.size[n];
    const def=n.length===8 && n.startsWith('wallarm') ? .001 : 1;
    j.position.set(q.at[0]+channel(m,a,b,t),q.at[1]+channel(m,a+1,b+1,t),q.at[2]+channel(m,a+2,b+2,t));
    j.rotation.set(channel(r,a,b,t),channel(r,a+1,b+1,t),channel(r,a+2,b+2,t));
    j.scale.set(channel(s,a,b,t,def),channel(s,a+1,b+1,t,def),channel(s,a+2,b+2,t,def));
  }
}

// Free the rim, then peel the stripes back over the shoulders. The small
// inner whorl lingers after the last large plate has started to fall.
const release=[.17,.23,.286,.351,.402,.468,.511,.439,.36,.25,.128,.556];
function shedShell(f,k) {
  const list=f.mesh.geometry.userData.plates;
  trim(f.mesh.geometry,k,false);
  for (let i=0;i<list.length;i++) {
    const q=list[i], j=f.J['plate'+i], a=q.a, start=release[i];
    const pry=ease(k,start-.064,start+.064), t=ease(k,start,start+.31);
    const out=cos(a)>0 ? 1 : -1;
    lightEdge(f.mesh.geometry,q,.23*(1-t)+.37*pulse(k,start-.06,start+.025,start+.126));
    const radius=.045+1.05*pry;
    j.position.set(-out*t*(3.3+i%3),q.at[1]+radius*sin(a)+2.4*t-12*t*t,
      q.at[2]+radius*cos(a)+out*t*(6.9+i%3));
    j.rotation.set(out*(.12*pry+1.84*t),.46*t,.3*t*sin(a));
    j.scale.setScalar(max(.001,1-.42*t-ease(t,.75,1)));
  }
}

function uncoil(f,h,b,k,now) {
  const J=f.J, H=h.J;
  const recoil=pulse(k,0,.104,.27), gather=pulse(k,.067,.25,.49);
  const unfold=ease(k,.24,.68), pride=pulse(k,.58,.805,.985);
  const o=f.life;
  o.yaw=b.face*mix(PI/2-.27,.5,unfold);
  f.ahead=f.shift*sin(o.yaw)*(1-unfold);
  J.body.rotation.x=-.14*recoil+.11*gather;
  J.body.position.y+=.51*recoil-.24*gather;
  J.head.rotation.x=-.14*recoil+.12*gather;
  J.hood.rotation.x=-.35*gather;
  J.jaw.rotation.x=.45*recoil;
  J.shell.rotation.x=.09*recoil-.14*gather;
  J.shard1.scale.setScalar(.0001); J.crack1.scale.setScalar(.0001);
  J.crack3.scale.setScalar(.0001);
  J.hole.scale.setScalar(1.11);
  for (const j of f.joints) if (j.name.length===5 && j.name.startsWith('arm')) {
    J[j.name].rotation.x=-.31*recoil+.16*gather;
  }
  blend(f,ease(k,0,.125));
  shedShell(f,k);
  f.light=1-ease(k,0,.148); f.open=k<.148;
  f.root.visible=k<=.87;
  trim(h.mesh.geometry,k,true);
  rest(h,now);
  h.root.visible=k>.125;
  h.root.rotation.y=f.root.rotation.y; h.root.scale.copy(f.root.scale);
  h.root.position.set(X(b.x)+f.ahead,0,0);
  h.flash.w=0;
  // Share the two moving origins. Fold only the mesh under each joint,
  // leaving the socket available to its partner throughout the transfer.
  H.body.position.lerp(J.body.position,1-unfold);
  J.body.position.copy(H.body.position);
  H.head.position.lerp(J.head.position,1-unfold);
  J.head.position.copy(H.head.position);
  H.body.rotation.x+=.16*gather-.06*pride;
  H.body.scale.y+=.073*pride;
  H.head.rotation.x-=.12*pride;
  const mantle=ease(k,.125,.523);
  const width=ease(k,.125,.428);
  H.body_mesh.scale.set(max(.001,width),max(.001,mantle),max(.001,width));
  J.body_mesh.scale.setScalar(max(.001,1-ease(k,.325,.56)));
  H.head_mesh.scale.setScalar(max(.001,ease(k,.204,.48)));
  J.head_mesh.scale.setScalar(max(.001,1-ease(k,.39,.59)));
  J.hood.scale.setScalar(max(.001,1-ease(k,.328,.6)));
  J.hood.position.y-=1.95*ease(k,.328,.6);
  J.jaw.scale.setScalar(max(.001,1-ease(k,.388,.514)));
  H.jaw.scale.multiplyScalar(max(.001,ease(k,.3,.46)));
  for (let e=-1;e<=1;e+=2) {
    const side=e>0?'L':'R', old=J['eye'+side], eye=H['eye'+side];
    eye.position.lerp(old.position,1-unfold); old.position.copy(eye.position);
    old.scale.setScalar(max(.001,1-ease(k,.43,.552)));
    eye.scale.multiplyScalar(max(.001,ease(k,.365,.494)));
    const horn=H['horn'+side], open=ease(k,.34+.04*e,.73+.04*e);
    horn.scale.multiplyScalar(max(.001,open+.075*pride));
    horn.rotation.z+=e*(.94*(1-open)-.13*pride);
  }
  for (let i=0;i<8;i++) {
    const name=i<6?'arm'+'ABCDEF'[i]+'1':i===6?'longL1':'longR1';
    const old=J[name], arm=H[name], start=i<6 ? .234+i*.025:.375+(i-6)*.086;
    arm.position.lerp(old.position,1-unfold); old.position.copy(arm.position);
    old.scale.setScalar(max(.001,1-ease(k,start+.081,start+.274)));
    arm.scale.multiplyScalar(max(.001,ease(k,start,start+.223)));
    const stretch=pulse(k,start,start+.26,.94);
    arm.rotation.x-=(i<6 ? .38:.16)*stretch;
    arm.rotation.y+=(i<3 || i===6 ? 1 : -1)*(i<6 ? .29:-.27)*stretch;
  }
  // The gold core rides the seam between the mantle and the old aperture.
  f.root.position.set(X(b.x)+f.ahead,0,0);
  J.hole.getWorldPosition(point); H.body.worldToLocal(point);
  H.hole.position.lerp(point,1-ease(k,.28,.59));
  J.hole.scale.multiplyScalar(max(.001,1-ease(k,.23,.368)));
  H.hole.scale.setScalar(max(.001,ease(k,.167,.33)));
  const fan=ease(k,.455,.841);
  H.crown.scale.multiplyScalar(max(.001,fan+.075*pride));
  H.crown.rotation.x-=.81*(1-fan);
  // Let the folded fan gain height before it opens to its full span.
  H.crown.scale.x*=.32+.68*ease(k,.59,.9);
  H.crown.scale.y*=1+.34*pulse(k,.48,.69,.86);
}

// Keep the island's top at road height. Lower the surrounding trench
// instead, including its inhabitants outside the torn edge. Restore the
// borrowed objects immediately after the draw (also on paused frames).
export function ascent(D,{root,bare,life,film,fall,back,rush,land3,glow,sand}) {
  ranges(bare.mesh.geometry,bare.joints,n =>
    n.startsWith('wallarm') ? 2 : n.startsWith('crown') ? .455 : n.startsWith('horn') ? .3 : .125);
  const {W,camera,scene}=D, water=W.canal.mesh, bounds=W.canal.uniforms.bounds.value;
  const cx=X(isle.x), savedBounds=bounds.clone();
  const floor=[], passengers=new Array(384), waterSize=water.scale.clone(), waterPos=water.position.clone();
  const aim=new T.Quaternion(), colour=new T.Color();
  const lights=D.lights.slice(0,3).map(l=>({l,pos:l.position.clone(),c:l.color.clone()}));
  const places=[[cx-9,15,9,0x7fd8ff,60],[cx,7,3,0xff9a3c,70],[cx+13,3,8,0xff7ad0,36]];
  let active=false, near, far, used=0, drop;
  for (const o of D.land) {
    if (o===water || o===D.sun || o===D.sun.target || o===D.sky) continue;
    floor.push({o,y:0,z:0});
  }
  const frustum=new T.Frustum(), vp=new T.Matrix4(), sphere=new T.Sphere();
  for (const f of rush) f.y0=f.root.position.y;
  function lower(q,o,d) {
    q.y=o.position.y; q.z=o.position.z; q.show=o.visible;
    if (d>=1) o.visible=false;
    else { o.position.y-=68*d; o.position.z-=16*d; }
  }
  function carry(a,who) {
    const o=a.root;
    if (!o?.visible) return;
    const distance=abs(o.position.x-cx);
    const sinkBy=mobs.includes(who) ? 1 : ease(distance,19,20.25);
    if (sinkBy>0) sink(o,sinkBy);
  }
  function sink(o,by=1) {
    passengers[used++]=o; passengers[used++]=o.position.y; passengers[used++]=o.position.z;
    o.position.y-=68*drop*by; o.position.z-=16*drop*by;
  }
  function stage(b,now) {
    active=true;
    const down=b.mode==='fallen', t=down ? 1-b.crumble/TUNE.boss.descent : 0;
    const k=down ? 1-ease(t,0,.56) : 1-b.t/TUNE.boss.rise;
    const travel=down ? 1-ease(t,0,.57) : ease(k,.12,.95);
    const sky=down ? 1-ease(t,.06,.425) : ease(k,.24,.89);
    drop=down ? (1-ease(t,0,.436))**2 : ease(k,.504,.905);
    const part=down ? ease(t,.126,.55) : 0;
    film.material.uniforms.part.value=part;
    const bubble=down ? 1-.39*ease(t,.01,.3) : ease(k,.015,.49);
    root.visible=true; film.visible=bubble>0 && part<1; glow.visible=k>.785;
    film.scale.set(23.4*bubble,15.2*bubble,21*bubble);
    film.position.set(mix(X(b.x),cx,down ? 1-ease(t,0,.33) : ease(k,.39,.78)),1+3.6*bubble,-3);
    const tan=Math.tan(17*PI/180), dist=max(camera.userData.hand ? 29 : 34,min(41,18.5/tan/camera.aspect));
    const room=max(0,20-tan*camera.aspect*dist);
    if (!down || life.cam==null) life.cam=(X(p.x)+X(b.x))*.5;
    const at=cx-.5+max(-room,min(room,life.cam-cx));
    aim.copy(camera.quaternion);
    const frame=mix(life.cam,at,ease(k,.49,.935));
    camera.position.x=mix(camera.position.x,down ? at : frame,down ? travel : ease(k,.045,.36));
    camera.position.y=mix(camera.position.y,9.6,travel);
    camera.position.z=mix(camera.position.z,dist,travel)-(down ? 0 : 3.4*pulse(k,.145,.49,.873));
    camera.fov=mix(camera.fov,34,travel);
    camera.quaternion.setFromAxisAngle(axis,-Math.atan(4/dist));
    camera.quaternion.slerp(aim,1-travel);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    D.behindRoad(bare.behind.value); D.behindRoad(D.golem.behind.value);
    // The battle compresses depth behind the road. Release it smoothly
    // as the arms meet the uncompressed ironwork and the eye meets glass.
    if (down) {
      const depth=bare.behind.value, unpin=ease(t,.32,.607);
      depth.set(mix(depth.x,1,unpin),depth.y*(1-unpin));
    }
    for (let i=0;i<floor.length;i++) {
      const q=floor[i], o=q.o;
      lower(q,o,o===W.hall.group || o.renderOrder===10 ? sky : drop);
    }
    D.actors.forEach(carry);
    for (const s of D.vents) if (s.of && !s.of.boss) sink(s.g);
    const surf=down ? 1-ease(t,.415,.51) : ease(k,.334,.519);
    sand.visible=land3.root.visible=surf>0;
    sand.position.y=-1.3*(1-surf);
    land3.root.position.y=-.12-2*(1-surf);
    const edge=down ? 1-ease(t,.32,.49) : ease(k,.405,.755);
    savedBounds.copy(bounds); waterSize.copy(water.scale); waterPos.copy(water.position);
    // Bring both banks in from just outside the picture.
    const left=mix(max(savedBounds.z,cx-68),cx-19.4,edge);
    const right=mix(min(savedBounds.w,cx+68),cx+19.4,edge);
    bounds.set(savedBounds.x,mix(savedBounds.y,5.4,edge),left,right);
    water.scale.set((right-left)/(savedBounds.w-savedBounds.z),1,(bounds.y-bounds.x)/(savedBounds.y-savedBounds.x));
    water.position.set((left+right)*.5,waterPos.y,(bounds.y+bounds.x)*.5);
    fall.visible=edge>0;
    fall.position.set(cx,-3.75-7*(1-edge),bounds.y-.05);
    back.visible=sky>0; back.position.set(camera.position.x,camera.position.y+23*(1-sky),-95);
    back.material.uniforms.deep.value=1-sky;
    const fog=scene.fog;
    near=fog.near; far=fog.far;
    fog.near=mix(near,60,sky); fog.far=mix(far,400,sky);
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for (const f of rush) {
      f.root.position.y=((f.y0-7*(D.still?0:now))%112+112+45)%112-45+94*(1-sky);
      f.root.updateMatrix();
      sphere.copy(f.mesh.geometry.boundingSphere).applyMatrix4(f.root.matrix);
      f.root.visible=sky>0 && frustum.intersectsSphere(sphere);
      if (f.root.visible) f.lit(camera,D.renderer,f.root.position,D.hour(),5);
    }
    places[1][0]=X(b.x);
    for (let i=0;i<lights.length;i++) {
      const q=lights[i], l=q.l, a=places[i];
      q.pos.copy(l.position); q.c.copy(l.color); q.i=l.intensity; q.d=l.distance; q.decay=l.decay;
      l.position.lerp(point.set(a[0],a[1],a[2]),sky); l.color.lerp(colour.setHex(a[3]),sky);
      l.intensity=mix(q.i,a[4],sky); l.distance=mix(q.d,60,sky); l.decay=mix(q.decay,1.2,sky);
    }
    bare.J.hole.getWorldPosition(point); glow.position.copy(point); glow.position.z+=1;
    glow.scale.setScalar((4.4+.5*sin(now*6))*ease(k,.785,.94));
    if (bare.root.visible) bare.lit(camera,D.renderer,point,D.hour(),3);
    if (land3.root.visible) land3.lit(camera,D.renderer,land3.root.position,D.hour(),1);
    if (!down) { life.boss=b; life.name='rise'; life.yaw=bare.root.rotation.y; }
  }
  function undo() {
    if (!active) return;
    active=false;
    for (const q of floor) {
      q.o.position.y=q.y; q.o.position.z=q.z; q.o.visible=q.show;
    }
    while (used) {
      const z=passengers[--used], y=passengers[--used], o=passengers[--used];
      o.position.y=y; o.position.z=z; passengers[used]=null;
    }
    water.position.copy(waterPos); water.scale.copy(waterSize); bounds.copy(savedBounds);
    scene.fog.near=near; scene.fog.far=far;
    for (const q of lights) {
      const l=q.l;
      l.position.copy(q.pos); l.color.copy(q.c); l.intensity=q.i; l.distance=q.d; l.decay=q.decay;
    }
    film.material.uniforms.part.value=0;
    sand.position.y=0; land3.root.position.y=-.12; back.material.uniforms.deep.value=0;
  }
  return {stage,undo};
}
const axis=new T.Vector3(1,0,0);

// Keep both feet in frame when the archer runs back during the long recoil.
export function inFrame(view) {
  if (boss.mode==='fallen') {
    const w=boss.crumble>0 ? 1 : 1-ease(isle.t,0,1.8);
    const gap=X(p.x-boss.x), side=ease(abs(gap),5,16)*.46;
    view.cx=mix(view.cx,X(boss.x)+.62+gap*side,w);
    view.dist=mix(view.dist,max(18,abs(gap)*1.12+9),w);
    view.cy=mix(view.cy,3.8,w);
    view.high=mix(view.high,1.55,w);
    return view;
  }
  if (boss.phase!==2 || boss.mode!=='roar') return view;
  const k=1-boss.t/TUNE.boss.crack;
  const weight=ease(k,0,.22)*(1-ease(k,.67,1));
  const width=abs(X(boss.x-p.x));
  const centre=X(boss.x)*.59+X(p.x)*.41;
  view.cx=mix(view.cx,centre,weight);
  view.dist=mix(view.dist,max(32-3.5*pulse(k,0,.46,1),width+14),weight);
  view.cy=mix(view.cy,5.75,weight);
  return view;
}

// Last dive. Work in bind space, so colour, outline and shadow follow
// the same two tentacles. Parameterise each along its five knuckles once.
function windArms(f,pieces) {
  const pos=f.mesh.geometry.attributes.position, skin=f.mesh.geometry.attributes.skinIndex;
  const paths=[
    [[2.72,.24,-.31],[2.82,1.52,-.32],[2.74,3.54,-.34],[2.51,5.08,-.35],
     [1.95,6,-.38],[1.12,6.37,-.36],[.74,6.1,-.3],[1.16,6.05,-.2]],
    [[.43,2.94,0],[.43,4.08,0],[.43,5.55,0],[.43,6.12,0],[.69,6.69,0],[1.16,6.87,0],
     [1.68,6.67,0],[1.89,6.12,0],[1.89,5,0],[1.89,4,0],[1.89,3.11,0]]
  ].map(p=>new T.CatmullRomCurve3(p.map(v=>new T.Vector3(...v))));
  const colour=f.mesh.geometry.attributes.color, original=colour.array.slice();
  const arms=[], u=new T.Vector3(), v=new T.Vector3(), w=new T.Vector3();
  for (const sign of [1,-1]) {
    const prefix=sign===1 ? 'longL' : 'longR';
    const spine=f.joints.filter(j=>j.name.startsWith(prefix)&&j.name.length===6).map(j=>new T.Vector3(...j.world));
    // The tip turns back on itself. Keep it on its own side of the
    // loop even where the curl nearly touches the previous segment.
    spine.push(new T.Vector3(3.96*sign,1.96,-4.53),new T.Vector3(3.32*sign,2.19,-4.26),
      new T.Vector3(2.81*sign,1.87,-3.73),new T.Vector3(3.09*sign,1.31,-3.43),
      new T.Vector3(3.46*sign,1.52,-3.82));
    for (let i=0;i<pos.count;i++) {
      const name=f.joints[skin.getX(i)].name;
      if (!name.startsWith(prefix)) continue;
      const link=Number(name[5])-1;
      u.fromBufferAttribute(pos,i);
      let best=Infinity, s=0;
      for (let j=link===4 ? 4 : 0;j<(link===4 ? 9 : 5);j++) {
        v.subVectors(spine[j+1],spine[j]);
        const t=max(0,min(1,w.subVectors(u,spine[j]).dot(v)/v.lengthSq()));
        const d=w.copy(spine[j]).addScaledVector(v,t).distanceToSquared(u);
        if (d<best) { best=d; s=j+t; }
      }
      const j=min(8,Math.floor(s)), a=spine[j], b=spine[j+1];
      w.copy(a).lerp(b,s-j);
      v.subVectors(b,a).normalize();
      const dx=u.x-w.x, dy=u.y-w.y, dz=u.z-w.z;
      const r=Math.hypot(v.x,v.z), along=(dx*v.x+dz*v.z)/r;
      s=(s<=4 ? s : 4+(s-4)*.6)/7;
      arms.push({i,sign,x:u.x,y:u.y,z:u.z,s,
        across:dy*r-along*v.y, depth:(dx*v.z-dz*v.x)/r,
        last:-1,post:paths[0].getPoint(s), rope:paths[1].getPointAt(s),
        postDir:paths[0].getTangent(s), ropeDir:paths[1].getTangentAt(s)});
    }
  }
  // Project the flared arm onto the real shoe, ribs and axle.
  // The two rows of pale suckers follow the collars and their studs.
  const foot=[120,149], shaft=[119,121,145,147,150], axle=[144,148], bands=[122,123,124,151,152,153];
  for (const q of arms) {
    const t=q.post, d=q.postDir, shoe=t.y<.51;
    q.cup=colour.getZ(q.i)>.26;
    const target=shoe ? foot : q.s>.8 ? axle : q.cup && t.y<4.64 ? bands : shaft;
    const width=shoe ? 1.18 : .58;
    u.set(t.x+width*q.across*d.y,t.y-width*q.across*d.x,t.z+q.depth*width);
    let best=Infinity;
    for (const n of target) for (const tri of pieces[n].faces) {
      if (tooFar(tri,u,best)) continue;
      tri.closestPointToPoint(u,v);
      const distance=u.distanceToSquared(v);
      if (distance<best) { best=distance; w.copy(v); }
    }
    q.fit=w.clone().lerp(t,.13);
  }
  let last=0, side=0;
  return function wind(k,mirror) {
    if ((k===last && side===mirror) || (k<=.14 && last<=.14)) return;
    let dirty=false;

    for (let i=0;i<arms.length;i++) {
      const q=arms[i], post=q.sign===mirror, s=q.s;
      const t=post ? ease(k,.14+.115*s,.385+.103*s) : ease(k,.225+.057*s,.453+.038*s);
      const thin=post ? ease(k,.39+.152*s,.463+.125*s) : ease(k,.557+.019*(6.9-q.rope.y),.614+.019*(6.9-q.rope.y));
      const phase=t===0 ? 0 : thin===1 && (!post||k>=.49) ? 1 : !post && t===1 && !thin ? -.5 : k;
      if (q.last===phase && side===mirror) continue;
      dirty=true; q.last=phase;
      const tube=post ? q.post : q.rope, axis=post ? q.postDir : q.ropeDir;
      const flare=1-ease(s,0,.169);
      const width=post ? 1+.51*flare : mix(.95,.018,thin);
      const stain=post ? ease(k,.37+.145*s,.448+.128*s) : .24*t+.76*thin;
      const j=q.i*3;
      colour.setXYZ(q.i,mix(original[j],q.cup ? .84 : post ? .29-.26*flare : .51,stain),
        mix(original[j+1],q.cup ? .34 : post ? .082 : .192,stain),mix(original[j+2],post ? .026+.11*flare : .024,stain));
      const arch=4*t*(1-t)*sin(s*2.39);
      const plant=post ? .69*pulse(k,.364,.416,.489)*(1-ease(s,0,.43)) : 0;
      const seat=post ? thin : 0;
      pos.setXYZ(q.i,mix(q.x,mirror*(plant+mix(tube.x+width*q.across*axis.y,q.fit.x,seat)),t)+q.sign*arch*(post ? 3.06 : 2.66),
        mix(q.y,mix(tube.y-width*q.across*axis.x,q.fit.y,seat),t)+arch*(post ? 1.94 : 3.66),
        mix(q.z,mix(tube.z+width*q.depth,q.fit.z,seat),t)+arch*2.7);
    }
    last=k; side=mirror;
    if (dirty) pos.needsUpdate=colour.needsUpdate=true;
  };
}

// Partition the lift at its welded seams. In particular every other
// link is a separate, perpendicular ring. No extra meshes or passes.
function fittings(f) {
  const g=f.mesh.geometry, p=g.attributes.position, skin=g.attributes.skinIndex, index=g.index.array;
  const keys=new Map(), sets=new Map(), parent=[];
  const find=i=>parent[i]===i ? i : parent[i]=find(parent[i]);
  for (let i=0;i<p.count;i++) {
    const key=[p.getX(i),p.getY(i),p.getZ(i),skin.getX(i)].map(x=>x.toFixed(4)).join();
    if (!keys.has(key)) keys.set(key,i);
    parent[i]=keys.get(key);
  }
  for (let i=0;i<index.length;i+=3) {
    const a=find(index[i]);
    parent[find(index[i+1])]=a; parent[find(index[i+2])]=a;
  }
  for (let i=0;i<p.count;i++) {
    const a=find(i);
    if (!sets.has(a)) sets.set(a,[]);
    sets.get(a).push(i);
  }
  const pieces=[], box=new T.Box3(), centre=new T.Vector3(), group=[];
  for (const ids of sets.values()) {
    box.makeEmpty();
    for (const i of ids) box.expandByPoint(point.fromBufferAttribute(p,i));
    box.getCenter(centre);
    for (const i of ids) group[i]=pieces.length;
    pieces.push({ids,x:centre.x,y:centre.y,z:centre.z,faces:[],last:-1});
  }
  for (let i=0;i<index.length;i+=3) {
    const tri=new T.Triangle();
    tri.a.fromBufferAttribute(p,index[i]);
    tri.b.fromBufferAttribute(p,index[i+1]);
    tri.c.fromBufferAttribute(p,index[i+2]);
    pieces[group[index[i]]].faces.push(tri);
  }
  return pieces;
}

// The mantle is still full of water when its walls straighten. Its
// bronze shoulders descend as the last links take the weight.
const breadth=1.34, height=1.44;
function shellSize(k) { return 1-ease(k,.596,.733); }

// Pair points at load, in the bowed pose. The last few millimetres
// of travel tuck each stave beneath the very triangle it landed on.
function layStaves(f,pieces,pose) {
  const g=f.mesh.geometry, a=g.attributes, p=a.position, c=a.color;
  const src=p.array, dye=c.array, nodes=[], dest=new T.Vector3();
  // Keep the fight buffers pristine. An interruption restores two
  // pointers even if every stave is bent on that frame.
  const moving=src.slice(), enamel=dye.slice();
  const test=new T.Vector3(), hit=new T.Vector3(), inv=new T.Matrix4(), local=new T.Matrix4();
  const pool=new Map(), types=new Map();
  // lift.glb, in welded component order. Door leaves complete the missing
  // sector at the back of the cylinder.
  const sides=[4,71,82], dome=[2,3], sill=[0,1], hoop=[7], pane=[93];
  function land(list,x,y,z) {
    dest.set(x,y,z);
    let best=Infinity;
    for (const id of list) for (const face of pieces[id].faces) {
      if (tooFar(face,dest,best)) continue;
      face.closestPointToPoint(dest,test);
      const d=test.distanceToSquared(dest);
      if (d<best) { best=d; hit.copy(test); }
    }
    return hit;
  }
  const pos=new T.Vector3(), gold=[.56,.171,.022], sea=[.006,.189,.39], amber=[1,.31,.025];
  pose();
  f.root.updateMatrixWorld(true);
  for (let j=0;j<f.joints.length;j++) {
    const q=f.joints[j], name=q.name;
    if (!/^(body|crown|horn[LR]|hole|head)_mesh$/.test(name)) continue;
    const type=name.split('_')[0], left=type==='hornL', horn=left||type==='hornR';
    local.copy(f.J[name].matrixWorld).multiply(f.mesh.skeleton.boneInverses[j]);
    inv.copy(local).invert();
    const list=[];
    pool.set(type,list); types.set(j,type);
    for (let i=0;i<p.count;i++) {
      if (a.skinIndex.getX(i)!==j) continue;
      pos.fromBufferAttribute(p,i).applyMatrix4(local);
      const {x,y,z}=pos, u=p.getX(i), v=p.getY(i), w=p.getZ(i);
      let start,end,colour=gold, angle=Math.atan2(x,z);
      if (type==='body') {
        const h=min(1,max(0,v/7.82)), roof=h>.765;
        // The long pleats stay side by side. The fold moves from the
        // bottom of each pleat towards its tip, right side first.
        const Y=.17+2.99*h, r=roof ? 1.12*Math.sqrt(max(0,1-((Y-2.45)/.72)**2)) : 1.12;
        land(roof ? dome : sides,r*sin(angle),Y,r*cos(angle));
        start=.39+.115*h-.012*sin(angle); end=start+.064;
        colour=roof || Y<.4 ? gold : sea;
      } else if (type==='crown') {
        const h=min(1,max(0,(v-4)/5.42));
        const r=1.16*(1-h*h);
        land(dome,r*sin(angle),2.36+.79*h,r*cos(angle));
        start=.535+.032*h+.009*cos(3*angle); end=start+.097;
      } else if (horn) {
        const t=min(1,max(0,(abs(u)+3.95-w)/9.6));
        angle=(left ? 1 : -1)*(.04+3.1*t);
        const Y=left ? .2+.18*min(1,v/5) : 2.32+.14*min(1,v/5);
        land(left ? sides : dome,1.14*sin(angle),Y,1.14*cos(angle));
        start=(left ? .375 : .413)+.035*t; end=start+.076;
      } else if (type==='head') {
        // The brow and cheeks wrap the lower half of the glass.
        const theta=PI-u*1.1, r=.449+.061*Math.sin(w*2);
        land(hoop,r*sin(theta),1.43+r*cos(theta),1.16);
        start=.482+.008*(1+u/2.6); end=start+.096;
      } else {
        const dx=(u-.05)/1.21, dy=(v-6.47)/.95, r=Math.hypot(dx,dy);
        const rim=r>.76 && c.getX(i)<.96;
        const rad=rim ? .46 : .38*min(1,r*1.35);
        const f=rad/max(.001,r);
        land(rim ? hoop : pane,dx*f,1.43+dy*f,rim ? 1.157 : 1.225);
        start=.505-.004*dy; end=start+.094;
        colour=rim ? gold : amber;
      }
      // Move through a slight outward bow before seating, so the tips
      // fold over the outside and never tunnel through the casing.
      const round=type==='hole'||type==='head';
      const arc=type==='hole' ? .48 : round ? .11 : horn ? .47 : .22;
      const offset=new T.Vector3(round ? 0 : arc*sin(angle),0,round ? arc : arc*cos(angle));
      const target=hit.clone().multiply(new T.Vector3(breadth,height,breadth)).applyMatrix4(inv);
      const seat=hit.clone().applyMatrix4(inv).sub(target);
      const bend=hit.clone().multiply(new T.Vector3(breadth,height,breadth)).add(offset).applyMatrix4(inv).sub(target);
      const shade=.56+.44*min(1,c.getX(i)*2.1+.36*a.normal.getY(i)+.25);
      list.push({i,start,end,colour,target,bend,seat,shade,last:0});
    }
  }
  // Release triangles only when their material is under its matching
  // fitting. This second index shares the original vertex attributes.
  const ends={body:.592,crown:.684,hornL:.537,hornR:.558,head:.616,hole:.641};
  const sorted=new Map(), original=g.index;
  for (let i=0;i<original.count;i+=3) {
    const j=a.skinIndex.getX(original.getX(i)), name=f.joints[j].name;
    if (name.startsWith('wallarm')) continue;
    const t=ends[types.get(j)] ?? (name.startsWith('long') ? .703 : .652);
    if (!sorted.has(t)) sorted.set(t,[]);
    sorted.get(t).push(original.getX(i),original.getX(i+1),original.getX(i+2));
  }
  const order=[...sorted.keys()].sort((a,b)=>a-b);
  const cut=new T.BufferAttribute(new original.array.constructor(order.flatMap(t=>sorted.get(t))),1);
  for (const [type,list] of pool) nodes.push({end:ends[type],list});
  return function dress(k) {
    const active=k>.14 && k<.703;
    if (active !== (p.array===moving)) {
      p.array=active ? moving : src;
      c.array=active ? enamel : dye;
      p.needsUpdate=c.needsUpdate=true;
    }
    if (!active || k<.375) {
      if (g.index===cut) g.setIndex(original);
    } else {
      if (g.index!==cut) g.setIndex(cut);
      let start=0;
      for (let i=0;i<order.length && k>=order[i];i++) start+=sorted.get(order[i]).length;
      g.setDrawRange(start,cut.count-start);
    }
    if (!active) return;
    const settle=1-shellSize(k);
    let dirty=false;
    for (let h=0;h<nodes.length;h++) {
      const group=nodes[h];
      if (k>=group.end) continue;
      const list=group.list;
      for (let n=0;n<list.length;n++) {
        const q=list[n], t=ease(k,q.start,q.end);
        if (t+settle===q.last) continue;
        q.last=t+settle; dirty=true;
        const i=q.i,j=3*i,bow=4*t*(1-t)-.24*ease(t,.92,1);
        p.setXYZ(i,mix(src[j],q.target.x+settle*q.seat.x,t)+q.bend.x*bow,
          mix(src[j+1],q.target.y+settle*q.seat.y,t)+q.bend.y*bow,mix(src[j+2],q.target.z+settle*q.seat.z,t)+q.bend.z*bow);
        const tint=ease(t,.15,.93), shade=q.shade;
        c.setXYZ(i,mix(dye[j],q.colour[0]*shade,tint),mix(dye[j+1],q.colour[1]*shade,tint),mix(dye[j+2],q.colour[2]*shade,tint));
      }
    }
    if (dirty) p.needsUpdate=c.needsUpdate=true;
  };
}

function forge(lift,pieces) {
  const {position:p,color:c}=lift.mesh.geometry.attributes, xyz=p.array.slice(), rgb=c.array.slice();
  let angle=0;
  // Time each fitting to the moving edge of its partner.
  for (let n=0;n<pieces.length;n++) {
    const q=pieces[n], {x,y}=q;
    q.link=n>=99&&n<=116 || n>=126&&n<=142;
    q.rod=n===119||n===121||n===145||n===147||n===150;
    q.pane=n>=93&&n<99;
    if (q.link) {
      q.front=x<.52 && y<=6.16;
      q.start=.563+.019*(6.9-y)+.006*(x-.43); q.end=q.start+.048;
    } else if (q.rod) { q.start=.384; q.end=.564; }
    else if (n>=154 || n===144 || n===148) {q.start=.495;q.end=.591;}
    else if (n===117||n===118||n===143) {q.start=.535;q.end=.606;}
    else if (n>=99) { q.start=.39+.025*y; q.end=q.start+.066; }
    else if (q.pane) {q.start=.551;q.end=.617;}
    else if (n===7) {q.start=.534;q.end=.616;}
    else if (n===4 || n===5 || n===6 || n===34) {q.wall=true;q.start=.43;q.end=.545;}
    else if (n<=1 || n>=57 && n<=68) {q.start=.409+.009*x;q.end=.503+.009*x;}
    else if (n===2||n===3||n>=35&&n<=44) {q.cap=true;q.start=.585;q.end=.667;}
    else {q.start=.582+.014*y+.028*x;q.end=q.start+.064;}
  }
  return function plate(k,swing,lit) {
    const co=cos(swing), si=sin(swing);
    let dirty=false;
    for (let n=0;n<min(154,pieces.length);n++) {
      if (n>=71 && n<=92) continue;
      const q=pieces[n], t=ease(k,q.start,q.end), light=q.pane ? .42-.28*ease(k,.65,.733)+.86*lit : 0;
      const plant=n>=99 && !q.link && (q.rod || q.y<3.55) ? .69*pulse(k,.364,.416,.489) : 0;
      if (q.last===t+light && !plant && !q.plant && (!q.front || angle===swing)) continue;
      q.plant=plant; q.last=t+light; dirty=true;
      for (let a=0;a<q.ids.length;a++) {
        const i=q.ids[a], u=i*3;
        let x=xyz[u], y=xyz[u+1], z=xyz[u+2];
        if (q.rod && t<1) {
          const top=7*t, width=ease(top,y-.62,y+.2);
          x=mix(2.72-.04*top-.57*max(0,top-4.6),x,width);
          y=min(y,top); z=mix(-.31,z,width);
        } else if (q.wall && t<1) {
          const radius=ease(k,.43,.478);
          y=min(y,.132+3.18*t); x*=radius; z*=radius;
        } else if (q.cap && t<1) {
          y=mix(2.29,y,t); x*=t; z*=t;
        } else if (t<1) {
          x=mix(q.x,x,t); y=mix(q.y,y,t); z=mix(q.z,z,t);
        }
        if (plant) x+=plant*(1-ease(y,.1,3.55));
        if (q.wall) {
          const red=1-ease(t,.06+.15*y,min(1,.6+.16*y));
          c.setXYZ(i,mix(rgb[u],.35,red),mix(rgb[u+1],.01,red),mix(rgb[u+2],.067,red));
          c.needsUpdate=true;
        }
        if (q.front && swing) {
          const dx=x-.43, dy=y-6.14;
          x=.43+dx*co-dy*si; y=6.14+dx*si+dy*co;
        }
        if (q.pane) {
          const brightness=light;
          c.setXYZ(i,rgb[u]*brightness,rgb[u+1]*brightness,rgb[u+2]*brightness);
          c.needsUpdate=true;
        }
        if (p.array[u]!==Math.fround(x) || p.array[u+1]!==Math.fround(y) || p.array[u+2]!==Math.fround(z)) p.setXYZ(i,x,y,z);
      }
    }
    angle=swing;
    if (dirty) p.needsUpdate=true;
  };
}

// Seconds after hit stop -> original pose. Match the speed at each join so
// the two skins, the arm paths and the ironwork always meet on the same beat.
function beat(t,a,b,x,y,v,w) {
  const u=(t-a)/(b-a);
  return mix(x,y,u*u*(3-2*u))+(b-a)*u*(1-u)*((1-u)*v-u*w);
}
function bellPose(t) {
  const end=TUNE.boss.descent;
  if (t<=1.6) return t/end;
  if (t<1.96) return beat(t,1.6,1.96,1.6/end,.416,1/end,.16); // plant before the film clears
  if (t<2.51) return beat(t,1.96,2.51,.416,.489,.16,.12); // wrap the shaft
  if (t<3.13) return beat(t,2.51,3.13,.489,.562,.12,.12); // wall and brow
  if (t<3.98) return beat(t,3.13,3.98,.562,.686,.12,.21); // pane and petals
  return beat(t,3.98,end,.686,1,.21,.46);
}

// Put the loose film in the current behind the ironwork. Keep the road
// coordinates of interactive bubbles and anything they carry unchanged.
export function bubbleDepth(b) {
  if (boss?.mode!=='fallen' || b.arrow || b.foe) return 0;
  const near=1-ease(abs(X(b.x-boss.x)),5,7);
  const back=boss.crumble>0 ? ease(TUNE.boss.descent-boss.crumble,1.6,1.94) : 1-ease(isle.t,0,1.2);
  return -5*near*back;
}

export function makeEnding(D,bare,life) {
  const lift=figure('way-out'), L=lift.J, halo=D.halo('#ffd08a',7);
  lift.mesh.geometry=lift.mesh.geometry.clone();
  lift.root.add(halo); halo.position.set(0,2.2,.6);
  D.scene.add(lift.root);
  D.renderer.compileAsync(lift.root,D.camera,D.scene).catch(()=>{});
  lift.root.visible=false;
  const pieces=fittings(lift), wind=windArms(bare,pieces), plate=forge(lift,pieces), H=bare.J;
  const bones=bare.joints.map(q=>({j:H[q.name],at:q.at,wall:q.name.startsWith('wallarm')&&q.name.length===8,
    slam:q.name.startsWith('wallarm2'),p:new T.Vector3(),s:new T.Vector3(),r:new T.Quaternion()}));
  const short=[H.armA1,H.armB1,H.armC1,H.armD1,H.armE1,H.armF1];
  let who=null, yaw=0, mirror=1, done=false;
  function fold(j,x,y,z,size,t) {
    j.position.lerp(point.set(x,y,z),t);
    j.scale.setScalar(mix(1,size,t));
  }
  function bow(b,k) {
    const progress=k; k=min(.39,k);
    const yieldTo=ease(k,0,.19), nod=pulse(k,0,.15,.415);
    const close=ease(k,.265,.723), gather=ease(k,.24,.68);
    bare.root.position.set(X(b.x),0,-.5*ease(k,0,.39));
    { const size=mix(TALL,1,ease(k,.03,.36)); bare.root.scale.set(mirror*size,size,size); } // the bell is as large as it always was
    bare.root.rotation.y=yaw*(1-ease(k,.025,.365));
    bare.flash.w=b.flash>.12 ? .45 : 0;

    if (yieldTo===1 && progress<.375) trim(bare.mesh.geometry,1,true);
    else bare.mesh.geometry.setDrawRange(0,Infinity);
    for (let i=0;i<bones.length;i++) {
      const q=bones[i], j=q.j;
      j.position.fromArray(q.at); j.quaternion.identity(); j.scale.setScalar(q.wall ? .001 : 1);
    }
    H.body.rotation.x=.39*nod;
    H.body.position.y-=.44*nod;
    H.body_mesh.scale.set(1-.7*close,1-.75*close,1-.73*close);
    H.body_mesh.position.y=-.67*close;
    H.body_mesh.rotation.z=-.13*mirror*pulse(k,.12,.32,.59);
    fold(H.crown,0,1.08,-.09,.025,ease(k,.31,.697));
    H.crown.rotation.x=.63*pulse(k,.08,.28,.66);
    // Keep the coal on the outside as the mantle contracts around it.
    fold(H.hole,0,-.10,1.18,.32,ease(k,.304,.708));
    H.hole.position.z+=.47*pulse(k,.38,.596,.732);

    fold(H.head,0,-.1,0,.29,gather);
    H.head.rotation.x=.29*nod;
    fold(H.hornL,-1,0,.78,.045,ease(k,.324,.694));
    fold(H.hornR,-1,0,-.78,.045,ease(k,.39,.744));
    fold(H.eyeL,0,0,3.54,.5,ease(k,.34,.67));
    fold(H.eyeR,0,0,3.54,.5,ease(k,.34,.67));
    for (let i=0;i<short.length;i++) {
      const j=short[i], t=ease(progress,.18+.025*i,.52+.024*i);
      fold(j,j.position.x*.22,-1.23,j.position.z*.26,.036,t);
      j.rotation.y=1.3*t;
    }
    if (yieldTo<1) for (let i=0;i<bones.length;i++) {
      const q=bones[i], j=q.j;
      // The slam arm is stored far behind the arena. Reel it into
      // its shoulder while still curled, never back to its storage pose.
      if (q.slam) {
        j.quaternion.copy(q.r);
        if (q.wall) j.position.set(-.86,1.54,-.54);
        else j.position.copy(q.p);
      }
      j.position.lerp(q.p,1-yieldTo); j.scale.lerp(q.s,1-yieldTo); j.quaternion.slerp(q.r,1-yieldTo);
    }
    if (progress>.39) {
      const t=ease(progress,.453,.581);
      // The turquoise eyes become the two studs on the brow.

      H.eyeL.position.lerp(point.set(.762,.28,1.023),t);
      H.eyeR.position.lerp(point.set(-.762,.28,1.023),t);
      H.eyeL.scale.setScalar(mix(H.eyeL.scale.x,.093,t)); H.eyeR.scale.copy(H.eyeL.scale);
      fold(H.jaw,0,-.38,1.03,.22,t);
    }
  }
  const dress=layStaves(bare,pieces,()=>{
    bow({x:0,flash:0},.39);
    bare.root.position.set(0,0,0);
  });

  for (const piece of pieces) piece.faces=null;
  rest(bare,0);
  function hang(k,t) {
    // Take the weight as the dome seats. Cross vertical at speed on the return.
    const swing=-.184*pulse(t,3.89,4.14,4.49)+.05*pulse(t,4.14,4.49,4.64);
    const light=ease(t,4.15,4.52), open=ease(t,4.29,4.60);
    plate(k,swing,light);
    L.wheel.scale.setScalar(max(.001,ease(k,.488,.582)));
    L.wheel.rotation.z=-1.98*(1-ease(k,.505,.812));
    L.bell.position.set(.43*(1-cos(swing))+6.14*sin(swing),6.14*(1-cos(swing))-.43*sin(swing)+.95*abs(swing),0);
    L.bell.rotation.z=swing;
    const full=shellSize(k), radius=1+(breadth-1)*full;
    L.bell.scale.set(radius,1+(height-1)*full,radius);
    const door=ease(k,.429,.536);
    L.doorL.scale.set(1,door,1); L.doorR.scale.set(1,door,1);
    L.doorL.rotation.y=1.58*open; L.doorR.rotation.y=-1.58*open;

    halo.visible=light>0; halo.scale.setScalar(6*light);
  }
  return function ending(b,now,near) {
    if (b.mode!=='fallen') {
      if (who) {
        dress(0); rest(bare,now); bare.quiet.value.set(0,99,99);
        bare.mesh.geometry.setDrawRange(0,Infinity);
        bare.root.visible=true; bare.root.scale.setScalar(1); bare.root.rotation.y=0;
        bare.flash.w=0; life.boss=null; who=null; done=false;
      }
      lift.root.visible=false;
      return false;
    }
    const t=TUNE.boss.descent-(gate?.open ? 0 : b.crumble || 0);
    const k=bellPose(t);
    if (who!==b) {
      who=b; done=false;
      const live=life.boss===b;
      yaw=live ? life.yaw : b.face*.5; mirror=yaw>0 ? -1 : 1;
      if (!live) rest(bare,0);
      for (let i=0;i<bones.length;i++) {
        const q=bones[i];
        q.p.copy(q.j.position); q.s.copy(q.j.scale); q.r.copy(q.j.quaternion);
      }
    }
    lift.root.visible=near && k>.32;
    lift.root.position.set(X(gate?.x ?? b.x),0,-.5);
    bare.root.visible=k<.703;
    if (done && k===1) return true;
    if (bare.root.visible) bow(b,k);
    dress(k);
    if (bare.root.visible && k>.14) wind(k,mirror);
    if (lift.root.visible) hang(k,t);
    done=k===1 && lift.root.visible;
    return true;
  };
}
