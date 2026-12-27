// Rowan, the French horn of this level (picked by Arnaud, 27 December 2026; model and motion by Astra). How a musician plays: b counts beats, core/view/band.js calls it for every picture.
// The breath lifts the entire playing frame, keeping the embouchure sealed.
export function play(J, b, H) {
  const length = 8
  const phase = b - Math.floor(b / length) * length
  const easeIn = (a, z) => {
    const x = Math.max(0, Math.min(1, (phase - a) / (z - a)))
    return x * x * (3 - 2 * x)
  }
  // Fill during the pickup, then let the breath out through the call.
  const air = 1 - easeIn(0, length - 1.05) + easeIn(length - 1.05, length)
  const lift = easeIn(0, 3.54) * (1 - easeIn(5.02, length - 1.05))
  J.chest.position.y += .051 * air
  J.chest.rotation.set(.019 - .076 * air - .102 * lift, -.045 + .13 * lift, .025 - .044 * air - .265 * lift)
  J.ribs.scale.set(1, 1.036 + .035 * H.wave(b, 4, .58), 1.01 + .018 * H.wave(b, 4, .58))
  const twitch = Math.max(0, 1 - Math.abs(phase - 2.64) / .32)
  J.ear.rotation.z = -.43 * twitch * twitch * (3 - 2 * twitch)

  // Change valves across the breath. The paddle and finger share a pivot.
  const calls = [5, 1, 6, 2]
  const n = Math.floor(b / length)
  const t = Math.min(1, (b - length * n) / .31)
  const ease = t * t * (3 - 2 * t)
  for (let i = 0; i < 3; i++) {
    const from = (calls[(n + 3) & 3] >> i) & 1
    const to = (calls[n & 3] >> i) & 1
    J['key' + i].rotation.y = .1 - .24 * (from + (to - from) * ease)
  }
}

export function locked(J, b, H) {
  const breath = H.wave(b, 8)
  J.chest.position.y -= .046 - .009 * breath
  J.chest.rotation.set(.216 - .015 * breath, -.047, -.075)
  J.head.position.z -= .028
  J.head.rotation.set(.308, -.76, .282, 'YXZ')

  // Tip the intact horn across his thighs, with the mouthpiece to one side.
  J.horn.position.set(.0846, .4624, .3087)
  J.horn.rotation.set(.1866, -.2286, -.2167)

  // Support the lower bow with the heel of the hand. The fingers uncurl
  // clear of the brass before the wrist turns into the bell.
  J.armR.position.y -= .014
  J.armR.position.z -= .023
  J.armR.rotation.set(-.266, -.077, -.122)
  J.foreR.rotation.set(.919, .04, .135)
  J.handR.rotation.set(-.65, -.446, -1.45)
  J.armL.position.z += .064
  J.armL.position.y += .021
  J.armL.rotation.set(-.07, .017, .05)
  J.foreL.rotation.set(-.038, .034, .065)
  J.handL.rotation.set(-.13, .49, .14)

  // Keep the sleeping dog's breath in phase with play through the blend.
  J.ribs.scale.set(1, 1.036 + .035 * H.wave(b, 4, .58), 1.01 + .018 * H.wave(b, 4, .58))
}
