// The mill has rigid skinning. Move whole links, so the ink and the
// shadow use the very same hinges. Times are seconds on the rule clock.
import * as T from 'three';
import {KINDS} from './mat.js';
import {smooth, lerp, X} from './kit.js';

export function changes(crown,saw,spider,sawRopes,slings,span,key) {
  const c = crown.J, rack = c.teeth.position.clone();
  const pipes = Array.from({length:6}, (_, i) => c['pipe'+i]);
  const plates = [c.plateL, c.plateR];
  crown.rack = rack;
  const base = plates.map(p => p.position.clone());
  const tip = new T.Vector3(), up = new T.Vector3(0,1,0);

  function forge(f, b) {
    const J = f.J, t = b.mode === 'rise' ? TUNE.boss.rise-b.t : 4;
    crown.root.scale.setScalar(1);
    // Each new shutter slides up over its own old door. The rim of
    // the chimney stays above the roof until the middle stacks clear it.
    for (let i=0; i<2; i++) {
      const door = i ? J.doorR : J.doorL, plate = plates[i];
      const k = smooth(.32+i*.19, 1.05+i*.19, t);
      plate.position.copy(base[i]);
      plate.position.z -= (1-k)*.87;
      plate.scale.set(k, .32+.68*k, k);
      door.scale.setScalar(Math.max(.0001, 1-smooth(.5,.99,k)));
    }
    J.funnel.scale.y *= Math.max(.0001,1-smooth(1.05,1.74,t));
    for (let i=0; i<6; i++) {
      const p = pipes[i], start = .62 + .15*i;
      const k = smooth(start,start+.86,t);
      p.rotation.z *= smooth(start+.23,start+1.04,t);
      p.scale.set(k*(2-k),p.scale.y*k,k*(2-k));
    }
    if (c.fixed) c.fixed.scale.setScalar(smooth(.32,.91,t));
    const teeth = smooth(1.55,2.38,t);
    c.teeth.scale.set(teeth, teeth*(2-teeth), teeth);
    c.teeth.position.z = rack.z * (.58+.42*teeth);
    crown.root.visible = t>.32;
  }

  // Lead the cast with the shoulder during the roar. From the far
  // side this brings the second derrick round the back of the chimney.
  function wind(f,b) {
    if (b.phase!==2 || b.mode!=='roar' && b.mode!=='rise') return;
    const t = b.mode==='roar' ? -b.t : TUNE.boss.rise-b.t;
    const k = smooth(-1.06,0,t), j = f.J;
    j.slewR.rotation.y = lerp(j.slewR.rotation.y,lerp(-1.17,.22,smooth(-1,1,b.aim)),k);
    j.jibR.rotation.x = lerp(j.jibR.rotation.x,.43,k);
    if (b.mode==='rise') return;
    j.tipR.getWorldPosition(tip);
    const jaw = f.free.root.position, line = f.ropes[1];
    jaw.lerp(tip,k);
    jaw.y -= 3.2*k;
    line.position.copy(jaw);
    tip.sub(jaw);
    line.scale.y = tip.length();
    line.quaternion.setFromUnitVectors(up,tip.normalize());
  }
  function cast(f, b, now) {
    if (b.mode !== 'rise') return;
    const t = TUNE.boss.rise-b.t, free = f.free;
    const k = smooth(0,.52,t);

    free.root.rotation.z = .1*Math.sin(now*1.3)*(1-k);
    free.J.clawL.rotation.z = lerp(f.grip*f.life.grip,free.J.clawL.rotation.z,k);
    free.J.clawR.rotation.z = -free.J.clawL.rotation.z;
  }

  const {sin,PI,max} = Math;
  const j = spider.J, root = spider.root;
  const axis = new T.Vector3(0,0,1), a = new T.Vector3(), d = new T.Vector3();
  const turn = new T.Quaternion();
  const legs = Array.from({length:8},(_,i) => {
    const thigh = j['leg'+i];
    return {thigh, knee:j['knee'+i], foot:j['foot'+i], origin:thigh.position.clone()};
  });
  const jam = {mode:'stuck',flash:0,doors:1,jammed:true};
  function struck(b) {
    jam.t=b.jam; jam.aim=b.aim; jam.saw=b.saw; jam.x=b.x;
    return jam;
  }

  // Save just the channels overlaid on the ordinary rigs. Undo before
  // poseCrane runs, including the first frame after a restart or seek.
  const undo = Array.from({length:72},()=>({p:new T.Vector3(),q:new T.Quaternion(),s:new T.Vector3()}));
  let count=0, releasing=false;
  function save(node) {
    const u=undo[count++];
    u.node=node; u.p.copy(node.position); u.q.copy(node.quaternion); u.s.copy(node.scale);
    return node;
  }
  function reset() {
    while (count) {
      const u=undo[--count], n=u.node;
      n.position.copy(u.p); n.quaternion.copy(u.q); n.scale.copy(u.s);
    }
    if (releasing) {
      root.visible=slings[0].visible=slings[1].visible=false;
      key.intensity=0; releasing=false;
    }
  }

  // Legs are made upside down. In this frame an odd leg is on the
  // left. Bend the return links back against the thighs for the roll,
  // then give the joints to the ordinary planted-foot solver.
  function unfold(t) {
    for (let i=0;i<8;i++) {
      const front=i>=6, side=i%2 ? 1 : -1;
      const {thigh,knee,foot,origin}=legs[i];
      const start=front ? .98 : i<4 ? .8+i*.072 : 1.15;
      const open=smooth(start,start+.69,t);
      if (open===1) continue;
      const tuck=smooth(-.04,.62,t);
      const bend=front ? -.31+.87*tuck : i<4 ? -1.34+1.56*tuck : -.68+1.01*tuck;
      const shin=front ? -2.85+1.96*tuck : i<4 ? 1.45-.1*tuck : -.94;
      const ankle=front ? -PI*(1-tuck) : 0;
      const size=front ? .96-.34*tuck : i<4 ? .67-.12*tuck : .61-.12*tuck;
      save(thigh); save(knee); save(foot);
      thigh.quaternion.slerp(turn.setFromAxisAngle(axis,side*bend),1-open);
      knee.quaternion.slerp(turn.setFromAxisAngle(axis,side*(shin-bend)),1-open);
      foot.quaternion.slerp(turn.setFromAxisAngle(axis,side*(ankle-shin)),1-open);
      thigh.scale.setScalar(lerp(size,thigh.scale.x,open));
      foot.scale.setScalar(lerp(1.05,foot.scale.x,open));
      if (i<4) {
        const rise=smooth(-.29,.62,t);
        thigh.position.set(side*(i<2 ? .77 : 1.68),-2.25,-.61).lerp(origin,rise);
      }
      if (t<=0) {
        const delay=side>0 ? 0 : .12;
        const grow=front ? smooth(-1.26+delay,-.55+delay,t)
          : i<4 ? smooth(-1.06+i*.095,-.37+i*.095,t) : smooth(-.86+delay,-.14+delay,t);
        thigh.scale.multiplyScalar(grow);
        if (front) {
          const wrist=smooth(-.94+delay,-.33+delay,t);
          knee.scale.setScalar(.05+.95*wrist);
          foot.scale.multiplyScalar(smooth(-.85+delay,-.33+delay,t));
        }
      }
      if (front) {
        const gape=lerp(.31,-j['bladeA'+i].rotation.z,smooth(0,.7,t));
        save(j['bladeA'+i]).rotation.z=-gape;
        save(j['bladeB'+i]).rotation.z=gape;
      }
    }
  }

  // Aim the old pulley at the elbow of the corresponding new claw.
  // Its rope becomes the lower link, with the old pincers riding
  // right up to the new wrist before they close inside its socket.
  const boomL = new T.Vector3(-1.9,3.4,8.5).normalize();
  const boomR = new T.Vector3(0,2.9,7.5).normalize();
  function arm(f,b,t,left) {
    const J=f.J, boom=save(left ? J.jibL : J.jibR);
    const hand=left ? f.big : f.free, jaw=save(hand.root);
    const side=left ? b.aim : -b.aim, leg=legs[side<0 ? 7 : 6];
    const u=t-(left ? 0 : .12);
    const fold=smooth(.24,1.22,u), nest=smooth(.98,1.52,u);
    if (!left) {
      save(J.slewR).quaternion.slerp(turn.identity(),fold);
      J.slewR.position.lerp(a.set(-1.9,3.4,0),fold);
    }
    leg.knee.getWorldPosition(a);
    boom.parent.worldToLocal(a).sub(boom.position);
    const length=a.length();
    turn.setFromUnitVectors(left ? boomL : boomR,a.normalize());
    boom.quaternion.slerp(turn,fold);
    boom.scale.lerp(d.setScalar(length/(left ? 9.35 : 8.04)),fold).multiplyScalar(1-nest);
    const pulley=left ? J.tipL : J.tipR;
    pulley.getWorldPosition(tip);
    if (!left) jaw.position.y+=2.74*smooth(.04,.53,t);
    const wind=smooth(.27,1.43,u);
    leg.foot.getWorldPosition(a);
    jaw.position.lerp(a,wind);
    jaw.position.y+=2.1*sin(PI*wind);
    jaw.scale.setScalar(1-smooth(1.18,1.64,u));
    const grip=save(hand.J.clawL);
    grip.rotation.z=lerp(grip.rotation.z,.68,smooth(.09,.43,u))-.4*nest;
    save(hand.J.clawR).rotation.z=-grip.rotation.z;
    if (left) {
      const line=f.ropes[0];
      line.position.copy(jaw.position);
      d.subVectors(tip,jaw.position);
      line.scale.set(1-nest,d.length(),1-nest);
      line.quaternion.setFromUnitVectors(up,d.normalize());
      line.visible=nest<1;
    } else {
      for (let i=0;i<2;i++) {
        const rope=sawRopes[i];
        rope.visible=nest<1;
        span(rope,jaw.position,tip); rope.position.x+=(i ? .21 : -.21)*(1-nest);
        rope.scale.x=rope.scale.z=1-nest;
      }
    }
    jaw.visible=jaw.scale.x>0;
  }

  function release(f,b,now) {
    releasing=true;
    const t=TUNE.boss.unbolt-b.t, J=f.J, x=X(b.x);
    const strain=smooth(.05,.4,t)*(1-smooth(.4,.96,t));
    const face=smooth(.16,1.19,t), shell=smooth(.69,1.57,t);
    const grin=smooth(.82,1.62,t), press=smooth(1.46,1.85,t);
    save(J.house).quaternion.slerp(turn.setFromAxisAngle(up,-PI/2),face);
    J.house.position.y=lerp(J.house.position.y,6,face)-.4*strain;
    J.house.rotateX(-b.aim*.17*strain);
    // The drum and the furnace have independent pivots. Push the drum
    // inside the new casing while drawing out the lip of the fire.
    if (J.house_mesh) save(J.house_mesh).scale.set(1-.51*shell,1-.58*shell,1-.46*shell);
    save(J.fire).scale.multiply(d.set(1+.25*grin,1-.62*grin,1).multiplyScalar(1-smooth(1.16,1.65,t)));
    J.fire.position.y-=.91*grin;
    for (let i=0;i<2;i++) {
      const p=save(plates[i]);
      p.rotation.y=(i ? -1 : 1)*(2.36+.56*shell);
      p.position.x*=1+.76*shell;
      p.scale.multiplyScalar(1-grin);
    }
    for (let i=0;i<6;i++) {
      const p=save(pipes[i]), u=t-.054*i, fold=smooth(.29,1.11,u);
      const k=1-smooth(.92,1.43,u);
      p.rotation.z=lerp(p.rotation.z,(i<3 ? 1 : -1)*(1.55-.13*Math.abs(i-2.5)),fold);
      p.position.y-=1.12*fold;
      p.scale.multiplyScalar(k);
    }
    save(c.teeth).scale.multiplyScalar(1-shell);
    save(crown.root).scale.setScalar(1-press);

    // Both discarded loads fall under the water, independently of
    // where the saw was caught. Do not recall it to the house first.
    const heave=smooth(.04,.53,t);
    const fall=max(0,t-.54);
    saw.root.position.y+=2.74*heave;
    saw.root.position.y-=28*fall*fall;
    saw.root.rotation.z+=.34*b.aim*fall*fall;
    saw.root.visible=saw.root.position.y>-3;
    const drop=max(0,t-.3);
    f.timber.position.y-=17*drop*drop;
    f.timber.rotation.z+=b.aim*.43*drop*drop;
    f.timber.visible=f.timber.position.y>-2;

    root.visible=t>.48;
    root.position.set(x,8.9-.4*strain,-.3);
    root.rotation.set(0,0,PI,'YXZ');
    if (j.fixed) save(j.fixed).scale.setScalar(smooth(.48,1.46,t));
    save(j.doorL).rotation.y=.12+.94*(1-grin);
    save(j.doorR).rotation.y=-j.doorL.rotation.y;
    j.doorL.scale.setScalar(grin); j.doorR.scale.setScalar(grin);
    save(j.fire).scale.set(grin,(.25+.06*sin(now*21))*grin,grin);
    j.fire.rotation.z=.12*sin(now*7)+PI*.5*(Math.sign(b.aim)||1)*grin;
    unfold(t-TUNE.boss.unbolt);
    arm(f,b,t,true); arm(f,b,t,false);
    J.house.scale.setScalar(max(.0001,1-press));
    J.fire.getWorldPosition(a);
    j.fire.getWorldPosition(d);
    f.glow.position.copy(a).lerp(d,grin);
    f.glow.scale.multiplyScalar(1+.67*strain+.48*sin(PI*grin)-grin);
    key.position.set(d.x,d.y-.4,d.z+3.4);
    key.intensity=18*grin;
    for (let i=0;i<2;i++) {
      const s=i ? 1 : -1, line=slings[i];
      const pull=smooth(1.07,1.79,t);
      line.visible=pull>0;
      a.set(x-s*1.17,6+24*(1-pull),.83);
      d.set(x+s*3,32,-5);
      span(line,a,d);
    }
  }
  function suspend(up,beams) {
    for (let i=0;i<2;i++) {
      const s=i ? 1 : -1, line=slings[i];
      line.visible=up>0 && beams<1 && root.visible;
      if (!line.visible) continue;
      root.localToWorld(a.set(s*1.17,2.9,1.13));
      d.set(root.position.x+s*3,32,-5);
      span(line,a.lerp(d,smooth(.52,1,beams)),d);
    }
  }
  return {forge,cast,wind,struck,release,unfold,reset,suspend};
}

// Turn the gathered body on the slings. Keep the rig relative to the
// moving boiler until the upper feet reach their fixed rail contacts.
export function climb(pose,b,t) {
  const o=pose.body, was=X(b.wasX-b.x), side=b.turnOver||Math.sign(was)||1;
  const roll=smooth(.07,1.31,t), cross=smooth(0,2.52,t);
  const dock=smooth(1.58,2.83,t), pull=smooth(0,.79,t);
  const recoil=smooth(1.13,1.54,t)*(1-smooth(1.54,2.22,t));
  o.x=was*(1-cross)+o.x*dock;
  o.y=lerp(8.9+2.01*pull-1.11*recoil,o.y,dock);
  o.z=lerp(-.3,o.z,cross);
  o.rz=side*(-Math.PI*(1-roll)+.27*recoil)+o.rz*dock;
  o.ry*=dock;
  o.rx=lerp(.28*Math.sin(Math.PI*roll)-.24*recoil,o.rx,dock);
  for (let i=0;i<4;i++) {
    const g=pose.grips[i], s=i%2 ? 1 : -1;
    g.x=s*(i<2 ? 6.6 : 10.6)+was*(1-cross);
    g.y=lerp(12,15.05,smooth(1.16+i*.06,1.89+i*.06,t));
  }
  for (let i=0;i<2;i++) {
    pose.claws[i].x+=was*(1-cross);
    pose.brace[i].x+=was*(1-cross);
  }
}

// Make room for the lodged blade, then follow the boiler rather than
// jumping to the new origin (the middle of Sella's raft).
export function frame(at,b,eye) {
  if (b.phase!==3) return at;
  if (b.mode==='roar' && b.saw) {
    const t=TUNE.boss.unbolt-b.t;
    const k=smooth(0,.57,t)*(1-smooth(.94,1.83,t));
    at.cx=lerp(at.cx,X(b.x)*.58+X(b.saw.x)*.42,k*.72);
    at.dist+=4.5*k;
  } else if (b.mode==='fallen' && b.crumble>0 && !gate?.open) {
    const t=TUNE.boss.fall-b.crumble;
    const k=smooth(.52,2.4,t)*(1-smooth(3.39,4.65,t));
    at.cx=lerp(at.cx,X(b.x)+1.55,k*.83);
    at.cy=lerp(at.cy,5.63,k);
    at.dist-=5.6*k;
  } else if (b.mode==='hoist') {
    const t=TUNE.boss.hoist-b.t;
    const k=smooth(0,.83,t)*(1-smooth(1.71,2.95,t));
    const x=lerp(X(b.wasX),X(b.x),smooth(.05,1.91,t));
    at.cx=lerp(at.cx,x*.8+eye.px*.2,k);
    at.cy=lerp(at.cy,7.77,k);
    at.dist+=5.8*k;
  }
  return at;
}

// No separate LOD in this mill. At load put the triangles that survive
// longest first. A shorter draw range then removes both skin and ink.
export function sortCrane(model) {
  const part = model.joints.map(j => {
    while (j) {
      if (/^(jibL|slewR)$/.test(j.name)) return 2;
      if (j.name==='house') return 1;
      j = model.joints.find(p=>p.name===j.parent);
    }
    return 0;
  });
  const g=model.solid[0], indices=g.index.array, copy=indices.slice();
  let end=0;
  for (let rank=0; rank<3; rank++) {
    for (let i=0; i<copy.length; i+=3) {
      if (part[g.attributes._kj.getY(copy[i])]!==rank) continue;
      indices[end++]=copy[i]; indices[end++]=copy[i+1]; indices[end++]=copy[i+2];
    }
    if (!rank) g.userData.truck=end;
    if (rank===1) g.userData.boiler=end;
  }
}
export function trim(f,b) {
  const g=f.mesh.geometry;
  const t=b.phase!==3 ? 0 : b.claw ? 2 : TUNE.boss.unbolt-b.t;
  g.setDrawRange(0,t>=1.85 ? g.userData.truck : t>=1.64 ? g.userData.boiler : Infinity);
}

// The saw entrance has no player targets. Bake its original spring score
// at load, including the integral for the blade. Sampling also seeds the
// idle springs with the right velocity after a seek or a missed frame.
export function bakeRise(score,rates,keys,step) {
  const count=Math.round(3.4/step), stride=2*keys.length+1;
  const samples=new Float32Array((count+1)*stride), goal={};
  for (let i=0;i<=count;i++) {
    const t=i*step, row=i*stride;
    score(goal,'rise',t,t,0,10);
    for (let j=0;j<keys.length;j++) {
      const k=keys[j], col=row+1+2*j, rate=rates[k];
      const p=i ? samples[col-stride] : goal[k];
      let v=i ? samples[col-stride+1] : 0;
      const drag=k==='arm'||k==='spread' ? 1.15 : 1.52;
      v+=step*rate*(rate*(goal[k]-p)-drag*v);
      samples[col]=p+v*step;
      samples[col+1]=v;
      if (k==='speed' && i) samples[row]=samples[row-stride]+samples[col]*step;
    }
  }
  return (life,t,dir)=>{
    const u=Math.max(0,Math.min(count,t/step)), i=Math.min(count-1,Math.floor(u));
    const a=i*stride, b=a+stride, k=u-i;
    life.spin=-dir*lerp(samples[a],samples[b],k);
    life.rest=0;
    for (let j=0;j<keys.length;j++) {
      const c=1+2*j;
      life.pose[keys[j]]=lerp(samples[a+c],samples[b+c],k);
      life.v[keys[j]]=lerp(samples[a+c+1],samples[b+c+1],k);
    }
  };
}

// Behind the last pines (-74), in front of the mill's distant 3D wall.
// The near and far projections of the same photograph fill the same
// angle. Only one draws at a time, even while the rails come down.
export function ascent(scene,far,curtain) {
  const approach = far.clone();
  approach.material = far.material.clone();
  approach.material.transparent = true;
  approach.material.depthWrite = false;
  scene.add(approach);
  const offset = new T.Vector3(), height = far.scale.y;
  const mist = curtain.material.uniforms;
  mist.rise = {value:0};

  return (camera,b,up,high) => {
    const rising = (b.mode==='hoist' || b.mode==='fallen') && !!far.material.map;
    const k = rising ? 1-(1-smooth(.11,.37,up))**2 : 0;
    approach.visible = k>0 && k<1;
    approach.material.opacity = k;
    far.visible = high || k===1;
    if (approach.visible || far.visible) {
      const wall = approach.visible ? approach : far;
      const scale = high ? 1 : .25;
      const slide = rising ? .137*(1-smooth(.06,.68,up)) : -.38*.55*(1-up);
      wall.scale.set(height*16/9*scale,height*scale,1);
      wall.quaternion.copy(camera.quaternion);
      offset.set((X(b.x)-camera.position.x)*3,640*slide-(camera.position.y-10.3)*3,-640);
      wall.position.copy(camera.position).addScaledVector(offset.applyQuaternion(camera.quaternion),scale);
    }
    mist.rise.value = rising ? up : 0;
    if (rising) {
      mist.k.value = smooth(.22,.29,up)*(1-smooth(.36,.62,up));
      curtain.visible = mist.k.value>0;
    }
    // Accelerate the far shore past the foot of the frame before the
    // land group is retired. Reverse the same path on the way home.
    return rising ? 49*smooth(.22,.49,up) : 0;
  };
}

// A few banks of lake mist drifting up at different speeds. Their
// crests break over one another but never close up over the pines.
export const lakeMist = `
uniform float rise;
float bank(float y,float width) {
  return 1.-smoothstep(0.,width,abs(y));
}
vec4 banks(vec2 uv,float strength) {
  vec2 p=(uv-.5)*vec2(4.4,3.);
  float a=sin(3.2*p.x+rise*4.), b=sin(5.1*p.x-rise*6.);
  float y=p.y+.14;
  float low=bank(y+.54-rise*.85+.026*a+.016*b,.095);
  float mid=bank(y+.59-rise*1.54-.031*a+.014*b,.078);
  float high=bank(y+.64-rise*2.22+.04*b,.11);
  float fog=.26*low+.19*mid+.13*high;
  return vec4(mix(vec3(.32,.33,.56),vec3(.17,.24,.53),smoothstep(.2,.48,rise)),strength*fog);
}`;

// Give the welded parts of each fixed casting their own rigid hinges.
// Do this before figure() binds the skeleton. At rest all these bones
// are identities, including the ones shared by the ink and the shadow.
export function castings(model,house) {
  if(model.joints.some(j=>j.name===(house?'sole':'case'))) return;
  const geo=model.solid[0], {position:p,skinIndex:skin,_kj:kind}=geo.attributes;
  const joints=model.joints, ids=new Map(), seen=new Map(), parent=new Int32Array(p.count).fill(-1);
  const lamp=KINDS.findIndex(k=>k[0]==='lamp');
  const fixed=joints.findIndex(j=>j.name==='fixed');
  const find=i=>parent[i]===i ? i : parent[i]=find(parent[i]);
  for(let i=0;i<p.count;i++) {
    if(skin.getX(i)!==fixed) continue;
    const key=p.getX(i)+','+p.getY(i)+','+p.getZ(i);
    parent[i]=seen.get(key)??i;
    seen.set(key,i);
  }
  const ix=geo.index.array;
  for(let i=0;i<ix.length;i+=3) {
    if(parent[ix[i]]<0) continue;
    const a=find(ix[i]);
    parent[find(ix[i+1])]=a;
    parent[find(ix[i+2])]=a;
  }
  const pieces=new Map(), v=new T.Vector3();
  for(let i=0;i<p.count;i++) if(parent[i]>=0) {
    const id=find(i);
    if(!pieces.has(id)) pieces.set(id,new T.Box3());
    pieces.get(id).expandByPoint(v.fromBufferAttribute(p,i));
  }
  function hinge(id,box) {
    const {x,y,z}=box.getCenter(v), h=box.max.y-box.min.y;
    if(!house) {
      if(y<-2.85) return 'winch';
      if(y>1.92 && h<1.6) return 'cap';
      if(kind.getX(id)===13 && y<-1) return 'grin';
      if(y<-2.24 && h<1) return 'rim';
      return 'case';
    }
    const side=x<0?'L':'R';
    if(y>7.9) return 'wheel';
    if(y>6.75) return 'gable'+side;
    if(y>5.85) return 'crown';
    if(y<.55) return 'sole';
    if(h<.9 && y>3.32 && y<3.86) return 'belt';
    if(kind.getX(id)===13 || kind.getX(id)===lamp) return 'heat'+side;
    return 'post'+side+(z<0?'Back':'Front');
  }
  for(const [id,box] of pieces) {
    const name=hinge(id,box);
    if(!ids.has(name)) {
      ids.set(name,joints.length);
      joints.push({name,parent:'base',at:[0,0,0],world:[0,0,0]});
    }
    pieces.set(id,ids.get(name));
  }
  for(let i=0;i<p.count;i++) if(parent[i]>=0) {
    const index=pieces.get(find(i));
    skin.setX(i,index); kind.setY(i,index);
  }
}

// Map a bind-space centre to its moving partner.
function fit(b,x,y,z,X,Y,Z,w,h,d) {
  if(!b) return;
  b.position.set(X-x*w,Y-y*h,Z-z*d);
  b.scale.set(Math.max(.0001,w),Math.max(.0001,h),Math.max(.0001,d));
}
export function makeExit(scene,house,halo,spider,key,aim,rest) {
  const J=spider.J, H=house.J;
  house.root.visible=false;
  house.halo=halo('#ffd08a',7);
  house.halo.position.set(-1.6,2.2,0);
  house.root.add(house.halo); scene.add(house.root);
  const bars=Array.from({length:6},(_,i)=>H['gate'+i]);
  const barAt=bars.map(j=>j.position.clone());
  const sides=['L','R'].map(s=>({
    gable:H['gable'+s],heat:H['heat'+s],posts:[H['post'+s+'Back'],H['post'+s+'Front']]
  }));
  const hand=()=>({x:0,y:0,z:0,turn:0,open:0});
  const m={body:{},claws:[hand(),hand()],brace:[hand(),hand()],grips:Array.from({length:4},hand),fold:new Float32Array(8),limp:0};
  const legs=Array.from({length:8},(_,i)=>({
    thigh:J['leg'+i],knee:J['knee'+i],foot:J['foot'+i],
    a:rest['knee'+i],b:rest['foot'+i],start:J['leg'+i].position.clone()
  }));
  const restore=[J.case,J.cap,J.rim,J.winch,J.grin,J.doorL,J.doorR,J.fire].filter(Boolean).map(n=>({n,p:n.position.clone()}));
  // The winches, casing and lower legs are swallowed before the last
  // hooks. Retire their triangles together with their ink and shadow.
  const geo=spider.mesh.geometry, ix=geo.index.array, copy=ix.slice();
  const part=spider.joints.map(j=>{
    // The exported mesh is a child of its named pivot.
    const name=j.name.endsWith('_mesh') ? j.parent : j.name;
    return /^(leg[0-3]|knee[0-3]|foot[0-3]|grin|cap)$/.test(name) ? 0
      : /^(winch|fire|rim)$/.test(name) ? 2 : 1;
  });
  const ends=[];
  let end=0;
  for(let rank=0;rank<3;rank++) {
    for(let i=0;i<copy.length;i+=3) if(part[geo.attributes.skinIndex.getX(copy[i])]===rank) {
      ix[end++]=copy[i]; ix[end++]=copy[i+1]; ix[end++]=copy[i+2];
    }
    ends.push(end);
  }
  const q=new T.Quaternion(), dir=new T.Vector3(), a=new T.Vector3(), b1=new T.Vector3();
  let active=false, t=0;
  function reset() {
    if(!active) return;
    for(const {n,p} of restore) { n.position.copy(p); n.scale.setScalar(1); }
    for(const l of legs) {
      l.thigh.position.copy(l.start);
      l.thigh.scale.setScalar(1); l.knee.scale.setScalar(1); l.foot.scale.setScalar(1);
    }
    geo.setDrawRange(0,Infinity);
    active=false;
  }
  function lower(b,start) {
    active=true;
    t=gate.open ? TUNE.boss.fall : TUNE.boss.fall-b.crumble;
    const o=m.body, u=start.body, settle=smooth(0,.84,t), slide=smooth(.74,3.54,t);
    const bow=smooth(.06,.63,t)*(1-smooth(.63,1.34,t));
    const land=smooth(3.43,3.68,t)*(1-smooth(3.68,3.98,t));
    o.x=lerp(u.x,2.3+X(gate.x-b.x),slide);
    o.y=lerp(u.y,8.85,settle)-1.04*bow-5.3*slide-.21*land;
    o.z=lerp(u.z,0,slide);
    o.rx=u.rx*(1-settle)+.28*bow;
    o.ry=u.ry*(1-settle)-.18*Math.sin(Math.PI*slide);
    o.rz=u.rz*(1-settle)-.085*bow;
    m.fire=lerp(start.fire,1,settle)*(1-smooth(.38,2.42,t));
    m.deck=start.deck*(1-settle);
    m.gone=t>=3.88;
    geo.setDrawRange(0,t>=3.65 ? ends[0] : t>=3.18 ? ends[1] : ends[2]);
    for(let i=0;i<4;i++) {
      const g=m.grips[i], s=i%2?1:-1, take=smooth(.22+i*.056,.93+i*.056,t);
      g.y=lerp(15.05,i<2?13.5:10.45,take);
      g.x=lerp(start.grips[i].x,s*(i<2?9.86:11.88),take);
      g.z=lerp(i<2?-6.2:-5.2,i<2?-2.65:3.11,take);
    }
    for(let i=0;i<2;i++) {
      const s=i?1:-1, pull=smooth(.38+i*.14,1.73+i*.14,t);
      const c=m.claws[i], d=start.claws[i], f=m.brace[i], e=start.brace[i];
      c.x=lerp(d.x,s*5.2,pull); c.y=lerp(d.y,.12,pull);
      c.turn=lerp(d.turn,-s*.2,pull); c.open=lerp(d.open,.04,pull); c.z=d.z;
      f.x=lerp(e.x,s*6.4,pull); f.y=lerp(e.y,.6,pull); f.turn=e.turn*(1-pull);
    }
    return m;
  }
  // Joint rotations are solved in the same frame as the planted feet.
  // Telescope each link separately as it doubles back into a post.
  const startPos=new T.Vector3(), shoulder=new T.Vector3(), elbow=new T.Vector3(), wrist=new T.Vector3();
  function fold(i,upper,lower,knee,link) {
    const l=legs[i], s=i%2?1:-1, roof=i<4, front=i>=6;
    const at=(i<2 ? 1.53 : roof ? 2.15 : front ? 1.4 : 1.06)+(s>0 ? .16 : 0);
    const k=smooth(at,at+(roof?1.19:1.39),t);
    if(!k) return;
    const z=roof?(i<2?-.58:.58):front?1.93:-1.93;
    const x=s*1.9, root=spider.root, o=m.body;
    const lock=roof ? (i<2?3.04:3.37) : front?3.06:2.99;
    const sink=smooth(lock,Math.min(3.86,lock+.59),t);
    startPos.copy(l.start).applyQuaternion(root.quaternion);
    l.thigh.position.copy(l.start).lerp(dir.set(x,roof?2.75:2.55,z),k);
    shoulder.copy(l.thigh.position).applyQuaternion(root.quaternion);
    // Interpolate points, not angles across the pole of a fully
    // extended elbow. The left and right wrists take mirrored arcs.
    elbow.copy(startPos).add(knee);
    wrist.copy(elbow).add(link);
    const arc=Math.sin(Math.PI*k);
    if(roof) {
      elbow.lerp(dir.set(s*.73,4.68,z),k);
      elbow.x+=s*1.52*arc;
      wrist.lerp(dir.set(-s*.88,4.49,z),k);
      wrist.y+=(i<2 ? 1.38 : 2.05)*arc;
    } else {
      elbow.lerp(dir.set(x,3.2-o.y,z),k);
      elbow.x+=s*1.36*arc;
      wrist.lerp(dir.set(x,(front?.45:.19)-o.y,z),k);
    }
    a.subVectors(elbow,shoulder); b1.subVectors(wrist,elbow);
    aim(upper,l.a,a); aim(lower,l.b,b1);
    const len=Math.max(.001,a.length()/Math.hypot(...l.a));
    l.thigh.scale.setScalar(len*(1-.9999*sink));
    l.knee.scale.setScalar(Math.max(.001,b1.length()/Math.hypot(...l.b))/len);
    l.foot.scale.lerp(dir.setScalar(front?.3:.61),k);
    l.thigh.quaternion.copy(root.quaternion).invert().multiply(upper);
    l.knee.quaternion.copy(upper).invert().multiply(lower);
    l.foot.quaternion.slerp(q.copy(lower).invert(),k);
  }
  function boiler() {
    const shell=1-smooth(2.28,3.6,t), bottom=1-smooth(1.38,2.86,t);
    const rim=1-smooth(2.29,3.18,t), top=1-smooth(2.77,3.76,t);
    const mouth=1-smooth(2.89,3.82,t), spread=smooth(1.43,3.05,t);
    fit(J.case,0,0,0,0,0,0,shell,shell,shell);
    fit(J.winch,0,-3.6,.6,0,-2.65-.95*bottom,.6*bottom,bottom,bottom,bottom);
    fit(J.rim,0,-2.45,0,0,-3.27+.82*rim,0,rim,rim,rim);
    fit(J.cap,0,2.38,0,0,3.04-.66*top,0,top,top,top);
    fit(J.grin,0,-1.86,2.2,-.54*(1-mouth),-1.86-.48*(1-mouth),2.2+.1*spread-2.3*(1-mouth),mouth*(1+.02*spread),mouth*(1+.9*spread),mouth);
    J.doorL.position.fromArray(rest.doorL).multiplyScalar(shell);
    J.doorR.position.fromArray(rest.doorR).multiplyScalar(shell);
    J.doorL.scale.setScalar(Math.max(.0001,shell)); J.doorR.scale.copy(J.doorL.scale);
    J.fire.scale.multiplyScalar(Math.max(.0001,1-smooth(1.44,2.38,t)));
    key.intensity*=mouth;
  }
  function show(b,g,seen) {
    const ended=g && g.open;
    const time=ended ? TUNE.boss.fall : TUNE.boss.fall-b.crumble;
    house.root.visible=!!seen && time>1.44;
    if(!house.root.visible) return;
    const o=m.body, ready=ended || time>=3.98;
    if(ready) house.root.position.set(X(g.x)+2.3,0,0);
    else house.root.position.set(X(b.x)+o.x,o.y-3.55,o.z);
    const sole=smooth(1.44,2.58,time), belt=smooth(1.88,2.83,time);
    const crown=smooth(2.06,3.27,time), wheel=smooth(2.53,3.63,time);
    fit(H.sole,0,.26,0,0,1.11-.85*sole,0,sole,sole,sole);
    fit(H.belt,0,3.6,0,0,3.6,0,belt,belt,belt);
    fit(H.crown,0,6.32,0,0,5.86+.46*crown,0,crown,crown,crown);
    fit(H.wheel,0,8.24,0,0,6+2.24*wheel,0,wheel,wheel,wheel);
    for(let i=0;i<2;i++) {
      const side=sides[i], late=i*.18;
      const r=smooth(2.41+late,3.52+late,time);
      fit(side.gable,0,6.35,0,0,6.35,0,r,r,r);
      for(let j=0;j<2;j++) {
        const k=smooth(1.69+late+j*.29,2.97+late+j*.29,time);
        const w=.41+.59*k;
        fit(side.posts[j],0,3.2,0,0,3.2,0,w,k,w);
      }
      // Unroll the light upwards from the sill, inside the wall.
      const heat=smooth(3.12+late,3.83+late,time), w=smooth(2.86,3.43,time);
      fit(side.heat,0,.16,0,0,.16,0,w,heat,w);
    }
    house.open=smooth(3.91,4.64,time);
    for(let i=0;i<6;i++) {
      const j=bars[i], k=smooth(2.55+.065*i,3.45+.065*i,time);
      const down=smooth(0,1,house.open*1.25-i*.04);
      j.position.copy(barAt[i]).multiplyScalar(k);
      j.position.y=1.69*(1-k)-3.42*down;
      j.scale.setScalar(Math.max(.0001,k)); j.visible=k>0 && down<.98;
    }
    house.halo.visible=house.open>.05; house.halo.scale.setScalar(7*house.open);
  }
  return {house,lower,show,reset,fold,boiler};
}
