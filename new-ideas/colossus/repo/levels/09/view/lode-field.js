// Two thin curtains pinch in at the feet and curl around the two doors.
// Their soft edges come from the alpha across each strip.
import * as T from 'three';
import {smooth} from './kit.js';

export function makeField(rig) {
  const N = 28, across = [-1,-.17,0,.17,1], vertices = 4*(N+1)*across.length;
  const xyz = new T.BufferAttribute(new Float32Array(vertices*3),3);
  xyz.setUsage(T.DynamicDrawUsage);
  const rgba = new T.BufferAttribute(new Float32Array(vertices*4),4);
  const geo = new T.BufferGeometry(), indices = [];
  for (let j=0;j<4;j++) {
    for (let i=0;i<=N;i++) {
      for (let l=0;l<5;l++) {
        const a = (j*(N+1)+i)*5+l;
        const arc = Math.sin(i*Math.PI/N);
        const alpha = (l===0||l===4 ? 0 : l===2 ? .98 : .36)*(.7+.3*arc);
        rgba.setXYZW(a,.065+.2*arc,.95-.25*arc,.71+.29*arc,alpha);
        if (l && i) indices.push(a-6,a-5,a, a,a-1,a-6);
      }
    }
  }
  geo.setAttribute('position',xyz);
  geo.setAttribute('color',rgba);
  geo.setIndex(indices);
  const veil = new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,
    transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false}));
  veil.frustumCulled = false;
  veil.material.forceSinglePass = true;
  rig.add(veil);
  const toe = new T.Vector3();
  return (parts,x,y,t,open) => {
    veil.visible = open<.91;
    if (!veil.visible) return;
    veil.material.opacity = (.69+.09*Math.sin(t*4)+.34*Math.sin(open*Math.PI))*(1-smooth(.22,.91,open));
    let index = 0;
    for (const {arch,pole,s} of parts) {
      toe.set(-s*.93,-4.58*pole.scale.y,0).applyQuaternion(pole.quaternion)
        .add(pole.position).applyQuaternion(arch.quaternion).add(arch.position);
      const dx=x-toe.x, dy=y-toe.y, distance=Math.max(1,Math.hypot(dx,dy));
      const nx = -dy/distance, ny = dx/distance;
      for (let j=-1;j<=1;j+=2) {
        // Come back together inside the shell. Flatten the inside
        // arc when both poles are directly under the suspended doors.
        const curve = j*(.54+.15*distance)*(.54+.46*Math.abs(ny))+.095*Math.sin(t*3+s);
        const intact = 1-smooth(0,j<0?.72:.97,open);
        for (let i=0;i<=N;i++) {
          const u = i/N*intact;
          const bend = curve*Math.sin(u*Math.PI);
          const width = (.26+.079*Math.cos(8*u-3*t))*(1-open*i/N);
          for (const lane of across) {
            const h = bend+width*lane;
            xyz.setXYZ(index++,toe.x+dx*u+h*nx,toe.y+dy*u+h*ny,-2.36);
          }
        }
      }
    }
    xyz.needsUpdate = true;
  };
}
