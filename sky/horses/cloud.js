// Bake a depth relief once per cloud species. R,G hold normal lighting
// and sky visibility, B is optical depth, A is coverage.
import * as T from 'three'
const cache=new Map()
function relief(seed,rnd){
 if(cache.has(seed))return cache.get(seed)
 const R=rnd(seed), w=768,h=384,d=new Float32Array(w*h),pixels=new Uint8Array(w*h*4)
 function puff(x,y,z,r,depth){
   for(let j=Math.max(0,Math.floor(y-r));j<=y+r&&j<h;j++)for(let i=Math.max(0,Math.floor(x-r));i<=x+r&&i<w;i++){
     let a=r*r-(x-i)**2-(y-j)**2
     if(a<0)continue
     let k=i+j*w,v=z+Math.sqrt(a),s=Math.max(0,1-Math.abs(d[k]-v)/9)
     d[k]=Math.max(d[k],v)+2.25*s*s
   }
   if(!depth)return
   for(let i=0;i<10;i++){
    const a=6.28*R(),b=R()*.94+.06,l=Math.sqrt(1-b*b)*r
    puff(x+Math.cos(a)*l*.91,y+Math.sin(a)*l*.89,z+b*r*.86,r*(.16+.255*R()),depth-1)
   }
 }
 if(seed>=50){
   // A breaker in section. The lip doubles back over a hollow throat.
   for(let i=0;i<35;i++){
     let t=i/34,a=t*2.5
     puff(75+620*t,46+18*Math.sin(a*2),0,49+R()*28,2)
   }
   for(let i=0;i<22;i++){
     let t=i/21
     puff(331+365*t,280-234*t**1.39,4,36+71*Math.sin(2.84*t),3)
     if(t>.12)puff(351+242*t,203-139*t,28,76+29*R(),3)
   }
   for(let i=0;i<34;i++){
     let a=i/33*3.48-.88,r=117-i*1.76
     puff(292+Math.cos(a)*r*1.42,200+Math.sin(a)*r*1.21,54-i*.83,62-i*1.54+R()*11,3)
   }
 }else for(let i=-5;i<=5;i++){
   let size=1-Math.abs(i)/6,r=43+size*(34+R()*46)
   puff(384+i*59,112+.81*r+R()*24,-9,r,3)
 }
 for(let j=1;j<h-1;j++)for(let i=1;i<w-1;i++){
   const k=i+j*w,v=d[k]
   if(!v)continue
   let x=0,y=0,light=0
   for(const s of [1,3,7,15]){
     x+=(d[k-s]-d[k+s])/(8*s)
     y+=((d[k-w*s]||0)-(d[k+w*s]||0))/(8*s)
   }
   for(let s=5;s<230;s=Math.ceil(s*1.35)){
     if(i<s||j+.61*s>=h)break
     light=Math.max(light,(d[k-s+w*Math.floor(.61*s)]-v+.32*s)/(s+14))
   }
   pixels[4*k]=127+124*(-.82*x+.57*y)/Math.hypot(x,y,1)
   pixels[4*k+1]=255*Math.exp(-2.8*light)
   pixels[4*k+2]=Math.min(255,1.66*v)
   pixels[4*k+3]=255*Math.min(1,v/8)
 }
 const tex=new T.DataTexture(pixels,w,h)
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true
 cache.set(seed,tex);return tex
}
const noise=`
float hash(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float f(vec2 p){return n(p)*.51+n(p*2.15)*.27+n(p*4.38)*.15+n(p*9.12)*.07;}`
// Position in metres. hot is local uv and intensity. air mixes in distance colour.
export function bank({stage,add,rnd},x,y,z,w,h,seed=1,air=0,sun=1,tint='#efbbad',road=null){
 const hot=new T.Vector3(.5,.4,0)
 const mesh=add(new T.Mesh(new T.PlaneGeometry(w,h),new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  defines:road?{SHORE:1}:{},uniforms:{...road,t:stage.uT,tex:{value:relief(seed,rnd)},air:{value:air},hot:{value:hot},sun:{value:sun},tint:{value:new T.Color(tint)},fade:{value:1}},
  vertexShader:'varying vec2 p;varying vec3 world; void main(){p=uv;world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 p;uniform float t,air,sun,fade;uniform vec3 hot,tint;uniform sampler2D tex;
  #ifdef SHORE
   varying vec3 world;
   uniform vec4 contact[10],pulse;
   uniform vec3 glow;
   uniform float span,top,drift;
  #endif
  ${noise}
  void main(){
    vec2 a=p*vec2(2.,1.);vec2 q=a*20.-vec2(.13,.04)*t;
    float v=f(q),b=f(q*2.7+v);
    vec2 uv=p+.041*vec2(.5,1.)*(vec2(v,f(q+16.))-.5)+.011*(b-.5);
    #ifdef SHORE
    // Project the contact onto each piece of the bank along the camera ray.
    vec3 ray=world-cameraPosition;
    vec2 foot=world.xz-ray.xz*world.y/min(-.14,ray.y);
    float heat=0.,shadow=0.,depth=0.;
    uv.x+=drift*sin(.72*t+world.x+world.z);
    for(int i=0;i<10;i++){
      vec4 c=contact[i];
      if(c.z<=0.)break;
      float r=length(foot-c.xy)/c.z+.34*(b-.5);
      float near=exp(-2.*abs(world.y)),d=length(world.xz-c.xy)/c.z;
      float w=min(1.,abs(c.w)*2.);
      shadow+=w*near*exp(-1.48*r*r);
      depth+=w*.105*exp(-1.45*d*d);
      heat+=max(0.,c.w)*near*(.89*exp(-2.9*r*r)+.54*exp(-10.*abs(r-.69)));
    }
    uv.y+=depth/span;
    #endif
    vec4 m=texture2D(tex,uv);
    float alpha=smoothstep(.0,.082,min(p.x,1.-p.x))*m.a*smoothstep(.0,.11,m.b+.11*(b-.46))*smoothstep(.0,.147,min(p.y,1.-p.y));
    if(alpha<.006)discard;
    float l=m.r+.19*(v-.5)+.17*(b-.5),light=m.g;
    vec3 col=mix(vec3(.077,.071,.182),vec3(.379,.287,.445),clamp(.24*l+.62*p.y+.18*m.b+.3*(v-.5),0.,1.));
    col+=vec3(.18,.087,.069)*light;
    float lit=pow(light,1.3)*smoothstep(.39,.92,l);
    col=mix(col,vec3(1.05,.713,.482),lit*sun);
    col+=vec3(1.8,1.31,.78)*sun*pow(light,1.4)*exp(-4.3*m.b)*(.45+l);
    col=mix(col,tint,air);
    float r=length((p-hot.xy)*vec2(2.,1.));
    col+=hot.z*vec3(.126,.445,1.27)*exp(-8.*r)*(.07+.95*v+.48*l)*(1.3-.72*m.b);
    #ifdef SHORE
    alpha*=smoothstep(-.77,-.615,world.y+.087*(v-.5));
    float lip=smoothstep(.35,.91,p.y);
    col=mix(col,vec3(1.,.693,.472),top*(.1+.36*lip));
    col*=mix(vec3(.69,.71,1.),vec3(1.),lip)*(1.-.69*min(1.,shadow));
    col+=vec3(1.65,.642,.149)*heat*(.26+.54*m.b+.62*v);
    col+=glow*pulse.w*exp(-1.47*distance(world,pulse.xyz))*(.21+1.23*v);
    #endif
    float peak=max(col.r,max(col.g,col.b));
    col=max(col,vec3(peak*mix(.466,.243,smoothstep(.115,.47,peak))));
    gl_FragColor=vec4(col,alpha*fade);
  }`
 })))
 mesh.position.set(x,y,z);mesh.renderOrder=Math.round(1000+z*10)
 mesh.hot=hot;mesh.fade=mesh.material.uniforms.fade
 return mesh
}
// Sun shafts behind the lane, taper towards the actual opening.
export function shafts({add,stage},x,y,z,lean=.43,strength=.19){
 const m=new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,uniforms:{t:stage.uT,k:{value:strength}},
  vertexShader:'varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 p;uniform float k,t;${noise}
  void main(){
   float a=(p.x-.5)/(.14+1.-p.y);
   float b=pow(f(vec2(a*17.-t*.11,3.8)),2.);
   float beam=(1.-smoothstep(.06,.46,abs(a)))*smoothstep(0.,.72,p.y)*(1.-smoothstep(.85,1.,p.y));
   gl_FragColor=vec4(vec3(1.,.61,.21)*k*(.12+2.56*b),beam);
  }`
 })
 const mesh=add(new T.Mesh(new T.PlaneGeometry(19,23),m))
 mesh.rotation.z=lean;mesh.position.set(x+Math.sin(lean)*11.5,y-Math.cos(lean)*11.5,z)
 mesh.renderOrder=926
 return mesh
}
// Face the bank towards the camera across the lane, or along the canal.
export function tide(ctx,entry,race=false){
 // Warm the blue skylight reflected through the stream.
 ctx.scene.children.filter(o=>o.userData.liquid).forEach(({material:m})=>{
   m.fragmentShader=m.fragmentShader.replace('gl_FragColor = vec4(col, 1.);', 'col=col*vec3(1.05,1.024,.94)+vec3(.057,.053,.024); col.r=max(col.r,1.41*col.g); col.b=max(col.b,.511*col.g); gl_FragColor=vec4(col,1.);')
 })
 let {stage,rnd}=ctx,R=rnd(731),m=stage.sky.material
 m.fragmentShader=m.fragmentShader.replace('gl_FragColor =',`
 vec2 u=vec2(${entry?'q.z':'q.x'},q.y);
 float h=fbm(u*vec2(4.,33.)+fbm(u*9.)*.8);
 col=mix(vec3(1.,.736,.421),vec3(.72,.464,.415),smoothstep(-.09,.075,q.y+.057*h));
 col=mix(col,vec3(.135,.39,.69),smoothstep(-.047,.19,q.y+.054*h));
 col+=vec3(.42,.242,.112)*smoothstep(.53,.81,h);
 float r=distance(u,vec2(${entry?'.12':race?'-.37':'-.244'},.188));
 col+=vec3(1.,.58,.22)*(.47*exp(-9.*r)+.39*exp(-32.*r)+2.*(1.-smoothstep(.026,.028,r)));
 gl_FragColor =`)
 m.needsUpdate=true;function ridge(x,y,z,w,h,seed,air,sun){
   let o=entry?bank(ctx,-z,y,x,w,h,seed,air,sun):bank(ctx,x,y,z,w,h,seed,air,sun)
   if(entry)o.rotation.y=-Math.PI/2
   o.renderOrder=500+z;return o
 }
 for(let i=-2;i<=2;i++){
   ridge(i*47,-5,-89,79,22+10*R(),i+4,.56,.96)
   ridge(i*24,-4,-34,41,12+6*R(),i+4,.21,.68)
   ridge(i*16,-3,-12,28,8+R()*3,i+5,.04,.62)
 }
 if(!entry){ridge(-7,-.36,-7.8,24,11.76,5,.016,.345);ridge(6,-.83,-8.6,22,12.58,2,.014,.39)}
 ridge(-37,race?-.5:5,-47,53,36,2,.19,.95)
 ridge(entry?48:39,entry?3:7,-54,entry?48:62,entry?26:38,5,.24,.91)
 ridge(race?-6:-14,18,-62,40,9,4,.37,1)
}
export function prints(ctx,entry,marks){
 const R=ctx.rnd(84)
 for(const [x,z,r,l] of marks){
  for(let i=0;i<2;i++){
    let a=R()*6.28,w=r*(R()*.75+.29)
    let o=bank(ctx,x+Math.sin(a)*r,-.06+R()*.12,z+Math.cos(a)*r,w,w*.73,2+i,0,1)
    if(entry)o.rotation.y=-1.57
    o.fade.value=.62;o.renderOrder=1250+i
    o.hot.set(.5,.4,.29*l)
  }
 }
}
