import * as T from 'three';
import {wakeOf} from './wake.js';
import {smooth, lerp} from './kit.js';
const {sin, cos, PI} = Math;
const pulse=(t,start,peak,end)=>smooth(start,peak,t)*smooth(end,peak,t);
const rising=b=>b.mode==='roar' && b.phase===1 && b.woke>=0;

// One translucent fan, rim and two glints. Draw in the plane of the
// camera at the transformed nostril, leaving the forehead clear.
function water(f) {
  const g = new T.BufferGeometry(), p = new T.BufferAttribute(new Float32Array(900), 3),
    c = new T.BufferAttribute(new Float32Array(1200), 4);
  g.setAttribute('position', p.setUsage(T.DynamicDrawUsage));
  g.setAttribute('color', c.setUsage(T.DynamicDrawUsage));
  const m = new T.Mesh(g, new T.MeshBasicMaterial({vertexColors:true, transparent:true, depthWrite:false, side:T.DoubleSide}));
  m.material.forceSinglePass = true;
  f.root.add(m); m.frustumCulled = false;
  const nose = new T.Vector3(), J = f.J;
  let n, x, y, z;
  function point(dx, dy, a, white=0) {
    p.setXYZ(n,x+dx,y+dy,z);
    c.setXYZW(n++, .26+.74*white, .79+.21*white, 1, a);
  }
  function disk(dx, dy, r, count, shine) {
    for(let i=0;i<count;i++){
      const u=i*2*PI/count, v=(i+1)*2*PI/count;
      point(dx,dy,shine?1:.13,shine);
      point(dx+cos(u)*r,dy+sin(u)*r,shine?1:.53,shine);
      point(dx+cos(v)*r,dy+sin(v)*r,shine?1:.53,shine);
      if(shine)continue;
      for(let j=0;j<6;j++){
        const w=j===0||j===3||j===5?u:v, h=j===0||j===1||j===3?r*.87:r;
        point(dx+cos(w)*h,dy+sin(w)*h,.95,.5+.45*sin(w));
      }
    }
  }
  return a=>{
    m.visible=false;
    if(!a || (a.one>=.52 && a.settle>=.74 && (a.up<=.3 || a.up>=1.6)))return;
    n=0;
    m.rotation.y=-a.yaw;
    J.crown.updateMatrix();
    nose.set(-.6,.68,3.04).applyMatrix4(J.crown.matrix);
    J.body.updateMatrix(); nose.applyMatrix4(J.body.matrix).applyQuaternion(f.root.quaternion);
    const intact=a.one<.06, regrow=intact ? 0 : smooth(.74,.04,a.settle);
    const r=(.59+.51*a.breath)*(regrow || 1)+(regrow ? 0 : .17*smooth(0,.055,a.one));
    x=nose.x-r*1.04; y=nose.y+r*.32; z=nose.z+.61;
    if(intact || regrow){
      disk(0,0,r,22,0); disk(-.36*r,.49*r,r*.18,8,1); disk(-.61*r,.19*r,r*.08,6,1);
    }else if(a.one<.52){
      const t=a.one-.06, d=r+t*2.7;
      for(let i=0;i<8;i++){
        const w=i*PI/4+.21;
        disk(d*cos(w),d*sin(w)+t*(1-6*t),(.21+.06*sin(i*7))*(1-t/.46),5,.8);
      }
    }
    // The same buffer becomes ribbons of draining canal water. Each
    // starts on a shoulder, breaks at the top and falls under gravity.
    if(a.up>.3 && a.up<1.6){
      for(let i=0;i<7;i++){
        const side=i<2?-1:1, t=a.up-.31-.041*(i%4);
        const size=pulse(t,0,.24,.99);
        if(!size)continue;
        nose.set(side*(1.9+.3*cos(i*4)),2.76+.46*sin(i*8),.64-(i%5)*.62);
        nose.applyMatrix4(J.body.matrix).applyQuaternion(f.root.quaternion);
        x=nose.x; y=nose.y; z=nose.z+.34;
        const w=(.065+.09*(i%3))*size, fall=9*Math.max(0,t-.34)**2;
        const length=Math.min(y+.84-fall,1.3+5*t);
        if(length<=0)continue;
        y-=fall;
        const dx=side*(.35+.44*t), dy=-length;
        point(-w,0,.45); point(w,0,.72,.72); point(dx+w*.32,dy,.86,.75);
        point(-w,0,.45); point(dx+w*.32,dy,.86,.75); point(dx-w*.38,dy*.89,.48);
        disk(dx,dy+.08,w*.86,5,.86);
      }
    }
    m.visible=n>0;
    if(!n)return;
    g.setDrawRange(0,n);
    p.needsUpdate=c.needsUpdate=true;
  };
}

export function makeNap(f) {
  const J=f.J, o=f.life, spray=water(f);
  const idle={mode:'idle',phase:1,deep:0,arm:true,open:0};
  let active=false;
  return (b,time)=>{
    if(b.mode!=='roam' && !rising(b)){
      if(active){
        active=false; spray(null);
        idle.open=0; o.motion.reset(idle);
        J.bead.scale.setScalar(1);
        J.body.scale.setScalar(1);
        J.eyeL.scale.setScalar(1); J.eyeR.scale.setScalar(1);
      }
      return false;
    }
    active=true;
    const w=wakeOf(b), u=w.up, a=LEVEL.whiskerPose(time,w.lit);
    a.up=u; a.time=time;
    // A restart can skip straight here from a broken or stripped rig.
    J.plate0.scale.setScalar(1); J.plate1.scale.setScalar(1); J.plate2.scale.setScalar(1);
    J.whiskerR2.scale.setScalar(1);
    a.weight=smooth(2.22,1.04,u);
    a.loose=smooth(2.24,.84,u);
    a.crack=a.alert*(1.07+.10*sin(a.three*6))*(1-smooth(0,.085,u));
    a.eyes=smooth(.19,.254,u);
    const brace=pulse(u,0,.086,.36), rise=smooth(.2,.62,u);
    const rear=a.rear=pulse(u,.21,.65,1.51), lean=pulse(u,.69,1.21,2.2);
    a.yaw=lerp(a.yaw,-PI/2+.5,rise)-.13*lean+.24*rear;
    f.root.rotation.set(0,o.yaw=a.yaw,0);
    // Sample the original first idle pose without integrating springs.
    // The last frame and the state inherited by combat are identical.
    idle.open=a.open*(1-smooth(0,.09,u))+.87*pulse(u,.26,.73,1.88);
    const base=o.motion.reset(idle,a);
    J.body.scale.set(lerp(a.width,1,rise)+.07*brace,lerp(a.height,1,rise)-.10*brace+.09*rear,1);
    J.body.rotation.set(lerp(a.pitch,base.pitch,rise)+.11*brace-.3*rear+.13*lean,0,
      lerp(a.roll,base.roll,rise)+.085*rear-.052*lean);
    J.body.position.y=o.base+lerp(a.y,base.y,rise)-.19*brace+1.66*rear+.21*lean;
    J.jaw.scale.set(1+.1*a.breath*(1-rise),lerp(.73,1,rise),1);
    J.bead.scale.setScalar(.001+.999*smooth(.28,.62,u));
    const blaze=1+.43*pulse(u,.19,.3,.92);
    J.eyeL.scale.setScalar(lerp(.001,blaze,Math.max(a.eyes,a.settle*smooth(.06,.26,a.three))));
    J.eyeR.scale.setScalar(lerp(.001,blaze,a.eyes));
    f.lift=.05*sin(time*1.3)*rise;
    f.shift=lerp(a.shift,0,rise)+.26*brace+.24*rear-.61*lean;
    for(const q of f.meshes)q.layers.set(0);
    f.bend(); spray(a);
    return true;
  };
}

// The road batches boats by model. Keep the two hulls and their baskets
// together and restore their original matrices before normal combat.
export function pillow(scene) {
  const decks=[], mat=new T.Matrix4(), tilt=new T.Matrix4(), home=BOSS_HOME*.05;
  for(const g of scene.children){
    const name=g.userData.model, basket=name==='fire-basket';
    if(!basket && name!=='boat-a' && name!=='boat-b')continue;
    for(const mesh of g.children){
      if(!mesh.isInstancedMesh)continue;
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,mat);
        const x=mat.elements[12]-(basket?2.9:0);
        if(Math.abs(x-home)<8)decks.push({mesh,i,x,base:mat.clone()});
      }
    }
  }
  // Match the drawn foot to the deck (or skull) while the collision
  // surface stays level, so the recoil never launches a rider.
  function floor(x,y) {
    if(boss.mode!=='roam'&&!rising(boss))return 0;
    const dx=x*.05-home;
    if(Math.abs(dx)>10.25)return 0;
    if(Math.abs(dx)<2.2 && Math.abs(y-GROUND_Y+GOLEM.top)<.01){
      const u=rising(boss)?boss.woke:-1, a=LEVEL.whiskerPose(now,boss.lit||0);
      return (a.y+4.4*(a.height-1))*(1-smooth(.2,.62,u))-.65*pulse(u,0,.086,.36)
        +2.03*pulse(u,.21,.65,1.51)+.21*pulse(u,.69,1.21,2.2);
    }
    if(Math.abs(dx)<2 || Math.abs(y-GROUND_Y)>1)return 0;
    for(const deck of decks)if(Math.abs(x*.05-deck.x)<4.2)return deck.y+(x*.05-deck.x)*deck.slope;
    return 0;
  }
  let pressed=false;
  function rock(b,time){
    const sleep=b.mode==='roam'||rising(b), u=rising(b)?b.woke:-1, t=whiskerBeat(b.lit||0,EYE.knocks[1]);
    if(!sleep&&!pressed)return;
    for(const deck of decks){
      const {mesh,i,x,base}=deck;
      if(sleep){
        const d=Math.sign(x-home), lag=t-(d<0?.08:.29);
        const wave=sin(lag*9)*smooth(0,.12,lag)*smooth(.96,.28,lag);
        const kick=u-(d<0?0:.095);
        const weight=(d<0?1:.49)*(.42+.1*sin(time*PI/2))*smooth(.43,.2,u)+.54*wave
          +.24*pulse(kick,.02,.16,.34)-.65*pulse(kick,.24,.48,.78)+.27*pulse(kick,.62,.84,1.36);
        tilt.makeRotationZ(d*weight*.094);
        deck.y=-weight*.55; deck.slope=tilt.elements[1];
        tilt.elements[12]=x*(1-tilt.elements[0]);
        tilt.elements[13]=-weight*.55-x*tilt.elements[1];
        mat.multiplyMatrices(tilt,base);
      }
      mesh.setMatrixAt(i,sleep?mat:base);
      mesh.instanceMatrix.needsUpdate=true;
    }
    pressed=sleep;
  }
  return {rock,floor};
}
