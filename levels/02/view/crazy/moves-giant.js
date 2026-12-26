import {Vector3, Quaternion, Euler, Matrix4} from 'three'
const V=(...a)=>new Vector3(...a), Q=(x=0,y=0,z=0,order='YXZ')=>new Quaternion().setFromEuler(new Euler(x,y,z,order))
const rest=new WeakMap()
function reset(J){
  if(!rest.has(J))rest.set(J,Object.values(J).filter(j=>j!==J.hips.parent).map(j=>[j,j.position.clone(),j.quaternion.clone(),j.scale.clone()]))
  for(const [j,p,q,s] of rest.get(J)){j.position.copy(p);j.quaternion.copy(q);j.scale.copy(s)}
}
// Evaluate only the chain below hips. A parent transform supplied by the
// engine (including its map offset) must never leak into road coordinates.
function frame(J,j){
  if(j===J.hips.parent)return new Matrix4().makeTranslation(0,0,-16)
  return frame(J,j.parent).multiply(new Matrix4().compose(j.position,j.quaternion,j.scale))
}
const pos=(J,j,p=V())=>p.applyMatrix4(frame(J,j))
const place=(J,j,p)=>j.position.copy(p).applyMatrix4(frame(J,j.parent).invert())
const ori=(J,j)=>new Quaternion().setFromRotationMatrix(new Matrix4().extractRotation(frame(J,j)))
const aim=(J,j,q)=>j.quaternion.copy(ori(J,j.parent).invert().multiply(q))
const ground=Q(.315,-1.03,-.11)
const floorHead=J=>V(-1.07,1.4,0).sub(J.eye.position.clone().applyQuaternion(ground))
export const TIMES={
  rise:{long:3.2,fist:.55,hook:1.04,crown:1.48,open:2.28,roar:2.62,recover:3.2},
  idle:{long:Infinity,period:5},look:{long:0},
  fist:{long:3.4,hold:.94,windup:1.26,hit:1.46,hot:[1.422,1.6],release:2.36,recover:3.4,min:-13,max:13},
  scythe:{long:3,hold:.9,windup:1.22,hit:1.39,exit:2.05,recover:3},
  high:{long:3.3,hold:1,windup:1.34,hit:1.63,exit:2.29,recover:3.3},
  sheaves:{long:3.7,dig:.56,hold:1.1,windup:1.44,release:[1.65,1.91,2.17,2.43,2.69],recover:3.7},
  chaff:{long:3.56,hold:.74,windup:1,hit:1,exit:2.8,recover:3.56},
  rein:{long:Infinity,jerk:.22,loop:.6,period:1.4},
  pulled:{long:1.5,hold:.42,windup:.7,hit:1.13,recover:1.5},
  down:{long:Infinity,period:3.6},
  up:{long:1.2,release:.24,recover:1.2},hit:{long:.5,hit:.08,recover:.5},
  burst:{long:3.5,rise:.87,split:1,loose:1.36,land:3.22,out:3.5}
}
const {sin,cos,PI,exp,min,max}=Math, TAU=2*PI
const clip=(t,b=1)=>max(0,min(t,b)), mix=(a,b,t)=>a+(b-a)*t
function ease(t,a=0,b=1){const u=clip((t-a)/(b-a));return u*u*(3-2*u)}
const beat=(t,a,b,c,d=b)=>ease(t,a,b)*(1-ease(t,d,c))
const shake=(t,a)=>t<a?0:sin(39*(t-a))*exp(-10*(t-a))*(1-ease(t-a,.28,.42))
const lerp=(a,b,u)=>a.clone().lerp(b,u)
const turn=(a,b,u)=>a.clone().slerp(b,u)
const xyz=p=>({x:p.x,y:p.y,z:p.z})

function facts(J){
  return {reinR:xyz(pos(J,J.reinR)),reinL:xyz(pos(J,J.reinL)),eye:xyz(pos(J,J.eye))}
}
// An unscaled two-link arm. Project the requested elbow direction into the
// plane of its circle. The reported sockets always follow the solved chain.
function arm(J,s,target,pole,q){
  const a=J['arm'+s],f=J['fore'+s],h=J['hand'+s],delta=target.clone().sub(pos(J,a))
  const l=f.position.length(), r=h.position.length(), d=max(r-l+.001,min(l+r-.001,delta.length()))
  const axis=delta.normalize(), along=(l*l-r*r+d*d)/(2*d)
  const out=pole.addScaledVector(axis,-pole.dot(axis))
  if(out.lengthSq()<1e-8)out.crossVectors(axis,V(0,0,1))
  const elbow=out.setLength(Math.sqrt(max(0,l*l-along*along))).addScaledVector(axis,along)
  const down=V(0,-1,0)
  aim(J,a,new Quaternion().setFromUnitVectors(down,elbow.clone().normalize()))
  aim(J,f,new Quaternion().setFromUnitVectors(down,axis.multiplyScalar(d).sub(elbow).normalize()))
  aim(J,h,q)
}
function fingers(J,u){
  for(let i=0;i<3;i++)J['claw'+i].rotation.set((i===1?1.18:-.44)*u,0,(i-1)*1.13*u)
}
const right=()=>V(-13,5.855064,.167035-9), left=()=>V(14.1,5.3,-11)
const grip=()=>Q(-.91,-.44,.74), restBlade=()=>Q(.02,-.31,.59)
const poleR=()=>V(-1,-.38,-.55),poleL=()=>V(1,-.47,-.66)
function hands(J,r=right(),l=left(),rh=Q(),lh=grip(),blade=restBlade(),pr=poleR(),pl=poleL()){
  arm(J,'R',r,pr,rh)
  arm(J,'L',l,pl,lh)
  aim(J,J.scythe,blade)
}
function body(J,t,pitch=0,yaw=0,roll=0,drop=0,spin=t*.44){
  J.hips.position.y+=drop
  J.torso.rotation.set(.103+pitch*.58,yaw*.37,.036+roll*.67)
  J.chest.rotation.set(.073+pitch*.42,yaw*.63,roll*.33)
  J.sails.rotation.z=spin
  J.collarR.rotation.z=.14+roll*.23
  J.collarL.rotation.z=-.22+roll*.23
}
function face(J,t,pitch=0,yaw=0,roll=0,jaw=0,stream=0){
  aim(J,J.neck0,Q(.49+pitch*.67,-.29+yaw*.67,roll*.52))
  for(let i=1;i<4;i++)J['neck'+i].rotation.set(.026*pitch,.061*yaw,roll*.036)
  aim(J,J.head,Q(.82+pitch,-.18+yaw,.34+roll))
  for(const s of [-1,1]){
    aim(J,J[s<0?'hornR':'hornL'],Q(.5+pitch,-.21+yaw,roll-.042))
  }
  J.jaw.rotation.x=.047+jaw
  for(let i=0;i<4;i++){
    aim(J,J['crown'+i],Q(.04+pitch*.66-.087*i+stream*(1+.07*i),yaw-.24,roll-.08))
  }
}
function neutral(J,t=0){
  body(J,t)
  face(J,t)
  hands(J)
}
export function idle(J,t){
  reset(J)
  t=max(0,t)
  const a=TAU*(t%5)/5
  body(J,t,.041*sin(a),.108*sin(a*2),.034*sin(a),-.28*sin(a),a)
  face(J,t,.047*sin(a),.38*sin(a),.053*sin(2*a),.03*sin(a),.05*sin(a))
  hands(J,right(),left().add(V(.52*sin(a*2),.71*sin(a),-.55*sin(a))),Q(),grip(),Q(.02,-.31,.59+.09*sin(a)))
  return facts(J)
}
// Optional base sampler for additive layers, e.g. look(J,x,j=>idle(j,t)).
// Re-sample instead of accumulating offsets on the last rendered frame.
export function look(J,x,base=idle){
  reset(J)
  base(J,0)
  const yaw=Math.atan2(clip(x+14,28)-14-pos(J,J.head).x,10)
  for(let i=0;i<4;i++)J['neck'+i].rotation.y+=yaw*.13
  J.head.rotation.y+=yaw*.43
  return facts(J)
}
export function hit(J,t,base=down){
  reset(J)
  base(J,0)
  t=clip(t,.5)
  const j=beat(t,0,.08,.5)+.28*shake(t,.08)
  J.neck2.rotation.x-=.073*j
  J.head.rotation.x-=.109*j
  J.jaw.rotation.x+=.052*j
  for(let i=0;i<4;i++)J['crown'+i].rotation.x-=.21*beat(t,.02,.13,.5)
  return facts(J)
}
const knuckle=()=>V(0,-5.855064,-.167035)
export function fist(J,t,x=-7){
  reset(J)
  const m=TIMES.fist
  t=clip(t,m.long);x=clip(x+13,26)-13
  const side=(x+13)/26, gather=beat(t,0,.94,3.38,2.47)
  const fall=ease(t,1.26,1.46), drive=beat(t,1.14,1.46,3.12,2.36)
  const recoil=shake(t,1.46), tug=beat(t,2.12,2.36,2.67)
  body(J,t,.16*gather+.4*drive+.063*recoil-.18*tug,(.05+1.57*side)*gather-.31*drive,
    (.21-.7*side)*gather-.12*drive,-1.07*drive-.39*recoil+.52*tug,t*TAU/m.long)
  face(J,t,.36*beat(t,1.31,1.56,3,2.38)-.18*gather,.44*(side-.45)*gather,.16*gather,.25*drive,-.26*drive+.18*recoil)
  // Keep the eye on the inside of a cross-body strike.
  const cross=ease(x,-3,10)*gather
  const swivel=Q(0,-.96*cross)
  aim(J,J.neck0,swivel.multiply(ori(J,J.neck0)))
  const lift=ease(t,.09,.94),out=ease(t,2.36,2.76)
  const overhead=V(x,15.15,-4.93355)
  const wrist=lerp(right(),overhead,lift)
  wrist.x-=3.4*sin(PI*lift)
  wrist.z+=4*sin(PI*lift)
  wrist.lerp(V(x,5.855064,.167035),fall)
  wrist.y+=3.8*out
  wrist.lerp(right(),ease(t,2.64,m.long))
  const brace=beat(t,.18,1,3.4,2.45)
  const pole=lerp(poleR(),V(-1,.18+.6*cross,1.28*side-.22),brace)
  hands(J,wrist,left().add(V(1-10*cross,-1.24,-6-8*cross).multiplyScalar(brace)),Q(-1.03*lift*(1-fall),0,-.12*sin(PI*lift)),grip(),Q(.02,-.31,.59-.66*brace),pole)
  const p=pos(J,J.handR,knuckle())
  return {...xyz(p),hot:t>=m.hot[0]&&t<m.hot[1]}
}
const tip=()=>V(6.7*sin(2.28),6.7*(1-cos(2.28)),0)
// Solve backwards from the last point of the cutting edge. Its plane is
// almost horizontal, the cutting point lower than the hand and ferrule.
function sweep(J,t,high,from){
  reset(J)
  const m=high?TIMES.high:TIMES.scythe
  t=clip(t,m.long)
  const w=ease(t,0,m.hold), cast=ease(t,m.windup,m.hit), run=clip((t-m.hit)/.66)
  const arc=run-.37*sin(TAU*run)/TAU, away=ease(t,m.exit,m.exit+.33),home=ease(t,m.exit+.28,m.long)
  const stretch=w*(1-home), lean=beat(t,m.windup-.12,m.hit,m.long,m.exit)
  const turnback=ease(t,m.windup,m.exit+.18), lash=shake(t,m.exit)
  body(J,t,(high?-.22:.02)*stretch+(high?.54:.49)*lean,
    (.86-1.94*turnback)*stretch,(high?.23:-.32)*stretch+.69*turnback*stretch,-.7*lean,t*TAU/m.long)
  face(J,t,(high?-.14:.27)*stretch,(.6-1.22*ease(t,m.windup+.07,m.exit+.12))*stretch,.13*lash,.12*lean,-.17*lean)
  const x=mix(from,-14,arc), y=(high?2.91:.79)+.14*sin(PI*run)
  // Roll the crescent as it crosses the body. The last tangent must
  // keep pointing forward or the belly of the blade cuts the lane twice.
  const heading=Math.asin((x-4)*.043)
  const attack=Q(high?1.75:1.839,heading,PI/2-1.14+.63*min(0,heading))
  const h=Q(-1.33,0,0)
  const target=V(x,y,0).sub(tip().applyQuaternion(attack)).sub(V(0,-1.54,0).applyQuaternion(h))
  const raised=high?V(15.15,13.55,-21):V(18.9,5.05,-19)
  const held=high?Q(.05,.13,1.37):Q(.21,-.37,.05)
  const wrist=lerp(left(),raised,w).lerp(target,cast)
  wrist.lerp(V(-12,high?11:8,-6),away).lerp(left(),home)
  wrist.z+=6*sin(PI*home)
  const blade=turn(restBlade(),held,w).slerp(attack,cast).slerp(Q(.13,-.21,2.52),away).slerp(restBlade(),home)
  const claw=right().add(V(-1.32,high?.88:1.21,-4).multiplyScalar(stretch))
  hands(J,claw,wrist,Q(),turn(grip(),h,cast*(1-home)),blade,poleR(),V(1,-.47,-.66-1.6*away*(1-home)))
  const p=pos(J,J.scythe,tip())
  return {...xyz(p),hot:t>=m.hit&&t<=m.exit}
}
export function scythe(J,t,from=14){return sweep(J,t,false,typeof from==='number'&&from>0?min(14,from):14)}
export function high(J,t){return sweep(J,t,true,14)}

// Reach behind the shoulder, scoop palm up, overturn and snap the wrist.
// Each bundle leaves a separate socket in the open hand.
function scoop(J,t,road){
  reset(J)
  const dig=ease(t,0,.56), lift=ease(t,.54,1.1), cast=ease(t,road==null?1.44:1.26,1.65)
  const travel=ease(t,1.53,2.81), home=ease(t,2.77,3.7)
  const load=dig*(1-home), across=lift*(1-home)
  const shakeAt=.24*Math.round(clip(road??0,1.2)/.24)
  const pulse=road!=null ? beat(road,shakeAt-.105,shakeAt,shakeAt+.115)
    : TIMES.sheaves.release.reduce((a,r)=>a+beat(t,r-.107,r,r+.152),0)
  body(J,t,.23*across+.08*pulse,(-.97*dig+lift*(1.31+1.12*travel))*(1-home),
    (-.14+.27*lift-.51*travel)*load,-.7*load-.26*pulse,TAU*t/3.7)
  face(J,t,-.16*load+.066*pulse,(-.51+.91*travel)*load,-.18*load,.19*across,-.13*pulse)
  const wrist=right().lerp(V(-15,5.6,-22),dig).lerp(V(-16.9,11.44,-8.7),lift)
    .lerp(V(-10.6+20.4*travel,13.65+.63*sin(PI*travel)-pulse,-1.02),cast).lerp(right(),home)
  wrist.y+=.92*sin(PI*dig)
  const wristQ=turn(Q(),Q(-1.24,0,-.8),dig).slerp(Q(-2.39,.14,-.94),lift)
    .slerp(Q(-.17+.28*pulse,0,.36-.67*travel+.17*pulse),cast).slerp(Q(),home)
  // Keep the release socket on the centreline through the wrist snap.
  const slot=V(road!=null?0:(4*clip((t-1.65)/1.04)-2)*.71,-3.79,1.34)
  wrist.z=mix(wrist.z,-slot.applyQuaternion(wristQ).z,cast*(1-home))
  hands(J,wrist,left().add(V(1,-.8,-3).multiplyScalar(load)),wristQ,grip(),Q(.02,-.31,.59-.45*load),V(-1+.85*load-1.6*cast*(1-home),-.38-1.22*load+1.6*load*(1-lift),-.55-.61*load+1.16*cast*(1-home)))
  fingers(J,(.91*dig-.08*lift+.17*ease(t,1.44,1.63))*(1-home))
}
export function sheaves(J,t){
  const m=TIMES.sheaves
  const drops=m.release.map((r,i)=>{
    scoop(J,r)
    return {t:r,...xyz(pos(J,J.handR,V((i-2)*.71,-3.79,1.34)))}
  })
  scoop(J,clip(t,m.long))
  return {sheaves:drops}
}
export function chaff(J,t,direction=1){
  reset(J)
  t=clip(t,TIMES.chaff.long)
  const inhale=beat(t,0,.74,1.21,1), blow=beat(t,.99,1.22,3.56,2.8)
  const wind=beat(t,0,.85,3.56,2.8), u=direction<0?1-ease(t,1.12,2.66):ease(t,1.12,2.66), pulse=.047*sin(t*19)*blow
  body(J,t,-.32*inhale+.55*blow+pulse,(-.48+.92*u)*wind,.13*inhale-.12*blow,-.79*blow-1.83*inhale,
    -2.54*ease(t,0,1.06)+(TAU+2.54)*ease(t,1,3.56))
  J.sails.rotation.z+=2*TAU*ease(t,1,3.56)
  J.chest.scale.setScalar(1+.095*inhale)
  for(const a of [J.armL,J.armR,J.neck0])a.scale.setScalar(1/J.chest.scale.x)
  face(J,t,-.8*inhale+.38*blow+pulse,(-.84+1.69*u)*wind,-.16*inhale,.63*blow,.9*inhale-.49*blow)
  hands(J,right(),left().add(V(2.4,-2.27,-2.1).multiplyScalar(wind)),Q(),grip(),Q(.15*wind+.02,-.31,.59-.74*wind))
  return {from:xyz(pos(J,J.head,V(-.21,-.78,5.44))),to:{x:28*u-14,y:1,z:0},power:beat(t,1,1.12,2.8,2.66)}
}
export function rise(J,t){
  reset(J)
  t=clip(t,3.2)
  const push=ease(t,.78,2.45), settle=ease(t,2.26,3.2)
  const roar=beat(t,2.3,2.62,3.2,2.77), reach=1-settle
  body(J,t,-.13*(1-push)+.22*beat(t,1.6,2,2.52)-.19*roar,-.21*reach,
    .29*beat(t,0,.59,1.67)-.17*beat(t,1.28,1.79,2.37),-21+5*ease(t,0,.5)+16*push+.7*roar,TAU*ease(t,1.75,3.2))
  // Shoulders and elbows are tucked inside the throat of the mill
  // until the crown is through. Spread them under the planted wrists.
  const tuck=1-ease(t,1.18,1.95)
  J.armR.position.x*=1-.62*tuck
  J.armL.position.x*=1-.57*tuck
  const fan=ease(t,1.72,2.55)
  J.sails.scale.setScalar(.05+.95*fan)
  for(let i=0;i<4;i++)J['spar'+i].rotation.z=(1-fan)*(.6-1.37*i)
  face(J,t,.76*(1-ease(t,1.79,2.41))-.48*roar,-.21*reach,.12*reach,.67*roar,-.37*roar)
  const eye=ease(t,2.28,2.46)
  J.eye.scale.setScalar(.002+.998*eye)
  const r=V(-2,-4,-16).lerp(V(-4.3,5.855064,-9.6),ease(t,0,.55))
  r.y+=2.35*beat(t,.03,.35,.55)+1.87*sin(PI*settle)
  const l=V(3,-3,-12).lerp(V(5.6,2.57,-8.6),ease(t,.51,1.04))
  l.y+=5*beat(t,.51,.84,1.04)+1.24*sin(PI*settle)
  const hook=ease(t,.49,.87)
  const elbowR=V(-1+.74*tuck,-.38+1.36*reach,-.55+.58*reach-1.6*tuck)
  const elbowL=V(1+reach-1.6*tuck,-.47+1.48*reach+.74*beat(t,1.37,1.75,2.44,2),
    -.66-1.45*reach+1.57*beat(t,1.33,1.62,2.38,1.98))
  elbowL.lerp(V(.35,-1.62,-.71),1-hook)
  hands(J,r.lerp(right(),settle),l.lerp(left(),settle),Q(),turn(Q(-1.44),grip(),settle),
    turn(Q(1.748+1.17*(1-hook),-.26,.56),restBlade(),settle),elbowR,elbowL)
  return {eye,roar}
}

// The first pin has a repeating struggle. Start the fall on the same
// strained key at .60 or any whole cycle after it.
function strain(J,t,n){
  const side=n===1?-1:1, wave=TAU*max(0,t-.6)/1.4
  const yank=beat(t,0,.22,.6), pull=ease(t,0,.6)
  const fight=yank*1.36+pull*(.76+.24*sin(wave))
  body(J,t,.24*fight,.48*side*fight,-.32*side*fight,-.56*fight,.24*sin(wave))
  face(J,t,.34*fight,side*.54*fight,-.41*side*fight,.28*fight,.17*yank-.14*pull)
  hands(J)
}
export function rein(J,t,n=1){
  reset(J)
  strain(J,max(0,t),n)
  return facts(J)
}
// Blend the four vertebrae in road coordinates. The skull, ironwork,
// and both horn sockets stay rigid, even while the neck pays out.
function fallen(J,u,d,sway=0,shock=0){
  if(u===0&&d===0){hands(J);return}
  const before=pos(J,J.head)
  const head=turn(ori(J,J.head),ground,d)
  const horns=[turn(ori(J,J.hornR),Q(.586,-.11,-.72),d),turn(ori(J,J.hornL),Q(.32,-.22,-.805),d)]
  const q=(j,x,y,z)=>j.quaternion.slerp(Q(x,y,z,'XYZ'),u)
  q(J.torso,.51+sway+.042*shock,.31,-.27)
  q(J.chest,.54+.036*shock,.29,.145)
  J.hips.position.y=mix(J.hips.position.y,-4-.41*shock,u)
  aim(J,J.sails,turn(ori(J,J.sails),Q(.73+sway,-.69,.44+2*sway),u))
  J.collarR.rotation.z=mix(J.collarR.rotation.z,.25,u)
  J.collarL.rotation.z*=1-u
  const start=pos(J,J.neck0), end=floorHead(J),link=J.neck1.position.clone()
  const positions=[J.neck1,J.neck2,J.neck3,J.head].map(j=>pos(J,j))
  const axes=[J.neck0,J.neck1,J.neck2,J.neck3].map(j=>ori(J,j))
  const lift=before.y-positions[3].y
  for(let i=0;i<4;i++){
    const j=J['neck'+i], k=(i+1)/4
    const target=lerp(start,end,k)
    target.y+=(.66+3*sway)*sin(PI*k)
    target.lerp(positions[i],1-d)
    target.y+=k*(1-d)*(lift+3*d)
    const axis=target.clone().sub(pos(J,j)).normalize()
    const old=link.clone().normalize().applyQuaternion(axes[i])
    const aligned=new Quaternion().setFromUnitVectors(old,axis).multiply(axes[i])
    aim(J,j,aligned.slerp(new Quaternion().setFromUnitVectors(link.clone().normalize(),axis),d))
    place(J,i===3?J.head:J['neck'+(i+1)],target)
  }
  aim(J,J.head,head)
  aim(J,J.hornR,horns[0]);aim(J,J.hornL,horns[1])
  J.jaw.rotation.x*=1-d
  for(let i=0;i<4;i++){
    const j=J['crown'+i]
    q(j,-.565-i*.069+.14*shock,-.46,-.39)
    j.scale.x=1-.12*u
  }
  hands(J,lerp(right(),V(-14.4,1.94,-7.2),u).add(V(0,1.38*sin(PI*u),0)),lerp(left(),V(13.65,2.25,-9.41),u),
    turn(Q(),Q(-1.397,.25),u),turn(grip(),Q(-1.53,.1),u),turn(restBlade(),Q(1.728,-.28,.37),u),
    V(-1,-.38,-.55-.15*u),V(1,-.47+.05*u,-.66-.25*u))
  J.claw0.rotation.z=-.12*u
  J.claw2.rotation.z=.18*u
}
export function pulled(J,t){
  reset(J)
  t=clip(t,1.5)
  strain(J,.6,1)
  const rear=beat(t,0,.42,1.13,.7)
  J.torso.rotation.x-=.37*rear
  J.neck0.rotation.x-=.31*rear
  J.head.rotation.y+=.67*rear
  fallen(J,ease(t,.58,1.06),ease(t,.72,1.13),0,shake(t,1.13)*(1-ease(t,1.33,1.5)))
  return facts(J)
}
export function down(J,t){
  reset(J)
  neutral(J)
  fallen(J,1,1,.022*sin(TAU*(max(0,t)%3.6)/3.6))
  return facts(J)
}
export function up(J,t){
  reset(J)
  t=clip(t,1.2)
  const toss=beat(t,.2,.62,1.2)
  body(J,t,-.26*toss,.28*toss,-.11*toss,.42*toss,0)
  face(J,t,-.56*toss,.31*toss,.27*toss,.58*toss,-.41*toss)
  fallen(J,1-ease(t,.11,1.1),1-ease(t,.24,.68),-.036*beat(t,0,.2,.53))
  return facts(J)
}
export function burst(J,t){
  reset(J)
  const {events,loose,light}=shatter(J,clip(t,3.5)*4/3.5)
  return {...facts(J),loose,light,bursts:events.map(([j,size,k])=>({...xyz(pos(J,j)),size,k}))}
}

// Game clock. All samples below use seconds elapsed from the mode boundary.
// Keep the original free-running samplers above for the workshop reels.
const gameLength={storm:4.6,fistWarn:1.15,fist:.85,scytheWarn:1.25,scythe:1.05,
  rainWarn:1,rain:2.3,breathWarn:1.1,breath:2.1,bowed:6,kneel:4.6,burst:4}
const memory=new WeakMap()
const ball=()=>V(0,-2.82,0)
const mouth=()=>V(-.21,-.78,5.44)
function hammer(J,t,x){
  const s=x>2?1:-1, hoof=s<0
  const coil=ease(t,-1.15,-.47), lift=ease(t,-1.10,-.49)
  const fall=ease(t,-.087,.102),drive=ease(t,-.205,.09)
  const stuck=beat(t,.51,.65,.82), free=ease(t,.65,.9),shock=shake(t,.103)
  const near=clip((7-s*x)/8)
  body(J,t,-.22*coil+.83*drive+.05*shock-.12*stuck,
    -s*((.15+.31*near)*coil+(.28+.37*near)*drive),s*(.19*coil-.42*drive),
    -2.04*coil+1.32*drive-.42*shock+.51*stuck,.6*coil+drive)
  face(J,t,.21*coil-.24*drive-.13*stuck,.45*s*drive-.19*s*coil,-s*.13*coil,.22*drive,-.21*drive+.16*shock)
  const q=turn(hoof?Q():grip(),Q(-1.64,.1*s,.24*s),lift).slerp(Q(),fall)
  const r=lerp(hoof?right():left(),V(13.45*s,16.9,-16.3),lift)
  r.x+=s*4*sin(PI*lift)
  r.lerp(V(x,hoof?5.855064:2.82,hoof?.167035:0),fall)
  r.y+=3.8*free
  r.z+=3.2*sin(PI*fall)+(4*near+3.9)*beat(t,-.17,-.05,.067)
  const other=lerp(hoof?left():right(),V(-18.7*s,7.8,-16.2),coil)
  const fold=turn(restBlade(),Q(-1.83,-.06,.86),lift).slerp(Q(-.92,-.28,.35),fall)
  if(hoof){
    hands(J,r,other,q,grip(),turn(restBlade(),Q(.4,-.17,.25),coil),
      lerp(poleR(),V(-1,.35,-.65),lift).lerp(V(-1,.15,.14),fall))
    fingers(J,.48*beat(t,-1.07,-.57,-.32))
  }else hands(J,other,r,Q(),q,fold,poleR(),lerp(poleL(),V(1,.35,-.65),lift).lerp(V(1,.15,.14),fall))
}

// Solve from the iron point back to the wrist. The convex side trails the
// point in depth, exposing the cloth to the camera all across the road.
function mower(J,t,x){
  const wind=ease(t,-1.25,-.61),cast=ease(t,-.27,0),open=ease(t,-.44,-.02)
  const follow=ease(t,.756,1.048), u=clip(t/.756)
  const twist=ease(t,-.21,.88)
  body(J,t,.22*wind+.15*open, .69*wind-1.11*open-.89*twist,
    -.34*wind+.29*open+.5*twist,-.9*wind+.45*open,.83*wind+2*twist)
  face(J,t,.28*wind-.66*open,.8*wind-.58*open-.85*twist,.14*wind,.17*open,-.24*open)
  const heading=-.32-.8*ease(u,0,.59)
  const cut=Q(-1.76,PI+heading,PI/2-1.14)
  cut.multiply(new Quaternion().setFromAxisAngle(tip().normalize(),-.25))
  const h=Q(-1.24)
  const target=V(x,.59,0).sub(tip().applyQuaternion(cut)).sub(V(0,-1.54,0).applyQuaternion(h))
  const wrist=left().lerp(V(16,3.4,-20),wind).lerp(target,cast).lerp(V(-10,10,-6),follow)
  const blade=turn(restBlade(),Q(-1.34,PI+.87,.45).multiply(new Quaternion().setFromAxisAngle(tip().normalize(),-.58)),wind).slerp(cut,cast).slerp(Q(-.18,2.96,-.27),follow)
  const fist=right().lerp(V(-15,9,-18),wind).lerp(V(-10,11,-23),twist)
  hands(J,fist,wrist,Q(-.81*wind),turn(grip(),h,wind),blade,V(-1,-.38+.86*wind,-.55-.27*wind),V(1,-.47+1.5*wind*(1-cast),-.66-1.3*cast))
}

function waiting(J,t,strike=false){
  const d=strike?ease(t,0,.327):0
  const pause=strike?1:ease(t,0,.89)
  const breath=sin(t*3.1),tug=beat(t,1.62,1.94,2.31)+beat(t,3.68,4.02,4.49)+ease(t,5.34,6)
  const fatigue=strike?1-ease(t,0,.21):tug
  const shock=strike?shake(t,.327):0
  neutral(J)
  fallen(J,(.63+.04*breath-.12*fatigue)*pause*(1-d)+d,
    (.69+.019*breath-.073*fatigue)*pause*(1-d)+d,.016*breath,shock)
  // Slide the last section of plait into the target, keeping the skull rigid.
  const goal=V(-.7,1.4+(3.23+.24*breath+1.05*fatigue)*(1-d),0)
  const shift=goal.sub(pos(J,J.eye)).multiplyScalar(pause)
  for(const j of [J.neck1,J.neck2,J.neck3,J.head])place(J,j,pos(J,j).addScaledVector(shift,.25))
}
// Accumulate the change in smoothstep weight, so moving targets cannot
// flip to the other quaternion arc midway through an interruption.
function snapshot(J,detached){
  const pose=rest.get(J).map(([j])=>[j,j.position.clone(),j.quaternion.clone(),j.scale.clone()])
  if(detached){
    const depth=j=>j===J.hips?0:1+depth(j.parent)
    pose.sort(([a],[b])=>depth(a)-depth(b))
    for(const entry of pose){
      const m=frame(J,entry[0])
      entry.push(V().setFromMatrixPosition(m),V().setFromMatrixScale(m))
    }
  }
  return pose
}
function crossfade(J,last,weight){
  const road=last[0].length>4
  const targets=road&&last.map(([j])=>frame(J,j))
  for(const [i,[j,p,q,s,where,size]] of last.entries()){
    j.quaternion.slerp(q,weight)
    if(!road){
      j.position.lerp(p,weight)
      j.scale.lerp(s,weight)
    }else{
      // The arms, sails and iron move independently once the straw breaks.
      // Parent scales can approach zero. Interpolate in metres, parent first.
      place(J,j,V().setFromMatrixPosition(targets[i]).lerp(where,weight))
      j.scale.setFromMatrixScale(targets[i]).lerp(size,weight)
        .divide(V().setFromMatrixScale(frame(J,j.parent)))
    }
  }
}
function gamePose(J,mode,t,b,x,track,standing){
  let eye=1,events=[],loose=0,light=0
  switch(mode){
    case 'storm': eye=rise(J,t*3.2/4.6).eye;break
    case 'fistWarn':case 'fist':hammer(J,mode==='fist'?t:t-1.15,x);break
    case 'scytheWarn':case 'scythe':mower(J,mode==='scythe'?t:t-1.25,mode==='scythe'?((b.blade??b.x)-b.x)/20:14.6);break
    case 'rainWarn':case 'rain':{
      const a=mode==='rain'?t:t-1
      const k=a<0?1.65*(a+1):a<=1.2?1.65+1.04*a/1.2:2.69+(a-1.2)*1.01/1.1
      scoop(J,k,a)
      break
    }
    case 'breathWarn':case 'breath':{
      const a=mode==='breath'?1+1.8*t/2.1:t/1.1
      chaff(J,a,b.blow)
      break
    }
    case 'bowed':waiting(J,t);break
    case 'kneel':
      if(t<4.1)waiting(J,t,true)
      else{
        up(J,(t-4.1)*2.4)
        place(J,J.head,pos(J,J.head).add(V(.37*(1-ease(t,4.18,4.4)),0,0)))
      }
      break
    case 'burst':({eye,events,loose,light}=shatter(J,t,standing));break
    default:if(track==null)idle(J,t);else look(J,track,j=>idle(j,t))
  }
  return {eye,events,loose,light}
}
export function poseGiant(f,b,stage,dt,time,player){
  const J=f.J,mode=b.mode
  let m=memory.get(f)
  if(m?.hurt!=null&&f.hurt)f.hurt.value=m.hurt
  if(!m||time<m.time){m={};memory.set(f,m)}
  reset(J)
  const elapsed=!m.last && mode==='idle' && b.round===0 ? 0 : clip(dt,1)
  if(mode!==m.mode||b.t>m.left+1e-6){
    const paired=m.mode===mode+'Warn'&&m.left<=elapsed+.02
    m.standing=mode==='burst'&&m.eyeHeight>6
    // A replay can land in the live part of a blow with no warning frame.
    // Never blend the contact point off the rule's collision line.
    const live=mode==='scythe'||mode==='rain'
    m.length=!m.last||paired||live ? 0 : mode==='fist' ? .12
      : mode==='kneel' ? .23 : mode==='idle'||m.detached ? .3 : .27
    m.age=0
    m.mode=mode
    m.u=0
  }
  m.age+=elapsed
  m.time=time
  m.left=b.t
  const length=gameLength[mode], t=length?clip(length-b.t,length):m.age
  const x=clip(((b.aim??b.x)-b.x)/20+14.6,29.2)-14.6
  const track=player?.x==null?null:(player.x-b.x)/20
  const data=gamePose(J,mode,t,b,x,track,m.standing)
  m.eyeHeight=pos(J,J.eye).y
  const u=m.length ? max(ease(m.age,0,m.length),mode==='fist'?ease(t,0,.1):0) : 1
  if(m.last&&u<1)crossfade(J,m.last,(1-u)/(1-m.u))
  m.u=u
  m.detached=mode==='burst'&&t>=1||m.detached&&u<1
  m.last=snapshot(J,m.detached)
  m.hurt=mode==='burst'?f.hurt?.value:null
  if(m.hurt!=null)f.hurt.value=max(m.hurt,data.light)
  f.root.updateMatrixWorld(true)
  const socket=(joint,p)=>xyz(p?p.applyMatrix4(joint.matrixWorld):joint.getWorldPosition(V()))
  const rightHit=x<=2
  f.facts={reinL:socket(J.reinL),reinR:socket(J.reinR),eye:socket(J.eye),eyeOpen:data.eye,
    fist:rightHit?socket(J.handR,knuckle()):socket(J.handL,ball()),blade:socket(J.scythe,tip()),
    mouth:socket(J.head,mouth()),hand:socket(J.handR,V(0,-3.79,1.34)),
    pinL:socket(f.root,V(6.4,0,16)),pinR:socket(f.root,V(-6.4,0,16)),
    loose:data.loose,light:data.light,bursts:data.events.map(([j,size,k])=>({...socket(j),size,k}))}
}

// Break-up is evaluated in road coordinates. Solve the flying pieces back
// into the original hierarchy so a departing parent cannot drag the iron.
function shatter(J,t,standing){
  const events=[],loose=ease(t,1.14,3.83),light=beat(t,.58,1.33,3.35,2.14)
  const open=1-ease(t,3.27,3.98)
  const lift=beat(t,0,.92,3.61,2.28)
  const back=beat(t,.01,.49,1.03)
  body(J,t,-.22*back,0,.09*back,.42*back,0)
  face(J,t,-.56*back,0,-.14*back,.44*back,-.31*back)
  const risen=standing&&t<1.04
  fallen(J,risen?0:1-lift,risen?0:1-beat(t,.22,1.04,3.61,2.26),0,shake(t,3.61))
  // Delayed recoil. The iron is still in the claws when the spars go.
  const part=(j)=>({j,p:pos(J,j),q:ori(J,j)})
  const skull=part(J.head),throat=part(J.neck0)
  const chest=part(J.chest),wheel=part(J.sails)
  const members=['L','R'].map(s=>['collar','arm','fore','hand'].map(k=>part(J[k+s])))
  function set(j,p,q,r=1){
    place(J,j,p)
    aim(J,j,q)
    const a=frame(J,j.parent).elements
    j.scale.setScalar(r/Math.hypot(a[0],a[1],a[2]))
  }
  function fly(o,start,dx,dy,dz,spin,size){
    const a=clip((t-start)/1.44),u=a*(1.9-.9*a)
    const p=o.p.add(V(dx*u,dy*4*a*(1-a)-13*a*a,dz*u))
    const q=Q(spin*a*.66,a*2.7,spin*a).multiply(o.q)
    set(o.j,p,q,1-.97*ease(a,.54,.97))
    const k=beat(t,start-.08,start+.09,start+.58)
    if(k>0)events.push([o.j,size,k])
  }
  const sink=ease(t,2.05,3.56)
  J.hips.position.y-=10*sink
  J.torso.rotation.z+=.45*sink
  if(t>2.05){
    fly(chest,2.05,3,3,-23,-2.8,8)
    const remnant=1-.93*ease(t,2.7,3.88)
    set(J.neck0,lerp(skull.p,throat.p,remnant),throat.q,remnant)
    set(J.head,skull.p,skull.q)
  }
  const tear=ease(t,1.02,2.68)
  set(J.sails,wheel.p.clone().add(V(-7*tear,6*sin(PI*tear)-17*tear*tear,-30*tear)),
    Q(tear*3.4,0,tear*5).multiply(wheel.q),1-.91*ease(tear,.66,1))
  for(let i=0;i<4;i++){
    const a=i*PI/2+.24
    fly({j:J['spar'+i],p:wheel.p.clone(),q:wheel.q},1.04+i*.041,
      24*cos(a)+6*sin(a),6+4*sin(a),-20-i*2,(i%2?-1:1)*(4+i*.52),3)
  }
  // One hard contact followed by one much smaller bounce. The lateral
  // velocity stops at contact, keeping the blade planted during the bounce.
  function drop(a,b,from,to,height,rebound){
    const u=clip((t-a)/(b-a)),bounce=clip((t-b)/.255)
    const p=lerp(from,to,1-(1-u)**2)
    p.y=mix(from.y,to.y,u*u)+height*4*u*(1-u)+rebound*4*bounce*(1-bounce)
    return p
  }
  for(const [i,[collar,upper,lower,hand]] of members.entries()){
    const s=i?-1:1
    fly(collar,1.72+.14*i,19*s,6,-23,6*s,4)
    fly(upper,1.87+.09*i,15*s,5,-27,-4*s,5)
    fly(lower,1.24+.12*i,6*s,1.9,-16,-4.4*s,4)
    if(t<.94)continue
    const start=1.24+.12*i, land=start+.61,u=ease(t,start,land), kick=shake(t,land)
    const p=drop(start,land,hand.p,V(14*s,i?2.13:2.12,i?-7:-9.8),i?2.65:1.04,.59)
    const q=turn(hand.q,i?Q(-1.54,.35,.15):Q(-1.56,.14),u)
    set(hand.j,p,q.premultiply(Q(.084*kick,0,.071*kick)))
    if(!i){
      aim(J,J.scythe,turn(restBlade(),Q(1.75,-.4,.51),u).premultiply(Q(.082*kick)))
    }else{
      const spread=ease(t,.94,1.37)
      fingers(J,spread)
      for(let k=0;k<3;k++){
        const j=J['claw'+k],s=k-1,start=1.38+k*.045,land=start+.83
        if(t<=start)continue
        const dropQ=turn(Q(),Q(-1.54,.35,.15),ease(start,1.36,1.97))
        const base=drop(1.36,1.97,right(),V(-14,2.13,-7),2.65,.59)
          .add(V(s*1.28,-1.56,0).applyQuaternion(dropQ))
        const dest=V(-11+s*3.4,1.065,-4.4+1.6*s)
        const u=ease(t,start,land),q=dropQ.multiply(Q((k===1?1.18:-.44),0,s*1.13,"XYZ"))
        const p=drop(start,land,base,dest,2.8+k*.45,.45)
        set(j,p,turn(q,Q(-1.57,.65*s,.13*s),u).multiply(Q(0,TAU*u,0)))
      }
    }
  }
  for(let i=0;i<4;i++){
    const j=J['crown'+i]
    j.scale.multiplyScalar(1-.998*ease(t,3.09+i*.105,4))
    j.rotation.x+=.22*sin(t*12+i)*loose
  }
  J.eye.scale.setScalar((1+.26*light)*max(.002,open))
  return {events,loose,light,eye:open}
}

export function resetGiant(f){ memory.delete(f); reset(f.J) }
