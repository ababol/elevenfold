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
