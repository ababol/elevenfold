// The Sleeping Hills: the colours of its hours, and how light and air change along the road. The shared materials ask for the lands of level 1 by name: here they are zero.
const smooth = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
export const AREA_GLSL = ['arF', 'arN', 'arW', 'arS', 'arA', 'arG', 'arL', 'arP'].map(n => `float ${n}(float x){return 0.;}`).join('') + '\n';
// Colours of an hour: top, middle, horizon, cloud, sun, its strength, light from above, from below, both, mist, exposure
export const HOURS = {
  day: ['#679bc9', '#84b6df', '#b6d6f4', '#cfe9ff', '#ffdcb0', 3.35, '#cfe2f4', '#c7a9b8', 1.1, '#b7d0eb', 1.02],
  dusk: ['#445e91', '#8699c9', '#d2bdcc', '#ffd2b8', '#ffa66e', 3.4, '#c3b2dc', '#a07f96', 0.95, '#d8a5a0', 1.03],
  night: ['#14284a', '#304574', '#637fb2', '#5c6e94', '#bcd0ff', 1.5, '#7a90d0', '#4c4868', 1.0, '#4c5a8c', 1.2]};
// grove: the pink trees (WOODS in the rules). lap: the land of the boss.
export const KEYS = ['grove', 'lap'], MIST = {grove: [22, 110], lap: [30, 150]}, OPEN = [26, 130]; // where the haze begins and closes
export const MOODS = {grove: HOURS.day, lap: HOURS.day};
export function weigh(k,x) {
  if(k==='lap')return smooth(236,248,x);
  let weight=0;
  for(const w of WOODS){
    const a=w[0]*.05,b=w[1]*.05;
    weight=Math.max(weight,smooth(a-5,a+5,x)*(1-smooth(b-5,b+5,x)));
  }
  return weight;
}
// By day the panes keep their bars and a soft gradient. They light up with the evening.
export const SURFACES = {glsl: '', still: {shine: `
    if(ki>=10 && ki<=13){
      float awake=smoothstep(.0,.3,uNight);
      outgoingLight*=mix(vec3(.50,.52,.58)*(.86+.2*smoothstep(-.4,.8,vP.y-floor(vP.y))),vec3(1.),awake);
    }`}};
// The pink trees and the land of the boss only change the light by day.
export const BASE = {weight: (k, dusk, night) => (1 - dusk) * (1 - night)};
export const NEW_LIGHT = true; // false: the level is drawn as before the new light
export const FINE = {
  byHour: [1, 1, 1],
  arena: () => 1,
  boss: {asleep: 1, awake: 1, fallen: 1},
  catapult: .5,
  hours: {
    day: ['#3a8ae6', '#6fb9fd', '#c6e6ff', '#fbfdff', '#fff5e4', 4.4, '#bfdcff', '#bfb0dc', 1.02, '#94c8ff', 1.03],
    dusk: ['#3a3d82', '#a06fa6', '#ffb093', '#ffb59c', '#ff9c60', 3.7, '#b49fdb', '#9c6c8b', .98, '#b983a6', 1.03],
    night: ['#0b1a43', '#25418a', '#6582c6', '#6c84c2', '#bcd4ff', 2.0, '#6c8adb', '#48487a', 1.0, '#2b3f80', 1.2]
  },
  moods: {grove: null, lap: null},
  sunset: .3, environment: .5,
  calm: .02, shadows: .2,
  air: {strength: .85, start: 5, height: 11},
  curve: {threshold: 1.1, glow: .8, vignette: .7},
  figures: {actors: 1, props: .9},
  lamps: {tint: '#ffc06a', boost: -.25, pool: .3, reach: .7, haloNight: .4, windows: [2.0,1.42,.78]},
  flags: {lampDay: [.97,.955,.93]},
  red: {strength: .8},
  // As vivid as the painting Arnaud picked (28 December 2026): clear blue, strong rose, white clouds.
  glsl: {grade: `
    float grey=dot(c,vec3(.2126,.7152,.0722));
    c=max(vec3(0.),mix(vec3(grey),c,1.24-.12*uBlood));
    c*=mix(vec3(1.),mix(vec3(1.,.99,1.05),vec3(.97,1.,1.09),smoothstep(.45,.85,grey)),daylight);`}
};
export const MODELS = [], glows = () => {}, plantAreas = () => ({halls: [], tear() {}, update() {}});
export const DISC=`
  // Measured on the picture plane, so that the disc stays round near the edges.
  float r=q.z<-.01 ? distance(q.xy/-q.z,sunD.xy/max(.01,-sunD.z)) : 9., pale=1.-smoothstep(0.,.35,red);
  // The moon stays up by day too, asleep over the hills (Arnaud, 28 December 2026). It leaves room for the sun as that passes.
  #ifdef FINE_SKY
    // This floor has no land at the horizon: the sunset goes on below it and fades to rose.
    if(q.y<=0.)c=mix(c,vec3(2.62,.80,.24),uEmber*.94*uFine*smoothstep(-.26,.0,q.y));
    // Rose instead of orange low in the sky, so that Zeus's arm keeps its edge in front of it.
    c*=mix(vec3(1.),mix(vec3(.80,.62,2.1),vec3(.95,.95,1.15),smoothstep(.02,.24,q.y)),uEmber*uFine*(1.-red));
  #endif
  // Clear blue by day; a deep blue night in which the clouds stand light, also beside the moon.
  c*=mix(vec3(1.10,1.20,1.34),vec3(1.),max(night,smoothstep(0.,.6,warm)));
  c*=mix(vec3(1.),mix(vec3(.55,.56,.70)*pow(max(c.g,.004)/.063,-.434),vec3(1.),smoothstep(.34,.7,c.r)),night*pale); // not the stars
  vec3 luna=normalize(vec3(-.18,.138,-1.));
  float a=distance(q,luna),b=distance(q,luna+vec3(.009,.009,0.));
  c+=pale*(1.-night)*vec3(1.,.93,.76)*smoothstep(.085,.18,abs(sunD.x+.18))*
    ((1.-smoothstep(.024,.025,a))*smoothstep(.025,.026,b)+.14*exp(-32.*a));
  #ifdef CLEAR_SUN
    c*=1.-.19*(1.-night)*smoothstep(.026,.028,r)*(1.-smoothstep(.04,.088,r));
    vec3 dayDisc=vec3(4.2,3.5,2.3);
    float halo=mix(.05,.046,night);
    c+=pale*(1.-night)*vec3(.17,.14,.09)*exp(-r*13.);
  #else
    vec3 dayDisc=vec3(8.,6.85,4.3);
    float halo=.046;
  #endif
  float radius=mix(.027,.034,night);
  c+=pale*mix(dayDisc,vec3(1.7,2.1,3.),night)*
    (1.-smoothstep(radius-.001,radius,r)+halo*exp(-39.*abs(r-radius)));
`;
