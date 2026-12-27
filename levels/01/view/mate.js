// Linnea, the guitar of this level (picked by Arnaud, 27 December 2026; model and motion by Astra). How a musician plays: b counts beats, core/view/band.js calls it for every picture.
// Local guitar axes in the rest pose
const angle = 16 * Math.PI / 180, yaw = -6 * Math.PI / 180, tilt = 2 * Math.PI / 180
const { sin, cos } = Math
function board(x,y,z) {
  const a = x*cos(angle) - y*sin(angle), b = x*sin(angle) + y*cos(angle)
  const c = z*cos(tilt) + b*sin(tilt)
  return [a*cos(yaw)+c*sin(yaw), b*cos(tilt)-z*sin(tilt), c*cos(yaw)-a*sin(yaw)]
}
function turn(j,x,y,z,t) {
  const s = sin(t/2)/Math.hypot(x,y,z)
  j.quaternion.set(...board(s*x,s*y,s*z),cos(t/2))
}
function move(j,x,y,z) {
  const [a,b,c] = board(x,y,z)
  j.position.x += a
  j.position.y += b
  j.position.z += c
}
export function play(J,b,H) {
  // Release a string, open the hand and settle before the next eighth.
  const beat = ((b % 8) + 8) % 8, note = Math.floor(beat*2)
  const t = beat*2-note
  const u = t<.45 ? t/.45 : (1-t)/.55
  const lift = u*u*(3-2*u)
  turn(J.handR,-.52,-.32,1.08,.396*lift)
  // A small fan of the free fingers makes the release readable in profile.
  turn(J.pick0,0,0,1,.10*lift)
  turn(J.pick2,0,0,1,-.105*lift)
  const finger = [4,0,1,2][note%4]
  if (finger===4) turn(J.pick4,-.4,-.92,.1,.24*lift)
  else turn(J['pick'+finger],-.78,-.56,.28,.11*lift)
  turn(J.pick3,-.32,.17,-.94,.26*lift)

  // Slide during the first release of every fourth beat. Each tip
  // finds its own fret as the hand goes from x4656x to x6867x.
  const q = Math.max(0,Math.min(1,(beat%4-3.04)/.45))
  const k = q*q*(3-2*q)
  const slide = beat<4 ? k : 1-k
  move(J.handL,-.054*slide,0,0)
  const frets = [-.056,-.030,-.052,-.026]
  for(let i=0;i<4;i++) move(J['fret'+i],(frets[i]+.054)*slide,0,.006*sin(Math.PI*slide))

  const sway = H.wave(b,8,-1.15)
  J.chest.rotation.set(0,.048*sway,0.104*sway)
  J.chest.position.x -= .023*sway
  J.head.rotation.z = -.018*H.wave(b,8,-.8)
  J.lamp.rotation.z = -0.104*sway
}

export function locked(J, b, H) {
  const breath = H.wave(b, 8)
  J.chest.position.x -= .021
  J.chest.position.y -= .042 - .005*breath
  J.chest.rotation.x = .106 - .006*breath

  // Nest the lower bout on her knees, lifting the neck beside her cheek.
  J.guitar.position.set(0.068, 0.376, 0.366)
  J.guitar.rotation.set(0.09, -0.135, 0.65)
  J.lamp.rotation.set(-1.64, .80, -1.52)
  J.head.position.set(-.022, .421, -.067)
  J.head.rotation.set(.37, -.232, .136)

  // Fold her elbow in and let the fingers lie together near the heel.
  J.armL.position.set(0.127, 0.19, 0.075)
  J.armL.rotation.set(-0.11456, -0.16266, 1.21733)
  J.foreL.position.set(0.22927, -0.17524, 0.23252)
  J.foreL.rotation.set(-0.01499, 0.0531, -1.03305)
  J.handL.position.set(0.02318, 0.12088, 0.126)
  J.handL.rotation.set(0.25859, -0.02455, 0.45791)
  move(J.fret0, -.006, -.012, .008)
  move(J.fret1, .004, .011, .009)
  move(J.fret2, .008, -.001, .009)
  move(J.fret3, -.005, .017, .008)

  // Drape the right arm over the rim, damping the strings.
  J.armR.position.set(-0.113, 0.183, 0.034)
  J.armR.rotation.set(-0.5012, 0.16526, 0.68316)
  J.foreR.position.set(-0.22831, 0.02982, 0.2974)
  J.foreR.rotation.set(0.27294, -0.4925, -0.02059)
  J.handR.position.set(0.16934, -0.01164, -0.00457)
  J.handR.rotation.set(-0.01888, -0.12428, -0.30075)
  turn(J.pick0, 0, 0, 1, -.17)
  turn(J.pick2, 0, 0, 1, .17)
  turn(J.pick3, 0, 0, 1, .45)
}
