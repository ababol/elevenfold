// Seconds. calm(6) joins look(0), look(1.6) joins sleep(0).
import {Vector3} from 'three'
const tau=2*Math.PI, {sin,cos}=Math
const pitch=a=>new Vector3(sin(a),0,cos(a))
const forward=pitch(1.065-Math.PI/2)
const across=pitch(1.065), left=pitch(1.065+.695), right=pitch(1.065-.695)
function ease(t,a,b) {
  const x=Math.max(0,Math.min(1,(t-a)/(b-a)))
  return x*x*(3-2*x)
}
const beat=(t,a,b,c)=>ease(t,a,b)*(1-ease(t,b,c))

function pose(J,t,up,turn,down,blink,flick,chew) {
  const phase=t*tau/6, inhale=(1-cos(phase))*.5
  J.body.scale.set(1,1+.033*inhale,1+.044*inhale)
  J.body.position.y=.4*J.body.scale.y
  J.neck.rotation.set(.02*turn,-.048*turn,-.155*up+.543*down+.019*sin(phase)*(1-down))
  J.head.quaternion.setFromAxisAngle(across,.024*sin(phase*2)*(1-down)-.218*up)
  J.head.rotateOnAxis(forward,-.414*down)
  J.head.rotation.y-=.245*turn
  J.jaw.quaternion.setFromAxisAngle(across,.065*chew)
  J.jaw.rotation.y+=.028*sin(phase*6)*chew
  const lid=1.41*blink-.34*up*(1-blink)
  J.lidL.quaternion.setFromAxisAngle(left,lid)
  J.lidR.quaternion.setFromAxisAngle(right,lid)
  J.earL.rotation.set(-.31*flick,.48*flick,.31*up-.16*down+.064*sin(phase*2))
  J.earR.rotation.set(.08*sin(phase),-.21*turn,-.32*up+.21*down)
  for(let i=0;i<3;i++) J['mane'+i].rotation.set(.042*sin(phase*3-i),0,.1*turn-.1*down+.027*sin(phase-i))
  J.tail0.rotation.set(-.056*sin(phase),-.066*inhale,0)
  J.tail1.rotation.set(-.13*inhale,-.18*sin(phase*2),-.19*inhale)
}

export function calm(J,t) {
  t=((t%6)+6)%6
  const flick=beat(t,.92,1.08,1.28)-.41*beat(t,1.28,1.4,1.61)
  const blink=ease(t,3.54,3.89)*(1-ease(t,4.04,4.56))
  const chew=(1-cos(t*tau))*.5*(1-ease(t,2.7,3.5)+ease(t,4.5,5))
  pose(J,t,0,0,0,blink,flick,chew)
}
export function look(J,t) {
  t=Math.max(0,Math.min(1.6,t))
  pose(J,t,ease(t,.14,1.22)+.081*beat(t,.5,1.14,1.6),ease(t,.35,1.57),0,0,beat(t,0,.17,.48),0)
}
// 2.8 seconds to settle, then keep breathing.
export function sleep(J,t) {
  t=Math.max(0,t)
  pose(J,t+1.6,1-ease(t,0,1.31),1-ease(t,.4,2.25),ease(t,.69,2.78),ease(t,.39,1.46),0,0)
}
