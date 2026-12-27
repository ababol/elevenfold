// The menu looks across a high fold of the beard. A golden sprig rises and falls with the sleeper.
import * as T from 'three';
import {newPerson} from './people.js';
import {uHills} from './hills.js';
import {shared} from './mat.js';
import {leave} from '../title/title.js';
import {smooth,rnd} from './kit.js';
const AT=262, V=new T.Vector3(), path={sun:.375,moon:0,high:null,wide:.4};
const pose={time:0,face:-1,mode:'stand',yaw:.68,wind:.8};
export async function openTitle({scene,camera,renderer,screen,sky,lamps,W,land,still,quality,light}) {
  sky.title=true;
  const hidden=scene.children.filter(o=>o.visible&&!land.has(o)&&!lamps.includes(o));
  for(const o of hidden)o.visible=false;
  for(const l of lamps)l.intensity=0;
  const group=new T.Group(),sella=newPerson('sella');
  scene.add(group,sella.root);
  W.clearFalls();W.trees([],()=>false);W.stand(AT,35);W.lay(AT,38);
  W.update(AT,null,quality.near,quality.coarse,0);
  for(const v of uHills.value)v.set(0,0,1,0);
  for(const f of W.cloud.uniforms.feet.value)f.w=0;
  const bank=W.cloud.batch(group,54);
  // A scalloped front edge hides the bottom of the rising fold during the camera push.
  for(let i=-5;i<=5;i++){
    bank.put(AT+i*.98,.22-.053*i*i,1.22+rnd(i,7)*.4,3.8,2.38+.36*rnd(i),5,.12);
    bank.put(AT+i*1.02,-.64,1.76+rnd(i,7)*.38,4,3.44);
  }
  for(let i=-3;i<=3;i++)
    bank.put(AT+i*1.29,.93-.071*i*i,1.69+.02*i,3.59+1.33*rnd(i,4),1.55+rnd(i,3)*.37,5,.08);
  for(let i=0;i<8;i++){
    const x=AT+5+i*2.8;
    bank.put(x,2.1+2.3*Math.sin(i*.55)+rnd(i),-24+i*.18,11+3*rnd(i),8+3*rnd(i,3),3);
    bank.put(x,1.2+1.57*Math.sin(i*.51),-21+i*.34,7,6,3);
  }
  const leaves=new T.InstancedMesh(new T.SphereGeometry(1,9,6),new T.MeshStandardMaterial({color:'#edb357',metalness:.45,roughness:.36,emissive:'#653507'}),20);
  const d=new T.Object3D();
  for(let i=0;i<5;i++){
    bank.put(AT+9.4+i*1.52,4.19+i*.25,-18.34+i*.12,5.34,3.94,3);
  }
  bank.done();
  for(let i=0;i<16;i++){
    const u=i>>1;
    d.position.set(AT+10.27+u*.77,4.72+u*.23+(i%2)*.55,-18.7);
    d.rotation.z=i%2?.88:-.04;d.scale.set(.89,.16,.29);d.updateMatrix();leaves.setMatrixAt(i,d.matrix);
  }
  const pearl=new T.Color().setRGB(6.4,7.52,14.37);
  for(let i=0;i<4;i++){
    d.position.set(AT+10.54+i*1.54,5.05+i*.46,-17.61);
    d.scale.setScalar(.23);d.updateMatrix();
    leaves.setMatrixAt(16+i,d.matrix);leaves.setColorAt(16+i,pearl);
  }
  group.add(leaves);
  let clock=0,gone=-1;
  return {
    on(event){if(event==='play')gone=0;},life:{},
    draw(dt){
      if(!still)clock+=dt;
      if(gone>=0)gone+=dt;
      const t=clock,breath=Math.sin(t*.67+1.23),rise=1.38+.086*breath;
      leaves.position.y=.46*breath;
      shared.uTime.value=t;shared.uWind.value=still?0:.45;shared.uTownL.value=shared.uTownR.value=-1e3;
      shared.uStage.value=shared.uFrom.value=0;shared.uCam.value=AT;
      const wide=camera.aspect>1,sway=Math.sin(t*.13)*.23,fly=smooth(0,leave,gone);
      camera.fov=wide?37:52;
      camera.position.set(AT-2.45+sway,2.22+fly,6.42-fly*2.4);
      camera.lookAt(AT+(wide?-1.49:.12),2.65+fly,-2);
      camera.updateProjectionMatrix();camera.updateMatrixWorld();
      W.spin(t);uHills.value[0].set(AT,rise,4.6,0);
      sella.root.position.set(AT,rise,0);sella.z=0;pose.time=t;sella.update(dt,pose);
      const now=light(AT,.19,path);
      sella.lit(camera,renderer,V.set(AT,rise+.9,0),now);
      screen.last.uniforms.white.value=fly;screen.apart(camera,0,now);screen.render(scene,camera);
    },
    end(){
      sky.title=false;
      group.removeFromParent();sella.root.removeFromParent();
      leaves.geometry.dispose();leaves.material.dispose();leaves.dispose();bank.mesh.geometry.dispose();bank.mesh.dispose();
      for(const o of hidden)o.visible=true;
    }
  };
}
