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
