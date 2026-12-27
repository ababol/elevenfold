import * as T from 'three'
const {cos,sin,PI}=Math
// Tapered blades, folded petals and firefly pollen in one batch.
export function flowers(ctx,seed=88){
 const R=ctx.rnd(seed),v=[],c=[],ix=[]
 const colors=['#493869','#455581','#56909a','#e98d7d','#efb672','#7b679a']
 function petal(x,y,z,a,h,r,w,m,end,bend=0){
  let j=v.length/3
  for(let i=0;i<=5;i++){
   let t=i/5, d=r*t**1.5,b=w*(sin(PI*t)**.66+.012)
   let color=m.clone().lerp(end,t*t)
   for(let k=-1;k<=1;k++){
    v.push(x+cos(a)*d-sin(a)*b*k,y+h*t+bend*t*t+(k===0?b*.53:0),z+sin(a)*d+cos(a)*b*k)
    c.push(...color.clone().multiplyScalar(k===-1?.69:1).toArray())
    if(i*k||i&&k===0)if(k!==-1)ix.push(j-4,j-3,j,j-4,j,j-1)
    j++
   }
  }
 }
 function bunch(p,s=1,count=1){
  let [x,y,z]=p
  for(let i=0;i<18;i++){
   let a=R()*6.28,h=(.13+R()*.39)*s,r=(.065+R()*.35)*s
   let start=new T.Color(colors[Math.floor(R()*3)]),tip=new T.Color(colors[Math.floor(R()*5)+1])
   petal(x,y-s*.09,z,a,h,r,.018*s+R()*.021*s,start,tip,-.11*s)
  }
  for(let i=0;i<count;i++){
   let h=(.32+R()*.43)*s,a=6.28*R(),r=(R()*.27+.03)*s
   petal(x,y-s*.07,z,a,h+s*.07,r,.011*s,new T.Color('#694272'),new T.Color('#ffb949'))
   const X=x+cos(a)*r,Z=z+sin(a)*r
   let glow=new T.Color().setRGB(3.4,1.49,.34)
   for(let j=0;j<7;j++){
    petal(X,y+h,Z,a+j*.898,.041*s,.116*s,.041*s,glow,new T.Color(i%3?'#ffc498':'#ffe6b5'),.05*s)
   }
   petal(X,y+h,Z,0,.139*s,.017*s,.026*s,glow,glow)
  }
 }
 function flush(){
  let g=new T.BufferGeometry()
  g.setIndex(ix)
  for(let [k,d] of [['position',v],['color',c]])g.setAttribute(k,new T.Float32BufferAttribute(d,3))
  // Shade at a covered sample so a subpixel petal tip cannot extrapolate
  // a negative HDR colour from outside its triangle.
  return ctx.add(new T.Mesh(g,new T.ShaderMaterial({
   side:T.DoubleSide,vertexColors:true,
   vertexShader:`centroid varying vec3 pigment;void main(){pigment=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`centroid varying vec3 pigment;void main(){gl_FragColor=vec4(clamp(pigment,vec3(.035,.02,.025),vec3(3.4)),1.);}`
  })))
 }
 return {bunch,flush}
}
export function meadow(ctx,near,far){
 const R=ctx.rnd(526),f=flowers(ctx)
 for(let i=0;i<182;i++){
  let x=R()*21-3,z=i%2?-1.75-R()*3:2.02+R()*.36
  f.bunch(near.point(x,z),.38+R()*.95,i%6===0?3:i%2)
  f.bunch(far.point(x,7+R()*2),.56+R(),i%3)
 }
 f.flush()
}
import {bank} from './air.js'
export function orchard(ctx,trees){
 const R=ctx.rnd(833)
 const petals=new T.InstancedMesh(new T.OctahedronGeometry(),new T.MeshStandardMaterial({color:'#ff9490',emissive:'#88374b'}),trees.length*46)
 let j=0
 for(let {at:[x,y,z],s,ry} of trees){
  for(let i=0;i<10;i++){
   let a=i*2.39
   const o=bank({...ctx,petals:true},x+(i?cos(a)*1.6:0)*s,y+(i?3.16+.63*cos(a*2):4.12)*s,z+1.63*s+.45*s*sin(a),s*(2.81+R()*1.7),s*(2.02+R()),1+i%5,.07,.83)
   o.material.fragmentShader=o.material.fragmentShader.replace('col=mix(col,tint,air);','col=mix(col,tint,air)*vec3(1.09,.44,.55)+vec3(.132,.009,.012);')
   o.renderOrder=-810+i
  }
  // Small sprays at the ends of the lower boughs, below the main crown.
  for(let j=0;j<10;j++){
   let a=j*2.39,h=2.78+.73*cos(a*2),r=2.19+.58*cos(3*a),ang=a-ry
   let o=bank({...ctx,petals:true},x+cos(ang)*r*s,y+s*(h+.17),z+s*(sin(ang)*r+.19),1.44*s,.94*s,2+j%4,.01,.82)
   o.material.fragmentShader=o.material.fragmentShader.replace('col=mix(col,tint,air);','col=col*vec3(1.05,.38,.54)+vec3(.11,.006,.018);')
   o.renderOrder=-780+j
  }
  for(let i=0;i<46;i++){
   let dummy=new T.Object3D()
   dummy.position.set(x+s*(R()-.37)*6,y+s*(.1+R()*3.84),z+s*R()*1.7)
   dummy.rotation.set(R()*3,R()*3,R()*3)
   dummy.scale.set(.041*s,.084*s,.012*s)
   dummy.updateMatrix()
   petals.setMatrixAt(j++,dummy.matrix)
  }
 }
 if(j)ctx.add(petals)
}
export function verge(ctx,lane,skip=0){
 const f=flowers(ctx),R=ctx.rnd(78)
 for(let i=0;i<113;i++){
   let x=R()*26-13
   if(Math.abs(x)<skip||x<-3&&x>-6.7)continue
   f.bunch(lane.point(x,i%4?-2-R()*3:1.26),.31+.8*R(),i%3)
 }
 f.flush()
}
// Dew arcs start on a shelf, break into refracting drops and land in the canal.
export function spring(ctx,p,span,height,seed=431){
 const R=ctx.rnd(seed),v=[],c=[],ix=[]
 const points=[]
 for(let i=0;i<13;i++){
  const x=p[0]+(R()-.5)*.24,z=p[2]+(R()-.5)*.34,y=p[1],h=height*(.45+.7*R()),d=span*(.61+.62*R())
  for(let j=0;j<=32;j++){
   let t=j/32,b=.013*(1-t*t)
   let a=x+d*t,l=y+(4*h*t)*(1-t)-(.56+y)*t*t
   let k=v.length/3
   for(let sign of [-1,1]){
    v.push(a+b*sign,l,z+.26*t*t)
    c.push(.65,1.33,1.48,.44*(1-t**1.5))
   }
   if(j)ix.push(k-2,k-1,k,k,k-1,k+1)
   if(R()<.062)points.push([a+.15*R(),l+.12*R(),z+.08])
  }
 }
 const g=new T.BufferGeometry()
 g.setIndex(ix)
 g.setAttribute('position',new T.Float32BufferAttribute(v,3))
 g.setAttribute('color',new T.Float32BufferAttribute(c,4))
 ctx.add(new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,vertexColors:true,depthWrite:false,blending:T.AdditiveBlending})))
 gleam(ctx,points,.052)
}
export function gleam(ctx,points,size){
 let v=[],ix=[],R=ctx.rnd(841)
 for(let p of points){
  let s=size*(.35+R()**3)
  for(let j=0;j<2;j++){
    const k=v.length/3
    for(let i=0;i<4;i++)v.push(p[0]+s*(j?.17:1)*cos(i*PI*.5),p[1]+s*(j?1.32:.2)*sin(i*PI*.5),p[2])
    ix.push(k,k+1,k+2,k,k+2,k+3)
  }
 }
 const g=new T.BufferGeometry()
 g.setIndex(ix)
 g.setAttribute('position',new T.Float32BufferAttribute(v,3))
 ctx.add(new T.Mesh(g,new T.MeshBasicMaterial({color:new T.Color(3.6,2.1,1.06),side:T.DoubleSide})))
}
export function seeds(ctx,lane,entry=false){
 let R=ctx.rnd(843),points=[]
 for(let i=0;i<117;i++){
  let a=entry?R()*13-1:R()*22-11
  let p=lane.point(a,R()*4.55-3.17)
  p[1]+=.22+R()**2*1.76
  if(entry&&p[0]<-.28&&p[2]>-.4)continue
  points.push(p)
 }
 gleam(ctx,points,entry?.021:.033)
}
// Depress the surface before the flower opens. The ring is loose vapour.
export function footsteps(ctx,lane,prints,side=false){
 const tex=document.createElement('canvas')
 tex.width=tex.height=64
 const c=tex.getContext('2d'),g=c.createRadialGradient(32,32,1,32,32,32)
 for(const [t,a] of [[0,1],[.22,.67],[.55,.18],[1,0]])g.addColorStop(t,'rgba(255,255,255,'+a+')')
 c.fillStyle=g;c.fillRect(0,0,64,64)
 const map=new T.CanvasTexture(tex)
 const R=ctx.rnd(32)
 return prints.map(([x,z],i)=>{
  let p=lane.point(x,z),f=flowers(ctx,140+i)
  f.bunch([0,0,0],(side?.78:.56)+.16*R(),1)
  const lamp=ctx.add(new T.Sprite(new T.SpriteMaterial({map,color:side?new T.Color(1.76,.61,.095):new T.Color(2.1,1.16,.045),blending:T.AdditiveBlending,depthWrite:false})))
  lamp.position.set(p[0],p[1]+.053,p[2]+.042)
  lamp.scale.set(side?.75:.39,side?.31:.17,1)
  lamp.renderOrder=42
  let flower=f.flush()
  flower.position.set(p[0],p[1]-.017,p[2])
  const puffs=Array.from({length:5},(_,k)=>{
    let a=k*1.257
    const puff=lane.tuft(x+.21*cos(a),z+.155*sin(a),.14+.14*R(),.71,.053)
   puff.renderOrder=-288
   return puff
  })
  return (weight,open=weight)=>{
   lane.stamp(i,weight)
   lamp.material.opacity=weight*(side?.91:.54)
   flower.scale.setScalar(Math.max(.001,open))
   for(let o of puffs){o.fade.value=weight*.76;o.scale.setScalar(.35+weight*.48)}
  }
 })
}
