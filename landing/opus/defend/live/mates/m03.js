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

export const STEP = 1.0

export function walk(J, b, H) {
  const phase = b - Math.floor(b), a = phase * Math.PI * 2
  const {sin, cos, PI} = Math
  const swing = cos(a - .31), trail = cos(a - 1.94)
  const beat = cos(2*a - .14)
  const bob = -.036 * cos(2*a - 1.12)
  const roll = -.087 * sin(a + .44)
  const shift = -.22 * roll
  const rise = .213 + bob
  J.pot.scale.setScalar(.001)
  J.hips.position.set(shift,.333 + rise,0)
  J.hips.rotation.set(0,-.076*swing,roll*.4)
  J.chest.rotation.set(.069,.124 + .163*swing,roll*.6)
  // Keep the nest upright as her shoulders rock beneath it.
  const torso = J.hips.quaternion.clone().multiply(J.chest.quaternion)
  J.head.position.z += .026
  J.head.rotation.set(-.155,-.039,.028)
  J.head.quaternion.premultiply(torso.clone().invert())
  J.yoke.position.set(shift,.56+rise-.034,.009)
  J.yoke.rotation.set(0,-.066*swing,roll*.7)

  // Two short flat contacts, with a quick heel lift before each landing.
  for (const k of ['L','R']) {
    const s = k === 'L' ? 1 : -1
    const t = s > 0 ? phase : (phase + .5) % 1
    const u = Math.max(0, Math.min(1,(t-.451)/.485))
    const z = .167 + STEP * (u*u*(3-2*u)-t)
    const v = Math.max(0,(t-.38)/.62)
    const pitch = .69 * sin(PI*Math.max(0,Math.min(1,(v-.11)/.66)))**2
    const y = .123*sin(PI*v)**2 + .157*sin(pitch)
    const foot = J['foot'+k], calf = J['calf'+k]
    foot.position.set(.085*s,y,z)
    foot.rotation.x = pitch
    foot.scale.set(4/3,1,2)
    calf.scale.copy(foot.scale)
    calf.position.copy(foot.position)
    calf.position.y += .08*cos(pitch)
    calf.position.z += .08*sin(pitch)
    calf.rotation.x = .27 - .52*s*cos(a+.31)

    const panel = J['hem'+k]
    panel.position.set(.044*trail,.56+rise+.032+.01*s*trail,-.014+.026*s*trail)
    panel.scale.x = .895
    panel.rotation.set(-.028-.044*s*trail,0,.09*trail)
    for (const edge of ['F','B']) {
      const front = edge === 'F'
      // The inside opening stays centred on the feet as the felt rolls.
      J['lining'+k+edge].position.set(.34*s,.241+.36*bob+(front ? .012 : -.012),front ? .457 : -.48)
    }
  }

  // A small downbeat at the wrist. The hand slides down to the plain
  // section of the pipe before raising its long end.
  // The game gives the elbows a different Euler order from the preview checker.
  const angles = J.head.rotation.clone()
  J.armR.position.set(-.18,.221,.07)
  J.armR.quaternion.setFromEuler(angles.set(-.305+.022*beat,.32,-.1135, 'XYZ'))
  J.foreR.position.set(-.1689,-.0476,.1513)
  J.foreR.quaternion.setFromEuler(angles.set(.018+.078*beat,.0329,.0338, 'XYZ'))
  J.handR.position.set(-.0893,.0731,.1253)
  J.handR.rotation.set(1.6782,-1.1713,-.5781)
  J.handR.quaternion.premultiply(J.handR.quaternion.clone().setFromEuler(angles.set(.104*beat,0,0)))
  for (const name of ['armR','foreR','handR']) {
    J['carry'+name].position.copy(J[name].position)
    J['carry'+name].quaternion.copy(J[name].quaternion)
  }
  J.carrychest.position.x -= .25332
  J.carrychest.position.y -= .04740
  J.carrychest.position.z += .01198

  // Brace the front of the nest. The fingers and the rim share a frame.
  J.armL.position.set(.172,-.057,.072).applyQuaternion(J.head.quaternion).add(J.head.position)
  J.armL.quaternion.setFromEuler(angles.set(-1.55942,.12359,1.93534,'XYZ')).premultiply(J.head.quaternion)
  J.armL.scale.setScalar(1.16)
  J.foreL.position.multiplyScalar(.29748 / (.21672*1.16))
  J.foreL.quaternion.setFromEuler(angles.set(.75003,-.62636,-.81090,'XYZ'))
  J.foreL.scale.setScalar(1.26/1.16)
  J.handL.position.multiplyScalar(.24706 / (.166*1.26))
  J.handL.rotation.set(.58006,-.77006,-.09443)
  J.handL.scale.setScalar(1/1.26)

  // A pair of opposite turns cancels at full stride. At half blend
  // the hands travel out around the cheeks, then in to the hair.
  function arc(name, angle, dx, dz) {
    const out = J['out'+name], back = J['in'+name]
    const c = 1-cos(angle/2), s = sin(angle/2)
    out.rotation.y = angle
    back.rotation.y = -angle
    out.position.set(dx-s*dz/c,0,dz+s*dx/c)
    back.position.copy(out.position).negate().applyQuaternion(back.quaternion)
  }
  arc('armL',-1.6,-.052,.124)
  arc('armR',2.96,-.092,-.041)

  // The lamp hook follows the underside of the cuff, independent of
  // the turning flute. Keep its axis close to vertical.
  const hook = J.lamp.position
  hook.set(-.089,-.038,.041).applyQuaternion(J.foreR.quaternion)
  hook.add(J.foreR.position).applyQuaternion(J.armR.quaternion)
  hook.add(J.armR.position).applyQuaternion(J.chest.quaternion)
  hook.add(J.chest.position).applyQuaternion(J.hips.quaternion).add(J.hips.position)
  J.lamp.rotation.set(.125*trail+.23,0,-.36)
  // Carry the lamp around the front of the hem during the pickup.
  const handle = J.handle
  handle.rotation.y = -1.32
  handle.position.copy(hook)
  hook.set(-.34,.17,.81)
  handle.position.sub(hook.clone().applyQuaternion(handle.quaternion))
  J.lamp.quaternion.premultiply(handle.quaternion.clone().invert())

  J.drape.rotation.y = 2.85
  J.drape.position.x += .072
  J.drape.position.y += .027
  J.linen.rotation.x = -.72
  J.fringe.rotation.x = -.012+.148*trail
}
