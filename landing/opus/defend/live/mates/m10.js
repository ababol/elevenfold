// Clavis, the celesta of this level (picked by Arnaud, 27 December 2026; model and motion by Astra). How a musician plays: b counts beats, core/view/band.js calls it for every picture.
// All axes are in the rest frame of the GLB. The keybed runs along X
// before the 102 degree turn toward the listener.
const angle = 102 * Math.PI / 180
const cs = Math.cos(angle), sn = Math.sin(angle)

// White-key steps from the resting hand. Alternate index and middle.
const steps = [0,-2,-1,-3]
// Pad displacement at the front of the white keys and higher up the sharps.
const depression = {R: [.00506,.00472], L: [.00254,.00212]}
const pulse = (x, width) => Math.cos(Math.min(1,Math.abs(x)/width)*Math.PI/2)**2

// Solve the elbow in chest space so the hand still lands on its key
// when the shoulders move. Keep the forearm following the wrist.
function reach(J,side,travel,lift,rise,along) {
  const arm=J['arm'+side], fore=J['fore'+side], hand=J['hand'+side]
  const shoulder=arm.position, upper=fore.position, lower=hand.position
  const to=shoulder.clone().add(upper).add(lower).addScaledVector(along,travel)
  to.y+=lift-rise
  to.applyQuaternion(J.chest.quaternion.clone().invert()).sub(shoulder)
  const d=to.length(), axis=to.clone().normalize()
  const a=(upper.lengthSq()-lower.lengthSq()+d*d)/(2*d)
  const pole=upper.clone()
  if(side==='R') pole.addScaledVector(along,-.55*Math.max(0,lift))
  pole.addScaledVector(axis,-pole.dot(axis)).normalize()
  const e=pole.multiplyScalar(Math.sqrt(Math.max(0,upper.lengthSq()-a*a))).addScaledVector(axis,a)
  arm.quaternion.setFromUnitVectors(upper.clone().normalize(),e.clone().normalize())
  const lowerTurn=fore.quaternion.clone().setFromUnitVectors(lower.clone().normalize(),to.sub(e).normalize())
  fore.quaternion.copy(arm.quaternion).invert().multiply(lowerTurn)
  hand.quaternion.copy(J.chest.quaternion).multiply(lowerTurn).invert()
}

export function play(J,b,H) {
  const along=J.chest.position.clone().set(cs,0,-sn)
  const forward=along.clone().set(sn,0,cs)
  const rise=0
  J.head.rotation.z=.17*H.wave(b,4,.54)
  J.head.rotation.x=.095*H.wave(b,4,.09)

  for(const side of ['R','L']) {
    const right=side==='R', period=right ? .5:2, n=right?4:2
    const t=b/period, beat=Math.round(t), phase=t-beat, f=t-Math.floor(t)
    const note=((beat%n)+n)%n, from=((Math.floor(t)%n)+n)%n
    const strike=pulse(phase*period,.122)
    const glide=.5-.5*Math.cos(Math.PI*f)
    const travel=right ? .036*((1-glide)*steps[from]+glide*steps[(from+1)%4]):0
    const arc=right ? Math.sin(Math.PI*f)**2 : Math.sin(Math.PI*f**1.36)**2
    const lift=(right ? .083 : .081)*arc
    reach(J,side,travel,lift-depression[side][note%2]*strike,rise,along)
    for(let i=0;i<2;i++){
      const other=.5-.5*Math.cos(Math.PI*(t-i))
      J['digit'+side+i].quaternion.setFromAxisAngle(along,-(right ? .28 : .13)*other)
    }
    for(let i=0;i<n;i++){
      const id=side+i
      const down=i===note?strike:0
      J['key'+id].quaternion.setFromAxisAngle(along,-(right ? .035 : .05)*down)
      const hammer=J['felt'+id]
      hammer.position.y+=.078*down
      hammer.position.addScaledVector(forward,.019*down)
    }
  }
}

export function locked(J,b,H) {
  // A tooth catches twice, then gives way over the rest of eight beats.
  const t = b/8 - Math.floor(b/8)
  const ramp = (a,z) => {
    const u = Math.max(0, Math.min(1, (t-a)/(z-a)))
    return u*u*(3-2*u)
  }
  const catchUp = .003*ramp(.04,.062) + .004*ramp(.15,.17) - .007*ramp(.2,1)
  const along = J.chest.position.clone().set(cs,0,-sn)
  const forward = along.clone().set(sn,0,cs)
  const drop = -.051 + catchUp
  J.chest.position.y += drop
  J.chest.quaternion.setFromAxisAngle(along,.26)
  J.chest.rotateOnAxis(forward,.205)
  J.head.position.y -= .044
  J.head.quaternion.copy(J.chest.quaternion).invert()
  J.head.rotateY(-.33)
  J.head.rotateX(.21)
  J.head.rotateZ(-.46)

  // Settle the hands on the unpressed keys. Solve the elbows from
  // the sagged shoulders while keeping both wrists still.
  for (const side of ['R','L']) {
    const right = side==='R'
    const arm = J['arm'+side], fore = J['fore'+side], hand = J['hand'+side]
    const upper = fore.position, lower = hand.position
    const to = arm.position.clone().add(upper).add(lower)
    // Draw the far wrist off the sharps and fan the two hands inward.
    to.addScaledVector(along, right ? -.14 : .107)
    to.addScaledVector(forward, right ? -.021 : -.133)
    to.y += (right ? -.07065 : -.1195) - drop
    to.applyQuaternion(J.chest.quaternion.clone().invert()).sub(arm.position)
    const d = to.length(), axis = to.clone().normalize()
    const a = (upper.lengthSq()-lower.lengthSq()+d*d)/(2*d)
    const pole = upper.clone()
    pole.addScaledVector(axis,-pole.dot(axis)).normalize()
    pole.applyAxisAngle(axis, right ? .54 : .214)
    const elbow = pole.multiplyScalar(Math.sqrt(Math.max(0,upper.lengthSq()-a*a))).addScaledVector(axis,a)
    arm.quaternion.setFromUnitVectors(upper.clone().normalize(),elbow.clone().normalize())
    const turn = fore.quaternion.clone().setFromUnitVectors(lower.clone().normalize(),to.sub(elbow).normalize())
    fore.quaternion.copy(arm.quaternion).invert().multiply(turn)
    hand.quaternion.copy(J.chest.quaternion).multiply(turn).invert()
    hand.rotateY(right ? .27 : -.274)
    hand.rotateOnAxis(along, right ? -.446 : -.383)
    hand.rotateOnAxis(forward, right ? .017 : -.084)
    for (const i of [0,1]) J['digit'+side+i].quaternion.setFromAxisAngle(along, right ? -.255 : -.004)
  }
}

export const STEP = 1.5

export function walk(J, b, H) {
  const phase=b-Math.floor(b), a=2*Math.PI*phase
  const {sin,cos,hypot,atan2,acos}=Math
  const V=(x,y,z)=>J.base.position.clone().set(x,y,z)
  const Y=V(0,1,0), frame=J.base.quaternion.clone().setFromAxisAngle(Y,angle)
  const back=frame.clone().invert()
  // Solve in the original keyboard axes, then return to the exported rig.
  const bones=Object.values(J)
  for(const j of bones) j.position.applyQuaternion(back)
  const rise=.792-.022*cos(2*a-2.04)
  J.pot.scale.setScalar(.001)
  J.pot.position.z-=.34
  J.hips.position.set(0,rise,0)
  J.chest.rotation.set(-.05236,.27925,0,'XYZ')
  J.head.rotation.set(-.14,1.42,-.084,'ZXY')
  J.head.position.z+=.022
  J.cape.rotation.set(.76+.082*cos(a-.76),.12,.02*sin(a-.75))

  // Flat stance and a rounded return, with matching velocities at lift-off.
  function arc(t,d,x,y,u,v) {
    const s=t/d
    return x+(y-x)*s*s*(3-2*s)+d*s*(1-s)*(u*(1-s)-v*s)
  }
  for(const k of ['L','R']) {
    const q=k==='L'?1:-1, t=q>0?phase:(phase+.5)%1
    const z=t<.37?.24-STEP*t
      : t<.49?arc(t-.37,.12,.24-.37*STEP,-.402,-STEP,0)
      : t<.84?arc(t-.49,.35,-.402,.412,0,0)
      : t<.95?arc(t-.84,.11,.412,.315,0,-STEP):STEP*(1-t)+.24
    const s=Math.max(0,(t-.32)/.68)
    const height=.228*sin(Math.PI*s)**2*(1+.35*sin(2*Math.PI*s))
    const y=.117+height
    const foot=J['foot'+k], leg=J['leg'+k], shin=J['shin'+k]
    foot.position.set(.101*q,y,z)
    const dy=rise-y, d=hypot(dy,z)
    const u=.377,v=.394
    const thigh=atan2(z,dy)+acos(Math.min(1,(d*d+u*u-v*v)/(2*d*u)))
    const ky=-u*cos(thigh), kz=u*sin(thigh)
    leg.position.set(q*.101,0,0)
    // The exported long axis of the seated thigh is almost world X.
    // Align its scaled centerline exactly with the pin in the kneecap.
    const span=.297+.024*q
    leg.scale.set(.36/span,.93,.97)
    const axis=V(0,-.04,span).applyQuaternion(frame).multiply(leg.scale).applyQuaternion(back)
    leg.rotation.x=atan2(axis.z,-axis.y)-thigh
    leg.quaternion.multiply(frame.clone().setFromAxisAngle(Y,-atan2(axis.x,axis.z)))
    shin.position.set(q*.101,ky,kz)
    shin.rotation.x=atan2(kz-z,dy+ky)-atan2(.043-.004*q,.384)
  }

  // Counter-rotate the two lift pivots so the case stays level.
  const floor=1.893+.003*cos(2*a-.35)
  const axis=V(cos(0.015),0,-sin(0.015))
  J.raiseCase.quaternion.setFromAxisAngle(axis,-2.9)
  J.turnCase.quaternion.copy(J.raiseCase.quaternion).invert()
  J.turnCase.position.set(sin(.015)*.19,.96,cos(.015)*.19)
  J.raiseCase.position.set(0,floor,-.05).sub(J.turnCase.position.clone().applyQuaternion(J.raiseCase.quaternion))
  J.celesta.rotation.y=Math.PI-.0001
  J.lamp.rotation.x=-.14*cos(a-.55)

  // Each ceramic sleeve telescopes along the line between its pins.
  for(const k of ['L','R']) {
    const q=k==='L'?1:-1, arm=J['arm'+k], fore=J['fore'+k], hand=J['hand'+k]
    const shoulder=V(q*.196,.324,.008)
    const elbow=V(q*.35,.713,-.109)
    // The left palm is deeper than the right. Match both to the same rail.
    const wrist=V(q*.313,floor+(q>0?.02354:.03261)-rise,-.109)
    const chestInv=J.chest.quaternion.clone().invert()
    arm.position.copy(shoulder).sub(J.chest.position).applyQuaternion(chestInv)
    function extend(pin,sleeve,dir) {
      const length=pin.position.length(), axis=pin.position.clone().normalize()
      sleeve.position.copy(axis).multiplyScalar(dir.length()-length)
      pin.position.add(sleeve.position)
      return frame.clone().setFromUnitVectors(axis,dir.normalize())
    }
    const upper=extend(fore,q>0?J.upperL:J.tool,elbow.clone().sub(shoulder))
    const lower=extend(hand,J['lower'+k],wrist.sub(elbow))
    if(q<0) lower.multiply(frame.clone().setFromAxisAngle(hand.position.clone().normalize(),-.84))
    arm.quaternion.copy(chestInv).multiply(upper)
    fore.quaternion.copy(upper).invert().multiply(lower)
    hand.quaternion.copy(lower).invert()
    hand.rotateZ(q*3.13).rotateX(k==='L'?-.60:-.37)
    for(const i of [0,1]) J['digit'+k+i].rotation.x=-.34
    // Split the lift between the two pins to draw the wrist off the keys
    // before rolling the palm under the plinth.
    function aim(j,x,y,z) {
      const r=j===arm?(q>0?J.held:J.upperR):J['liftfore'+k]
      r.quaternion.copy(j.quaternion)
      j.rotation.set(x,y,z,"XYZ")
      r.quaternion.premultiply(j.quaternion.clone().invert())
    }
    if(q>0){
      aim(arm,-0.830592,2.870287,1.252336)
      aim(fore,-1.735265,-1.109384,0.976976)
    }else{
      aim(arm,-0.677065,0.704301,-2.367609)
      aim(fore,1.352964,-1.3095,-0.767766)
    }
  }
  for(const j of bones) {
    j.position.applyQuaternion(frame)
    j.quaternion.premultiply(frame).multiply(back)
  }
  J.base.quaternion.copy(back)
}
