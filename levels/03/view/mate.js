// Oona, the flute of this level (picked by Arnaud, 27 December 2026; model and motion by Astra). How a musician plays: b counts beats, core/view/band.js calls it for every picture.
// One eight-beat phrase. Keep both wrists and the flute in the chest frame.
export function play(J, b, H) {
  const phase = ((b % 8) + 8) % 8
  const i = phase < 2 ? 0 : phase < 6 ? 1 : 2
  const length = [2, 4, 2][i]
  const left = [2, 6, 8][i] - phase
  const smooth = t => t * t * (3 - 2 * t)
  const breath = left < .48 ? smooth(1 - left / .48) : smooth((left - .48) / (length - .48))
  const blend = smooth(Math.max(0, 1 - left / .32))
  // Half a beat to inhale. Lips, shoulders, hands and flute rise as a unit.
  const rock = H.wave(b, 8, .65)
  const lift = breath - .46
  J.chest.position.y += .031 * lift
  J.chest.position.x += .018 * rock
  J.chest.rotation.x = -.069 * lift
  J.chest.rotation.z = -.117 * lift + .044 * rock
  J.chest.rotation.y = .071 * rock
  const pads = {R3:[0,1,1], R2:[0,1,0], R1:[0,1,0], L2:[0,1,0]}
  for (const [key, notes] of Object.entries(pads)) {
    const open = notes[i] + blend * (notes[(i + 1) % 3] - notes[i])
    J[key].position.y += (key === 'R3' ? .027 : .024) * open
  }
}

export function locked(J, b, H) {
  const breath = H.wave(b, 8)
  J.hips.rotation.x = .05
  J.chest.position.x -= .062
  J.chest.position.y -= .041 - .007 * breath
  J.chest.position.z += .071
  J.chest.rotation.set(.066 - .009 * breath, .135, -.061)
  J.head.rotation.set(.193, -.22, .013)

  // Both grips slide toward the mouthpiece. Match the wrist arcs to the
  // flute through the release, with the elbows folded into the shawl.
  const tuck = (joint, x, y, z, rx, ry, rz) => {
    joint.position.x += x
    joint.position.y += y
    joint.position.z += z
    joint.rotation.set(rx, ry, rz)
  }
  tuck(J.flute, -.01527, -.06637, .10583, .38033, .84275, .49888)
  tuck(J.armL, -.0254, -.05278, .02297, -.29863, .33653, 1.0261)
  tuck(J.foreL, .00653, .00089, -.00044, .09711, .02067, -.90536)
  tuck(J.handL, -.00179, .00234, .00045, .33633, .21454, .73483)
  tuck(J.armR, -.02252, -.04938, .11938, .05002, .24276, .31128)
  tuck(J.foreR, -.00723, .00071, .00737, .68143, .83378, .19569)
  tuck(J.handR, .00138, -.00118, -.00077, -.41787, -.27179, -.16309)
}
