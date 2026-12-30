// Night Meridian: the colours of its sky at each hour, and the places and moments that change them. There are none of level 1's gardens here; this file says so in the words the shared view and materials ask for.
const smooth = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
export const RED_HIGH = 0.121; // leave a little sky above the bright rim
// A red turn still starts in the cool blue light of the observatory.
export const PALE = true;
export const SURFACES = {
  glsl: 'uniform float uSolar; uniform vec3 uSunDir; uniform vec4 uHours;',
  still: {shine: `
    if(uHours.x>0. && ki<10){
      // Low western light only catches faces turned towards the sun.
      float facing=max(0.,dot(normal,mat3(viewMatrix)*uSunDir));
      outgoingLight*=vec3(1.)+uHours.x*facing*vec3(.53,.055,-.26);
    }
    if(uHours.y>0.){
      if(vK==.25){
        // The silver crown takes cool blue skylight, but reflects olive
        // and deep green under the red moon. Preserve each leaf's relief.
        float lit=smoothstep(-.43,.77,vUp);
        float value=dot(outgoingLight,vec3(.67,.24,.09));
        vec3 olive=mix(vec3(.006,.042,.026),vec3(.28,.62,.183),lit)*(.13+1.85*value)*gLight;
        float crescent=1.-smoothstep(.0,.36,uHours.z);
        vec3 silver=mix(vec3(.59,1.22,1.29),vec3(.49,1.72,.92),crescent);
        outgoingLight*=mix(vec3(1.),silver,uHours.y);
        outgoingLight=mix(outgoingLight,olive,uHours.w);
      }else if(vK==.4375 && vUp>.5){
        outgoingLight*=mix(vec3(1.),vec3(.59,.87,1.36),uHours.y);
        // Cool the red paving in proportion to the light that reaches it.
        float stone=smoothstep(.002,.033,outgoingLight.b);
        outgoingLight+=uHours.w*vec3(.019,.059,.139)*gLight*(.28+.86*stone);
      }else if(ki==13){
        outgoingLight*=vec3(1.)+uHours.y*vec3(.0,.24,.10);
      }else if(ki==1){
        outgoingLight*=vec3(1.)+uHours.y*vec3(.13,.21,.08);
      }else if(ki==0 && vK>0.){
        float blue=smoothstep(.02,.17,diffuseColor.b-diffuseColor.r);
        // Full moonlight catches the brass above a darker enamel roof.
        float roof=uHours.z*(1.-uHours.w)*max(0.,vUp);
        outgoingLight*=mix(vec3(1.),vec3(.63,1.17,1.12)-roof*vec3(.29,.64,.41),uHours.y*blue);
        outgoingLight+=blue*gLight*(uHours.w*vec3(.008,.028,.031)+uHours.y*vec3(.0,.005,.009));
      }
    }
    if(uSolar>0. && ki==0 && vK>0. && vK!=.4375){
      // A low grazing reflection on enamel and silver willow only.
      float side=max(0.,dot(normal,mat3(viewMatrix)*uSunDir));
      float edge=1.-smoothstep(.0,.56,dot(normal,normalize(vViewPosition)));
      if(vK==.25){
        // Keep the undersides of the silver leaves deep green-blue.
        vec3 leaf=outgoingLight*vec3(.69,1.09,.49);
        leaf+=vec3(.0,.013,.002)*smoothstep(-.4,.45,vUp);
        outgoingLight=mix(outgoingLight,leaf,uSolar);
      }
      outgoingLight+=vec3(.20,.125,.043)*side*side*edge*uSolar;
    }
  `}
};
export const AREA_GLSL = ['arF', 'arN', 'arW', 'arS', 'arA', 'arG', 'arL', 'arP'].map(n => `float ${n}(float x){return 0.;}`).join('') + '\n';
export const MODELS = [], glows = () => {}, plantAreas = () => ({halls: [], tear() {}, update() {}});
// Colours of an hour: top, middle, horizon, cloud, moon, its strength, light from above, from below, both, haze, exposure.
// The town keeps its deep blue light under the sun. Violet dusk brings the crescent back.
export const LOOK = {
  hours: {
    day: ['#0b1650', '#1f4597', '#6b93dc', '#4d74c4', '#d2eaff', 3.7, '#a3c0ff', '#8a5f9c', 1.35, '#4568b4', 1.12],
    dusk: ['#140f48', '#43308a', '#a56fb4', '#6f55a8', '#ffc9a8', 2.9, '#b0a0f0', '#8a4f78', 1.25, '#6a4f9c', 1.12],
    night: ['#080c34', '#1c2c74', '#4c5aa6', '#38428a', '#ffd9a0', 2.1, '#8a9cf0', '#6a4a86', 1.25, '#2c3a80', 1.2]},
  far: ['#0e1250', '#2c3f98', '#7a86d8', '#5a64bc', '#d8e4ff', 3.6, '#aebcff', '#90609c', 1.35, '#4f5cb0', 1.12], // the land of the dragon, a little more violet
  dawn: ['#3f6fc0', '#8fb4e6', '#ffd2a4', '#ffd9c4', '#fff0d2', 4.2, '#cfe0ff', '#c08f88', 1.45, '#c3b4d0', 1.02], // after the dragon: morning
  heaven: ['#46489c', '#b878b4', '#ffb78c', '#f3a4ae', '#ffd9b0', 3.3, '#e2c6f6', '#d98a86', 1.3, '#c98fae', 1.02], // paradise, the party above everything: the sky of the first morning, peach and rose
  noon: ['#0a7fa6', '#3fb4bd', '#ffd07a', '#f7a24c', '#fff0c4', 4.4, '#c9f1ff', '#e2743c', 1.5, '#e9a65a', 0.98], // the other side of the world: burning noon
  drained: ['#081e2f', '#114650', '#ad5843', '#532c3b', '#ffc193', 2.12, '#cec6e3', '#ec7855', 1.25, '#6d303b', .85],
  eclipse: ['#030714', '#08142a', '#183257', '#0e1f3b', '#ffd9a8', 3.6, '#cfdcff', '#8a5a78', 1.45, '#142444', 1.14], // the last form of the dragon: it has swallowed the sun. A dark, plain blue, so that its burning seams and Sella stand out
  overgrow: '#2c6f86', flower: '#e8f0ff'};
// far: the last bridge. dawn: the boss is beaten (0 to 1, set by level.js).
export const KEYS = ['base', 'far', 'dawn', 'noon', 'drained', 'eclipse', 'heaven'], MOODS = {far: LOOK.far, noon: LOOK.noon, drained: LOOK.drained, eclipse: LOOK.eclipse, dawn: LOOK.dawn, heaven: LOOK.heaven}, MIST = {base: [30, 160], far: [30, 170], dawn: [40, 220], noon: [36, 210], drained: [30, 180], eclipse: [60, 260], heaven: [34, 150]}; // where the haze begins and closes. base: the whole bridge
export const morning = {k: 0, heaven: 0, noon: 0, eclipse: 0, drain: 0, heal: 0, flare: 0, pullX: 0, pullY: -1, duel: 0}; // drain: how much of its light the noon sun has lost to the dragon's beam, 0 to 1 (view/sunbeam.js). // duel: 1 while the dragon is awake or the last gate stands. noon: 1 on the other side of the world. // heaven: 1 while the party is open, view/paradise.js
// Colours mix in linear light. Ease away the last gold before the hold.
export const copper = () => morning.drain * (2 - morning.drain) * (calm ? .5 : 1);
export const weigh = (k, x) => k === 'drained' ? copper() * morning.noon * (1 - morning.heaven) : k === 'base' ? 1 : k === 'heaven' ? morning.heaven : k === 'eclipse' ? morning.eclipse * (1 - morning.heaven) : k === 'noon' ? morning.noon * (1 - morning.heaven) : k === 'dawn' ? morning.k * (1 - morning.heaven) : smooth(236, 250, x) * (1 - morning.k) * (1 - morning.heaven);

// The planet folds in the ordinary screen pass. Fade back to it along the
// last span, before the dragon wakes, and keep it through the final dawn.
// The view through the gate's glass by day: the same calm blue as the sky outside. lum: how bright, day: 1 by day, 0 from the evening on.
export const GATE_VIEW = `float blue=smoothstep(.01,.12,colour.b-colour.r);
  colour=mix(colour,mix(vec3(lum),colour,.9)*vec3(.74,.50,.45),blue*day);`;
export const NEW_LIGHT = true; // false: the level is drawn as before the new light
export const FINE = {
  catapult: 0.32, // the Eye, the catapult and the gate after sunset
  catapultDay: 0.24, // how bright its white paint is by day: as it comes it shone like a lamp here
  byHour: [1, 1, 1],
  arena: ({x}) => smooth(220, 243, x),
  boss: {asleep: 0, awake: 0, fallen: 0},
  air: {strength: .34, colour: '#254592', start: 5, height: 12},
  curve: {glow: .84, threshold: 1.02, saturation: .98, vignette: .8},
  // Keep the lapis blue while easing the strongest colours in the sky.
  calm: .073, shadows: .41,
  figures: {props: 1.19, actors: .84},
  // Keep the spill local to the posts. The glass retains its own glow.
  lamps: {pool: .57, reach: .66, boost: .06, tint: '#ffc76a'},
  flags: {day: [.054,.095,.35], dusk: [.054,.095,.35], night: [.56,.66,1.20], lampNight: [.86,.88,1.05], red: [.52,.095,.17]},
  red: {strength: .84, solid: [1.01,.71,.83]},
  water: {ripple: .5, brightness: .80, tint: [.85,.96,1], mirror: [1.28,1.26,1.19]},
  glsl: {
    // The decks, cupolas and tower bases all use lapis enamel. Below the
    // brass rail, blue light comes back up off the canal.
    solid: `
      float farTower=smoothstep(18.,32.,-vWP.z);
      float blood=smoothstep(.0,.84,uBlood);
      // After dark the lamp over the gate, the fire and the posts lie on the road as a wide,
      // soft amber glow in the grain of the paving, never as a white spot.
      if(uNight>0. && vUp>.7 && ki!=13){
        vec3 spot=reflectedLight.directSpecular;
        float gleam=sqrt(max(0.,max(spot.r,max(spot.g,spot.b))-.022));
        vec3 amber=vec3(1.,.52,.20)*(1.25*gleam/(1.+.6*gleam))*(.35+.65*gLight*gLight);
        vec3 stone=max(base-spot,diffuseColor.rgb*.30)*mix(vec3(1.),vec3(1.,.72,.42),min(1.,gleam*2.));
        vec3 soft=uNight*min(1.,gleam*2.8)*(stone+amber-base);
        base+=soft;
        outgoingLight+=soft;
      }
      // In the canal lamps and panes are as calm by day as over it (see noonday below).
      if(uCanal && litGlass)base*=1.-.38*uSolar*(1.-uHours.x)*(1.-uBlood);
      if(ki==13){
        // The shared renderer restores the authored light of warm panes.
        outgoingLight*=.74*(1.-.53*farTower);
      }else if(vK==1.125){
        // Keep the flush paving inlay out of the gilded trim lighting.
        outgoingLight=base;
      }else if(ki==1){
        // Broad sky reflection in the gold, including the vertical posts.
        float face=max(0.,dot(normal,vec3(-.44,.64,.62)));
        float gild=.006+.076*face*face*face*face+.016*max(vUp,0.);
        outgoingLight=(outgoingLight*vec3(.92,1.02,.76)+vec3(1.,.55,.105)*gild)
                      *vec3(1.,1.+.49*blood,1.)*(1.-.52*farTower);
      }else{
        float road=(1.-smoothstep(2.2,3.8,abs(vWP.z)))*(1.-smoothstep(.75,1.4,vWP.y));
        outgoingLight*=mix(.74,.87,road)*(1.-.28*farTower);
        if(vK==.4375 && vUp>.5){
          outgoingLight+=vec3(.177,.055,.009)*uHours.y*warmSpill(vWP)*gLight;
        }
        if(ki==0||ki==10){
          float low=(1.-smoothstep(.05,3.3,vWP.y))*smoothstep(-9.,1.8,vWP.z);
          float under=clamp(.65-.75*vUp,0.,1.);
          vec3 blue=mix(vec3(.004,.087,.25),vec3(.092,.008,.035),uBlood);
          bool building=vK==.0625||vK==.125||vK==.375;
          if(building){
            // Return the sky reflection to the enamel around the windows.
            outgoingLight=base*vec3(1.,1.09,1.31);
            // A trace of blue remains in the shaded lapis under the red moon.
            float lapis=smoothstep(.01,.12,diffuseColor.b-diffuseColor.r);
            outgoingLight.b+=blood*lapis*(.015+.025*max(normal.z,0.))*(1.-farTower);
            // Green panels below the little house's cupola.
            if(vK==.375){
              float wood=1.-smoothstep(1.18,1.65,vP.y);
              outgoingLight=mix(outgoingLight,base*vec3(.55,1.47,1.68),wood*blood);
            }
          }
          // The archers' posts sit behind the parapet. Keep canal blue off
          // the small peach lights recessed into their feet.
          float canal=building?1.-blood:1.;
          if(vK==.4375)canal*=1.-.85*blood;
          if(vK==.0625)canal*=.08;
          outgoingLight+=blue*under*low*(.28+.72*gLight)*canal;
          vec3 ray=reflect(-normalize(vViewPosition),normal);
          float ribbon=1.-smoothstep(.0,.13,abs(ray.y-.52+.17*ray.x));
          float glint=smoothstep(.979,.999,dot(ray,vec3(-.57,.61,.55)));
          // A second, smaller point of starlight in the polished facets.
          glint+=.77*smoothstep(.994,.9998,dot(ray,vec3(.36,.8,.48)));
          outgoingLight+=vec3(.16,.47,1.)*(.069*ribbon+.42*glint+.065*grazing)
                          *(1.-.8*uBlood)*(1.-farTower);
        }
      }`,
    // Let pale stone behind the walking lane sit below white hair and armour.
    grade: `
      float behind=smoothstep(1.7,3.1,d-laneDepth)*(1.-smoothstep(6.,10.,d-laneDepth));
      c*=1.-behind*(.27*smoothstep(.22,.64,dot(c,vec3(.25,.65,.1)))
                       +.055*openNight+.1*uBlood);
      const vec3 lum=vec3(.2126,.7152,.0722);
      // A narrow amber bounce on the material around the lamp, never
      // on people or the sky. The pane retains its highlight and bars.
      float moonlit=smoothstep(.55,1.,uHours.z)*(1.-uHours.w);
      float frame=(1.-actor)*(1.-gate)*(1.-pane)*surround;
      float localGold=(.012+.060*uHours.y*(1.-.89*smoothstep(1.7,3.8,elevation)))
                       *smoothstep(.033,.20,light);
      // By day the lamps and panes burn low: a calm peach glass and only a
      // breath of glow round it. At night they shine as before.
      // The evening lies in between.
      float noonday=(max(0.,uSolar-uHours.x)+.3*(uHours.x+max(0.,uHours.y-uHours.z)))*(1.-uBlood);
      ordinaryLight+=frame*vec3(1.,.43,.075)*localGold*(1.-.6*noonday);
      if(noonday>0.){
        vec3 halo=(small.rgb*clamp(small.a/max(small.r,.001),0.,1.)*vec3(.34)
                  +large.rgb*clamp(large.a/max(large.r,.001),0.,1.)*vec3(.33))*(noonday*.2);
        c=max(c*.25,c-halo*.42);
        ordinaryLight=max(ordinaryLight*.25,ordinaryLight-halo);
        float glassy=sqrt(clamp(sampleLight.a-1.,0.,1.))*(1.-actor);
        // Glowing flowers keep their pink, and the far towers their haze.
        float burn=max(ordinaryLight.r,.001);
        glassy*=smoothstep(1.05,1.4,ordinaryLight.g/max(ordinaryLight.b,.001))*smoothstep(.3,.8,burn)*(1.-smoothstep(road+9.,road+15.,d));
        // The dome's lantern is the brightest, the posts and lamps on the street are a step lower.
        vec3 peach=mix(vec3(.65,.415,.255),ordinaryLight*(.65/burn),.2)*min(1.06,pow(burn/2.2,.35))*mix(.93,1.,smoothstep(1.2,3.6,elevation));
        ordinaryLight=mix(ordinaryLight,peach,glassy*noonday);
      }
      // Ease the whole red sky together, across both clouds and moon.
      float level=dot(c,lum);
      c=mix(c,vec3(level),.064*uBlood*sky);
      // Bring the middle tones of cloth and armour forward at night.
      // Roll off towards both the dark outlines and the brightest highlights.
      if(actor>0.){
        // Preserve the dark silhouette against the daylight cloud bank.
        c*=1.-.22*actor*uSolar*(1.-smoothstep(.021,.116,level));
        float fill=.28+.36*openNight+.38*uBlood;
        c*=1.+actor*fill*smoothstep(.012,.13-.024*openNight,level)/(1.+level*1.8);
        // Hold the shaded side of faces and tunics against the lit posts.
        float shadeSide=1.-smoothstep(.045,.23,level);
        c*=1.-actor*uHours.y*(.24*smoothstep(.11,.68,level)+(.44-.25*uHours.w)*shadeSide);
        // A little reflected skylight in the deepest dyes.
        float peak=max(c.r,max(c.g,c.b));
        float silk=smoothstep(.02,.17,peak)*(1.-smoothstep(.42,1.3,peak));
        c=mix(c,vec3(peak),actor*silk*(.081*openNight+.070*uBlood));
      }
      // Keep the frame of the fan drawn against its lit panes at night.
      if(gate>0. && actor<.5)
        sampleLight.rgb*=mix(vec3(1.),vec3(.82,.72,.62),gate*uHours.y*(1.-pool)*(1.-moonlit));
      // After dark the gate is lit softly, more so under the red moon.
      sampleLight.rgb*=1.-gate*max(.24*openNight,.38*smoothstep(0.,.72,uBlood));
      // The blue glazed paving reflects the doorway light almost neutrally.
      if(pool>0. && actor<.5){
        sampleLight.rgb*=mix(vec3(1.),vec3(1.49,.89,.53),pool*uHours.y*(1.-.8*moonlit));
        float colour=pool*mix(.09,.045,uBlood);
        sampleLight.rgb=max(vec3(0.),mix(vec3(dot(sampleLight.rgb,lum)),sampleLight.rgb,1.+colour));
      }
      // The town after dark as Arnaud picked it: colours stay in the glass and on the wood, nothing burns beside a lamp.
      float calmN=smoothstep(.45,1.,openNight)*(1.-smoothstep(0.,.7,uBlood))*(1.-gate)*(1.-smoothstep(0.,.3,actor));
      float paving=calmN*(1.-pane)*smoothstep(-.35,-.15,elevation)*(1.-smoothstep(.03,.14,elevation))*(1.-smoothstep(road+1.6,road+2.8,d));
      vec3 calmTone=vec3(1.);
      ordinaryLight*=mix(vec3(1.),vec3(1.,.86,.66),calmN*pane);
      float lit=calmN*(1.-pane)*(1.-sky)*(1.-paving)*(1.-smoothstep(road+8.,road+14.,d))*smoothstep(.02,.12,c.r+ordinaryLight.r*.5-c.b);
      calmTone*=mix(vec3(1.),vec3(.70,.54,.48),lit);
      calmTone*=mix(vec3(1.),vec3(.62,.54,.62),paving*smoothstep(.02,.15,c.r+ordinaryLight.r-c.b));
      c*=calmTone; ordinaryLight*=calmTone; sampleLight.rgb*=mix(calmTone,vec3(1.),pool*.5);
    `,
    glass: `
      vec3 ray=reflect(-normalize(vViewPosition),normal);
      float glint=smoothstep(.966,.999,dot(ray,vec3(-.57,.61,.55)));
      glint+=smoothstep(.994,.9998,dot(ray,vec3(.36,.8,.48)));
      outgoingLight+=vec3(.22,.55,1.)*(.37*edge+.7*glint)*(1.-.8*uBlood);`
  }
};
