// Bake a depth relief once per cloud species. R,G hold normal lighting
// and sky visibility, B is optical depth, A is coverage.
import {fleece,weave} from './fleece.js'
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
export function bank({stage,add,rnd},x,y,z,w,h,seed=1,air=0,sun=1,tint='#89b7ce'){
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
    vec3 col=mix(vec3(.12,.106,.27),vec3(.34,.52,.67),clamp(.24*l+.62*p.y+.18*m.b+.3*(v-.5),0.,1.));
    col+=vec3(.2,.14,.132)*light;
    float lit=pow(light,1.3)*smoothstep(.39,.92,l);
    col=mix(col,vec3(1.,.84,.56),lit*sun);
    col+=vec3(1.,.84,.6)*sun*pow(light,1.4)*exp(-4.3*m.b)*(.45+l);
    col=mix(col,tint,air);
    float r=length((p-hot.xy)*vec2(2.,1.));
    col+=hot.z*vec3(.20,.64,1.45)*exp(-8.*r)*(.07+.95*v+.48*l)*(1.3-.72*m.b);
    float peak=max(col.r,max(col.g,col.b));
    col=max(col,vec3(peak*mix(.466,.243,smoothstep(.115,.47,peak))));
    gl_FragColor=vec4(col,alpha*fade);
  }`
 })))
 mesh.position.set(x,y,z);mesh.renderOrder=Math.round(1000+Math.max(-90,Math.min(50,z*2)))
 mesh.hot=hot;mesh.fade=mesh.material.uniforms.fade
 return mesh
}
// One bank along X. Each contact is [x,z,radius,depth,light] in world units.
// Topology can be kept and the five nearest impressions updated in the vertex shader.
export function shore({stage,add,rnd},x0,x1,z0,width,feet=[],seed=18){
 const R=rnd(seed),cos=Math.cos,sin=Math.sin
 const low=stage.quality<1
 const nx=Math.ceil((x1-x0)*(low?7:16)),nz=Math.ceil(width*(low?10:22))
 const g=new T.PlaneGeometry(1,1,nx,nz),p=g.attributes.position
 const wool=fleece(rnd),data=wool.image.data
 const release={value:0}
 for(let i=0;i<=nx;i++){
   let x=x0+(x1-x0)*i/nx
   for(let j=0;j<=nz;j++){
     let u=2*j/nz-1,z=u*width*.5+z0
     const edge=Math.abs(u),a=Math.max(0,edge-.66)/.34
     const h=data[4*((Math.floor(x*76)&511)+512*(Math.floor(z*76)&511))+3]/255
     let y=(h-.58)*(.16+.51*edge**2)-.067-.91*a*a
     for(const [fx,fz,r,d] of feet){
       let l=Math.hypot(x-fx,z-fz)/r
       y+=d*(.42*Math.exp(-((l-1)**2)*9)-Math.exp(-l*l*2.7))
     }
     p.setXYZ(i+j*(nx+1),x,y,z)
   }
 }
 g.computeVertexNormals()
 let contacts=feet.slice(0,12).map(([x,z,r,,l])=>new T.Vector4(x,z,r,l))
 while(contacts.length<12)contacts.push(new T.Vector4(0,0,-1,0))
 const mat=new T.MeshStandardMaterial({name:'cloud silk',roughness:1})
 mat.userData.aaa=false
 mat.onBeforeCompile=s=>{
   s.uniforms.release=release;s.uniforms.press={value:contacts};s.uniforms.wool={value:wool};s.uniforms.t=stage.uT
   s.vertexShader='varying vec3 wp;uniform float release;uniform vec4 press[12];\n'+s.vertexShader.replace('#include <project_vertex>',`
    float l=distance(transformed.xz,press[0].xy)/max(.001,press[0].z);
    transformed.y+=release*.13*(exp(-l*l*2.7)-.42*exp(-9.*pow(abs(l-1.),2.)));
    #include <project_vertex>
    wp=transformed;`)
   s.fragmentShader='varying vec3 wp;uniform float t;uniform vec4 press[12];\n'+noise+weave+'\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    vec2 uvp=wp.xz;
    float a=f(uvp*1.8-vec2(.036*t,0.)),b=f(uvp*6.+a);
    vec2 q=uvp*.148+.019*vec2(a,b);
    vec4 billow=texture2D(wool,q),fine=texture2D(wool,q*3.+.15*billow.a);
    vec4 d=mix(billow,fine,.36);
    float sun=clamp(dot(reflectedLight.directDiffuse,vec3(.46,.45,.25)),0.,1.);
    float key=.48*d.z+.47*d.w-.37*(d.x+d.y-1.)+.26*sun+.21*(b-.5)+.4*wp.y;
    vec3 silk=mix(vec3(.108,.105,.246),vec3(.412,.53,.72),smoothstep(.08,.72,key));
    silk=mix(silk,vec3(1.,.876,.69),smoothstep(.68,1.15,key));
    for(int i=0;i<12;i++){
      vec4 c=press[i];if(c.z<0.)break;float l=distance(wp.xz,c.xy)/c.z;
      silk*=1.-.73*exp(-1.35*l*l);
      silk+=vec3(1.,.54,.15)*c.w*(.76*exp(-l*l*1.2)+.54*exp(-12.*pow(abs(l-.79),2.)));
    }
    outgoingLight=silk;
    #include <opaque_fragment>`)
 }
 const mesh=add(new T.Mesh(g,mat));mesh.receiveShadow=true
 // Stagger the visible billows across the entire depth of the walking line.
 const side=stage.cam.position.z>14,ctx={add,stage,rnd}
 for(let i=0;i<(x1-x0)*(low?4:9);i++){
   const x=x0+R()*(x1-x0),z=z0+(R()-.5)*width
   if(!side && (x<-3||x>20||z>9.6))continue
   const tracks=feet.some(([fx,fz,r])=>Math.hypot((x-fx)*.73,z-fz)<1.36*r)
   if(tracks&&Math.abs(z)<.59&&x<0){R();R();R();R();R();continue}
   const e=Math.abs((z-z0)*2/width),mid=Math.abs(z)<.68
   const w=(.38+R()**2*2.7)*(mid?.59:1),h=w*(.29+R()*.22)
   const top=(mid?.005:.062)+h*(mid?.12:.31)*R()+e*.12-(z>1.17&&side?.17:0)
   const m=bank(ctx,x,top-h*.36,z,w,h,i%7,.09,.83+R()*.21)
   m.rotation.y=side?0:-1.55
   m.renderOrder=1012+Math.floor((side?z:-x)*2)
   m.fade.value=.72+R()*.27
 }
 let toe,tufts=[]
 for(const [index,[x,z,r,d,L]] of feet.entries()){
   if(L>.3&&r<.59){
     const print=add(new T.Mesh(new T.PlaneGeometry(3*r,2.14*r),new T.ShaderMaterial({
       transparent:true,depthWrite:false,uniforms:{warm:{value:L}},
       vertexShader:'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
       fragmentShader:`varying vec2 q;uniform float warm;void main(){
         float d=length(q+vec2(.032*sin(5.*q.y),.056*sin(6.*q.x)));
         float rim=exp(-98.*pow(abs(d-.54),2.)),hollow=exp(-6.*d*d);
         vec3 c=mix(vec3(.123,.092,.183),vec3(.72,.29,.061),.63-.37*q.y);
         c+=vec3(1.38,.83,.33)*rim*(.85+.49*q.y);
         gl_FragColor=vec4(c,min(.93,warm*(rim*.67+.73*hollow)));
       }`
     })))
     print.position.set(x,.094,z);print.rotation.x=-1.57;print.renderOrder=1064
     if(!index)toe=print
   }

   for(let j=0;j<10;j++){
    let a=j*.628,w=(.31+.64*R())*r
    let m=bank(ctx,x+Math.cos(a)*r*.69,.032+.083*r*R(),z+Math.sin(a)*r*.69,w,w*.46,j%6,.09,.86)
    m.rotation.y=side?0:-1.55;m.renderOrder=1057
    m.hot.set(.5,.4,L*.53)
    if(!index)tufts.push([m,m.position.clone()])
   }
 }
 mesh.lift=(u)=>{
   release.value=u
   const pulse=4*u*(1-u),L=feet[0][4]*(1-u)*(1+1.23*pulse)
   contacts[0].w=L
   if(toe)toe.material.uniforms.warm.value=L
   for(const [p,a] of tufts){
    p.position.copy(a);p.position.y+=pulse*.18
    p.position.x+=pulse*(a.x-feet[0][0])*.53
    p.fade.value=1-u;p.hot.z=L*.59
   }
 }
 return mesh
}
export function blue(ctx){
 const m=ctx.stage.sky.material
 m.fragmentShader=`varying vec3 d;uniform float t;
 ${noise}
 void main(){
 vec3 v=normalize(d);
 vec2 p=vec2(atan(v.x,-v.z),v.y);
 float h=v.y+.042*(f(p*vec2(6.,31.))-.5);
 vec3 c=mix(vec3(.92,.73,.47),vec3(.192,.49,.59),smoothstep(-.116,.104,h));
 c=mix(c,vec3(.147,.318,.455),smoothstep(.05,.4,h));
 c=mix(c,vec3(.235,.285,.48),1.-smoothstep(-.36,-.122,h));
 vec2 map=v.xz/max(.027,-v.y);
 float river=abs(map.x-.55+sin(map.y*2.7)*.47+sin(map.y*4.)*.18+f(map*4.)*.42);
 float field=n(floor(map*vec2(11.,5.)+1.6*f(map*2.))*.713);
 float land=f(map*.75+.55*f(map*2.));
 vec3 earth=mix(vec3(.053,.21,.21),vec3(.381,.67,.21),land);
 earth*=.59+.42*f(map*7.)+.32*field;
 earth=mix(vec3(.038,.293,.562)+.1*f(map*7.),earth,smoothstep(.38,.405,land)*smoothstep(.079,.111,river));
 c=mix(c,earth,.78*(1.-smoothstep(-.127,-.044,v.y)));
 float w=f(p*vec2(5.,54.)+vec2(.1,f(7.*p))-.016*t);
 c+=vec3(.28,.24,.21)*smoothstep(.53,.87,w);
 gl_FragColor=vec4(c,1.);
 }`
 m.needsUpdate=true
}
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
