// Nerys, the voice of this level (picked by Arnaud, 27 December 2026; model and motion by Astra). How a musician plays: b counts beats, core/view/band.js calls it for every picture. She opened the door to the Keepers: when the dragon falls she kneels in its heart, looks up, speaks, and gets up once you give her your flame; in paradise she is at the microphone (paradise.js).
// How she is to be seen while she tells her story (view/nerys.js): lift: how far she has looked up, mouth: how far it is open, here: whether the heart has opened yet.
export const look = {lift: 1, mouth: 0, here: true}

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

export const STEP = 1.6
const {sin,cos,PI}=Math
function ease(t) { return t<0?0:t>1?1:t*t*(3-2*t) }
function span(t,a,b) { return ease((t-a)/(b-a)) }
function mix(a,b,u) { return a+(b-a)*u }
function vector(J,...p) { return J.base.position.clone().set(...p) }
function quat(J,x=0,y=0,z=0) {
  return J.base.quaternion.clone().setFromEuler(J.base.rotation.clone().set(x,y,z))
}

function speak(J,mouth,smile=0,open=0) {
  const hope=open*(1-mouth)
  const d=.06538-.029*mouth
  const forward={x:-.056,y:.275,z:.96}
  const up={x:-.08638,y:.95627,z:-.27943}
  const across={x:.99468,y:.0986,z:.02996}
  J.jaw.position.addScaledVector(up,d).addScaledVector(forward,d*.158)
  J.upperLip.position.addScaledVector(up,-d).addScaledVector(forward,-d*.158)
  for(const k of ['L','R']) J['corner'+k].position
    .addScaledVector(across,(k==='L'?1:-1)*(-.013+.011*smile+.041*hope))
    .addScaledVector(up,.006+.021*smile+.016*hope)
  const show=span(open,0,.24)
  J.gaze.position.addScaledVector(forward,.019*show)
  J.lid.position.addScaledVector(forward,.019*show).addScaledVector(up,.050*open)
}

// Place ankle and knee in world space. Anchor each kneecap while it bears
// weight, then let it follow the bisector of the thigh and shin.
function legPose(J,k,y,z,pitch,plant=0,running=false) {
  const sign=k==='L'?1:-1, hip=J.hips.position
  const x=sign*.083, hz=hip.z+sign*.008
  const dy=hip.y-y, dz=z-hz, d=Math.hypot(dy,dz)
  const spanLength=running && d>.746 ? .746+.031*Math.tanh((d-.746)/.031) : d
  const cosA=(spanLength**2+.392**2-.395**2)/(.784*spanLength)
  const angle=Math.atan2(dz,dy)+Math.acos(Math.max(-1,Math.min(1,cosA)))
  const tuck=running ? 0 : .076*span(plant,.795,.28)*span(hip.y,.782,.46)
  const ky=mix(hip.y-.392*cos(angle),.052,plant)-tuck*.91
  const kz=mix(hz+.392*sin(angle),.108+sign*.008,plant)-tuck-(running?0:.048*span(hip.y,.62,.76)*(1-span(hip.y,.79,.852)))
  const a=-Math.atan2(kz-hz,hip.y-ky), c=Math.atan2(kz-z,ky-y)
  const thigh=J['leg'+k], knee=J['knee'+k], shin=J['shin'+k], foot=J['foot'+k]
  thigh.rotation.x=a
  thigh.scale.y=Math.hypot(kz-hz,hip.y-ky)/.392
  shin.position.set(x,ky-hip.y,kz-hip.z)
  shin.rotation.x=c
  shin.scale.y=Math.hypot(kz-z,ky-y)/.395
  knee.position.copy(shin.position)
  knee.rotation.x=mix((a+c)*.5,.58,plant)
  foot.position.set(x,y,z)
  foot.rotation.x=pitch
}
function stride(J,k,t) {
  const swing=Math.max(0,(t-.325)/.675)
  const pitch=.87*span(swing,.11,.342)*(1-span(swing,.31,.663))
  const z=.234-STEP*t+STEP*span(t,.39,.933)
  const y=.065+.135*sin(pitch)+.116*sin(PI*swing)**2
  legPose(J,k,y,z,pitch,0,true)
}

// From the hip down to the turned edge. The front and train are the
// opposite sides of the same rings, inclined to pick up the leading knee.
function silk(J,rows) {
  rows.forEach(([y,z,w,d,pitch=0,roll=0,thick=1],i)=>{
    const ring=J['silk'+i]
    ring.position.set(0,y-J.hips.position.y,z)
    ring.rotation.set(pitch,0,roll)
    ring.scale.set(w,thick,d)
  })
}
// The front panels turn over the leading knee while the back remains
// low. Their translation is in the frame of the matching silk ring.
function overKnee(J,lift,turn) {
  J.held.position.x=.15*turn
  J.nock.rotation.set(0,-turn*.65,lift)
  J.nock.position.set(0,-.2,0).applyQuaternion(J.nock.quaternion)
  J.nock.position.x+=.12*turn
  J.held.rotation.set(0,-turn,lift*.87)
}
function racingSkirt(J,a) {
  const y=J.hips.position.y, kick=.026*cos(2*a+.22)
  const l=J.kneeL.position.z,r=J.kneeR.position.z
  const lead=(l-r)/.41
  const reach=.5*(l+r+Math.hypot(l-r,.105))
  const push=reach-.285
  const wave=.028*sin(a-1.08)
  silk(J,[
    [y-.018,.014,1.15,1.42,-.07],
    [y-.095,.026+push*.21,1.45,1.84,-.13,-.18],
    [y-.214,.031+push*.69,1.49,2.71,-.14,-.17],
    [y-.347,.002+push*.64,1.54,2.83,-.155+kick,-.053],
    [y-.462,-.119+push*.52,1.35,2.88,-.067+kick,-.05+wave],
    [y-.518,-.185+push*.54,1.27,3.03,-.066+kick,-.078+wave]
  ])
  overKnee(J,.21*lead,.264*lead)
  J.held.scale.z=.936
  J.silk4.position.x=.066*lead
  J.silk5.position.x=.072*lead
}

// The arm targets are in chest space. Retain the hand's own frame so the
// handle can turn with the fingers while the bowl hangs vertically.
function reach(J,k,elbow,wrist,grip) {
  const arm=J['arm'+k],fore=J['fore'+k],hand=J['hand'+k]
  // Solve the bend from the original lengths. A small protraction
  // of the shoulder at full reach keeps the wrist seam closed.
  const a=fore.position.length(), c=hand.position.length()
  const direction=vector(J,...wrist).sub(arm.position)
  const d=Math.min(direction.length(),a+c-.004)
  direction.normalize()
  arm.position.addScaledVector(direction,Math.max(0,vector(J,...wrist).distanceTo(arm.position)-d))
  const along=(a*a+d*d-c*c)/(2*d)
  const upper=vector(J,...elbow).sub(arm.position)
  upper.addScaledVector(direction,-upper.dot(direction)).setLength(Math.sqrt(a*a-along*along))
  upper.addScaledVector(direction,along)
  const lower=direction.multiplyScalar(d).sub(upper)
  const align=(v,w)=>quat(J).setFromUnitVectors(v.clone().normalize(),w.clone().normalize())
  const f=align(hand.position,lower)
  arm.quaternion.copy(align(fore.position,upper))
  fore.quaternion.copy(arm.quaternion).invert().multiply(f)
  hand.quaternion.copy(f).invert().multiply(grip)
  if(k==='L') J.lamp.quaternion.copy(J.chest.quaternion).multiply(grip).invert()
}
function handFrame(J,k) {
  const arm=J['arm'+k],fore=J['fore'+k]
  const q=arm.quaternion.clone().multiply(fore.quaternion)
  const e=fore.position.clone().applyQuaternion(arm.quaternion).add(arm.position)
  const w=J['hand'+k].position.clone().applyQuaternion(q).add(e)
  return {e,q,w}
}
// Both sets of weights on the crossing are retained for singing. In the
// other poses the two controls meet on the same flowing line.
function linen(J,targets,thin) {
  const {e,q}=handFrame(J,'R'), inv=q.clone().invert()
  // Orient the wrist fold without twisting the elbow or fingers.
  J.drape.quaternion.setFromAxisAngle(vector(J,-.15893,.003,.0478).normalize(),thin > .7 ? 1.18:2.38)
  J.drape.scale.setScalar(thin > .7 ? .71:.54)
  targets.forEach(([x,y,z,angle],i)=>{
    const arc=J['arc'+i],fold=J['fold'+i]
    if(!i) return
    arc.position.set(x,y,z)
    arc.rotation.z=angle
    arc.scale.setScalar(thin)
    if(i===7) {
      if(x>.1) arc.rotation.y=2.49
      arc.position.sub(vector(J,0,0,.155).multiplyScalar(thin).applyQuaternion(arc.quaternion))
    }
    if(fold) {
      fold.position.copy(arc.position).sub(e).applyQuaternion(inv)
      fold.quaternion.copy(inv).multiply(arc.quaternion)
      fold.scale.copy(arc.scale)
    }
  })
}
function flying(J,a) {
  const lift=.022*sin(2*a-.8)
  J.chest.rotation.set(.113,.025*cos(a),-.029)
  J.head.rotation.set(.148,-.29,-.057)
  speak(J,0,1)
  J.armL.position.add({x:.018,y:.019,z:.045})
  reach(J,'L',[.177,.32+lift,.218],[.171,.442+lift,.36],quat(J,-1.69,1.41,.2))
  J.lamp.position.add(vector(J,0,-.021,.038).applyQuaternion(J.lamp.quaternion))
  J.lamp.rotateY(.93)
  J.lamp.rotateX(.12+.065*sin(a-.9))
  reach(J,'R',[-.263,.012,-.039],[-.241-.003*cos(a+.37),-.137,.087],quat(J,0,0,-.32).multiply(quat(J,2.404,.253,-1.405)))
  J.tool.scale.setScalar(.78)
  // The game sets tool pitch after posing. Curl in the other two axes.
  J.tool.rotation.set(0,.70,-2.025)
  const swell=.057*sin(a-1.08)
  J.fallL.rotation.set(.98+swell,-.13,.017)
  J.fallR.rotation.set(.97+swell,.32,-.18)
  J.tresses.rotation.set(.83+.091*sin(a-1.48),.04*cos(a),.048)
  for(const j of [J.fallL,J.fallR])
    j.quaternion.premultiply(J.tresses.quaternion.clone().invert())
  linen(J,[[],[-.592,-.122,-.39,1.1],[-.593,-.16+swell,-1.06,1.03],
    [-.29,-.07+.106*sin(a-2.1),-1.79,.16],
    [-.188,.02+.108*sin(a-2.42),-1.95,-.15],
    [-.088,.074+.097*sin(a-1.75),-1.3,-.97],
    [.322,-.12+swell,-.63,-1.24],[.158,.163,-.061,0]],.83)
}
export function walk(J,b,H) {
  const phase=b-Math.floor(b),a=2*PI*phase
  J.hips.position.y=.782-.027*cos(2*a-2.03)
  stride(J,'L',phase)
  stride(J,'R',(phase+.5)%1)
  racingSkirt(J,a)
  flying(J,a)
}

// Both knees bear weight first. Lift one foot clear, plant it, and only
// then transfer the weight from the other knee to the planted foot.
function stand(J,u) {
  const seat=span(u,0,.43), push=1-(1-span(u,.355,1))**2.12
  J.hips.position.set(0,.255+.167*seat+.43*push,-.244+.151*seat+.093*push)
  for(const k of ['L','R']) {
    const left=k==='L',start=left ? .055 : .442,end=left ? .438 : .866
    const t=span(u,start,end),pitch=1.69*(1-span(t,.05,.95))
    const z=(left ? .008 : -.008)-.273*(1-span(u,start+.055,end-.055))
    const h=.065*cos(pitch)+.134*sin(pitch)+.004*span(pitch,1.3,1.68)
    legPose(J,k,h+.066*sin(PI*t),z,pitch,
      1-span(u,start,end-.01))
  }
}
function gathered(J,u) {
  const y=J.hips.position.y,h=span(u,.072,.36),f=span(u,.39,.78)
  const rest=[.84,.76,.56,.23,.073,.018]
  const layers=[
    [.255,.025,1.18,1.52],
    [.24,.097,1.33,2.38],
    [.187,.128,1.6,2.56],
    [.131,.131,1.57,2.38],
    [.061,.127,1.61,2.19],
    [.007,.118,1.68,2.17]]
  const rising=[
    [y-.016,.028,1.19,1.57,-.075],
    [y-.087,.032,1.33,1.91,-.085],
    [y-.134,.039,1.59,2.43,-.113],
    [y-.266,-.005,1.6,2.53,-.118],
    [.059+.101*f,-.008,1.45,1.91,-.069],
    [.009+.026*f,-.017,1.5,1.95,0]]
  const release=span(u,.509,.932)
  silk(J,layers.map(([height,z,w,d],i)=>{
    const l=i<4?release:span(u,.51,.925)
    const p=[height+(i<3?y-.255:0),z,w,d,0,0,i<4?1:.48]
    const target=[(i>=4 ? .852 : y)+rest[i]-.852,0,1,1,0,0,1]
    return p.map((a,j)=>mix(mix(a,rising[i][j]??a,h),target[j],l))
  }))
  const toe=.035*span(u,.67,.855)*(1-span(u,.937,1))
  J.silk4.position.z+=toe
  J.silk5.position.z+=toe
  const knee=h*(1-span(u,.426,.75))
  overKnee(J,.325*knee,(.248+.055*span(u,.35,.45))*knee)
  J.nock.position.y-=.026*knee
  J.held.scale.z-=.062*h*(1-span(u,.59,.79))
}

export function kneel(J,b,H,{lift=0,mouth=0}={}) {
  stand(J,0)
  gathered(J,0)
  const l=ease(lift), breath=H.wave(b,8)
  J.chest.position.y+=.005*breath
  J.chest.rotation.x=.132-.128*l-.009*breath
  J.head.rotation.set(.66-.522*l,.035+.615*l,-.115+.043*l)
  J.head.position.y-=.03-.02*l
  speak(J,mouth,0,l)
  J.fallL.rotation.set(-.27+.11*l,.18*l,.056)
  J.fallR.rotation.set(-.209+.098*l,.26*l,-.204)
  J.tresses.rotation.set(-.04,.105*l,-.031)
  for(const j of [J.fallL,J.fallR])
    j.quaternion.premultiply(J.tresses.quaternion.clone().invert())
  J.tresses.scale.set(.93,.668,.85)
  J.tresses.position.z+=.05
  const level=J.chest.rotation.x
  const rest=quat(J,-level)
  const place=(x,y,z)=>vector(J,x,y,z).applyQuaternion(rest).toArray()
  reach(J,'L',[.214,.073,.161],place(.068,.197,.231),rest.clone().multiply(quat(J,-.89,.034,-.14)))
  reach(J,'R',[-.191,.046,.128],place(-.116,-.09565,.284),rest.clone().multiply(quat(J,0,2.685,.02)))
  J.lamp.position.add(vector(J,-.011,-.033,.0152).applyQuaternion(quat(J,-.89,.034,-.14).invert()))
  linen(J,[[],[-.362,-.171,.258,.32],[...place(-.43,-.29,-.044),.19],
    [...place(-.308,-.29,-.384),.22],[...place(.008,-.302,-.425),.04],
    [...place(.478,-.286,-.279),-.28],[.472,-.053,.226,-.39],[...place(.049,.179,.235),0]],.62)
}

export function rise(J,u,H) {
  if(u===0) return kneel(J,0,H,{lift:1})
  if(u===1) return play(J,0,H)
  const names=Object.keys(J), joints=names.map(name=>J[name])
  const home=joints.map(j=>j.position.clone())
  kneel(J,0,H,{lift:1})
  const from=joints.map((j,i)=>{
    const state=[j.position.clone(),j.quaternion.clone(),j.scale.clone()]
    j.position.copy(home[i])
    j.rotation.set(0,0,0)
    j.scale.setScalar(1)
    return state
  })
  play(J,0,H)
  joints.forEach((j,i)=>{
    const [p,q,s]=from[i]
    const t=/^(arc|fold|fall|tresses)/.test(names[i])?span(u,.23,1):
      /^(lid|gaze)/.test(names[i])?span(u,.57,.87):
      /^(jaw|upperLip|corner)/.test(names[i])?span(u,.78,1):span(u,.12,1)
    j.position.lerp(p,1-t)
    j.quaternion.slerp(q,1-t)
    j.scale.lerp(s,1-t)
  })
  stand(J,u)
  gathered(J,u)
  // Pay out the back of the loop around the widening hem before it settles.
  const trail=span(u,.29,.61)*(1-span(u,.792,1))
  J.arc2.position.x-=.132*trail
  J.arc3.position.z-=.199*trail
  J.arc4.position.z-=.207*trail
  J.arc5.position.z-=.206*trail
  J.arc5.position.x+=.167*trail
  J.arc6.position.x+=.126*trail
  J.arc7.position.x+=.078*trail
  J.chest.rotation.x+=.113*span(u,.04,.32)*(1-span(u,.38,.72))
  const lead=span(u,0,.32)*(1-span(u,.77,1))
  J.armL.quaternion.premultiply(quat(J,-.51*lead))
  J.lamp.quaternion.copy(J.armL.quaternion).multiply(J.foreL.quaternion)
    .multiply(J.handL.quaternion).invert()
  J.lamp.rotateX(-J.chest.rotation.x*(1-span(u,.78,1)))
  J.armR.position.y+=.038*span(u,.10,.26)*(1-span(u,.35,.53))
  J.armL.position.x+=.069*span(u,.48,.8)*(1-span(u,.84,1))
}
