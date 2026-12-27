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
