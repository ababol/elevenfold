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

export function locked(J,b,H) {
  const breath = H.wave(b,8)
  J.chest.position.y -= .104 - .006*breath
  J.chest.rotation.set(.24 - .016*breath, .09, -.06)
  J.head.position.x += .018
  J.head.rotation.set(.062, .45, -.245)

  // Brace against the middle and tall skins. Let the coat rise with the
  // breath while the load-bearing arms stay in the drums' frame.
  const back = J.chest.quaternion.clone().invert()
  J.armR.position.set(-.219719, .135671 - .006*breath, .167483).applyQuaternion(back)
  J.armL.position.set(.133937, .204578 - .006*breath, .016378).applyQuaternion(back)

  // Roll the right elbow in so the fingers clear the step to the low drum
  // even when release starts on a tap.
  J.armR.rotation.set(.465434, .737878, -1.112593, 'YXZ')
  J.armR.quaternion.premultiply(back)
  J.foreR.rotation.set(-.709961, -.466122, .772774, 'YXZ')
  J.handR.rotation.set(.686629, -.897694, .590132)
  J.armL.rotation.set(-.301647, .020122, .213616, 'YXZ')
  J.armL.quaternion.premultiply(back)
  J.foreL.rotation.set(.145136, -.129711, .570886, 'YXZ')
  J.handL.rotation.set(.000208, .089922, -.801856)
  // Uncurl the index fingers and settle the outer fingers on the hide.
  const right = [-.044, -.025, .009, .052], left = [-.046, -.01, .039, .094]
  for (let i=0; i<4; i++) {
    J['tapR'+i].rotation.x = right[i]
    J['tapL'+i].rotation.x = left[i]
  }
}
