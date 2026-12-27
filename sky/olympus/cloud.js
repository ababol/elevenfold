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
const noise=`
float hash(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float f(vec2 p){return n(p)*.51+n(p*2.15)*.27+n(p*4.38)*.15+n(p*9.12)*.07;}`
// Position in metres. hot is local uv and intensity. air mixes in distance colour.
export function bank({stage,add,rnd},x,y,z,w,h,seed=1,air=0,sun=1,tint='#d59785'){
 const hot=new T.Vector3(.5,.4,0)
 const mesh=add(new T.Mesh(new T.PlaneGeometry(w,h),new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  uniforms:{t:stage.uT,tex:{value:relief(seed,rnd)},air:{value:air},hot:{value:hot},sun:{value:sun},tint:{value:new T.Color(tint)},fade:{value:1}},
  vertexShader:'varying vec2 p; void main(){p=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 p;uniform float t,air,sun,fade;uniform vec3 hot,tint;uniform sampler2D tex;
  ${noise}
  void main(){
    vec2 a=p*vec2(2.,1.);vec2 q=a*20.-vec2(.13,.04)*t;
    float v=f(q),b=f(q*2.7+v);
    vec2 uv=p+.041*vec2(.5,1.)*(vec2(v,f(q+16.))-.5)+.011*(b-.5);
    vec4 m=texture2D(tex,uv);
    float alpha=smoothstep(.0,.082,min(p.x,1.-p.x))*m.a*smoothstep(.0,.11,m.b+.11*(b-.46))*smoothstep(.0,.075,min(p.y,1.-p.y));
    if(alpha<.006)discard;
    float l=m.r+.19*(v-.5)+.17*(b-.5),light=m.g;
    vec3 col=mix(vec3(.008,.006,.036),vec3(.074,.071,.188),clamp(.24*l+.62*p.y+.18*m.b+.3*(v-.5),0.,1.));
    col+=vec3(.072,.031,.042)*light;
    float lit=pow(light,1.3)*smoothstep(.39,.92,l);
    col=mix(col,vec3(1.,.47,.142),lit*sun);
    col+=vec3(2.,1.25,.48)*sun*pow(light,1.4)*exp(-4.3*m.b)*(.45+l);
    col=mix(col,tint,air);
    float r=length((p-hot.xy)*vec2(2.,1.));
    col+=hot.z*vec3(.20,.64,1.45)*exp(-8.*r)*(.07+.95*v+.48*l)*(1.3-.72*m.b);
    float peak=max(col.r,max(col.g,col.b));
    col=max(col,vec3(peak*mix(.466,.243,smoothstep(.115,.47,peak))));
    gl_FragColor=vec4(col,alpha*fade);
  }`
 })))
 mesh.position.set(x,y,z);mesh.renderOrder=Math.round(1000+z*10)
 mesh.hot=hot;mesh.fade=mesh.material.uniforms.fade
 return mesh
}
export function weather(ctx,sx=-.32,sy=.17,hidden=false){
 const m=ctx.stage.sky.material
 m.uniforms.storm={value:0}
 m.uniforms.disc={value:new T.Vector3(sx,sy,-1).normalize()}
 m.fragmentShader=`varying vec3 d; uniform vec3 disc;uniform float t,storm;
 ${noise}
 void main(){
 vec3 u=normalize(d);float r=distance(u,disc);
 vec2 p=vec2(atan(u.x,-u.z),u.y); float v=f(p*vec2(9.,42.)-t*.023);
 float h=u.y+.04*(v-.5)+.011*sin(8.*u.x);
 vec3 c=mix(vec3(.18,.103,.155),vec3(.99,.614,.276),smoothstep(-.32,-.117,h));
 c=mix(c,vec3(.411,.271,.283),smoothstep(-.106,-.009,h));
 c=mix(c,vec3(.124,.192,.245),smoothstep(-.04,.104,h));
 c=mix(c,vec3(.032,.067,.135),smoothstep(.056,.41,h));
 float w=f(p*vec2(4.,37.)+vec2(.31*v,.94*v)-t*.013);
 float silk=smoothstep(.48,.78,w)*smoothstep(-.11,.16,h);
 c*=.77+.34*v;
 c+=silk*vec3(.28,.183,.137)*(.6+v);
 c+=vec3(.75,.35,.117)*exp(-9.*r)+vec3(1.,.51,.21)*smoothstep(.57,.83,v)*exp(-4.*r);
 c+=vec3(4.,2.85,1.3)*${hidden?'0.':'1.'}*(1.-smoothstep(.031,.033,r)+.19*exp(-39.*abs(r-.031)));
 c=mix(c,c*vec3(.29,.434,.66)+vec3(.004,.012,.022),storm);
 float peak=max(c.r,max(c.g,c.b));
 c=max(c,vec3(peak*mix(.49,.24,smoothstep(.094,.32,peak))));
 gl_FragColor=vec4(c,1.);
 }`
 m.needsUpdate=true
 const storm=bank(ctx,68,13,-64,109,66,5,.01,.35)
 bank(ctx,74,39,-71,155,49,3,.04,.68)
 bank(ctx,-53,hidden?18:7,-57,hidden?37:57,22,6,.22)
 for(let i=-2;i<=2;i++){
   bank(ctx,i*41,-6.5,-49+i,67,13+4*Math.sin(i),i+4,.64,.61)
   bank(ctx,i*25,-5.7,-24+i,40,11,i+4,.22,.85)
 }
 return storm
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
