// The bank and its flowers read the same jump profile as the rules.
import * as T from 'three';
import {X, S} from './kit.js';
const capacity = 6; // Two standing folds plus those settling behind them.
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
