// The mill has rigid skinning. Move whole links, so the ink and the
// shadow use the very same hinges. Times are seconds on the rule clock.
import * as T from 'three';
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
    const rising = b.mode==='hoist' && !!far.material.map;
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
    // land group is retired. The truck and the return trip keep their
    // original clock.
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
