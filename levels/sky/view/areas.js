// The Sleeping Hills: the colours of its hours, and how light and air change along the road. The shared materials ask for the lands of level 1 by name: here they are zero.
const smooth = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
export const AREA_GLSL = ['arF', 'arN', 'arW', 'arS', 'arA', 'arG', 'arL', 'arP'].map(n => `float ${n}(float x){return 0.;}`).join('') + '\n';
// Colours of an hour: top, middle, horizon, cloud, sun, its strength, light from above, from below, both, mist, exposure
export const HOURS = {
  day: ['#578ca8', '#85b3c2', '#ffdbb1', '#fff1e2', '#ffdcb0', 3.35, '#cfe2f4', '#c7a9b8', 1.1, '#eccdbc', 1.02],
  dusk: ['#5a6aa0', '#c79bb4', '#ffb184', '#ffd2b8', '#ffa66e', 3.4, '#c3b2dc', '#a07f96', 0.95, '#d8a5a0', 1.03],
  night: ['#192645', '#394973', '#8788ac', '#5c6e94', '#bcd0ff', 1.5, '#7a90d0', '#4c4868', 1.0, '#4c5a8c', 1.2]};
// grove: the pink trees (WOODS in the rules). lap: the land of the boss.
export const KEYS = ['grove', 'lap'], MIST = {grove: [22, 110], lap: [30, 150]}, OPEN = [26, 130]; // where the haze begins and closes
export const MOODS = {grove: ['#6aa2be', '#a0cddb', '#ffc8a8', '#fff0e6', '#ffd8b0', 4, '#d4dcf2', '#cda6b8', 1.08, '#efc9c4', 1.02], lap: ['#5f98ba', '#9ccfe0', '#ffd2a2', '#fff4e4', '#ffe0b4', 3.5, '#d6e6f6', '#ccaeb8', 1.12, '#f0d2bc', 1.0]};
export function weigh(k,x) {
  if(k==='lap')return smooth(236,248,x);
  let weight=0;
  for(const w of WOODS){
    const a=w[0]*.05,b=w[1]*.05;
    weight=Math.max(weight,smooth(a-5,a+5,x)*(1-smooth(b-5,b+5,x)));
  }
  return weight;
}
export const MODELS = [], glows = () => {}, plantAreas = () => ({halls: [], tear() {}, update() {}});
export const DISC=`
  float r=distance(q,sunD);
  vec3 luna=normalize(vec3(-.18,.138,-1.));
  float a=distance(q,luna),b=distance(q,luna+vec3(.009,.009,0.));
  c+=vec3(1.,.88,.59)*(1.-night)*(1.-red)*smoothstep(.085,.18,abs(sunD.x+.18))*
    ((1.-smoothstep(.024,.025,a))*smoothstep(.025,.026,b)+.16*exp(-32.*a));
  #ifdef CLEAR_SUN
    c*=1.-.19*(1.-night)*smoothstep(.033,.035,r)*(1.-smoothstep(.04,.088,r));
    vec3 dayDisc=vec3(4.55,3.76,2.48);
    float halo=mix(.023,.046,night);
  #else
    vec3 dayDisc=vec3(8.,6.85,4.3);
    float halo=.046;
  #endif
  c+=(1.-red)*mix(dayDisc,vec3(1.7,2.1,3.),night)*
    (1.-smoothstep(.033,.034,r)+halo*exp(-39.*abs(r-.034)));
`;
