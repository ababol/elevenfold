// The Breathing Wood: its two looks, and how light and mist change along the road. The shared materials ask for the lands of level 1 by name: here they are zero.
const smooth = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
export const AREA_GLSL = ['arF', 'arN', 'arW', 'arS', 'arA', 'arG', 'arL', 'arP'].map(n => `float ${n}(float x){return 0.;}`).join('') + '\n';
// Colours of an hour: top, middle, horizon, cloud, sun, its strength, light from above, from below, both, mist, exposure
const LOOKS = {
  copper: {
    hours: {
      day: ['#6a6f9e', '#d3a39c', '#ffdcb0', '#ffe6cc', '#ffc48a', 4.6, '#dcc0d0', '#7d5f5e', 0.95, '#dfb09c', 1.04],
      dusk: ['#3d3266', '#a4566a', '#ff8f55', '#ffb08a', '#ff8648', 3.5, '#b493c4', '#6d4a52', 0.85, '#b56c66', 1.02],
      night: ['#0d1138', '#252f62', '#4c5a92', '#3f4a80', '#aebcff', 1.35, '#6a7cc8', '#372f4c', 0.95, '#2b3566', 1.18]},
    deep: ['#5b5f93', '#b98792', '#f7c49c', '#f5d3bb', '#ffb377', 3.9, '#c3a5c6', '#6a5058', 0.92, '#bd8f90', 1.04], nest: ['#7f86b4', '#e6bdae', '#fff0cf', '#fff3de', '#ffdcae', 5, '#ead2d6', '#8d6f68', 1, '#ecc9b0', 1.02],
    moss: ['#3c6464', '#5f8a7a', '#a3905f', '#4a4c68'], earth: ['#6a4c4a', '#94705c'], stone: ['#9c8c88', '#c9b5a4', '#4d4350'], fern: '#d8743f', fern2: '#8f3f4a', stem: '#6d3a35', leaf: ['#b5583a', '#c58a4c', '#a04f5e'], bark: '#b08c88', overgrow: '#3f6560', flower: '#9fb6ff', mist: '#e0ab98', shaft: '#ffcf96'},
  silver: {
    hours: {
      day: ['#5d8db4', '#8dbad4', '#d3e6ea', '#e6f1f4', '#fff0dc', 4.6, '#b2d2f4', '#8295a1', 1.1, '#7fa9c2', 1.02],
      dusk: ['#34466f', '#7d8fb2', '#e2c2b2', '#cfc0cc', '#ffcfa6', 2.8, '#a3b7da', '#56657a', 1.0, '#8fa3bf', 1.06],
      night: ['#0a1430', '#1b335a', '#48698a', '#3a567c', '#b2d0ff', 1.45, '#6288c0', '#2c4254', 1.0, '#29445f', 1.2]},
    deep: ['#4d7a9e', '#7aa6c0', '#bdd6de', '#d2e2e8', '#f4ecdf', 4.0, '#a2c4e6', '#74889a', 1.08, '#6a94ae', 1.05], nest: ['#6d9dbe', '#a2c8da', '#e0ecec', '#eef5f6', '#fff2dc', 4.8, '#c0d8f0', '#94a5ae', 1.1, '#8fb6ca', 1.0],
    moss: ['#4c6472', '#6a8a92', '#9fb8b4', '#40566c'], earth: ['#4c5661', '#74818a'], stone: ['#78828e', '#a9b3bb', '#343d4b'], fern: '#74b3b0', fern2: '#35707c', stem: '#2f4c5e', leaf: ['#3b6178', '#7d9ea6', '#2c4666'], bark: '#8f979f', overgrow: '#4a737c', flower: '#f2f7ff', mist: '#a9c6d6', shaft: '#ffe9c8'}};
export const LOOK = LOOKS[new URLSearchParams(location.search).get('look')] || LOOKS.silver;
// deep: the thick parts of the wood (WOODS in the rules). nest: the bright clearing where the boss lives.
// The disc clears the gallery at both ends and has a little sky above it at noon.
export const SUN_WAY = {low: .146, high: .183};
export const KEYS = ['deep', 'nest'], MOODS = {deep: LOOK.deep, nest: LOOK.nest}, MIST = {deep: [15, 84], nest: [26, 130]}, OPEN = [22, 108]; // where the haze begins and closes
export const weigh = (k, x) => k === 'nest' ? smooth(233, 246, x) : k === 'deep' ? Math.max(0, ...WOODS.map(([a, b]) => smooth(a * 0.05 - 5, a * 0.05 + 5, x) * (1 - smooth(b * 0.05 - 5, b * 0.05 + 5, x)))) : 0;
export const HOURS = LOOK.hours, MODELS = [], glows = () => {}, plantAreas = () => ({halls: [], tear() {}, update() {}});

export const NEW_LIGHT = true; // false: the level is drawn as before the new light
export const FINE = {
  hush: 1.15,
  byHour: [0, 1, 1],
  // Finish the fade before the Hydra can stir. The fern glade stays in moonlight.
  arena: ({x}) => smooth(226, 239.5, x),
  hours: {
    dusk: ['#363a58', '#5967b5', '#eb9caf', '#b199a5', '#ffcaa4', 3.1, '#a5b1d3', '#504f69', 1.21, '#3e4c78', 1.08],
    night: ['#091334', '#16305b', '#747fc0', '#465e91', '#bcdaff', 1.76, '#6793cc', '#294764', 1.16, '#304a82', 1.19]
  },
  moods: {
    deep: ['#293a69', '#45679a', '#a494ae', '#9c94b6', '#ffd2ae', 2.85, '#86abe0', '#384968', 1.17, '#38477a', 1.12]
  },
  // Keep most of the fill continuous as the shared reflection updates in steps.
  sunset: .17, environment: .29,
  calm: .015, shadows: .25,
  // Preserve the character light, with separate exposure for the Eye and equipment.
  figures: {actors: .94, props: .76},
  air: {strength: .19, start: 5, height: 9},
  curve: {threshold: 1.17, glow: .62, source: [1,.77,.53], vignette: .84},
  flags: {plain: [.95,.98,.98], dusk: [.175,.237,.59], night: [.255,.165,.105], lampNight: [.58,.60,.73], red: [.34,.175,.125]},
  // Keep the original street lights. The shared pass supplies the window glow.
  lamps: {tint: '#ffb781', boost: 0, pool: 0, haloNight: .82},
  water: {ripple: .41, brightness: .88, mirror: [.94,.95,.98]},
  red: {strength: .74, solid: [1.02,.67,1.04], foliage: [.04,.87,1.13]},
  glsl: {
    // The cedar rows already have broken light from the canopy in world.js.
    solid: tag => tag === 'cedar' ? `
      float ridge = smoothstep(.5,1.3,gLight)*(.22+.78*grazing);
      outgoingLight *= mix(vec3(.58,.62,.75),vec3(1.20,1.22,1.22),ridge);
      outgoingLight += ridge*mix(vec3(.045,.064,.095),vec3(.053,.006,.02),uBlood);
      float moon=smoothstep(.35,1.,uLocal.y);
      float farRow=smoothstep(14.,27.,-vWP.z);
      vec3 bark=mix(vec3(.24,.49,.94),vec3(.15,.79,.70),moon);
      bark*=1.-.33*farRow;
      vec3 edge=mix(vec3(.004,.027,.039),vec3(.0,.011,.009),moon);
      vec3 blue=outgoingLight*bark+edge*(1.-farRow)*(.28+ridge);
      // Keep the side of each bough in the same blue light as the trunk.
      float high=smoothstep(5.,10.,vWP.y);
      float bough=high*smoothstep(1.34,2.1,vWoodRadius);
      blue*=mix(vec3(1.),mix(vec3(.58,.65,.69),vec3(.54,.77,.71),moon),high*farRow);
      blue*=mix(vec3(1.),vec3(.68,1.12,.80),moon*farRow);
      // Reduce the sky bounce on the upper bark, keep the low ridges visible.
      blue*=1.-high*smoothstep(.032,.15,blue.g)*mix(.43,.34,moon);
      blue+=vec3(.002,.006,.010)*(1.-moon)*(1.-farRow)*(1.-high*.6);
      // Raking light picks up raised fibres even in the middle row.
      float crest=smoothstep(.91,1.23,gLight);
      // The broad face controls moonlight, the bark normal breaks up its edge.
      float facing=mix(normalize(vNormal).x,normal.x,.24);
      float rim=smoothstep(.42,.91,facing);
      blue*=clamp(1.+(.68-.48*bough)*(gLight-1.),.62,1.32);
      blue+=vec3(.001,.021,.029)*crest*(.58+1.12*farRow+.64*rim);
      blue*=mix(vec3(.74,1.10,1.00),vec3(.85,.78,.94),moon);
      blue*=mix(vec3(1.),vec3(.92,.86,.96),moon);
      blue+=vec3(.001,.075,.061)*moon*rim*(.15+.85*crest)*(1.-.7*farRow);
      float upper=smoothstep(-.1,.65,vUp);
      blue*=mix(vec3(1.),vec3(.86,1.20,.50),bough*(1.-moon));
      blue+=vec3(.009,.066,.003)*bough*upper*(1.-moon)*(.25+crest);
      outgoingLight=mix(blue,outgoingLight*vec3(.845,.90,1.20),smoothstep(0.,.74,uBlood));
    ` : `
      if(ki==15){
        float crown=smoothstep(1.4,5.1,vP.y);
        float tips=smoothstep(.03,.94,vUp)*(.14+.86*crown);
        outgoingLight*=mix(vec3(.41,.5,.68),vec3(1.28,1.39,1.22),tips);
        outgoingLight+=tips*vec3(.009,.039,.045);
        outgoingLight*=vec3(.57,1.15,1.09)*mix(.82,1.23,tips);
        // Keep the undersides of the firs cool even in the red ambient.
        vec3 needles=vec3(.009,.007,.012)+vec3(.012,.036,.03)*tips;
        needles+=vec3(.08,.2,.21)*dot(outgoingLight,vec3(.25,.6,.15));
        outgoingLight=mix(outgoingLight,needles,smoothstep(0.,.74,uBlood));
      }
      if(ki==3||ki==4||ki==5||ki==8)
        outgoingLight*=mix(.48,1.04,smoothstep(-.27,.98,vUp));
      // Hold back broad highlights on the wall and equipment behind the actors.
      if(ki!=13 && ki!=17 && ki!=15 && uArea>.5){
        float behind=smoothstep(.6,2.4,-vWP.z);
        outgoingLight*=1.-.24*behind*smoothstep(.17,.95,outgoingLight.g);
      }
      float moon=smoothstep(.35,1.,uLocal.y);
      if(ki==3||ki==4||ki==8){
        vec3 stone=mix(vec3(.73,.69,.75),vec3(.61,1.03,1.23),moon);
        outgoingLight*=mix(stone,vec3(.72,.83,1.35),smoothstep(0.,.74,uBlood));
      }
      if(ki==7){
        // Distant trunks use the low-detail bark material, shared with the logs.
        float distant=smoothstep(18.,31.,-vWP.z);
        vec3 wood=mix(mix(vec3(.62,1.53,2.1),vec3(.36,1.74,1.29),moon),mix(vec3(.095,.46,.54),vec3(.3,1.64,1.20),moon),distant);
        outgoingLight*=mix(wood,vec3(.84,.92,1.30),smoothstep(0.,.74,uBlood));
        if(distant>0. && uBlood<.74){
          vec3 slope;
          float fibre=tri(uDetail,vP*vec3(.68,.10,.68),normalize(vN0),gA.x,slope).x;
          float crest=smoothstep(.41,.525,fibre);
          vec3 farBark=outgoingLight*mix(vec3(.94,.9,1.),vec3(.50,.37,.69),moon);
          farBark*=clamp(.96+4.*(fibre-.5),.38,1.6);
          farBark+=mix(vec3(.000,.030,.046),vec3(.000,.041,.039),moon)*crest;
          outgoingLight=mix(outgoingLight,farBark,distant*(1.-smoothstep(0.,.74,uBlood)));
        }
      }
      // Oxide-red metal on the bellows and the rims of the town roofs.
      if(ki<3){
        float copper=smoothstep(.04,.33,diffuseColor.r-diffuseColor.b);
        outgoingLight=mix(outgoingLight,vec3(dot(outgoingLight,vec3(.21,.72,.07))),copper*.23);
        outgoingLight+=vec3(.089,.043,.017)*copper*(.12+grazing+.32*max(0.,vUp));
        float red=smoothstep(0.,.74,uBlood);
        float back=smoothstep(6.,12.,-vWP.z);
        vec3 pump=outgoingLight*mix(vec3(.74,1.32,1.57),vec3(.95,1.27,1.33),copper)+vec3(.002,.009,.010)*moon;
        vec3 slate=outgoingLight*mix(vec3(.72,.79,.91),vec3(.78,.70,.99),red);
        // Keep the rear curtain wall in shade even where the sky hits it.
        vec3 wall=outgoingLight*vec3(.62,.64,.99)*mix(vec3(1.),vec3(.75,.78,.85),moon);
        wall*=1.12-.54*smoothstep(.027,.14,outgoingLight.g);
        vec3 rear=mix(wall,pump,smoothstep(10.9,13.,-vWP.z));
        outgoingLight=mix(slate,mix(rear,outgoingLight,red),back);
        // Lit trim and lamp housings keep the colour of the direct light.
        float amber=smoothstep(.02,.13,base.r-base.b);
        float trim=smoothstep(.015,.10,diffuseColor.r-diffuseColor.b);
        outgoingLight.b*=1.-red*amber*(1.-trim)*.29;
        outgoingLight=mix(outgoingLight,base*vec3(1.,1.+.30*red,1.),amber*(1.-back)*mix(.12,1.,trim));
      }
    `,
    // The light pass already distinguishes the gate, lamps, people and sky.
    // Keep the doorway and its pool on the same exposure as the nearby stone.
    grade: `
      float blood=smoothstep(0.,.74,uBlood);
      float moonlight=openNight*(1.-blood);
      if(gate>0.){
        vec3 frame=mix(vec3(1.,.98,.85),vec3(1.,1.,.98),blood);
        vec3 gateTone=mix(frame,vec3(1.),pool);
        // After sunset the gate and its pool are lit softly: a third less, half under the red moon.
        gateTone*=1.-gate*smoothstep(.6,1.,1.-daylight)*mix(.34,.54,blood);
        sampleLight.rgb*=gateTone;
        small.rgb*=gateTone;
        large.rgb*=gateTone;
      }
      // Warm the pane without losing its bars. Let the glow fall off at the frame.
      ordinaryLight*=mix(vec3(1.),vec3(1.,.94,.45),pane);
      // Reduce the green in luminous gold (the construction previews) without
      // dimming fire, panes, or the figures in front of them.
      float gold=smoothstep(.15,.43,c.g)*smoothstep(.06,.19,c.g-c.b);
      gold*=moonlight*(1.-max(max(gate,pane),actor));
      c*=1.-gold*vec3(.39,.46,.23);
      if(sky>0.) c*=mix(vec3(1.),vec3(.62,.85,.85),moonlight);
      // Keep the original value of highlights and deepen folds and outlines.
      if(actor>0.) c*=1.-actor*(.36+.10*blood)*(1.-smoothstep(.05,.37,c.g));
      float duskFold=(1.-smoothstep(.35,.9,openNight))*(1.-blood);
      c*=1.-.145*actor*duskFold*(1.-smoothstep(.022,.072,dot(c,vec3(.21,.72,.07))));
      // The town after dark as Arnaud picked it: colours stay in the glass and on the wood, nothing burns beside a lamp.
      float calmN=smoothstep(.45,1.,openNight)*(1.-smoothstep(0.,.7,uBlood))*(1.-gate)*(1.-smoothstep(0.,.3,actor));
      float paving=calmN*(1.-pane)*smoothstep(-.35,-.15,elevation)*(1.-smoothstep(.03,.14,elevation))*(1.-smoothstep(road+1.6,road+2.8,d));
      vec3 calmTone=vec3(1.);
      ordinaryLight*=mix(vec3(1.),vec3(.97,1.04,.74),calmN*pane);
      float back=calmN*(1.-pane)*(1.-sky)*smoothstep(road+9.,road+15.,d);
      calmTone*=mix(vec3(1.),vec3(.55,.70,.88),back);
      c*=calmTone; ordinaryLight*=calmTone; sampleLight.rgb*=mix(calmTone,vec3(1.),pool*.5);
    `,
    water: `
      // Separate the reflected lamps from the changing colour of the canal bed.
      float deepWater=1.-smoothstep(.055,.20,colour.r);
      vec3 bed=mix(vec3(.39,.93,1.40),vec3(.51,1.44,1.67),smoothstep(.35,1.,uLocal.y));
      colour*=mix(vec3(1.),mix(bed,vec3(1.21,.78,1.42),smoothstep(0.,.74,uBlood)),deepWater);
      colour.b*=1.-.06*deepWater*(1.-uBlood);
    `,
    ground: `
      float moon=smoothstep(.35,1.,uLocal.y);
      float red=smoothstep(0.,.74,uBlood);
      vec3 stone=outgoingLight;
      vec3 bank=stone*mix(mix(vec3(.38,.71,.76),vec3(.27,1.07,1.12),moon),vec3(.56,.42,1.00),red);
      // Blue reflected light picks out the paving between the pools of warm light.
      vec3 blue=stone*mix(vec3(.395,.68,1.03),vec3(.69,.99,1.24),moon);
      blue.b+=.34*stone.g*(1.-moon)*(1.-smoothstep(.10,.24,stone.g));
      blue+=vec3(.004,.018,.017)*(1.-moon)*(1.-smoothstep(.025,.16,stone.g));
      float y=dot(stone,vec3(.31,.53,.16));
      vec3 violet=y*vec3(.56,.28,.59)+vec3(.033,.021,.036)*(1.-smoothstep(.09,.28,y));
      // Only a small area below each lamp takes amber on the red street.
      vec4 dx=wp.x-uPools;
      vec2 r2=min(dx.xy*dx.xy,dx.zw*dx.zw);
      float lamp=1.-smoothstep(.2,3.8,min(r2.x,r2.y)+.4*wp.z*wp.z);
      violet=mix(violet,stone,.22*lamp);
      violet*=1.-.33*smoothstep(.19,.62,y);
      float town=smoothstep(uTownL-4.,uTownL+2.,wp.x)*(1.-smoothstep(uTownR-2.,uTownR+4.,wp.x));
      blue*=mix(vec3(.99,.88,.72),mix(vec3(1.04,.96,.93),vec3(.64,.60,.53),town),moon);
      vec3 paving=mix(blue,violet*.94,red);
      // Keep the side of the stones facing the player light readable.
      float key=smoothstep(.02,.19,stone.b)*(1.-smoothstep(.15,.43,stone.r));
      paving+=key*mix(vec3(.005,.009,.014),vec3(.016,.009,.014),red);
      // A short, warm pool under a lamp separates dark boots and hems.
      paving=mix(paving,stone*vec3(1.,.86,.72),lamp*moon*mix(.55,.78,red));
      outgoingLight=mix(bank,paving,mid);
      // The shared doorway blends back to base at the centre of its pool.
      vec3 poolStone=mix(base*vec3(1.,.89,.83),base*vec3(1.,.86,.78),moon);
      poolStone=mix(poolStone,base*vec3(1.,.97,1.)+violet*.12,red);
      // Reduce the reflected pool at night, leaving the gate itself alone.
      float nightPool=max(moon,red);
      poolStone*=mix(vec3(1.),vec3(.88,.74,.60),nightPool);
      poolStone=mix(poolStone,outgoingLight,.42*nightPool*(1.-doorway(wp)));
      base=mix(base,poolStone,uFine);
    `
  }
};
