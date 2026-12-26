// The three models are rigidly weighted. Pose the bones, including the bones
// inside the wheel, so the colour pass, outlines and shadows all agree.
import {Vector3, Quaternion, Euler, CatmullRomCurve3, BufferGeometry, BufferAttribute, Mesh} from 'three';
import {kneel, idleWheel, resetRoller} from './crazy/moves-roller.js';
import {idle, resetGiant} from './crazy/moves-giant.js';

const {sin, cos, PI, max, min} = Math;
const mix = (a,b,t) => a+(b-a)*t;
function ease(t,a,b) {
  const u = min(1,max(0,(t-a)/(b-a)));
  return u*u*(3-2*u);
}
const arc = (t,a,b,c) => ease(t,a,b)*(1-ease(t,b,c));
const size = (j,k) => j.scale.multiplyScalar(max(.00001,k));
const legs = ['FL','FR','BL','BR'], sides = ['L','R'];
const v = new Vector3(), goal = new Vector3(), e = new Euler(), q = new Quaternion();
const world = (j,out) => out.setFromMatrixPosition(j.matrixWorld);
const turn = (j,x,y,z,k) => j.quaternion.slerp(q.setFromEuler(e.set(x,y,z)),k);

// Save a pose into preallocated slots. Only the starting pose is sampled
// from play. In particular we never blend towards the previous drawing.
function pose(f) {
  const slots = f.joints.map(({name}) => ({name,j:f.J[name],p:new Vector3(),s:new Vector3(),q:new Quaternion()}));
  return {
    save(J) {
      for (const a of slots) {
        const j = J[a.name];
        a.p.copy(j.position); a.s.copy(j.scale); a.q.copy(j.quaternion);
      }
    },
    put() {
      for (const a of slots) {
        a.j.position.copy(a.p); a.j.scale.copy(a.s); a.j.quaternion.copy(a.q);
      }
    }
  };
}

// A single index range for the parts still in use. The loaded GLBs have
// no LODs. Pack the retreating joints at the end, before the first upload.
function ranges(f,rank) {
  const g=f.mesh.geometry, ix=g.index.array, skin=g.attributes.skinIndex;
  const ranks=f.joints.map(j=>rank(j.name)), ends=new Uint32Array(10);
  const indices=ix.slice();
  let n=0;
  for(let r=0;r<ends.length;r++) {
    for(let i=0;i<indices.length;i+=3) if(ranks[skin.getX(indices[i])]===r) {
      ix[n++]=indices[i]; ix[n++]=indices[i+1]; ix[n++]=indices[i+2];
    }
    ends[r]=n;
  }
  g.index.needsUpdate=true;
  return r=>g.setDrawRange(0,ends[r]);
}

// Draw the old and new lens on one path. As the face shrinks into the
// hub its successor pushes through from underneath, centred on that lens.
function meet(f,target,k) {
  const J=f.J;
  f.root.updateMatrixWorld(true);
  world(J.eye,v).lerp(target,k);
  J.head.parent.worldToLocal(v);
  goal.copy(J.eye.position).applyMatrix4(J.head.matrix);
  J.head.position.add(v.sub(goal));
  J.head.updateMatrixWorld(true);
}

function gather(f,t,dir,yaw,z,storm) {
  const B=f.J, bow=ease(t,.06,.37), tuck=ease(t,.27,.68);
  const load=arc(t,.03,.24,.5), arch=arc(t,.13,.37,.62);
  f.root.rotation.y=yaw*(1-ease(t,.15,.61));
  f.root.position.z=mix(z,-.52,tuck);
  const a=B.body;
  a.position.x*=1-bow;
  a.position.y=mix(a.position.y,3.04,bow)-.34*load+.92*arch;
  a.position.z*=1-bow;
  turn(a,.09,0,-dir*.16,bow);
  size(a,1-.42*tuck-.58*ease(t,.56,.71));
  turn(B.neck,.48,0,0,bow);
  turn(B.head,-.55,0,0,bow);
  B.head.rotation.x+=.22*load;
  B.jaw.rotation.x+=.14*arch;
  turn(B.tailA,-1.62,0,0,tuck);
  turn(B.tailB,-1.4,0,0,tuck);
  for(let i=0;i<4;i++) {
    const n=legs[i], sign=i<2?1:-1, hip=B['leg'+n], shin=B['shin'+n];
    const start=.115+i*.047, fold=ease(t,start,start+.25);
    turn(hip,-.24*sign,0,i%2?.28:-.28,fold);
    turn(shin,sign*2.35,0,0,fold);
    turn(B['hoof'+n],-sign*1.35,0,0,fold);
    size(hip,1-ease(t,start+.14,start+.36));
    const plate=B['plate'+i], p=ease(t,.29+.035*i,.58+.03*i);
    plate.rotation.z+=(i<2?-1:1)*p*1.3;
    plate.position.z+=p*1.55;
    size(plate,1-p);
  }
  for(let i=0;i<3;i++) {
    const m=B['mane'+i], curl=ease(t,.24+.07*i,.53+.07*i);
    m.rotation.x+=curl*1.25-.27*arch;
    m.rotation.z+=dir*curl*.76;
    size(m,1-curl);
  }
  if(!storm) return;
  for(let i=0;i<2;i++) {
    const h=B['horn'+sides[i]], close=ease(t,.32+i*.035,.57+i*.035);
    h.rotation.z+=(i?-1:1)*.86*close;
    size(h,1-.32*close);
  }
}

// The rim rises behind his face. Lock each hoof into a shoe, then sweep
// round the barrel, iron first and red hair following it by half a beat.
function rim(f,t,dir,storm) {
  const J=f.J, grow=ease(t,.185,.64);
  size(J.body,grow);
  if(storm) {
    const rock=arc(t,.66,.795,.975);
    J.wheel.rotation.z=dir*(1.46*(1-ease(t,.29,.78))-.31*rock);
    J.body.position.y+=.34*arc(t,.29,.51,.73)-.12*rock;
    J.body.position.x-=dir*.42*rock;
    J.body.scale.y*=1-.052*rock;
  } else {
    // Let the top of the drum crest the mane before the face bows.
    // Keep its centre above the eye until the brow comes up to meet it.
    const drum=ease(t,.19,.405)*(1.32-.32*ease(t,.51,.76));
    J.wheel.scale.multiplyScalar(max(.00001,drum)/max(.00001,grow));
    J.wheel.position.y+=1.38*arc(t,.2,.33,.495);
    const step=ease(t,.675,.92), brake=arc(t,.82,.915,.995);
    J.wheel.rotation.z=dir*(PI/2*(1-step)+1.08*(1-ease(t,.265,.635))-.115*brake);
    J.body.position.x=dir*(-2.34*ease(t,.35,.675)+2.34*step+.19*brake);
    J.body.position.y=2.52+.89*arc(t,.295,.5,.75)-.23*brake;
    J.body.scale.y*=1-.09*brake;
  }
  for(let i=0;i<12;i++){
    const j=J['rib'+i];
    const start=storm ? .398+.026*((dir>0?15-i:i+9)%12)
                      : .263+.031*((dir*(i-3)+16)%12);
    const s=ease(t,start,start+.139);
    j.rotation.z-=dir*1.37*(1-s);
    j.position.multiplyScalar(.79+.21*s);
    size(j,s);
  }
  for(let i=0;i<6;i++) {
    const j=J['maneW'+i], step=(dir>0?7-i:i+5)%6;
    const s=ease(t,.36+.053*step,.56+.053*step);
    j.rotation.z+=dir*.85*(1-s);
    j.position.multiplyScalar(.71+.29*s);
    size(j,s);
  }
  for(let i=0;i<4;i++) {
    const j=J['hoof'+legs[i]], plate=J['plate'+i], s=ease(t,.27+i*.049,.5+i*.049);
    j.rotation.z+=dir*(1-s); plate.rotation.z-=dir*(1-s);
    j.position.multiplyScalar(.63+.37*s); plate.position.multiplyScalar(.76+.24*s);
    size(j,s); size(plate,s);
  }
}

// Guide each ivory crescent by its base. Leave the cheek at the bottom
// of the drum, follow the outer arc, then bed the tip under the treads.
const pivot=new Vector3(), rotation=new Quaternion(), inverse=new Quaternion();
function horns(B,W,t,dir) {
  B.head.getWorldQuaternion(inverse).invert();
  for(let i=0;i<2;i++) {
    const side=i?-1:1, h=B['horn'+sides[i]];
    const u=t-(side===dir?0:.096);
    const grip=ease(u,.293,.456), sweep=ease(u,.355,.568), seat=ease(u,.485,.605);
    const a=-1.05+1.54*sweep, r=2.29+.27*sin(PI*sweep);
    world(W.body,pivot);
    pivot.x+=side*r*cos(a); pivot.y+=r*sin(a);
    pivot.z=1.84-1.42*seat;
    h.position.lerp(B.head.worldToLocal(pivot),grip);
    rotation.setFromEuler(e.set(.08,side*.16,side*(.66+1.54*sweep),'YXZ'));
    h.quaternion.slerp(rotation.premultiply(inverse),grip);
    const scale=.8*B.body.scale.x*B.head.scale.x;
    size(h,mix(1,(.69-.18*sweep)*(1-seat)/scale,grip));
  }
}

// The same five knots as the free reins in threshing.js. Unpin the tips
// after the recoil and let the slack travel down each ribbon.
const spline=new CatmullRomCurve3(Array.from({length:5},()=>new Vector3()));
const rows=[-1,-.8,.8,1];
function ribbon(r,at,side,pin,k,time,big) {
  const p=r.geometry.attributes.position, pts=spline.points;
  const x=at.x, y=at.y, z=at.z;
  pts[0].copy(at);
  if(big) {
    pts[1].set(x+side*.3,y-2.7,z+.9); pts[2].set(x+side*.93,y-5.2,z+1.2);
    pts[3].set(x+side*2.1,y-6.6,z+1); pts[4].set(x+side*4.6,y-7.2,z-.8);
  } else {
    pts[1].set(x+side*1.4,y+.2,z+.2); pts[2].set(x+side*3.4,y*.8+side*.3,z);
    pts[3].set(x+side*5.4,max(.5,y*.7)+side*.3,z-.3);
    pts[4].set(x+side*7.2,max(.4,y*.5)+side*.2,z-.7);
  }
  for(const a of pts) a.y=max(.06,a.y);
  for(let i=0;i<=26;i++) {
    const u=i/26, w=ease(k,.07+.08*u,.58+.13*u);
    spline.getPoint(u,v);
    const X=mix(mix(x,pin,u),v.x,w);
    const Y=mix(mix(y,.07,u),max(.05,v.y+sin(u*9-time*7)*.09*u),w)+sin(PI*w)*u;
    const Z=mix(mix(z,.15,u),v.z+sin(u*7-time*5)*.12*u,w);
    const a=.95+mix(.2,sin(u*6-time*4)*.35*u,w);
    for(let j=0;j<4;j++) p.setXYZ(i*4+j,X,Y+rows[j]*.275*sin(a)+.198,Z+rows[j]*.275*cos(a));
  }
  p.needsUpdate=true; r.visible=true;
  r.material.emissive.setHex(0xff2a12); r.material.emissiveIntensity=.25;
}

// The waist follows the rear of the disc. Shorten each link about its
// own socket so that there can never be a detached hand or scythe.
function harvest(f,wheel,k,x,dir,track,lens,left,right) {
  const G=f.J, W=wheel.J, lift=ease(k,.29,.63), reach=arc(k,.67,.835,.98);
  const retreat=ease(k,.295,.695), wrap=ease(k,.51,.73);
  const reveal=ease(k,.451,.695);
  f.root.visible=k>.29;
  f.root.position.set(x,0,-2-14*retreat);
  const grow=ease(k,.29,.61);
  G.hips.position.y=-4*grow;
  size(G.hips,grow);
  G.torso.rotation.y=dir*1.25*(1-ease(k,.31,.59));
  G.chest.rotation.y=-dir*.58*(1-ease(k,.38,.67));
  G.chest.rotation.x+=.22*(1-ease(k,.45,.77))-.072*reach;
  size(G.chest,ease(k,.325,.59));
  G.sails.rotation.z=-2.6*(1-ease(k,.5,.94));
  size(G.sails,ease(k,.56,.81));
  for(let i=0;i<4;i++) {
    size(G['spar'+i],ease(k,.58+i*.032,.785+i*.032));
    const crest=G['crown'+i], unfurl=ease(k,.636+i*.036,.79+i*.036);
    crest.rotation.x+=.96*(1-unfurl);
    size(crest,unfurl);
  }
  for(let i=0;i<2;i++) {
    const s=sides[i], sign=i?-1:1, u=k-(i?0:.062);
    const collar=G['collar'+s], arm=G['arm'+s], fore=G['fore'+s], hand=G['hand'+s];
    const spread=ease(u,.405,.637), open=ease(u,.485,.692);
    collar.rotation.z+=sign*.81*(1-spread);
    size(collar,ease(u,.39,.62));
    arm.rotation.z+=sign*(.64*(1-spread)+.32*reach);
    arm.rotation.y+=sign*.46*(1-open);
    size(arm,spread);
    fore.rotation.x-=(1-open)*1.24;
    size(fore,open);
    hand.rotation.y+=sign*1.28*(1-open);
    size(hand,ease(u,.53,.694));
    const horn=G['horn'+s], unfurl=ease(u,.55,.77);
    horn.rotation.z+=sign*.89*(1-unfurl);
    size(horn,unfurl);
  }
  for(let i=0;i<3;i++) size(G['claw'+i],ease(k,.64+i*.025,.73+i*.025));
  const steel=ease(k,.683,.87);
  G.scythe.rotation.z-=1.46*(1-steel);
  size(G.scythe,steel);
  G.jaw.rotation.x+=.27*reach;
  G.head.rotation.x+=.23*(1-reveal)-.17*reach;
  size(G.head,reveal);
  // Match the gaze in moves-giant's look(idle) on the last frame.
  f.root.updateMatrixWorld(true);
  const gaze=Math.atan2(max(-14,min(14,track))-world(G.head,v).x+x,10)*ease(k,.8,.99);
  for(let i=0;i<4;i++) G['neck'+i].rotation.y+=gaze*.13;
  G.head.rotation.y+=gaze*.43;
  f.root.updateMatrixWorld(true);

  wheel.root.visible=k<.755;
  wheel.root.position.set(x,6.45*lift+2.35*wrap,-8*retreat-7.5*wrap);
  W.wheel.rotation.z+=dir*2.7*lift;
  size(W.body,1+.28*arc(k,.29,.48,.66)-ease(k,.566,.755));
  wheel.root.updateMatrixWorld(true);
  world(W.eye,lens).lerp(world(G.eye,v),ease(k,.48,.67));
  // The deep nose of the skull would otherwise bury the blue glass
  // for several frames as the wheel enters the front of the chest.
  lens.z+=1.38*arc(k,.485,.56,.655);
  size(W.head,1-ease(k,.568,.69));
  meet(wheel,lens,1);
  meet(f,lens,1-ease(k,.63,.67));
  const knot=ease(k,.52,.7);
  world(W.reinL,left).lerp(world(G.reinL,v),knot);
  world(W.reinR,right).lerp(world(G.reinR,v),knot);
}

// Six barley stems, each a tapered triangular section. Let the tips
// climb the outside of the wheel and tuck into the two shoulder sockets.
// Use the reins' already lit material variant and one indexed draw.
function sheaves(parent,red) {
  const count=6, rings=33, g=new BufferGeometry(), ix=[];
  const pos=new BufferAttribute(new Float32Array(count*rings*9),3);
  const rgb=new BufferAttribute(new Float32Array(pos.array.length),3);
  const normal=new BufferAttribute(new Float32Array(pos.array.length),3);
  for(let i=0;i<count*rings;i++) for(let j=0;j<3;j++) {
    const n=i*3+j, next=i*3+(j+1)%3;
    if(i%rings) ix.push(n-3,next-3,n,n,next-3,next);
    const gold=j===0?.34:j===1?.83:1.55;
    rgb.setXYZ(n,gold,gold*.52,gold*.096);
    normal.setXYZ(n,j-1,.65,.7);
  }
  g.setIndex(ix); g.setAttribute('position',pos); g.setAttribute('color',rgb); g.setAttribute('normal',normal);
  const mat=red.clone(); mat.emissive.setHex(0xb55209); mat.emissiveIntensity=.33;
  const mesh=new Mesh(g,mat); mesh.frustumCulled=false; mesh.visible=false;
  parent.add(mesh);
  return function wind(k,x,dir) {
    mesh.visible=k>.225 && k<.68;
    if(!mesh.visible) return;
    mesh.position.x=x;
    const rise=ease(k,.28,.59), depth=-2-14*ease(k,.295,.695);
    for(let i=0;i<count;i++) {
      const side=i%2?1:-1, rank=i>>1, t=k-.014*i;
      const length=ease(t,.225,.48), bind=ease(t,.45,.61);
      for(let j=0;j<rings;j++) {
        const u=j/(rings-1), h=u*length, elbow=ease(h,.55,1);
        const angle=dir*(h*5.4-5.4+rank*.34-2.1*(1-rise))*(1-elbow);
        const r=mix(2.4+.49*rank+1.24*sin(PI*h),6.55*rise,elbow);
        const X=side*r*cos(angle)*(1-.24*bind);
        const Y=(4.5+7.5*rise)*h-.12;
        const Z=depth+side*r*sin(angle)+2.65*sin(PI*h);
        const width=(.105+.065*rank)*ease(u,1,.77)*(1-bind)*ease(length,0,.32);
        const n=(i*rings+j)*3;
        pos.setXYZ(n,X-width,Y,Z-width);
        pos.setXYZ(n+1,X+width,Y,Z-width);
        pos.setXYZ(n+2,X,Y,Z+width);
      }
    }
    pos.needsUpdate=true;
  };
}

export function makeChange(old,wheel,giant,straps,light) {
  const B=old.J, W=wheel.J, G=giant.J;
  const wind=sheaves(old.root.parent,straps[0].material);
  const cut=ranges(old,n=>/^(leg|shin|hoof)/.test(n)?3:/^(mane|plate|tail)/.test(n)?2:0);
  const trim=ranges(wheel,n=>/^(rib|maneW|plate|hoof)/.test(n)?2:0);
  const start=pose(old), ready=pose(wheel), tall=pose(giant);
  const fallback=[pose(old),pose(old)];
  for(let i=0;i<2;i++) {
    kneel(B,1.1,2,i?1:-1,true);
    B.plate0.scale.setScalar(.0001); B.plate1.scale.setScalar(.0001);
    fallback[i].save(B);
  }
  const rimIndex=wheel.joints.findIndex(j=>j.name==='wheel');
  resetRoller(wheel); idleWheel(W,0,0); ready.save(W);
  idle(G,0); tall.save(G);
  const lens=new Vector3(), left=new Vector3(), right=new Vector3();
  let active=null, yaw=0, z=0, last=null, hurt=0;
  return function change(b,bull,behind,was,time) {
    const storm=b.mode==='storm', on=was && (storm||b.mode==='break');
    if(active && (!on||active!==b)) {
      cut(9); trim(9); wind(0,0,1);
      old.root.visible=wheel.root.visible=giant.root.visible=false;
      old.root.rotation.set(0,0,0); wheel.root.position.set(0,0,0);
      resetRoller(old); resetRoller(wheel); resetGiant(giant);
      wheel.quiet.value.set(0,99,99);
      giant.root.position.set(0,0,0);
      light.intensity=0;
      active=null;
    }
    if(!on) { last=b; return false; }
    const dir=b.face, k=1-b.t/(storm?4.6:4.4), t=storm?min(1,k*2.5):k;
    if(!active) {
      const f=storm?old:bull;
      if(last===b && f && (storm?f.root.visible:f.rest)) {
        yaw=storm?f.root.rotation.y:f.rig.rotation.y;
        z=storm?f.root.position.z:f.rig.position.z;
        start.save(f.J);
      } else {
        fallback[dir>0?1:0].put();
        if(!storm) { B.plate0.scale.setScalar(1); B.plate1.scale.setScalar(1); }
        yaw=dir*.62; z=0; start.save(B);
      }
      active=b; hurt=bossHurt();
    }
    const x=b.x*.05;
    ready.put();
    old.root.visible=t<.71; wheel.root.visible=t>.185; giant.root.visible=false;
    old.root.position.set(x,0,z); wheel.root.position.set(x,0,0); wheel.root.rotation.set(0,0,0);
    old.flash.w=wheel.flash.w=b.flash>0?.5:0;
    old.hurt.value=wheel.hurt.value=hurt;
    // The treads take on the straw's brass before they sink into it.
    wheel.quiet.value.set(storm ? .84*ease(k,.39,.59) : 0,rimIndex-.5,99);
    behind(old.behind.value); wheel.behind.value.copy(old.behind.value);

    rim(wheel,t,dir,storm);
    wheel.root.updateMatrixWorld(true);
    world(W.eye,lens);
    if(old.root.visible) {
      start.put();
      cut(t>=.68?0:t>=.62?2:3);
      gather(old,t,dir,yaw,z,storm);
      // Keep the lens ahead of the mane while the neck concertinas.
      lens.z+=3.8*(1-ease(t,.31,.64));
      lens.y+=.46*arc(t,.18,.37,.56);
      const fit=ease(t,.12,.43), transfer=storm?ease(t,.43,.63):ease(t,.49,.695);
      if(storm) size(B.head,1-.94*ease(t,.395,.69));
      else {
        const dip=arc(t,.312,.503,.684), draw=ease(t,.355,.684);
        lens.z+=1.02*arc(t,.24,.425,.65)-.56*ease(t,.585,.695);
        lens.y-=1.4*dip;
        lens.x+=dir*.67*dip;
        B.head.rotation.x+=.55*dip;
        B.head.rotation.z+=dir*.26*arc(t,.29,.45,.61);
        B.jaw.rotation.x-=.16*dip;
        // Cancel the barrel compression at the neck. The cheeks draw
        // in as the face dives behind the hub, independently of the legs.
        size(B.head,(1-.57*draw)*(1-ease(t,.64,.705))/B.body.scale.x);
        B.head.scale.z*=1-.28*dip;
      }
      meet(old,lens,fit);
      if(!storm) horns(B,W,t,dir);
      world(B.eye,lens);
      size(W.head,transfer+.27*sin(PI*transfer));
      meet(wheel,lens,storm?1:1-ease(t,.585,.695));
      world(B.reinL,left).lerp(world(W.reinL,v),transfer);
      world(B.reinR,right).lerp(world(W.reinR,v),transfer);
    } else {
      world(W.reinL,left); world(W.reinR,right);
    }
    if(storm && k>.285) {
      tall.put();
      giant.hurt.value=wheel.hurt.value;
      giant.flash.w=0;
      const back=ease(k,.3,.49), d=wheel.behind.value;
      d.set(mix(d.x,1,back),d.y*(1-back));
      harvest(giant,wheel,k,x,dir,(p.x-b.x)*.05,lens,left,right);
    }
    wind(storm?k:0,x,dir);
    trim(storm && k>.67 ? 0 : 2);
    // On the plain the pins are numbered by cheek. On the stone
    // they are numbered left to right on the screen.
    const pin0=storm?b.pinL:b.pinR, pin1=storm?b.pinR:b.pinL;
    ribbon(straps[0],right,-1,(pin0??b.from)*.05,k,time,storm);
    ribbon(straps[1],left,1,(pin1??b.from)*.05,k,time,storm);
    light.position.copy(lens); light.position.z+=1.3; light.intensity=10;
    return true;
  };
}

export function frameChange(b,at) {
  if(b.mode==='break') {
    const t=1-b.t/4.4, close=ease(t,0,.32)*(1-ease(t,.64,1));
    at.cx=mix(at.cx,b.x*.05,.95*close);
    at.cy=mix(at.cy,3.55,close);
    at.dist=mix(at.dist,21,close);
    at.high=mix(at.high,1,close);
  }
  if(b.mode==='storm') {
    const t=1-b.t/4.6, close=arc(t,0,.24,.63), rise=ease(t,.32,.72);
    at.cx=mix(at.cx,b.x*.05,.87*close);
    at.cy=mix(at.cy,3.7,close)+rise*2.35;
    at.dist-=16*close;
  } else if(b.phase===3) at.cy+=stage.storm*2.35;
  return at;
}
