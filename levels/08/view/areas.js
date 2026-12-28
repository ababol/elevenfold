// Bubble Trench: its colours, and how light and distance change along the road. This file has the same names as level 1's (its gardens): the shared view and materials ask for them.
const smooth = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
export const AREA_GLSL = ['arF', 'arN', 'arW', 'arS', 'arA', 'arG', 'arL', 'arP'].map(n => `float ${n}(float x){return 0.;}`).join('') + `
uniform vec4 uTrenchGates;
float gateDistance2(float x){
  vec4 d=x-uTrenchGates;
  vec2 pair=min(d.xy*d.xy,d.zw*d.zw);
  return min(pair.x,pair.y);
}
`;
// Colours of an hour: top, middle, horizon, cloud, sun, its strength, light from above, from below, both, distance, exposure
export const LOOK = {
  hours: {
    day: ['#0c1a66', '#1f4ab4', '#2f74d2', '#2a5fc4', '#d3eeff', 4.9, '#b7b4ff', '#c98ac4', 1.2, '#2a5cc4', 1.17],
    dusk: ['#120f4e', '#3a2f94', '#7a52b4', '#4a3a9c', '#ffc9a0', 3.1, '#a99af0', '#b0749c', 1.08, '#3a3da8', 1.16],
    night: ['#060a2c', '#10235c', '#1d4484', '#173468', '#9cc8ff', 1.6, '#6f86dc', '#4c4684', 1.02, '#142a68', 1.22]},
  deep: ['#0a1352', '#183b96', '#2560b4', '#1f4ca8', '#bfe4ff', 4.1, '#a49fee', '#a775b0', 1.16, '#2049a8', 1.16], nest: ['#0e2074', '#2456c4', '#3c86e0', '#326fd4', '#e0f3ff', 5.1, '#c2bfff', '#d294c6', 1.18, '#2f66d0', 1.12],
  sand: ['#d8c4cf', '#f8e8de', '#b09cc0', '#7f7cb4'], wet: '#7d6a92', stone: ['#8d8198', '#bdaebb', '#3b3458'], rock: '#3a3f6a', grown: '#6a5aa8', mist: '#4a86e0', shaft: '#5aa6ff'};
// A place of its own behind every wall (Arnaud, 25 December 2026: shorter, "while keeping diversity"): from, to in metres, and the colour its light gives the ground and all that stands there.
export const PLACES = {kelp: [68, 124, '.80,1.12,.98'], shells: [127, 146, '1.10,.93,1.16'], ships: [149, 187, '1.18,1.0,.84'], coral: [191, 234, '1.20,.94,1.0'], nest: [243, 340, '.92,.92,1.12']};
export const KEYS = Object.keys(PLACES), OPEN = [26, 88], MIST = {kelp: [20, 74], shells: [26, 88], ships: [22, 84], coral: [28, 96], nest: [28, 96]}; // MIST, OPEN: where the blue begins and closes
export const MOODS = { // the same list as an hour
  kelp: ['#07283f', '#11616e', '#2a9a90', '#1a7a7c', '#d6ffe8', 4.3, '#9cd2d0', '#8fa0b4', 1.18, '#156a78', 1.17],
  shells: ['#1c1262', '#4a35b0', '#7a5ad2', '#5a42bc', '#eadcff', 4.7, '#c0b0ff', '#cf92c8', 1.2, '#4634ac', 1.17],
  ships: ['#1a1248', '#54308a', '#b0688c', '#7c4a90', '#ffd9b0', 4.6, '#c9a8e0', '#cc8f98', 1.16, '#5c3a8c', 1.16],
  coral: ['#0a3f80', '#1c80b4', '#58bcd0', '#3c9cc4', '#fff0e0', 5.1, '#c0dcff', '#e0a8b8', 1.2, '#2380b0', 1.15],
  nest: LOOK.nest};
const span = (a, b, _, x) => smooth(a - 3, a + 3, x) * (1 - smooth(b - 3, b + 3, x)); // each fades into the next over 6 m
export const weigh = (k, x) => PLACES[k] ? span(...PLACES[k], x) : 0;
export const HOURS = LOOK.hours, MODELS = [], glows = () => {}, plantAreas = () => ({halls: [], tear() {}, update() {}}); // no gardens to plant

// Cool reflected light under the shells. The water colour is applied at camera depth.
const depths = (palette, middle, fog, above, below, power) => {
  const p = palette.slice();
  p[1] = middle; p[9] = fog; p[6] = above; p[7] = below; p[8] = power;
  return p;
};

// Keep the outer hull in shade. Light from each pane reaches its own trim in the shared glow.
const cabinLight = `
  if(ki!=17 && ki!=14 && ki!=18 && ki!=13){
    float skyward=smoothstep(-.24,.92,vUp);
    vec3 hull=mix(vec3(.54,.58,.76),vec3(.92,.97,1.),skyward);
    outgoingLight*=mix(vec3(1.),hull,smoothstep(.3,2.4,-vWP.z));
    outgoingLight*=1.-.42*smoothstep(5.5,10.,-vWP.z);
    outgoingLight*=1.+.22*smoothstep(.014,.075,outgoingLight.g);
    // Painted boards stay dark and brown by day, so that the windows carry the front.
    if(ki==5) outgoingLight*=mix(vec3(.72,.74,.60),vec3(1.),skyward);
    outgoingLight+=vec3(.006,.004,.009)*(1.-uBlood);
    outgoingLight+=vec3(.006,.011,.016)*(1.-uLocal.x);
  }`;

// These are the level's actual solid batches. Kelp fronds and saffron sponges use enamel.
function submerged(tag) {
  if (tag === 'far') return 'outgoingLight*=vec3(.54,.75,.88);';
  if (tag === 'soft' || tag === 'tall') return `
    float tip=smoothstep(.1,${tag === 'soft' ? '3.8' : '7.'},vP.y);
    float openLeaf=clamp(.19+.51*tip+.37*vUp+.21*grazing,0.,1.);
    outgoingLight*=mix(vec3(.28,.39,.59),vec3(1.26,1.31,1.27),openLeaf);
    outgoingLight+=vec3(.012,.065,.092)*grazing*tip*(1.-.85*uBlood);`;
  if (tag === 'sea') return `
    float high=smoothstep(-.28,.86,vUp);
    if(ki==19){
      outgoingLight*=mix(vec3(.31,.38,.63),vec3(1.19,1.14,1.31),high);
      outgoingLight+=vec3(.024,.09,.16)*grazing*(.5+.5*high);
      outgoingLight+=vec3(.06,.018,.02)*smoothstep(145.,153.,vWP.x)*(1.-smoothstep(183.,191.,vWP.x));
      outgoingLight+=uBlood*(.35+.65*high)*vec3(.82,.84,1.32)*base;
    }else if(ki==0){
      float lip=smoothstep(.06,1.3,vP.y);
      outgoingLight*=mix(vec3(.51,.32,.5),vec3(.99,.88,.86),lip*(.5+.5*high));
      outgoingLight+=diffuseColor.rgb*vec3(.084,.065,.09)*(1.-.78*high)*(1.-.65*uNight);
      if(diffuseColor.r>diffuseColor.b*1.25)
        outgoingLight=base*vec3(1.65,1.62,1.65)+vec3(.093,.038,.036+.058*smoothstep(.45,1.5,base.r));
    }else{
      outgoingLight*=mix(vec3(.3,.34,.55),vec3(.72,.79,.91),high);
      if(ki==9 || ki==5) outgoingLight+=uBlood*(.42*base+vec3(.093,.08,.07)*diffuseColor.rgb);
      if(ki==5) outgoingLight+=vec3(.068,.041,.059)+.06*(1.-high)*base;
    }`;
  return cabinLight;
}

export const NEW_LIGHT = true; // false: the level is drawn as before the new light
export const FINE = {
  hush: 1.6, catapult: 1.15, frame: 0.5, // the Eye, the catapult and the gate after sunset
  dusky: true, // the evening here keeps the ordinary light
  place: ({hour, red}) => Math.max(1 - smooth(.2, 1.39, hour), smooth(1.45, 2, hour)) * (1 - red), boss: {asleep:0, awake:0, fallen:0},
  hours: {
    day: depths(HOURS.day, '#103d90', '#154897', '#afdfff', '#8265a4', 1.12),
    dusk: depths(HOURS.dusk, '#29247f', '#2c2d86', '#998dee', '#914779', .96),
    night: depths(HOURS.night, '#0b2052', '#0d295e', '#668fe6', '#363765', .93)
  },
  moods: {
    ships: depths(MOODS.ships, '#332070', '#382276', '#adcaff', '#89618b', 1.07),
    kelp: depths(MOODS.kelp, '#094658', '#095264', '#98d7ef', '#536b87', 1.09),
    shells: depths(MOODS.shells, '#352686', '#302680', '#a8abff', '#995fac', .95),
    coral: depths(MOODS.coral, '#125889', '#11659a', '#9cd6ff', '#987caa', .98)
  },
  air: {strength:0}, environment:.54,
  // Keep the quieter blues in the trench and recover detail in the wreck's dark timbers.
  calm:.13, shadows:.54,
  curve: {glow:.78, threshold:.81, saturation:.97, vignette:.86},
  figures:.95,
  flags: {day:[.055,.084,.225], dusk:[.055,.084,.225], night:[.262,.205,.226], red:[.43,.13,.165]},
  lamps: {boost:.26, pool:.42, reach:1.23, tint:'#ffbd69', colour:[1,.55,.21]},
  water: {ripple:.42, brightness:.82, tint:[.70,1.03,1.12], mirror:[.81,.94,1.]},
  red: {strength:.62, solid:[.98,.67,.91]},
  glsl: {
    recess: 'lit=.49+.51*lit;',
    // Deeper blue between the warm reflections, with the peaks left intact.
    water: `colour.r*=mix(.12,1.54,smoothstep(.015,.21,colour.r));
      // By night the lit windows lie orange in the water and pale things stay cream.
      float late=1.-smoothstep(.42,.62,tint.r),ember=smoothstep(.25,.65,(base.r-base.b)/max(base.r,.004));
      colour=mix(colour,base*mix(vec3(1.06,.96,1.04),vec3(1.08,.76,1.),ember),late);`,
    solid: submerged,
    // Keep dark folds against the bright lane and hold back the window light.
    grade: `
      float fold=1.-smoothstep(.065,.48,c.g);
      c*=1.-actor*(.03+.30*fold);
      c*=1.+.07*(1.-openNight)*(1.-uBlood)*(1.-smoothstep(.35,.8,c.g));
      c=max(vec3(0.),mix(vec3(dot(c,vec3(.21,.72,.07))),c,1.+.14*actor));
      // After sunset the gate and its pool are lit softly, more so under the red moon.
      float moonRed=smoothstep(0.,.72,uBlood);
      float stone=(1.-smoothstep(.02,.12,elevation))*(1.-smoothstep(2.,9.,d-road));
      sampleLight.rgb*=mix(vec3(1.),mix(mix(vec3(.72,.57,.62),vec3(.74,.72,.72),stone),vec3(.52,.41,.31),moonRed),gate*max(moonRed,smoothstep(0.,.4,openNight)));
      // A calm town at night, as Arnaud picked it: brown wood instead of wine red, quiet blue
      // paint, and paving that stays violet round the fire and the lamps.
      float evening=smoothstep(.45,1.,openNight)*(1.-moonRed),home=0.;
      if(evening>0.){
        float dry=smoothstep(-.30,-.20,elevation);
        evening*=1.-actor;
        home=evening*dry*(1.-pane)*(1.-gate)*(1.-sky)*(1.-smoothstep(22.,34.,d-road));
        float redWood=smoothstep(.25,.75,(c.r-max(c.g,c.b))/max(c.r,.004))*(1.-stone);
        float teal=smoothstep(.30,.70,(min(c.g*1.1,c.b)-c.r)/max(c.b,.004))*(1.-stone);
        vec3 quiet=mix(vec3(1.),mix(vec3(1.42,2.9,.92),vec3(1.04,1.16,1.02),smoothstep(.05,.30,c.r)),redWood)*mix(vec3(1.),vec3(1.7,.50,.58),teal);
        quiet*=mix(vec3(1.),vec3(.62,.63,.74),stone);
        quiet*=mix(vec3(1.),vec3(.80,.95,.84),stone*smoothstep(.12,.42,c.r));
        // Cloth beside a lamp stays cream.
        quiet*=mix(vec3(1.),vec3(.80,.78,1.12),smoothstep(.55,.72,c.g/max(c.r,.004))*smoothstep(.06,.16,c.r-c.b)*(1.-stone));
        c*=mix(vec3(1.),quiet,home);
        sampleLight.rgb*=mix(vec3(1.),mix(quiet,vec3(1.),.42),home);
        // The flags hang above the people, who share their mark.
        float cloth=actor*smoothstep(.45,1.,openNight)*(1.-moonRed)*smoothstep(3.,3.6,elevation)*smoothstep(.55,.72,c.g/max(c.r,.004));
        c*=mix(vec3(1.),vec3(.80,.78,1.12),cloth*smoothstep(.06,.16,c.r-c.b));
        // The water far behind keeps its blue.
        c*=mix(vec3(1.),vec3(1.,2.05,1.85),evening*max(sky,smoothstep(16.,34.,d-road)));
        c*=mix(vec3(1.),vec3(.45,1.22,1.),evening*max(sky,smoothstep(16.,34.,d-road))*smoothstep(.10,.22,c.b));
      }
      ordinaryLight=sampleLight.rgb*mix(vec3(1.),vec3(.91,1.13,.53),pane)+small.rgb*.245+large.rgb*.126;
      // The bars of the windows stand dark in front of the light.
      ordinaryLight=max(ordinaryLight-home*(small.rgb*.13+large.rgb*.05),ordinaryLight*.4);
      // By day a window is soft yellow, brightest in its middle: the blurred light is
      // fullest there. Its lattice, the wood and the roof edges keep out of the glow.
      float noon=1.-smoothstep(.0,.3,openNight);
      if(noon>0. && light>0.){
        float glazing=clamp(sampleLight.a-1.,0.,1.);
        float own=max(.05,sampleLight.r*smoothstep(.98,1.7,sampleLight.r));
        float middle=smoothstep(.15,.65,(.35*small.a+.65*large.a)/own);
        ordinaryLight*=mix(vec3(1.),mix(vec3(.56,.62,1.38),vec3(.68,.94,2.05),middle),glazing*noon);
        float beside=noon*(1.-pane)*(1.-actor)*(1.-gate);
        ordinaryLight-=beside*(small.rgb*.06+large.rgb*.05);
        ordinaryLight*=mix(vec3(1.),vec3(1.02,1.03,.76),beside*smoothstep(.1,.6,light));
      }`,
    ground: `
      // The low monsters need pale sand behind them, including the cast shadows.
      float lane=1.-smoothstep(1.6,4.9,abs(wp.z));
      float sandLight=(1.-mid)*lane*(1.-smoothstep(.85,2.4,wp.z))*(1.-.7*uLocal.y)*(1.-.7*uBlood);
      outgoingLight*=mix(vec3(.62,.71,.88),vec3(.98,1.04,1.01),lane);
      // Skylight catches the tops of the paving blocks, leaving the joints dark.
      outgoingLight*=mix(vec3(1.),vec3(.74,.57,.72),it*(1.-mid)*smoothstep(2.,4.,-wp.z));
      outgoingLight*=mix(vec3(1.),vec3(1.06,.87,1.27),mid);
      outgoingLight*=1.+it*smoothstep(.04,.19,gc.g)*mix(.35,.25,mid);
      outgoingLight*=1.-.44*smoothstep(1.88,2.24,wp.z);
      // Low shafts skim the sand behind the travellers. Retain the cast shadows.
      float outside=smoothstep(0.,4.,max(uTownL-wp.x,wp.x-uTownR));
      float dunes=outside*(1.-lane)*(1.-smoothstep(7.,13.,-wp.z))*step(wp.z,0.);
      outgoingLight*=1.+.46*sandLight+uShaft.z*(.32*sandLight+.88*dunes);
      // Project the street lamps onto the paving, the windows further back
      // and the gate lantern onto the lip just inside the canal.
      float lamp=.18+.82*uLocal.x;
      float street=warmSpill(wp);
      vec4 dx=wp.x-uCabins[0], dx2=wp.x-uCabins[1];
      vec4 dd=min(dx*dx,dx2*dx2);
      vec2 closePair=min(dd.xy,dd.zw);
      float dz=(wp.z+2.22)*.75;
      float cabin=max(0.,1.-.086*(min(closePair.x,closePair.y)+dz*dz));
      float front=max(0.,1.-.16*(gateDistance2(wp.x)+(wp.z-1.42)*(wp.z-1.42)));
      vec2 port=vec2(mod(wp.x+2.,4.)-2.,(wp.z+8.9)*.78);
      float rear=max(0.,1.-.27*dot(port,port))*it*step(.5,abs(wp.x)<uSpread?uStage:uFrom);
      float spill=.51*street+.46*cabin*cabin+.44*front*front+.14*rear*rear;
      outgoingLight+=vec3(1.,.51,.155)*lamp*spill*(.36+.84*gc);`
  }
};
