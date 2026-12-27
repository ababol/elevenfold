import * as T from 'three'
import {cape} from './cape.js'
import {wake,mane} from './zeus.js'
import {dawn,bank,shafts} from './air.js'
import {field} from './cloud.js'
import {orchard,flowers,verge} from './garden.js'
import {ease as E,lightningTree,impact,flight,strikeLight} from './bolt.js'
const V=(...a)=>new T.Vector3(...a),Q=()=>new T.Quaternion(),{sin,cos}=Math
const trees=[[-5.18,12.85,-9.41,.84],[8.92,12.76,-9.49,.89]]
const treeProps=trees.map(([x,y,z,s])=>({at:[x,y,z],s,ry:0,m:'own/dawn-bough'}))
export function tempest(dew){
 return {camera:{pos:[-.25,5.24,26.8],look:[0,5.52,0],fov:42.6},shadow:39,shadowAt:[0,6,-5],still:4.83,
 look:{exposure:.739,sun:{dir:[-.68,.54,.19],power:3.74},fill:{power:1.26}},
 items:[{m:'own/dawn-risen',at:[0,0,0]},...treeProps],canals:[dew],
 people:[{name:'sella',at:[-8.14,-.12,.16],do:{wind:1.4}}],
 arrows:[{at:[0,0,0],dir:[1,0,0],color:'#ef4414',trail:0}],
 extra:wrath}
}
function wrath(ctx){
 ctx={...ctx,cloudPalette:"sunlit"}
 const {scene,stage,add}=ctx,R=ctx.rnd(103)
 dawn(ctx,-.232,.25,-.568,.323)
 for(let side of [-1,1]){
  bank(ctx,side*27,.68,-18,27,13,side<0?6:1,.25,.64)
  bank(ctx,side*18,.18,-6,16,6.34,side<0?1:3,.07,.63)
  for(let i=0;i<6;i++){
    bank(ctx,side*(12.5+1.52*i),-.17+.09*sin(i),2.16,4.27,1.94,i%6+1,0,.68).renderOrder=-400+i
  }
 }
 const back=bank(ctx,-13,4.93,-20,29,17,5,.02,.28)
 back.material.fragmentShader=back.material.fragmentShader.replace('col=mix(col,tint,air);','col=col*.48+vec3(.02,.012,.05);')
 bank(ctx,16,2,-23,34,17,4,.06,.87)
 bank(ctx,2,-.12,-26,45,12,1,.26,.7)
 const screen=bank(ctx,-11.57,4.22,-12,11.9,7.75,6,.01,.23)
 screen.material.fragmentShader=screen.material.fragmentShader.replace('col=mix(col,tint,air);','col=col*.34+vec3(.014,.025,.052);')
 const rays=shafts(ctx,-5.22,14.52,-6.47,-.44,.21)
 const fan=shafts(ctx,-6,14.7,-6.51,.44,.17)
 const {torso,neck,heart,node,light}=wake(ctx),locks=mane(ctx,neck)
 const lane=field(ctx,{backLight:true,start:-22,end:22,swell:[-8.14,2.74,4.43],left:-7,marks:[[-8.14,.16,.47,1,.29]]})
 verge(ctx,lane,10.72)
 const banks=[],falls=[cape(ctx,-1),cape(ctx,1)]
 for(let i=0;i<16;i++){
  const x=i*2.35-16
  banks.push(bank(ctx,x,.72+.58*cos(x),-3.09+R(),5.62+R()*3.32,3.8+R()*1.97,i%6+1,0,.81))
 }
 // Part the meadow behind the cuffs before the forearms rise.
 const outer=banks.filter(b=>b.position.x>7||b.position.x<-4).map(b=>[b,b.position.z])
 const mantle=add(new T.Group())
 for(let obj of scene.children.slice())if(obj!==mantle&&obj.getObjectByName('branches'))mantle.add(obj)
 const garden={...ctx,add:o=>(mantle.add(o),o)}
 orchard(garden,treeProps)
 const f=flowers(garden)
 for(let i=0;i<22;i++){
   const x=(R()-.5)*8.56
   const o=bank(ctx,x+1.6,.6+R()*1.09,-3.78,4.6,3.4,1+i%6,.03,.69)
   o.renderOrder=-715
 }
 for(let [x,y,z] of trees){
  for(let i=0;i<15;i++)f.bunch([x+(R()-.5)*3.78,y-.15,z+.95],.59+R()*.63,2)
  }
 f.flush()
 const forks=[[-14.09,11.82,-.67,4.41],[-4.09,7.56,.52,4.29],[6.22,10.71,2.14,4.32],[13.33,7.86,1.24,4.45]].map(([x,h,lean,start],i)=>{
  const root=[x,.05,.33]
  const tree=lightningTree(ctx,root,h,lean,i+73),hit=impact(ctx,root,.95)
  const lamp=add(new T.PointLight('#ffdf9a',0,14))
  return t=>{
   const k=E(t,start,start+.11)*(1-E(t,start+.38,start+1.11))
   tree(t,start);hit.set(k)
   lamp.intensity=k*82
   lamp.position.set(x,1.36+3.1*E(t,start,start+.45),.95)
  }
 })
 const halo=add(new T.PointLight('#ffbb5a',0,17))
 halo.position.set(-2.2,12,-7.2)
 const gold=impact(ctx,[0,0,0],1.53)
 const spark=strikeLight(ctx,-5,4,1.8)
 spark.target.position.set(-8,3,0)
 const hero=stage.actors[0]
 const arrow=flight(ctx,[-7.61,5.42,.25],[1.84,7.52,-4.88],6.39,7.05,1.97)
 // Interpolate bone directions in torso space. Keep the palms independent
 // of the rotation of the forearms as he opens his hands.
 const arms=['L','R'].map((side,i)=>{
  const sign=i?1:-1
  const [upper,lower,hand,digits]=['shoulder','elbow','wrist','fingers'].map(n=>node(n+side))
  const bind=[upper,lower,hand,digits].map(b=>b.quaternion.clone())
  return (q,draw,laugh,recoil,rest)=>{
   const a=Q().setFromUnitVectors(lower.position.clone().normalize(),V(sign*(2.96+1.32*laugh),-3.4+1.4*laugh+1.27*rest,2.71).normalize())
   const b=Q().setFromUnitVectors(hand.position.clone().normalize(),V(sign*(1.71+1.05*laugh-1.6*draw),-1.1+3.08*laugh+draw+2.64*rest,4.54).normalize())
   const palm=Q().setFromEuler(new T.Euler(-.17-1.53*laugh+.11*recoil-.32*rest,sign*(.34-.55*laugh),sign*(.27-.88*laugh),'ZXY'))
   upper.quaternion.copy(bind[0]).slerp(a,q)
   lower.quaternion.copy(bind[1]).slerp(a.invert().multiply(b),q)
   hand.quaternion.copy(bind[2]).slerp(b.invert().multiply(palm),q)
   digits.rotation.x=.45+.46*draw-1.02*laugh
  }
 })
 // Lift the cheeks as the lids close, arching both eyes over the smile.
 const lids=[]
 for(const side of ['L','R'])node('iris'+side).traverse(o=>{
   if(!o.isMesh)return
   o.geometry=o.geometry.clone()
   let p=o.geometry.attributes.position
   lids.push([p,p.array.slice()])
 })
 const jaw=node('jaw')
 const mouth=new T.Mesh(new T.SphereGeometry(1,24,16),new T.MeshStandardMaterial({color:'#48202e'}))
 neck.add(mouth)
 mouth.position.set(0,-1.27,2.121)
 const teeth=new T.Mesh(new T.SphereGeometry(1,24,16),new T.MeshStandardMaterial({color:'#fff1d2'}))
 teeth.position.set(0,-1.127,2.239)
 neck.add(teeth)
 // Raise the corners under the moustache as the jaw drops.
 for(const part of [mouth,teeth]){
   const a=part.geometry.attributes.position
   for(let i=0;i<a.count;i++){
     const x=a.getX(i)
     a.setY(i,a.getY(i)+(part===teeth ? .85 : .58)*x*x)
   }
   part.geometry.computeVertexNormals()
 }
 stage.tick=(t,dt)=>{
   const up=E(t,.62,2.74),draw=E(t,2.31,3.54)*(1-E(t,3.95,4.38))
   const laugh=E(t,3.94,4.4)*(1-E(t,5.19,6.08)),recoil=E(t,7.05,7.24)*(1-E(t,7.32,8.85))
   const shake=laugh*sin((t-4.25)*12.2),burst=E(t,4.02,4.54)*(1-E(t,4.85,5.63))
   const lift=E(t,3.5,4.86),y=4.43*lift
   torso.position.set(3.43-up*1.59,7.24+6.05*up+.48*draw+.145*shake-.78*recoil,-10.51+.46*up)
   torso.rotation.set(.022+.046*draw-.143*laugh-.084*recoil,-.065+.065*up,-.09*(1-up)+.018*shake,'YXZ')
   neck.position.set(2.1-2.1*up,-.24+.27*up+.21*draw-.22*recoil,2.13)
   neck.scale.setScalar(1.23-.08*up)
   neck.rotation.set(.13+.14*up+.11*draw-.378*laugh+.055*shake-.27*recoil,-.39+.22*up+.096*laugh,-.575+.52*up+.054*shake+.11*recoil,'YXZ')
   heart.position.set(-2.4*(1-up),-4.85-.92*up,4.01)
   jaw.rotation.x=-.06*draw+.2*laugh+.063*shake
   jaw.position.y=-1.15-.46*laugh-.069*shake
   teeth.visible=mouth.visible=laugh>.05
   teeth.scale.set(.676*laugh,.104*laugh,.09*laugh)
   mouth.scale.set(.88*laugh,.07+.362*laugh+.056*shake,.095)
   const reach=E(t,.32,1.45)*(1-E(t,1.52,2.4))
   for(let [b,z] of outer)b.position.z=z-6.1*(1-E(t,1.76,2.94))
   arms[0](.2+.8*E(t,.14,1.79),draw,laugh,recoil,E(t,5.19,6.08))
   arms[1](.38+.62*E(t,.16,1.87),draw,laugh,recoil,E(t,5.19,6.08))
   node('shoulderR').rotation.z+=.133*(1-up)
   node('elbowR').rotation.x-=.139*(1-up)
   node('elbowL').rotation.x-=.183*reach
   for(let sign of [-1,1]){
    const eye=node(sign<0?'irisL':'irisR')
    eye.position.set(sign*.84,.119+.045*laugh,1.69+.103*laugh)
    eye.scale.y=1-.68*laugh
    eye.rotation.z=sign*(.016-.16*laugh)
    eye.rotation.x=.397*laugh
   }
   for(let [p,src] of lids){
    for(let j=0;j<p.count;j++){
      const x=src[3*j],d=src[3*j+2]
      p.setY(j,src[3*j+1]+laugh*(.215-1.48*x*x-.12*d))
    }
    p.needsUpdate=true
   }
   torso.updateMatrixWorld(true)
   locks()
   light.position.copy(heart.localToWorld(V(0,0,1.13)))
   light.intensity=18+16*draw+32*burst+91*recoil
   mantle.position.set(1.59*(1-up),torso.position.y-13.29-4.42*(1-up),-1.21*laugh)
   for(let fall of falls)fall(t,torso,up,laugh)
   for(let b of banks)b.hot.set(.5,.46,burst*2.84*Math.exp(-.4*Math.abs(Math.abs(b.position.x-1.6)-(t-4.07)*16)))
   lane.swellTo(lift)
   lane.wave.set((t-4.11)*14,burst*1.56)
   lane.pulse.set(-8,y,.64,.48*lift+.72*burst)
   rays.material.uniforms.k.value=.13+.22*up+.17*burst
   fan.material.uniforms.k.value=.046+.045*up+.029*burst
   spark.intensity=26*burst
   halo.intensity=84*up+183*draw+154*burst
   forks.forEach(f=>f(t))

   hero.a.root.position.set(-8.14,-.111+y,.16)
   hero.st.aim=t<7.68?[1,-.42+.27*lift]:null
   hero.st.drawn=E(t,4.96,6.01)*(1-E(t,6.34,6.45))
   if(!dt){hero.a.rest();for(let i=0;i<15;i++)hero.a.update(.04,hero.st)}
   arrow(t)
   if(t>=7.05)stage.shafts[0].position.add(light.position).sub(V(1.84,7.52,-4.88))
   gold.position.copy(light.position);gold.set(E(t,7.02,7.09)*(1-E(t,7.21,7.73)),E(t,7.28,7.8))
 }
}
