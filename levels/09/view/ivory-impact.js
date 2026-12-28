// Two ground-hugging fans. The particles use the impact clock, including
// the first frame after a pause. One dynamic mesh is shared by both blows.
import * as T from 'three';
import {X, smooth} from './kit.js';
const {sin, cos, PI, max} = Math;
export function impact(scene) {
  const geo = new T.BufferGeometry(), indices = [], pieces = [];
  let n=0;
  for (const side of [-1,1]) {
    for(let i=0;i<24;i++) {
      const puff=i<9, sides=puff?12:5;
      pieces.push({side,n,sides,puff,i,seed:.5+.5*sin(37*i+side), travel:(i*17%23)/23});
      for(let j=0;j<sides;j++) {
        const a=n+1+j, b=n+1+(j+1)%sides;
        indices.push(n,a,b,a,b,a+sides,b,b+sides,a+sides);
      }
      n+=1+sides*2;
    }
  }
  const pos=new T.BufferAttribute(new Float32Array(3*n),3);
  const rgba=new T.BufferAttribute(new Float32Array(4*n),4);
  geo.setAttribute('position',pos); geo.setAttribute('color',rgba); geo.setIndex(indices);
  const mat=new T.MeshBasicMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,vertexColors:true});
  mat.forceSinglePass=true;
  const mesh=new T.Mesh(geo,mat);
  mesh.frustumCulled=false; mesh.visible=false; mesh.renderOrder=6; scene.add(mesh);
  const gold=[new T.Color('#fff1bd'), new T.Color('#d9955c')];
  const cold=[new T.Color('#d8fff9'), new T.Color('#5988ca')];
  return (b,age)=>{
    mesh.visible = b.phase<3 && age>=0 && age<.87;
    if (!mesh.visible) return;
    const silver=b.phase===2, colors=silver?cold:gold;
    mesh.position.set(X(b.landed),.09,1.1);
    for(const {n,side,seed,travel,i,sides,puff} of pieces) {
      const u=Math.min(1,max(0,(age-.065*travel)/((.46+.36*seed)*(silver?.48:1))));
      const d=(1-(1-u)**3), h=4*u*(1-u), r=puff?.75+seed*.89:.052+.085*seed;
      const x=side*((silver?.32:1.55)+d*((silver?.56:1.82)+travel*(silver?2.45:5.1)));
      const y=puff?.03+h*(.12+travel*.65):h*(.35+seed*(silver?1.66:1.55));
      const alpha=smooth(0,.085,u)*(1-smooth(.25,1,u));
      for(let j=0;j<=2*sides;j++) {
        const a=2*PI*(j-1)/sides, edge=j>sides;
        const rad=j===0?0:r*(edge?1:puff?.52:.81)*(silver?.62:1);
        const dx=cos(a)*rad, dy=sin(a)*rad;
        const c=colors[+(edge || (puff && i%3!==0))];
        pos.setXYZ(n+j,x+dx*(puff?1.82:1)+(!puff?side*dy*(1-2*u):0),
          max(.01,y+dy*(puff?.35+.58*u:silver?2.55:1)),.03*i);
        rgba.setXYZW(n+j,c.r,c.g,c.b,alpha*(puff?(edge?0:j===0?.67:.35):edge?.19:1));
      }
    }
    pos.needsUpdate=rgba.needsUpdate=true;
  };
}
