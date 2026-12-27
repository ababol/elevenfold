import {reeds,seeds,line,glow} from './garden.js'
import {tide,foam,prints,dune,bank,shafts} from './cloud.js'
window.KEEP=true
export const look={shade:'real',tone:'neutral',sky:['#879ee0','#ebb3b0','#ffda99'],clouds:0,
 sun:{dir:[-.78,.84,.42],color:'#ffe2be',power:3.37},fill:{sky:'#d5deff',ground:'#ffc6c6',power:1.04},
 fog:{color:'#e4a6ad',near:28,far:101},bloom:{threshold:1,strength:.26,radius:.4},
 aaa:{image:'sky',environment:.43,air:{strength:.33,colour:'#efa4af'},curve:{vignette:.59,saturation:.92},contact:.64}}
const water={kind:'honey',deep:'#e6ac72',tint:'#ffedd0',rough:.18,wave:1.03,y:-.74,mirror:.61,area:[-28,-5,96,25]}
const bend=x=>3.47+1.35*Math.sin(.28*x)+x*.078
const steps=(x,z)=>Array.from({length:6},(_,i)=>[x-i*.68,z+(i%2?.13:-.13),i?.257:.47,i?1.26-i*.193:1.07])
const arrive={
 camera:{pos:[-12.4,2.48,.44],look:[4,1.47,3.91],fov:39},shadow:19,shadowAt:[3,0,0],
 people:[{name:'sella',at:[-3,-.17,0],do:{yaw:1.46,wind:1.1}}],canals:[{...water,mirror:.39,deep:'#f5ab55',tint:'#ffe4a8'}],
 extra(ctx){
   tide(ctx,true);harbour(ctx);foam(ctx,true,bend,1,87,-8,32);foam(ctx,true,x=>bend(x)+5+.64*Math.cos(x*.46),-1,86,-10,32);prints(ctx,true,steps(-3,0))
   dune(ctx,-12,42,bend,1,[...steps(-3,0),[4.21,-3.18,2.28,0]]).set(2.91,.54,-1.32,1.18)
   dune(ctx,-12,47,x=>bend(x)+5+.64*Math.cos(x*.46),-1,[],.78)
 }}
export const shots={arrive}
import {bolt,impact,flight,strikeLight} from './bolt.js'
const item=(id,x,y,z,s=1,ry=0,rz=0)=>({m:'own/horses-'+id,at:[x,y,z],s,ry,rz})
function lane(ctx,marks,x){
 tide(ctx,false,x<-9)
 const shore=x=>1.38+.16*Math.sin(1.46*x)
 let light=dune(ctx,-18,18,shore,1,marks,.82,true)
 foam(ctx,false,shore,1,52,-16,16)
 prints(ctx,false,steps(x,0))
 shafts(ctx,x< -9?-11.6:-8,10,-10,.54,x< -9?.42:.245)
 return light
}
const play={
 camera:{pos:[0,3.81,18.44],look:[0,2.51,0],fov:36},shadow:16,
 canals:[{...water,area:[-28,.65,28,12]}],
 items:[item('sail',-9.08,-.32,-.35,1,.26),item('ram',1.72,-.16,.12,1.08,-.22,-.13),
 item('kite',4.62,3.92,-.33,1.12,-.894,.146),item('ram',7.05,.22,-.05,1.13,-.26,-.32)],
 people:[{name:'sella',at:[-4.1,-.112,0],do:{mode:'runaim',run:94,aim:[1,0],wind:3}},
 {name:'archer-mei',at:[-8.51,2.74,.11],do:{aim:[1,.05],drawn:.91}}],
 arrows:[{at:[-1,1,0],dir:[1,0,0],trail:0}],
 lamps:[{at:[-7.3,1,.57],power:6,color:'#ff9944'}],
 extra(ctx){
 let l=lane(ctx,[...steps(-4.1,0),[-9,0,2.1,0],[1.77,0,1.26,0],[7,0,1.22,0]],-4.1)
 for(let [x,z,r] of [[-6.53,-1.7,.92],[9.77,-.93,1.09],[9.08,-.28,.6],[-9.17,1.52,.62]])reeds(ctx,x,-.23,z,r,31+Math.floor(x))
 seeds(ctx,-5.27,.09,.19,.92,27,43);seeds(ctx,-4.2,1.71,-2.61,1.74,13,72)
 for(let [x,y,z] of [[1,-.12,.52],[2.5,-.206,.33],[7.81,-.12,.66]]){let o=bank(ctx,x,y,z,1.91,.891,3,0,.62);o.hot.set(.51,.42,.55);o.renderOrder=1261}
 let halo=bank(ctx,4.35,.61,-3.3,9.95,6.51,2,0,.19);halo.hot.set(.47,.67,.49)

 l.set(-7.35,.17,.33,.87)
 let hero=ctx.stage.actors[0].a
 for(let [key,joint] of Object.entries(hero.J))if(/^sway_.*scarf/i.test(key))joint.rotation.x+=.22
 let a=[.48,1.09,.52],b=[4.37,3.75,.32],c=[6.82,1.96,.64]
 flight(ctx,[-3.61,1.09,.22],a,0,1,1.63)(1.03)
 bolt(ctx,a,b,.052,3,3);bolt(ctx,b,c,.049,35,3)
 impact(ctx,a,.65);impact(ctx,b,.33);impact(ctx,c,.46)
 let p=strikeLight(ctx,1.04,2,1.31);p.intensity=10
 p=strikeLight(ctx,5.4,3.63,1.3);p.intensity=17
 bolt(ctx,[-5.85,.136,.46],[-4.61,.281,.45],.031,17,2,true)
 }}
shots.play=play
const team=[[-6.27,.932,-1.39,1.08,-.24,-.31],[-3.97,2.49,-4.06,1.34,.087,-.227],[-1.57,.069,.72,1.03,-.21,.085],[-.053,1.69,-1.54,1.092,.14,-.348]]
const boss={
 camera:{pos:[0,3.54,22.61],look:[0,3.53,0],fov:36.4},shadow:18,shadowAt:[0,3,0],
 canals:[{...water,area:[-28,.65,28,12]}],
 items:[item('zeus',5.38,.05,-1.52),...team.map(a=>item('wind',...a))],
 people:[{name:'sella',at:[-9.83,-.124,0],do:{aim:[1,-.38],drawn:.76,wind:2}}],
 lamps:[{at:[5.38,2.14,2],power:6,color:'#ff8e15',reach:5}],
 extra(ctx){
 let l=lane(ctx,[...steps(-9.83,0),[5.38,.4,1.55,0],[-4.32,.19,1.66,0]],-9.83)
 l.set(5.38,.19,1.05,1.76)
 for(let [i,[x,y,z,s]] of team.entries()){
  let {T}=ctx, q=new T.Euler(0,team[i][4],team[i][5])
  let bit=new T.Vector3(-.75,-.598,.345).applyAxisAngle(new T.Vector3(0,0,1),[-.04,-.24,.13,.22][i]).add(new T.Vector3(-1.87,3.91,0)).multiplyScalar(s).applyEuler(q).add(new T.Vector3(x,y,z))
  if(i>=2)line(ctx,[[.83,5.19,.97],[bit.x*.46,bit.y*.47+1.99-.08*i,i===2?1.64:.63],bit.toArray()],.031,0xbe6930,.14)
  else line(ctx,[bit.toArray(),[bit.x+1.25,bit.y-.2,bit.z-.36],[.74,5.04,-.64]],.022,0xb87435)
 }
 let index=0
 for(const g of ctx.scene.children){
   if(!g.getObjectByName('barrel'))continue
   let i=index++
   g.getObjectByName('poll').rotation.z=[-.04,-.24,.13,.22][i]
   g.getObjectByName('lead').rotation.z=[.14,.42,.12,-.22][i]
   g.getObjectByName('kick').rotation.z=[.2,-.12,.36,.19][i]
   g.traverse(o=>{
     if(!o.isMesh||!/pearl|foam|mane/.test(o.material.name))return
     let m=o.material=o.material.clone()
     m.roughness=.59;m.metalness=.08
     m.color.multiply(new ctx.T.Color([0xe3e9ff,0xd4c0ee,0xfffcf7,0xbfe5ff][i]))
   })
 }
 for(let [x,z,r] of [[-5.3,.81,4.29],[-1.32,.81,4.52],[3.1,.64,3.63],[7.38,.68,4.24]]){
   let a=bank(ctx,x,.096,z,r,r*.49,Math.floor(x)+9,.032,.88)
   a.hot.set(.46,.521,.593);a.renderOrder=1262
   seeds(ctx,x,.28,z,.99,19,Math.floor(x+110))
 }
 let rolling=bank(ctx,8.64,4.41,-5.22,15.21,9.23,1,.047,.55)
 rolling.hot.set(.825,.81,2.6)
 let burst=bank(ctx,10.66,6.52,-2.61,7.82,5.46,5,.014,.66);burst.hot.set(.623,.698,1.65)
 seeds(ctx,9.82,6.6,-.39,.96,13,579)
 let fist=[9.91,7.06,-.53]
 bolt(ctx,[8.84,10.26,-1],fist,.066,32,3)
 bolt(ctx,fist,[11.93,4.27,.23],.058,57,3)
 let p=strikeLight(ctx,10.16,7.63,1.27);p.intensity=44
 for(let [x,y,z] of [[-4.27,.22,1.19],[-.44,.168,1.18],[4.63,.068,1.5]]){
   impact(ctx,[x,y,z],.74).set(.89)
   bolt(ctx,[x-.75,.028,z],[x+1.59,.351,z],.035,8,2,true)
   seeds(ctx,x,y,z,1.46,14,100+Math.floor(x))
 }
 seeds(ctx,-6,5.4,-1.1,2.04,18,70)
 let warm=ctx.add(new ctx.T.PointLight(0xffcc79,28,8,1.73)); warm.position.set(-6.19,1.27,1.57)
 let edge=ctx.add(new ctx.T.DirectionalLight(0xffde96,3.49));edge.position.set(-4,3,-7)
 }}
shots.boss=boss
arrive.items=[
 item('sail',4.21,-.24,-3.79,1.12,-1.34),
 item('sail',15.84,-.25,12.95,.772,-1.13),
 item('sail',22.26,-.34,25.39,1.14,-1.39),
 item('sail',26.8,-.46,-1.1,.643,-1.28),
 item('palace',47,3.24,14.61,.62,-1.596),
 ...team.map(([x,y,z,s,a,b])=>({...item('wind',28-z*.42,7.97+.584*y,24.69+.749*x,.436*s,a-1.57,b),shadow:false}))
]
arrive.lamps=[{at:[3.6,1.18,-1.21],power:10,color:'#ffc77f'},{at:[14.38,1.25,11.21],power:8,color:'#ffb466'}]
function harbour(ctx){
 let {T}=ctx
 for(let [x,z,r] of [[-5,-1.68,1.14],[-2.31,-1.41,.84],[1.3,-1.43,.97],[-4.12,1.173,.57],[-2,1.97,.41],[2.65,4.21,.56],[1.04,9.73,1.12],[3.62,10.06,1.21],[11.62,3.86,.94],[11.22,11.18,.54]])reeds(ctx,x,-.26,z,r,Math.floor(37+x*4))
 seeds(ctx,-2.61,.12,.19,.68,26,54);seeds(ctx,-.61,.44,-.92,1.26,16,19)
 seeds(ctx,3,.44,3.41,1.17,25,43)
 function bankEnd(x,y,z,w,h,i,air=.142,sun=.83){
   let o=bank(ctx,x,y,z,w,h,i,air,sun)
   o.rotation.y=-1.52;o.renderOrder=795-Math.round(x*5);return o
 }
 bankEnd(44,2.4,15.4,19,6.03,4)
 bankEnd(41,1.33,12.6,11,4,6)
 bankEnd(37,.86,18.05,9,5,3)
 bankEnd(15,.36,16.04,8,2.6,5)
 bankEnd(17,.09,21.39,12,4.12,2)
 bankEnd(31,1.12,-4.05,16,5.19,3)
 bankEnd(3,-.21,10.54,3.66,1.87,3)
 bankEnd(-4.39,-.21,-1.51,2.34,1.02,6,.02)
 bankEnd(-1.28,-.35,-1,2.46,1.15,1,.02)
 bankEnd(10,.18,4,4.32,1.69,5)
 bankEnd(6,.03,3.08,3.04,1.24,6)
 bankEnd(1,.018,2.13,3.92,1.58,4)
 bankEnd(-3.74,-.114,1.87,1.64,.77,2)
 bankEnd(-2.51,.018,2.14,2.43,.973,4)
 bankEnd(-2.18,-.087,7.37,3.57,1.471,1)
 bankEnd(-1.6,.089,8.45,3.37,1.26,3)
 bankEnd(1.34,.04,9.12,3.08,1.38,1)
 bankEnd(4.01,.22,10.48,4.38,1.53,6)
 bankEnd(24.61,1.8,24.5,6.63,3.7,2)
 
 bankEnd(19,.12,0,9.9,3.06,5)
 bankEnd(27,.12,12,10,3.75,4)
 bankEnd(39,1.5,24,17,5.92,4)
 bankEnd(25,.09,1.1,8.4,2.41,1,.28)
 
 bankEnd(11,-.26,12.02,6.4,2.3,1)
 bankEnd(1.13,.19,-2.87,5.6,2.5,6,.04)
 bankEnd(3.21,.278,-.08,6.2,2.91,3,.016,.32)
 bankEnd(-.1,-.13,1.56,2,1.08,6,.07,.61)
 bankEnd(24.9,7.23,22.64,10.6,2.28,1,.21)
 for(let i=0;i<11;i++)bankEnd(29+i*.91,1.67+i*.284,1.91+i*.682,1.595,.515,2+i%4,.11,1.14)
 let o=shafts(ctx,0,0,0,.37,.21)
 o.rotation.order='YXZ';o.rotation.y=-1.571;o.position.set(17,4,5.84);o.scale.set(.74,.67,1)
 for(let [a,b] of [[[4.21,8.62,-3.79],[26.8,4.27,-1.1]],[[15.84,5.62,12.95],[22.26,7.86,25.39]]]){
  let path=[0,.25,.5,.75,1].map(t=>a.map((v,i)=>v+(b[i]-v)*t-(i===1?Math.sin(t*3.14)*1.6:0)))
  line(ctx,path,.024,0x793f5d)
  let c=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)))
  for(let i=1;i<12;i++){
   let p=c.getPoint(i/12),q=p.clone();q.y-=.43+i%3*.127
   line(ctx,[p.toArray(),q.toArray()],.018,0xa65a45)
   glow(ctx,q.toArray(),[.144,.241,.144],0xff9936,1.85)
   for(let j of [-1,1])glow(ctx,[q.x,q.y+.21*j,q.z],[.107,.046,.107],0x773147,.03)
  }
 }
}
