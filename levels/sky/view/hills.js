// The hills that rise under an arrow (rules/swell.js), as numbers every material of the cloud reads: the ground, what grows on it, the footprints. One place for all of them.
//   hills.update()          once a picture, from `swells`
//   HILLS                   for a vertex shader: float hillY(float x), how much higher the ground is at x, in metres
//   hillY(x)                the same for a program
import * as T from 'three';
import {X, S} from './kit.js';
const capacity = 10; // Four active summits and the folds still settling behind them.
export const uHills = {value: Array.from({length: capacity}, () => new T.Vector4(0, 0, 1, 0))};
export const HILLS = `
uniform vec4 uHills[${capacity}];
float hillY(float x){
  float y=0.;
  for(int i=0;i<${capacity};i++){
    vec4 h=uHills[i];
    float d=abs(x-h.x);
    if(d<h.z && h.y>y){
      float c=cos(1.570796327*d/h.z);
      y=max(y,h.y*c*c);
    }
  }
  return y;
}
`;
export function hillY(x) {
  let y=0;
  for(const h of uHills.value){
    const d=Math.abs(x-h.x);
    if(d<h.z && h.y>y)y=Math.max(y,h.y*Math.cos(Math.PI*.5*d/h.z)**2);
  }
  return y;
}
export function update() {
  for(let i=0;i<capacity;i++){
    const v=uHills.value[i],s=swells[i];
    if(s)v.set(X(s.x),s.up*s.high*S,SWELL.half*S,s.mode==='rise'?1:0);
    else v.set(0,0,1,0);
  }
}
// Around the exact walking profile, deeper folds roll outward and the last of the light clings to the arrow.
export function breath(scene,W,halo) {
  const clouds=W.cloud.batch(scene,capacity*27),lights=Array.from({length:capacity},()=>{
    const inner=halo('#ffa955',6),tip=halo('#ffcf69',1.8);
    scene.add(inner,tip);return {inner,tip};
  });
  return t=>{
    clouds.mesh.count=0;
    for(let i=0;i<lights.length;i++){
      const s=swells[i],{inner,tip}=lights[i];
      inner.visible=tip.visible=!!s;
      if(!s)continue;
      const x=X(s.x),u=s.up,h=u*s.high*S,hold=s.mode==='hold',tell=s.mode==='tell',rise=s.mode==='rise';
      const roll=hold?.07*Math.sin(t*2.8+x):0,hot=tell?1-s.t/SWELL.tell:rise?.83:hold?.15+.1*s.t/SWELL.hold:.22*u;
      inner.position.set(x,h*.67+.11,.98);inner.scale.setScalar(2.4+u*5);inner.material.opacity=hot*.69;
      tip.visible=!!s.a;tip.position.set(s.a?X(s.a.x):x,h+.52,.35);
      tip.scale.setScalar(1.35+hot);tip.material.opacity=hold?.08+.68*s.t/SWELL.hold:hot*.75;
      if(u<=.001)continue;
      const spread=(1-u)*(s.fast?1.4:2.4);
      for(let j=-2;j<=2;j++){
        const a=j*(1.21+spread*.42),riseY=h*(1-j*j*.185);
        clouds.put(x+a,riseY*.63-.32+roll,-.48+.08*j,4.7+spread,1.3+h*.84,5,hot);
        clouds.put(x+a*.82,riseY*.59-.3+roll,1.85+.08*j,4.5+spread,1.32+h*.72,5,hot*.7);
      }
      for(let j=-1;j<=1;j++){
        clouds.put(x+j*(1.84+spread*.61),h*(.29-.18*Math.abs(j))-.26+roll,2.1+j*.05,4.8+spread,1.12+h*.61,5,hot*.47);
      }
      // The upper roll follows the heel without stretching the little lobes on the face.
      for(let j=-1;j<=1;j++){
        const a=j*(1.33+.36*spread);
        clouds.put(x+a,h*(1-.23*Math.abs(j))-.61+roll*.48,1.43+j*.084,3.8+spread*.55,1.64+.1*j,5,hot*.86);
      }
      if(rise||s.mode==='sink')for(let j=0;j<10;j++){
        const side=j%2?1:-1,k=rise?u:1-u,size=Math.sin(Math.PI*k)*(.6+.13*j);
        if(size>.03)clouds.put(x+side*(1.5+2.7*k+.5*Math.sin(13*j)),.3+h*.54+size*.7,.71+j*.07,size,.56*size);
      }
    }
    clouds.done();
  };
}
