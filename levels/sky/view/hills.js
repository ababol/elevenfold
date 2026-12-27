// The hills that rise under an arrow (rules/swell.js), as numbers every material of the cloud reads: the ground, what grows on it, the footprints. One place for all of them.
//   hills.update()          once a picture, from `swells`
//   HILLS                   for a vertex shader: float hillY(float x), how much higher the ground is at x, in metres
//   hillY(x)                the same for a program
import * as T from 'three';
import {X, S} from './kit.js';
export const uHills = {value: Array.from({length: 6}, () => new T.Vector4(0, 0, 1, 0))}; // x in metres, height now in metres, half its width in metres, 1 while it rises
export const HILLS = 'uniform vec4 uHills[6];float hillY(float x){float y=0.;for(int i=0;i<6;i++){float d=min(1.,abs(x-uHills[i].x)/uHills[i].z),c=cos(d*1.5707963);y=max(y,uHills[i].y*c*c);}return y;}\n';
export const hillY = x => { let y = 0; for (const h of uHills.value) { const d = Math.min(1, Math.abs(x - h.x) / h.z), c = Math.cos(d * Math.PI / 2); y = Math.max(y, h.y * c * c); } return y; };
export function update() { uHills.value.forEach((v, i) => { const s = swells[i]; if (s) v.set(X(s.x), s.up * s.high * S, SWELL.half * S, s.mode === 'rise' ? 1 : 0); else v.set(0, 0, 1, 0); }); }
