// The same lens carries all three silhouettes. Extra pivots for rigid islands
// inside headMesh are bound once, before figure() builds the skeletons.
import * as T from 'three';
import {M, figure} from './models.js';
import {X, Y, smooth, lerp} from './kit.js';
import {poseKraken, lay, pts, bones, LINKS} from './boss.js';

const {sin, cos, PI, max} = Math;
const pulse = (k,a,b,c) => smooth(a,b,k) * (1-smooth(b,c,k));
const v = () => new T.Vector3();
const eye = v(), delta = v(), offset = v(), normal = v(), target = v();
const rotation = new T.Quaternion(), turn = new T.Quaternion(), axis = new T.Vector3(0,0,1);
const widths = new Float32Array(LINKS);

export function hinges(models) {
  function split(name, groups) {
    const m = models[name], joints = m.joints, g = m.solid[0];
    const head = joints.find(j => j.name === 'head'), id = joints.findIndex(j => j.name === 'headMesh');
    if (id < 0 || !head || joints.some(j => j.name === groups[0][0])) return;
    const skin = g.attributes.skinIndex;
    let first = 0;
    while (first < skin.count && skin.getX(first) !== id) first++;
    // Runs of complete connected pieces, in the order of the GLB primitives.
    for (const [name, begin, end, x,y,z] of groups) {
      const index = joints.length;
      joints.push({name,parent:'head',at:[x,y,z],world:[x+head.world[0],y+head.world[1],z+head.world[2]]});
      for (let i=first+begin; i<first+end; i++) if (skin.getX(i) === id) skin.setX(i,index);
    }
  }
  split('kraken-head', [
    ['belly',0,1000,0,2.28,0],['skirt',1000,1784,0,.4,0],
    ['warp',1784,2684,0,2.28,0],['weft',2684,5024,0,2.28,0],
    ['band',5024,5168,0,0,0],['clasp',5168,5856,0,4.7,0],
    ['socket',5856,8088,0,2.28,1.52]
  ]);
  split('w5-flower', [
    ['mantle',0,470,0,-2.85,0],['socket',470,1046,0,-2.85,2.14],
    ['studs',1046,1406,0,-2.85,2.14],
    ...Array.from({length:5},(_,i) => ['roe'+i,1406+i*144,1550+i*144,2.44-i*1.22,-.67,1.3])
  ]);
  split('w5-hunter', [['socket',0,1824,0,0,1.52],['belly',1824,2304,0,0,0],['gills',2304,2544,0,0,0]]);
}

// Keep the ordinary pose intact, even across a reload of the rules, a skip
// to the other change or a jump to the same phase without an intervening draw.
export function prepareChange(g) {
  const w = g.wild, undo = [];
  const J = w.flower.J;
  w.rays = Array.from({length:10},(_,i)=>({a:J['ray'+i+'A'], b:J['ray'+i+'B'], c:J['ray'+i+'C']}));
  w.jaws = Array.from({length:8},(_,i)=>J['jaw'+i]);
  w.pearls = Array.from({length:5},(_,i)=>J['roe'+i]);
  w.hunterDepth = new T.Vector2(1,0);
  for (const f of [g.head,...g.legs,g.post,w.hunter,...w.arms,w.flower]) {
    for (const joint of [f.root,...Object.values(f.J)]) {
      undo.push({joint,p:v(),s:v(),q:new T.Quaternion(),visible:true});
    }
  }
  w.stone = mineral(w.flower);
  w.change = {undo,dirty:false,start:-1,time:-Infinity,colour:dyes(w.hunter),eye:v()};
}
function remember(c) {
  for (let i=0; i<c.undo.length; i++) {
    const {joint,p,s,q} = c.undo[i];
    c.undo[i].visible=joint.visible;
    p.copy(joint.position); s.copy(joint.scale); q.copy(joint.quaternion);
  }
  c.dirty = true;
}
function restore(c) {
  if (!c.dirty) return;
  for (let i=0; i<c.undo.length; i++) {
    const {joint,p,s,q} = c.undo[i];
    joint.visible=c.undo[i].visible;
    joint.position.copy(p); joint.scale.copy(s); joint.quaternion.copy(q);
  }
  c.dirty = false;
}

export function change(g,b,now,dt,behind,poseWild) {
  const w = g.wild, c = w.change;
  restore(c);
  if (b?.mode!=='fallen') colour(w.stone,0);
  if (!b?.molt || b.phase!==3) colour(c.colour,0);
  if (!b) return;
  const start = b.molt;
  g.root.visible = b.phase === 1 || !!start && b.phase === 2;
  if (b.mode==='fallen') {
    // Normal frames retain the last gaze. A new spectator has no previous
    // pose, so use the openness saved at impact until the first blink.
    if (w.was!==3 || !(Math.abs(c.time-b.fallTime)<.12)) {
      w.lid=1-(b.fallOpen ?? 1);
      w.flower.J.pupil.rotation.set(0,0,0);
      w.fold=w.tilt=0;
    }
    poseWild(w,b,now,0,behind);
    remember(c);
    return;
  }
  if (!start) {
    c.start = -1; c.time = now;
    poseWild(w,b,now,dt,behind);
    return;
  }
  const k = 1 - b.t / DEEP.turn, two = b.phase === 2;
  if (c.start !== start.time) {
    const fresh = w.was===start.phase && Math.abs(c.time-start.time)<.12;
    c.side = fresh ? w.side : start.side;
    c.lens = fresh ? w.lens : start.rise;
    c.lid = fresh ? w.lid : 1-start.open;
    // Keep the actual planted feet. A spectator may have no previous pose.
    if (two && !fresh)
      poseKraken(g,start,start.time,2);
    c.start = start.time;
  }
  w.was = b.phase;
  w.side = two ? b.side : lerp(c.side,Math.sign(c.side)||1,smooth(0,.15,k));
  w.coil = w.dashK = w.tilt = w.fold = 0;
  w.lens = two ? 0 : lerp(c.lens,start.rise,smooth(0,.132,k));
  w.lid = 1-b.open;
  poseWild(w,b,now,0,behind);
  remember(c);
  if (two) release(g,w,b,start,k);
  else {
    colour(c.colour,k);
    unfurl(w,start,k);
  }
  c.eye.copy(eye);
}

function place(f,x,y,z) {
  offset.set(x,y,z).multiply(f.root.scale).applyQuaternion(f.root.quaternion);
  f.root.position.copy(eye).sub(offset);
}
function blink(J,amount,angle) {
  J.eye.scale.setScalar(amount);
  J.lidTop.scale.setScalar(amount); J.lidBottom.scale.setScalar(amount);
  J.lidTop.rotation.x = angle; J.lidBottom.rotation.x = -angle;
}
const rags = ['rag1','rag2','rag3','rag4','shackle1','shackle2'];
const vx = [-9,8,-5,5,-11,10], vy = [5,6,11,12,9,8], spin = [-1.3,1.1,.8,-.9,5,-6];
function tear(f,start,k) {
  f.root.visible = k>.061 && k<.66;
  if (!f.root.visible) return;
  f.root.position.set(X(start.eye.x)+1,Y(start.eye.y)-.45,-1.7);
  for (let i=0; i<6; i++) {
    const j=f.J[rags[i]], t=max(0,(k-(i<4 ? .102 : .061))*DEEP.turn), shackle=i>=4;
    const s=smooth(0,.27,t)*(1-smooth(1.43,2.28,t));
    j.position.set((i%2 ? 1 : -1)*(shackle ? .08 : 1.65)+vx[i]*t*.8,
      (shackle ? 2.98 : i<2 ? -1.6 : 1.45)+vy[i]*t-7*t*t,-.5+t*.62);
    j.rotation.set(.5*t*spin[i],.7*t,spin[i]*t);
    j.scale.setScalar((shackle ? 1 : .79)*s);
  }
}

function release(g,w,b,start,k) {
  const P=g.head, H=w.hunter, J=P.J, F=H.J;
  const gather=pulse(k,0,.135,.32), roll=smooth(.12,.55,k), dive=smooth(.46,.97,k);
  const lift=pulse(k,.24,.53,.85), stroke=pulse(k,.56,.77,.97);
  const size=1+.09*lift+.04*stroke;
  const x=X(b.hx), y=Y(SEA-b.hy);
  eye.fromArray(g.eye).multiply(P.root.scale).applyQuaternion(P.root.quaternion).add(P.root.position);
  delta.set(x,y,-4.85).sub(eye);
  eye.x+=delta.x*roll+.75*gather-1.6*stroke;
  eye.y+=delta.y*smooth(.05,.46,k)-.88*gather+1.68*lift-.6*stroke;
  eye.z+=delta.z*dive+.6*lift;
  rotation.copy(P.root.quaternion).slerp(H.root.quaternion,roll);
  rotation.premultiply(turn.setFromAxisAngle(axis,.13*gather+.32*lift-.2*stroke));
  P.root.quaternion.copy(rotation); H.root.quaternion.copy(rotation);
  P.root.scale.lerp(H.root.scale,roll).multiplyScalar(size);
  H.root.scale.copy(P.root.scale);
  place(P,0,g.eye[1],g.eye[2]); place(H,0,0,1.52);
  H.behind.value.copy(P.behind.value).lerp(w.hunterDepth,dive);
  const shock=smooth(0,.087,k)*(1-smooth(.2,.315,k));
  const lid=lerp(g.lid,.2,smooth(0,.55,k))*(1-lift);
  const angle=1.04*lerp(lid,1,shock);
  // The lens, lids and their pivots are identical. Keep one surface while
  // the second brass rim passes from inside the first to the outside.
  const newer=k>=.19, rim=smooth(.16,.33,k);
  blink(J,newer ? 0 : 1,angle); blink(F,newer ? 1 : 0,angle);
  J.crack.scale.setScalar(1-smooth(.08,.174,k));
  J.socket.scale.setScalar(1-rim*.36);
  F.socket.scale.setScalar(.6+.4*smooth(.1,.235,k));
  const brow=smooth(.17,.37,k);
  J.browL.scale.setScalar(1-brow); J.browR.scale.setScalar(1-brow);
  F.browL.scale.setScalar(brow); F.browR.scale.setScalar(brow);
  F.browL.rotation.z=-.3+.38*lift; F.browR.rotation.z=-F.browL.rotation.z;
  J.warp.scale.setScalar(1-smooth(.089,.206,k));
  J.weft.scale.setScalar(1-smooth(.126,.24,k));
  J.clasp.scale.setScalar(1-smooth(.08,.19,k));
  J.band.scale.setScalar(1-smooth(.17,.31,k));
  tear(w.net,start,k);
  const flow=smooth(.19,.57,k), skirt=1-smooth(.185,.395,k);
  J.skirt.scale.set(skirt,skirt*skirt,skirt);
  J.skirt.position.y+=1.35*(1-skirt);
  J.belly.scale.set((1-flow)*(1+1.7*flow),1-flow,1-flow);
  J.belly.position.x+=2.25*flow;
  F.belly.scale.setScalar(smooth(.12,.415,k));
  F.gills.scale.setScalar(smooth(.29,.54,k));
  const fan=1-smooth(.235,.455,k);
  J.finsL.scale.setScalar(fan); J.finsR.scale.setScalar(fan);
  J.finsL.rotation.z+=1.25*(1-fan); J.finsR.rotation.z-=1.25*(1-fan);
  P.root.visible=k<.57;
  H.root.visible=k>.1;
  for (let i=0;i<g.parts.length;i++) g.parts[i].flash.w=b.flash>0 ? .28 : 0;
  const spine=smooth(.185,.48,k);
  F.body1.scale.set(spine,spine+.25*lift,spine);
  F.body2.scale.setScalar(smooth(.27,.54,k));
  F.body3.scale.setScalar(smooth(.36,.63,k));
  const kick=smooth(.68,.96,k);
  F.body1.rotation.z=lerp(-.16+.2*lift-.14*stroke,F.body1.rotation.z,kick);
  F.body2.rotation.z=lerp(-.4*lift+.5*stroke,F.body2.rotation.z,kick);
  F.body3.rotation.z=lerp(.35*lift+.5*stroke,F.body3.rotation.z,kick);
  F.body1.rotation.y-=.33*lift;
  F.body2.rotation.y-=.15*stroke;
  F.finTop.scale.setScalar(smooth(.285,.55,k));
  F.finBottom.scale.setScalar(smooth(.365,.62,k));
  F.flukeTop.scale.setScalar(smooth(.46,.69,k));
  F.flukeBottom.scale.setScalar(smooth(.515,.76,k));
  F.flukeTop.rotation.z+=.28*stroke; F.flukeBottom.rotation.z-=.28*stroke;
  const water=smooth(.59,.98,k);
  for (let i=0;i<w.wet.length;i++) w.wet[i].wet.value.x=water;
  w.wall.uniforms.thin.value=smooth(.25,.57,k)*(.46+.54*smooth(.71,.985,k));
  delta.set(x,y,-4.85).sub(eye);
  stream(g,w,k);
}

// Pairs share a centreline. Transfer the thickness along it from shoulder to
// tip so there is never a gap between the suction cups and the incoming limb.
const partner=[3,2,-1,-1,-1,0,1];
function stream(g,w,k) {
  for (let i=0;i<8;i++) {
    const post=i===7, f=post ? g.post : g.legs[i], n=post ? -1 : partner[i];
    const arm=w.arms[n], lag=post ? 0 : .021*i;
    const end=post ? .39 : .55+lag;
    f.root.visible=k<end && (!post || f.root.visible);
    if (arm) {
      arm.root.visible=k>.26+lag;
      arm.behind.value.copy(w.hunter.behind.value);
    }
    if (!f.root.visible && !arm?.root.visible) continue;
    const arc=pulse(k,.08+lag,.36+lag,.76+lag);
    for (let j=0;j<LINKS;j++) {
      const u=j/(LINKS-1), bone=f.J[bones[j]];
      const travel=post ? smooth(.025+.14*(1-u),.235+.165*(1-u),k) : smooth(.09+lag+.11*u,.56+lag+.145*u,k);
      const replace=smooth((post ? .25 : .26+lag)+.105*u,end,k);
      if (arm) {
        target.copy(arm.J[bones[j]].position).sub(delta);
        target.z-=1.1*arc;
        target.y+=arc*u*(n%2 ? 1.55 : -1.3);
      } else {
        target.set(eye.x+(post ? -.7 : 1.6+u*3),eye.y-1,eye.z-2.4);
      }
      pts[j].copy(bone.position).lerp(target,travel);
      if (post) {
        pts[j].y+=arc*(1-u)*2.1;
        pts[j].x-=arc*sin(PI*u)*2;
      } else pts[j].y+=arc*sin(PI*u)*.8;
      widths[j]=bone.scale.x*(1-replace*replace);
    }
    if (f.root.visible) lay(f,normal.set(post ? -.55 : 0,post ? 0 : -.2,1),widths);
    if (arm && arm.root.visible) {
      for (let j=0;j<LINKS;j++) widths[j]=1.4*smooth(.26+lag+.105*j/(LINKS-1),end,k);
      lay(arm,normal.set(0,-.3,1),widths);
    }
  }
}

// The eye is the centre of the loop, even when the swimmer was facing
// right. The tail winds round it and straightens into the hanging stalk.
const hanging = v(), local = v(), shoulder = v(), elbow = v(), wrist = v();
const order = [.1,.135,.048,.024,.195,.223,.126,.094,.24,.267];
function unfurl(w,start,k) {
  const H=w.hunter, F=w.flower, J=H.J, R=F.J, side=Math.sign(w.side)||1;
  const gather=pulse(k,0,.115,.26), tuck=smooth(.038,.235,k);
  const orbit=side*2*PI*smooth(.074,.59,k), anchor=smooth(.08,.695,k);
  const swell=pulse(k,.61,.834,1), stretch=smooth(.37,.84,k);
  F.root.updateMatrixWorld(true);
  hanging.setFromMatrixPosition(R.eye.matrixWorld);
  const ex=X(start.hx), ey=Y(SEA-start.hy);
  eye.set(ex,ey,-4.85+1.1*w.lens).lerp(hanging,anchor);
  eye.x+=side*(.8*gather-1.42*sin(orbit)*tuck*(1-anchor));
  eye.y+=.8*gather-.87*pulse(k,.29,.49,.79)+.43*swell;
  eye.z+=.95*pulse(k,.055,.345,.73);
  H.root.quaternion.slerp(identity,tuck).premultiply(turn.setFromAxisAngle(axis,orbit));
  const size=lerp(1.47*(1+.14*w.lens),1.58,tuck)-.15*gather;
  H.root.scale.set(size*side*max(.2,Math.abs(w.side)),size,size);
  place(H,0,0,1.52);
  H.root.visible=k<.72;
  R.head.rotation.z=0;
  const wet=1-smooth(0,.29,k);
  for (let i=0;i<w.wet.length;i++) w.wet[i].wet.value.x=wet;
  const back=smooth(.25,.55,k);
  H.behind.value.lerp(F.behind.value,back);
  if (w.wall.mesh.visible) w.wall.uniforms.lens.value.set(eye.x,eye.y,4.5,2.74*w.lens*wet);
  // A travelling bend. Close the fork before the tail brushes the road.
  const wind=pulse(k,.055,.215,.61), neck=smooth(.32,.626,k);
  J.body1.rotation.set(0,lerp(.14,0,tuck),lerp(J.body1.rotation.z,.41*wind+1.57*neck,tuck));
  J.body2.rotation.z=lerp(J.body2.rotation.z,.93*wind,tuck);
  J.body3.rotation.z=lerp(J.body3.rotation.z,1.02*wind,tuck);
  J.body1.scale.setScalar(1-.39*tuck-.61*smooth(.51,.705,k));
  J.body2.scale.setScalar(1-smooth(.475,.674,k));
  J.body3.scale.setScalar(1-smooth(.445,.63,k));
  J.flukeTop.scale.setScalar(1-.5*tuck-.5*smooth(.37,.578,k));
  J.flukeBottom.scale.setScalar(1-.4*tuck-.6*smooth(.4,.6,k));
  J.finTop.scale.setScalar(1-.32*smooth(.01,.175,k)-.68*smooth(.34,.586,k));
  J.finBottom.scale.setScalar(1-.25*smooth(.01,.175,k)-.75*smooth(.38,.62,k));
  J.gills.scale.setScalar(1-smooth(.375,.6,k));
  J.belly.scale.setScalar(1-smooth(.39,.66,k));
  J.socket.scale.setScalar(1-smooth(.535,.72,k));
  J.browL.scale.setScalar(1-smooth(.49,.66,k)); J.browR.scale.copy(J.browL.scale);
  const blinkIn=pulse(k,0,.097,.225), change=smooth(.48,.62,k);
  blink(J,1-smooth(.599,.72,k),1.04*max(blinkIn,change,w.change.lid*(1-tuck)));
  // Bring the dark socket through the brass as the old shutters draw in.
  F.root.visible=k>.29;
  F.root.scale.setScalar(.81+.19*stretch+.024*swell);
  F.root.rotation.z=side*(-1.16*(1-smooth(.27,.64,k))+.055*swell);
  R.mantle.scale.setScalar(smooth(.29,.55,k));
  R.socket.scale.setScalar(smooth(.415,.65,k));
  R.studs.scale.setScalar(smooth(.594,.776,k));
  // Grow each neck segment from its lower joint and plant it in the curl.
  const stalk=smooth(.49,.733,k), base=smooth(.41,.6,k);
  R.neck2Mesh.scale.setScalar(base); R.neck2Mesh.position.y=-1.85*(1-base);
  R.neckMesh.scale.setScalar(stalk); R.neckMesh.position.y=-2.15*(1-stalk);
  const reach=.56*pulse(k,.55,.668,.79);
  R.neckMesh.scale.y+=reach;
  R.neckMesh.position.y+=2.1*reach;
  blink(R,smooth(.445,.648,k),1.18*(pulse(k,.444,.586,.735)+.2*smooth(.85,1,k)));
  R.browL.scale.setScalar(smooth(.555,.74,k)); R.browR.scale.copy(R.browL.scale);
  for (let i=0;i<5;i++) {
    const t=.69+.024*(side>0 ? i : 4-i);
    w.pearls[i].scale.setScalar(smooth(t,t+.135,k));
  }
  for (let i=0;i<8;i++) {
    const t=.562+.022*(side>0 ? i : 7-i);
    w.jaws[i].scale.setScalar(smooth(t,t+.172,k));
  }
  for (let i=0;i<10;i++) {
    const {a,b,c}=w.rays[i], t=.333+order[side>0 ? i : i^1];
    const spread=smooth(t,t+.224,k);
    a.scale.setScalar(spread*(1+.048*swell));
    a.rotateZ(side*(-.81*(1-spread)+.071*swell));
    b.scale.setScalar(smooth(t+.062,t+.251,k));
    c.scale.setScalar(smooth(t+.124,t+.297,k));
    c.rotateZ(side*.88*(1-smooth(t+.12,t+.35,k)));
  }
  // Pin after posing the whole neck chain (including its idle sway).
  F.root.updateMatrixWorld(true);
  local.setFromMatrixPosition(R.eye.matrixWorld);
  offset.copy(eye).sub(local);
  F.root.position.add(offset);
  for (let i=0;i<4;i++) {
    const n=i<2 ? (i ? 2 : 9) : (i===2 ? 6 : 0);
    const ray=w.rays[i<2 || side>0 ? n : n^1];
    petal(w.arms[i],i,ray,ex,ey,k,orbit,tuck,side);
  }
}
const identity=new T.Quaternion();
function petal(f,i,ray,ex,ey,k,orbit,tuck,side) {
  const t=.45+.038*i, end=t+.244;
  f.root.visible=k<end;
  if (!f.root.visible) return;
  shoulder.setFromMatrixPosition(ray.a.matrixWorld).add(offset);
  elbow.setFromMatrixPosition(ray.b.matrixWorld).add(offset);
  wrist.setFromMatrixPosition(ray.c.matrixWorld).add(offset);
  const z=-6.4-i*.35;
  for (let j=0;j<LINKS;j++) {
    const u=j/(LINKS-1), bone=f.J[bones[j]], point=pts[j];
    const angle=orbit-side*u*1.22*pulse(k,.1,.325,.59);
    const x=bone.position.x-ex,y=bone.position.y-ey, r=1-.17*tuck;
    point.set(eye.x+r*(x*cos(angle)-y*sin(angle)),eye.y+r*(x*sin(angle)+y*cos(angle)),
      bone.position.z+tuck*(eye.z-z-1.94));
    const join=smooth(t-.027+.05*u,t+.178,k);
    if (u<.57) target.copy(shoulder).lerp(elbow,u/.57);
    else target.copy(elbow).lerp(wrist,(u-.57)/.43);
    point.lerp(target,join);
    widths[j]=1.4*(1-smooth(t+.112*u,end,k));
  }
  lay(f,normal.set(0,-.3,1),widths);
}

// Leave room for the tip of the dorsal fin and the spread of the crown.
export function frame(at,b) {
  if (b?.mode==='fallen' && b.crumble>0) {
    const k=1-b.crumble/DEEP.fall, focus=smooth(.12,.52,k)*(1-smooth(.811,1,k));
    at.dist*=1-.15*focus;
    at.cy-=1.46*focus;
    at.cx+=focus*max(0,X(b.x+DEEP.pearlX)-at.cx-4);
  }
  if (!b?.molt) return at;
  const k=1-b.t/DEEP.turn, room=smooth(0,.15,k)*(1-smooth(.806,1,k));
  if (b.phase===3) {
    at.cy+=.43*room;
    at.dist*=1+.074*room;
  }
  const x=b.phase===2 ? X(b.x) : lerp(X(b.molt.hx),X(b.x+DEEP.pearlX),smooth(.08,.695,k));
  at.cx+=room*max(0,x-at.cx-6.5);
  return at;
}

// Ink spreads from the eye to the orange fins before they roll under the
// petals. Only touch a colour while its front is moving or on an interruption.
function dyes(f) {
  const {position,skinIndex,color}=f.mesh.geometry.attributes;
  const from=color.array.slice(), to=from.slice(), list=[], cues=[];
  for (let i=0;i<position.count;i++) {
    const name=f.joints[skinIndex.getX(i)].name;
    const lid=name.startsWith('lid');
    if (!lid && !/^(belly|gills|fin|body|fluke)/.test(name)) continue;
    const x=position.getX(i), y=position.getY(i), j=3*i;
    const r=from[j], g=from[j+1], b=from[j+2];
    if (g>r || b>r) continue;
    list.push(j);
    cues.push(lid ? .52+.043*x : .258+.016*Math.hypot(x,y)+.006*y);
    to[j]=r*(lid ? .057 : .19);
    to[j+1]=lid ? .16*r+.32*g : .23*g;
    to[j+2]=b*.42+r*(lid ? .104 : .15);
  }
  return {at:color,from,to,list:Int32Array.from(list),cues:Float32Array.from(cues),last:0};
}
function colour(d,k) {
  if (k===d.last) return;
  const a=d.at.array;
  let changed=false;
  for (let i=0;i<d.list.length;i++) {
    const j=d.list[i], t=d.cues[i];
    if (k<=t && d.last<=t || k>=t+.132 && d.last>=t+.132) continue;
    const s=smooth(t,t+.132,k);
    for (let p=j;p<j+3;p++) a[p]=lerp(d.from[p],d.to[p],s);
    changed=true;
  }
  if (changed) d.at.needsUpdate=true;
  d.last=k;
}

// The pearl gate. Its two shells share a hinge frame, turned obliquely to
// the road. The fourteen treads and the landing are one mesh in the file.
const centre = new T.Vector3(3,6.065,-.25), oblique=.873;
const down = new T.Vector3(0,-1,0), unturn = new T.Quaternion(), align = new T.Quaternion();
const ranks = [9,0,8,1,7,2,6,3,5,4];
const pathX = i => -4.05+.9*i;
const height = i => Math.min(4.2,.6*(i+1));
const coilHeight = i => height(i)*(.43+.57*smooth(3,8,i));
const stoneTime = i => .47+.026*i;

export function makeExit(scene,halo) {
  const name='way-out', m=M[name], joints=m.joints, g=m.solid[0];
  const {skinIndex:skin,position:p}=g.attributes;
  const stair=joints.findIndex(j=>j.name==='stairMesh');
  const setting=joints.findIndex(j=>j.name==='settingMesh');
  const pivot=(name,parent,x,y,z)=>joints.push({name,parent,at:[x,y,z],world:[x,y,z]})-1;
  const treads=Array.from({length:10},(_,i)=>pivot('step'+i,'stair',pathX(i),0,0));
  const gold=pivot('sun','setting',centre.x,centre.y,centre.z);
  const edge=Array.from({length:13},(_,i)=>{
    const a=.43+i*(PI-.86)/12;
    return pivot('rim'+i,'setting',3+1.25*cos(a),6.065+1.93*sin(a),-.25+1.47*cos(a));
  });
  // Keep the bevels, wall rocks and sockets whole. Weld duplicated corners
  // before assigning each piece to the arm under its centre.
  const parent=new Int32Array(p.count), first=new Map(), tri=g.index.array;
  function root(i) {
    while (parent[i]!==i) i=parent[i]=parent[parent[i]];
    return i;
  }
  let trim=0;
  for(let i=0;i<p.count;i++) {
    parent[i]=i;
    if(skin.getX(i)===setting) {
      if(trim>=1000 && trim<1416) skin.setX(i,edge[(trim-1000)>>5]);
      if(trim>=2104) skin.setX(i,gold); // the 220 vertices of the luminous disc
      trim++;
    } else if(skin.getX(i)===stair) {
      const key=p.getX(i)*3917+p.getY(i)*37+p.getZ(i);
      if(first.has(key)) parent[i]=first.get(key);
      else first.set(key,i);
    }
  }
  for(let i=0;i<tri.length;i+=3) if(skin.getX(tri[i])===stair) {
    const a=root(tri[i]);
    parent[root(tri[i+1])]=a; parent[root(tri[i+2])]=a;
  }
  const bounds=new Map();
  for(let i=0;i<p.count;i++) if(skin.getX(i)===stair) {
    const a=root(i), x=p.getX(i);
    if(!bounds.has(a)) bounds.set(a,[x,x]);
    const q=bounds.get(a);
    q[0]=Math.min(q[0],x); q[1]=max(q[1],x);
  }
  for(let i=0;i<p.count;i++) if(skin.getX(i)===stair) {
    const q=bounds.get(root(i)), x=q[1]-q[0]>2 ? p.getX(i) : .5*(q[0]+q[1]);
    skin.setX(i,treads[Math.min(9,max(0,Math.floor((x+4.5)/.9)))]);
  }
  const f=figure(name);
  f.treads=treads.map(id=>f.J[joints[id].name]);
  f.edge=edge.map(id=>f.J[joints[id].name]);
  f.halo=halo('#ffe2a0',9); f.halo.position.set(2.4,6.06,.5);
  f.root.add(f.halo); f.root.visible=false; scene.add(f.root);
  return f;
}

// Only the red flesh of the upper two links and the lens take dye. The
// brass cups keep their highlights until the basalt closes over them.
function mineral(f) {
  const {skinIndex,color,position}=f.mesh.geometry.attributes;
  const from=color.array.slice(),to=from.slice(), list=[],cues=[];
  for(let i=0;i<color.count;i++) {
    const j=f.joints[skinIndex.getX(i)].name, p=i*3;
    if(j==='eyeMesh') {
      const bright=from[p+1]>.2;
      to[p]=bright ? .23 : .065; to[p+1]=bright ? .65 : .16; to[p+2]=bright ? 1 : .53;
      cues.push(.43+.024*position.getX(i));
    } else if(/^ray\d[AB]Mesh$/.test(j) && from[p+1]<from[p]*.55) {
      const t=from[p]+.14;
      to[p]=.028*t; to[p+1]=.093*t; to[p+2]=.152*t;
      cues.push(stoneTime(ranks[+j[3]])-.107+(j[4]==='A' ? .038 : 0));
    } else continue;
    list.push(p);
  }
  return {at:color,from,to,list:Int32Array.from(list),cues:Float32Array.from(cues),last:0};
}


function shedPillar(w,b,k,low) {
  const f=w.post, net=w.net, up=b.fallPost || 0;
  f.root.visible=up>.02 && k<.36;
  if(!f.root.visible) return;
  const x=X(b.post.x), h=lerp(low+19,low-1.6,smooth(0,1,up));
  const reel=smooth(.032,.36,k);
  for(let j=0;j<LINKS;j++) {
    const t=j/(LINKS-1), y=lerp(max(16.64,h+17.28),h,t);
    const sway=.03*b.fallSway*sin(PI*Math.min(1,max(0,(y-low)*20/DEEP.top)));
    pts[j].set(x+sway*(1-reel)+1.4*reel*(1-t),y-20*reel,-.45);
    widths[j]=1-smooth(.16,.36,k)*.62;
  }
  lay(f,normal.set(.35,0,1),widths,16);
  w.roof.u.mouths.value[1].set(x,-.45,1.39,.42*(1-reel));
  net.root.visible=k>.018 && k<.332;
  net.root.position.set(x,low,0);
  for(let i=0;i<6;i++) {
    const r=net.J[rags[i]], side=i%2 ? 1 : -1;
    const t=smooth(.018+.009*i,.30+.006*i,k), size=smooth(0,.15,t)*(1-smooth(.76,1,t));
    r.position.set(side*(.3+t*2.7),4+1.85*i-(10+1.85*i)*t,1.22*t);
    r.rotation.set(t*1.72,.4*side,t*side);
    r.scale.setScalar(.52*size);
  }
}

// Bring the shoulder over its own tread. The elbow folds last so each tip
// trails its arm, touches the sand, then rolls underneath the stone.
function coil(ray,i,k,x,low,drop) {
  const {a,b,c}=ray, rank=ranks[i], cue=stoneTime(rank);
  const fold=smooth(.075+.013*rank,cue+.022,k), tuck=smooth(.19+.013*rank,cue+.06,k);
  const stone=smooth(cue,cue+.145,k);
  // Keep the last coils under the lens while the stone catches up.
  const high=max(height(rank)-drop,coilHeight(rank));
  target.set(x-3+pathX(rank),low+high-.07-.58*smooth(7,9,rank),.42-.8*smooth(7,9,rank)).applyMatrix4(inverseHead);
  a.position.lerp(target,fold);
  offset.copy(b.position).normalize();
  align.setFromUnitVectors(offset,down);
  a.quaternion.slerp(align,fold);
  align.setFromUnitVectors(delta.copy(c.position).normalize(),offset);
  b.quaternion.slerp(align,tuck);
  c.rotateZ((i%2 ? -1 : 1)*1.6*tuck);
  const length=lerp(1,.35+.106*high,fold)*(1-stone*stone);
  a.scale.setScalar(length);
  b.scale.setScalar(1-.48*tuck);
  c.scale.setScalar(1-smooth(cue-.09,cue+.08,k));
}
// The crown pivots sit at the roots of the pearls, not their centres.
const pearlX=[.16,.28,0,-.28,-.16], pearlY=[.57,1.59,2.1,1.59,.57];
const straight=new T.Quaternion(), inverseHead=new T.Matrix4(), aim=new T.Quaternion(), vertical=new T.Vector3(0,1,0);
function settle(w,b,k,x,low,drop) {
  const F=w.flower, J=F.J, surrender=pulse(k,0,.115,.34);
  const bow=smooth(.07,.55,k), face=smooth(.255,.732,k);
  F.root.visible=k<.855;
  colour(w.stone,k);
  if(!F.root.visible) return;
  shedPillar(w,b,k,low);
  const normalLook=b.fallOpen ?? 1;
  J.head.rotation.set(J.head.rotation.x+.19*surrender,
    J.head.rotation.y+.1*(b.open-normalLook),.08*surrender);
  F.root.updateMatrixWorld(true);
  eye.setFromMatrixPosition(J.eye.matrixWorld);
  const sink=smooth(.115,.568,k);
  eye.x=lerp(eye.x,x,face);
  eye.y=lerp(eye.y,low+centre.y,sink)-.58*surrender-.4*pulse(k,.42,.562,.73);
  eye.z=lerp(eye.z,centre.z,face);
  unturn.setFromRotationMatrix(J.neck2.matrixWorld).invert();
  aim.setFromAxisAngle(vertical,-oblique).premultiply(unturn);
  J.head.quaternion.slerp(aim,face);
  J.neckMesh.scale.setScalar(1-smooth(.08,.255,k));
  J.neckMesh.position.y=-1.85*(1-J.neckMesh.scale.y);
  J.neck2Mesh.scale.setScalar(1-smooth(.135,.335,k));
  J.neck2Mesh.position.y=-1.85*(1-J.neck2Mesh.scale.y);
  F.root.updateMatrixWorld(true);
  F.root.position.add(delta.copy(eye).sub(local.setFromMatrixPosition(J.eye.matrixWorld)));
  F.root.updateMatrixWorld(true);
  inverseHead.copy(J.head.matrixWorld).invert();
  for(let i=0;i<w.rays.length;i++) coil(w.rays[i],i,k,x,low,drop);
  const retreat=1-smooth(.344,.676,k);
  J.mantle.scale.setScalar(retreat);
  J.socket.scale.setScalar(1-smooth(.54,.724,k));
  J.socket.position.z-=.8*smooth(.467,.64,k);
  J.studs.scale.setScalar(1-smooth(.485,.706,k));
  for(let i=0;i<8;i++) {
    const t=.28+.027*i, jaw=w.jaws[i], close=smooth(t,t+.219,k);
    jaw.scale.setScalar(1-close);
    jaw.position.x*=1-.4*close;
    jaw.position.y+=(-2.85-jaw.position.y)*.4*close;
  }
  const lid=lerp(w.lid,1,smooth(0,.109,k))*(1-smooth(.109,.36,k));
  const open=1-smooth(.31,.58,k);
  J.lidTop.rotation.x=1.18*lid; J.lidBottom.rotation.x=-1.18*lid;
  J.lidTop.scale.setScalar(open); J.lidBottom.scale.setScalar(open);
  J.browL.rotation.z=.16+.62*bow; J.browR.rotation.z=-J.browL.rotation.z;
  J.browL.scale.setScalar(retreat); J.browR.scale.setScalar(retreat);
  const pupil=1-smooth(.34,.548,k);
  J.pupil.quaternion.slerp(straight,smooth(0,.109,k));
  J.pupil.scale.set(pupil*pupil,pupil,pupil);
  const flatten=smooth(.367,.576,k), clear=1-smooth(.736,.838,k);
  J.eye.scale.set((1-.151*flatten)*clear,(1-.15*flatten)*clear,(1-.94*flatten)*clear);
  J.eye.position.z+=.028*flatten;
  for(let i=0;i<5;i++) {
    const pearl=w.pearls[i], t=smooth(.182+.029*i,.488+.023*i,k);
    const angle=.43+i*(PI-.86)/4, rad=2.16+.47*(1-smooth(.43,.664,k));
    const scale=1-smooth(.523+.03*i,.692+.031*i,k);
    pearl.position.lerp(target.set(rad*cos(angle)-pearlX[i]*scale,
      -2.85+rad*sin(angle)-pearlY[i]*scale,2.25-.65*scale),t);
    pearl.scale.setScalar(scale);
  }
  F.behind.value.lerp(w.hunterDepth,smooth(.33,.638,k));
}

export function showExit(f,w,b,gate,low,near,seen) {
  f.root.visible=!!gate && seen(gate.x,60);
  if(!f.root.visible) return;
  const x=X(gate.x), k=gate.open ? 1 : 1-b.crumble/DEEP.fall;
  const drop=gate.open ? 0 : stairDrop(b.crumble)*.05;
  f.root.position.set(x-3,low,0);
  if(w && near && k<1) settle(w,b,k,x,low,drop);
  if(k<=.396) { f.root.visible=false; return; }
  for(let i=0;i<10;i++) {
    const bone=f.treads[i], high=height(i), s=smooth(stoneTime(i),stoneTime(i)+.126,k);
    const top=max(high-drop,coilHeight(i)*(1-smooth(.0,.85,s)));
    bone.scale.set(s,s*top/high,s);
    bone.position.y=(1-s)*top;
  }
  const frame=f.J.setting, size=smooth(.396,.589,k);
  frame.scale.setScalar(size);
  frame.rotation.y=oblique*(1-smooth(.255,.732,k));
  offset.copy(centre).multiplyScalar(size).applyQuaternion(frame.quaternion);
  frame.position.copy(k<.77 && w && near ? eye : target.copy(centre).add(f.root.position)).sub(f.root.position).sub(offset);
  for(let i=0;i<13;i++) {
    const t=.553+.012*i;
    f.edge[i].scale.setScalar(smooth(t,t+.143,k));
  }
  f.J.sun.scale.setScalar(smooth(.76,.84,k));
  const light=smooth(.81,.985,k), doors=smooth(.842,1,k);
  // Compress only across the two shells. Their hinges stay on the rim
  // as the nacre runs inwards across the iris, then swing open as usual.
  shell(f.J.leafL,f.J.leafLMesh,1,smooth(.552,.735,k),doors);
  shell(f.J.leafR,f.J.leafRMesh,-1,smooth(.577,.76,k),doors);
  f.halo.visible=light>0; f.halo.scale.setScalar(9*light);
}

function shell(hinge,leaf,side,span,doors) {
  const basis=span===1 ? 0 : oblique;
  hinge.rotation.y=side*2.44*doors-basis;
  hinge.scale.x=span;
  leaf.rotation.y=basis;
}
