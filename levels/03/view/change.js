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
export function prepareChange(f,arm,nest) {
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
  loom(f,nest);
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
  if(c.woven && (b!==c.dying||b.mode!=='fallen'||TUNE.boss.nest-b.crumble<=1.47)) unlace(c);
  if(c.dying && (c.dying!==b || b.mode!=='fallen')) {
    finish(f,b); c.dying=null;
  }
  if(b.mode==='fallen') return sleep(f,b,now,pose);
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
  arm.root.scale.setScalar(1);
  if(live) {
    arm.settled=false;
    arm.root.scale.x=-b.face;
    arm.root.position.set(X(b.x),0,0);
  } else {
    arm.root.position.set(X(b.lostAt),0,-2.1);
    arm.root.scale.x=-(b.lostFace||-1);
    arm.flash.w=0;
    if(b.mode==='fallen'){
      const t=TUNE.boss.nest-b.crumble, u=ease(t,.21,1.66);
      arm.root.position.x=lerp(X(b.lostAt),X(gate.x)+1,u);
      arm.root.position.z=-2.1*(1-u);
      arm.root.scale.multiplyScalar(1-.9999*ease(t,.98,1.79));
      arm.root.visible=t<1.79;
    }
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
  if(b.mode==='fallen' && gate && b.crumble>0) {
    const t=TUNE.boss.nest-b.crumble;
    const u=ease(t,0,1.36)*ease(b.crumble,0,1.56)*(1-ease(abs(X(p.x-b.x)),15,24));
    view.cx=lerp(view.cx,X(gate.x)+1.2,u);
    view.cy=lerp(view.cy,4.21,u);
    view.dist=lerp(view.dist,24.3,u);
    return view;
  }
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

// Put the head under the wing, drawing the wheel into the doorway.
// Keep the original transforms in the same slots used for the idle
// pose during a phase change. They also undo a half-finished fold.
const curl=new T.Euler(0,0,0,'ZYX');
function sleep(f,b,now,pose) {
  const {change:c,grow:g,J}=f, t=TUNE.boss.nest-b.crumble;
  if(t>=3.39) {f.root.visible=false; f.shift=0; return;}
  if(!c.dying) {
    if(g.rook!==b || f.life.state.phase!==3) {
      const proxy=Object.assign(c.proxy,b);
      proxy.mode=b.long?'breathe':'idle'; proxy.breathing=!!b.long;
      proxy.t=b.lastDraw??0; proxy.flash=0; proxy.phase=3; proxy.arm=false;
      g.rook=null; g.branch.active=false;
      pose(f,proxy,now-t,0);
      if(b.long) f.shift=-4.05*sin(f.life.yaw);
    }
    // The rendered yaw can trail the rule's facing during a turn.
    c.dying=b; c.yaw=f.root.rotation.y; c.shift=f.shift;
    c.hand=Math.sign(f.root.scale.x); c.height=f.root.scale.y;
    c.turn=f.life.turn; c.speed=f.life.spin;
    c.light=g.rook===b?(f.glow.visible?f.glow.scale.x:0):b.long?4.6:0;
    for(const k of c.pose) saveEnd(k);
    for(const k of c.foliage) saveEnd(k);
  }
  for(const k of c.pose) blend(k,1);
  for(const k of c.foliage) blend(k,1);
  // Stop the joint curl at the cradle pose. The skin carries the next movement.
  const fold=min(t,1.52), gather=ease(fold,.18,1.68), bow=ease(fold,.34,1.94);
  const centre=X(gate.x-b.x)+2.3;
  f.shift=lerp(c.shift,centre,gather);
  f.root.rotation.y=lerp(c.yaw,-.48,gather);
  const size=c.height;
  f.root.scale.set(c.hand*size,size,size);

  J.body.position.y=lerp(J.body.position.y,1.84,gather);
  J.body.rotateX(-.2*arch(t,0,.32,.32,1.02)-.29*gather);
  J.neck.rotateX(.48*bow);
  J.head.rotateX(.67*ease(fold,.61,1.92));
  J.head.position.y-=.53*bow;
  J.jaw.quaternion.slerp(q.identity(),bow);
  const feet=1-.999*ease(fold,1.02,1.94);
  J.thighL.scale.multiplyScalar(feet); J.thighR.scale.multiplyScalar(feet);
  J.tail.rotateX(-.69*gather); J.tail.rotateY(1.48*bow);
  J.tail.scale.multiplyScalar(1-.99*ease(fold,1.3,2.13));

  const w=g.branch;
  shoulder.setFromAxisAngle(axis.set(0,1,0),c.hand*f.root.rotation.y)
    .multiply(J.body.quaternion).multiply(J.wingR1.quaternion).invert();
  g.wing.root.quaternion.slerp(shoulder,ease(fold,0,.29));
  wrist.identity();
  for(let i=0;i<5;i++){
    const u=ease(fold,.24+.083*i,1.66+.079*i);
    q.setFromEuler(curl.set(-.04,.12+.17*i,.32+.59*i));
    w.links[i].quaternion.slerp(wrist.invert().multiply(q),u);
    wrist.copy(q);
  }
  for(let i=0;i<10;i++) w.leaves[i].scale.multiplyScalar(1-.999*ease(fold+.069*i,1.66,2.51));
  g.wing.root.scale.multiplyScalar(1-.998*ease(fold,1.29,2.69));
  const wrap=ease(fold,.75,2.28);
  // Lay the near fan across the outer courses, tips first.
  J.wingL1.rotateZ(-.91*wrap); J.wingL2.rotateY(-.91*wrap);
  J.wingL2.rotateZ(.18*wrap);
  J.wingL3.rotateY(-.49*wrap);
  const close=ease(fold,.64,2.53);
  g.chest.J.bellows.scale.z*=1-.47*close;
  J.turbine.position.z*=1-.47*close;
  J.turbine.rotation.z=c.turn+c.speed*(1-Math.exp(-2.6*fold))/2.6;
  g.chest.flash.copy(f.flash); g.wing.flash.copy(f.flash);
  f.glow.visible=c.light>0 && t<1.62;
  f.glow.scale.setScalar(c.light*(1-ease(t,0,1.62)));
}

// The nest and the bird share a set of curves. A point on a brass
// spar travels to the same station on a willow rod as its new bark.
// Two weights per point let the GPU bend the spar, ink and shadow.
const angles=[-1.62,-1.02,-1.02,-1.02,-1.02,1.62];
const V=T.Vector3, M4=T.Matrix4, N=6;
const plane=new M4(), local=new M4(), joint=new M4(), hub=new M4();
const a0=new V(), a1=new V(), delta=new V();
const wheel=new V(), tilt=new T.Quaternion(), around=new T.Quaternion();
const Yaxis=new V(0,1,0), Zaxis=new V(0,0,1);
function pieces(mesh) {
  const geo=mesh.geometry, {position:p,skinIndex:s}=geo.attributes;
  const ids=new Map(), parent=new Uint32Array(p.count), groups=new Map();
  function find(i) { while(parent[i]!==i) i=parent[i]; return i; }
  for(let i=0;i<p.count;i++){
    const label=s.getX(i)+'/'+p.getX(i)+'/'+p.getY(i)+'/'+p.getZ(i);
    if(!ids.has(label)) ids.set(label,i);
    parent[i]=ids.get(label);
  }
  const a=geo.index.array;
  for(let i=0;i<a.length;i+=3) {
    const id=find(a[i]);
    parent[find(a[i+1])]=id; parent[find(a[i+2])]=id;
  }
  for(let i=0;i<p.count;i++){
    const id=find(i), index=s.getX(i);
    if(!groups.has(id)) groups.set(id,{name:mesh.skeleton.bones[index].name,index,points:[],box:new T.Box3()});
    const part=groups.get(id);
    part.points.push(i); part.box.expandByPoint(axis.fromBufferAttribute(p,i));
  }
  return groups.values();
}
function strand(k,p) {
  const dim=k.dim, low=k.box.min[dim], length=k.box.max[dim]-low;
  k.line=[];
  k.param=new Float32Array(k.points.length);
  for(let j=0;j<=N;j++){
    const v=new V(); let total=0;
    for(let i=0;i<k.points.length;i++){
      const pt=axis.fromBufferAttribute(p,k.points[i]);
      const along=k.param[i]=N*(pt[dim]-low)/length;
      const weight=1/(.12+(along-j)**4);
      total+=weight; v.addScaledVector(pt,weight);
    }
    k.line.push(v.divideScalar(total));
  }
}
export function prepareNest(scene,n,halo) {
  n.halo=halo('#dff2ff',7); n.halo.position.set(-1.6,2.2,0);
  n.root.add(n.halo); n.root.visible=false; scene.add(n.root);
  n.doors=angles.map((r,i)=>n.J['blade'+i]);
  const geo=n.mesh.geometry=n.mesh.geometry.clone();
  n.p=geo.attributes.position; n.col=geo.attributes.color;
  n.rest=n.p.array.slice(); n.paint=n.col.array.slice();
  n.parts=[]; n.sides=[null,{rows:[],bars:[],sash:[],ends:[]},{rows:[],bars:[],sash:[],ends:[]}];
  n.crown=[]; n.back=[];
  for(const k of pieces(n.mesh)){
    const {name,box}=k, {x,y,z}=box.getCenter(new V()), span=box.getSize(new V());
    const side=n.sides[z>0?1:2];
    k.start=1.48; k.end=2.89; k.last=-1; k.y=y; k.side=Math.sign(z);
    k.dim=span.z>span.x&&span.z>span.y?'z':span.y>span.x?'y':'x';
    if(name==='weave' || name==='pipes'){
      if(span.z>9){
        (x<0?n.crown:n.back).push(k);
        k.start=1.81+(y-6)*.2; k.end=k.start+1.11;
      } else {
        k.wall=true;
        const bar=span.y>4;
        (bar?side.bars:span.x>3&&name==='weave'?side.rows:side.ends).push(k);
        k.start=bar?1.55:1.48+.09*y; k.end=k.start+(bar?1.43:1.04);
      }
    } else if(name==='primaries'||name==='quill'){
      k.sash=true; side.sash.push(k);
      k.start=1.64; k.end=2.83+.048*(2-x);
    } else if(name==='beyond'){
      k.light=true; k.start=3.12; k.end=3.69;
    } else if(name.startsWith('blade')){
      k.disk=true; k.start=2.14; k.end=2.91;
    } else if(span.y>4){
      k.rim=true; k.outer=span.y>6; k.start=k.outer?2.39:2.02; k.end=k.outer?3.04:2.76;
    } else {
      k.pin=true; k.start=2.84+.047*y; k.end=k.start+.35;
      k.pinAt=box.getCenter(new V()); k.pinAt.x=-1.61;
      if(y>5){ k.peg=true; k.start=2.24; k.end=2.98; }
    }
    if(!k.light&&!k.pin&&!k.disk&&!k.rim) strand(k,n.p);
    if(k.rim){
      k.dy=new Float32Array(k.points.length); k.dz=new Float32Array(k.points.length);
      for(let j=0;j<k.points.length;j++){
        const i=k.points[j], dy=n.p.getY(i)-2.38, dz=n.p.getZ(i), d=max(.001,Math.hypot(dy,dz));
        k.dy[j]=dy/d; k.dz[j]=dz/d;
      }
    }
    n.parts.push(k);
  }
  for(const side of n.sides.slice(1)) {
    side.rows.sort((a,b)=>a.y-b.y);
    side.sash.sort((a,b)=>b.points.length-a.points.length);
  }
  n.p.array.fill(0);
  for(const k of n.parts) k.last=0;
  return n;
}

// Bind a private skin for the fold only. Original bones remain free
// for posing, including the opposite facing and interrupted games.
function loom(f,n){
  const c=f.change;
  c.skins=[]; c.bands=[];
  for(const fig of [f,f.grow.chest,f.grow.wing]){
    const mesh=fig.mesh, base=mesh.skeleton, original=mesh.geometry;
    const geo=original.clone(), pos=geo.attributes.position;
    const index=new T.Uint16BufferAttribute(geo.attributes.skinIndex.array,4);
    geo.setAttribute('skinIndex',index);
    const weight=geo.attributes.skinWeight, bones=base.bones.slice(), inv=base.boneInverses.slice();
    const groups=new Map(), until=new Float32Array(pos.count);
    for(const piece of pieces(mesh)){
      const {name,index:i,box,points}=piece, offset=box.getCenter(new V()).applyMatrix4(inv[i]);
      const {x,y,z}=offset, span=box.getSize(new V());
      if(/^(plate|wingR[23]|primR|secR)/.test(name)) continue;
      let lane='rows', rank=0, side=x>=0?1:2;
      if(name==='turbine') lane='hub';
      else if(name==='jaw'||name==='head'&&box.max.z-box.min.z>1&&z>1.18) lane='peg';
      else if(name==='head'||name==='jaw'||name.startsWith('eye')){
        lane='crown'; rank=z>.9?0:y>.72?3:y>.3?2:1;
      } else if(name==='neck'){
        lane='back'; rank=min(3,max(0,Math.floor(y*2+.6)));
      } else if(name.startsWith('tree')||name.startsWith('wing')){
        side=name.startsWith('tree')||name==='wingR1'?2:1;
        lane='bars'; rank=Number(name.at(-1))%3;
      } else if(/^(leaf|prim|sec)/.test(name)){
        side=name.startsWith('leaf')?2:1;
        const num=Number(name.at(-1))+(name.startsWith('sec')?6:0);
        lane=num<6?'sash':'rows'; rank=num<6?num:num+1;
      } else if(/^(thigh|shin|claw)/.test(name)){
        side=name.endsWith('L')?1:2; rank=name.startsWith('claw')?0:name.startsWith('shin')?1:2;
      } else if(name.startsWith('tail')){
        side=name==='tail'?1:Number(name.at(-1))<3?2:1;
        rank=name==='tail'?0:Number(name.at(-1))%3;
      } else if(name==='bellows'||name==='body'&&z>1.49&&span.x>1.55){
        lane='collar';
      } else if(/^(rib|petal)/.test(name)){
        const at=base.bones[i].position;
        side=at.x>=0?1:2; rank=Math.round(5+1.86*at.y);
      } else {
        rank=min(10,max(1,Math.floor(3+y*2.7)));
        if(span.x>2) {lane='back'; rank=y>1?2:0;}
      }
      const id=i+'/'+lane+'/'+rank+'/'+side;
      let band=groups.get(id);
      if(!band){
        band={i,lane,rank,side,bone:base.bones[i],inverse:inv[i],box:new T.Box3(),points:[],source:new M4()};
        groups.set(id,band);
      }
      band.box.union(box); for(const v of points) band.points.push(v);
    }
    for(const band of groups.values()){
      const {lane,rank,side,box,points}=band, count=lane==='hub'||lane==='collar'||lane==='peg'?1:N+1;
      const span=box.getSize(new V()), dim=span.z>span.y&&span.z>span.x?'z':span.y>span.x?'y':'x';
      const first=bones.length;
      band.nodes=[]; c.bands.push(band);
      for(let j=0;j<count;j++){
        const node=new T.Bone();
        bones.push(node); inv.push(new M4()); band.nodes.push(node.matrixWorld);
      }
      const mid=box.getCenter(new V());
      band.lo=mid.clone(); band.hi=mid.clone();
      band.lo[dim]=box.min[dim]; band.hi[dim]=box.max[dim];
      for(const v of points){
        const u=(axis.fromBufferAttribute(pos,v)[dim]-box.min[dim])/max(.001,span[dim]);
        const t=count===1?0:u*N, j=min(count-1,Math.floor(t));
        index.setXY(v,first+j,first+min(count-1,j+1));
        weight.setXY(v,1-(t-j),t-j);
      }
      if(lane==='peg') n.beak=band;
      if(count===1) {
        for(const v of points) until[v]=lane==='peg'?2.96:3.12;
        continue;
      }
      for(let h=0;h<2;h++){
        const list=n[lane]||n.sides[h?3-side:side][lane];
        const k=list[rank%list.length];
        if(!h) band.left=k; else band.right=k;
        k.leads ||= [null,null];
        const old=k.leads[h];
        if(!old||old.points.length<points.length) k.leads[h]=band;
      }
      for(const v of points) until[v]=max(band.left.end,band.right.end);
    }
    // A single shrinking draw range retires each course once the bark
    // encloses its spar. The severed wing and old plates stay out.
    const bins=new Map(), tris=geo.index.array;
    for(let i=0;i<tris.length;i+=3){
      const end=until[tris[i]];
      if(!end) continue;
      if(!bins.has(end)) bins.set(end,[]);
      bins.get(end).push(tris[i],tris[i+1],tris[i+2]);
    }
    const ranges=[], order=[];
    for(const end of [...bins.keys()].sort((a,b)=>a-b)){
      ranges.push({end,start:order.length});
      for(const v of bins.get(end)) order.push(v);
    }
    geo.setIndex(order);
    const skin=new T.Skeleton(bones,inv);
    skin.computeBoneTexture();
    c.skins.push({fig,mesh,geo,original,base,skin,ranges});
  }
  for(const k of n.parts){
    if(!k.line||k.leads) continue;
    const centre=k.box.getCenter(new V()); let best=Infinity;
    for(const other of n.parts){
      if(!other.leads||other.neighbour) continue;
      const d=centre.distanceToSquared(other.box.getCenter(axis));
      if(d<best){best=d; k.leads=other.leads; k.neighbour=other;}
    }
    k.start=k.neighbour.start; k.end=k.neighbour.end;
  }
}
function dressSkin(o,active,t){
  if(active){
    let start=o.geo.index.count;
    for(const r of o.ranges) if(t<r.end){start=r.start; break;}
    o.geo.setDrawRange(start,o.geo.index.count-start);
  }
  o.mesh.geometry=active?o.geo:o.original;
  o.mesh.skeleton=active?o.skin:o.base;
  for(const hull of o.fig.look.hulls){
    const ink=hull[0];
    ink.skeleton=o.mesh.skeleton; ink.geometry=o.mesh.geometry;
  }
}
function unlace(c){
  for(const o of c.skins) dressSkin(o,false);
  c.woven=false;
}
function mixMatrix(out,a,b,t) {
  const x=out.elements, y=a.elements, z=b.elements;
  for(let i=0;i<16;i++) x[i]=lerp(y[i],z[i],t);
}
function carryBands(n,f,t){
  const c=f.change, mirrored=c.hand<0;
  c.woven=true;
  // Ease the road depth compression out as the ribs clear. Both skins
  // then meet in real depth, including the two edges of the blue sash.
  const real=ease(t,1.5,2.14);
  f.behind.value.x=lerp(f.behind.value.x,1,real); f.behind.value.y*=1-real;
  const depth=f.grow.wing.behind.value;
  depth.x=lerp(depth.x,1,real); depth.y*=1-real;
  for(const s of c.skins) dressSkin(s,true,t);
  f.root.updateMatrixWorld(true);
  n.root.updateMatrixWorld(true);
  plane.copy(n.root.matrixWorld); local.copy(plane).invert();
  // In nest space the spindle points along -X. Keep the centre of
  // the eye and the new iris coincident for the entire sweep.
  const u=ease(t,1.51,2.77);
  wheel.setFromMatrixPosition(f.J.turbine.matrixWorld).applyMatrix4(local);
  wheel.lerp(axis.set(-1.25,2.38,0),u);
  const seat=ease(t,2.33,2.89);
  wheel.x+=.55*seat;
  const radius=lerp(1.14,2.79,u);
  tilt.setFromAxisAngle(Yaxis,-PI/2).multiply(around.setFromAxisAngle(Zaxis,f.J.turbine.rotation.z));
  hub.compose(wheel,tilt,axis.set(c.hand*radius,radius,.16-.156*seat));
  for(const band of c.bands){
    const src=band.source.multiplyMatrices(band.bone.matrixWorld,band.inverse);
    if(band.lane==='peg'){
      const u=ease(t,1.88,2.96);
      joint.makeScale(0,0,0).setPosition(-2.08,5.32,0).premultiply(plane);
      mixMatrix(band.nodes[0],src,joint,u);
      continue;
    }
    if(band.lane==='hub'||band.lane==='collar'){
      const disk=band.lane==='hub', out=band.nodes[0];
      if(disk) joint.copy(hub);
      else {
        const depth=band.bone.name==='body'?2.1:3.26, width=.22*(1-seat);
        joint.compose(wheel,around.setFromAxisAngle(Yaxis,-PI/2),
          delta.set(c.hand*radius*.64,radius*.64,width));
        joint.setPosition(axis.set(wheel.x+.68*(1-seat)+depth*width,wheel.y-(depth===2.1?.82*radius*.64:0),wheel.z));
      }
      joint.multiply(band.inverse).premultiply(plane);
      mixMatrix(out,src,joint,ease(t,1.49,2.12));
      continue;
    }
    const k=mirrored?band.right:band.left;
    const move=ease(t,k.start,k.end);
    const lift=sin(PI*move), leaf=band.bone.name.startsWith('leaf');
    // Keep the flight feathers tucked against the wrist as they turn.
    // The low leaves comb up from the road before spreading into reeds.
    band.rise=leaf?1.19*arch(t,1.48,1.88,2.01,2.76):0;
    band.sweep=k.sash?(leaf?.61:-.58)*lift:0;
    // Keep the length of each spar when the wrist points the other way.
    a0.copy(band.lo).applyMatrix4(src).applyMatrix4(local);
    a1.copy(band.hi).applyMatrix4(src).applyMatrix4(local);
    const reverse=delta.subVectors(a1,a0).dot(axis.subVectors(k.line[N],k.line[0]))<0;
    for(let i=0;i<=N;i++){
      const target=k.line[reverse?N-i:i];
      joint.makeScale(0,0,0).setPosition(target).premultiply(plane);
      const out=band.nodes[i];
      mixMatrix(out,src,joint,move);
      out.elements[12]+=k.side*band.sweep;
      out.elements[13]+=band.rise;
    }
  }
  return radius;
}
function paint(n,k,t,radius) {
  const u=ease(t,k.start,k.end);
  if(k.last===u && (u===1||u===0)) return false;
  k.last=u;
  const p=n.p.array,col=n.col.array,rest=n.rest,paint=n.paint;
  const fill=ease(u,.27,.86), colour=ease(u,.42,.98);
  const wrap=k.wall?arch(u,.09,.38,.72,1):0;
  if(k.line && u>0 && u<1){
    const band=k.leads[n.hand]||k.leads[1-n.hand];
    k.rise=band.rise; k.sweep=band.sweep;
    a0.copy(band.lo).applyMatrix4(band.source).applyMatrix4(local);
    a1.copy(band.hi).applyMatrix4(band.source).applyMatrix4(local);
    if(delta.subVectors(a1,a0).dot(axis.subVectors(k.line[N],k.line[0]))<0){
      delta.copy(a0); a0.copy(a1); a1.copy(delta);
    }
  }
  for(let j=0;j<k.points.length;j++){
    const i=3*k.points[j], x=rest[i], y=rest[i+1], z=rest[i+2];
    let dye=colour;
    if(u===1) axis.set(x,y,z);
    else if(!u) {axis.set(0,0,0); dye=1;}
    else if(k.line){
      const s=k.param[j], h=min(N-1,Math.floor(s));
      axis.lerpVectors(a0,a1,s/N).lerp(delta.lerpVectors(k.line[h],k.line[h+1],s-h),u);
      axis.x+=(x-delta.x)*fill; axis.y+=(y-delta.y)*fill; axis.z+=(z-delta.z)*fill;
      axis.x+=.667*k.side*k.sweep; axis.z+=.745*k.side*k.sweep; axis.y+=k.rise;
      // Curl the free ends around the spindle before they thicken.
      if(wrap && k.side*axis.z<2.7){
        axis.z=lerp(axis.z,k.side*2.7,wrap*(1-ease(axis.x,-.75,.05)));
      }
    } else if(k.rim||k.disk){
      if(k.disk){
        // The six shutters fan from the spindle across the twelve
        // spokes. Seat them on their hinges only after they span it.
        const s=u*(1+.18*(1-u));
        axis.set(lerp(wheel.x-.28,x,ease(t,2.65,2.91)),lerp(wheel.y,y,s),lerp(wheel.z,z,s));
      }else{
        const r=radius*(1-.025*u);
        axis.set(wheel.x-.06,wheel.y+r*k.dy[j],wheel.z+r*k.dz[j]);
        axis.lerp(delta.set(x,y,z),u);
      }
      dye=u;
    } else {
      if(k.peg) axis.copy(n.beak.hi).applyMatrix4(n.beak.nodes[0]).applyMatrix4(local);
      else if(k.pin) axis.copy(k.pinAt);
      else axis.set(-.47,2.6,0);
      axis.lerp(delta.set(x,y,z),u);
    }
    axis.toArray(p,i);
    const blue=(k.disk||k.sash)&&paint[i+2]>paint[i];
    const shade=.34+.66*min(1,2.7*(paint[i]+paint[i+1]+paint[i+2]));
    col[i]=lerp(blue?.012:.93*shade,paint[i],dye);
    col[i+1]=lerp(blue?.18:.41*shade,paint[i+1],dye);
    col[i+2]=lerp(blue?.68:.064*shade,paint[i+2],dye);
  }
  return true;
}
export function drawNest(n,b,seen,f) {
  const t=TUNE.boss.nest-(gate?.open?0:b.crumble);
  n.root.visible=!!gate && seen(gate.x,60) && t>1.47;
  if(t<3.39 && !f?.root.visible) n.root.visible=false;
  if(!n.root.visible) return;
  if(t===n.last&&n.x===gate.x&&gate.open) return;
  n.last=t; n.x=gate.x;
  n.root.position.set(X(gate.x)+2.3,0,0);
  n.root.rotation.y=.84*(1-ease(t,3.37,4.63));
  const settle=arch(t,2.73,3.27,3.27,3.8);
  n.root.scale.set(1-.028*settle,1+.054*settle,1-.028*settle);
  const moving=t<3.39&&f?.root.visible;
  n.hand=f?.change.hand<0?1:0;
  const radius=moving?carryBands(n,f,t):2.89;
  let changed=false;
  for(const k of n.parts) if(paint(n,k,t,radius)) changed=true;
  if(changed) n.p.needsUpdate=n.col.needsUpdate=true;
  for(let i=0;i<6;i++) n.doors[i].rotation.x=angles[i]*ease(t,3.41+.04*min(i,5-i),4.38);
  const light=ease(t,3.39,4.19);
  n.halo.visible=light>0; n.halo.scale.setScalar(7*light);
}
