import {bank} from './air.js'
import * as T from 'three'
const {sin,cos,exp,max,min}=Math
// A strip of billows in lane coordinates (distance along, distance across).
// marks = [along,across,radius,load,light]. swell = [centre,radius,height].
export function field(ctx,{entry=false,start=-18,end=18,left=-10,right=1.6,marks=[],swell=[0,1,0],far=false,seed=13}={}){
 const R=ctx.rnd(seed),A=far?230:470,B=far?70:142
 const pos=[],data=[],ix=[],wind=(x)=>entry?.82*sin(x*.53)+1.2*sin(x*.27):.17*sin(x*1.72)
 const world=(x,z)=>entry?[z+wind(x),-x]:[x,z]
 const dx=(end-start)/A,dz=(right-left+2)/B
 const H=new Float32Array((A+1)*(B+1)).fill(-2)
 // Merge caps smoothly, including smaller lobes swept across each shoulder.
 function dome(x,z,r,d,h,k){
  for(let i=max(0,Math.floor((x-r-start)/dx));i<=A&&start+i*dx<x+r;i++){
   let a=((start+i*dx-x)/r)**2
   for(let j=max(0,Math.floor((z-d-left+1)/dz));j<=B&&left-1+j*dz<z+d;j++){
    let u=1-a-((left-1+j*dz-z)/d)**2
    if(u<0)continue
    let l=i*(B+1)+j,y=h-(1-Math.sqrt(u))*d
    H[l]=max(H[l],y)+.25*k*max(0,1-Math.abs(H[l]-y)/k)**2
   }
  }
 }
 for(let x=start-1;x<end+2;x+=1.38){
  for(let z=left+1;z<right+.6;z+=1.26){
   let r=1.1+R()*1.23,d=1+R()*.69,y=.13+R()*.36
   dome(x,z,r,d,y,.52)
   for(let j=0;j<14;j++){
    let l=R()*.91,a=R()*6.28,b=.08+R()*.44
    dome(x+cos(a)*r*l,z+sin(a)*d*l,b*1.17,b,y-l*l*d*.51+.33*R(),b*.29)
   }
  }
 }
 const heights=[]
 for(let i=0;i<=A;i++)for(let j=0;j<=B;j++){
   let x=start+dx*i,z=left-1+dz*j,k=i*(B+1)+j,[u,v]=world(x,z)
   let edge=min(z-left,right-z)+.13*sin(3*x)+.16*sin(x*1.71)+.3*wind(x)
   let flat=far?1:min(1,Math.abs(z)*.54)**2
   let h=H[k]*(.126+.78*flat)-.089+.043*sin(1.7*x)+.052*sin(z*3+x)
   h+=flat*(.21*cos(.94*x+z)+.17*sin(2*z-x*.72))
   h+=far?.7+.69*sin(.8*z+x*.27)+.38*sin(x):max(0,-z-1)*(entry?.37+.22*sin(x*.75+z*.55):.078+.052*sin(x*.75+z*.55))
   h-=max(0,.64-edge)**2*1.57
   let growth=exp(-(((x-swell[0])/swell[1])**2+(z/1.49)**2)*1.5)
   h+=swell[2]*growth*(1+.22*(H[k]-.45))
   let ao=1,hot=0
   for(let [a,b,r,w,l] of marks){
    let q=((x-a)**2+(z-b)**2)/r**2
    h+=r*w*(.26*exp(-2*q)-.57*exp(-7*q))
    ao*=1-.84*w*exp(-1.6*q)
    hot+=l*exp(-3*q)
   }
   heights.push(h)
   pos.push(u,h,v);data.push(ao,hot,edge,growth*swell[2])
   if(i*j)ix.push(k-B-2,k-B-1,k,k-B-2,k,k-1)
 }
 let g=new T.BufferGeometry()
 g.setIndex(ix)
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('cloud',new T.Float32BufferAttribute(data,4))
 g.computeVertexNormals()
 let pulse=new T.Vector4(),glow=new T.Vector3(1.95,.788,.18)
 let mat=new T.ShaderMaterial({uniforms:{t:ctx.stage.uT,pulse:{value:pulse},glow:{value:glow}},
 vertexShader:`attribute vec4 cloud; varying vec4 c;varying vec3 p,N;
 void main(){p=position;c=cloud;N=normal;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader:`varying vec4 c;varying vec3 p,N; uniform float t;uniform vec4 pulse; uniform vec3 glow;
 float hash(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 float f(vec2 p){return n(p)*.5+n(p*2.15)*.27+n(p*4.38)*.15+n(p*9.12)*.08;}
 void main(){
 vec2 q=vec2(p.x+.71*p.y,p.z+.49*p.y)*2.6-t*.028;
 float a=f(q),b=f(q*3.4+a);
 vec3 v=normalize(cameraPosition-p);
 vec3 m=normalize(N+.47*(vec3(a,b,f(q+9.))-.5));
 float l=dot(m,normalize(vec3(-.72,.59,-.84)))+.41*(a-.5)+.32*(b-.5);
 float rim=1.-clamp(dot(m,v),0.,1.);
 float lit=smoothstep(-.16,.94,l);
 float valley=smoothstep(-.58,.29,p.y+.35*a-.19);
 vec3 col=mix(vec3(.064,.062,.157),vec3(.219,.176,.356),.21+.53*valley+.32*(a-.3));
 col=mix(col,vec3(.71,.341,.284),lit*valley);
 col+=vec3(.39,.286,.19)*pow(lit,2.)*valley;
 col+=vec3(.47,.35,.206)*pow(rim,3.)*valley*(.32+.8*lit);
 col+=vec3(.22,.063,.071)*exp(-4.*abs(p.y+.53));
 col+=vec3(.69,.325,.092)*smoothstep(.1,1.9,c.w)*(.36+a)*(.48+b);
 col*=c.x;
 col+=vec3(.275,.17,.083)*exp(-9.*abs(p.y+.032))*smoothstep(.72,1.42,c.z)*(.25+.75*a);
 float shade=smoothstep(.03,.93,f(p.xz*.31+1.3));
 col=mix(col*.44+vec3(.009,.025,.065),col,shade);
 col*=.9+.3*(b-.45);
 col+=vec3(1.95,.788,.18)*c.y+glow*pulse.w*exp(-1.68*distance(p,pulse.xyz))*(a+.5);
 col=mix(col,vec3(.48,.32,.49),.57*smoothstep(19.,53.,length(cameraPosition-p)));
 gl_FragColor=vec4(col,1.);
 }`})
 let o=ctx.add(new T.Mesh(g,mat))
 function point(x,z){
  let [u,v]=world(x,z)
  let i=Math.round((x-start)/dx),j=Math.round((z-left+1)/dz)
  return [u,heights[i*(B+1)+j]||0,v]
 }
 // Translucent relief breaks the contour at the water, along the hills and at the heel.
 function tuft(x,z,size,h=.64,dy=0,sun=.8){
   let [u,y,v]=point(x,z)
   const puff=bank(ctx,u,y+dy,v,size,size*h,1+Math.floor(R()*5),0,sun)
   puff.material.fragmentShader=puff.material.fragmentShader.replace("alpha*fade","alpha*fade*smoothstep(.04,.44,p.y)")
   puff.renderOrder=Math.round(-700+v*5)
   return puff
 }
 for(let i=0;i<100;i++){
   let x=start+R()*(end-start),z=far?left+.43+R()*2:-(1.55+R()*5)
   tuft(x,z,.6+R()**2*4.1,.38+R()*.27,-.11,.46+R()*.56)
 }
 if(!entry){
  for(let i=0;i<69;i++){
   let x=R()*26-13
   let puff=bank(ctx,x,-.39+R()*.17+.086*sin(2.36*x),1.96+R()*.33,1.24+R()*2.1,.76+R()*.99,1+i%5,0,.48+.21*cos(x))
   puff.renderOrder=-480+i
   puff.material.fragmentShader=puff.material.fragmentShader.replace("alpha*fade","alpha*fade*smoothstep(.04,.44,p.y)")
  }
 }
 if(!far){
   for(let i=0;i<54;i++){
    let x=start+R()*(end-start)
    tuft(x,right-.47+R()*.63,.58+R()**2*1.62,.39+R()*.21,-.135)
   }
   for(let [x,z,r] of marks){
    for(let i=0;i<10;i++){
     let a=R()*6.28
     tuft(x+cos(a)*r*.58,z+sin(a)*r*.56,r*(.19+R()*.63),.65,.018+R()**3*.096,1.14)
    }
   }
 }
 return {o,point,pulse,tuft,glow}
}
