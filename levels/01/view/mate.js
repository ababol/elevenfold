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

export const STEP = 1.6

export function walk(J, b, H) {
  const phase = b - Math.floor(b), a = phase * 2*Math.PI
  const trail = cos(a-.64), swing = cos(a-.12)
  const rise = .75 - .026*cos(2*a - 2.04)
  const shift = .014*sin(a+.45)
  J.pot.scale.setScalar(.001)
  J.pot.position.z -= .45
  J.hips.position.set(shift, rise, 0)
  J.chest.rotation.set(.084, .088*swing, -.034*sin(a))
  J.head.position.y -= .018
  J.head.position.z -= .01
  J.head.rotation.set(-.29+.012*trail, -.151-.075*swing, .132+.024*sin(a))
  J.blossom.quaternion.copy(J.head.quaternion)
  J.blossom.position.copy(J.head.position)
  J.tie.rotation.set(.27+.07*trail, -.58, .08*trail)
  J.tress.rotation.set(.79+.065*trail, .10, .018+.038*sin(a-.55))

  // Cubic arcs meet the planted line at its exact velocity.
  function arc(t, dt, start, end, v, w) {
    const u=t/dt
    return start+(end-start)*u*u*(3-2*u)+dt*u*(1-u)*((1-u)*v-u*w)
  }
  for (const k of ['L','R']) {
    const left=k==='L', side=left?1:-1, t=left?phase:(phase+.5)%1
    const lift = Math.max(0, (t-1/3)*1.5)
    const z = t<1/3 ? .23-STEP*t
      : t<.49 ? arc(t-1/3,.49-1/3,.23-STEP/3,-.416,-STEP,0)
      : t<.88 ? arc(t-.49,.39,-.416,.312,0,0)
      : arc(t-.88,.12,.312,.23,0,-STEP)
    const pitch = lift<.32 ? arc(lift,.32,0,.91,0,0)
      : lift<.87 ? arc(lift-.32,.55,.91,0,0,0) : 0
    // Lowest point of the big toe as the heel leaves the grass.
    const clearance = .14*sin(Math.PI*lift)**2*(1+.35*cos(Math.PI*lift)+.85*cos(Math.PI*lift)**2)
    const y = .064+.147*sin(pitch)+clearance
    const x = side*.084-shift
    const foot=J['foot'+k]
    foot.position.set(x,y-rise,z)
    foot.rotation.x=pitch

    // Resolve the forward knee from the ankle and two fixed segment lengths.
    const hz = side*.009*swing, dy = rise-y, dz=z-hz
    const length = Math.hypot(dy,dz)
    const along = (length*length+.398**2-.382**2)/(2*length)
    const thigh = Math.atan2(dz,dy)+Math.acos(Math.min(1,along/.398))
    const ky = -.398*cos(thigh), kz = .398*sin(thigh)+hz
    const calf = Math.atan2(kz-z,dy+ky)
    const leg=J['leg'+k], knee=J['knee'+k], shin=J['shin'+k]
    leg.position.set(side*.086,0,hz)
    leg.rotation.set((left?1.40:1.438)-thigh,left?-.181:.007,0)
    leg.scale.set(.84,.86,left?1.21:.94)
    knee.position.set((x+side*.086)/2,ky,kz)
    knee.rotation.set(.54+(calf-thigh)/2,0,.064)
    knee.scale.set(.91,.97,.99)
    shin.position.copy(knee.position)
    shin.rotation.set(calf-.044,0,.136)
    shin.scale.set(.95,1.052,.96)
  }

  // The left wrist and the guitar move as one, with a little delayed swing.
  J.armL.position.set(.140,.204,.025)
  J.armL.rotation.set(.043+.035*trail,.424,-.698)
  J.foreL.position.set(.174,-.071,.171)
  J.foreL.rotation.set(-.149,1.603,.652)
  J.handL.position.set(.026,.159,.076)
  J.handL.rotateY(-.561).rotateX(-.86).rotateZ(1.575)
  for(const name of ['armL','foreL','handL']) {
    const link=J['carry'+name]
    link.position.copy(J[name].position)
    link.quaternion.copy(J[name].quaternion)
  }
  J.lamp.quaternion.copy(J.armL.quaternion).multiply(J.foreL.quaternion).multiply(J.handL.quaternion).invert()
  J.lamp.rotateX(.13*trail-.08)

  const arm=J.armR, lower=J.foreR
  arm.rotation.set(1.40-.53*swing,.05,.67)
  lower.quaternion.copy(arm.quaternion).invert()
  lower.rotateX(-.14-.21*swing)
  lower.rotateY(-1.48)
  J.handR.rotation.set(-.06,.27,.39)
  turn(J.pick0,0,0,1,.065)
  turn(J.pick3,0,0,1,-.09)
  J.pick4.rotateY(-.30)

  // Split each turn at its own pivot. The two rotations compose to the
  // same running pose, but on the way up the right hand clears the rim
  // and the left wrist lifts the lower bout over both knees.
  // The local offsets shape the arc during the blend. Subtract their
  // rotated values from the parent so they cancel at full stride.
  function release(name, x, y, z, dx, dy, dz) {
    const lift=J['lift'+name], joint=J[name]
    lift.rotation.set(x,y,z)
    lift.position.copy(joint.position)
    joint.position.set(dx,dy,dz)
    lift.position.sub(joint.position.clone().applyQuaternion(lift.quaternion))
    joint.quaternion.premultiply(lift.quaternion.clone().invert())
  }
  release('armR', .15933,-1.01147,1.63547, -.00071,.26251,.10263)
  release('foreR', -.90069,1.20404,-1.5634, -.20384,-.33608,.10733)
  for(const prefix of ['', 'carry']) {
    release(prefix+'foreL', 2.02106,-.07114,-.06623, .12806,.03813,.19306)
    release(prefix+'handL', -2.40028,1.26257,.07675, -.08798,-.02443,.1278)
  }
}

// Solve in deck coordinates. Only the hip socket follows the pelvis turn;
// put the ankle and both trouser segments back in pelvis space afterwards.
function plant(J, k, ankle, pitch, swing) {
  const left = k === 'L', side = left ? 1 : -1
  const hips = J.hips, back = hips.quaternion.clone().invert()
  const leg = J['leg'+k], knee = J['knee'+k], shin = J['shin'+k], foot = J['foot'+k]
  leg.position.set(side*.086, 0, side*.009*swing)
  const socket = leg.position.clone().applyQuaternion(hips.quaternion).add(hips.position)
  const dy = socket.y-ankle.y, dz = ankle.z-socket.z
  const length = Math.hypot(dy,dz)
  const along = (length*length+.398**2-.382**2)/(2*length)
  const thigh = Math.atan2(dz,dy)+Math.acos(Math.min(1,along/.398))
  const y = -.398*cos(thigh), z = .398*sin(thigh)
  const calf = Math.atan2(z-dz,dy+y)
  leg.rotation.set((left?1.40:1.438)-thigh,left?-.181:.007,0)
  leg.scale.set(.84,.86,left?1.21:.94)
  knee.position.set((socket.x+ankle.x)/2,socket.y+y,socket.z+z).sub(hips.position).applyQuaternion(back)
  knee.rotation.set(.54+(calf-thigh)/2,0,.064)
  knee.scale.set(.91,.97,.99)
  shin.position.copy(knee.position)
  shin.rotation.set(calf-.044,0,.136)
  shin.scale.set(.95,1.052,.96)
  foot.position.copy(ankle).sub(hips.position).applyQuaternion(back)
  foot.rotation.set(pitch,0,0)
  for (const part of [leg,knee,shin,foot]) part.quaternion.premultiply(back)
}

function ease(t, start, end) {
  const f = Math.max(0, Math.min(1, (t-start)/(end-start)))
  return f*f*(3-2*f)
}

function seat(J, u, H, sitting) {
  const stand = sitting ? 1-ease(u,.24,.8) : ease(u,.26,.79)
  const carry = sitting ? 1-ease(u,.09,.94) : ease(u,.08,.94)
  const hold = carry + .036*sin(2*Math.PI*carry)
  const free = sitting ? 1-ease(u,.18,.98) : ease(u,.015,.78)
  const step = sitting ? 1-ease(u,.02,.4) : ease(u,.63,1)
  const lean = sitting ? ease(u,.18,.49)-ease(u,.49,.82) : ease(u,.03,.35)-ease(u,.35,.8)
  const give = sitting ? ease(u,.64,.8)-ease(u,.8,.97) : 0
  const gone = sitting ? 1-ease(u,.31,.446) : ease(u,.495,.631)

  // Sample both endpoints here, so all of walk's split pivots travel with
  // their matching arm. At beat zero only the chest has a position offset.
  play(J,0,H)
  const seated = {}
  for (const [name,j] of Object.entries(J)) {
    seated[name] = {p:j.position.clone(), q:j.quaternion.clone(), s:j.scale.clone()}
  }
  J.chest.position.x = 0
  walk(J,0,H)
  const stride = J.hips.position.clone()
  function mix(name,t) {
    const j = J[name], {p,q,s} = seated[name]
    j.position.lerp(p,1-t)
    j.quaternion.slerp(q,1-t)
    j.scale.lerp(s,1-t)
  }
  for (const name of Object.keys(J)) {
    if (/armR|foreR|handR|pick/.test(name)) mix(name,free)
    if (/armL|foreL|handL|lamp/.test(name)) mix(name,hold)
  }
  // Scoop the lower bout out past the knees before turning the neck up.
  const scoop = ease(hold,0,.3)-ease(hold,.49,.93)
  const lift = sitting ? ease(u,.23,.47)-ease(u,.47,.71) : ease(u,.08,.26)-ease(u,.26,.49)
  J.armL.position.y += .051*lift
  J.carryarmL.position.copy(J.armL.position)
  J.handR.position.z += .06*(ease(free,0,.17)-ease(free,.22,.52))
  const reach = J.armL.position.clone().set(.036,.118,.098).multiplyScalar(scoop)
    .applyQuaternion(J.armL.quaternion.clone().invert())
  J.liftforeL.position.add(reach)
  J.liftcarryforeL.position.add(reach)

  // Keep the base on the deck and tuck the rim between the ankles.
  // Only move it back to walk's hiding place once it's fully shrunk.
  const away = sitting ? 1-ease(u,0,.31) : ease(u,.631,1)
  const fold = gone*(1.9-.9*gone)
  // Let the wide lip clear the planted heel before passing between the feet.
  J.pot.scale.setScalar(1-.999*fold*(1+.62*(1-fold)))
  J.pot.position.z = seated.pot.p.z + .4*fold - .85*away
  J.pot.position.x = -.046*(fold-away)
  mix('hips',stand)
  J.hips.position.y -= .015*give
  const forward = sitting ? ease(u,.09,.43)-ease(u,.43,.8) : ease(u,.07,.45)-ease(u,.45,.96)
  J.hips.position.z += .17*forward
  J.hips.position.x += .057*(stand-step)
  mix('chest',stand)
  J.chest.rotation.x += .44*lean
  for (const name of ['head','blossom','tress','tie']) mix(name,hold)
  J.head.rotation.x -= .17*lean
  if (sitting) {
    const glance = ease(u,0,.22)-ease(u,.30,.62)
    J.head.rotation.y -= .69*glance
    J.head.rotation.x += .34*glance
    J.chest.rotation.y -= .12*glance
  }
  J.blossom.quaternion.copy(J.head.quaternion).slerp(seated.blossom.q,1-ease(hold,0,.15))

  for (const k of ['L','R']) {
    const left = k==='L', foot = J['foot'+k]
    const ankle = seated['foot'+k].p.clone().add(seated.hips.p)
    const target = foot.position.clone().add(stride)
    // Set the left foot back its 11 mm while the pot still takes her weight.
    const tuck = sitting ? 1-ease(u,.83,.915) : ease(u,.115,.20)
    const t = left ? tuck : step
    ankle.lerp(target,t)
    if (left) {
      ankle.y += .015*(sitting ? ease(u,.78,.83)-ease(u,.915,.965) : ease(u,.065,.115)-ease(u,.20,.25))
    } else {
      ankle.y += .084*sin(Math.PI*t) + .027*(sitting ? 1-ease(u,.4,.46) : ease(u,.57,.63))*(1-t)
    }
    plant(J,k,ankle,foot.rotation.x*t,cos(.12))
    const straight = sitting ? 1-ease(u,.48,.88) : ease(u,.16,.57)
    for (const part of ['leg','knee','shin']) mix(part+k,straight)
  }
}

export function up(J,u,H) {
  if (u===0) return play(J,0,H)
  if (u===1) return walk(J,0,H)
  seat(J,u,H,false)
}

export function down(J,u,H) {
  if (u===0) return walk(J,0,H)
  if (u===1) return play(J,0,H)
  seat(J,u,H,true)
}

function aboard(J,b,H) {
  walk(J,b,H)
  const phase = b-Math.floor(b), a = phase*2*Math.PI
  if (phase===0) return
  const sway = sin(a), bounce = cos(2.04)-cos(2*a-2.04)
  const start = J.hips.position.clone()
  J.hips.position.x += .043*sway
  J.hips.position.y += .015*bounce-.008*(1-cos(2*a))
  J.hips.rotation.set(0,-.15*sway,.07*sway)
  for (const k of ['L','R']) {
    const foot = J['foot'+k], ankle = foot.position.clone().add(start)
    const t = k==='L' ? phase : (phase+.5)%1
    // Bring the heel up a little sooner as the supporting hip rises.
    ankle.y += .033*(ease(t,.308,.373)-ease(t,.373,.5))
    if (t>.85) ankle.z += (.23+STEP*(1-t)-ankle.z)*ease(t,.85,.951)
    if (t<.44) ankle.z += (.23-STEP*t-ankle.z)*(1-ease(t,.353,.44))
    // Fold the trailing leg out from under the hem, then bring it back
    // under the knee before the next contact.
    const side = k==='L' ? 1 : -1
    const kick = ease(t,.5,.606)-ease(t,.606,.806)
    ankle.x += side*.096*(ease(t,.5,.638)-ease(t,.638,.855))
    ankle.y += .097*kick
    ankle.z += .036*(ease(t,.5,.613)-2*ease(t,.613,.756)+ease(t,.756,.89))
    plant(J,k,ankle,foot.rotation.x+.325*kick,cos(a-.12))
    J['shin'+k].rotateZ(side*.125*kick)
    foot.rotateY(-side*.16*kick)
  }
  J.chest.rotation.y += .34*sway
  const lean = sway*(1+.245*sin(2*a))
  J.chest.rotation.z -= .273*lean
  J.head.rotation.y -= .13*sway
  J.head.rotation.z += .028*sway-.016*sin(2*a)
  J.blossom.quaternion.copy(J.head.quaternion)
  // The ends follow the shoulders late and pass through the walk seam.
  const lag = sway*(1-.28*sin(2*a))
  J.tress.rotation.z += .46*lag-.143*sway*sway
  J.tress.rotation.x += .10*(1-cos(a))-.087*sway+.118*sway*sway
  J.tie.rotation.z += .26*lag
  // Swing about the shoulder in chest space, inside walk's split pivot.
  const back = J.liftarmR.quaternion.clone().invert()
  const forward = ease(phase,0,.15)-ease(phase,.15,.385)
  const open = ease(phase,.35,.60)-ease(phase,.60,.87)
  const pass = ease(phase,.12,.25)-ease(phase,.25,.43)
  J.armR.rotateX(-.12*sway)
  J.armR.rotateOnWorldAxis(start.set(0,0,1).applyQuaternion(back),.33*sway+.31*forward-.335*open-.19*pass)
  J.armR.rotateOnWorldAxis(start.set(1,0,0).applyQuaternion(back),-.42*forward+.115*open-.055*pass)
  J.armR.rotateOnWorldAxis(start.set(0,1,0).applyQuaternion(back),.17*forward)
  J.foreR.rotateZ(-.16*(1-cos(a))+.20*pass)
}

export {aboard as board}
