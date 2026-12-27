import {bank,weather,shafts} from './cloud.js'
window.KEEP=true
export const look={shade:'real',tone:'neutral',sky:['#224a76','#50aaba','#ffc581'],clouds:0,sun:{dir:[-.86,.52,.33],color:'#ffcf88',power:4.2},fill:{sky:'#b7caff',ground:'#bb8791',power:1},envPower:.5,fog:{near:24,far:90,color:'#c58b80'},bloom:{threshold:1,radius:.4,strength:.26}}
import {bolt,impact,strikeLight,flight,ease as E} from './bolt.js'
look.aaa={image:'sunset',imagePower:.74,contact:.89,air:{strength:.34},curve:{glow:.86,saturation:1.01},water:{ripple:.69,mirror:[1,.976,.91]}}
look.motes={count:138,color:'#ffd985',size:.04,area:[-14,0,-6,16,11,3]}
const model=(id,x,y,z,s=1,ry=0)=>({m:'own/olympus-'+id,at:[x,y,z],s,ry})
const lamp=(x,y,z,power,color='#ffaf4e',reach=8)=>({at:[x,y,z],power,color,reach})
const stone=Array.from({length:9},(_,i)=>model('span',(i-3)*8,0,0))
const canals=[{kind:'honey',area:[-28,1.98,44,23],y:-.31,deep:'#dd9d33',mirror:.69,rough:.112,wave:1.34,tint:'#fff0cd',glint:.3}]
const hero=(x,aim=[1,-1])=>({name:'sella',at:[x,.02,.58],do:{aim,drawn:.15,wind:1.1,yaw:1.38}})
const arrows=[{at:[0,0,0],dir:[1,1,0],color:'#ff4011',trail:0}]
const {sin,PI}=Math
function actors(ctx,launch,aim=[1,-1]){
 const {a,st}=ctx.stage.actors[0]
 return t=>{
  st.aim=t<launch-1.42||t>launch+1.12?null:aim
  st.drawn=E(t,launch-1,launch-.11)*(1-E(t,launch-.01,launch+.055))
  if(t===0)for(let j=0;j<20;j++)a.update(.05,st)
 }
}
const play={
 camera:{pos:[0,3.8,17.4],look:[0,2.52,0],fov:33.7},shadow:15,still:2.655,
 items:[...stone,model('gate',-8.37,0,-.38),model('spire',-10.23,0,-3.3,.95),
  model('temple',-24,-5,-34,1.01,.44),model('temple',29,-6,-38,1.12,-.58),
  model('spire',11.36,-2.36,-6,.83),model('ram',1,.02,.44,1,-.25),model('ram',5.81,.02,-.64,.86,-.26)],
 people:[hero(-3.59),{name:'archer-noor',at:[-7.48,3.56,-.1],do:{aim:[1,.31],drawn:.87,wind:.76}}],
 lamps:[lamp(-5.84,2,2.45,12),lamp(-8,1.41,2.48,4),lamp(-4.52,2.2,1.78,4)],
 arrows,canals,
 extra(ctx){
  ambrosia(ctx)
  const {stage,scene,T,add}=ctx
  shade(ctx,-3.59,.58,1.08,.71)
  const anvil=weather(ctx,-.196,.143)
  anvil.position.x-=1
  shafts(ctx,-5.75,8,-12,.57,.248)
  const cloud=bank(ctx,1.11,5.51,.27,4.72,3.12,4,0,.49)
  const flash=bolt(ctx,[1.11,5.32,.42],[1.11,.04,1.33],.053,78,5)
  const sparks=impact(ctx,[1.11,.042,1.33],1.28), hit=impact(ctx,[.53,5.37,.7],.78)
  const light=strikeLight(ctx,1.1,3.31,1.23),bounce=add(new T.PointLight(0x71dfff,0,7))
  bounce.position.set(1.1,.69,1.93)
  const fire=flight(ctx,[-3.34,1.44,.68],[.55,5.33,.68],2.08,2.51,1.53)
  const pose=actors(ctx,2.08)
  const rams=scene.children.filter(g=>g.getObjectByName('ram'))
  stage.tick=t=>{
   pose(t);fire(t)
   const f=E(t,2.5,2.6)*(1-E(t,2.66,3.04)),a=E(t,2.43,2.61)*(1-E(t,2.61,3.48))
   const burst=E(t,2.55,3.43),grow=E(t,3.52,6.45)
   anvil.hot.set(.23+t*.043,.51,.44*E(t,0,1.51)*(1-E(t,1.54,2.9)))
   cloud.hot.set(.3+E(t,2.43,2.82)*.46,.44,.43+1.94*a)
   cloud.position.x=1.11+(Math.min(t,3.54)-2.55)*.245-.68*grow
   cloud.position.y=5.51+.08*sin(t*2.52)
   cloud.scale.set(1+burst*.22-.63*grow,1-burst*.85+.68*grow,.99);cloud.fade.value=1-burst+grow
   flash.set(f,E(t,2.68,3.09));sparks.set(f);sparks.scale.setScalar(E(t,2.54,2.77)*1.6)
   hit.set(a);hit.scale.setScalar(.3+E(t,2.49,2.84))
   light.intensity=87*f;bounce.intensity=12*f
   rams.forEach((g,i)=>{
    const u=E(t,2.61,3.61),w=E(t,3.91,4.6),walk=Math.min(t,2.58),p=walk*10+i
    g.position.x=(i?5.68:1.17)+(2.55-walk)*1.45+u*(i?.68:.71)-w*(i?.12:0)
    g.position.y=.02+.06*Math.abs(sin(p))*(1-u)+sin(u*PI)*(i?.39:1.58)+(i?0:1.79*u)
    for(const [k,name] of ['AF','AH','BF','BH'].entries()){
      const leg=g.getObjectByName('leg'+name)
      leg.rotation.z=(k===0||k===3?1:-1)*.39*sin(p)*(1-u)
    }
    g.rotation.z=.054*sin(p)*(1-u)-u*(i?.21:3.09)+w*(i?.21:0)
   })
  }
 }
}
import {rig} from './king.js'
function encounter(wrath){
 return {
  camera:{pos:[0,3.54,22.45],look:[0,wrath?5.03:4.19,0],fov:wrath?40:38},shadow:24,shadowAt:[0,4,-5],still:wrath?4.99:1.55,
  look:{sun:{dir:[-.82,.49,.42],power:wrath?2.27:3.58},fog:{near:40,far:110},fill:{power:.86}},
  items:[...stone,model('king',4.7,10,-10),
    model('spire',-15.31,-3,-5,1.44),model('temple',-41,-8,-37,1.47,.54)],
  people:[hero(-9,wrath?[1,0]:[1,-.49])],arrows:wrath?arrows:[],canals,
  lamps:[lamp(-9.72,2.1,-.28,7,"#fff3cc",3.1),lamp(1.87,10.8,-5.47,28,'#ffd397')],
  extra(ctx){
  ambrosia(ctx)
    const anvil=weather(ctx,.085,.32,true)
    const beam=shafts(ctx,1.3,16,-14,-.59,.37)
    const pads=[shade(ctx,-2.71,-.35,6.6,2.45),shade(ctx,12.19,-.35,6.6,2.45)]
    for(const s of [-1,1])for(const [x,z] of [[5.78,-.31],[6.96,.14],[8.21,-.12],[9.33,-.74],[5.1,-1.62]]){
     pads.push(shade(ctx,4.7+s*x,z,1.46,1.12))
    }
    shade(ctx,-9,.58,1.44,.95)
    const move=rig(ctx,wrath),pose=actors(ctx,5.78,[1,-.38])
    ctx.stage.tick=t=>{
      if(wrath)pose(t)
      const f=move(t)
      beam.material.uniforms.k.value=.37*(1-(ctx.stage.sky.material.uniforms.storm?.value||0))
      pads.forEach((pad,i)=>pad.material.uniforms.weight.value=wrath&&i!==1&&i<=6?1-E(t,1,1.55)+E(t,8,8.67):1)
      anvil.hot.set(.09+.45*E(t,2.4,4.96),.54,.08+f*.75)
    }
  }
 }
}
import {shade,cascade,ambrosia} from './terrace.js'
const arrive={
 camera:{pos:[-12.6,2.39,3.59],look:[12,3.18,3.41],fov:54},shadow:26,shadowAt:[8,1,1],
 look:{fog:{near:27,far:109,color:'#9e7882'},sun:{dir:[.61,.48,-.67],power:4.7}},
 items:[...stone,model('temple',44,.03,2,.94,-PI/2),
 model('temple',37,-7,-38,1.31,-1.1),model('temple',48,-8,44,1.17,-2),
 model('spire',-4,0,-2.39),model('ruin',-3,-.48,9.43,1.24,-1.47),model('span',-3,-.48,9.42,[.38,1,.78]),
 model('spire',9,0,-2,.59,-1.45),model('spire',15,-2,8,.95,-1.46),
 model('spire',26,0,-2,1,-1.3),model('spire',26,0,8,1,-1.3),
 model('oak',17,-2.36,-21,1.28),model('oak',22,-1.4,13,.83),
 model('gate',-9,0,-3.6,.89,-.29),model('king',57,14,36,1.63,-1.78)],
 people:[{name:'sella',at:[-5.73,.02,.28],do:{yaw:1.55,wind:1.13}}],
 canals:[{...canals[0],area:[1.1,1.98,44,7.85]},{...canals[0],area:[-28,1.98,1.1,7.85],y:-1.17}],
 lamps:[lamp(-5.3,1.86,-1.52,8),lamp(-6.34,2,1.72,3)],
 extra(ctx){
  ambrosia(ctx)
  const {stage,scene,T,add}=ctx
  shade(ctx,-5.7,.28,1.12,.84)
  cascade(ctx,22.55,-.33,7.83,42.9)
  cascade(ctx,-13.45,-1.18,7.83,29.1)
  const lip=cascade(ctx,1.11,-.298,4.915,5.87)
  lip.rotation.y=-PI/2
  const sky=add(new T.Group())
  const local={...ctx,add:o=>{sky.add(o);return o}}
  const anvil=weather(local,-.312,.243)
  sky.rotation.y=-PI/2
  stage.sky.material.uniforms.disc.value.applyAxisAngle(new T.Vector3(0,1,0),-PI/2)
  anvil.position.set(52,17,-67);anvil.hot.set(.36,.6,.81)
  bank(local,32,-1,-27,46,16,5,.11)
  bank(local,-16,-1,-9,24,9,2,.12)
  bank(local,17,-2,-10,28,8,3,.18)
  bank(local,33,5,-45,55,19,6,.12,.43)
  bank(local,-4.33,4.09,-8.92,3.94,2.6,4,0,.15).hot.set(.54,.44,.68)
  shafts(local,-13.4,13,-31,.43,.38)
 }
}
export const shots={arrive,play,boss:encounter(false),wrath:encounter(true)}
