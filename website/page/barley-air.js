// From The March, by Astra. The same camera projects the loose grain, the flock and the dust.
// Only the lightest airborne seeds drift when the visitor stops.
import {Vector3} from 'three';
const M=158.25 // where the giant lies here, measured from where he lay there
import {smooth,rnd,clamp01} from './view/kit.js'

const point=new Vector3()
export function barleyAir(ctx,D,V,q,w,h){
  const {camera,golem}=V
  if(!golem?.root.visible)return
  const t=D.calm?0:now
  const scale=h*camera.projectionMatrix.elements[5]/(2*camera.position.z)
  const at=(x,y,z)=>{
    point.set(x+M,y,z).project(camera)
    ctx.setTransform(scale,0,0,scale,(1+point.x)*w*.5,(1-point.y)*h*.5)
  }
  ctx.save()
  ctx.shadowBlur=0
  ctx.globalAlpha=1
  const {J}=golem
  if(q<93.5){
    // Split stems caught in the mane, shaken loose at the third contact.
    J.mane1.getWorldPosition(point)
    const mx=point.x-M,my=point.y
    for(let i=0;i<36;i++){
      const a=rnd(i,1),b=rnd(i,2),c=rnd(i,3),u=clamp01((q-90.4-.27*c)/2.95)
      at(mx-.56+3.45*a+u*(8*b-6),my+1.32+.51*a+.96*c+u*(4+9*b)-18*u*u,1.35+u)
      ctx.rotate(.31-1.37*b+u*(i%2?7:-9))
      ctx.fillStyle=i%3?'#ffc157':'#ffeba0'
      ctx.globalAlpha=.88*(1-smooth(.56,.85,u))
      ctx.fillRect(-.12,0,.08+.25*a,.018+.022*b)
    }
    if(q>90.4&&!D.calm){
      ctx.fillStyle='#322339'
      for(let i=0;i<7;i++){
        const a=rnd(i,4),u=clamp01((q-90.4-.25*a)/1.77)
        const flap=Math.sin(23*u+i),span=.28+.13*a
        at(74.5+3*a-u*(7+i),4.3+.18*i+u*(5+4*a),-1)
        ctx.globalAlpha=.9*barleyPulse(u,.14,1)
        ctx.rotate(-.25+.17*flap)
        ctx.beginPath()
        ctx.moveTo(0,.05)
        for(const side of [-span,span]){
          ctx.quadraticCurveTo(side*.36,-.09,side,.24*flap)
          ctx.quadraticCurveTo(side*.34,-.2,0,-.045)
        }
        ctx.fill()
      }
    }
  }
  if(q>95){
    // Soft dust at each hoof plant, and a second puff at his muzzle on tap.
    const puff=(x,y,r,k)=>{
      if(k<=0)return
      at(x,y,1.8)
      const g=ctx.createRadialGradient(0,0,0,0,0,r)
      g.addColorStop(0,'#ffe9a7');g.addColorStop(1,'#ffb85400')
      ctx.globalAlpha=k
      ctx.fillStyle=g
      ctx.fillRect(-r,-r,r*2,r*2)
    }
    const step=barleyPulse(q-95.25,.25,1.65),roar=barleyPulse(q-96.78,.74,3.2)
    // Light breaks through the dust along the line from the visible sun.
    const sun=V.sky3.u.daySun.value
    point.set(sun.x,sun.y,-1).add(camera.position).project(camera)
    const sx=(1+point.x)*w*.5,sy=(1-point.y)*h*.5
    const light=smooth(95,96.8,q)*(.27+.73*roar)
    for(let i=0;i<6;i++){
      const angle=.23+i*.194+.14*rnd(i,7),r=h*(.59+.24*rnd(i,8))
      ctx.setTransform(1,0,0,1,sx,sy)
      ctx.rotate(angle)
      const g=ctx.createLinearGradient(0,0,0,r)
      g.addColorStop(0,'#ffb55900')
      g.addColorStop(.38,'#ffdc84')
      g.addColorStop(1,'#ff9b3900')
      ctx.fillStyle=g
      ctx.globalAlpha=.082*light
      for(let j=1;j<=4;j++){
        const span=r*j*(i%2?.014:.031)
        ctx.beginPath()
        ctx.moveTo(-2,0)
        ctx.lineTo(-span,r)
        ctx.lineTo(span,r)
        ctx.lineTo(2,0)
        ctx.fill()
      }
    }
    if(step||roar||boss.paw)for(let i=0;i<7;i++){
      const a=rnd(i,9)
      puff(75.6-4*D.gust*a+i*.38,.44+a*.97,1.3+a,.28*step+.26*roar+.16*boss.paw)
    }
    if(!D.calm && roar){
      // A low rolling front, with a few husks passing very near the lens.
      for(let i=0;i<11;i++){
        const a=rnd(i,10),b=rnd(i,11),d=20*D.gust
        puff(74-d*(.48+.48*a),.65+b*1.35,1.1+a*1.74,
             .077*roar*barleyPulse(d,5.6,20))
      }
      for(let i=0;i<34;i++){
        const a=rnd(i,12),b=rnd(i,13),u=clamp01((q-96.9-.83*b)/1.82)
        if(!u||u===1)continue
        const reach=u*u,dx=3+10*a
        at(74-u*dx,.61+.66*b+Math.sin(2.36*u)*(.6+3.46*rnd(i,14)),2+reach*camera.position.z*.72)
        ctx.rotate(i+9*u)
        ctx.globalAlpha=barleyPulse(u,.54,1)*.84
        const s=(.06+.14*b)*(1+reach*4)
        ctx.fillStyle=i%3?'#ffc459':'#ffedab'
        ctx.beginPath()
        ctx.moveTo(-s,0)
        ctx.quadraticCurveTo(s*.1,-s*.38,s,0)
        ctx.quadraticCurveTo(0,s*.14,-s,0)
        ctx.fill()
        ctx.fillStyle='#cc632b'
        ctx.fillRect(-s,0,s*1.5,s*.06)
      }
    }
    if(boss.snort>.001){
      J.jaw.getWorldPosition(point)
      puff(point.x-2-M,point.y+.22,1.48*boss.snort,boss.snort*.54)
    }
    ctx.fillStyle='#ffec98'
    for(let i=0;i<94;i++){
      const a=rnd(i,5),b=rnd(i,8)
      const u=i<62?clamp01((q-96.7-.41*b)/3.2):(a+t*.13)%1
      const k=i<62?roar:smooth(95,99,q)
      if(!k)continue
      at(77+b*4-u*(9+8*a),1+b+Math.sin(u*Math.PI)*(.5+a*6),1.9+1.2*b)
      ctx.rotate(i+u*7)
      ctx.globalAlpha=k*barleyPulse(u,.33,1)*.92
      ctx.fillRect(0,0,i<62?.08+.21*b:.025+.052*b,.018+.019*a)
    }
  }
  ctx.restore()
}
