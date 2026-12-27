// Hanae, the koto of this level (picked by Arnaud, 27 December 2026; model and motion by Astra). How a musician plays: b counts beats, core/view/band.js calls it for every picture.
// 90 BPM. Only the picked finger breaks contact on the short notes.
export function play(J, b, H) {
  const phase = ((b % 8) + 8) % 8
  const age = note => (phase + 8 - note) % 8
  const smooth = x => (x = Math.min(1, Math.max(0, x)), x*x*(3-2*x))
  const hang = (at, gap, delay=0) => {
    const t = age(at + delay)
    return smooth(t / .94) * smooth((gap - t) / .46)
  }
  const phrase = delay => hang(0, 3, delay) + hang(3+2/3, 7/3, delay) + hang(6, 2, delay)
  const lift = phrase(0)
  const answer = phrase(1)
  const drift = H.wave(b, 8, .15)
  const vib = (.011 + .0021*H.wave(b, .25)) * (hang(.07,2.52) + hang(3.72,1.98) + hang(6.07,1.75))
  J.bend.position.y -= vib
  J.chest.rotation.set(-.062 * answer, .025 * drift, .065 * answer)
  J.head.rotation.set(-.105 * answer, .055 * drift, -.046 * answer)
  J.sway_waveR.rotation.z = -.04 * drift
  J.sway_waveL.rotation.z = -.032 * drift
  for (const [pick, notes, dir] of [[J.pick4,[0,3],1],[J.pick0,[3+1/3,6],-1],[J.pick1,[3+2/3],-1]]) {
    let stroke = 0
    for (const note of notes) {
      const t = age(note)
      stroke += smooth(t/.108) * smooth((.325-t)/.217)
    }
    pick.position.y += .017 * stroke
    pick.position.z += dir * .012 * stroke
    pick.rotation.x = dir * .31 * stroke
  }
  // Recover elbow position from shoulder, wrist and both original bone lengths.
  // Counter-rotate each joint so the sway does not drag the hands off the strings.
  for (const k of ['L','R']) {
    const arm = J['arm'+k], fore = J['fore'+k], hand = J['hand'+k]
    const shoulder = J.hips.position.clone().add(J.chest.position)
    const wrist = shoulder.clone().add(arm.position).add(fore.position).add(hand.position)
    shoulder.add(arm.position.clone().applyQuaternion(J.chest.quaternion))
    const roll = hand.quaternion.clone().identity()
    if (k === 'R') {
      roll.setFromAxisAngle(wrist.clone().set(1,0,0), -.12 * lift)
      wrist.y += .107 * lift
      wrist.x -= .017 * lift
      wrist.z -= .028 * lift
    } else wrist.y -= vib
    const line = wrist.sub(shoulder)
    const d = line.length(), a = fore.position.length(), c = hand.position.length()
    const axis = line.clone().normalize()
    const mid = (a*a + d*d - c*c) / (2*d)
    const pole = fore.position.clone()
    if (k === 'R') pole.y += .024 * lift
    pole.addScaledVector(axis, -pole.dot(axis)).normalize()
    const upper = pole.multiplyScalar(Math.sqrt(Math.max(0, a*a-mid*mid))).addScaledVector(axis, mid)
    const lower = line.sub(upper)
    const q1 = roll.clone().setFromUnitVectors(fore.position.clone().normalize(), upper.normalize())
    const q2 = roll.clone().setFromUnitVectors(hand.position.clone().normalize(), lower.normalize())
    arm.quaternion.copy(J.chest.quaternion).invert().multiply(q1)
    fore.quaternion.copy(q1).invert().multiply(q2)
    hand.quaternion.copy(q2).invert().multiply(roll)
  }
}

export function locked(J, b, H) {
  const breath = H.wave(b, 8)
  J.chest.position.y -= .032 - .0015 * breath
  J.chest.rotation.set(.595 - .005 * breath, -.035, .018)
  J.head.rotation.set(-.413, .052, .281)
  J.bend.position.y = 0

  // Keep the palms down on the short stretch of strings behind the bridges.
  // The thumb pick sits higher on the crown of the soundboard.
  J.pick4.position.y += .014
  J.pick0.position.y -= .004
  J.pick1.position.y -= .010
  const root = J.hips.position.clone().add(J.chest.position)
  for (const k of ['L', 'R']) {
    const arm = J['arm'+k], fore = J['fore'+k], hand = J['hand'+k]
    const left = k === 'L', side = left ? 1 : -1
    arm.position.x -= side * .016
    arm.position.y -= .012
    arm.position.z += .012
    const shoulder = arm.position.clone().applyQuaternion(J.chest.quaternion).add(root)
    const wrist = left ? root.clone().set(.125, .2765, .071) : root.clone().set(-.195, .282, .119)
    const palm = hand.quaternion.clone().setFromEuler(hand.rotation.clone().set(
      left ? -.335 : -.31, left ? -.57 : .27, left ? -.12 : .078, 'YXZ'
    ))

    // Solve back from the still hands so only the shoulders rise with the breath.
    const line = wrist.sub(shoulder)
    const d = line.length(), a = fore.position.length(), c = hand.position.length()
    const axis = line.clone().normalize()
    const mid = (a*a + d*d - c*c) / (2*d)
    const spin = left ? .705 : -.685
    const pole = axis.clone().set(left ? .738 : -.566, -.12, left ? -.573 : -.777)
    pole.addScaledVector(axis, -pole.dot(axis)).normalize()
    const upper = pole.multiplyScalar(Math.sqrt(Math.max(0, a*a-mid*mid))).addScaledVector(axis, mid)
    const lower = line.sub(upper)
    const q1 = palm.clone().setFromUnitVectors(fore.position.clone().normalize(), upper.normalize())
    const q2 = palm.clone().setFromUnitVectors(hand.position.clone().normalize(), lower.normalize())
    // A little forearm twist keeps the fingers clear on the way back to play.
    q2.premultiply(palm.clone().setFromAxisAngle(lower, spin))
    arm.quaternion.copy(J.chest.quaternion).invert().multiply(q1)
    fore.quaternion.copy(q1).invert().multiply(q2)
    hand.quaternion.copy(q2).invert().multiply(palm)
  }
}
