import * as T from 'three'
// Build once with bind-space origins. The returned hierarchy also carries the two banks of hair.
export function wake(ctx){
 const node=n=>ctx.scene.getObjectByName(n)
 const torso=node('torso'),neck=node('neck'),heart=node('heart')
 torso.attach(neck)
 for(let name of ['jaw','irisR','beardL','beardR'])neck.attach(node(name))
 torso.attach(heart)
 for(let side of ['L','R']){
   let prev=torso
   for(let part of ['shoulder','elbow','wrist','fingers']){
    let child=node(part+side)
    prev.attach(child)
    prev=child
   }
   torso.attach(node('cloak'+side))
   torso.attach(node('aegis'+side))
   node('aegis'+side).visible=false
 }
 torso.position.set(3.43,7.24,-10.51)
 torso.rotation.set(.022,-.065,-.09,'YXZ')
 neck.position.set(2.1,-.24,2.13)
 neck.rotation.set(.13,-.39,-.575,'YXZ')
 neck.scale.setScalar(1.23)
 heart.position.x=-2.4;heart.position.y=-4.85;heart.position.z=4.01
 node('shoulderL').rotation.z=-.04
 node('elbowL').rotation.x=-.614
 node('wristL').rotation.set(.23,-.27,.41)
 node('fingersL').rotation.x=.58
 node('shoulderR').rotation.z=.18
 node('elbowR').rotation.set(-.36,-.29,0)
 node('irisR').position.x-=.056
 node('irisR').position.y-=.042
 torso.updateMatrixWorld(true)
 const light=ctx.add(new T.PointLight('#ff9a22',22,7))
 light.position.copy(heart.localToWorld(new T.Vector3(0,0,1.19)))
 return {torso,neck,heart,node}
}
