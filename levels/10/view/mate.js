// Madame Soie, the cello of this level (picked by Arnaud, 27 December 2026; model and motion by Astra). How a musician plays: b counts beats, core/view/band.js calls it for every picture.
// Four beats to the tip, four back. The two targets are measured on the instrument.
// Solve in chest-parent space so a lean never breaks contact with the strings.
export function play(J, b, H) {
  const phase = H.bow(b, 8)
  const open = .5 + .5 * phase
  const follow = .5 + .5 * H.wave(b, 8, 2.45)
  const axis = J.bow.position.clone().set(0.96384955,-0.23473578,0.12606805).normalize()
  // The throat lengthens as the chin lifts on the last part of the bow.
  const lift = follow*follow
  J.chest.rotation.set(-.018*open, -.046*open, .008*open)
  J.head.rotation.set(.029 - .132*lift, -.025*follow, .01*follow)
  J.head.position.y += .023*lift
  J.train.rotation.x = .103*lift
  const normal = axis.clone().set(-0.067684408,0.241921896,0.967932135)
  const neck = normal.clone().cross(axis).addScaledVector(normal, -.039/.657)
  const ease = t => t<0 ? 0 : t>1 ? 1 : t*t*(3-2*t)
  const beat = b - 8*Math.floor(b/8)
  const shift = ease((beat-1.6)/1.5) - ease((beat-5.7)/1.45)
  const travel = -.108*shift
  const wave = H.wave(b, 4/3) * (.74 + .26*open)
  // Rotate the hand around the fingerboard. The four pads follow the
  // slight taper and rise of the two middle strings as the hand descends.
  const roll = J.handL.quaternion.clone().setFromAxisAngle(normal, .107*wave)
  const pivot = axis.clone().multiplyScalar(-.097).addScaledVector(normal, .01)
  const wrist = pivot.clone().sub(pivot.applyQuaternion(roll)).addScaledVector(neck,travel + .003*wave)
  for (let i=0; i<4; i++) {
    const pad = J['pad'+i]
    const distance = travel + .003*wave
    pad.position.addScaledVector(neck,distance)
    pad.position.addScaledVector(axis,(i===0 || i===3 ? -1 : 1)*distance*.0085*.41/.657)
    pad.quaternion.setFromAxisAngle(axis, .118*wave)
  }
  // The thumb stays behind the neck as the fingers pass over the heel.
  const brace = travel
  J.brace.position.addScaledVector(neck,brace).addScaledVector(normal,.03*brace)
  function reach(upper, lower, hand, offset) {
    const chest = J.chest.quaternion
    const a = lower.position, c = hand.position, s = upper.position
    const dest = s.clone().add(a).add(c).add(offset)
    dest.sub(s.clone().applyQuaternion(chest))
    const dir = dest.clone()
    const d = dir.length()
    dir.normalize()
    const l = (a.lengthSq() - c.lengthSq() + d*d) / (2*d)
    const side = a.clone().addScaledVector(dir, -a.dot(dir)).normalize()
    const elbow = side.multiplyScalar(Math.sqrt(Math.max(0, a.lengthSq() - l*l))).addScaledVector(dir,l)
    const fore = dest.sub(elbow)
    const qa = upper.quaternion.clone().setFromUnitVectors(a.clone().normalize(), elbow.normalize())
    const qb = lower.quaternion.clone().setFromUnitVectors(c.clone().normalize(), fore.normalize())
    upper.quaternion.copy(chest).invert().multiply(qa)
    lower.quaternion.copy(qa).invert().multiply(qb)
    hand.quaternion.copy(qb).invert()
  }
  reach(J.armR, J.foreR, J.handR, axis.multiplyScalar(-.066 - .215 * phase))
  reach(J.armL, J.foreL, J.handL, wrist)
  J.handL.quaternion.multiply(roll)
}
