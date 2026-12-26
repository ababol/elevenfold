// Both griffins have the same sockets, even at the twelve fingers of
// each wing. Give each skin a hinge *below* its socket so pressing one
// piece never scales the rest of the chain. Ink and depth use it too.
import * as T from 'three';
import {solid} from './mat.js';
import {X, Y, smooth, lerp} from './kit.js';

const pulse = (t,a,b,c) => smooth(a,b,t) * smooth(c,b,t);
const idle = {mode:'high', length:3, t:3, phase:2, headY:2.8, face:-1, side:1};
const fan = new T.Quaternion(), angles = new T.Euler();
const open = (joint, k, x, y, z) => joint.quaternion.slerp(fan.setFromEuler(angles.set(x,y,z,'XZY')),k);

// Seconds from the strike. A long quill closes from tip to wrist,
// the row of shorter coverts follows. Finish on the hooked lower bill.
function cue(name) {
  const lag = name.includes('R') ? .09 : 0, i = +name.slice(-1);
  if (name.startsWith('tail')) return 1.53-.145*i;
  if (name.startsWith('prim')) return 1.31+i*.107+lag;
  if (name.startsWith('sec')) return 1.96+i*.073+lag;
  if (name.startsWith('wing')) return 2.48-i*.112+lag;
  if (name.startsWith('hind')) return 1.62+i*.083+lag;
  if (name.startsWith('fore')) return 2.25+i*.087+lag;
  if (name.startsWith('crest')) return 2.91+lag;
  return {body:1.88,chest:2.33,neck1:2.56,neck2:2.76,head:3.08,jaw:3.24}[name] || 2;
}

function prepare(f, paper) {
  const mesh=f.mesh, g=mesh.geometry, {position, _kj}=g.attributes;
  const bones=mesh.skeleton.bones;
  const row=f.joints.map(({name,world},i)=>{
    const joint=bones[i], hinge=new T.Bone();
    joint.add(hinge); bones[i]=hinge;
    return {name,joint,hinge,time:cue(name), feather:/^(prim|sec)/.test(name),
      sign:name.includes('R')?-1:1, pivot:new T.Vector3().fromArray(world),
      p:joint.position.clone(),q:joint.quaternion.clone(),s:joint.scale.clone(),indices:[]};
  });
  // Group the triangles once so neither the discarded skin nor folded
  // ink hulls are sent down the pipe. Both files have just one LOD.
  const index=g.index.array, score=new Float32Array(position.count);
  for(let i=0;i<index.length;i+=3) row[_kj.getY(index[i])].indices.push(index[i],index[i+1],index[i+2]);
  for(let i=0;i<score.length;i++){
    const a=row[_kj.getY(i)], z=position.getZ(i)-a.pivot.z, y=position.getY(i)-a.pivot.y;
    score[i]=a.time+(a.feather ? .084 : .132)*z+.065*y;
  }
  g.setAttribute('_press',new T.BufferAttribute(score,1));
  let end=0;
  row.sort((a,b)=>a.time-b.time);
  for(const a of row){
    index.set(a.indices,end); end+=a.indices.length; a.end=end; a.indices=null;
    a.pivot.set(0,0,0);
    if(a.name==='chest') a.pivot.z=.61;
    if(a.name==='head') a.pivot.z=.35;
    if(a.name==='body') a.pivot.z=-.29;
  }
  g.index.needsUpdate=true;
  const clock={value:new T.Vector2()}, mat=mesh.material, compile=mat.onBeforeCompile;
  mat.customProgramCacheKey=()=>'binding-griffin';
  mat.onBeforeCompile=(s,r)=>{
    compile.call(mat,s,r);
    s.uniforms.press=clock;
    s.vertexShader='attribute float _press; varying float crease;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncrease=_press;');
    s.fragmentShader='uniform vec2 press; varying float crease;\n'+s.fragmentShader.replace('#include <tonemapping_fragment>',`
      if(press.x>0.){
        float d=press.x-crease;
        float rim=1.-smoothstep(.005,.045,abs(d));
        float leaf=1.-smoothstep(.01,.235,abs(d+.04));
        gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.86,.43,.16),.26*leaf);
        gl_FragColor.rgb+=vec3(1.28,.65,.19)*rim;
      }
      if(press.y>0.){
        float ink=smoothstep(.0,.48,press.y-.10*vP.y-.043*vP.z);
        gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.018,.004,.028),ink);
      }
      #include <tonemapping_fragment>`);
  };
  return {f,g,row,clock,paper};
}

function fold(set,t){
  const {g,row,paper,f}=set;
  let start=0,end=paper?0:g.index.count;
  set.clock.value.x=t;
  for(const a of row){
    const d=t-a.time, h=a.hinge;
    const u=paper?smooth(-.36,.06,d):smooth(.36,-.06,d);
    if(paper && u>0) end=a.end;
    if(!paper && !u) start=a.end;
    if(a.last===u) continue;
    a.last=u;
    const w=1-(1-u)**3, long=1-(1-u)**5;
    h.scale.set(w,a.feather?u*u:w,long);
    h.position.copy(a.pivot).multiplyScalar(1-w);
    h.position.z=a.pivot.z*(1-long);
    h.rotation.z=a.feather?a.sign*(paper?-.88:.88)*(1-u):0;
  }
  g.setDrawRange(start,end-start);
  f.root.visible=end>start;
}

// Hold the last rendered pose through hit stop. On a direct entry use
// a planted idle. Subsequent samples never interpolate from one another.
function remember(set,b){
  const f=set.f, fresh=f.life.of!==b;
  if(fresh){
    idle.face=b.face; idle.side=-b.face; idle.phase=b.phase-1; idle.headY=b.beak/20;
    f.motion.reset(idle);
  }
  set.yaw=fresh?b.face*1.36:f.root.rotation.y;
  set.hurt=fresh?0:f.hurt.value;
  set.x=fresh?0:f.root.position.x-X(b.x);
  set.size=fresh?1:f.root.scale.x;
  for(const a of set.row){
    a.p.copy(a.joint.position); a.q.copy(a.joint.quaternion); a.s.copy(a.joint.scale);
  }
}
function blend(set,k){
  for(const a of set.row){
    const j=a.joint;
    j.position.lerp(a.p,k); j.quaternion.slerp(a.q,k); j.scale.lerp(a.s,k);
  }
}

function spread(f,t){
  const j=f.J, bow=pulse(t,.05,.48,1.18), rise=pulse(t,.66,1.68,3.98);
  const shake=pulse(t,3.14,3.44,3.83)-.42*pulse(t,3.46,3.81,4.21);
  j.body.scale.y*=1-.14*bow+.10*rise+.06*shake;
  j.body.position.y*=1-.14*bow+.10*rise+.06*shake;
  j.neck1.rotation.x+=.45*bow-.21*rise-.18*shake;
  j.head.rotation.x+=-.25*bow+.15*rise+.24*shake;
  j.jaw.rotation.x+=.32*pulse(t,2.52,2.98,3.29);
  j.tail1.rotation.x+=.33*pulse(t,.25,1.2,2.46);
  j.tail2.rotation.x+=.23*pulse(t,.38,1.36,2.62);
  j.tail4.rotation.x+=.47*pulse(t,.64,1.51,2.78);
  for(let i=0;i<2;i++){
    const s=i?-1:1, v=t-(i ? .12 : 0);
    const k=smooth(.41,1.43,v)*smooth(4.06,2.85,v);
    open(i?j.wingR1:j.wingL1,k,i ? .33 : .15,.04*s,1.52*s);
    open(i?j.wingR2:j.wingL2,k,0,-.08*s,-.13*s);
    open(i?j.wingR3:j.wingL3,k,0,-.14*s,-.08*s);
    const tip=i?j.wingR4:j.wingL4;
    tip.rotation.y+=s*.68*shake;
    (i?j.crestR:j.crestL).rotation.x-=.42*shake;
  }
}
function dress(set,b,x,yaw,scale,hurt,behindRoad){
  const f=set.f;
  f.root.position.set(x,Y(b.y),0); f.root.rotation.y=yaw; f.root.scale.setScalar(scale);
  f.rig.position.z=-.8; f.glow.visible=false;
  f.flash.w=.16*b.flash/.35; f.hurt.value=hurt;
  behindRoad(f.behind.value,-10,-.3,-1.85);
}
function restore(set){
  const {f,row,g}=set;
  for(const a of row){
    a.hinge.scale.setScalar(1); a.hinge.rotation.z=0; a.hinge.position.setScalar(0); a.last=1;
  }
  g.setDrawRange(0,Infinity); set.clock.value.set(0,0);
  f.J.tail1.scale.setScalar(1); f.root.scale.setScalar(1); f.root.visible=false; f.flash.w=f.hurt.value=0;
  f.life.of=null;
}

export function changes(living,paper,behindRoad){
  const old=prepare(living,false), leaf=prepare(paper,true);
  let owner=null,mode='';
  return b=>{
    if(owner!==b||mode!==b.mode){
      if(owner){
        restore(old); restore(leaf);
        // Keep the planted pose as the initial conditions for the idle
        // springs, even if Sella has crossed the animal during the turn.
        if(owner===b && mode==='turnHall' && b.mode==='idle' && b.phase===2){
          idle.headY=b.beak/20;
          paper.motion.reset(idle); paper.hurt.value=.4;
          const o=paper.life;
          o.of=b; o.mode='idle'; o.act=null; o.yaw=b.face*1.36; o.flash=0; o.x=b.x; o.y=b.y;
        }
        owner=null;
      }
      if(b.mode!=='turnHall' && b.mode!=='lampsOut') return false;
      owner=b; mode=b.mode;
      remember(mode==='turnHall'?old:leaf,b);
    }
    if(mode==='lampsOut'){
      living.root.visible=living.glow.visible=false;
      stepBack(leaf,b,TUNE.boss.lampsOut-b.t,behindRoad);
      return true;
    }
    const t=TUNE.boss.turnHall-b.t, enter=smooth(0,.62,t);
    idle.headY=lerp(2.8,b.beak/20,smooth(3.24,4.24,t));
    idle.phase=2; idle.face=b.face; idle.side=-b.face;
    living.motion.reset(idle); spread(living,t);
    for(const a of old.row) if(a.feather){
      const f=a.joint, k=smooth(.67,1.47,t)*smooth(4.26,3.12,t);
      open(f,k,0,a.sign*((+a.name.slice(-1))*.125-.47),0);
      f.rotation.z+=a.sign*.31*pulse(t,a.time-.29,a.time,a.time+.32);
    }
    blend(old,1-enter);
    for(const a of leaf.row){
      const j=living.J[a.name]; if(!j) continue;
      a.joint.position.copy(j.position); a.joint.quaternion.copy(j.quaternion); a.joint.scale.copy(j.scale);
    }
    const yaw=lerp(old.yaw,b.face*1.36,smooth(.05,.95,t)), size=lerp(old.size,1,enter);
    const hurt=lerp(old.hurt,.4,smooth(.2,1.1,t)), x=X(b.x)+old.x*(1-enter);
    fold(old,t); fold(leaf,t);
    dress(old,b,x,yaw,size,hurt,behindRoad); dress(leaf,b,x,yaw,size,hurt,behindRoad);
    living.root.updateMatrixWorld(true); paper.root.updateMatrixWorld(true);
    return true;
  };
}

// Keep the player in view if she runs back down the aisle.
export function closeIn(at,b){
  const changing=b.mode==='turnHall'||b.mode==='lampsOut';
  if(!changing && !(b.mode==='idle' && b.phase>1 && b.turn===0)) return;
  const t=changing?TUNE.boss[b.mode]-b.t:0;
  const k=smooth(.08,1.67,t)*smooth(.03,1.4,b.t)*smooth(410,240,Math.abs(b.x-p.x));
  at.cx=lerp(at.cx,X(.75*b.x+.25*p.x),.75*k);
  at.cy=lerp(at.cy,b.phase===2?4.7:5.7,k);
  at.dist*=1-(b.phase===2 ? .29 : .19)*k;
  // A direct jump to a later part starts with Sella 21 m away.
  const x=X(b.x), hero=X(p.x), lo=Math.min(x-7.9,hero-1.6), hi=Math.max(x+7.9,hero+1.6);
  const reach=changing?1:smooth(0,.96,b.t);
  at.dist=lerp(at.dist,Math.max(at.dist,(hi-lo)/.95),reach);
  at.cx=lerp(at.cx,T.MathUtils.clamp(at.cx,hi-.48*at.dist,lo+.48*at.dist),reach);
}

// The three rows of lit arches close in time with three bites. Each band
// of light dies across a few bays before the next one starts.
const darkTime={value:new T.Vector2()};
export function hangSilk(s,hall,renderer,mark){
  const shade=solid({tag:'readingLights',patch(shader){
    shader.uniforms.snuff=darkTime;
    shader.fragmentShader='uniform vec2 snuff;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float side=vWP.x-snuff.y;
      float when=.49+.396*(smoothstep(-6.,-3.,side)+smoothstep(3.,6.,side));
      outgoingLight*=mix(vec3(1.),vec3(.12,.13,.31),smoothstep(when-.13,when+.15,snuff.x));
      #include <opaque_fragment>`);
  }});
  s.road=hall.children[1];
  for(const g of hall.children) if(g!==s.road) g.traverse(o=>{
    if(o.isMesh && !o.material.transparent) o.material=shade;
  });
  const m=s.play.material;
  m.uniforms.plant={value:0};
  m.uniforms.drape={value:new T.Vector2()};
  m.vertexShader='uniform vec2 drape;\n'+m.vertexShader.replace('p=world.xyz;',`
    float wave=sin(world.x*.66+.7*drape.y);
    world.y+=drape.x*(wave*.56+.25*sin(world.x*1.63+drape.y));
    world.z+=drape.x*.32*wave;
    p=world.xyz;`);
  // Registering the hook to a high target also lifts the projection.
  // Keep the bottom of the print on the hem without moving the bill.
  m.fragmentShader='uniform vec2 drape; uniform float plant;\n'+m.fragmentShader
    .replace('vec3 sampleMask=', 'st.y+=plant*(1.-smoothstep(0.,2.55,p.y))/14.; vec3 sampleMask=')
    .replace('#include <tonemapping_fragment>',`
    gl_FragColor.rgb+=drape.x*vec3(.155,.019,.027)*folds;
    #include <tonemapping_fragment>`);
  s.mark=mark;
  s.cast={lamp:[0,5],holes:[],scale:1,flip:1,at:0,soft:0};
  s.play.draw(renderer,s.cast);
}

export function lights(t) {
  return (smooth(.32,.62,t)+smooth(.72,1.02,t)+smooth(1.12,1.42,t))/3;
}
export function curtain(s,b,bays,t){
  const play=b.mode==='lampsOut', k=play?pulse(t,.87,1.8,2.95):0;
  darkTime.value.set(play?t:0,X(b.x));
  s.road.position.z=play?-6*smooth(1.59,2.77,t):0;
  s.play.material.uniforms.drape.value.set(k,play?t*4:0);
  bays.position.x=k*.56*Math.sin(5.5*t);
  if(play) bays.position.y+=-.48*pulse(t,1.83,2.16,2.38)+.21*pulse(t,2.16,2.38,2.76);
}

function stepBack(set,b,t,behindRoad){
  const f=set.f,j=f.J;
  const enter=smooth(0,.42,t), step=smooth(1.72,3.37,t);
  const close=pulse(t,.05,.35,.74)+.86*pulse(t,1.28,1.75,2.32);
  idle.face=b.face; idle.side=-b.face; idle.phase=2; idle.headY=2.8;
  f.motion.reset(idle);
  j.body.scale.y*=1-.14*close;
  j.body.position.y*=1-.14*close;
  j.neck1.rotation.x+=.38*close;
  for(let i=0;i<3;i++){
    const u=t-.4*i, nip=pulse(u,.20,.36,.53);
    j.head.rotation.x+=.38*nip-.19*pulse(u,.36,.52,.67);
    j.neck2.rotation.y+=(1-i)*nip*.29;
    j.jaw.rotation.x+=.78*nip;
  }
  for(let i=0;i<2;i++){
    const v=t-i*.26, sign=i?-1:1, wing=smooth(1.86,2.83,v);
    open(i?j.wingR1:j.wingL1,wing,-.07,.12*sign,1.48*sign);
    open(i?j.wingR2:j.wingL2,wing,0,-.18*sign,0);
    open(i?j.wingR3:j.wingL3,wing,0,0,0);
    // Press the paper vanes into the rising, wider comb on the cloth
    // before crossing its depth. The last visible contour is the shadow.
    (i?j.wingR1:j.wingL1).scale.multiplyScalar(1-.48*smooth(2.6,3.24,t));
    const fore=pulse(v,1.9,2.19,2.53), rear=pulse(v,2.32,2.58,2.89);
    (i?j.foreR1:j.foreL1).position.y+=.36*fore;
    (i?j.foreR3:j.foreL3).rotation.x+=.43*fore;
    (i?j.hindR1:j.hindL1).position.y+=.31*rear;
  }
  const tuck=smooth(2.45,3.12,t);
  j.tail1.rotation.x+=.32*pulse(t,1.38,2.16,2.69)+.53*tuck;
  j.tail1.scale.setScalar(1-.88*tuck);
  j.tail3.rotation.x+=.29*pulse(t,1.84,2.51,3.19);
  blend(set,1-enter);
  const sink=smooth(2.92,3.67,t);
  const x=X(b.x)+set.x*(1-enter)-b.face*.38*step;
  dress(set,b,x,lerp(set.yaw,b.face*1.36,smooth(0,.95,t)),lerp(set.size,1,enter),set.hurt*(1-step),behindRoad);
  f.root.position.z=-3*step;
  f.root.position.y+=1.24*smooth(2.88,3.34,t);
  f.root.scale.z*=1-.89*sink;
  f.root.scale.y*=1-.42*smooth(2.88,3.34,t);
  set.clock.value.y=1.24*smooth(2.07,3.31,t);
  behindRoad(f.behind.value,-10,lerp(-.3,-4.5,sink),lerp(-1.85,-5.7,sink));
  f.root.visible=t<3.67;
  f.root.updateMatrixWorld(true);
}

// Animate the existing silhouette rig. Register the bill in local space
// before projecting, so the very first idle sample needs no correction.
const target={mode:'high',t:3,length:3,face:-1,side:1,phase:3,headY:2};
const maskPose={open:0,claw:0,bankAngle:0};
const point=new T.Vector3();
export function project(s,b,t,renderer,size,lit){
  const cast=s.cast, rig=s.root.parent, flip=-b.face;
  const rise=smooth(1.89,3.29,t), settle=smooth(3.43,4.35,t);
  s.of=b; s.mode=b.mode; s.was=b.x; s.at=X(b.x); s.flip=flip;
  s.pose.restore();
  rig.position.setScalar(0); rig.scale.setScalar(1);
  s.root.position.y=0;
  target.headY=Math.max(.9,b.beak/20/size-1.05);
  s.motion.reset(target);
  s.J.neck1.rotation.x+=.26*pulse(t,2.09,2.6,3.12)-.34*pulse(t,2.61,3.46,4.32);
  s.J.tail1.rotation.x+=.32*pulse(t,1.38,2.16,2.69);
  s.J.tail3.rotation.x+=.29*pulse(t,1.84,2.51,3.19);
  s.claw=0; s.gape=maskPose.open=.12+.62*pulse(t,2.78,3.42,4.3);
  maskPose.bankAngle=-.54*(1-rise)+.13*pulse(t,3.05,3.63,4.32);
  s.pose(maskPose);
  s.mark.getWorldPosition(point);
  s.off=lerp(b.face*1.12,-b.face*.72,rise)*(1-settle)+(b.face*4.6-flip*point.x*size)*settle;
  s.root.position.y=settle*T.MathUtils.clamp(b.beak/20/size-point.y,-.35,.5);
  cast.lamp[0]=s.at-flip*.6;
  cast.lamp[1]=lerp(2.9,5,smooth(1.94,3.76,t));
  cast.scale=lerp(.28,size,rise)+.078*pulse(t,3.25,3.72,4.26);
  cast.soft=lerp(3.92,.35,smooth(2.35,3.54,t));
  cast.at=s.at+s.off; cast.flip=flip;
  s.play.material.uniforms.plant.value=Math.max(0,s.root.position.y*size);
  s.play.U.lit.value=lit;
  s.play.draw(renderer,cast);
  return cast.lamp[0];
}

// Once a guarding leaf is rolled clear of the playable area, carry
// the bottom edge past the lintel before the page pool releases it.
export function pageLift(g){
  return g.boss && boss.phase>1 ? 12*smooth(.35,.97,g.up) : 0;
}
