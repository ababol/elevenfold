// Star flowers root at the cloud line and open as a fold lifts them.
import * as T from 'three';
import {shared,PHONE} from './mat.js';
import {X,rnd} from './kit.js';
import {uHills,HILLS} from './hills.js';
export function meadow(scene) {
  const pos=[],col=[],indices=[];
  function leaf(x,y,a,h,r,w,c,d) {
    const v=pos.length/3,dx=Math.cos(a),dz=Math.sin(a);
    pos.push(x,y,0,x+dx*r*.38-dz*w,y+h*.63,dz*r*.38+dx*w,
      x+dx*r*.38+dz*w,y+h*.57,dz*r*.38-dx*w,x+dx*r,y+h,dz*r);
    col.push(...c,...d,...c,...d);
    indices.push(v,v+1,v+2,v+2,v+1,v+3);
  }
  for(let i=0;i<13;i++) leaf(0,-.055,i*2.39,.17+rnd(i,2)*.29,.34,.046,[.044,.037,.122],i%3?[.077,.29,.315]:[.67,.23,.19]);
  const gold=[3.6,1.63,.37];
  leaf(0,0,0,.61,.09,.015,[.14,.056,.11],[1,.41,.13]);
  for(let i=0;i<7;i++)leaf(.09,.59,i*.898,.118,.146,.057,gold,[2.67,1.99,1.31]);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(indices);
  const player=new T.Vector2();
  const mat=new T.ShaderMaterial({name:'Star flowers',vertexColors:true,side:T.DoubleSide,uniforms:{t:shared.uTime,night:shared.uNight,uHills,player:{value:player}},
    vertexShader:`
    ${HILLS}
    uniform vec2 player;
    uniform float t,night;
    centroid varying vec3 c;
    void main(){
      vec3 at=instanceMatrix[3].xyz;
      float h=hillY(at.x),d=at.x-player.x;
      vec3 v=position;
      if(v.y>.56)v.xz=(v.xz-vec2(.09,0.))*(.76+.74*smoothstep(0.,2.,h))+vec2(.09,0.);
      v.x+=v.y*v.y*(.18*sin(t*1.7+at.x*4.)+.64*player.y*exp(-2.*d*d));
      vec3 q=(instanceMatrix*vec4(v,1.)).xyz;
      q.y+=h*(at.z>1.? .27:.81);
      c=color*mix(vec3(1.),vec3(.39,.48,.85),night*step(color.r,1.))*(1.+h*.23);
      gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);
    }`,
    fragmentShader:'centroid varying vec3 c;void main(){gl_FragColor=vec4(clamp(c,0.,4.),1.);}'});
  const m=new T.InstancedMesh(g,mat,512),d=new T.Object3D();
  scene.add(m);m.frustumCulled=false;
  return {
    plant(x,r){
      m.count=0;
      for(let j=Math.floor(x-r);j<x+r;j++){
        const density=(j>237?.26:j>30&&j<90?.93:.54)*(PHONE?.76:1);
        if(rnd(j,33)>density)continue;
        for(let i=0;i<3;i++){
          const side=i===2;
          d.position.set(j+.64*rnd(j,i),side?.07:.31,side?1.95:-1-rnd(j,4)*.8);
          d.rotation.y=rnd(i,j)*6.28;d.scale.setScalar((side?.62:1.04)*(.48+rnd(j+i,5)));
          d.updateMatrix();m.setMatrixAt(m.count++,d.matrix);
        }
      }
      m.instanceMatrix.needsUpdate=true;
    },
    pass(){player.set(X(p.x),Math.max(-1,Math.min(1,p.vx/120)));}
  };
}

// A step depresses the near crests. The light at its centre goes out before the rim closes.
export function tracks(W) {
  const feet=Array.from({length:12},()=>new T.Vector4(-999,0,0,0));
  const walkers=Array.from({length:10},()=>({who:null,x:0,stamp:null}));
  W.cloud.uniforms.feet.value=feet;
  let next=0;
  function step(o,index) {
    const w=walkers[index],x=X(o.x);
    if(w.who!==o){w.who=o;w.stamp=null;}
    if(!o.ground||Math.abs(o.y-floorAt(o.x))>3){w.stamp=null;return;}
    if(w.stamp&&Math.abs(w.x-x)<.59&&w.stamp.x===w.x){
      w.stamp.w=Math.max(w.stamp.w,.54);return;
    }
    const f=feet[next++%12];
    w.x=x;w.stamp=f;
    f.set(x,0,index?.61:1,1);
  }
  return (dt,fresh)=>{
    for(const f of feet)f.w=fresh?0:Math.max(0,f.w-dt*1.04);
    if(fresh)for(const w of walkers)w.stamp=null;
    step(p,0);
    let i=1;
    for(const o of mobs)if(!o.dead&&Math.abs(o.x-p.x)<166){
      step(o,i++);if(i===walkers.length)break;
    }
  };
}

// A single flock of distant birds crosses a nearer drift of petals, seeds and petals on the water.
export function drift(scene) {
  const m=new T.ShaderMaterial({name:'Petals',side:T.DoubleSide,uniforms:{t:shared.uTime,night:shared.uNight},
    vertexShader:`
      uniform float t,night;
      varying vec3 c;
      void main(){
        float i=float(gl_InstanceID),u=instanceColor.x,v=instanceColor.y;
        vec3 p=position;
        float phase=t*2.+i;
        float x=cameraPosition.x+mod(37.*u+t*.41-cameraPosition.x,37.)-18.5;
        if(i<11.){
          p.x*=.88;p.y=.034*p.y+abs(p.x)*(.41+.44*sin(phase*3.));
          p+=vec3(cameraPosition.x+mod(90.-t*1.96-cameraPosition.x,99.)-50.+i*1.28,7.6+abs(i-5.)*.46+.31*sin(phase),-41.+v*6.);
          c=vec3(1.5,1.35,1.18)*(1.-night*.75);
        }else if(i<53.){
          p*=vec3(.132,.043,.1);p+=vec3(x,-.29+.009*sin(phase),3.+v*6.);
          c=vec3(.97,.28,.26)*(1.-night*.68);
        }else{
          bool seed=i>98.;
          p*=seed?vec3(.014,.047,.03)*(1.+sin(phase)):vec3(.108,.063,.1);
          float a=phase+u;
          p.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xy;
          p+=vec3(x+sin(i+.8*t),mod(v*8.-.38*t,8.)-.6,-5.+fract(i*.433)*6.);
          c=seed?vec3(3.4,1.89,.71):vec3(1.1,.19,.29)*(1.-night*.61);
        }
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:'varying vec3 c;void main(){gl_FragColor=vec4(c,1.);}'});
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute([-.65,0,0,0,.54,0,0,-.45,0,.65,.14,0],3));
  geo.setIndex([0,2,1,1,2,3]);
  const mesh=new T.InstancedMesh(geo,m,PHONE?122:171),seed=new T.Color();
  // The positions follow the camera, so the backdrop must keep the flock together.
  for(let i=0;i<mesh.count;i++)mesh.setColorAt(i,seed.setRGB(rnd(i,56),rnd(i,91),0));
  mesh.frustumCulled=false;scene.add(mesh);
}
