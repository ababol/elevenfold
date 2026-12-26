// The same bird carries both additions. Capture the articulated draw at
// impact and solve the ordinary resting pose once, including leg IK. All
// in-betweens run on the rule's remaining time, never an animation timer.
import * as T from 'three';
import {smooth, lerp, X} from './kit.js';
const {sin, cos, PI, abs, min, max} = Math;
const ease = (t,a,b) => smooth(a,b,t);
const arch = (t,a,b,c,d) => ease(t,a,b)*(1-ease(t,c,d));
const axis = new T.Vector3(), q = new T.Quaternion();
export const changing = b => b.phase>1 && b.mode==='roar';
const draw = t => arch(t,1.87,3.04,3.32,4.22);
export const firstBreath = t => ease(t,.55,2.85)+.53*draw(t);
function key(bone) {
  return {bone, p:bone.position.clone(), r:bone.quaternion.clone(), s:bone.scale.clone(),
    end:bone.position.clone(), rot:bone.quaternion.clone(), size:bone.scale.clone()};
}
export function prepareChange(f,arm) {
  const g=f.grow, keys=[], chest=[];
  for(const name in f.J) keys.push(key(f.J[name]));
  for(const name in g.chest.J) {
    const k=key(g.chest.J[name]);
    const peer=name.startsWith('petal')?'petal'+((9-Number(name[5]))%6)
      :name.startsWith('rib')?'rib'+((14-Number(name[3]))%10):name;
    k.opposite=g.chest.J[peer];
    chest.push(k);
  }
  const {position:at,skinIndex}=g.chest.mesh.geometry.attributes;
  const folds=Array.from({length:8},()=>({points:[],last:1}));
  for(let i=0;i<at.count;i++) {
    if(g.chest.mesh.skeleton.bones[skinIndex.getX(i)]!==g.chest.J.bellows) continue;
    folds[min(7,max(0,Math.floor((at.getZ(i)-.52)/.38)))].points.push(3*i);
  }
  const foliage=[key(g.wing.root)], feathers=[];
  for(const name in g.wing.J) foliage.push(key(g.wing.J[name]));
  for(let i=0;i<10;i++) {
    const name=i<6?'primR'+(5-i):'secR'+(9-i);
    feathers.push({src:f.J[name], dst:arm.J[name], base:arm.J[name].position.clone()});
  }
  // Find the contact height of the stripped spar. The original resting
  // plane includes long primaries and would leave the wood floating.
  const geometry=arm.mesh.geometry, attr=geometry.attributes;
  let low=Infinity;
  for(const i of geometry.index.array) {
    const bone=arm.mesh.skeleton.bones[attr.skinIndex.getX(i)];
    if(bone!==arm.J.wingR2 && bone!==arm.J.wingR3) continue;
    axis.fromBufferAttribute(attr.position,i).add(arm.rig.position).applyQuaternion(arm.lie.q);
    low=min(low,axis.y);
  }
  arm.lie={q:arm.lie.q,y:-low-.22};
  arm.J.plate1.scale.setScalar(.0001);
  arm.behind.value=f.behind.value;
  for(const k of keys) {
    const name=k.bone.name;
    k.opposite=f.J[name.replace(/[LR]/,v=>v==='L'?'R':'L')];
  }
  f.change={keys,chest,pose:keys.concat(chest),arm,foliage,feathers,at,folds,rest:at.array.slice(),proxy:{},part:0};
}
function begin(f,b,now,pose) {
  const c=f.change, o=f.life, g=f.grow, proxy=Object.assign(c.proxy,b);
  c.part=b.phase; c.owner=b;
  // A joining player has no previous picture. Recreate the last draw
  // from its duration and time left, including the heavy second chest.
  if(g.rook!==b || o.state.phase!==b.phase-1) {
    proxy.phase--; proxy.arm=true; proxy.breathing=true;
    proxy.mode='breathe'; proxy.t=b.lastDraw; proxy.length=b.long+.1; proxy.flash=0;
    g.rook=null; o.motion.reset(proxy);
    pose(f,proxy,now-(TUNE.boss.change[b.phase]-b.t),0);
    o.yaw=b.face*(PI/2-.2); o.shift=b.phase===2?-2.3:-4.05;
    f.shift=o.shift*sin(o.yaw);
    Object.assign(proxy,b);
  }
  c.shift=f.shift; c.yaw=o.yaw; c.spin=o.turn; c.speed=o.spin;
  // The final rig keeps R on the far side. Reflect the paired hinges
  // as well as the root, so the lifted near fan stays the near fan.
  const mirror=b.phase===3&&b.face>0;
  if(mirror) { c.spin=-c.spin; c.speed=-c.speed; }
  for(const k of c.pose) {
    const j=mirror?k.opposite:k.bone;
    k.p.copy(j.position); k.r.copy(j.quaternion); k.s.copy(j.scale);
    if(mirror) { k.p.x*=-1; k.r.y*=-1; k.r.z*=-1; }
  }
  proxy.mode='idle'; proxy.t=.6; proxy.flash=proxy.flinch=proxy.slammed=proxy.stabbed=0;
  proxy.arm=b.phase===2;
  o.legs.L.fill(0); o.legs.R.fill(0);
  g.rook=null; g.branch.active=false;
  pose(f,proxy,now+b.t,0);
  g.rook=b;
  c.restYaw=o.yaw;
  for(const k of c.pose) saveEnd(k);
  for(const k of c.foliage) saveEnd(k);
}
function saveEnd(k) {
  k.end.copy(k.bone.position); k.rot.copy(k.bone.quaternion); k.size.copy(k.bone.scale);
}
function blend(k,u) {
  k.bone.position.lerpVectors(k.p,k.end,u);
  k.bone.quaternion.slerpQuaternions(k.r,k.rot,u);
  k.bone.scale.lerpVectors(k.s,k.size,u);
}
function cover(j,a,angle) {
  j.quaternion.setFromAxisAngle(axis.set(-sin(a),cos(a),0),angle);
}
// The blue impeller never leaves its shaft. The six old covers slide
// out from behind its rim and swing away in a wave down the breast.
// The leather and ten spreading braces follow the covers on the draw.
const order=[2,0,1,3,5,4];
function pleat(c,t) {
  const {at,rest,folds}=c;
  for(let i=0;i<folds.length;i++) {
    const ring=folds[i], u=t-.116*i;
    const k=.74+.26*ease(u,1.1,1.76)+.16*arch(u,1.61,2.01,2.05,2.47);
    if(k===ring.last) continue;
    ring.last=k;
    for(const p of ring.points) {
      at.array[p]=rest[p]*k;
      at.array[p+1]=rest[p+1]*k;
    }
    at.needsUpdate=true;
  }
}
function bellows(f,t) {
  const J=f.J, g=f.grow, C=g.chest.J, c=f.change;
  const open=ease(t,.47,1.89), fill=draw(t), rest=ease(t,3.41,4.26);
  const width=.48+.45*open+.24*fill, length=.29+.35*ease(t,.86,2.12)+.52*fill;
  pleat(c,t);
  const drum=C.bellows;
  for(const k of c.chest) blend(k,1);
  drum.scale.lerp(axis.set(width,width,length),1-rest);
  J.turbine.position.z=lerp(g.z,3.55*drum.scale.z,ease(t,1.27,1.98));
  for(let i=0;i<6;i++) {
    const j=g.petals[i], a=i*PI/3, u=t-.163*order[i];
    const spread=ease(u,.49,1.24), flick=arch(u,.71,1.27,1.27,1.78);
    const angle=(i>=4?.12:i===1||i===2?.73:1.21)*spread+.24*flick+.13*fill;
    j.scale.set(.36+.64*spread,.36+.64*spread,.22+.78*spread);
    q.copy(j.quaternion);
    cover(j,a,angle);
    j.quaternion.slerp(q,rest);
  }
  for(let i=0;i<10;i++) {
    const j=g.ribs[i], a=(i+.5)*PI/5;
    const u=t-.144*min(abs(i-2),10-abs(i-2));
    const spread=ease(u,.88,1.64);
    j.scale.set(.001+.999*spread,.001+.999*spread,.08+.92*spread);
    q.copy(j.quaternion);
    cover(j,a,.04*spread+.15*arch(u,1.47,2.35,2.69,3.32));
    j.quaternion.slerp(q,rest);
  }
  for(let i=0;i<2;i++){
    const j=i?J.plate1:J.plate0, u=ease(t,.52+i*.23,1.34+i*.23);
    j.scale.setScalar(1-.9999*u);
    j.rotation.y=(i?-1:1)*1.22*u;
  }
  J.wingL1.rotateZ(-.16*ease(t,.18,1.43)*(1-open));
  g.chest.root.visible=t>.05;
}
function perform(f,b,t) {
  const c=f.change, J=f.J, tree=b.phase===3;
  const rise=ease(t,.18,tree?1.19:1.43), brace=arch(t,0,.32,.32,.94);
  const lift=tree?arch(t,2.4,3.77,4.04,4.73):draw(t), flare=tree?lift:arch(t,1.87,3.18,3.39,4.26);
  const show=tree?arch(t,.13,.86,1.48,2.43):arch(t,.41,1.84,2.42,3.98);
  const size=tree?1.14:1+.14*ease(t,.44,2.98);
  f.root.scale.set(tree?-b.face*size:size,size,size);
  f.shift=c.shift*(1-rise);
  f.root.rotation.y=lerp(c.yaw,c.restYaw,rise)-b.face*.58*show;
  for(const k of c.keys) blend(k,rise);
  J.body.rotateX(-.13*brace-.145*lift);
  J.neck.rotateX(-.22*brace-.08*show-.05*lift);
  J.head.rotateX(-.17*brace+.05*show-.14*lift);
  J.head.position.y+=.49*show+.38*lift;
  J.jaw.rotateX(.39*brace+.49*lift);
  if(tree) {
    const look=arch(t,.45,1.3,1.72,2.4);
    J.head.rotateY(.24*look); J.head.rotateX(.37*look);
    J.neck.rotateX(.19*look);
    J.jaw.rotateX(.31*arch(t,1.29,1.5,1.61,1.91));
  }
  J.tail.rotateX(.28*lift);
  const raise=.38*arch(t,.26,1.36,1.56,2.32)+.87*flare;
  J.wingL1.rotateZ(raise); if(!tree) J.wingR1.rotateZ(-raise);
  J.wingL2.rotateZ(.24*flare); J.wingR2.rotateZ(-.24*flare);
  // Integrate an exponentially coasting rotor plus one turn on the draw.
  const o=f.life;
  o.spin=.85+(c.speed-.85)*Math.exp(-3*t);
  o.turn=c.spin+.85*t+(c.speed-.85)*(1-Math.exp(-3*t))/3+2*PI*ease(t,1.77,3.84);
  J.turbine.rotation.z=o.turn;
  if(tree) sprout(f,b,t,rise,lift); else bellows(f,t);
  f.grow.chest.hurt.value=f.hurt.value*.5;
  f.grow.chest.flash.copy(f.flash);
  f.grow.wing.flash.copy(f.flash);
}
export function change(f,b,now,dt,pose) {
  const c=f.change;
  if(c.part && (!changing(b)||c.owner!==b||c.part!==b.phase)) finish(f,b);
  if(changing(b)) {
    if(!c.part) begin(f,b,now,pose);
    perform(f,b,TUNE.boss.change[b.phase]-b.t);
    return;
  }
  pose(f,b,now,dt);
}
function finish(f,b) {
  const c=f.change;
  for(const k of c.pose) blend(k,1);
  for(const k of c.foliage) blend(k,1);
  pleat(c,5);
  if(c.owner!==b || b.mode!=='idle') {
    f.life.motion.reset(b); f.life.yaw=null; f.life.shift=0;
    f.grow.rook=null; f.grow.branch.active=false;
  }
  c.part=0; c.owner=null;
}

// The split model has the identical bind space and ink. Put its pivot
// right on the live elbow, with the two following orders of bones intact.
// Once the pin shears, rotate the spar onto its broad face on the road.
const shoulder=new T.Quaternion(), wrist=new T.Quaternion(), down=new T.Vector3();
const hang=new T.Quaternion().setFromEuler(new T.Euler(-.09,1.22,-1.03,'YZX'));
const elbow=new T.Quaternion().setFromEuler(new T.Euler(0,.24,.05));
const tip=new T.Quaternion().setFromEuler(new T.Euler(0,.06,.17));
function fracture(f,b,t) {
  const {arm,feathers}=f.change, J=f.J, A=arm.J;
  const cut=TUNE.boss.breakAt, elapsed=t-cut;
  const sag=ease(t,.05,.69), snap=ease(elapsed,0,.72), fall=min(1,max(0,elapsed/.72));
  J.wingR1.quaternion.slerp(hang,sag*(1-ease(elapsed,0,.56)));
  J.wingR2.quaternion.slerp(elbow,ease(t,.11,.73));
  J.wingR2.rotateZ(.41*ease(t,.72,cut));
  J.wingR3.quaternion.slerp(tip,ease(t,.27,1.12));
  J.wingR2.scale.setScalar(.0001);
  if(elapsed>=1.01) return;
  // At fracture the breast has settled and the yaw is on its plateau.
  // Hold that departure transform even while the shoulder jerks back.
  const yaw=elapsed<0?-b.face*f.root.rotation.y:-abs(f.change.restYaw)+.58;
  const hinge=elapsed<0?J.wingR1.quaternion:hang;
  shoulder.setFromAxisAngle(axis.set(0,1,0),yaw).multiply(J.body.quaternion);
  const pivot=arm.turn.position, rotation=arm.turn.quaternion;
  pivot.copy(J.wingR2.position).applyQuaternion(hinge).add(J.wingR1.position)
    .applyQuaternion(shoulder).add(axis.copy(J.body.position).applyAxisAngle(down.set(0,1,0),yaw))
    .multiplyScalar(1.14);
  pivot.x-=b.face*f.shift;
  const skip=.26*arch(elapsed,.72,.83,.83,1.01);
  if(elapsed>=0) pivot.x=lerp(pivot.x,-abs(X(b.lostAt-b.x)),1-(1-fall)**2);
  pivot.y=lerp(pivot.y,arm.lie.y,fall*fall)+skip;
  pivot.z=lerp(pivot.z,-2.1,snap);
  rotation.copy(shoulder).multiply(hinge).multiply(J.wingR2.quaternion).slerp(arm.lie.q,snap);
  A.wingR3.quaternion.copy(J.wingR3.quaternion).slerp(q.identity(),snap);
  const scale=1.14-.14*snap;
  arm.turn.scale.setScalar(scale);
  wrist.copy(rotation).multiply(A.wingR3.quaternion);
  for(let i=0;i<10;i++) {
    const {src,dst,base}=feathers[i], age=max(0,t-.5-i*.069);
    const u=min(1,age/.73), drift=sin(i*4.3+u*5);
    down.set(-u*(3.28+1.25*drift),-9*u*u,.67*u*drift).applyQuaternion(q.copy(i<6?wrist:rotation).invert());
    dst.position.copy(base).add(down);
    dst.quaternion.copy(src.quaternion);
    dst.rotateZ(u*(.95+.54*drift)); dst.rotateX(u*3.6);
    dst.scale.setScalar(1-.9999*ease(u,.75,.99));
  }
}
export function wreck(f,b,x) {
  const arm=f.change.arm, live=changing(b)&&b.phase===3&&TUNE.boss.change[3]-b.t<TUNE.boss.breakAt+1.01;
  arm.root.visible=live?f.root.visible:!b.arm&&abs(X(b.lostAt)-x)<60&&!(b.mode==='fallen'&&!b.crumble);
  if(!arm.root.visible) return;
  arm.flash.copy(f.flash);
  arm.hurt.value=min(.75,f.hurt.value);
  if(live) {
    arm.settled=false;
    arm.root.scale.x=-b.face;
    arm.root.position.set(X(b.x),0,0);
  } else {
    arm.root.position.set(X(b.lostAt),0,-2.1);
    arm.root.scale.x=-(b.lostFace||-1);
    arm.flash.w=0;
    if(arm.settled) return;
    arm.settled=true;
    arm.turn.position.set(0,arm.lie.y,0);
    arm.turn.quaternion.copy(arm.lie.q);
    arm.turn.scale.setScalar(1);
    arm.J.wingR3.quaternion.identity();
    for(const k of f.change.feathers) {
      k.dst.scale.setScalar(.0001);
      k.dst.position.copy(k.base);
      k.dst.quaternion.identity();
    }
  }
}
function sprout(f,b,t,rise,lift) {
  const {grow:g,J,change:c}=f, w=g.branch;
  for(const k of c.chest) blend(k,rise);
  fracture(f,b,t);
  const W=g.wing.root;
  W.visible=t>1.55;
  for(const k of c.foliage) blend(k,1);
  if(!W.visible) return;
  // Counter-rotate at the socket so the unfurling branch holds its
  // plane while the breast rights itself. Only the growing tip curls.
  W.quaternion.setFromAxisAngle(axis.set(0,1,0),-b.face*f.root.rotation.y)
    .multiply(J.body.quaternion).multiply(J.wingR1.quaternion).invert();
  let parent=1, angle=0;
  for(let i=0;i<5;i++){
    const u=t-1.55-i*.254, length=.001+.999*ease(u,0,.68);
    const bend=(1-ease(u,.21,1))*(-.33+.26*i)+.19*arch(t,2.47,3.14,3.18,3.89)
      -.35*arch(t-i*.05,3.15,3.78,3.99,4.55);
    w.links[i].scale.setScalar(length/parent);
    w.links[i].rotateZ(bend-angle);
    angle=bend; parent=length;
  }
  for(let j=0;j<10;j++){
    const u=t-2.34-j*.144, open=ease(u,0,.52);
    const leaf=w.leaves[j], fan=arch(u,.31,.55,.55,.89);
    leaf.scale.set(.001+.999*open+.1*fan,.001+.999*open*open,.001+.999*open);
    leaf.rotateZ(-1.07*(1-open)+.18*fan);
    leaf.rotateX(.77*(1-open)+.29*lift);
  }
}

// A short dolly towards the hinge. Leave room for the player to move
// away, and hand the exact camera back before the first idle frame.
export function frameChange(view,eye) {
  const b=boss;
  if(!changing(b)) return view;
  const t=TUNE.boss.change[b.phase]-b.t, tree=b.phase===3;
  const u=ease(t,.06,tree?1.27:1.75)*ease(b.t,0,1.35)*(1-ease(eye.close,0,.62));
  const gap=X(p.x-b.x), far=ease(abs(gap),7,17);
  const x=X(b.x)+lerp(tree?b.face*.94:0,min(5,max(-5,gap*.45)),far);
  view.cx=lerp(view.cx,x,u);
  view.cy=lerp(view.cy,lerp(tree?5.67:5.22,6.8,far),u);
  view.dist=lerp(view.dist,lerp(tree?25.6:22.3,max(view.dist,34),far),u);
  return view;
}
