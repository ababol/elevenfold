// Adapted from Dawn’s merged caps. The canal bends in world space.
import {bank} from './cloud.js'
import * as T from 'three'
const {sin,cos,exp,max,min}=Math
// A strip of billows in lane coordinates (distance along, distance across).
// marks = [along,across,radius,load,light]. swell = [centre,radius,height].
export function field(ctx,{entry=false,start=-18,end=18,left=-10,right=1.6,marks=[],swell=[0,1,0],far=false,bend=x=>0,seed=13,prints=[]}={}){
 const R=ctx.rnd(seed),A=far?324:entry?775:484,B=far?107:entry?266:142
 const pos=[],data=[],ix=[],wind=(x)=>entry?.69*sin(max(0,x)*.53)+.82*sin(max(0,x)*.27):.17*sin(x*1.72)
 const world=(x,z)=>entry?[x,z+bend(x)*(far?1:min(1,max(0,z*.43)))]:[x,z]
 const dx=(end-start)/A,dz=(right-left+2)/B
 const H=new Float32Array((A+1)*(B+1)).fill(-2)
 // Blend low ellipsoidal caps before sampling. The skirts run past
 // each equator so that even a deep saddle has a continuous tangent.
 function dome(x,z,r,d,h){
  for(let i=max(0,Math.floor((x-r*1.6-start)/dx));i<=A&&start+i*dx<x+r*1.6;i++){
   let a=((start+i*dx-x)/r)**2
   for(let j=max(0,Math.floor((z-d*1.6-left+1)/dz));j<=B&&left-1+j*dz<z+d*1.6;j++){
    const u=a+((left-1+j*dz-z)/d)**2
    const l=i*(B+1)+j,y=h-(.38+.23*d)*u*(1+.19*u),k=.51
    H[l]=max(H[l],y)+.25*k*max(0,1-Math.abs(H[l]-y)/k)**2
   }
  }
 }
 for(let x=start-1;x<end+2;x+=1.52){
  for(let z=left-1;z<right+2;z+=1.22){
   const X=x+R()*.97,Z=z+R()*.82,h=.34+R()*.42
   dome(X,Z,1.14+.92*R(),1.08+R()*.75,h)
   const a=R()*6.28
   dome(X+cos(a)*.96,Z+sin(a)*.94,.61+.6*R(),.62+.48*R(),h-.23+.29*R())
  }
 }
 const heights=[],moving=[],base=[],feet=prints.map(()=>[])
 for(let i=0;i<=A;i++)for(let j=0;j<=B;j++){
   let x=start+dx*i,z=left-1+dz*j,k=i*(B+1)+j,[u,v]=world(x,z)
   let edge=min(z-left,right-z)+.095*sin(2.49*x)+.18*sin(x*1.53)
   let flat=far?1:T.MathUtils.smoothstep(Math.abs(z),.45,2.38)
   let h=(H[k]-.55)*(.36+.72*flat)+.012+.247*flat
   h+=flat*(.14*cos(.69*x+z)+.09*sin(z-x*.52))
   h+=far?.18+.53*sin(.8*z+x*.27)+.38*sin(x):max(0,-z-1)**2/(max(0,-z-1)+.75)*(entry?.24+.09*sin(x*.54+z*.42):.086+.039*sin(x*.65+z*.46))
   h-=max(0,.73-edge)**2*1.37
   let growth=exp(-(((x-swell[0])/swell[1])**2+(z/1.49)**2)*1.5)
   h+=swell[2]*growth*(1+.095*(H[k]-.53))
   let ao=entry&&!far?1-.22*exp(-1.36*(z+.43)**2)*exp(-.094*(x+.15)**2):1,hot=0
   if(growth>.001&&swell[2]&&i>0&&i<A&&j>0&&j<B){
    moving.push(k)
    base.push(swell[2]*growth*(1+.095*(H[k]-.53)))
   }
   for(let j=0;j<prints.length;j++){
    const [X,Z]=prints[j],q=((x-X)/.236)**2+((z-Z)/.153)**2
    if(entry&&q<6){
     // Light through the sole, a cool undercut where cloud rolls back
     // around the print and a few bright tips along its lip.
     const rim=exp(-((q-1.11)**2)*4.7)
     feet[j].push([k,-.064*exp(-q*1.3)+.044*exp(-((q-1.58)**2)*1.9),
       .78*rim+.17*exp(-q*.53),2.26*exp(-q*3.1)+.27*exp(-((q-1.96)**2)*3.3)])
    }
    else if(q<6)feet[j].push([k,-.108*exp(-q*1.14)+.064*exp(-((q-1.42)**2)*1.62),.74*exp(-q*.62),1.65*exp(-q*2.7)+.62*exp(-((q-.92)**2)*3)])
   }
   for(let [a,b,r,w,l] of marks){
    let q=((x-a)**2+(z-b)**2)/r**2
    h+=r*w*(.26*exp(-2*q)-.57*exp(-7*q))
    ao*=1-.84*w*exp(-1.6*q)
    hot+=l*exp(-3*q)
   }
   heights.push(h)
   pos.push(u,h,v);data.push(ao,hot,H[k],growth*swell[2])
   if(i*j)ix.push(k-B-2,k-B-1,k,k-B-2,k,k-1)
 }
 let g=new T.BufferGeometry()
 g.setIndex(ix)
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('cloud',new T.Float32BufferAttribute(data,4))
 g.computeVertexNormals()
 // Dynamic slopes come from the displaced surface in the fragment shader.
 let wave=new T.Vector2(),pulse=new T.Vector4(),glow=new T.Vector3(1.95,.788,.18)
 let mat=new T.ShaderMaterial({uniforms:{wave:{value:wave},pulse:{value:pulse},glow:{value:glow}},
 vertexShader:`attribute vec4 cloud; varying vec4 c;varying vec3 p,N;
 void main(){p=position;c=cloud;N=normal;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader:`
 varying vec4 c;varying vec3 p,N;uniform vec2 wave;uniform vec4 pulse;uniform vec3 glow;
 void main(){
 vec3 m=normalize(N);
 float l=dot(m,normalize(vec3(-.69,.57,-.64)));
 float crest=smoothstep(.19,.81,c.z);
 float through=smoothstep(-.44,.83,l+.31*(crest-.5));
 float warm=through*through;
 vec3 col=mix(vec3(.124,.107,.253),vec3(.397,.322,.526),through*.65+.35*crest);
 col=mix(col,vec3(.99,.611,.46),warm*.69);
 col+=vec3(.33,.352,.297)*smoothstep(.59,1.,through)*(.43+.57*crest);
 col*=.6+.4*smoothstep(-.56,.14,p.y);
 col+=vec3(.47,.207,.086)*smoothstep(.1,2.2,c.w);
 col*=c.x*(.79+.16*crest)*${entry?'.813':'1.'};
 col+=vec3(2.42,1.066,.294)*c.y+glow*pulse.w*exp(-1.68*distance(p,pulse.xyz));
 col+=wave.y*vec3(1.,.51,.19)*exp(-.73*abs(abs(p.x-1.6)-wave.x));
 col=mix(col,vec3(.48,.32,.49),.57*smoothstep(19.,53.,length(cameraPosition-p)));
 gl_FragColor=vec4(col,1.);
 }`})
 let o=ctx.add(new T.Mesh(g,mat))
 const shadow=ctx.add(new T.Mesh(g,new T.ShadowMaterial({opacity:.27,color:'#624982',depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})))
 shadow.receiveShadow=true;shadow.renderOrder=702
 function point(x,z){
  let [u,v]=world(x,z)
  let i=Math.round((x-start)/dx),j=Math.round((z-left+1)/dz)
  return [u,heights[i*(B+1)+j]||0,v]
 }
 // Translucent relief breaks the contour at the water, along the hills and at the heel.
 function soft(o){
   // Diffuse the few fringes into the slope.
   o.material.fragmentShader=o.material.fragmentShader.replace('texture2D(tex,uv)','texture2D(tex,p+.18*(uv-p),2.3)').replace('v=f(q),b=f(q*2.7+v)','v=.5,b=.5')
   o.fade.value=.61
 }
 function tuft(x,z,size,h=.64,dy=0,sun=.8){
   let [u,y,v]=point(x,z)
   const puff=bank(ctx,u,y+dy,v,size,size*h,1+Math.floor(R()*5),0,sun)
   puff.material.fragmentShader=puff.material.fragmentShader.replace("alpha*fade","alpha*fade*smoothstep(.04,.44,p.y)")
   if(entry)puff.rotation.y=-1.52;soft(puff);puff.renderOrder=Math.round(1100+(entry?-u:v)*6)
   return puff
 }
 for(let i=0;i<33;i++){
   let x=start+R()*(end-start),z=far?left+.43+R()*2:-(1.55+R()*5)
   tuft(x,z,.6+R()**2*4.1,.38+R()*.27,-.11,.46+R()*.56)
 }
 if(!entry){
  for(let i=0;i<23;i++){
   let x=R()*26-13
   let puff=bank(ctx,x,-.42+R()*.184+.086*sin(2.36*x),2.265+R()*.33,1.24+R()*2.1,.76+R()*.99,1+i%5,0,.48+.21*cos(x))
   soft(puff);puff.renderOrder=1140+i
   // Let spray disappear into the water before the lower edge of the card.
   puff.material.uniforms.shore={value:new T.Vector2(puff.position.y+.74,puff.geometry.parameters.height)}
   puff.material.fragmentShader='uniform vec2 shore;\n'+puff.material.fragmentShader.replace("alpha*fade","alpha*fade*smoothstep(-.02,.29,shore.x+(p.y-.5)*shore.y)")
  }
 }
 if(entry)for(let i=0;i<53;i++){
   let x=start+R()*(end-start)
   tuft(x,far?left+.36:right-.36,1.28+R()*2.13,.45,-.21,.84)
 }
 if(!far){
   for(let i=0;i<(entry?18:0);i++){
    let x=start+R()*(end-start)
    tuft(x,right-.47+R()*.63,.58+R()**2*1.62,.39+R()*.21,-.135)
   }
   for(let i=0;i<26;i++){
    let x=entry?R()*18-4:R()*24-12,z=i%2?-2.45-R()*1.14:right-.44+R()*.37
    if(!entry&&z>0)continue
    let o=tuft(x,z,.58+R()*1.34,.32+.14*R(),-.087,.71)
    o.fade.value=.82
   }
   for(let [x,z,r] of marks){
    for(let i=0;i<4;i++){
     let a=R()*6.28
     tuft(x+cos(a)*r*.58,z+sin(a)*r*.56,r*(.19+R()*.63),.65,.018+R()**3*.096,1.14)
    }
   }
 }
 const P=g.attributes.position,C=g.attributes.cloud
 function swellTo(strength){
  for(let i=0;i<moving.length;i++){
   let k=moving[i]
   P.setY(k,heights[k]+base[i]*(strength-1))
   C.setW(k,data[4*k+3]*strength)
  }
  const n=g.attributes.normal
  for(let k of moving){
    const u=(P.getY(k+B+1)-P.getY(k-B-1))/(dx*2),v=(P.getY(k+1)-P.getY(k-1))/(dz*2)
    const l=1/Math.hypot(u,1,v)
    n.setXYZ(k,-u*l,l,-v*l)
  }
  n.needsUpdate=P.needsUpdate=C.needsUpdate=true
 }
 function stamp(i,w){
  for(let [k,d,a,l] of feet[i]){
   P.setY(k,heights[k]+d*w)
   C.setX(k,1-w*a);C.setY(k,w*l)
  }
  P.needsUpdate=C.needsUpdate=true
 }
 return {o,point,pulse,tuft,glow,wave,swellTo,stamp}
}
