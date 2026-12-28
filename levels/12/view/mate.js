// Nerys, the voice of this level (picked by Arnaud, 27 December 2026; model and motion by Astra). How a musician plays: b counts beats, core/view/band.js calls it for every picture. She opened the door to the Keepers, so she stands with her back to you until you give her your flame; in paradise she is at the microphone (paradise.js).
// Six beats to carry the sound, then settle and take air. Alternate oo and ah.
export function play(J, b, H) {
  const phase = b + 5.5
  const phrase = Math.floor(phase / 8)
  const t = phase - 8 * phrase
  const ease = u => u <= 0 ? 0 : u >= 1 ? 1 : u*u*(3 - 2*u)
  const arc = ease(t/6) * (1 - ease((t-6)/1.53))
  const breath = ease((t-6.46)/.67) * (1 - ease((t-7.5)/.5))
  const wide = (phrase % 2 ? 1 : -1) * (1 - 2*ease((t-7.19)/.25))
  const height = (.056 * breath + .007 * wide * (1-breath)) * 1
  const width = (.025 * wide * (1-breath) - .004*breath) * 1
  for (const [j, amount] of [[J.jaw,height],[J.upperLip,-height]]) {
    j.position.x += amount * -0.08638
    j.position.y += amount * 0.95627
    j.position.z += amount * -0.27943
  }
  for (const [j, amount] of [[J.cornerL,width],[J.cornerR,-width]]) {
    j.position.x += amount * 0.99468
    j.position.y += amount * 0.0986
    j.position.z += amount * 0.02996
  }

  J.chest.position.y += .041*breath + .008*arc
  J.chest.rotation.x = -.03*arc
  J.head.rotation.x = .112 - .221*arc
  J.head.rotation.z = 0.134 * (arc-.48)
  J.armR.rotation.z = .13 - .258*arc
  J.armR.rotation.y = .07 - .12*arc
  J.handR.rotation.z = -.086 * arc
  J.tresses.rotation.z = .026 * (arc-.5)
}

// How she is to be seen while she tells her story (view/nerys.js): lift: how far she has looked up, mouth: how far it is open, here: whether the heart has opened yet.
export const look = {lift: 1, mouth: 0, here: true}
export function kneel(J, b, H, {lift = 0, mouth = 0} = {}) {
  locked(J, b, H)
  J.head.rotation.x -= .5 * lift
  J.head.rotation.y += .3 * lift
  J.jaw.position.addScaledVector({x: -.08638, y: .95627, z: -.27943}, -.05 * mouth)
}
export function rise(J, u, H) {
  play(J, 0, H)
}

export function locked(J, b, H) {
  const breath = H.wave(b, 8, 1)
  // Close the painted vowel along the tilted axes of her face.
  const up = {x:-.08638, y:.95627, z:-.27943}
  const across = {x:.99468, y:.0986, z:.02996}
  J.jaw.position.addScaledVector(up, .06565)
  J.upperLip.position.addScaledVector(up, -.06565)
  J.cornerL.position.addScaledVector(across, -.021)
  J.cornerR.position.addScaledVector(across, .021)

  J.chest.position.y += .008 * breath
  J.chest.rotation.x = .06 - .012 * breath
  // Gather the shoulders and the back of the loop, preserving face width.
  J.chest.scale.x = .925
  J.head.scale.x = 1 / J.chest.scale.x
  J.head.position.y -= .028
  J.head.rotation.set(.536, -.115, -.048)
  J.tresses.position.add({x:.023, y:-.028, z:.028})
  J.tresses.rotation.set(-.028, .103, .115)
  J.tresses.scale.set(.88, .835, .98)

  // Keep the ring at the gathered end of the linen.
  J.armL.position.x -= .01
  J.armL.position.z += .022
  J.armL.rotation.set(.198, .068, -.259)
  J.foreL.rotation.set(-.442, .182, .345)
  J.handL.rotation.set(.161, -.366, -.064)
  J.lamp.rotation.x = -J.chest.rotation.x

  // The long drape travels with the forearm. Turn the palm separately.
  J.armR.position.add({x:.029, y:-.049, z:.087})
  J.armR.rotation.set(.273, 1.132, .095)
  J.foreR.rotation.set(1.417, .784, -1.058)
  J.handR.rotation.set(.062, .656, .238)
}
