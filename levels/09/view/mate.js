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
