// A low curl at each planted boot and a flat ripple when both feet leave or return.
import * as T from 'three';
import {S,X,Y,lerp,clamp01} from './kit.js';
import {HILLS,uHills} from './hills.js';
import {debug} from './view.js';

const count=16, life=.46;
function foamBatch(scene,sky) {
  const plane=new T.PlaneGeometry(2,2,4,1), g=new T.InstancedBufferGeometry();
  g.setIndex(plane.index);
  g.setAttribute('position',plane.attributes.position);
  const at=new T.InstancedBufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage);
  const shape=new T.InstancedBufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage);
  g.setAttribute('at',at);g.setAttribute('shape',shape);
  const m=new T.ShaderMaterial({name:'Foot foam',transparent:true,depthWrite:false,
    uniforms:{uHills,night:sky.u.night,red:sky.u.red},
    vertexShader:`
      ${HILLS}
      attribute vec4 at;
      attribute vec3 shape;
      varying vec2 q;
      varying vec3 v;
      void main(){
        float t=at.w, force=shape.x, ring=shape.y;
        float spread=1.-(1.-t)*(1.-t)*(1.-t);
        float rise=smoothstep(0.,.21,t)*(1.-t);
        float width=mix(.22+.17*spread,.27+.34*spread,ring)*force;
        float height=(.116-.035*ring)*(.78+.22*force)*(.64+.43*rise);
        q=vec2(position.x*shape.z,position.y);
        v=vec3(t,force,ring);
        vec3 p=at.xyz;
        p.x+=position.x*width;
        if(at.y==0.)p.y=hillY(p.x);
        p.y+=.034+.045*rise+height*q.y;
        p.z+=.17-q.y*ring*width*.5;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform float night,red;
      varying vec2 q;
      varying vec3 v;
      void main(){
        float t=v.x;
        float edge=.053*sin(14.*q.x+q.y)+.034*sin(25.*q.x-4.*q.y);
        float y=q.y+edge;
        float a;
        if(v.z<.5){
          float r=length(vec2(q.x*1.65+.32,y-.06));
          r=min(r,length(vec2(q.x*2.35-1.,y*1.37+.17)));
          r=min(r,length(vec2(q.x*3.1+2.01,y*1.6+.23)));
          a=1.-smoothstep(.42,1.,r);
        }else{
          float r=length(vec2(q.x,y))+.044*sin(q.x*17.+4.*q.y);
          a=1.-smoothstep(.05,.35,abs(r-.61));
          a*=.74+.2*sin(q.x*11.+3.*q.y)+.06*sin(q.x*23.);
        }
        float light=smoothstep(-.48,.29,y+.13*sin(q.x*9.));
        vec3 day=mix(vec3(.46,.40,.58),vec3(1.,.945,.9),light);
        vec3 moon=mix(vec3(.17,.18,.32),vec3(.46,.51,.68),light);
        vec3 col=mix(day,mix(moon,moon*vec3(1.,.62,.63),red),night);
        float fade=(1.-smoothstep(.09,1.,t))*(.45+.55*smoothstep(0.,.1,t));
        gl_FragColor=vec4(col,a*fade*(.78-.2*night)*v.y);
      }`});
  const mesh=new T.Mesh(g,m);
  mesh.layers.set(1);mesh.userData.span3=[-2,2];mesh.frustumCulled=false;
  mesh.visible=false;scene.add(mesh);
  return {mesh,at,shape};
}

function walker() {
  return {left:new T.Vector3(),right:new T.Vector3(),ready:false,surface:null,ground:false,landing:null,
    x:0,y:0,top:0,speed:0,swing:0,face:1};
}
export function createFoam(o) {
  const {mesh,at,shape}=foamBatch(o.scene,o.sky3), town=o.shared;
  const pool=Array.from({length:count},()=>({age:life,x:0,y:0,z:0,force:0,ring:0,face:1}));
  const first=walker(),second=walker(),left=new T.Vector3(),right=new T.Vector3();
  let next=0,lastBoss;

  function paved(x) {
    const stage=Math.abs(x)<town.uSpread.value?town.uStage.value:town.uFrom.value;
    return stage>=.5&&x>town.uTownL.value&&x<town.uTownR.value;
  }
  function press(surface,x,z,force,ring,face,age) {
    if(surface===GROUND){
      if(paved(x)||handAt(x/S)>0)return;
    }else x=Math.max(X(surface.x),Math.min(x,X(surface.x+surface.w)));
    const f=pool[next];
    next=(next+1)%count;
    f.x=x;f.y=Y(surface.y);f.z=z;f.force=force;f.ring=ring;f.face=face;f.age=age;
    return f;
  }
  function follow(w,h,q,dt) {
    if(!h||q.down||q.dodge>0||q.hurt>.67){w.ready=false;return;}
    const j=h.J,root=h.root.position,speed=Math.abs(q.vx);
    if(w.landing&&w.landing.age>=life)w.landing=null;
    const surface=q.ground&&(q.on===GROUND||RUINS.includes(q.on))?q.on:null;
    // In people.js the thighs swing in opposition, and the knees straighten a quarter
    // cycle later. Their difference crosses zero just as the forward heel comes down.
    const swing=j.legR.rotation.x-j.legL.rotation.x+.39*(j.shinL.rotation.x-j.shinR.rotation.x);
    // Both rigs end at the shin. The sole is 37 cm below that joint.
    left.set(0,-.37,.045).applyMatrix4(j.shinL.matrixWorld);
    right.set(0,-.37,.045).applyMatrix4(j.shinR.matrixWorld);
    if(!w.ready||Math.abs(root.x-w.x)>4||Math.abs(root.y-w.y)>4){
      w.top=root.y;w.landing=null;
    }else if(w.ground&&!q.ground&&q.vy<0&&w.surface){
      const shoe=w.left.y<w.right.y?w.left:w.right;
      press(w.surface,shoe.x,shoe.z,.83,1,w.face,0);
    }else if(!w.ground&&surface){
      const fall=clamp01((w.top-root.y)/6);
      w.landing=press(surface,(left.x+right.x)*.5,(left.z+right.z)*.5,.87+.29*fall,1,q.face,0);
    }else if(surface&&surface===w.surface&&speed>20&&q.catching<=0&&(swing<0)!==(w.swing<0)){
      const k=w.swing/(w.swing-swing),a=swing<0?w.left:w.right,b=swing<0?left:right;
      const force=.52+.53*clamp01(lerp(w.speed,speed,k)/TUNE.sprint);
      const x=lerp(a.x,b.x,k);
      // Blending out of the air pose can put the same foot down twice.
      if(!w.landing||Math.abs(w.landing.x-x)>.6)
        press(surface,x,lerp(a.z,b.z,k),force,0,q.face,dt*(1-k));
    }
    w.left.copy(left);w.right.copy(right);w.swing=swing;w.speed=speed;w.face=q.face;
    w.x=root.x;w.y=root.y;w.surface=surface;w.ground=q.ground;w.ready=true;
    w.top=q.ground?root.y:Math.max(w.top,root.y);
  }
  return {
    late(dt){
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
        if(f.age>=life)continue;
        at.setXYZW(n,f.x,f.y,f.z,f.age/life);
        shape.setXYZ(n++,f.force,f.ring,f.face);
      }
      mesh.visible=n>0;mesh.geometry.instanceCount=n;
      if(n)at.needsUpdate=shape.needsUpdate=true;
    }
  };
}
