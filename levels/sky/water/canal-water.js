// Water, lava or oil in a canal, with a real mirror image. Made by Astra 6.3 for level 3, usable in any level.
//   const water = createLiquid(THREE, {preset: 'silver', x: 0, length: 40, farZ: 2.38, nearZ: 9.6, y: -.32, own: false, most: [960, 640]}); scene.add(water.mesh);
//   every picture, before the scene is drawn: water.update(dt, camera); water.mirror(renderer, scene, camera);
// own: false = the game calls mirror() itself, before it draws into its own buffer (changing buffers in the middle of a picture is slow on Apple's graphics chips). most: widest mirror image for high and medium, in pixels.
// Reflection clipping adapted from three.js Reflector, using Lengyel's oblique plane.
/**
 * @license
 * Copyright 2010-2025 Three.js Authors
 * SPDX-License-Identifier: MIT
 */
const liquids = {
  // bed, sky, reflected light, mirror weight, speed, wave slope, crust
  silver: [0x11324b,0x93bed1,0xc0e2f4,.76,1,1,0],
  dusk:   [0x482034,0xef9767,0xffbd83,.57,.79,1.08,0],
  lava:   [0x21161c,0x9d522d,0xff8a40,.62,.23,.41,1],
  // Liquid starlight (Arnaud's pick for The Sleeping Hills, 28 December 2026): bed, dusk glow, blue. Its light is a painting, stars.webp.
  stars:  [0x0f2a86,0xffffff,0x6db2ff,.6,1,.5,-1],
  oil:    [0x1d1410,0xae7431,0xe89c34,.32,.29,.64,0]
}
const vertexShader = `
#include <fog_pars_vertex>
uniform mat4 reflected;
varying vec4 projective;
varying vec3 world;
void main(){
  vec4 w=modelMatrix*vec4(position,1.);
  world=w.xyz;
  projective=reflected*w;
  vec4 mvPosition=viewMatrix*w;
  gl_Position=projectionMatrix*mvPosition;
  #include <fog_vertex>
}`
const fragmentShader = `
#include <common>
#include <fog_pars_fragment>
varying vec4 projective;
varying vec3 world;
uniform sampler2D reflection,starlight;
uniform vec3 deep, sky, tint, radiance[12];
uniform vec4 bounds, style, rings[12], lamps[12];
uniform int lampCount;
uniform bool painted;
uniform float time;
vec2 hash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.xx+q.yz)*q.zy);
}
float noise2(vec2 p){
  vec2 i=floor(p),u=fract(p);
  u=u*u*(3.-2.*u);
  return mix(mix(hash(i).x,hash(i+vec2(1,0)).x,u.x),
    mix(hash(i+vec2(0,1)).x,hash(i+1.).x,u.x),u.y);
}
float fissure(vec2 p){
  vec2 d=vec2(8.);
  for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
    vec2 k=vec2(x,y);
    vec2 a=k+.03+.94*hash(floor(p)+k)-fract(p);
    float h=dot(a,a);
    d=vec2(min(d.x,h),min(d.y,max(d.x,h)));
  }
  return sqrt(d.y)-sqrt(d.x);
}
// The painted stream lies on the water as the camera sees it: stars stay round and upright at
// the edges of the picture too. 13.5 by 3.2 metres; every other piece is a mirror image.
vec3 starPicture(vec2 q){return texture2D(starlight,vec2(q.x/13.5,1.-q.y/3.2)).rgb;}
vec3 stream(vec2 p,vec2 slope){
  float near=(cameraPosition.z-bounds.x)/max(1.,cameraPosition.z-p.y);
  vec2 q=vec2(cameraPosition.x+(p.x-cameraPosition.x)*near,(cameraPosition.y-world.y)*(near-1.));
  float shown=1.-smoothstep(2.9,3.15,q.y);
  q+=vec2(time*.14,0.)+slope*vec2(.045,.03);
  // The mist flows a little faster than the stars that lie in it.
  vec2 flow=.03*vec2(sin(q.y*4.+time*.5+q.x*.6),sin(q.x*1.3-time*.6));
  vec3 a=starPicture(q+flow*.4),b=starPicture(q+vec2(time*.09+5.3,.04)+flow);
  float white=min(a.r,min(a.g,a.b)),bright=max(a.r,max(a.g,a.b));
  float twinkle=mix(1.,.5+noise2(q*vec2(2.1,3.)+vec2(time*.9,-time*.7)),smoothstep(.12,.5,bright));
  vec3 light=a*(.85+1.9*smoothstep(.05,.45,white))*twinkle;
  light+=.30*max(vec3(0.),b-3.*min(b.r,b.g));
  return light*mix(vec3(1.),sky,.65)*shown;
}
void main(){
  vec2 p=world.xz;
  float t=time*style.y;
  float nearBank=smoothstep(bounds.x,bounds.y,p.y);
  float edge=min(min(p.y-bounds.x,bounds.y-p.y),min(p.x-bounds.z,bounds.w-p.x));
  vec3 eye=normalize(cameraPosition-world);
  float a=noise2(p*vec2(1.63,6.1)+vec2(-.32,.56)*t);
  float b=noise2(p*vec2(3.84,16.3)+vec2(.46,-.85)*t+2.*a);
  float grain=noise2(p*vec2(8.,32.)+.71*t);
  float wave=(a-.5)+.57*(b-.5)+.18*(grain-.5);
  float front=mod(p.x-1.65*t+12.,24.)-12.;
  float swell=exp(-.47*front*front)*sin(4.*front+.53*p.y);
  vec2 slope=vec2((b-.5)*.49+.43*swell,wave+.19*swell)*style.z;
  float crest=0.;
  for(int i=0;i<12;i++){
    vec4 r=rings[i];
    if(r.w<=0.)continue;
    vec2 delta=p-r.xy;
    float dist=length(delta);
    float q=dist-1.04*r.z;
    float amp=r.w*exp(-q*q*16.-1.21*r.z)*smoothstep(0.,.11,r.z);
    slope+=amp*cos(q*(29.+7.*q))*delta/max(.01,dist);
    crest+=amp*pow(max(0.,cos(q*(29.+7.*q))),5.);
  }
  float fresnel=.43+.57*pow(1.-clamp(eye.y+.047*slope.y,0.,1.),2.);
  vec3 colour;
  if(painted){
    float pool=noise2(vec2(p.x*.74+wave*.14,p.y*.134));
    colour=mix(deep,sky,(.64-.47*nearBank)*(.09+1.24*pool*pool+.28*wave));
  }else{
    vec2 uv=projective.xy/projective.w*.5+.5;
    uv+=slope*vec2(.008,.015)*(.63+.65*nearBank);
    vec2 blur=vec2(0.,.0007+.0026*nearBank);
    vec3 mirrored=.56*texture2D(reflection,uv).rgb+.22*(texture2D(reflection,uv-blur).rgb+texture2D(reflection,uv+blur).rgb);
    mirrored=mirrored/(1.+.42*mirrored);
    if(style.w<-.5){
      // Sky and clouds sink into the deep blue. What stands on the bank shines through in violet.
      float airy=smoothstep(-.04,.16,(mirrored.b-mirrored.r)/max(mirrored.b,.01))*smoothstep(.22,.42,mirrored.b);
      colour=mix(deep*(1.-.45*nearBank),mirrored*vec3(.80,.74,1.12),style.x*mix(1.3,.12,airy)*(1.-.3*nearBank));
    }else{
      colour=mix(deep,mirrored*mix(vec3(1.),tint,.52),style.x*fresnel*(1.-.32*nearBank));
      colour+=sky*(.022+.018*wave);
    }
  }
  for(int i=0;i<12;i++){
    if(i>=lampCount)break;
    vec4 l=lamps[i];
    vec2 ray=cameraPosition.xz-l.xz;
    float k=(l.y-world.y)/max(.001,l.y+cameraPosition.y-2.*world.y);
    vec2 offset=p-l.xz-k*ray;
    vec2 axis=normalize(ray+vec2(.0001));
    float across=dot(offset,vec2(axis.y,-axis.x))+.32*wave+.045*sin(p.y*6.+a);
    float along=dot(offset,axis);
    float streak=exp(-abs(across)*7.4-abs(along)*.62);
    colour+=radiance[i]*l.w*streak*(.19+1.42*smoothstep(.04,.64,wave));
  }
  if(style.w<-.5){
    colour*=.86+.4*(a-.35);
    colour+=stream(p,slope)+tint*.5*crest;
  }else
  colour+=tint*(.015+.025*wave+.055*smoothstep(.39,.8,wave)+.29*crest+.016*swell);
  if(style.w>.5){
    vec2 plate=p*.52+vec2(.12+.095*t,.26)+.24*noise2(p*.89)+.053*noise2(2.1*p)+.018*wave;
    float gap=fissure(plate);
    float seam=exp(-88.*gap)*smoothstep(.07,.65,noise2(.86*p+.3));
    float crust=smoothstep(.12,.43,gap+.08*a);
    colour/=1.+.21*colour;
    colour*=mix(vec3(1.,.73,.46),vec3(.39,.34,.31),crust);
    colour+=tint*(.6*seam+.053*exp(-16.*gap)+.008*a);
  }
  colour*=.69+.31*smoothstep(0.,.29,edge);
  colour+=tint*(.28+.17*a)*exp(-abs(edge-.042-.031*wave)*52.)*(style.w<-.5?.4:1.);
  gl_FragColor=vec4(colour,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`

let reflecting=false
export function createLiquid(T,{preset='silver',length=40,farZ=2.38,nearZ=9.6,y=-.32,
  x=0,quality='high',layers=1,own=true,most=[4096,4096]}={}){
  const [bed,sky,tint,weight,speed,amplitude,crust]=liquids[preset]
  const vecs=Type=>Array.from({length:12},()=>new Type())
  const rings=vecs(T.Vector4), lamps=vecs(T.Vector4), radiance=vecs(T.Color)
  for(const r of rings)r.w=0
  const reflected=new T.Matrix4(), size=new T.Vector2(), viewport=new T.Vector4()
  const u=T.UniformsUtils.clone(T.UniformsLib.fog)
  const values={deep:new T.Color(bed),sky:new T.Color(sky),tint:new T.Color(tint),
    style:new T.Vector4(weight,speed,amplitude,crust),bounds:new T.Vector4(farZ,nearZ,x-length/2,x+length/2),
    reflected,reflection:null,starlight:null,time:0,painted:false,rings,lamps,radiance,lampCount:0}
  for(const name in values)u[name]={value:values[name]}
  const material=new T.ShaderMaterial({uniforms:u,vertexShader,fragmentShader,fog:true})
  const mesh=new T.Mesh(new T.PlaneGeometry(length,nearZ-farZ).rotateX(-Math.PI/2),material)
  mesh.position.set(x,y,(farZ+nearZ)/2)
  mesh.name='canal-'+preset
  const virtual=new T.PerspectiveCamera(), direction=new T.Vector3(), plane=new T.Plane()
  const clip=new T.Vector4(),corner=new T.Vector4()
  const targets={high:null,medium:null}
  let target=null, next=0, frame=0, last=-1
  // Local upward bounce near the player. Keep the light count independent of level length.
  const bounce=crust>0?new T.PointLight(0xff833d,5,8,1.12):null
  if(bounce){mesh.add(bounce);bounce.position.set(0,.47,(farZ-nearZ)*.5+1.12)}
  function setQuality(q){
    if(q!=='low'&&q!=='medium'&&q!=='high')throw Error('Unknown liquid quality')
    quality=q
    u.painted.value=q==='low'
    // Keep storage across switches. First use is lazy unless prepare() runs.
    target=q==='low'?null:(targets[q]??=Object.assign(new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType}),{again:true}))
    u.reflection.value=target?.texture??null
    last=-1
  }
  setQuality(quality)
  function positionMirror(camera){
    virtual.layers.mask=layers
    virtual.position.setFromMatrixPosition(camera.matrixWorld)
    virtual.position.y=2*y-virtual.position.y
    virtual.up.setFromMatrixColumn(camera.matrixWorld,1).normalize()
    virtual.up.y*=-1
    direction.setFromMatrixColumn(camera.matrixWorld,2).normalize()
    direction.y*=-1
    virtual.lookAt(direction.negate().add(virtual.position))
    virtual.near=camera.near
    virtual.far=camera.far
    virtual.updateMatrixWorld()
    const projection=virtual.projectionMatrix.copy(camera.projectionMatrix)
    reflected.multiplyMatrices(projection,virtual.matrixWorldInverse)
    plane.setComponents(0,1,0,-y).applyMatrix4(virtual.matrixWorldInverse)
    clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant)
    corner.set(Math.sign(clip.x),Math.sign(clip.y),1,1).applyMatrix4(camera.projectionMatrixInverse)
    clip.multiplyScalar(2/clip.dot(corner))
    const e=projection.elements
    e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1;e[14]=clip.w
    virtual.projectionMatrixInverse.copy(projection).invert()
  }
  function sizeMirror(renderer){
    renderer.getDrawingBufferSize(size)
    const high=quality==='high',div=Math.max(high?2:3,size.x/most[high?0:1])
    const w=Math.max(1,Math.ceil(size.x/div)),h=Math.max(1,Math.ceil(size.y/div))
    if(target.width!==w||target.height!==h){
      target.setSize(w,h)
      last=-1
    }
  }
  // Draws the mirror image; true if it did.
  function mirror(renderer,scene,camera){
    if(!target||reflecting)return false
    sizeMirror(renderer)
    if(quality==='medium'&&last>=0&&frame-last<2)return false
    positionMirror(camera)
    const prev=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),level=renderer.getActiveMipmapLevel()
    const xr=renderer.xr.enabled,shadow=renderer.shadowMap,auto=shadow.autoUpdate,dirty=shadow.needsUpdate
    renderer.getCurrentViewport(viewport)
    mesh.visible=false
    reflecting=true
    try{
      renderer.xr.enabled=false
      shadow.autoUpdate=shadow.needsUpdate=false
      renderer.setRenderTarget(target)
      renderer.state.buffers.depth.setMask(true)
      renderer.clear()
      renderer.render(scene,virtual)
      last=frame
    }finally{
      reflecting=false
      mesh.visible=true
      shadow.autoUpdate=auto
      shadow.needsUpdate=dirty
      renderer.xr.enabled=xr
      renderer.setRenderTarget(prev,face,level)
      renderer.state.viewport(viewport)
    }
    return true
  }
  if(own)mesh.onBeforeRender=(renderer,scene,camera)=>{mirror(renderer,scene,camera)}
  // Run at load time after adding lights and actors. Draw into a private
  // framebuffer so late driver work (uploads and pipeline variants) runs too.
  async function prepare(renderer,scene,camera){
    const original=quality
    const scratch=new T.WebGLRenderTarget(96,54)
    const savedViewport=new T.Vector4()
    function offscreen(buffer,work){
      const prev=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),level=renderer.getActiveMipmapLevel()
      const xr=renderer.xr.enabled
      renderer.getCurrentViewport(savedViewport)
      try{
        renderer.xr.enabled=false
        renderer.setRenderTarget(buffer)
        return work()
      }finally{
        renderer.setRenderTarget(prev,face,level)
        renderer.state.viewport(savedViewport)
        renderer.xr.enabled=xr
      }
    }
    try{
      scene.updateMatrixWorld(true)
      camera.updateWorldMatrix(true,false)
      positionMirror(camera)
      for(const q of ['medium','high']){
        setQuality(q)
        sizeMirror(renderer)
        renderer.initRenderTarget(target)
      }
      // Both mirror tiers use the same linear program. Also compile the
      // output transform for games that draw straight to the canvas.
      await offscreen(target,()=>renderer.compileAsync(scene,virtual))
      await offscreen(null,()=>renderer.compileAsync(mesh,camera,scene))
      offscreen(scratch,()=>{
        for(const q of ['low','medium','high']){
          setQuality(q)
          renderer.clear()
          renderer.render(scene,camera)
        }
      })
      // Fence the warm-up draws without blocking the browser's main thread.
      await renderer.readRenderTargetPixelsAsync(scratch,0,0,1,1,new Uint8Array(4))
    }finally{
      setQuality(original)
      scratch.dispose()
    }
  }
  return {mesh,setQuality,prepare,mirror,uniforms:u,
    update(dt,camera){
      frame++
      u.time.value+=dt
      for(let i=0;i<12;i++){
        const r=rings[i]
        if(r.w>0&&(r.z+=dt)>4)r.w=0
      }
      if(bounce&&camera)bounce.position.x=T.MathUtils.clamp(camera.matrixWorld.elements[12]-x,-length/2,length/2)
    },
    ripple(x,z,strength=1){
      rings[next].set(x,z,0,strength)
      next=(next+1)%12
    },
    glow(list){
      u.lampCount.value=Math.min(list.length,12)
      for(let i=0;i<u.lampCount.value;i++){
        const l=list[i]
        lamps[i].set(l.x,l.y,l.z,l.strength??1)
        radiance[i].set(l.colour)
      }
    },
    dispose(){
      mesh.removeFromParent()
      mesh.geometry.dispose()
      material.dispose()
      targets.high?.dispose()
      targets.medium?.dispose()
      bounce?.dispose()
    }
  }
}
