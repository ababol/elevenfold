import * as T from 'three'
import {V,S,sat,fly,flash} from './motion.js'
import {bridge,lenses,sparkle,thread} from './light.js'
import {bank,shafts} from './cloud.js'
import {rainMaterial,rainLight,shower} from './rainlight.js'
import {bolt} from './bolt.js'

// Each part evaporates at a moving front. The loose drops interpolate between
// samples of the two animated surfaces, in world space.
function dissolve(group,type,clock){
 const phase={value:1},cache=new Map()
 group.traverse(o=>{
  if(!o.isMesh)return
  let m=o.material
  if(type!==2&&cache.has(m)){o.material=cache.get(m);return}
  o.material=m.clone();cache.set(m,o.material);m=o.material
  const kind=type===2?rainMaterial(o,m):0
  m.onBeforeCompile=s=>{
   // Sample inside the fine beard triangles at partially covered pixels.
   // The pixel centre can be well outside a tapered strand.
   if(type===2&&kind===0){
    for(const pass of ['vertex','fragment']){
     for(const property of ['color','normal']){
      const chunk=property+'_pars_'+pass
      s[pass+'Shader']=s[pass+'Shader'].replace('#include <'+chunk+'>',
       T.ShaderChunk[chunk].replaceAll('varying ','centroid varying '))
     }
    }
   }
   s.uniforms.phase=phase;if(clock)s.uniforms.time=clock
   s.vertexShader='varying vec3 drift;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\ndrift=(modelMatrix*vec4(transformed,1.)).xyz;')
   s.fragmentShader='varying vec3 drift;uniform float phase,time;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    float ripple=.5+.16*sin(4.*drift.y+sin(drift.x*5.))+.18*cos(drift.x*6.4+drift.z*4.)+.086*sin(15.*drift.z+drift.y*16.);
    float a=phase-(.42*ripple+.58*clamp(${type===2?'drift.y*.092':'length(drift.xy-vec2(2.,5.))*.091'},0.,1.));
    if(a<0.)discard;
    outgoingLight+=vec3(1.71,.96,.29)*(1.-smoothstep(.0,.11,a));
    float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.1);
    ${type===1?'outgoingLight+=vec3(1.,.76,.42)*(.37+.64*edge)*smoothstep(1.,7.,abs(drift.x-1.)) + vec3(.22,.164,.1)*smoothstep(1.,2.8,abs(drift.x-1.))+vec3(1.,.54,.18)*1.05*exp(-.51*length(drift.xy-vec2(7.5,7.6)));':''}
    ${type===2?rainLight(kind):''}
    #include <opaque_fragment>`)
  }
  m.customProgramCacheKey=()=>'iris-phase'+type+kind
 })
 return a=>{phase.value=a*1.12;group.visible=a>.001}
}
function rain(ctx,eagle,giant){
 const R=ctx.rnd(674)
 function sample(g){
  const pool=[]
  g.traverse(o=>{
   if(!o.isMesh)return
   const p=o.geometry.attributes.position
   for(let j=0;j<p.count;j+=6)pool.push([o,j])
  })
  return ()=>{
   const [o,j]=pool[Math.floor(R()*pool.length)]
   const pt=V().fromBufferAttribute(o.geometry.attributes.position,j)
   return ()=>pt.clone().applyMatrix4(o.matrixWorld)
  }
 }
 const bird=sample(eagle),man=sample(giant)
 const beads=Array.from({length:1640},()=>({a:bird(),b:man(),v:V(R()*11-5.5,R()*7-2,4*R()),s:.027+.108*R()**3,lag:R()*.46}))
 const mat=new T.ShaderMaterial({
  vertexShader:'varying vec3 N,E;void main(){N=normalMatrix*normal;vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);E=-p.xyz;gl_Position=projectionMatrix*p;}',
  fragmentShader:`varying vec3 N,E;void main(){
   vec3 n=normalize(N);float l=abs(dot(n,normalize(E)));
   vec3 c=mix(vec3(.067,.234,.41),vec3(.39,.89,1.24),pow(1.-l,2.));
   // Amber bodies with a single sun glint. Broad white highlights would
   // turn a thousand separate reflections into one sheet of bloom.
   c=mix(c,vec3(1.01,.432,.071),smoothstep(.31,.78,l));
   c+=vec3(.29,.176,.059)*smoothstep(.81,1.,l)+vec3(1.13,.91,.52)*pow(max(0.,dot(n,normalize(vec3(-.43,.67,.67)))),31.);
   gl_FragColor=vec4(c,1.);}`})
 const obj=ctx.add(new T.InstancedMesh(new T.SphereGeometry(1,8,6),mat,beads.length))
 obj.frustumCulled=false;obj.castShadow=false;obj.visible=false
 const M=new T.Matrix4()
 return t=>{
  obj.visible=t>3.32;if(!obj.visible)return
  eagle.updateMatrixWorld(true);giant.updateMatrixWorld(true)
  let count=0
  for(const [i,p] of beads.entries()){
   const h=t-p.lag,burst=S(3.32,3.98,h),form=S(4.09,5.46,h)
   if(burst<=0)continue
   let life=1
   const pos=p.a().addScaledVector(p.v,burst)
   pos.y-=4.5*Math.max(0,h-3.98)**2
   if(i%5===0){
    pos.y-=5*Math.max(0,h-4.1);if(pos.y<-.4)continue
   }else{
    const goal=p.b();goal.z+=.24+.076*Math.sin(i+3*t)
    if(goal.y<.34||goal.y>6.48&&i%9||goal.y>5.72&&Math.abs(goal.x-5.22)<1.86&&i%6)life=1-S(.76,1,form)
    if(life===0)continue
    pos.lerp(goal,form)
   }
   const size=p.s*burst*life*(.73+.08*form)
   obj.setMatrixAt(count++,M.makeScale(size,size*(1.12+.66*burst-.54*form),size).setPosition(pos))
  }
  obj.count=count;obj.instanceMatrix.needsUpdate=true
 }
}
// Draw the stave as a curved, refracting sheet. The lower luminous edge
// becomes the inner side of the bow when the bridge turns upright.
function longbow(ctx){
 const bow=bridge(ctx,[-4.34,0,0],[4.34,0,0],2.08,.98,1,1.48)
 const node=bow.mesh
 node.rotation.z=Math.PI*.5
 const cords=[0,1,2].map((_,i)=>thread(ctx,[0,0,0],[0,1,0],i===2?'#ffad42':'#a6efff',i===2?.031:.012))
 return (grip,nock,k,slope,charge)=>{
  node.rotation.z=Math.PI*.5+slope
  node.position.copy(grip).sub(V(0,2.08,0).applyQuaternion(node.quaternion))
  node.visible=k>0;bow.fx.opacity.value=k*1.37
  for(const [j,line] of cords.entries()){
   const end=j<2?bow(j).applyQuaternion(node.quaternion).add(node.position):grip
   for(const [i,m] of line.entries()){
    m.position.lerpVectors(nock,end,.5);m.scale.y=end.distanceTo(nock)
    m.quaternion.setFromUnitVectors(V(0,1,0),end.clone().sub(nock).normalize())
    m.material.opacity=[1,.32,.13][i]*k*(j===2?charge:.27+.53*charge)
    m.visible=m.material.opacity>.001
   }
  }
 }
}
function arm(root,side,elbowDir,palmDir){
 const shoulder=root.getObjectByName('shoulder'+side),elbow=root.getObjectByName('elbow'+side),wrist=root.getObjectByName('wrist'+side)
 shoulder.quaternion.setFromUnitVectors(elbow.position.clone().normalize(),elbowDir.normalize())
 elbow.quaternion.setFromUnitVectors(wrist.position.clone().normalize(),palmDir.normalize().applyQuaternion(shoulder.quaternion.clone().invert()))
 wrist.quaternion.copy(elbow.quaternion).invert().multiply(shoulder.quaternion.clone().invert())
 if(side==='L')wrist.rotation.x=.71
 return wrist.localToWorld(side==='L'?V(-.96,0,.24):V(-.04,-.61,.11))
}
export function duel(ctx){
 const {scene,stage,add}=ctx,hero=stage.actors[0],arrow=stage.shafts[0]
 const [king,giant]=scene.children.filter(g=>g.getObjectByName('stride'))
 const eagle=scene.children.find(g=>g.getObjectByName('raptor'))
 const showKing=dissolve(king,0),showBird=dissolve(eagle,1),showGiant=dissolve(giant,2,stage.uT),stream=shower(ctx)
 const spreads=[-1,1].map(s=>[s,eagle.getObjectByName('wing'+s)])
 giant.getObjectByName('clasp').visible=false
 const path=bridge(ctx,[-9.46,.01,.4],[-1.41,1.44,.4],2.19,.73)
 const beads=rain(ctx,eagle,giant),bow=longbow(ctx)
 const sunDisk=add(new T.Mesh(new T.CircleGeometry(1.19,64),new T.MeshBasicMaterial({color:new T.Color(3.1,2.25,1.08),transparent:true,depthWrite:false})))
 sunDisk.position.set(12.37,10.06,-9.6)
 const corona=sparkle(ctx,[12.37,10.06,-9.55],8.3,'#ffcb71',2.52)
 const wingLight=sparkle(ctx,[6.06,6.81,2.41],4.6,'#ffd58f',1.31)
 const step=bank(ctx,1.43,1.16,.11,3.81,1.34,4,.09,1)
 const cloud=bank(ctx,-9.41,9.96,-7,10.38,3.54,4,.09,.81)
 const currents=[-1,1].flatMap(sign=>[0,1,2].map(j=>{
   const cloud=bank(ctx,0,0,-.8+j*.17,4.6-.81*j,1.63-.23*j,2+j,.11,.84)
   return t=>{
     const u=S(2.84+.13*j,4.72+.1*j,t)
     cloud.position.set(sign*(2.21+j*1.95+4.7*u),-.13+.98*Math.sin(u*2.7),-.64+j*.17)
     cloud.fade.value=.86*Math.sin(Math.PI*u)
   }
 }))
 shafts(ctx,-5,13,-8,.42,.13)
 const strike=bolt(ctx,[[-1.24,5.21,.03],[-2.64,3.83,.07],[-3.42,2.72,.05],[-3.04,2.66,.05],[-4.87,1.53,.01],[-6.34,1.32,.1],[-6.05,1.03,.1],[-8.34,.66,.08],[-9.44,.15,.13]],58,0)
 const spark=sparkle(ctx,[-9.42,.23,.48],2.47,'#9bdeff',2.4)
 const hitLamp=add(new T.PointLight('#86dfff',0,6)),aura=add(new T.PointLight('#ffb749',0,6))
 hitLamp.position.set(-9.44,.78,.56)
 const mist=bank(ctx,-9.41,.03,.69,4.34,1.81,5,.06,.82)
 const burst=sparkle(ctx,[1,5.25,.1],3.64,'#ffd98e',1.45)
 const drawLight=sparkle(ctx,[0,0,0],1.46,'#ffb458',1.7)
 const flare=sparkle(ctx,[0,0,0],2.84,'#ffae43',1.91)
 const ray=thread(ctx,[-4.99,4.08,.49],[-3.33,4.19,.49],'#ffb350',.025)
 showGiant(0);showBird(0);path.fx.amount.value=0;arrow.visible=false
 const drop=lenses(ctx),lens=drop([-3.33,4.19,.49],.53),heart=drop([0,0,0],.78)
 heart.material=new T.ShaderMaterial({uniforms:heart.material.uniforms,vertexShader:heart.material.vertexShader,fragmentShader:heart.material.fragmentShader})
 heart.material.fragmentShader=heart.material.fragmentShader.replace('gl_FragColor=vec4(c,1.);',`
 float disc=length(n.xy-vec2(-.04,-.087));
 float ring=exp(-92.*abs(disc-.535));
 c=c*.23+vec3(.73,.154,.006)*(.44+.61*f)+vec3(5.,3.45,1.32)*(1.-smoothstep(.45,.5,disc))+
   vec3(1.38,.65,.14)*(ring+.6*exp(-5.*disc));
 gl_FragColor=vec4(c,1.);`)
 const returnRay=bridge(ctx,[-3.33,4.19,.48],[5.53,3.05,-.39],.035,.57)
 stage.tick=t=>{
  const open=S(.41,1.91,t),morph=S(1.18,2.18,t),evap=S(3.52,4.54,t),gather=S(4.58,5.96,t)
  const draw=S(5.52,6.99,t),loose=S(7.03,7.36,t),recoil=S(8.43,8.87,t)*(1-S(8.89,9.91,t))
  showKing(1-morph);showBird(morph*(1-evap));showGiant(gather)
  step.position.set(1.43-open,1.16-.67*open,.11);step.fade.value=1-morph
  king.position.set(3.45-open,8.03-open*.76,-1.03)
  king.getObjectByName('torso').rotation.x=.12*Math.sin(open*Math.PI)
  for(const [s,wing] of spreads){
   const side=s<0?'L':'R'
   for(let i=0;i<3;i++){
    const c=king.getObjectByName('cloak'+side+i)
    c.rotation.z=s*(open*1.2+.034*Math.sin(2*t+i))
    c.scale.y=1+.39*open
    giant.getObjectByName('cloak'+side+i).rotation.z=s*(.27+.05*Math.sin(t*2+i))
   }
   king.getObjectByName('shoulder'+side).rotation.z=s*open*(s>0?1.27:.66)
   wing.rotation.z=s*(.53*(1-morph)+.262*Math.cos((t-2.47)*3.47)-.105)
   wing.rotation.y=s*.18*Math.sin(t*3.47)
  }
  const daylight=S(1.12,2.31,t)*(1-S(3.27,5.08,t))
  sunDisk.material.opacity=daylight;flash(corona,daylight);flash(wingLight,daylight*.48)
  const sweep=S(1.84,3.98,t)
  eagle.position.set(2.91-4.23*sweep,4.58+.41*Math.cos((t-2.42)*3.47),-2.61+1.79*sweep)
  eagle.scale.setScalar(.52+.339*morph+.043*Math.sin(t*2.7))
  eagle.rotation.set(.019,-.48-.19*sweep,.073*Math.sin(sweep*6.28))
  eagle.getObjectByName('raptor').rotation.y=-.69-.11*sweep
  giant.position.set(5.87+.37*recoil,8.02+.26*recoil+.095*Math.sin(t*2),-3.07)
  giant.getObjectByName('linen').scale.x=1.09
  giant.rotation.y=-.165-.12*draw+.093*loose
  giant.getObjectByName('headTurn').rotation.x=.153-.14*recoil
  giant.getObjectByName('chin').rotation.x=.094*Math.sin(t*2.21)
  const tension=draw-loose
  const grip=arm(giant,'L',V(-2.08,-1.34+.42*tension,2.38),V(-2.48,1.26,1.65))
  const snap=4*loose*(1-loose)
  const nock=arm(giant,'R',V(-3.08+1.18*tension+5.33*loose,.075-2.21*loose-.515*tension+.17*snap,1.83),V(-3.31+1.01*loose,.48+.69*loose-.34*tension+1.22*snap,1.67))
  const target=giant.getObjectByName('clasp').localToWorld(V(.23,-1.41,1.2))
  heart.position.copy(target);heart.scale.setScalar(.796*gather*(1+recoil*.22));heart.visible=gather>.02
  flare.position.copy(target).z+=.85;flash(flare,gather*(.45+.93*recoil))
  aura.position.copy(target).z+=1.13;aura.intensity=gather*(4+12*recoil)
  bow(grip,nock.lerp(grip.clone().add(V(2.06,.31,0)),loose),S(5.14,6.11,t)*(1-.26*loose),.15+.095*tension,tension)
  drawLight.position.copy(grip).z+=.67;flash(drawLight,tension)
  const k=S(7.01,7.13,t)*(1-S(7.21,7.59,t))
  ctx.groundCloud.flash.set(-9.44,.15,k*2.7);strike(k);flash(spark,k);hitLamp.intensity=42*k;mist.hot.set(.52,.57,3.1*k)
  mist.fade.value=S(7.02,7.31,t)*(1-S(7.42,8.88,t))
  mist.position.y=.12+.62*S(7.08,8.38,t)
  currents.forEach(push=>push(t))
  cloud.hot.set(.57,.32,.84*k)
  flash(burst,Math.sin(evap*Math.PI)*.78+.38*Math.sin(morph*Math.PI))
  stream(gather);beads(t)
  ctx.groundCloud.lift(S(4.7,5.64,t))
  ctx.groundCloud.lift(morph,2);ctx.groundCloud.lift(morph,3)
  ctx.groundCloud.lift(S(4.79,5.83,t),1)
  const climb=S(4.49,6.82,t)
  path.fx.amount.value=S(3.93,5.36,t)
  hero.a.root.position.copy(path(.508*climb,.18*climb))
  Object.assign(hero.st,{mode:climb>0&&climb<1?'run':'stand',run:climb*152,aim:t>6.57&&t<9.09?[1,-.027]:null,drawn:t<7.57?S(6.7,7.47,t):0})
  const shoot=sat((t-7.57)/.27),f=sat((t-7.84)/.61)
  lens.scale.setScalar(.53*S(4.21,5.55,t)*(1-.86*S(8.32,8.98,t)))
  lens.visible=t>4.21
  arrow.visible=shoot>0&&f<1
  arrow.scale.z=1.55*(.08+.92*shoot)
  const a=V(-4.99,4.08,.54).lerp(lens.position,shoot).lerp(target,f)
  fly(arrow,a.clone().add(V(-arrow.scale.z,.075*f,.22)),a.clone().add(V(0,0,.22)))
  returnRay.fx.amount.value=f;returnRay.fx.opacity.value=1-S(8.55,9.81,t)
  for(const m of ray)m.visible=t>7.71&&t<8.72
 }
}
