import * as T from 'three';
import {PHONE} from './mat.js';

// Two consecutive half-float exponents carry 11 exact bits of velocity.
// At 3/4 coverage mixing with opaque alpha (+1) always resolves positive.
const previous = {value:new T.Matrix4()}, viewport = {value:new T.Vector2()};
export function trackSkin(s, shift = null) {
  if (PHONE) return;
  Object.assign(s.uniforms,{previous,viewport,shift});
  s.vertexShader=s.vertexShader.replace('#include <common>', `#include <common>
    varying vec4 oldClip; uniform mat4 previous; ${shift?'uniform vec3 shift;':''}`)
    .replace('#include <project_vertex>', `#include <project_vertex>
    #ifdef USE_SKINNING
      float start=float(textureSize(boneTexture,0).x);
      vec4 ids=skinIndex+start*start*.25;
      mat4 pose=getBoneMatrix(ids.x)*skinWeight.x;
      if(skinWeight.y>0.)pose+=getBoneMatrix(ids.y)*skinWeight.y;
      if(skinWeight.z>0.)pose+=getBoneMatrix(ids.z)*skinWeight.z;
      if(skinWeight.w>0.)pose+=getBoneMatrix(ids.w)*skinWeight.w;
      oldClip=previous*pose*bindMatrix*vec4(position,1.);
    #else
      oldClip=previous*(modelMatrix*vec4(transformed,1.)${shift?'+vec4(shift,0.)':''});
    #endif`);
  const end=s.fragmentShader.includes('#include <dithering_fragment>')?'#include <dithering_fragment>':'#include <opaque_fragment>';
  s.fragmentShader=s.fragmentShader.replace('#include <common>', `#include <common>
    varying vec4 oldClip; uniform vec2 viewport;`)
    .replace(end, `${end}
      vec2 speed=gl_FragCoord.xy-(oldClip.xy/max(.001,oldClip.w)*.5+.5)*viewport;
      vec2 code=round(clamp(sign(speed)*sqrt(abs(speed))*vec2(4.,2.8),vec2(-31,-15),vec2(31,15)))+vec2(31,15);
      float bits=code.x+64.*code.y;
      gl_FragColor.a=bits<1024.?-(1024.+bits)/16384.:-bits/8192.;`);
}

// The arrow pool reorders itself. Follow the projectile, not its slot.
const tips=new WeakMap();
export function arrowMotion(root) {
  if(PHONE)return;
  const shift={value:new T.Vector3()}, copies=new Map();
  root.traverse(o=>{
    if(!o.isMesh)return;
    const source=o.material;
    if(!copies.has(source)){
      const m=source.clone();
      m.onBeforeCompile=(s,r)=>{ source.onBeforeCompile(s,r); trackSkin(s,shift); };
      m.customProgramCacheKey=()=> 'projectile:'+source.customProgramCacheKey();
      copies.set(source,m);
    }
    o.material=copies.get(source);
  });
  root.userData.motion=(arrow,tip)=>{
    const was=tips.get(arrow);
    shift.value.subVectors(was||tip,tip);
    if(was)was.copy(tip); else tips.set(arrow,tip.clone());
  };
}

// Both poses travel in the same bone upload, before the mirror or shadow pass.
export function savePose(s) {
  if (!s.boneTexture) s.computeBoneTexture();
  const im=s.boneTexture.image;
  if(im.width===im.height) {
    s.boneTexture.dispose(); // May have been allocated already by shader warm-up.
    const data=new Float32Array(im.data.length*2);
    data.set(im.data); im.height*=2; im.data=s.boneMatrices=data;
  }
  im.data.copyWithin(im.data.length/2,0,im.data.length/2);
}

const resolve=`
uniform sampler2D frame,history,zbuf;
uniform mat4 reprojection;
uniform vec2 px,jitter;
uniform float trust,shutter;
void main(){
  vec4 a=texelFetch(frame,ivec2(gl_FragCoord.xy),0);
  float z=texture2D(zbuf,v).x;
  vec4 p=reprojection*vec4(vec3(v,z)*2.-1.,1.);
  vec2 velocity=v-(p.xy/p.w*.5+.5);
  // MSAA averages alpha at a silhouette. Never decode a partly covered
  // vector as motion across the background.
  bool actor=a.a<=-.0625;
  bool partial=!actor&&a.a<.96;
  float edge=smoothstep(.00022,.0012,fwidth(z));
  if(actor){
    float packedSpeed=round(a.a>-.125?-a.a*16384.-1024.:-a.a*8192.);
    vec2 k=(vec2(mod(packedSpeed,64.),floor(packedSpeed/64.))-vec2(31,15))/vec2(4.,2.8);
    velocity=k*abs(k)*px;
  }
  vec2 uv=v-velocity;
  vec4 h=texture2D(history,uv);
  vec3 c=max(a.rgb,vec3(0.));
  vec3 l=texture2D(frame,v-vec2(px.x,0)).rgb;
  vec3 r=texture2D(frame,v+vec2(px.x,0)).rgb;
  vec3 u=texture2D(frame,v+vec2(0,px.y)).rgb;
  vec3 d=texture2D(frame,v-vec2(0,px.y)).rgb;
  vec3 lo=min(c,min(min(l,r),min(u,d))), hi=max(c,max(max(l,r),max(u,d)));
  vec3 mean=(l+r+u+d+c*2.)/6.;
  vec3 span=(hi-lo)*.43+.002;
  vec3 old=clamp(h.rgb,max(lo,mean-span),min(hi,mean+span));
  float valid=trust*float(all(lessThan(abs(uv-.5),vec2(.5))));
  float error=abs(h.a-(1.-p.z/p.w)*.5);
  valid*=1.-mix(.45,.98,smoothstep(.35,2.,length((velocity-jitter)/px)))*smoothstep(.00035,.002,error);
  vec2 travel=(velocity-jitter)/px;
  float speed=max(0.,length(travel)-.23);
  float change=length(c-old)/(.16+length(c));
  float weight=partial?0.:valid*(actor?.42:.55)*(1.-edge*.48)*(1.-mix(.15,.83,smoothstep(.48,2.,speed))*smoothstep(.23,.9,change));
  // Restore detail lost to repeated bilinear reprojection, bounded by the current footprint.
  vec3 color=mix(clamp(c+(c-mean)*(actor?.08:.34),lo,hi),old,weight);
  // Suppress isolated dark samples of the thin animated outline.
  if(partial||actor)color+=max(vec3(0.),min(min(l,r),min(u,d))-color)*.63;
  // A short centred exposure. Never borrow a bright background for a dark face.
  if(shutter>.0 && !partial && speed>.75 && edge<.2) {
    vec2 delta=travel*px*min(actor?.095:.18,(actor?1.2:2.6)/speed);
    vec3 streak=(texture2D(frame,v+delta).rgb+texture2D(frame,v-delta).rgb)*.5;
    color=mix(color,clamp(streak,lo,hi),smoothstep(.75,3.,speed)*(actor?.14:.32));
  }
  gl_FragColor=vec4(color,1.-z);
}`;
const pattern=[[0,-.167],[-.25,.167],[.25,-.389],[-.375,-.056],[.125,.278],[-.125,-.278],[.375,.056],[-.4375,.389]];
export class Temporal {
  constructor(pass) {
    const target=()=>new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,depthBuffer:false});
    this.read=target(); this.write=target();
    this.pos=new T.Vector3(); this.rotation=new T.Quaternion(); this.step=0;
    this.matrix=new T.Matrix4(); this.stable=new T.Matrix4(); this.offset=new T.Vector2();
    this.material=pass(resolve,{frame:{},history:{},zbuf:{},reprojection:{value:new T.Matrix4()},
      px:{value:new T.Vector2()},jitter:{value:new T.Vector2()},trust:{value:0},shutter:{value:0}});
  }
  size(w,h) {
    this.read.setSize(w,h); this.write.setSize(w,h); this.valid=false;
    viewport.value.set(w,h); this.material.uniforms.px.value.set(1/w,1/h);
  }
  begin(camera,cut) {
    camera.updateMatrixWorld();
    this.valid=this.valid && !cut && this.pos.distanceTo(camera.position)<2.5 &&
      this.rotation.angleTo(camera.quaternion)<.12 && Math.abs(camera.fov-this.fov)<3;
    this.fov=camera.fov; this.pos.copy(camera.position); this.rotation.copy(camera.quaternion);
    const j=pattern[this.step++%8], lens=camera.projectionMatrix;
    this.stable.copy(lens);
    const u=this.material.uniforms;
    u.jitter.value.copy(this.offset).negate();
    this.offset.set(j[0]*.47,j[1]*.47).multiply(u.px.value); u.jitter.value.add(this.offset);
    lens.elements[8]-=2*this.offset.x; lens.elements[9]-=2*this.offset.y;
    this.matrix.multiplyMatrices(lens,camera.matrixWorldInverse);
    if(!this.valid)previous.value.copy(this.matrix);
    u.reprojection.value.copy(this.matrix).invert().premultiply(previous.value);
  }
  end(screen,camera) {
    camera.projectionMatrix.copy(this.stable);
    previous.value.copy(this.matrix);
    const u=this.material.uniforms;
    u.frame.value=screen.main.texture; u.zbuf.value=screen.main.depthTexture;
    u.history.value=this.read.texture; u.trust.value=this.valid?1:0;
    u.shutter.value=screen.tier===0 && this.valid ? 1:0;
    screen.pass(this.material,this.write);
    this.valid=true; [this.read,this.write]=[this.write,this.read];
    return this.read.texture;
  }
}
