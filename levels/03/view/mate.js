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
