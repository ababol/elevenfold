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
// Blossom crowns share the relief only. Keep their original pigment.
const blossom='vec3(.068,.052,.223),vec3(.368,.261,.572)'
const lilac='vec3(.108,.083,.205),vec3(.394,.305,.509)'
const shadows={lilac,morning:'vec3(.113,.091,.204),vec3(.394,.318,.506)',
 sunlit:'vec3(.132,.109,.182),vec3(.388,.342,.473)'}
export function bank({stage,add,rnd,petals=false,cloudPalette='lilac'},x,y,z,w,h,seed=1,air=0,sun=1,tint='#efaf9e'){
 const highSun=!petals&&cloudPalette==="sunlit"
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
    vec3 col=mix(${petals?blossom:shadows[cloudPalette]},clamp(.24*l+.62*p.y+.18*m.b+.3*(v-.5),0.,1.));
    col+=vec3(${highSun?'.148,.093,.092':'.17,.078,.071'})*light;
    float lit=pow(light,1.3)*smoothstep(.39,.92,l);
    col=mix(col,vec3(${highSun?'.902,.65,.521':'.98,.615,.39'}),lit*sun);
    col+=vec3(1.54,1.08,.56)*sun*pow(light,1.4)*exp(-4.3*m.b)*(.45+l);
    col=mix(col,tint,air);
    float r=length((p-hot.xy)*vec2(2.,1.));
    col+=hot.z*vec3(.20,.64,1.45)*exp(-8.*r)*(.07+.95*v+.48*l)*(1.3-.72*m.b);
    float peak=max(col.r,max(col.g,col.b));
    col=max(col,vec3(peak*mix(.46,.32,smoothstep(.115,.47,peak))));
    gl_FragColor=vec4(col,alpha*fade);
  }`
 })))
 mesh.position.set(x,y,z);mesh.renderOrder=Math.round(-1000+z*10)
 mesh.hot=hot;mesh.fade=mesh.material.uniforms.fade
 return mesh
}
const {sin,cos,exp,max,min}=Math
// Walking coordinates are distance along the bank, then distance across.
// Only the banks draw. This low frequency profile also locates props.
export function field(ctx,{entry=false,start=-18,end=18,left=-10,right=1.6,marks=[],swell=[0,1,0],far=false,backLight=false,seed=13,prints=[]}={}){
 const R=ctx.rnd(seed+(far?312:0)),pulse=new T.Vector4(),wave=new T.Vector2(),glow=new T.Vector3(1.95,.788,.18)
 const highSun=ctx.cloudPalette==="sunlit"
 const [cx,rx,dy]=swell,heads=[],stamps=[]
 const wind=x=>.69*sin(max(0,x)*.53)+.82*sin(max(0,x)*.27)
 const world=(x,z)=>entry?[z+wind(x),-x]:[x,z]
 function base(x,z){
   const f=T.MathUtils.smoothstep(Math.abs(z),.45,2.38)
   let h=.03+.046*sin(1.71*x+z*.8)+f*(.43+.15*cos(.69*x+z)+.11*sin(z-x*.52))
   h+=far?.7+.69*sin(.8*z+x*.27)+.38*sin(x):max(0,-z-1)**2/(max(0,-z-1)+.75)*(entry?.39+.13*sin(x*.54+z*.42):.086+.039*sin(x*.65+z*.46))
   if(entry)h-=max(0,.61-min(z-left,right-z))**2*1.1
   return h
 }
 const lift=(x,z)=>dy*exp(-(((x-cx)/rx)**2+(z/1.49)**2)*1.24)
 function point(x,z){
   const [u,v]=world(x,z)
   return [u,base(x,z)+lift(x,z),v]
 }
 // Every layer samples the same normal, thickness and sky visibility as bank().
 function plume(u,y,v,w,h,sun,alpha=1,tilt=0){
   if(entry&&w>1.3&&!tilt){
    if(far){u+=.93;y-=.44;h*=.9}
    else if(u-wind(-v)<0){
     u-=w>5?.71:.51
     y-=.43
     w*=.88
     h*=.86
    }
   }
   if(!entry&&v<-.7){y-=.19;sun*=backLight?1.27:.61}
   if(!entry&&w>1.3){
    if(v>1.15){w*=1.17;y-=.11;h*=1.12}
    else if(v<-.72){h*=.86;w*=1.19}
   }
   const p=bank(ctx,u,y,v,w,h,1+Math.floor(R()*6),0,sun)
   p.renderOrder=Math.round(-520+v*10)
   p.rotation.x=tilt;p.fade.value=alpha
   const m=p.material
   Object.assign(m.uniforms,{pulse:{value:pulse},wave:{value:wave},glow:{value:glow}})
   m.vertexShader='varying vec3 wp;'+m.vertexShader.replace('p=uv;', 'p=uv;wp=(modelMatrix*vec4(position,1.)).xyz;')
   m.fragmentShader='varying vec3 wp;uniform vec4 pulse;uniform vec2 wave;uniform vec3 glow;'+m.fragmentShader.replace('float peak=',`
    col+=glow*pulse.w*exp(-1.75*distance(pulse.xyz,wp))*(.48+.85*m.b);
    col+=wave.y*vec3(1.,.51,.19)*exp(-.73*abs(abs(wp.x-1.6)-wave.x));
    float peak=`)
    m.fragmentShader=m.fragmentShader.replace('float peak=',`
      float cream=smoothstep(.35,.88,p.y+.13*(v-.5)+.19*(light-.5));
      col*=mix(${highSun?'vec3(.876,.847,.924),vec3(.958,.959,.942)':'vec3(.82,.785,.945),vec3(1.,.949,.827)'},cream);
      col+=cream*cream*vec3(.18,.12,.064);
      float peak=`)
    if(!entry&&v<-.7&&!backLight) m.fragmentShader=m.fragmentShader.replace('float peak=','col*=.63; float peak=')
   if(!entry&&w>1.3&&v>1.15){
    m.fragmentShader=m.fragmentShader.replace('float peak=',`
      float sideLight=smoothstep(.35,.76,p.y+.19*(v-.5)+.19*(light-.5));
      col*=mix(${highSun?'vec3(.93,.94,1.),vec3(.993,.972,.903)':'vec3(.85,.89,1.),vec3(1.,.96,.79)'},sideLight);
      col+=sideLight*sideLight*vec3(.09,.065,.044);
      float peak=`).replace('texture2D(tex,uv)','texture2D(tex,uv,.51)')
   }
   if(entry||v>1.15){
    m.fragmentShader=m.fragmentShader.replace('float peak=',`
      alpha*=smoothstep(-.559,-.41,wp.y+.24*(v-.5)+.095*(b-.5));
      float peak=`)
   }
   return p
 }
 function tuft(x,z,size,h=.64,d=0,sun=.88){
   const [u,y,v]=point(x,z)
   return plume(u,y+d,v,size,size*h,sun,.59)
 }
 if(!entry){
  for(let x=start;x<end;x+=2.21){
   plume(x,.2+R()*.38,-3.9-R()*1.7,6+R()*4,2+1.6*R(),.7)
   plume(x+.71,-.07+R()*.4,-1.15-R(),4.4+3*R(),1.72+R()*1.36,.88)
  }
  for(let x=start;x<end;x+=1.46){
   plume(x,-.29+R()*.14,-.27,4.7+R()*1.71,1.56+R()*.51,1.12)
   plume(x+R(),-.16+.05*sin(2*x),.68,3.8+1.83*R(),.94+R()*.27,1.13)
   plume(x+.41,-.32+R()*.08,1.18+R()*.53,4.3+R()*1.8,1.31+R()*.44,.96)
  }
  for(let x=start;x<end;x+=2.14){
   plume(x,-.39+.18*sin(x*1.52),1.86+R()*.72,3.31+R()*2,1.56+R()*.65,.82,.94)
   plume(x+R(),-.39+R()*.08,2.53,1.73+R()*2,.92+R()*.57,.77,.48)
  }
  for(let x=start;x<end;x+=.64+R()*.62){
   let p=plume(x,.009+R()*.08,.86,1.28+R()*.92,.55+R()*.29,1,.43)
   p.material.vertexShader=p.material.vertexShader.replace('void main()', 'uniform float t;void main()').replace('vec4(position,1.);}', 'vec4(position+vec3(.113*sin(t*.71+wp.x),.035*cos(wp.x+t),0.),1.);}')
  }
  if(dy){
   for(let i=0;i<12;i++){
    let a=(R()-.5)*rx*1.32
    let h=dy*(.63+.32*R())+1.6
    let peak=dy*(.93-.74*(a/rx)**2)
    let o=plume(cx+a,0,-.73+R()*.81,rx*(1.67+R()*.95),h,.77+.28*R())
    heads.push([o,peak-.29*h])
   }
   // One lower head hugs the heels as the rear mass lifts.
   if(dy>3||dy<1.5){
     const brim=plume(cx,0,.57,2.1,.81,1.08,.91)
     heads.push([brim,dy-.14])
   }
   for(let i=0;i<6;i++){
    const a=rx*(R()-.5)*1.33
    const o=plume(cx+a,0,.81+i*.15,rx*1.9,dy*.54+1.21,.86)
    heads.push([o,dy*(.52-.82*(a/rx)**2)-.08-(dy<1.5?.22:0)])
   }
  }
 }else{
  for(let x=end;x>start;x-=1.16){
   for(let z=far?left+.84:-7;z<right;z+=2.45){
    if(!far&&z> -1.44)break
    let [u,y,v]=point(x,z)
    plume(u,y-.31,v,5.7+R()*2,2.26+R()*1.01,.92)
   }
   let z=far?left+.79:-1.98
   let [u,y,v]=point(x,z)
   plume(u,y-.05,v,3.55+R()*1.4,1.74+R()*.86,.93)
   if(!far){
    plume(wind(x)+1.81,-.052,v,1.88+1.15*R(),1.21+.9*R(),.95)
    plume(wind(x)-.1,-.15,v,5.42,5.74,1.31,1,-1.45)
   }
  }
 }
 function swellTo(k){
   for(const [p,y] of heads){
    p.position.y=-.34+(y+.34)*k
    p.scale.y=.35+.65*k
    p.fade.value=min(1,k*4)
   }
 }
 swellTo(1)
 for(const [x,z,r] of marks){
  for(let j=0;j<4;j++)tuft(x+r*(R()-.5),z+.29,r*(.5+R()),.64,.045)
 }
 for(const [x,z] of prints){
   const [u,y,v]=point(x,z)
   let p=plume(u,y+.045,v,.83,.98,1,1,-1.32)
   p.material.fragmentShader=p.material.fragmentShader.replace('float peak=',`
    float d=length((p-.5)*vec2(2.8,2.5))+.16*(b-.5);
    alpha*=1.-smoothstep(.59,.94,d);
    col*=.36+.5*smoothstep(.4,.8,d);
    col+=vec3(4.,1.54,.32)*exp(-8.*d*d);
    float peak=`)
   if(entry){
    p.geometry.dispose()
    p.geometry=new T.PlaneGeometry(.83,.98,24,24)
    let pos=p.geometry.attributes.position
    for(let i=0;i<pos.count;i++){
      let d=(pos.getX(i)/.225)**2+(pos.getY(i)/.294)**2
      pos.setZ(i,.066*exp(-5*(d-.86)**2)-.042*exp(-4*d))
    }
    p.material.fragmentShader=p.material.fragmentShader.replace('alpha*=1.-smoothstep(.59,.94,d);','alpha=mix(.92,1.,v)*(1.-smoothstep(.54,.91,d+.21*(v-.5)));').replace('col*=.36+.5*smoothstep(.4,.8,d);','col*=.12+.91*smoothstep(.52,.87,d);col+=vec3(.32,.16,.012)*exp(-3.3*d*d);').replace('4.,1.54,.32','5.45,2.84,.22')
   }
   p.renderOrder=-290
   stamps.push(p)
 }
 function stamp(i,w){stamps[i].fade.value=w}
 return {point,pulse,tuft,glow,wave,swellTo,stamp}
}
