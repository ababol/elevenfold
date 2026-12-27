// Bake a depth relief once per cloud species. R,G hold normal lighting
// and sky visibility, B is optical depth, A is coverage.
import {billows} from './billows.js'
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
 const R=rnd(seed)
 const low=stage.quality<1
 const nx=Math.ceil((x1-x0)*(low?7:16)),nz=Math.ceil(width*(low?10:22))
 const g=new T.PlaneGeometry(1,1,nx,nz),p=g.attributes.position
 const data=billows(x0,x1,z0,width,nx,nz,R)
 const release={value:0}
 const crest=new Float32Array(data.length)
 for(let i=0;i<=nx;i++){
   let x=x0+(x1-x0)*i/nx
   for(let j=0;j<=nz;j++){
     let u=2*j/nz-1,z=u*width*.5+z0
     const edge=(1-Math.abs(u))*width*.5+.09*Math.sin(x*2.7)+.115*Math.sin(x*1.52)
     const h=data[i+j*(nx+1)],rise=T.MathUtils.smoothstep(Math.abs(z),.34,2.12)
     crest[i+j*(nx+1)]=h
     let y=(h-.56)*(.36+.72*rise)-.01+.15*rise
      +rise*(.1*Math.cos(.69*x+z)+.09*Math.sin(z-x*.52))
      -1.41*Math.max(0,.73-edge)**2-1.15*Math.abs(u)**30
     if(z<-.8)y+=Math.max(0,-z-.8)*.092
     for(const [fx,fz,r,d] of feet){
       let l=Math.hypot(x-fx,z-fz)/r
       y+=d*(.42*Math.exp(-((l-1)**2)*9)-Math.exp(-l*l*2.7))
     }
     // Let the water cut into the valleys between the low domes.
     z+=u**3*(.19*Math.sin(2.28*x)+.095*Math.sin(3.43*x+.57)+.46*(h-.55))
     p.setXYZ(i+j*(nx+1),x,y,z)
   }
 }
 g.setAttribute('top',new T.BufferAttribute(crest,1));g.computeVertexNormals()
 let contacts=feet.slice(0,12).map(([x,z,r,,l])=>new T.Vector4(x,z,r,l))
 while(contacts.length<12)contacts.push(new T.Vector4(0,0,-1,0))
 const mat=new T.MeshStandardMaterial({name:'cloud silk',roughness:1})
 mat.userData.aaa=false
 mat.onBeforeCompile=s=>{
   s.uniforms.release=release;s.uniforms.press={value:contacts};s.uniforms.t=stage.uT
   s.vertexShader='attribute float top;varying float peak;varying vec3 wp;uniform float release;uniform vec4 press[12];\n'+s.vertexShader.replace('#include <project_vertex>',`
    float l=distance(transformed.xz,press[0].xy)/max(.001,press[0].z);
    transformed.y+=release*.13*(exp(-l*l*2.7)-.42*exp(-9.*pow(abs(l-1.),2.)));
    #include <project_vertex>
    wp=transformed;peak=top;`)
   s.fragmentShader='varying float peak;varying vec3 wp;uniform vec4 press[12];\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 nrm=inverseTransformDirection(normal,viewMatrix);
    float light=dot(nrm,normalize(vec3(-.69,.67,-.64)));
    float crest=smoothstep(.22,.85,peak);
    float sun=smoothstep(-.46,.86,light+.32*(crest-.5));
    vec3 silk=mix(vec3(.132,.12,.258),vec3(.32,.454,.654),sun*.59+.41*crest);
    silk=mix(silk,vec3(.95,.727,.61),.65*sun*sun);
    silk+=vec3(.343,.326,.247)*smoothstep(.59,1.,sun)*(.35+.65*crest);
    silk*=.63+.37*smoothstep(-.47,.15,wp.y);
    silk+=.055*reflectedLight.directDiffuse;
    for(int i=0;i<12;i++){
      vec4 c=press[i];if(c.z<0.)break;float l=distance(wp.xz,c.xy)/c.z;
      silk*=1.-.73*exp(-1.35*l*l);
      silk+=vec3(1.,.54,.15)*c.w*(.76*exp(-l*l*1.2)+.54*exp(-12.*pow(abs(l-.79),2.)));
    }
    outgoingLight=silk;
    #include <opaque_fragment>`)
 }
 const mesh=add(new T.Mesh(g,mat));mesh.receiveShadow=true
 // Only the far lip and the waterline fray into loose vapour.
 const side=stage.cam.position.z>14,ctx={add,stage,rnd}
 for(let i=0;i<(x1-x0)*(low?.85:1.75);i++){
   const x=x0+R()*(x1-x0),z=z0+(R()>.4?.566:-.558)*width
   if(!side && (x<-3||x>20||z>10.9))continue
   const w=1.29+2.01*R(),h=w*(.24+.17*R())
   const top=(side&&z>0?-.225:.11)+h*.17*R()
   const m=bank(ctx,x,top-h*.34,z,w,h,i%7,.11,.86)
   m.rotation.y=side?0:-1.55
   m.renderOrder=1012+Math.floor((side?z:-x)*2)
   m.fade.value=.17+R()*.13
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

   for(let j=0;j<3;j++){
    let a=j*2.094+.3,w=(.69+.66*R())*r
    if(r>1.12&&x>1.2||index>0&&r<.4)continue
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

// A break in the low clouds. The receding field grid is broken into parcels
// by lanes and a meandering river. Aerial blue increases with distance.
export function valley(ctx,arrival){
 const {add}=ctx
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:`
 varying vec2 q;
 void main(){ q=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
 fragmentShader:`varying vec2 q;
 ${noise}
 void main(){
  vec2 p=q*2.-1.;
  float cloud=f(q*vec2(13.,6.));
  float r=length(p)+.42*(cloud-.48)+.09*(f(q*28.)-.5);
  if(r>.99)discard;
  vec2 a=vec2(2.23*p.x,p.y)/max(.4,1.-.49*p.y);
  vec2 b=mat2(.93,.365,-.365,.93)*a*vec2(9.,13.)+vec2(f(a*2.1),f(a*2.+2.))*2.2;
  b.y+=.36*sin(b.x*.47);
  b.x*=.8+.46*n(vec2(1.,floor(b.y)));
  b.x+=floor(b.y)*.45;
  float t=n(floor(b)*.69);
  vec2 v=abs(fract(b)-.5);
  float pasture=.59*f(a*1.57)+.59*t-.13*smoothstep(.42,.5,max(v.x,v.y));
  float river=abs(a.y-.134*sin(5.4*a.x+.5)-.24*sin(a.x*2.7)+.18*a.x+.15*(f(a*5.)-.5));
  vec3 c=mix(vec3(.048,.159,.248),vec3(.28,.531,.39),pasture);
  c=mix(vec3(.096,.365,.68)+vec3(.17)*f(a*7.),c,smoothstep(.037,.061,river));
  c+=vec3(.14,.19,.174)*exp(-98.*abs(river-.056));
  c=mix(c,vec3(.071,.207,.227),smoothstep(.59,.77,f(a*3.+f(a*10.)))*smoothstep(.07,.17,river));
  c=mix(c,vec3(.45,.63,.86),.19+.32*q.y);
  c=mix(c,mix(vec3(.43,.58,.78),vec3(.94,.861,.74),cloud),smoothstep(.59,.93,r));
  gl_FragColor=vec4(c,1.-smoothstep(.83,.99,r));
 }`})
 const plane=add(new T.Mesh(new T.PlaneGeometry(arrival?8.68:10.81,arrival?3.05:4.19),mat))
 plane.renderOrder=948
 if(arrival){plane.rotation.y=-1.57;plane.position.set(24,1.01,10.17)}
 else plane.position.set(-1.85,-.46,-18.3)
 const {x,y,z}=plane.position
 for(const [a,b,w,h] of [[-.19,.43,.76,.53],[.31,.39,.69,.46],[-.42,-.07,.42,.71],[.41,-.09,.37,.63],[.12,-.46,.86,.48],[-.3,-.41,.57,.45]]){
  const u=a*plane.geometry.parameters.width,v=b*plane.geometry.parameters.height
  const rim=bank(ctx,x+(arrival?-.6:u),y+v,z+(arrival?u:.6),w*plane.geometry.parameters.width,h*plane.geometry.parameters.height,Math.floor(w*27)%6,.37,.82)
  rim.rotation.y=plane.rotation.y;rim.renderOrder=949
 }
}
