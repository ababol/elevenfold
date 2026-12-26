// Long Whisker, +Z forward. All dynamic storage (including scratch) belongs to one rig.
import * as T from 'three'
const {min,max,sin,cos,abs,exp,PI}=Math
const clamp=x=>max(0,min(1,x))
function ease(x){x=clamp(x);return x*x*(3-2*x)}
const mix=(a,b,t)=>a+(b-a)*t
const pulse=(u,a,b,c)=>ease((u-a)/(b-a))*ease((c-u)/(c-b))

// Channels: skull, trunk, fan, four vertebrae, two six-component curves,
// five hoops or eight impressions, then the travelling bend in the skin.
// Assembly order runs from the two lips to the forked tail.
const order=[2,4,5,6,3,7,1,0]
const shore=[-3.3,2.1,-.8,3.8,-1.92,-4.13,.37,2.94]
const P=0,Y=1,Z=2,H=3,D=4,ROLL=5,FAN=6,FLARE=7,TOP=8,SWELL=9,
      SPINE=10,LEFT=18,RIGHT=24,SKIN=30,BEND=38,LOCK=46,WATER=47,REST=48,STIR=49,JOIN=50,BRUSH=58,POOL=59,THROAT=60
function init(f,ink){
 const j=f.J,v=()=>new T.Vector3(),skin=[],base=[]
 for(let i=0;i<(ink?8:5);i++){
  const name=ink?'ink'+i:'rib'+(i+1)
  skin.push(j[name]);base.push(f.base[name])
 }
 // lay uses the fourth displacement again for span five. The ink ferrule
 // was modelled on a different axis. Align its bristles with that tangent.
 function brush(sign,rest){
  return new T.Quaternion().setFromUnitVectors(v().set(-.17*sign,-1.86,.31).normalize(),rest.clone().normalize())
 }
 function axes(side){
  const axes=[],turns=[]
  for(let i=0;i<5;i++){
   const dir=f.base['whisker'+side+min(i+2,5)].clone().normalize()
   axes.push(dir)
   turns.push(i?new T.Quaternion().setFromUnitVectors(dir,axes[i-1]):null)
  }
  return {axes,turns}
 }
 return f.s.motion={x:new Float64Array(61),v:new Float64Array(61),skin,base,
  tail:[j.tail1,j.tail2,j.tail3,j.tailFin],to:v(),bow:v(),rl:v(),rr:v(),rb:v(),target:v(),
  ql:ink&&brush(1,f.base.whiskerL5),qr:ink&&brush(-1,f.base.whiskerR5),
  chains:[[j.whiskerL1,j.whiskerL2,j.whiskerL3,j.whiskerL4,j.whiskerL5],[j.whiskerR1,j.whiskerR2,j.whiskerR3,j.whiskerR4,j.whiskerR5]],
  binds:[axes('L'),axes('R')],hook:[v().set(.54,-1.06,.41),v().set(-.54,-1.06,.41)],
  carried:new T.Quaternion(),lastPoint:v(),restPoint:v(),near:0,from:v(),dir:v(),transport:new T.Quaternion(),next:new T.Quaternion(),
  world:new T.Quaternion(),local:new T.Quaternion(),offset:v(),age:0,last:0,cut:false,reset:true,mode:'',yaw:0,rp:0,by:0,bz:0,h:0}
}
// Semi-implicit damped springs. Frequencies are inverse seconds, never clip lengths.
function spring(s,k,target,w){
 if(s.reset){s.x[k]=target;s.v[k]=0;return}
 const h=s.h
 s.v[k]+=h*w*((target-s.x[k])*w-1.72*s.v[k])
 s.x[k]+=h*s.v[k]
}
function curve(s,k,x,y,z,bx,by,bz,w){
 spring(s,k,x,w);spring(s,k+1,y,w);spring(s,k+2,z,w)
 spring(s,k+3,bx,w);spring(s,k+4,by,w);spring(s,k+5,bz,w)
}
function trunk(s,p,y,z,h,d,roll,fan,flare,top,bend,swim,now,w){
 spring(s,P,p,w)
 spring(s,Y,y,w*.94);spring(s,Z,z,w*.94)
 spring(s,H,h,w*.82);spring(s,D,d,w*.8);spring(s,ROLL,roll,w*.78)
 spring(s,FAN,fan,w*.68);spring(s,FLARE,flare,w*.65);spring(s,TOP,top,w*.63)
 for(let i=0;i<4;i++){
  const k=SPINE+2*i
  const curl=i===0?bend:s.x[k-2]*.88
  spring(s,k,curl+swim*.048*sin(now*1.65-i*1.26),min(44,w*(.76-.05*i)))
  spring(s,k+1,swim*(.1+.043*i)*sin(1.91*now-.88*i)+roll*.46,17-i)
 }
}
// Keep a parallel copy of the exact rake solution, including the two
// successive bow eases in the host. Enter it during the end of the windup.
function sweep(s,b,dt,rake){
 dt=min(.1,dt)
 const u=ease(1-b.t/max(.00001,b.length)),a=s.reset?1:1-exp(-(rake?40:7)*dt)
 const y=rake?-rake.low:mix(-4.5,-1.6,u),z=rake?rake.z:mix(1,-3.5,u)
 s.rl.lerp(s.target.set(1.1,y,z),a);s.rr.lerp(s.target.set(-1.1,y,z-.8),a)
 s.rp+=((rake?.14:-.2)-s.rp)*(s.reset?1:1-exp(-7*dt))
 s.target.set(0,rake?.6:1.6,rake?1.4:1)
 const r=s.reset?1:1-exp(-8*dt)
 s.rb.lerp(s.target,r)
 s.by=s.rb.y;s.bz=s.rb.z
 s.rb.lerp(s.target,r)
}
function lantern(s,b,u,now){
 const m=b.mode,load=clamp((u-.22)/.78),trem=(.006+.022*load)*sin(u*73),air=sin(now*1.94)
 const stir=m==='lying'?ease((u-.73)/.26):0
 const side=b.face>0?-1:1
 let p=.045*sin(now*1.21),y=.09*sin(now*1.39),z=0,h=1+.025*air,d=1,roll=.05*sin(now),
 fan=.08+.15*sin(now*1.37),flare=.1,top=.06,bend=0,swim=1,w=27,
 swell=1+.021*air,x=3.45,wy=-4.5,wz=1.1,bx=1.2,by=-.52,bz=1.68,lock=0
 switch(m){
 case 'swallow':{
  const a=ease((u-.43)/.41)
  h=.38+.62*a;d=.82+.18*a;swell=.74+.29*a
  p=-.36*(1-a);bend=-.3*(1-a);fan=-.65+.95*a
  wy=-1-3.6*a;wz=-1.3+2*a;swim=a;break
 }
 case 'rakeWarn':
  p=-.47+trem;y=.32;roll=-.12;fan=-.61;flare=.5;bend=.32
  x=3.65-load;wy=2.83-1.18*load;wz=.34+1.23*load;by=3.24+.92*load;bz=2.56+.66*load;swim=.18;w=34
  lock=ease((u-.72)/.21);break
 case 'rake':{
  const cut=sin(2*PI*u)
  lock=1;p=.14;y=roll=0;fan=.64*cut;flare=-.36
  bend=-.42*cut;swell=.97+.1*cut;top=.39*cut;w=39;break
 }
 case 'lampWarn':
  p=-.33-.08*load+trem-.19*ease((u-.865)/.135)
  h=1.06+.21*ease((u-.65)/.31);d=.91;z=-.25+.29*load
  bend=-.17-.09*load;fan=.34+.17*load;top=-.12;swim=.15
  wy=-3.48-.19*load;wz=5.8;by=.42;bz=2.5;swell=.93+.18*ease((u-.62)/.33);w=34;break
 case 'lamp':
  p=-.7+.58*ease(u);h=.81+.18*u;d=1.13;z=.42;y=.2;fan=-.52;top=-.32
  bend=-.38;w=51;wy=-3;wz=.2;swell=.81+.18*u;break
 case 'dropWarn':
  p=.06+trem;h=1.19+.23*load+1.25*trem;d=.74-.14*load
  fan=.46+.25*load;flare=1.02+.43*load;roll=.08;top=.21
  bend=.5;swim=.05;wy=3.44+.59*load;wz=5.7;by=-.4;bz=2.5;swell=1.12;w=35;break
 case 'drop':
  p=.04;h=.74;d=1.09;fan=.46;flare=-.4;top=-.46;bend=.19;swim=.2
  wy=5-6.8*ease((u-.33)/.59);wz=3.6;by=.86;bz=2.5;swell=.87;roll=0;w=49;break
 case 'lying':{
  const bounce=pulse(u,.012,.078,.164)
  const breath=sin(u*PI*2.56)
  p=.019+.012*breath-.032*stir;y=.075+.12*bounce+.012*stir;z=0
  roll=-side*(.176-.085*stir);d=1;h=.6+.19*ease(u/.12)+.067*bounce+.034*stir
  fan=-.04+.14*stir;flare=.25;top=-.57+.36*stir;bend=-.151+.23*stir;swim=.015+.32*stir
  x=4.2;wy=-1.2;wz=5.5;bx=.72;by=-.23;bz=.6;swell=1.023+.019*stir;w=40;break
 }
 case 'inhaleWarn':
  p=.17+.04*load+trem;h=.78-.18*load;d=1.025+.035*load;bend=-.39;fan=-.38;flare=-.31;top=-.53;swim=.14
  wy=-.8;wz=-1.12-.87*load;by=-1.8;bz=.16;swell=.88-.16*load;w=34;break
 case 'inhale':
  p=.18;h=1+.066*ease(u*2);d=.99;roll=.018*sin(now*2);fan=-.37;flare=.99;top=.36
  bend=.16;wy=1.8;wz=9.35;by=-.63;bz=.1;swell=1.11;w=31;break
 case 'gulp':
  p=.05;y=.15;roll=0;h=.83;d=1;swim=.45;bend=.36;fan=.58;flare=.68
  wy=-1.4;wz=7;by=.22;swell=.94;w=48;break
 case 'hurt':{
  const k=1-ease((u-.17)/.54)
  p=-.44*k;h=1-.39*k;d=1-.22*k;roll=.29*k;fan=-.78*k;bend=.45*k
  wy+=5*k;wz-=2*k;swell=1-.28*k;w=41;break
 }}
 trunk(s,p,y,z,h,d,roll,fan,flare,top,bend,swim,now,w)
 spring(s,THROAT,m==='lampWarn'?1:0,32)
 spring(s,REST,m==='lying'?1:0,32)
 spring(s,STIR,stir,31)
 spring(s,SWELL,swell,w*.75)
 for(let i=0;i<5;i++){
  let r=swell+.024*swim*sin(now*1.94-.54*i)
  if(m==='swallow')r=.72+.32*ease((u-.435-.059*i)/.14)
  if(m==='lampWarn'){
   // One travelling lobe. The last half rib disappears into the cheeks.
   const distance=abs(4-i-5.06*u)
   r=.74+.41*ease(1-distance/1.56)
  }
  if(m==='lying')r=swell+.056*sin(2*PI*u*1.28-.39*i)-.09*(i===2?1:0)
  spring(s,SKIN+i,r,m==='lampWarn'?56:w*.85-i)
 }
 spring(s,LOCK,lock,lock<s.x[LOCK]?20:62)
 for(let i=0;i<2;i++){
  const k=i?RIGHT:LEFT,side=i?-1:1,lag=now*1.34+i*1.6
  curve(s,k,x+.3*swim*sin(lag),wy+.28*swim*sin(lag+.6)+.14*side,wz+.46*swim*cos(lag)-.43*i,
   bx,by+.15*side,bz,w*.67-i)
 }
}
function liquid(s,b,u,now,life){
 const m=b.mode,load=clamp((u-.19)/.81),trem=(.005+.02*load)*sin(u*65),t=u*(b.length||0)
 let p=.055*sin(now*1.35),y=.08*sin(now*1.58),z=0,h=1,d=1,roll=.038*sin(now*1.9),
 fan=.08+.21*sin(now*1.3),flare=.08,top=.18,bend=0,swim=1,w=26,
 x=4.4,wy=-.78,wz=4.86,bx=1.56,by=.91,bz=2.79,
 gather=1,spill=0,stroke=false,press=0,high=0,paint=false,drag=0,tension=0
 switch(m){
 case 'pour':
  gather=ease((u-.608)/.254)
  // Submerge the pale underdrawing at full length. The individual
  // impressions rise independently above this moving frame.
  h=1;d=1;y=-5.78*(1-gather);p=-.115*sin(gather*PI)
  roll=0;swim=gather;fan=-.45*(1-gather);w=24+25*ease(u/.47)
  wy=-.78+1.08*pulse(u,.857,.926,.992);wz+=2.45*pulse(u,.85,.928,.985);break
 case 'paintWarn': case 'paint': case 'boltWarn': case 'bolt':{
  stroke=true;paint=m==='paintWarn'||m==='paint'
  const warn=m==='paintWarn'||m==='boltWarn'
  const each=paint?TUNE.boss.paintEach:TUNE.boss.boltEach
  // The downbeat belongs to the end of the windup. Between releases
  // follow the nearest beat, with a quiet interval around the midpoint.
  const n=warn?0:min(2,Math.floor(t/each+.5))
  const offset=warn?t-b.length:t-n*each
  const span=min(each*.43,paint?.125:.103)
  press=ease((offset+span)/(.72*span))*ease((each*(n===2?.94:.47)-offset)/(each*(n===2?.51:.37)))
  high=n===1?press:0
  tension=warn?(load-.26)*(1-press):0
  if(n===2)drag=ease(offset/max(.001,b.length-2*each))
  swim=.21;w=warn&&press===0?36:s.cut?20+58*ease(s.age/.13):78
  if(paint){
   p=mix(-.34+trem,.056,press)-.055*tension-.066*drag;bend=mix(.25,-.19,press)+.22*drag
   h=.96+.02*press;d=.98;fan=mix(.62,-.52,press)+.29*drag;roll=.065*b.face*(1-press)
   wy=-1.7;wz=1.3;by=.68;bz=2;top=-.32
  }else{
   p=.137+trem-.1*press-.17*high;d=.77+.31*press-.088*tension;z=-.84+1.32*press-.68*tension
   h=1.01-.13*press;fan=-.28+.67*press;bend=.47-.79*press+.11*tension
   wy=1.8;wz=.35;by=-.63;bz=2
  }
  break
 }
 case 'suckWarn':
  p=.15+trem;h=.82-.13*load;d=.97+.104*load;roll=0;fan=-.74;flare=.53;top=-.47;swim=.19
  bend=-.49;wy=1.36+.56*load;wz=7.85+.93*load;by=-1.45;bz=.52;w=34;break
 case 'suck':
  p=.158;h=1+.045*ease(u);d=1;roll=.02*sin(now);fan=.48;flare=.76
  bend=.11+.09*sin(now*2);wy=1.86;wz=8.05;by=-.42;bz=.52;break
 case 'washWarn':
  p=-.55-.116*load+trem;h=1.14+.2*load;d=.85;y=.19+.67*load;fan=.55+.16*load;flare=-.43;bend=-.33
  wy=-4;wz=5.8;by=-.25;bz=2.6+.47*load;swim=.12;w=48;break
 case 'dive':
  p=-.32+1.25*ease((u-.31)/.5);fan=-.62;flare=-.39;top=-.48
  bend=-.39;wy=2.45;wz=-.14;by=2;bz=.65;w=35;break
 case 'under':
  p=-.27;roll=.29;fan=.52;bend=-.21;wy=4.8;wz=3;by=1;break
 case 'rise':
  p=-.85+.92*ease((u-.34)/.66);fan=.63;bend=.44;wy=-4.5;wz=1.2;by=.15;w=34;break
 case 'gulp':
  p=.025;roll=0;h=.97;d=1;z=.17;fan=.63;bend=.34;wy=-1.9;wz=6.9;w=51;break
 case 'hurt':{
  const k=1-ease((u-.13)/.68)
  p=-.4*k;z=-.7*k;roll=-.31*k;fan=-.59*k;h=1-.23*k;d=1-.12*k
  wy+=4*k;wz+=3*k;bend=.46*k;w=38;break
 }
 case 'roar':
  p=-.52*pulse(u,0,.26,.88);fan=.66;flare=.66;bend=.32;wy=-3;wz=6.9;by=.3;break
 case 'fallen':
  spill=ease((u-.09)/.88);d=1+.12*spill;h=1-.92*spill;y=-3.68*spill
  p=.16*(1-spill);fan=-.73;bend=-.31;wy=-.48;wz=2.19;by=.26;bz=.35;swim=1-spill;break
 }
 trunk(s,p,y,z,h,d,roll,fan,flare,top,bend,swim,now,w)
 // Stagger the wash even if a single hit takes several layers.
 spring(s,WATER,clamp(life),8)
 spring(s,BRUSH,m==='pour'?ease((u-.89)/.081):m==='fallen'?1-ease((u-.025)/.42):1,32)
 spring(s,POOL,m==='pour'?1:0,32)
 for(let i=0;i<8;i++){
  const fill=m==='pour'?ease((u-.568-.027*order[i])/.177):1
  spring(s,JOIN+i,fill,54)
  const loss=ease(s.x[WATER]*8+i-7)
  spring(s,SKIN+i,loss*(1-spill),m==='pour'?36:10+i*.57)
  const lag=i===0?s.x[SPINE]:s.x[BEND+i-1]
  spring(s,BEND+i,lag*.9+.043*swim*sin(now*1.7-i*.83),23-i*.75)
 }
 for(let i=0;i<2;i++){
  const k=i?RIGHT:LEFT,lag=now*1.52+i*1.7
  if(stroke&&i===(b.face>0?1:0)){
   const r=press
   if(paint)curve(s,k,4.12-.37*r,4.32-4.91*r-.26*drag-1.41*tension,5.75+.77*r+3.6*r*(1-r)+.84*drag-1.19*tension,.83,1.6-.81*r+.91*tension,-1.02+1.37*r-.95*tension,w*1.28)
   else curve(s,k,4.2-.7*r,2.98-3.77*r+.57*high,5.57+1.22*r,1.54-.22*r,2.45-1.96*r,4.73-4.47*r,w*1.27)
  }else curve(s,k,x+.43*swim*sin(lag),wy+.52*swim*sin(lag+.4)+.47*i,wz+.54*swim*cos(lag)-.68*i,
    bx,by-.43*i,bz,min(w*.68,32)-i)
 }
}
// Preserve each laid axis but carry the normal around the bend, avoiding
// a half turn of the ink shaft as a link points opposite its bind direction.
function transport(s,i){
 const chain=s.chains[i],bind=s.binds[i]
 s.world.copy(chain[0].quaternion)
 s.transport.copy(s.world)
 s.from.copy(bind.axes[0]).applyQuaternion(s.world)
 for(let n=1;n<5;n++){
  const q=chain[n].quaternion
  s.world.multiply(q)
  s.dir.copy(bind.axes[n]).applyQuaternion(s.world)
  s.next.setFromUnitVectors(s.from,s.dir).multiply(s.transport).multiply(bind.turns[n])
  q.copy(s.transport).invert().multiply(s.next)
  s.transport.copy(s.next)
  s.from.copy(s.dir)
 }
}
// The tip turns back on the plank. Fit the last two spans to the floor
// plane in the rolled body frame, leaving the rigid hook at its true length.
function slack(f,s,i,amount){
 const body=f.J.body,side=i?-1:1,chain=s.chains[i],bind=s.binds[i]
 const roll=body.rotation.z,p=f.rig.rotation.x,up=cos(p),rise=s.x[STIR]
 const ax=up*sin(roll)*body.scale.x,ay=up*cos(roll)*body.scale.y,az=-sin(p)*body.scale.z
 const height=2.45+up*body.position.y-sin(p)*body.position.z
 const near=side*s.near,root=chain[0].position
 s.world.identity();s.carried.identity()
 s.lastPoint.copy(root)
 for(let n=0;n<5;n++){
  const link=chain[n],point=s.restPoint
  const x=side*mix(n===0?2.7:n===1?2.82:n===2?2.73:n===3?2.49:2.33,
                   n===0?2.17:n===1?1.31:n===2?.06:n===3?-1.03:-1.37,.5+.5*near)
  const z=(n===0?5.39:n===1?6.06:n===2?6.64:n===3?5.71+.2*near:4.45+.2*near)+near*.53+.48*rise
  const level=n===0?2.31+.27*near:n===1?1.55+.47*near:n===2?.47+.2*near:n===3?.143:.083-.049*ease((amount-.91)/.09)+.49*rise
  const y=(level-height-ax*x-az*z)/ay
  point.set(x,y+2.35*(1-amount),z)
  const dir=s.dir.subVectors(point,s.lastPoint),len=dir.length()
  s.world.multiply(link.quaternion)
  const axis=n<4?bind.axes[n]:s.from.copy(s.hook[i]).normalize()
  s.local.setFromUnitVectors(axis,dir.normalize())
  s.next.copy(s.world).slerp(s.local,amount)
  link.quaternion.copy(s.carried).invert().multiply(s.next)
  s.carried.copy(s.next)
  if(n<4){
   const delta=chain[n+1].position
   delta.setLength(mix(delta.length(),len,amount))
  }
  s.lastPoint.copy(point)
 }
 // Carry the curled ends over the boards until both spans have landed.
 s.local.copy(chain[0].quaternion).invert()
 chain[1].position.add(s.offset.set(0,2.4*amount*(1-amount),0).applyQuaternion(s.local))
}
function lay(f,s,ink,i,lock){
 const x=s.x,k=i?RIGHT:LEFT,side=i?-1:1,to=s.to,bow=s.bow
 to.set(side*x[k],x[k+1],x[k+2])
 bow.set(side*x[k+3],x[k+4],x[k+5])
 if(lock){
  to.lerp(i?s.rr:s.rl,lock)
  bow.lerp(s.target.set(0,i?s.rb.y:s.by,i?s.rb.z:s.bz),lock)
 }
 const c=i?f.R:f.L
 if(ink){
  // Remove excess slack along the chord before it can double a span back.
  const chord=s.dir.subVectors(to,c.root)
  const k=bow.dot(chord)/max(.01,chord.lengthSq())
  if(k>.34)bow.addScaledVector(chord,.34-k)
 }
 c.lay(to,bow)
 // Bow the middle three pivots out around the cheeks. Translate in
 // body space, cancelling the offset before the last link so the
 // original rake contact, including the gold hook, is unchanged.
 if(lock>0){
  const chain=s.chains[i]
  s.world.identity()
  for(let n=0;n<4;n++){
   s.world.multiply(chain[n].quaternion)
   s.local.copy(s.world).invert()
   const dx=n===0?.73:n===1?.37:n===2?-.31:-.79
   chain[n+1].position.add(s.offset.set(side*dx*lock,0,0).applyQuaternion(s.local))
  }
 }
 if(!ink&&x[REST]>0)slack(f,s,i,ease(x[REST]))
 if(ink){
  transport(s,i)
  const brush=i?f.J.whiskerR5:f.J.whiskerL5
  brush.quaternion.multiply(i?s.qr:s.ql)
 }
}
function pose(f,b,now,dt,ink,life,rake){
 const s=f.s.motion||init(f,ink),J=f.J,x=s.x
 const open=clamp(b.open||0)
 J.jaw.rotation.x=1.02*open
 J.pearl.position.copy(f.base.pearl)
 J.pearl.position.y-=(ink?.258:.247)*open
 if(!ink)J.pearl.position.z-=.16*open
 // Hit stop can coincide with a change of mode, face or life. Freeze even
 // the cached targets so that the next live frame continues from here.
 if(dt===0&&s.mode)return x[SWELL]
 const fresh=s.reset=dt>.25||!s.mode
 const yaw=(b.face>0?1:-1)*(PI/2-(ink?.26:.32))
 s.yaw+=(yaw-s.yaw)*(fresh?1:1-exp(-4*dt))
 if(!ink&&(rake||b.mode==='rakeWarn'))sweep(s,b,dt,rake)
 if(fresh||s.mode!==b.mode){
  s.age=0
  s.cut=!fresh&&((b.mode==='paint'&&(s.mode!=='paintWarn'||s.last>.125))||
                  (b.mode==='bolt'&&(s.mode!=='boltWarn'||s.last>.103)))
 }
 const len=max(.00001,b.length||0),elapsed=len-(b.t||0)
 let remain=fresh?0:dt
 do{
  s.h=min(1/720,remain);remain-=s.h
  s.age+=s.h
  const u=clamp((elapsed-remain)/len)
  if(ink)liquid(s,b,u,now-remain,life)
  else lantern(s,b,u,now-remain)
 }while(remain>1e-9)
 const lock=ink?0:clamp(x[LOCK])
 s.mode=b.mode;s.last=b.t;s.near=-s.yaw/(PI/2-(ink?.26:.32))
 if(!ink&&!rake&&b.mode!=='rakeWarn'&&lock<.0001){
  s.rp=x[P];s.rl.set(x[LEFT],x[LEFT+1],x[LEFT+2]);s.rr.set(-x[RIGHT],x[RIGHT+1],x[RIGHT+2])
  s.rb.set(0,-.3,1.6)
 }
 const free=1-lock,body=J.body
 f.root.rotation.set(0,s.yaw,0)
 f.rig.rotation.x=lock?mix(x[P],s.rp,lock):x[P]
 body.position.copy(f.base.body)
 body.position.y+=free*x[Y];body.position.z+=free*x[Z]
 body.rotation.z=free*x[ROLL]
 body.scale.set(1+.22*(x[H]-1)*free,1+(x[H]-1)*free,1+(x[D]-1)*free)
 J.finL.rotation.set(x[FAN],-x[FLARE],.24*x[FAN]+.05)
 J.finR.rotation.set(.89*x[FAN],x[FLARE],-.28*x[FAN]+.06)
 J.finTop.rotation.set(x[TOP],0,x[ROLL]*1.3)
 for(let i=0;i<4;i++)s.tail[i].rotation.set(x[SPINE+i*2],x[SPINE+i*2+1],.36*x[ROLL])
 if(!ink){
  const rest=clamp(x[REST]),fall=rest*(1-.64*x[STIR]),side=s.near
  body.scale.x+=.22*fall
  J.finTop.rotation.z+=side*1.14*fall
  J.tail1.rotation.y+=side*.34*fall
  J.tailFin.rotation.z-=side*.92*fall
  for(let i=0;i<2;i++){
   const j=i?J.finR:J.finL,near=fall*(.5+.5*side*(i?-1:1))
   j.position.copy(i?f.base.finR:f.base.finL)
   j.position.y-=near*.3
   j.scale.y=1-.71*near
   j.rotation.x+=.043*near
   j.rotation.z= mix(j.rotation.z,side*.25,near)
  }
 }
 for(let i=0;i<s.skin.length;i++){
  const j=s.skin[i],k=x[SKIN+i]
  if(ink){
   const a=clamp(k),r=x[BEND+i]
   j.scale.setScalar(max(.0001,a));j.position.copy(s.base[i])
   if(i===2||i===5)j.position.z-=1.5*(1-a)
   else j.position.y+=(i===0||i===4||i===7?1:-1)*1.5*(1-a)
   j.rotation.x=r*(i<5?.45:i===5?.7:.06)
   if(i<5)j.position.y+=r*.91
   const flight=clamp(x[JOIN+i]),apart=(1-flight)*clamp(x[POOL])
   if(apart>0){
    const arc=sin(PI*flight)*clamp(x[POOL])
    const side=i%2?1:-1
    j.position.x+=side*(apart*1.12+arc*1.66)
    j.position.y=mix(j.position.y,-2.36-x[Y]+.26*sin(i*3.71)-(i===5?.2:0),apart)
                 +arc*(1.15+.41*cos(i*4))
    const parent=i===5?4.55:i===6?-3.54:0
    j.position.z=mix(j.position.z,shore[i]+parent,apart)+side*arc*1.16
    j.rotation.x+=side*(apart*.12+arc*.54)
    j.scale.x*=1-.76*apart
    j.scale.y*=1-(i<5?.19:.7)*apart
    j.scale.z*=1-(i%3===0?.73:.89)*apart
   }
  }else{
   const a=min(1.12,max(.72,k))
   j.scale.set(a,a,1);j.rotation.y=x[SPINE+1]*.45
   // The wider outer hoops settle around the small brass pendant.
   j.position.copy(s.base[i])
   // Let the moving pouch hang below the silhouette of the wing.
   j.position.y-=clamp(x[THROAT])*(a-.74)*1.05
   if(i!==2)j.position.y-=clamp(x[REST])*(i===0||i===4?.55:.42)
  }
 }
 if(ink){
  const reach=max(.001,clamp(x[BRUSH]))
  J.whiskerL1.scale.setScalar(reach);J.whiskerR1.scale.setScalar(reach)
 }
 lay(f,s,ink,0,lock);lay(f,s,ink,1,lock)
 return x[SWELL]
}
export function poseLantern(f,b,now,dt,rake){return pose(f,b,now,dt,false,1,rake)}
export function poseInk(f,b,now,dt,life){pose(f,b,now,dt,true,life,null)}
