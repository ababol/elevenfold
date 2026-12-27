// Old Ivo, the hand drums of this level (picked by Arnaud, 27 December 2026; model and motion by Astra). How a musician plays: b counts beats, core/view/band.js calls it for every picture.
// The elbow follows its original bend plane. The target is relative to
// the built wrist, in the drum's coordinates, even as the chest sways.
function reach(J, side, dx, dy, dz, pitch, yaw, carried = false) {
  const arm = J['arm'+side], fore = J['fore'+side], hand = J['hand'+side]
  const u = fore.position, v = hand.position, a = u.length(), b = v.length()
  const back = J.chest.quaternion.clone().identity()
  if (!carried) back.copy(J.chest.quaternion).invert()
  const to = arm.position.clone().add(u).add(v)
  to.x += dx
  to.y += dy
  to.z += dz
  to.applyQuaternion(back).sub(arm.position)
  const d = Math.min(a + b - 1e-6, to.length())
  const axis = to.normalize(), along = (a*a - b*b + d*d)/(2*d)
  const elbow = u.clone().addScaledVector(axis, -u.dot(axis)).normalize()
    .multiplyScalar(Math.sqrt(Math.max(0, a*a - along*along))).addScaledVector(axis, along)
  const lower = axis.multiplyScalar(d).sub(elbow).normalize()
  arm.quaternion.setFromUnitVectors(u.clone().normalize(), elbow.normalize())
  const bend = fore.quaternion.setFromUnitVectors(v.clone().normalize(), lower)
  hand.rotation.set(pitch, yaw, 0)
  hand.quaternion.premultiply(back).premultiply(bend.clone().invert())
  bend.premultiply(arm.quaternion.clone().invert())
}

export function play(J,b,H) {
  J.chest.rotation.z = .075*H.wave(b,4,-.23)
  J.head.rotation.y = -.061*H.wave(b,4,-.1)
  // Cross the step between the short and middle shells in a high arc.
  const across = .5+.5*H.wave(b,2,-.5)
  const arc = Math.sin(Math.PI*b)**2
  const tip = Math.sin(Math.PI*(b-.5))**2
  reach(J,'R',.228*across,.099*across+.125*arc,.122*across,-.20*arc,.21*across)
  reach(J,'L',.015*tip,.031*tip,-.01*tip,-.16*tip,0)
  for (let i=0; i<4; i++) J['tapL'+i].rotation.x = -.28*tip*(1-.12*i)
}
