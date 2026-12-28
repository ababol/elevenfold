// The boot compresses a little of the road, then its blue underside rolls into view.
import * as T from 'three';
import {S,X,Y,lerp,clamp01} from './kit.js';
import {HILLS,uHills} from './hills.js';
import {debug} from './view.js';

const count=64, life=.6, PUFF=0, RING=1, DROP=2, ROLL=3;
function foamBatch(scene,sky) {
  const plane=new T.PlaneGeometry(2,2,4,1), g=new T.InstancedBufferGeometry();
  g.setIndex(plane.index);
  g.setAttribute('position',plane.attributes.position);
  const at=new T.InstancedBufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage);
  const shape=new T.InstancedBufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage);
  g.setAttribute('at',at);g.setAttribute('shape',shape);
  const m=new T.ShaderMaterial({name:'Foot foam',transparent:true,depthWrite:false,
    uniforms:{uHills,night:sky.u.night,red:sky.u.red},
    vertexShader:`
      ${HILLS}
      attribute vec4 at;
      attribute vec4 shape;
      varying vec2 q;
      flat varying float kind,opacity;
      void main(){
        float t=at.w, force=shape.x, side=shape.z, variant=shape.w;
        kind=shape.y;
        float spread=1.-(1.-t)*(1.-t)*(1.-t);
        float rise=smoothstep(0.,.16,t)*(1.-smoothstep(.21,1.,t));
        float width=(.28+.245*spread)*force;
        float height=(.116+.116*rise)*force;
        float lift=0.;
        vec3 p=at.xyz;
        q=vec2(position.x*side,position.y);
        opacity=(.6+.4*smoothstep(0.,.07,t))*(1.-smoothstep(.34,1.,t));
        if(kind<.5){
          p.x-=side*.13*spread;
          q.x*=variant;
          opacity*=min(force,.94);
        }else if(kind<1.5){
          width=(.48+.85*spread)*force;
          height=(.13+.078*rise)*force;
          p.z-=q.y*.37*width;
        }else if(kind<2.5){
          // A bead follows a short ballistic arc and shrinks back into the bank.
          p.x+=side*(.115+variant*t);
          lift=4.*t*(1.-t)*force;
          width=height=(.058+.048*force)*(1.-.35*t);
          opacity=1.-smoothstep(.72,1.,t);
        }else{
          // The two lips accelerate outwards, following the moving hill at every vertex.
          p.x+=side*(.46+t*(1.72+1.85*t))*variant;
          width*=.82;
          height*=.91;
          opacity*=.74*smoothstep(0.,.15,t);
        }
        p.x+=position.x*width;
        if(at.y<.01)p.y=hillY(p.x);
        p.y+=.024+lift+height*(q.y+.42);
        p.z+=.19;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform float night,red;
      varying vec2 q;
      flat varying float kind,opacity;
      // Each lobe has its own cap. The lower edges share a soft contact shadow.
      vec2 lobe(vec2 p){
        float r=dot(p,p);
        float light=.31+.67*p.y+.26*sqrt(max(0.,1.-r))-.13*p.x;
        return vec2(1.-smoothstep(.34,1.,r),light);
      }
      void main(){
        vec2 p=q;
        float a,light;
        if(kind>1.5&&kind<2.5){
          vec2 b=lobe(p);
          a=b.x;light=b.y;
        }else if(kind>.5&&kind<1.5){
          p.y+=.045*sin(19.*p.x)+.026*sin(33.*p.x);
          float d=length(vec2(p.x,p.y+.06))-.66;
          float roll=smoothstep(-.31,-.04,d)*(1.-smoothstep(.04,.31,d));
          float foot=1.-smoothstep(.03,.24,abs(length(vec2(p.x,p.y+.29))-.65));
          a=max(roll,.8*foot)*(.88+.12*sin(21.*p.x+4.*p.y));
          light=roll*(.78+.18*sin(14.*p.x+2.*p.y))-.14*d;
        }else{
          p.y+=.04*sin(15.*p.x)+.026*sin(29.*p.x+2.*p.y);
          vec2 b=lobe((p-vec2(-.09,.11))*vec2(2.2,1.1));
          vec2 l=lobe((p+vec2(.51,.08))*vec2(2.45,1.57));
          vec2 r=lobe((p-vec2(.43,-.11))*vec2(2.12,1.85));
          float foot=(1.-smoothstep(.0,.25,abs(p.y+.38)))*(1.-smoothstep(.25,.97,abs(p.x)));
          a=max(max(l.x,r.x),max(b.x,.68*foot));
          light=mix(mix(b.y,l.y,l.x),r.y,r.x);
          light*=smoothstep(-.6,-.23,p.y);
        }
        float top=smoothstep(.04,.92,light);
        vec3 low=mix(vec3(.115,.18,.35),mix(vec3(.036,.054,.129),vec3(.075,.032,.086),red),night);
        vec3 high=mix(vec3(1.,.98,.97),mix(vec3(.56,.63,.84),vec3(.56,.32,.4),red),night);
        gl_FragColor=vec4(mix(low,high,top),a*opacity*(1.-.11*night));
      }`});
  const mesh=new T.Mesh(g,m);
  mesh.layers.set(1);mesh.userData.span3=[-2,2];mesh.frustumCulled=false;
  mesh.renderOrder=2; // The transparent folds on the hill are behind its crest.
  mesh.visible=false;scene.add(mesh);
  return {mesh,at,shape};
}

function walker() {
  return {left:new T.Vector3(),right:new T.Vector3(),ready:false,surface:null,ground:false,landing:null,
    x:0,y:0,top:0,speed:0,phase:0,run:0,face:1};
}
export function createFoam(o) {
  const {mesh,at,shape}=foamBatch(o.scene,o.sky3);
  const pool=Array.from({length:count},()=>({age:life,duration:life,x:0,y:0,z:0,force:0,kind:0,side:1,variant:1}));
  const first=walker(),second=walker(),left=new T.Vector3(),right=new T.Vector3();
  let next=0,lastBoss,lastTime;

  function put(kind,x,y,z,force,side,variant,age,duration) {
    const f=pool[next];
    next=(next+1)%count;
    f.x=x;f.y=y;f.z=z;f.force=force;f.kind=kind;f.side=side;f.variant=variant;
    f.age=age;f.duration=duration;
    return f;
  }
  function press(surface,x,z,force,face,age,foot=0) {
    if(surface===GROUND){
      if(handAt(x/S)>0)return;
    }else x=Math.max(X(surface.x),Math.min(x,X(surface.x+surface.w)));
    const y=Y(surface.y),ring=!foot;
    const mark=put(ring?RING:PUFF,x,y,z,force,face,foot,age,life);
    const n=ring?5:force>.92?3:2;
    for(let i=0;i<n;i++){
      const side=i%2?face:-face;
      const k=(i*.39+(foot>0?.15:.37))%1;
      const high=force*(ring?.24+.26*k:.105+.104*k);
      const travel=ring?.49+.27*i:.34+.28*i;
      put(DROP,x,y,z,high,side,travel,age,.18+.12*k+(ring?.1:0));
    }
    return mark;
  }
  function flank(x,landing) {
    for(let i=0;i<swells.length;i++){
      const s=swells[i],cx=X(s.x);
      if(Math.abs(x-cx)>X(SWELL.half)*.7)continue;
      if(landing?s.up<.32:s.mode!=='tell')continue;
      // Start the first pair with the rise, the second with the return of the boots.
      const delay=landing?0:s.t+.07;
      for(let side=-1;side<=1;side+=2){
        put(ROLL,cx,0,0,.96,side,1,-delay,.59);
        put(ROLL,cx,0,0,.68,side,.82,-delay-.09,.52);
      }
      break;
    }
  }
  function follow(w,h,q,dt) {
    if(!h||q.down||q.dodge>0||q.hurt>.67){w.ready=false;return;}
    const j=h.J,root=h.root.position,speed=Math.abs(q.vx);
    if(w.landing&&w.landing.age>=life)w.landing=null;
    const surface=q.ground&&(q.on===GROUND||RUINS.includes(q.on))?q.on:null;
    // people.js drives the thighs with sine and the knees with cosine at 3/4
    // amplitude. The heel touches .28 radians before the thighs pass. Use the
    // animation's travel to count full cycles between widely spaced poses.
    const stride=q.run*.082/Math.PI;
    const angle=Math.atan2(j.legR.rotation.x-j.legL.rotation.x,
      (j.shinL.rotation.x-j.shinR.rotation.x)*4/3);
    const step=(angle+.28)/Math.PI;
    const phase=speed>20?step+2*Math.round((stride-step)/2):stride;
    left.set(0,-.37,.045).applyMatrix4(j.shinL.matrixWorld);
    right.set(0,-.37,.045).applyMatrix4(j.shinR.matrixWorld);
    if(!w.ready||Math.abs(root.x-w.x)>4+X(q.run-w.run)||Math.abs(root.y-w.y)>4){
      w.top=root.y;w.landing=null;
    }else if(w.ground&&!q.ground&&q.vy<0&&w.surface){
      const shoe=w.left.y<w.right.y?w.left:w.right;
      press(w.surface,shoe.x,shoe.z,.83,w.face,0);
      if(w.surface===GROUND)flank(w.x,false);
    }else if(!w.ground&&surface){
      const fall=clamp01((w.top-root.y)/6);
      w.landing=press(surface,(left.x+right.x)*.5,(left.z+right.z)*.5,.92+.28*fall,q.face,0);
      if(surface===GROUND)flank(root.x,true);
    }else if(surface&&surface===w.surface&&speed>20&&q.catching<=0){
      for(let i=Math.max(Math.floor(w.phase)+1,Math.floor(phase)-4);i<=phase;i++){
        const k=(i-w.phase)/(phase-w.phase),foot=i%2?-1:1;
        const a=foot<0?w.left:w.right,b=foot<0?left:right;
        const force=.52+.53*clamp01(lerp(w.speed,speed,k)/TUNE.sprint);
        const skipped=phase-w.phase>.8;
        const x=skipped?lerp(w.x,root.x,k)+q.face*.15:lerp(a.x,b.x,k);
        const z=skipped?root.z+.11*foot*q.face:lerp(a.z,b.z,k);
        // Blending out of the air pose can put the same foot down twice.
        if(!w.landing||Math.abs(w.landing.x-x)>.6)
          press(surface,x,z,force,q.face,dt*(1-k),foot);
      }
    }
    w.left.copy(left);w.right.copy(right);w.phase=phase;w.run=q.run;w.speed=speed;w.face=q.face;
    w.x=root.x;w.y=root.y;w.surface=surface;w.ground=q.ground;w.ready=true;
    w.top=q.ground?root.y:Math.max(w.top,root.y);
  }
  return {
    late(dt,time){
      if(lastTime!==undefined&&dt>0)dt=Math.max(0,time-lastTime);
      lastTime=time;
      if(o.fresh||lastBoss!==boss||state!=='play'){
        lastBoss=boss;first.ready=second.ready=false;
        for(let i=0;i<count;i++)pool[i].age=life;
      }
      for(let i=0;i<count;i++)if(pool[i].age<life)pool[i].age+=dt;
      if(two.on){
        follow(first,debug.hero,two.kits[0].p,dt);
        follow(second,debug.second.hero,two.kits[1].p,dt);
      }else if(debug.second.lone){
        first.ready=false;
        follow(second,debug.second.hero,p,dt);
      }else{
        follow(first,debug.hero,p,dt);
        second.ready=false;
      }
      let n=0;
      for(let i=0;i<count;i++){
        const f=pool[i];
        if(f.age<0||f.age>=f.duration)continue;
        at.setXYZW(n,f.x,f.y,f.z,f.age/f.duration);
        shape.setXYZW(n++,f.force,f.kind,f.side,f.variant);
      }
      mesh.visible=n>0;mesh.geometry.instanceCount=n;
      if(n)at.needsUpdate=shape.needsUpdate=true;
    }
  };
}
