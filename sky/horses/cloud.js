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
export function bank({stage,add,rnd},x,y,z,w,h,seed=1,air=0,sun=1,tint='#efbbad'){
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
    float alpha=smoothstep(.0,.082,min(p.x,1.-p.x))*m.a*smoothstep(.0,.11,m.b+.11*(b-.46))*smoothstep(.0,.147,min(p.y,1.-p.y));
    if(alpha<.006)discard;
    float l=m.r+.19*(v-.5)+.17*(b-.5),light=m.g;
    vec3 col=mix(vec3(.077,.071,.182),vec3(.41,.236,.357),clamp(.24*l+.62*p.y+.18*m.b+.3*(v-.5),0.,1.));
    col+=vec3(.18,.087,.069)*light;
    float lit=pow(light,1.3)*smoothstep(.39,.92,l);
    col=mix(col,vec3(1.05,.675,.383),lit*sun);
    col+=vec3(1.8,1.31,.78)*sun*pow(light,1.4)*exp(-4.3*m.b)*(.45+l);
    col=mix(col,tint,air);
    float r=length((p-hot.xy)*vec2(2.,1.));
    col+=hot.z*vec3(.126,.445,1.27)*exp(-8.*r)*(.07+.95*v+.48*l)*(1.3-.72*m.b);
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
// Sweep in metres. Drop marks [x,z,radius,charge] into each ribbon before tessellation.
export function dune(ctx,x0,x1,shore,side,marks=[],detail=1,across=false){
 const {stage,add,rnd}=ctx,R=rnd(531),sin=Math.sin,exp=Math.exp
 const lobes=[]
 function pile(x,z,r,h,d,k){
   lobes.push([x,z,1/(r*r),h,1/(d*d)])
   if(k) for(let j=0;j<5;j++){
     let a=R()*6.28,q=.17+R()*.38
     pile(x+r*Math.cos(a)*.95,z+sin(a)*d*.89,r*q,h*q*(.51+R()*.5),d*q,k-1)
   }
 }
 for(let x=x0;x<x1;x+=.6+R()*2){
   let r=.45+R()*1.34
   pile(x,.19+R()*.51,r,.13+R()*.16,r*.58,2)
   pile(x,4.4+R()*2,r*1.9,.21+R()*.48,r,1)
 }
 for(let x=x0;x<x1;x+=.18+R()*.62)pile(x,-.25+R()*.75,.16+R()*.44,.08+R()*.22,.29,1)
 for(const [x,z,r] of marks){
   for(let j=0;j<12;j++){
     let a=j*2.4
     pile(x+sin(a)*r,(shore(x)-z-Math.cos(a)*r)*side,.11*r+.08,R()*.18*r,.18,0)
   }
 }
 // Preserve the contact patches and progressively space out distant rows.
 const rows=[]
 for(let x=x0;x<x1;){
   rows.push(x)
   let distance=across?Math.max(1,Math.abs(x)/12):Math.max(1,(x+12)/11)
   x+=distance/(19*detail)
 }
 const nx=rows.length,nz=Math.round(107*detail)
 rows.push(x1)
 const g=new T.PlaneGeometry(1,1,nx,nz),pos=g.attributes.position
 const field=new Float32Array(pos.count*3)
 for(let i=0;i<=nx;i++){
   let x=rows[i],blobs=lobes.filter(b=>(x-b[0])**2*b[2]<4.9)
   for(let j=0;j<=nz;j++){
     let k=i+j*(nx+1),t=j/nz,d=9*t*t+2*t-1.42,z=shore(x)-d*side
     let y=-.15+.062*sin(x*1.43+z*2)+.044*sin(4*z-.7*x)+.07*sin(2.4*z+.31*x)-.77*Math.max(0,.66-d)**1.77
     for(const [u,v,a,h,b] of blobs){
       let r=(x-u)**2*a+(d-v)**2*b
       if(r<5)y+=exp(-r*1.35)*h
     }
     if(across)y-=.46*exp(-((d-.41)**2)*1.31)
     if(!across)y-=.187*exp(-((d-.41)**2)*1.31);let shade=0,charge=0
     for(let [u,v,r,l] of marks){
       let q=Math.hypot(x-u,z-v)/r
       y=y*(1-exp(-q*q*1.43))-.174*exp(-q*q*2)+.075*exp(-((q-.84)**2)*13)
       shade=Math.max(shade,exp(-q*q*1.66))
       charge+=l*(exp(-q*q*4)+.43*exp(-((q-.71)**2)*39))
     }
     field.set([shade,charge,d],3*k);pos.setXYZ(k,x,y,z)
   }
 }
 if(side>0){let a=g.index.array;for(let i=0;i<a.length;i+=3)[a[i],a[i+1]]=[a[i+1],a[i]]}
 g.computeVertexNormals();g.setAttribute('field',new T.BufferAttribute(field,3))
 const hearth=new T.Vector4(0,0,0,0)
 let mat=new T.ShaderMaterial({
 uniforms:{plume:{value:relief(6,rnd)},t:stage.uT,hearth:{value:hearth}},
 vertexShader:`attribute vec3 field; varying vec3 p,N,F;void main(){p=position;N=normal;F=field;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
 fragmentShader:`varying vec3 p,N,F;uniform float t;uniform vec4 hearth;uniform sampler2D plume;
 ${noise}
 void main(){
 vec2 uv=p.xz*1.73+p.y*vec2(1.13,-1.2)-vec2(t*.06,0.);
 float a=f(uv),b=f(uv*3.4+2.*a),c=f(uv*8.+b*2.);
 vec2 st=vec2(p.x*.59+p.z*.29,p.z*.58+p.y*.45)+.11*vec2(b,a);
 vec4 g=texture2D(plume,fract(st*.41)*.43+.28),j=texture2D(plume,fract(st*.21+.4)*.43+.28);
 float r1=smoothstep(.04,.25,min(.5-abs(fract(st.x*.41)-.5),.5-abs(fract(st.y*.41)-.5)));
 float r2=smoothstep(.04,.25,min(.5-abs(fract(st.x*.21+.4)-.5),.5-abs(fract(st.y*.21+.4)-.5)));
 float curl=(g.r+g.g-.74)*r1*.51+(j.r+j.g-.74)*r2*.46;
 vec3 nn=normalize(N+vec3(b-.5,c-.5,a-.5)*.49);
 float s=dot(nn,normalize(vec3(-.72,.69,-.38)))+.27*(a+b+c-1.5)+curl*.64;
 float l=smoothstep(-.03,1.19,s+.19*p.y+.09*sin(p.x*1.6)+.17*min(p.y,0.));
 vec3 col=mix(vec3(.129,.099,.242),vec3(.38,.203,.34),smoothstep(-.76,.46,s+.52*p.y));
 col=mix(col,vec3(.86,.47,.29),l);
 col+=vec3(.24,.31,.27)*pow(l,3.);
 float rim=pow(1.-clamp(dot(nn,normalize(cameraPosition-p)),0.,1.),3.);
 col+=rim*vec3(.21,.17,.12)*smoothstep(-.21,.36,s);
 col*=.77+.16*sin(.7*p.x+.8*p.z)+.29*(a-.5);col=mix(col,vec3(.13,.129,.312),.58*smoothstep(.05,.98,p.y+.18)*smoothstep(2.,5.,F.z));col=mix(col,vec3(.069,.052,.149),F.x*.91);
 col+=vec3(.36,.223,.126)*exp(-9.*(F.z-1.42)*(F.z-1.42))*(.47+.82*a);col+=F.y*vec3(3.2,1.49,.22);
 col+=hearth.w*vec3(1.,.42,.09)*exp(-1.32*distance(p,hearth.xyz))*(.4+b);
 gl_FragColor=vec4(col,1.);
 }`})
 add(new T.Mesh(g,mat))
 let shadow=add(new T.Mesh(g,new T.ShadowMaterial({opacity:.34,color:'#674474',depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})))
 shadow.receiveShadow=true
 return hearth
}
// Face the bank towards the camera across the lane, or along the canal.
export function tide(ctx,entry,race=false){
 let {stage,rnd}=ctx,R=rnd(731),m=stage.sky.material
 m.fragmentShader=m.fragmentShader.replace('gl_FragColor =',`
 vec2 u=vec2(${entry?'q.z':'q.x'},q.y);
 float h=fbm(u*vec2(4.,33.)+fbm(u*9.)*.8);
 col=mix(vec3(.91,.515,.269),vec3(.57,.306,.348),smoothstep(-.09,.075,q.y+.057*h));
 col=mix(col,vec3(.121,.24,.566),smoothstep(.035,.31,q.y+.054*h));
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
export function foam(ctx,entry,shore,side,n,start,end){
 const R=ctx.rnd(210+side)
 for(let i=0;i<n;i++){
   let x=start+R()*(end-start),z=shore(x)+side*(.48+R()*.33),w=.54+R()**2*(entry?2.7:3.26)
   let o=bank(ctx,x,-.71+R()*(entry?.17:.21),z,w,w*(.45+.16*R())*(entry?1:.86),1+i%6,.02,.78)
   o.rotation.y=entry?(-1.35+.76*R()):0
   o.fade.value=.69;o.renderOrder=1140+Math.round(entry?-x*5:z*6)
 }
}
export function prints(ctx,entry,marks){
 const R=ctx.rnd(84)
 for(const [x,z,r,l] of marks){
  for(let i=0;i<5;i++){
    let a=R()*6.28,w=r*(R()*.75+.29)
    let o=bank(ctx,x+Math.sin(a)*r,-.06+R()*.12,z+Math.cos(a)*r,w,w*.73,2+i,0,1)
    if(entry)o.rotation.y=-1.57
    o.fade.value=.62;o.renderOrder=1250+i
    o.hot.set(.5,.4,.29*l)
  }
 }
}
