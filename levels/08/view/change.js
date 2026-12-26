// The whorl is a single continuous surface. Cut along existing triangle
// edges, once, before figure() binds the bones. Each lip gets a return of
// luminous nacre. All three passes (colour, line, shadow) share the cuts.
import * as T from 'three';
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
  o.yaw=mix(f.yaw0,o.yaw,k); f.root.rotation.y=o.yaw; f.root.scale.x=o.yaw>0 ? -1 : 1;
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
    const k=1-b.t/TUNE.boss.rise, travel=ease(k,.12,.95), sky=ease(k,.24,.89);
    drop=ease(k,.504,.905);
    const bubble=ease(k,.015,.49);
    root.visible=true; film.visible=bubble>0; glow.visible=k>.785;
    film.scale.set(23.4*bubble,15.2*bubble,21*bubble);
    film.position.set(mix(X(b.x),cx,ease(k,.39,.78)),1+3.6*bubble,-3);
    const tan=Math.tan(17*PI/180), dist=max(34,min(41,18.5/tan/camera.aspect));
    const room=max(0,20-tan*camera.aspect*dist);
    life.cam=(X(p.x)+X(b.x))*.5;
    const at=cx-.5+max(-room,min(room,life.cam-cx));
    aim.copy(camera.quaternion);
    const frame=mix(life.cam,at,ease(k,.49,.935));
    camera.position.x=mix(camera.position.x,frame,ease(k,.045,.36));
    camera.position.y=mix(camera.position.y,9.6,travel);
    camera.position.z=mix(camera.position.z,dist,travel)-3.4*pulse(k,.145,.49,.873);
    camera.fov=mix(camera.fov,34,travel);
    camera.quaternion.setFromAxisAngle(axis,-Math.atan(4/dist));
    camera.quaternion.slerp(aim,1-travel);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    D.behindRoad(bare.behind.value); D.behindRoad(D.golem.behind.value);
    for (let i=0;i<floor.length;i++) {
      const q=floor[i], o=q.o;
      lower(q,o,o===W.hall.group || o.renderOrder===10 ? sky : drop);
    }
    D.actors.forEach(carry);
    for (const s of D.vents) if (s.of && !s.of.boss) sink(s.g);
    const surf=ease(k,.334,.519);
    sand.visible=land3.root.visible=surf>0;
    sand.position.y=-1.3*(1-surf);
    land3.root.position.y=-.12-2*(1-surf);
    const edge=ease(k,.405,.755);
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
    life.boss=b; life.name='rise'; life.yaw=bare.root.rotation.y;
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
    sand.position.y=0; land3.root.position.y=-.12; back.material.uniforms.deep.value=0;
  }
  return {stage,undo};
}
const axis=new T.Vector3(1,0,0);

// Keep both feet in frame when the archer runs back during the long recoil.
export function inFrame(view) {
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
