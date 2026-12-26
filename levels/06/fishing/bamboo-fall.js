// Fall of bamboo-a / bamboo-b. const fall = createBambooFall(THREE, clump, 'bamboo-a', dir)   dir +1 falls to the right (+x), -1 to the left.
// fall(p): p 0 standing .. 1 lying (ease p in the game, slow start then fast). It slides, tips, rolls and closes the crown, and never goes below y = 0.
// Call it on a clone. Works on the 'trunk' joint only. The measuring is done once, at creation. Returns the turn in radians.
const LIE={'bamboo-a':[1.338,-1.1],'bamboo-b':[1.385,1.35]}
export function createBambooFall(THREE,clump,id='bamboo-a',dir=1,steps=48){
  const trunk=clump.getObjectByName('trunk'),[end,roll]=LIE[id],p0=trunk.position.clone(),lift=new Float32Array(steps+1),pts=[],v=new THREE.Vector3(),m=new THREE.Matrix4(),back=new THREE.Matrix4()
  const s=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
  function pose(p,up){
    const a=end*p,k=s((a-.35)/(end-.35))
    trunk.rotation.order='ZXY'; trunk.rotation.set(0,roll*k*dir,-a*dir)
    trunk.scale.set(1-.46*k,1,1-.46*k)
    trunk.position.set(p0.x+.58*Math.sin(a)*dir,p0.y+up,p0.z)
    return a
  }
  pose(0,0); trunk.updateMatrixWorld(true); back.copy(trunk.matrixWorld).invert()
  trunk.traverse(o=>{if(!o.isMesh)return;const P=o.geometry.attributes.position;m.multiplyMatrices(back,o.matrixWorld);for(let i=0;i<P.count;i++)pts.push(v.fromBufferAttribute(P,i).applyMatrix4(m).clone())})
  for(let i=0;i<=steps;i++){pose(i/steps,0);trunk.updateMatrix();let low=1e9;for(const q of pts)low=Math.min(low,v.copy(q).applyMatrix4(trunk.matrix).y);lift[i]=Math.max(0,.015-low)}
  pts.length=0; pose(0,0)
  return p=>{p=Math.min(1,Math.max(0,p));const x=p*steps,i=Math.min(steps-1,Math.floor(x));return pose(p,lift[i]+(lift[i+1]-lift[i])*(x-i))}
}
