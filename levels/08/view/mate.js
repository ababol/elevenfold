// Lorn, the double bass of this level (picked by Arnaud, 27 December 2026; model and motion by Astra). How a musician plays: b counts beats, core/view/band.js calls it for every picture.
// The hip and the spike share a pivot. Only the legs blend back to the floor.
export function play(J, b, H) {
  const phase = H.wave(b, 8)
  const angle = 5 * Math.PI / 180 * phase
  const p = J.hips.position, pivot = J.spike.position
  const dx = p.x - pivot.x, dy = p.y - pivot.y
  const c = Math.cos(angle), s = Math.sin(angle)
  p.x = pivot.x + c * dx - s * dy
  p.y = pivot.y + s * dx + c * dy
  J.hips.rotation.z = J.spike.rotation.z = angle
  
  const ease = x => {
    const u = Math.max(0, Math.min(1, x))
    return u * u * (3 - 2 * u)
  }
  // Alternate two stopping positions, gliding along the string every eight beats.
  const bar = Math.floor((b + .75) / 8)
  const change = ease((b + .75 - 8 * bar) / .64)
  const shift = .052 * (bar % 2 ? change : 1 - change)
  J.handL.position.x += shift * 0.007048
  J.handL.position.y += shift * 0.984803
  J.handL.position.z += shift * -0.191055

  function stroke(t, finger, string, strength) {
    // Catch and draw the string, let go on the beat, then bring the hand back.
    const draw = ease((t + .34) / .34)
    const release = ease(t / .245) * (1 - ease((t - .40) / .57))
    const pull = draw * (1 - ease(t / .26))
    const ring = t > 0 ? Math.sin(55 * t) * Math.exp(-10 * t) : 0
    const displacement = strength * (-.022 * draw * (1 - ease(t / .055)) + .005 * ring)
    string.position.x += displacement
    string.position.z -= .04 * displacement
    finger.position.x -= strength * (.012 * pull + .006 * release)
    finger.position.z += strength * (.00048 * pull + .003 * release)
    // The elbow follows the release. The wrist displacement is relative to it.
    const sweep = strength * release
    J.foreR.position.x -= .048 * sweep
    J.foreR.position.y -= .028 * sweep
    J.foreR.position.z += .007 * sweep
    J.handR.position.x -= .010 * strength * pull + .033 * sweep
    J.handR.position.y -= .009 * sweep
    J.handR.position.z += .0004 * strength * pull + .005 * sweep
    J.handR.rotation.z -= .145 * sweep
  }
  stroke(b - 2 * Math.floor((b + .5) / 2), J.pluck, J.course, 1)
  stroke(b + 1 - 8 * Math.floor((b + 1.5) / 8), J.restFinger, J.stepCourse, .86)
}

// Lorn folds over the silent strings. Only his shoulders and bowed head rise.
export function locked(J, b, H) {
  const breath = .009 * H.wave(b, 8, 1)
  J.hips.position.y -= .105
  J.chest.position.x -= .094
  J.chest.position.y -= .059 - breath
  J.chest.position.z -= .078
  J.head.rotation.x = .405
  J.head.rotation.y = .176
  J.head.rotation.z = .41
  J.head.position.x -= .064
  J.head.position.y -= .021
  J.head.position.z -= .022

  // Cancel the breath at the elbows so neither wrist moves.
  J.foreL.position.x -= .06
  J.foreL.position.y -= .018 + breath
  J.foreL.position.z -= .026
  J.foreR.position.x += .061
  J.foreR.position.y += .008 - breath
  J.foreR.position.z += .135

  // The bass tips into his shoulder. Both wrists follow the tilt about the spike.
  // The left hand rests 2.8 cm lower on the neck, the right 11.3 cm lower on the strings.
  J.spike.rotation.x = J.handL.rotation.x = J.handR.rotation.x = .044
  J.spike.rotation.z = J.handL.rotation.z = J.handR.rotation.z = .052
  J.handL.position.x += .0671
  J.handL.position.y += .1503
  J.handL.position.z += .18262
  J.handR.position.x -= .01993
  J.handR.position.y += .02607
  J.handR.position.z += .00829
}
