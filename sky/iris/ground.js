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
 for(let i=-5;i<=5;i++){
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
export const noise=`
float hash(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float f(vec2 p){return n(p)*.51+n(p*2.15)*.27+n(p*4.38)*.15+n(p*9.12)*.07;}`
// Position in metres. hot is local uv and intensity. air mixes in distance colour.
export function bank({stage,add,rnd},x,y,z,w,h,seed=1,air=0,sun=1,tint='#89b7ce',road=null){
 const hot=new T.Vector3(.5,.4,0)
 const mesh=add(new T.Mesh(new T.PlaneGeometry(w,h),new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  defines:road?{SHORE:1}:{},
  uniforms:{...road,scatter:{value:0},t:stage.uT,tex:{value:relief(seed,rnd)},air:{value:air},hot:{value:hot},sun:{value:sun},tint:{value:new T.Color(tint)},fade:{value:1}},
  vertexShader:'varying vec2 p; varying vec3 world; void main(){p=uv;world=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 p;uniform float t,air,sun,fade,scatter;uniform vec3 hot,tint;uniform sampler2D tex;
  #ifdef SHORE
   varying vec3 world;
   uniform vec4 contacts[8];
   uniform float depth[8],weight[8],baseY,cardHeight,calm,drift,fray;
   uniform vec3 flash;
  #endif
  ${noise}
  void main(){
    vec2 a=p*vec2(2.,1.);vec2 q=a*20.-vec2(.13,.04)*t;
    float v=f(q),b=f(q*2.7+v);
    vec2 uv=p+.041*vec2(.5,1.)*(vec2(v,f(q+16.))-.5)+.011*(b-.5);
    #ifdef SHORE
    uv.x+=drift*sin(t*.71+world.z*1.3);
    vec3 ray=world-cameraPosition;
    vec2 foot=world.xz-ray.xz*(world.y-baseY)/min(-.14,ray.y);
    float occlusion=0.,heat=0.,sag=0.;
    for(int i=0;i<8;i++){
      vec4 c=contacts[i];
      if(c.z<=0.)break;
      float near=exp(-abs(world.y-baseY)*1.6);
      float r=length(foot-c.xy)/c.z+.26*(b-.5);
      float dx=length(world.xz-c.xy)/c.z;
      float hollow=exp(-1.54*r*r)*near;
      occlusion+=hollow*weight[i];
      heat+=c.w*(.52*hollow+.78*exp(-3.43*abs(r-.67))*near)*(.51+.91*v);
      sag+=depth[i]*exp(-1.25*dx*dx);
    }
    if(drift<.04)uv.y+=sag/cardHeight;
    #endif
    vec4 m=texture2D(tex,uv);
    float alpha=smoothstep(.0,.082,min(p.x,1.-p.x))*m.a*smoothstep(.0,.11,m.b+.11*(b-.46))*smoothstep(.0,.075,min(p.y,1.-p.y));
    if(alpha<.006)discard;
    float l=m.r+.19*(v-.5)+.17*(b-.5),light=m.g;
    vec3 col=mix(vec3(.12,.106,.27),vec3(.34,.52,.67),clamp(.24*l+.62*p.y+.18*m.b+.3*(v-.5),0.,1.));
    col+=vec3(.2,.14,.132)*light;
    float lit=pow(light,1.3)*smoothstep(.39,.92,l);
    col=mix(col,vec3(1.,.84,.56),lit*sun);
    col+=vec3(1.,.84,.6)*sun*pow(light,1.4)*exp(-4.3*m.b)*(.45+l);
    col=mix(col,tint,air);
    float r=length((p-hot.xy)*vec2(2.,1.));
    col+=hot.z*vec3(.20,.64,1.45)*exp(-8.*r)*(.07+.95*v+.48*l)*(1.3-.72*m.b);
    #ifdef SHORE
    if(fray>0.){
      // A ragged, optically thin fringe. Break the line at water level.
      float lift=world.y-baseY+.47+.14*(v-.5)+.27*(b-.5)+.13*sin(2.07*world.x+world.z);
      alpha*=mix(1.,.07+.93*smoothstep(-.05,.34,lift),fray);
      col*=mix(vec3(.64,.66,.89),vec3(1.),smoothstep(-.02,.58,lift));
    }
    float crown=smoothstep(.35,.91,p.y);
    col=mix(col,vec3(.98,.825,.64),calm*(.15+.39*crown));
    col*=mix(vec3(.81,.75,1.),vec3(1.,.98,.96),crown);
    col*=1.-.58*min(1.,occlusion);
    col+=vec3(1.55,.65,.116)*heat*(.48+.38*m.b+.46*v)*(drift>.04?.62:1.);
    col+=vec3(.32,.68,1.55)*flash.z*exp(-1.33*length(world.xz-flash.xy))*(.2+.67*v);
    #endif
    // Light split by a shower. Cool scattered shade and apricot transmission.
    vec3 split=mix(vec3(.74,.67,1.22),vec3(1.13,.91,.62),smoothstep(.41,.84,col.r));
    col*=mix(vec3(1.),split,scatter);
    float peak=max(col.r,max(col.g,col.b));
    col=max(col,vec3(peak*mix(.466,.243,smoothstep(.115,.47,peak))));
    gl_FragColor=vec4(col,alpha*fade);
  }`
 })))
 mesh.position.set(x,y,z);mesh.renderOrder=Math.round(1000+Math.max(-90,Math.min(50,z*2)))
 mesh.hot=hot;mesh.fade=mesh.material.uniforms.fade
 return mesh
}
// Lay out the same relief cards in depth order. In the view down the path,
// cut across the lane instead, so the two sloping sides frame the walker.
// Contacts are [x,z,radius,depth,heat]. Nothing writes a solid ground surface.
export function shore(ctx,x0,x1,z0,width,feet=[],seed=18,options={}){
 const {stage,rnd}=ctx,R=rnd(seed),side=options.side??Math.abs(stage.cam.getWorldDirection(new T.Vector3()).z)>.7
 const mid=options.line??T.MathUtils.clamp(0,z0-width*.28,z0+width*.28)
 const bankY=options.y??0,dist=side?0:stage.cam.position.x
 const order=options.order??1024
 const pieces=[],toes=[]
 const contacts=Array.from({length:8},(_,i)=>{
   const [x,z,r,,L]=feet[i]??[0,0,0,0,0]
   return new T.Vector4(x,z,r,L)
 })
 const flash=new T.Vector3(),depth=contacts.map((_,i)=>feet[i]?.[3]??0)
 const weight=contacts.map(()=>1)
 const fixed={weight:{value:weight},contacts:{value:contacts},depth:{value:depth},flash:{value:flash},baseY:{value:bankY}}
 const far=!side&&Math.abs(z0-stage.cam.position.z)>width*.5
 const pick=()=>Math.floor(7*R())
 function card(x,y,z,w,h,light=1,fade=1,kind=0){
  const m=bank(ctx,x,y+bankY,z,w,h,pick(),options.air??.04,light*(options.sun??1),options.tint,{
    ...fixed,fray:{value:side?T.MathUtils.smoothstep(z-mid,.6,1.66):0},cardHeight:{value:h},calm:{value:kind===1?1.18:0},drift:{value:kind===2?.077:.003}
  })
  if(!side&&z>mid+.9&&!far){
   m.scale.y=x<.7?.81:1.04
   m.position.z+=.11*Math.cos(1.7*x)
  }
  m.rotation.y=side?0:far?-2.41:-Math.PI/2
  m.renderOrder=order+Math.round(10*(side?z-z0:Math.max(-2,3-.33*x)))
  m.fade.value=fade;pieces.push(m)
  return m
 }
 if(side){
  function row(start,end,step,make){
   for(let x=start;x<end;x+=step*(.75+.43*R()))make(x)
  }
  const front=z0+width*.5
  row(x0,x1,4.2,x=>{
   const w=6.9+R()*4.1,h=2.2+R()*1.65
   card(x,-.49+R()*.42,z0-width*.36+R()*.42,w,h,.77)
  })
  row(x0,x1,3.8,x=>card(x,-.28+R()*.14,mid-.9-R()*.58,6+R()*3,1.65+R()*.51,.62))
  row(x0,x1,2.6,x=>card(x,-.24+.07*R(),mid-.36+R()*.22,5+2.55*R(),1.12+.14*R(),1.03,1,1))
  row(x0,x1,3.1,x=>card(x,-.29+R()*.056,mid+.32+R()*.28,5.67+2.36*R(),1.02+.14*R(),1.13,1,1))
  row(x0,x1,3.5,x=>card(x,-.32+R()*.087,front-.61+R()*.41,7.4+R()*2,1.32+.25*R(),.85))
  row(x0,x1,3.8,x=>card(x,-.36+.145*R(),front+.58*R(),6.25+R()*2,1.56+R()*.52,.69,.95))
  row(x0,x1,4.7,x=>card(x,-.47+.21*R(),front+.68+R()*.62,4.72+R()*1.59,.67+R()*.73,.67,.48))
 }else{
  const a=z0-width/2,b=z0+width/2
  for(let x=Math.max(x0,dist+1);x<x1;x+=.73+R()*.59){
   const w=Math.min(5.18,width*.83)
   card(x,-.31+.075*R(),mid+R()*.48-.24,w,1.27+.27*R(),x>1&&x<6?.37:.97,1,1)
   for(const s of [-1,1]){
    const edge=s<0?a:b
    const h=1.46+R()*(x<0?1.09:1.55)
    card(x+R()*.54,-.48+R()*.42,edge-s*(far?.76:.27),3.29+R()*.91,h*(far?.76:1),far?.54:.78)
   }
  }
 }
 if(far)for(let x=x0;x<x1;x+=2.17)card(x,-.29,z0,6.1,2.31,.72)
 for(const [i,[x,z,r,d,L]] of feet.slice(0,8).entries()){
  const ring=[]
  for(let j=0;j<6;j++){
   const a=j*1.047+.12
   const w=Math.min(1.51,(1.13+.47*R())*r)
   const posX=x+Math.cos(a)*r*.83,posZ=z+Math.sin(a)*r*.79
   const c=card(posX,.009+.048*R(),posZ,w,.235+.14*w,.88,.53,2)
   c.renderOrder=order+43
   ring.push([c,c.position.clone()])
  }
  toes.push(ring)
 }
 return {pieces,flash,lift(u,i=0){
  if(!toes[i])return
  depth[i]=feet[i][3]*(1-u);contacts[i].w=feet[i][4]*(1-u)*(1+3*u)
  weight[i]=1-u
  const p=4*u*(1-u)
  for(const [m,v] of toes[i]){
   m.position.copy(v);m.position.y+=p*.186;m.position.x+=(v.x-feet[i][0])*.56*p
   m.fade.value=.53*(1-u)
  }
 }}
}
