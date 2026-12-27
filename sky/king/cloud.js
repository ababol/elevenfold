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
// Lay out banks in metres on the road plane. Return one movable inner light.
export async function clouds({T,stage,add,rnd},kind){
 const entry=kind==='arrive', giant=kind==='wrath', play=kind==='play'
 // One vein field across the marble, layered below the shared stone relief.
 stage.scene.traverse(o=>{
  const m=o.material
  if(!m || m.name!=='wet marble'||m.userData.vein)return
  m.userData.vein=true;m.customProgramCacheKey=()=>'kingMarble'
  m.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 slab;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n slab=(modelMatrix*vec4(transformed,1.)).xyz;')
   s.fragmentShader='varying vec3 slab;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 p=slab.xz;
    float v=sin(p.x*3.4+p.y*5.+sin(6.*p.x+sin(11.*p.y))+.23*sin(17.*p.y+3.*p.x)+.05*sin(82.*p.x+17.*p.y));
    diffuseColor.rgb*=mix(vec3(1.),vec3(.69,.31,.23),.58*(1.-smoothstep(.0,.075+fwidth(v),abs(v)))/(1.+4.*fwidth(v)));
   `)
  }
 })
 const pulse=new T.Vector4(0,0,3,0), eye=stage.cam.position, depth=entry?10:eye.z
 let id=0
 function card(x,y,w,h,shade=0,air=0,seed=1,near=false){
   const dist=near?1:10-id*.36
   const mesh=add(new T.Mesh(new T.PlaneGeometry(w*dist,h*dist),new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{tex:{value:relief(seed,rnd)},t:stage.uT,lamp:{value:pulse},shade:{value:shade},air:{value:air},rect:{value:new T.Vector4(x,y,w,h)}},
    vertexShader:'varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 p;uniform vec4 rect,lamp;uniform float shade,air,t;uniform sampler2D tex;
    ${noise}
    void main(){
      vec2 q=p*vec2(38.,21.)-t*vec2(.107,.018);
      float v=f(q),b=f(q*2.7+v);
      vec2 uv=p+.041*vec2(.5,1.)*(vec2(v,f(q+16.))-.5)+.011*(b-.5);
      vec4 m=texture2D(tex,uv);
      vec2 edge=min(p,1.-p);
      float a=smoothstep(.0,.086,min(edge.x,edge.y))*m.a*smoothstep(.0,.125,m.b+.11*(b-.46));
      if(a<.006)discard;
      float l=m.r+.19*(v-.5)+.17*(b-.5);
      float light=m.g;
      vec3 c=mix(vec3(.042,.065,.114),vec3(.265,.316,.399),clamp(.24*l+.62*p.y+.18*m.b+.3*(v-.5),0.,1.));
      c+=light*vec3(.168,.104,.09);
      float hit=pow(light,1.25)*smoothstep(.31,.98,l);
      c=mix(c,vec3(1.05,.598,.391),hit);
      c+=vec3(.86,.724,.562)*pow(light,1.33)*exp(-4.3*m.b)*(.45+l);
      c=mix(c,vec3(.029,.042,.071)+c*.144,shade);
      c=mix(c,vec3(.728,.667,.607),air);
      float r=distance(rect.xy+(p-.5)*rect.zw,lamp.xy)/lamp.z;
      c+=lamp.w*vec3(.226,.474,.98)*exp(-r*1.98)*(.09+v+.49*l)*(1.43-.78*m.b);
      c=max(c,vec3(max(c.r,max(c.g,c.b))*.383));
      gl_FragColor=vec4(c,a);
    }`
   })))
   mesh.renderOrder=-100+id++
   mesh.position.set(...entry?[eye.x+dist*depth,eye.y+dist*(y-eye.y),eye.z+x*dist]:[eye.x+dist*(x-eye.x),eye.y+dist*(y-eye.y),eye.z-dist*depth])
   if(entry)mesh.rotation.y=-Math.PI/2
   return mesh
 }
 morning(stage,entry)
 rainbed(stage)
 card(-6,1.1,29,8,.01,.68,2)
 card(9,1,25,7,0,.61,4)
 if(giant){
  card(13,5,21,15,0,.17,5)
  card(-14,4,19,14,0,.25,6)
  card(-4,9,22,12,.71,.036,3)
  card(-1,4,19,9,.65,.062,5)
  card(10,1,18,6,.01,.08,4)
  card(-11,.5,14,4,0,.33,1)
  shafts({add,stage},-19,25,-36,-.31,.127)
 }else if(entry){
  card(10,4,17,10,.02,.22,4)
  card(-9,3,14,10,0,.08,5)
  card(5,1,14,6,0,.31,3)
  card(-5,.75,12,6,.02,.13,1)
  card(-10,1,12,9,.05,.01,6)
  card(11,2,13,9,.06,0,1)
 }else{
  card(-9,3,17,9.5,.05,.19,4)
  card(9,3.8,16,9.6,.02,.13,6)
  card(-2,.41,14,4,.02,.33,3)
  card(8,1,12,5,0,.19,2)
  card(-9,.4,10,5,0,.02,5)
  if(play)card(3.12,7.53,16,8,.76,.02,1)
  else {
   card(2,9.52,13,5.63,.18,.067,3)
   for(const [x,y,z,w] of [[.28,.25,-.23,2.38],[4.29,.34,.21,3.54],[5.98,.49,-.63,2.23]])
    card(x,y,w,1.08,.04,.16,x>3?1:2,true).position.z=z
  }
  shafts({add,stage},-7.5,20,-28,-.43,.17)
 }
 return pulse
}
function morning(stage,entry){
 const m=stage.sky.material
 m.fragmentShader=`varying vec3 d;uniform float t;
 ${noise}
 void main(){
 vec3 u=normalize(d);
 vec2 p=vec2(atan(u.x,-u.z),u.y);float v=f(p*vec2(9.,42.)-t*.023);
 float h=u.y+.057*(v-.5)+.011*sin(8.*u.x);
 vec3 c=mix(vec3(1.,.619,.337),vec3(.363,.493,.577),smoothstep(-.171,.047,h));
 c=mix(c,vec3(.122,.23,.357),smoothstep(-.013,.16,h));
 c=mix(c,vec3(.057,.112,.171),smoothstep(.121,.51,h));
 float w=f(p*vec2(5.,35.)+vec2(.46*v,.94*v)-t*.013);
 c*=.81+.38*v;
 c+=smoothstep(.561,.87,w)*smoothstep(-.11,.16,h)*vec3(.38,.268,.181)*(.65+v);
 c+=vec3(.34,.194,.09)*exp(-8.*distance(u,normalize(vec3(-.25,.126,-1.))));
 gl_FragColor=vec4(max(c,vec3(.403*max(c.r,max(c.g,c.b)))),1.);
 }`
 m.needsUpdate=true
}
// Parallax of setts underneath a handspan of water. Grazing angles favour
// the planar image. The first strip along each bank reveals the lining.
function rainbed(stage){
 stage.scene.traverse(o=>{
  if(!o.userData.liquid)return
  const m=o.material
  m.fragmentShader=m.fragmentShader.replace('if (film > 0.)',`
    vec2 bed=p.xz-.087*v.xz/max(.24,v.y)+g*1.47;
    float shore=min(19.-bed.y,bed.y-1.42);
    vec2 grid=bed*vec2(.635,1.74);
    vec2 seam=abs(fract(grid)-.5);
    float stone=h(floor(grid));
    float crack=smoothstep(.455,.495,max(seam.x,seam.y));
    vec3 tiles=mix(vec3(.105,.092,.093),vec3(.36,.323,.275),stone);
    float flashing=1.-smoothstep(.23,.257,abs(shore-.54));
    tiles=mix(tiles,mix(vec3(.14,.041,.016),vec3(.57,.199,.051),stone),flashing);
    body=mix(tiles,vec3(.024,.043,.049),.66*crack);
    body*=.65+.54*n(bed*12.)+.29*sin(bed.x*5.+14.*a);
    body=mix(body,deep,smoothstep(.77,2.24,shore));
    m=mix(.247+.11*a,m,smoothstep(.31,1.93,shore));
    if (film > 0.)`)
  m.needsUpdate=true
 })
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
