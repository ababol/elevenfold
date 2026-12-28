// One pool, shared by every impact. The front and rear of the expanding
// ellipse hug the rim. Only the two leading edges climb as the air rolls.
import * as T from 'three';
import {clamp01, smooth} from './kit.js';

export function makeDust(root) {
  const count = 44, step = Math.PI*2/count;
  const dust = new T.InstancedMesh(new T.DodecahedronGeometry(1,0),
    new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}),count);
  const puff = new T.Object3D(), tint = new T.Color();
  dust.frustumCulled = false;
  dust.visible = false;
  root.add(dust);
  for (let i=0;i<count;i++) {
    dust.setColorAt(i,tint.set(i%3 ? '#d2ad80' : '#f1dab3'));
  }
  return (age,at,width) => {
    dust.visible = age>0 && age<.87;
    if (!dust.visible) return;
    const k = clamp01(age/.87), travel = 1-(1-k)**3;
    dust.position.x = at;
    dust.material.opacity = .46*(1-smooth(.06,.91,k));
    for (let i=0;i<count;i++) {
      const a = i*step, x = Math.cos(a), z = Math.sin(a);
      const size = .77+.21*Math.cos(i*13.9);
      const rise = (.18+.66*Math.sin(k*2.7))*(.45+.66*x*x)*size;
      puff.position.set(x*(1.12+width*travel)+.17*Math.sin(i*71),rise*.66+.1,
                        z*(.6+1.68*travel)+.5);
      puff.scale.set((.8+.84*travel)*size,rise,.52*size);
      puff.rotation.set(i,0,.26*x*Math.sin(6*k+i));
      puff.updateMatrix();
      dust.setMatrixAt(i,puff.matrix);
    }
    dust.instanceMatrix.needsUpdate = true;
  };
}
