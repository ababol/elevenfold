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
  if(THIRD.kind==='lamps'&&b.mode.startsWith('t-')){
    // Carry the gust across the same three banks of reading lights.
    const gust=b.mode==='t-begin'?smooth(.47,.72,1-b.t/b.long):1;
    darkTime.value.set(1.55*gust,X(b.x));
  }else darkTime.value.set(play?t:0,X(b.x));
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

// The projection is printed on the silk. Keep p in the original loom
// coordinates even as the vertices turn over and gather into the book.
function foldSilk(m,root){
  const bind=new T.Vector4();
  m.uniforms.binding={value:bind};
  m.uniforms.cover={value:root.matrixWorld};
  const common='uniform vec4 binding;\n';
  m.vertexShader=common+'uniform mat4 cover;\n'+m.vertexShader.replace('p=world.xyz;',`
    // The three middle bays keep their weave. Stretch only the two dark
    // outer bays to the rail ends, so the gathering cloth uses five bays.
    if(binding.z>0.){
      float l=binding.z, r=binding.w;
      world.x+=max(l-world.x,0.)*(1.-(l-236.)/8.)
              +max(world.x-r,0.)*((316.-r)/8.-1.);
    }
    p=world.xyz;
    if(binding.x>0.){
      float t=binding.x, x=p.x-binding.y, d=abs(x), side=sign(x);
      float y=p.y;
      // Let the two corners go in succession, turning the top behind the print.
      float delay=.17*sin(x*.13)+.04*sin(x*.6);
      float a=3.14159*smoothstep(.57,1.65,t-delay);
      float flap=max(0.,y-10.2);
      y+=flap*(cos(a)-1.);
      float z=(p.z+3.)*(1.-smoothstep(.59,2.4,t));
      z-=(sin(a)+.045*a)*flap;
      // Gather the surplus velvet before swinging the two sides under.
      float reach=x<0.?binding.y-236.:316.-binding.y;
      float ear=max(0.,d-8.);
      float lead=(x>0.?.27:0.)+.21*y/10.;
      ear*=mix(1.,7.65/(reach-8.),smoothstep(.74,1.89,t-lead));
      float angle=3.14159*smoothstep(1.43,2.37,t-lead);
      x=side*(min(8.,d)+ear*cos(angle));
      z-=ear*(sin(angle)+.035*angle);
      float press=smoothstep(1.38,2.98,t);
      vec3 loose=vec3(binding.y+x,y,-3.+z);
      vec3 bound=vec3(3.05+.375*x,.19+.441176*y,.31+z);
      float c=cos(.06),s=sin(.06);
      bound.xz=mat2(c,s,-s,c)*bound.xz-vec2(3.,0.);
      world.xyz=mix(loose,(cover*vec4(bound,1.)).xyz,press);
    }`);
  m.fragmentShader=common+m.fragmentShader.replace('vec3 sampleMask=',`
    // Ease the hook left into the engraved eye and spread the flight
    // feathers over their wider printed counterparts.
    if(binding.x>1.6){
      float lay=smoothstep(1.6,2.94,binding.x);
      float shoulder=smoothstep(0.,3.8,abs(q.x))*(1.-smoothstep(5.5,8.,abs(q.x)));
      st.x-=lay*shoulder*sign(q.x)*(.052-.033*smoothstep(1.,4.,-q.y));
    }
    vec3 sampleMask=`).replace('#include <tonemapping_fragment>',`
    if(binding.x>0.){
      float t=binding.x, x=p.x-binding.y;
      float vellum=smoothstep(1.39,2.97,t-.018*x);
      float rim=min(8.-abs(x),min(p.y,10.2-p.y));
      float gold=smoothstep(.71,1.79,t)*(1.-smoothstep(.04,.12,abs(rim-.19)));
      float border=min(min(p.x-236.,316.-p.x),20.4-p.y);
      float hem=smoothstep(.42,.91,t)*(1.-smoothstep(.08,.27,abs(border-.34)));
      float velvet=smoothstep(.42,1.7,t)*smoothstep(0.,2.,-rim);
      gl_FragColor.rgb+=vec3(.17,.007,.018)*velvet*folds+hem*vec3(.65,.24,.055);
      vec3 leather=vec3(.195,.015,.039)*(.6+folds*.64);
      float fillet=1.-smoothstep(.028,.08,abs(rim-.43));
      vec3 grain=vec3(.72,.307,.106)*(.77+.23*bright+.32*thread);
      vec3 page=mix(vec3(.045,.009,.019),grain*(1.-.56*fillet),edge);
      vec3 paper=mix(leather,page,smoothstep(.01,.17,rim));
      gl_FragColor.rgb=mix(gl_FragColor.rgb,paper,vellum);
      gl_FragColor.rgb+=gold*vec3(.72,.33,.06);
      // The leading edge of the press exposes the actual model below.
      float line=x+.28*(p.y-5.)-mix(10.,-10.,smoothstep(2.77,3.95,t));
      if(t<2.77) line=-1.;
      if(rim < -mix(60.,.01,smoothstep(2.46,2.86,t)) || line>0.)discard;
      gl_FragColor.rgb+=vec3(1.5,.71,.12)*(1.-smoothstep(.0,.45,abs(line)));
    }
    #include <tonemapping_fragment>`);
  return bind;
}

// Built at stage load, including the book, the pose record and the material
// patch. Only the struck pose is sampled. All subsequent motion is seekable.
export function bindBook(book,left,right,rod,door,s,bays,bird,arm,shafts,back,renderer,size,still){
  const {root,leaf}=book, {U,material}=s.play, bind=foldSilk(material,root);
  const rig=s.root.parent, bill=bird.root, origin=new T.Vector3(), travel=new T.Vector3();
  const hand=new T.Vector3(), bowPose={open:0,claw:0,bankAngle:0,through:false,bite:false};
  const joints=Object.values(s.J).filter(j=>j!==s.root).map(j=>({
    j,p:j.position.clone(),q:j.quaternion.clone(),v:j.scale.clone()
  }));
  const panels=[], cuts=new Float32Array(U.cuts.value.length), beams=new Float32Array(shafts.length);
  bays.traverse(o=>{if(o.isMesh) panels.push(o);});
  let owner=null, live, at, height, lamp, gape, claw, count, stab, facing, reach, printed;

  function strike(b,x){
    owner=b; live=s.of===b; printed=false;
    reach=live && arm.visible;
    if(reach) hand.copy(arm.position);
    at=live?rig.position.x:x;
    facing=live?s.flip:-b.face;
    height=live?s.root.position.y:0;
    lamp=live?U.lamp.value.x:x;
    gape=live?s.gape:.12; claw=live?s.claw:0;
    stab=live && bill.visible;
    if(stab) origin.copy(bill.position);
    count=live?U.count.value:0;
    for(let i=0;i<count;i++) cuts[i]=U.cuts.value[i].z;
    for(let i=0;i<shafts.length;i++) beams[i]=live && shafts[i].visible?shafts[i].material.uniforms.a.value:0;
    s.pose.restore();
    for(const a of joints){
      a.p.copy(a.j.position); a.q.copy(a.j.quaternion); a.v.copy(a.j.scale);
    }
    const start=T.MathUtils.clamp(Math.round((x-240)/8)-2,0,bays.children.length-5);
    bind.z=244+8*start; bind.w=bind.z+24;
    for(const o of panels) o.frustumCulled=false;
    for(let i=0;i<bays.children.length;i++) bays.children[i].visible=i>=start && i<start+5;
  }

  function bow(b,t,x){
    const from=live?1-smooth(0,.84,t):0, retreat=smooth(.03,.54,t), close=smooth(.16,.65,t);
    const bend=pulse(t,.14,.95,2.39), rest=smooth(.38,1.66,t);
    s.pose.restore();
    rig.position.setScalar(0); rig.scale.setScalar(1);
    rig.rotation.y=0;
    s.root.position.y=height*from+.51*rest+.74*smooth(1.59,2.88,t);
    target.headY=lerp(Math.max(.9,b.beak/20/size-1.05),1.85,smooth(0,1.27,t));
    s.motion.reset(target);
    s.J.neck1.rotation.x+=.51*bend;
    s.J.head.rotation.y+=.31*bend;
    s.J.tail1.rotation.x-=.33*rest;
    s.J.tail3.rotation.x-=.23*rest;
    s.J.neck1.scale.setScalar(1);
    if(from>0) for(const {j,p,q,v} of joints){
      j.position.lerp(p,from); j.quaternion.slerp(q,from); j.scale.lerp(v,from);
    }
    if(stab) s.J.neck1.scale.multiplyScalar(Math.max(.001,retreat));
    bowPose.open=gape*(1-retreat);
    bowPose.claw=claw*from;
    bowPose.bankAngle=-.8*smooth(.16,1.24,t)+.51*smooth(1.52,2.71,t);
    bowPose.through=reach && retreat<.95;
    bowPose.bite=stab && retreat===0;
    s.pose(bowPose);
    const c=s.cast;
    // A rightward reader turns through the light before the plate is printed.
    rig.rotation.y=facing<0?-Math.PI*smooth(.91,2.41,t):0;
    c.scale=size-.12*rest; c.flip=facing; c.at=lerp(at,x-.12,smooth(.06,1.61,t));
    c.soft=.35; c.lamp[0]=lerp(lamp,x,rest); c.lamp[1]=5;
    material.uniforms.plant.value=Math.max(0,height*from*size);
    U.lit.value=1;
    s.play.draw(renderer,c);
    U.count.value=close<1?count:0;
    for(let i=0;i<count;i++) U.cuts.value[i].z=cuts[i]*(1-close);
    arm.visible=reach && retreat<1;
    if(arm.visible){
      travel.set(0,0,-6*retreat).applyQuaternion(arm.quaternion);
      arm.position.copy(hand).add(travel);
    }
    bill.visible=stab && retreat<1;
    if(bill.visible){
      travel.set(0,0,-7*retreat).applyEuler(bill.rotation);
      bill.position.copy(origin).add(travel);
    }
    for(let i=0;i<shafts.length;i++){
      shafts[i].material.uniforms.a.value=beams[i]*(1-close);
      shafts[i].visible=beams[i]>0 && close<1;
    }
    back.visible=count>0 && close<1; back.scale.y=.45; back.position.x=lamp; back.material.uniforms.lit.value=1;
  }

  return (stage,b,gate,cloth)=>{
    if(!gate){
      root.visible=false;
      if(owner){
        owner=null; bind.setScalar(0);
        arm.visible=bill.visible=false;
        book.open=0;
        s.pose.restore(); s.J.neck1.scale.setScalar(1);
        s.of=null; s.off=s.root.position.y=rig.rotation.y=0;
        for(const o of panels) o.frustumCulled=true;
        for(const bay of bays.children) bay.visible=true;
        back.scale.y=1;
        if(cloth){cloth.position.z=0; cloth.visible=false;}
      }
      return false;
    }
    const length=TUNE.boss.binding, t=gate.open?length:length-b.crumble, x=X(gate.x);
    if(owner!==b){
      curtain(s,b,bays,9);
      strike(b,x);
    }
    stage.dark=1-smooth(.61,2.84,t);
    stage.lit=1-smooth(.49,2.65,t);
    stage.silkDown=1-smooth(.72,2.75,t);
    stage.paper=false; stage.behind=0;
    bays.position.set(0,0,-3);
    bays.visible=t<3.98;
    bind.x=t; bind.y=x;
    if(cloth){
      cloth.visible=live && count>0 && t<.49;
      cloth.position.z=-2.3*smooth(.0,.52,t);
    }
    // Once the ink has settled, the same mask serves the rest of the
    // press. A seek back into the bow invalidates it immediately.
    if(bays.visible && (!printed || t<2.88)){
      bow(b,t,x);
      printed=t>=2.88;
    }
    root.position.set(x+.3,0,-2.9); root.rotation.y=-.12;
    // The silk's shader reads this place while the book is still hidden, and
    // on phones hidden things are not placed by the picture itself.
    root.updateWorldMatrix(true,false);
    const board=smooth(2.14,2.94,t), spine=smooth(2.46,3.12,t), free=smooth(2.79,3.94,t);
    root.visible=board>0;
    if(root.visible){
      right.scale.set(board,board,board);
      left.scale.copy(right.scale);
      left.position.z=-.66*(1-free);
      left.rotation.y=lerp(-Math.PI+.24,.14,free)+.12*pulse(t,3.65,3.91,4.2);
      rod.visible=spine>0;
      rod.scale.set(spine,spine,spine); rod.position.y=2.45*spine;
      for(let i=0;i<4;i++){
        const ring=root.children[i+3], k=smooth(2.59+i*.16,2.88+i*.16,t);
        ring.visible=k>0; ring.scale.setScalar(k);
      }
      const open=book.open=smooth(3.79,length,t);
      right.rotation.y=-.06-.8*open;
      door.visible=board===1; door.material.uniforms.a.value=open;
      book.halo.visible=open>0; book.halo.scale.setScalar(6*open);
      if(leaf.J.eye) leaf.J.eye.rotation.y=still || !gate.open?0:.4*Math.sin(now*.7);
    }
    return true;
  };
}

// As the picture shrinks, keep both its spine and the traveller in frame.
export function frameBook(view,gate){
  if(!gate || gate.open) return view;
  const t=TUNE.boss.binding-boss.crumble, k=smooth(.15,2.52,t)*smooth(TUNE.boss.binding,3.54,t);
  const x=X(gate.x), hero=X(p.x), bound=smooth(1.17,2.82,t);
  const lo=Math.min(hero-1.6,x-9.9), hi=Math.max(hero+1.6,x+9.9-5*bound);
  view.cx=lerp(view.cx,(lo+hi)*.5,k);
  view.cy=lerp(view.cy,5.5-1.48*bound,k);
  view.dist=lerp(view.dist,Math.max(20,(hi-lo)/.97),k);
  return view;
}

// The open tip reaches 2.15 metres in front of the road. Walk around
// it on the camera side, without introducing a collider or a step.
export function passBook(z,gate){
  const turn=gate.open?1:smooth(3.38,4.52,TUNE.boss.binding-boss.crumble);
  return z+turn*3.1*smooth(110,49,Math.abs(p.x-gate.x-13));
}
