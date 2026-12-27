import {storm,tempest,sunbreak} from './cloud.js'
window.KEEP=true
export const look={shade:'real',tone:'aces',sky:['#324b56','#73a3a2','#f4ddb6'],clouds:0,envPower:.35,
sun:{dir:[-.63,.88,.29],color:'#ffe0af',power:4.2},fill:{sky:'#abe0ee',ground:'#928686',power:1.04},fog:{color:'#52817f',near:23,far:87},bloom:{threshold:1,radius:.35,strength:.26}}
import {bolt,glint} from './bolt.js'
import * as T from 'three'
look.aaa={image:'sky',environment:.43,imagePower:.82,contact:.87,air:{colour:'#6a9c97',strength:.68,height:21},curve:{saturation:1.04,vignette:1.06},water:{ripple:.91,brightness:.91}}
look.fog.near=33
look.motes={count:78,area:[-6,.1,-5,4,13,1],size:.025,color:'#ffdb9c'}
const item=(name,x=0,y=0,z=0,s=1,ry=0)=>({m:'own/eye-'+name,at:[x,y,z],s,ry,ground:false})
const lamp=(x,y,z,power,color='#ffac5a',reach=6)=>({at:[x,y,z],color,power,reach})
const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i))
const lane=repeat(17,i=>item('road',6*i-36))
const pool={kind:'still',area:[-40,1.66,65,21],y:-.269,mirror:.62,tint:'#bcd9d6',deep:'#04131b',rough:.09,wave:1.06,glint:.12}
const range=(t,a,b)=>T.MathUtils.clamp((t-a)/(b-a),0,1)
const ramp=(t,a,b)=>{let x=range(t,a,b);return x*x*(3-2*x)}
const mix=(a,b,t)=>a.map((v,i)=>T.MathUtils.lerp(v,b[i],t))
const arrow={at:[0,0,0],dir:[1,0,0],s:1.69,trail:0,color:'#ff4c11'}
function moving(ctx){
 const tip=ctx.add(new T.SpotLight('#82ffed',0,17,1.23,.54,1.6))
 tip.castShadow=true;tip.shadow.mapSize.set(1024,1024);tip.shadow.normalBias=.018;tip.shadow.bias=-.0002;tip.shadow.radius=1
 ctx.add(tip.target)
 return ([x,y,z],pow)=>{tip.position.set(x,y+.65,z+1.6);tip.target.position.set(x-.46,0,z-.73);tip.intensity=pow}
}
function launch(ctx,from,to,depart,land,stop=false){
 const shaft=ctx.stage.shafts[0],stream=bolt(ctx,128,.483,6,.87),spine=bolt(ctx,19,.17,0,.03)
 const dir=new T.Vector3(...to).sub(new T.Vector3(...from)),tail=shaft.scale.x/dir.length()
 shaft.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),dir.normalize())
 return t=>{
  let f=range(t,depart,land),p=mix(from,to,f)
  shaft.position.set(...mix(from,to,Math.max(f-tail,-.67*tail)))
  shaft.visible=f>0&&(stop?t<land+.097:f<1)
  let k=ramp(f,0,.1)*(1-ramp(t,land,land+.54))
  stream(from,to,f,k*.625);spine(from,to,f-tail,k)
  return p
 }
}
function sella(ctx,t,catchAt,shoot,aim){
 const {st}=ctx.stage.actors[0]
 if(t<.001){st.aim=null;st.drawn=0;for(let i=0;i<20;i++)ctx.stage.actors[0].a.update(.05,st)}
 st.mode=t>catchAt-.3&&t<catchAt+.16?'catch':'stand'
 st.aim=t<catchAt-.32||t>shoot+.74||st.mode==='catch'?null:aim
 st.drawn=ramp(t,catchAt+.18,shoot-.16)*(1-ramp(t,shoot,shoot+.106))
 if(t===ctx.stage.shot.still)for(let i=0;i<15;i++)ctx.stage.actors[0].a.update(.05,st)
}
function chain(x,y,z,angle,n,s=.6){return repeat(n,i=>({...item('link',x+i*1.81*s*Math.cos(angle),y+i*1.81*s*Math.sin(angle),z,s),rz:angle,shadow:false}))}
// Rain in the stone uses the canal pass. Translate the projection to the higher mirror plane.
function wet({scene,add}){
 const water=scene.children.find(o=>o.userData.liquid)
 const {img,M}=water.material.uniforms
 const film=add(new T.Mesh(new T.PlaneGeometry(96,5.19).rotateX(-Math.PI/2),new T.ShaderMaterial({
  uniforms:{img,M,offset:{value:2*water.position.y}},transparent:true,depthWrite:false,
  vertexShader:`varying vec3 p;varying vec4 v;uniform mat4 M;uniform float offset;
   void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;v=M*(w+vec4(0.,offset,0.,0.));gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`varying vec3 p;varying vec4 v;uniform sampler2D img;
  void main(){vec2 u=v.xy/v.w;
   float n=sin(p.z*17.+sin(p.x*6.))+sin(p.z*31.+cos(p.x*13.+p.z*8.))*.54;
   float k=.22+.09*n+.073*sin(p.x*4.+p.z*2.);
   gl_FragColor=vec4(textureLod(img,u+vec2(.0006,.0021)*n,1.7).rgb,k);}`
 })))
 film.position.set(12,.005,-.96);film.userData.noMirror=true
}
const flock=[-.12,3.82,6.879],bow=[-3.348,2.054,.5]
const play={camera:{pos:[0,3.47,18.3],look:[0,2.79,0],fov:36},shadow:16,still:3.437,
 items:[...lane,item('gate',-9.17,0,-.94,1.02),item('column',-11.9,-2,-14,1.4),item('column',16.64,-2,-13,1.64),...chain(12.54,-.54,-7,1.066,18,.53),
 ...repeat(3,i=>item('road',-5.29,i*.308+.305,-.16,[.51,.86,.597])),
 ...flock.map(x=>item('mob',x,1.9,0))],
 canals:[pool],
 people:[{name:'sella',at:[-3.95,.927,.33],do:{yaw:1.4,wind:1.12,aim:[1,0],drawn:.17}},{name:'archer-mei',at:[-8.93,3.4,.07],do:{yaw:1.31,aim:[1,.232],drawn:.77}}],
 arrows:[arrow],lamps:[lamp(-7.12,4.87,1.6,8),lamp(-7.6,1.421,2.76,8),lamp(-4.43,2.48,1.87,6.14)],
 async extra(ctx){
  wet(ctx)
  sunbreak(ctx,-.097,-1.7,7,.57)
  const {stage}=ctx,{pulse}=await storm(ctx)
  const shot=launch(ctx,bow,[11,2.054,.5],2.96,4.03),incoming=bolt(ctx,27,.56,3,.78)
  const arc=bolt(ctx,43,.466,4,1.3)
  const current=moving(ctx),tip=glint(ctx,1.21),catchLight=glint(ctx,2.62),hold=bolt(ctx,344,.23,3)
  const birds=ctx.scene.children.filter(o=>o.isGroup&&o.getObjectByName('mob'))
  const wing=await stage.model('own/eye-wing')
  const flight=birds.map((o,i)=>{
   const wings=[1,-1].map(s=>{const a=wing.clone();a.position.set(.079,.174,s*.201);a.scale.z=s;o.add(a);return a})
   const hit=glint(ctx,2.22,true)
   return t=>{
    let x=flock[i],when=2.96+(x-bow[0])/14.18*1.07,k=ramp(t,when,when+.327),fall=ramp(t,when+.19,when+.944)
    o.position.set(x+.72*(1-ramp(t,0,2.96))+k*.39,2.054+.111*(1-fall)*Math.sin(t*4+i) +k*.289-fall*1.839,.04)
    o.rotation.set(.03+fall*.52,.31,-.61*k+fall*.86)
    wings.forEach((w,j)=>w.rotation.x=(.557+.51*(1-fall)*Math.cos(t*6.23+i*2.35)+k*.31)*(j? -1:1))
    hit([x,2.054,.98],1.58*ramp(t,when-.06,when+.02)*(1-ramp(t,when+.04,when+.42)))
   }
  })
  stage.tick=t=>{
   pulse.set(.448-.041*t,.123,.65+.82*ramp(t,.1,.79)*(1-ramp(t,.84,1.813)))
   arc([22,13,-37],[8.23,7.26,-37],1,.54*ramp(t,.28,.67)*(1-ramp(t,.68,1.41)))
   flight.forEach(f=>f(t))
   const a=[3.63,2.054,.556],f=range(t,.82,1.88),charge=ramp(t,.43,.84)*(1-ramp(t,1.88,2.23)),held=ramp(t,1.74,1.89)*(1-ramp(t,2.94,3.41))
   sella(ctx,t,1.88,2.96,[1,0])
   const p=shot(t),start=mix(a,bow,f)
   incoming(a,bow,f,charge)
   tip(t<2.96?start:p,t<2.96?charge:ramp(t,2.96,3.07)*(1-ramp(t,3.84,4.02)))
   catchLight(bow,held*.78)
   hold([-3.39,1.493,.49],[-3.414,2.469,.49],1,held)
   current(t<2.96?start:p,13*charge+7*held+57*ramp(t,2.96,3.17)*(1-ramp(t,3.9,4.2)))
  }
 }
}
export const shots={play}
const court=[...lane,...repeat(2,i=>item('road',4,0,-6.18-i*5.2,[6,1,1])),
 item('column',-16.42,-1,-10,1.36),item('column',16,-1,-9,1.44),
 ...chain(-12,-.86,-6,2.127,16,.69),...chain(12,-.86,-6,1.065,16,.69),
 item('bowl',-11.482,0,-2.16,1.31),item('bowl',10.33,0,-2.61,1.33)]
const pose=item('zeus',4.74,0,-3.42,1,-.49)
const world=(node,p=[0,0,0])=>node.localToWorld(new T.Vector3(...p)).toArray()
function judge(ctx){
 const node=n=>ctx.scene.getObjectByName(n)
 const chest=()=>world(node('torso'),[.67,2.682,1.83]),hand=()=>world(node('wristCast'),[-.712,.487,.228])
 const gold=ctx.add(new T.PointLight('#ff8c18',8,4)),aura=glint(ctx,3.54,true)
 const flash=ctx.add(new T.PointLight('#7effeb',0,9)),spark=glint(ctx,3.1)
 return {node,chest,hand,shine(k,h){
  const c=chest(),p=hand()
  gold.position.set(c[0]-.21,c[1],c[2]+.5);gold.intensity=4+k*14
  aura([c[0],c[1],c[2]+.33],.516+k)
  flash.position.set(...p);flash.intensity=h*12;spark(p,h*.81)
 }}
}
shots.boss={camera:{pos:[-.51,2.66,20.44],look:[0,4.14,0],fov:42.86},still:1,shadow:20,shadowAt:[0,5,0],
 items:[...court,pose],canals:[pool],people:[{name:'sella',at:[-6.469,0,.563],do:{aim:[1,-.8],yaw:1.41,drawn:.77,wind:.84}}],
 lamps:[lamp(-7.74,2.54,1.47,6),lamp(1.34,10.69,.55,7,'#fff0c1',6)],
 async extra(ctx){
  wet(ctx)
  const {pulse}=await storm(ctx)
  sunbreak(ctx,-1.626,-2,9,.864)
  pulse.set(-.359,.113,.71)
  const z=judge(ctx)
  z.node("elbowCast").rotation.z=.22
  z.node("wristCast").rotation.y=.612
  z.node("neck").rotation.x=.251
  z.shine(.162,1.74)
  const p=z.hand()
  bolt(ctx,12,.63,4,.955)([p[0]+1.096,p[1]+5.181,p[2]-.16],p,1,1.21)
  bolt(ctx,77,.26,2)([p[0]-.954,p[1]+2.356,p[2]-.32],p,1,.65)
 }
}

function wrath(ctx,sky){
 const {stage}=ctx,z=judge(ctx),{node}=z
 const cloud=tempest(ctx,sky,z)
 const body=node('torso')
 node('neck').scale.multiplyScalar(1.113)
 node('kneeRestMesh').visible=false
 const chips=[]
 const rand=ctx.rnd(451)
 for(let i=0;i<32;i++){
  const side=i%4===0?-1:1,base=new T.Vector3(5+side*(2.84+rand()*5.455),2.72+rand()*7.89,-1+rand()*2.2)
  const size=.102+rand()**3*.428
  const slab=new T.Shape();slab.moveTo(-size,-size);slab.lineTo(.53*size,-.76*size);slab.lineTo(size,.44*size);slab.lineTo(.36*size,1.22*size);slab.closePath()
  const g=new T.ExtrudeGeometry(slab,{depth:.108,bevelSize:.038,bevelThickness:.05,bevelSegments:1})
  g.scale(.58,1.015,.29)
  const mesh=ctx.add(new T.Mesh(g,new T.MeshStandardMaterial({color:i%3?'#bd7136':'#f1deb3',roughness:.29,metalness:.61,flatShading:true})))
  mesh.castShadow=true
  chips.push(t=>{const k=ramp(t,.87+i*.012,3.407)
   mesh.position.copy(base);mesh.position.x=4.81+(base.x-4.81)*(.31+k*.69)
   mesh.scale.setScalar(k);mesh.position.y+=.36*Math.sin(t*1.6+i);mesh.rotation.set(i+t*.53,i*2.7-t*.59,.4+i*.72-t*.337)})
 }
 node('train').visible=false;node('throne').visible=false
 body.position.y+=2.79
 for(const s of ['Cast','Rest']){
  const hip=node('hip'+s),knee=node('knee'+s)
  hip.position.y+=2.79;hip.rotation.x=1.48;hip.rotation.order='ZXY';hip.rotation.z=s==='Cast'?-.23:.24;knee.rotation.x=-1.48
  knee.rotation.z=s==='Cast'?.23:-.24
 }
 const impact=glint(ctx,5,true),head=glint(ctx,3.8),boltLight=moving(ctx)
 const forks=[bolt(ctx,711,.86,6,1.31),bolt(ctx,561,.49,4,1.72),bolt(ctx,23,.66,4,1.42)]
 const strike=bolt(ctx,63,.911,5,1.083),core=bolt(ctx,205,.36,3,.77),hold=bolt(ctx,143,.26,2)
 const bow=[-4.778,1.439,.62]
 const answer=launch(ctx,bow,z.chest(),5.02,5.668,true)
 const point=ctx.add(new T.PointLight('#5cffe4',0,14))
 const shield=glint(ctx,2.1),groundHit=glint(ctx,2.97),groundLamp=ctx.add(new T.PointLight("#69fff1",0,6))
 stage.tick=t=>{
  chips.forEach(f=>f(t))
  const draw=ramp(t,.82,2.86),throwing=ramp(t,2.93,3.47),settle=ramp(t,3.66,5.02),recoil=ramp(t,5.65,5.96)*(1-ramp(t,6,7.53))
  const wind=draw-throwing,punch=throwing-settle
  const charge=ramp(t,1.1,3.05)*(1-ramp(t,3.46,4.52)),hit=ramp(t,3.38,3.75),fade=1-ramp(t,3.957,4.54)
  const held=ramp(t,3.668,3.91)*(1-ramp(t,5.022,5.34)),hurt=ramp(t,5.58,5.69)*(1-ramp(t,5.74,6.52))
  body.rotation.z=-.095*wind+.181*punch-.117*recoil
  body.rotation.y=.264*wind-.097*punch
  node('neck').rotation.x=.36-.31*wind+.083*punch-.258*recoil+.153*ramp(t,6.3,7.77)
  node('jaw').rotation.x=.161*wind+.26*punch
  node('beard').rotation.x=.19*Math.sin(t*2)*charge-.24*recoil
  node('shoulderCast').rotation.z=-.519-.56*wind+.361*punch
  node('elbowCast').rotation.x=-.643*wind+.465*punch
  node('wristCast').rotation.y=.47+.626*punch
  node('wristCast').rotation.z=-.56*wind+.63*punch
  node('fingersCast').rotation.z=-.79*wind+.7*punch
  node('shoulderRest').rotation.z=.32-.456*punch
  node('elbowRest').rotation.y=.633+.46*wind
  node('wristRest').rotation.y=-.61
  node('fingersRest').rotation.x=.92+wind*.43
  node('cloakRest').visible=false;node('cloakCast').visible=false

  const p=z.hand(),heart=z.chest()
  cloud(.17+.779*ramp(t,.795,2.96)+.045*wind-.36*ramp(t,6.45,7.99),.17+charge*.64+hurt*.414)
  z.shine(.19+hurt*1.5,charge*.54)
  sky.pulse.set(-.409+draw*.453,.205+.089*wind,.23+.99*charge)
  const end=mix(p,bow,hit)
  forks[0]([-.74,19.5,-4],p,range(t,1.55,2.74),charge*.88)
  forks[1](world(node('shoulderCast'),[.41,.4,1.15]),p,1,charge*.776)
  forks[2](world(node('elbowRest'),[.45,.31,1.06]),[12.411,.06,.021],1,charge*.47)
  strike(p,bow,hit,fade*1.14)
  core(p,bow,hit,fade*.32)
  head(end,hit*fade*.35)
  point.position.set(p[0]+1.63,p[1]+1,p[2]+1.5);point.intensity=58*charge
  sella(ctx,t,3.75,5.02,[1,-1])
  hold([-5.018,1.842,.65],[-4.425,.96,.668],1,held)
  shield(bow,held*.597)
  groundHit([12.411,.103,.08],.84*charge);groundLamp.position.set(12.411,.56,.14);groundLamp.intensity=18*charge
  const arrowP=answer(t)
  boltLight(t<5.02?end:arrowP,16*hit*fade+7*held+64*ramp(t,5,5.21)*(1-ramp(t,5.48,5.79)))
  impact(heart,hurt*2)
  stage.cam.position.x=-2.41+.34*Math.sin(t*.775)
  stage.cam.lookAt(.41,5.437,0)
 }
}
shots.wrath={camera:{pos:[-2.41,2.21,21.84],look:[.41,5.437,0],fov:48.2},shadow:21,shadowAt:[0,6,0],still:3.771,
 look:{sun:{power:3.54,dir:[-.68,.71,.344]},fill:{power:.87},bloom:{strength:.23}},
 items:[...court.filter(i=>i.at[0]<0||i.m.endsWith('road')),{...pose,at:[4.669,0,-1.86],ry:-.283}],canals:[pool],arrows:[arrow],
 people:[{name:'sella',at:[-5.211,0,.465],do:{yaw:1.26,wind:1.7,mode:'stand'}}],
 lamps:[lamp(-5.4,2.73,2.12,6),lamp(2.31,13.13,2.3,19,'#defafa')],
 async extra(ctx){wet(ctx);sunbreak(ctx,-3.381,-2.36,9,.73);wrath(ctx,await storm(ctx))}
}
function cables(x,y,z,angle,n,s=.6){
 return chain(z,y,0,angle,n,s).map(i=>({...i,at:[x,i.at[1],i.at[0]],ry:-Math.PI/2,rz:0,rx:-angle}))
}
const drum=repeat(12,i=>{
 const theta=i*Math.PI/6
 return item('column',35+10*Math.cos(theta),-.18,(i===2||i===10?8.34:10.86)*Math.sin(theta),1.18,theta)
}).filter((o,i)=>![0,1,3,5,6,7,9,11].includes(i))
shots.arrive={camera:{pos:[-12,2.184,3.54],look:[24,6.51,-.74],fov:59},shadow:39,shadowAt:[15,0,0],
 look:{fog:{near:40,far:106},sun:{dir:[.62,.8,.123],power:3.58}},aaa:{air:{strength:.216}},
 items:[...lane.filter(i=>i.at[0]<27),item('drum',35,0,0),...drum,item('zeus',37.38,-.16,-.58,1.147,-1.417),
  ...cables(33,-1,-10,2.548,51,.71),...cables(33,-1,10,.64,51,.71),
  item('bowl',6.34,0,-2.26,.88),item('bowl',15.711,0,-2.26,.86),
  item('column',-4.47,-.28,-3.66,1.15),
  ...repeat(9,i=>item('road',i*6-18,0,10.036,[1,1,.41])),
  item('column',-3,.01,10.29,1.27),item('bowl',4.34,0,10.28,.97),item('bowl',13.37,0,10.28,.97)],
 people:[{name:'sella',at:[-5.342,0,.196],do:{yaw:1.55,wind:2}}],
 canals:[{...pool,area:[-28,1.66,35,9.383],rough:.058}],
 lamps:[lamp(-5.73,2.2,-.99,10.36),lamp(32,10.9,.45,38),lamp(-7.74,2.24,2.881,4.76,"#95deea")],
 async extra(ctx){
  wet(ctx)
  const sky=await storm(ctx,true)
  sky.pulse.set(.189,.152,1.411)
  bolt(ctx,105,1.24,6,1.46)([64,21.14,40.31],[64,12.58,28.27],1,.714)
  ctx.scene.getObjectByName('neck').rotation.x=.46
 }
}
