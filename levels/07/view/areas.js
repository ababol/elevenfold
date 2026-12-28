// Canyon of Twins: its colours, and how light and haze change along the road. (The shared code asks for level 1's gardens by name: they exist here and are zero.)
const smooth = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
export const RED_ACROSS = 0.465; // in the cleft between the rocks
// Leave a full radius below the top of the 34 degree side view at noon.
export const SUN_WAY = {low: .159, high: .189};
// Paper catches warm light even while there is daylight in the street.
// Keep the timber under the awning in cool shade on both render paths.
export const SURFACES = {
  glsl: 'uniform float uCanyonDay,uCanyonAir;',
  still: {shine: `
    if (ki<10) {
      // The ramps and timbers are painted enamel or wood. Let the blue
      // skylight reach the shadowed boards behind the paper lanterns.
      vec3 shade07=(ki==0 || ki==5) ? vec3(.32,.36,.04) : vec3(.19,.24,.14);
      float bounce07=1.-smoothstep(.015,.18,outgoingLight.r);
      outgoingLight*=1.-uCanyonDay*shade07*(1.-.6*bounce07);
      // Rough sandstone doesn't mirror the sun: without this its lit faces
      // turn white and scratched. They keep the warm red of the rock.
      if (vWP.z<-9.) {
        vec3 stone07=diffuseColor.rgb*outgoingLight.r/max(.02,diffuseColor.r);
        float white07=smoothstep(.02,.16,dot(reflectedLight.directSpecular,vec3(.33)));
        outgoingLight=mix(outgoingLight,min(outgoingLight,stone07*vec3(1.,1.15,1.2)),.85*white07*uCanyonDay);
        float lit07=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
        outgoingLight*=1.-uCanyonDay*max(0.,lit07-.40)/(max(.40,lit07)+.25);
      }
      // A cool layer of air separates the rear wall from the stalls.
      if (ki==0 || ki==5) outgoingLight+=uCanyonAir*smoothstep(6.,10.,-vWP.z)*vec3(.73,.86,1.34);
    } else if (ki>=11 && ki<=13) {
      outgoingLight+=uCanyonDay*vec3(.16,.095,.044);
    }
  `}
};
export const AREA_GLSL = ['arF', 'arN', 'arW', 'arS', 'arA', 'arG', 'arL', 'arP'].map(n => `float ${n}(float x){return 0.;}`).join('') + `
uniform vec4 uGateLamps, uTowerLights, uHomes, uCliffWindows;
float cliffPool(vec3 p){
  vec2 x=p.x-uCliffWindows.xy, z=p.z-uCliffWindows.zw;
  float y=p.y-1.85;
  vec2 f=max(vec2(0.),1.-.031*x*x-.064*z*z-.073*y*y);
  return dot(f,f);
}
// Paired x and height values. Soft falloff to zero on the edge of each pool.
float paperPool(vec3 p, vec4 sources, vec3 radius){
  vec2 x=(p.x-sources.xy)*radius.x, y=(p.y-sources.zw)*radius.y;
  float z=p.z*radius.z;
  vec2 f=max(vec2(0.),1.-x*x-y*y-z*z);
  return dot(f,f*smoothstep(vec2(0.),vec2(.95),sources.zw));
}
float housePool(vec3 p){
  vec4 d=p.x-uHomes;
  vec2 nearX=min(d.xy*d.xy,d.zw*d.zw);
  // The town hall has two banks of windows either side of the door.
  float hall=abs(p.x-1.)-1.65;
  vec2 off=(p.yz-vec2(1.35,-4.05))*vec2(.37,.21);
  float f=max(0.,1.-.094*min(hall*hall,min(nearX.x,nearX.y))-dot(off,off));
  return f*f;
}
`;
// Colours of an hour: top, middle, horizon, cloud, sun, its strength, light from above, from below, both, haze, exposure
export const LOOK = {
  hours: {
    day: ['#1f5fae', '#4fa3d4', '#a9d3dc', '#ffeccf', '#ffd59a', 5.0, '#b6d2f8', '#a5807c', 1.05, '#8fb9d2', 1.0],
    dusk: ['#3a3576', '#b0607a', '#ff9a58', '#ffb48a', '#ff9450', 3.8, '#a99ad8', '#80545c', 0.95, '#b97a80', 1.03],
    night: ['#0b1238', '#1d2f66', '#4a5a94', '#36477c', '#b0c4ff', 1.45, '#6480c8', '#3a2f4e', 1.0, '#2a3668', 1.2]},
  deep: ['#2a63a6', '#5a9fc8', '#c2c8c0', '#ffe2bf', '#ffc588', 4.5, '#aebfec', '#94686c', 1.05, '#9aa6bd', 1.02], nest: ['#1f5aa8', '#58abd8', '#d6d8c4', '#fff0d6', '#ffdca4', 5.3, '#c0d8fa', '#b08a80', 1.08, '#9cc2d6', 0.99],
  sand: ['#a8614a', '#c98a5e', '#8c5a72', '#9a7288'], earth: ['#7c4238', '#9c6048'], stone: ['#b9795a', '#d8a878', '#5a3038', '#8a5f78'], curb: '#5e3a40', overgrow: '#b07a4e', shaft: '#ffdf9c'};
// deep: where the canyon is narrow (NARROWS in the rules). nest: the wide bend where the Fossil Eater lives.
export const KEYS = ['deep', 'nest'], MOODS = {deep: LOOK.deep, nest: LOOK.nest}, MIST = {deep: [26, 150], nest: [34, 210]}, OPEN = [30, 180]; // where the haze begins and closes
export const weigh = (k, x) => k === 'nest' ? smooth(249, 261, x) : k === 'deep' ? Math.max(0, ...NARROWS.map(([a, b]) => smooth(a * 0.05 - 5, a * 0.05 + 5, x) * (1 - smooth(b * 0.05 - 5, b * 0.05 + 5, x)))) : 0;
export const HOURS = LOOK.hours, MODELS = [], glows = () => {}, plantAreas = () => ({halls: [], tear() {}, update() {}});

// The caps of the mesas see the sky. Their lower beds catch the reflected
// colour of the opposite wall. Keep the mineral seams cool in both lights.
const sandstone = `
  float rim = max(smoothstep(.08,.85,vUp),grazing*.62);
  float turquoise = smoothstep(.015,.095,diffuseColor.b-diffuseColor.r);
  float height = smoothstep(.5,11.,vWP.y);
  vec3 skyEdge = mix(vec3(1.,.32,.081),vec3(.28,.44,.82),uLocal.y);
  skyEdge = mix(skyEdge,vec3(1.,.19,.06),uBlood);
  vec3 shade = mix(vec3(.71,.64,1.08),vec3(1.,.93,1.14),height);
  // Keep the lower beds in wine-coloured shadow under the red moon.
  shade*=mix(vec3(1.),vec3(.63,.75,1.24),uBlood);
  float moonlit=uLocal.y*(1.-smoothstep(.0,.6,uBlood));
  // The moon catches the caps. The vertical faces see mostly blue sky.
  shade*=mix(vec3(1.)+smoothstep(.5,1.,uFine)*vec3(.75,.11,.08),vec3(1.16,.71,1.08),uLocal.y);
  shade*=1.-moonlit*height*vec3(.58,.65,.41);
  outgoingLight+=moonlit*vec3(.004,.001,.009)*(1.-height);
  outgoingLight *= mix(shade, vec3(1.), rim);
  outgoingLight += (.105+diffuseColor.rgb)*skyEdge*rim*(.31+.63*height);
  if(vWP.z>-4.){
    vec2 dx=vWP.x-vec2(uTwinA.y,uTwinB.y);
    vec2 high=vec2(uTwinA.z,uTwinB.z);
    vec2 dy=vWP.y-high;
    // At the town walls the raised hoop stands just before a low shelf.
    // Bounce plum from the road into its recess, below the lip and off the teal seam.
    if(vWP.y<3.5 && vWP.z<0.){
      vec2 shelf=(1.-smoothstep(5.,7.,high))*(1.-smoothstep(2.,5.,abs(dx-5.)));
      float dark=1.-smoothstep(.013,.054,max(outgoingLight.r,outgoingLight.b));
      float bounceLight=dot(shelf,vec2(uTwinA.w,uTwinB.w))*(1.-smoothstep(2.6,3.5,vWP.y));
      outgoingLight+=diffuseColor.rgb*vec3(.255,.055,.15)*bounceLight*dark*(1.-turquoise)*(1.-rim);
    }
    float dz=vWP.z+.6;
    vec2 spill=max(vec2(0.),1.-.13*dx*dx-.22*dy*dy-.072*dz*dz);
    outgoingLight+=vec3(.012,.28,.53)*dot(spill*spill,vec2(uTwinA.w,uTwinB.w))*(.42+.58*rim);
  }
  outgoingLight += turquoise*vec3(.004,.038,.057)*(.41+.44*height)*smoothstep(-.8,.05,vUp);
  // Keep the lifted blue beds quieter than the light from the hoops.
  float value=dot(outgoingLight,vec3(.213,.715,.072));
  outgoingLight=mix(outgoingLight,vec3(value),.045*moonlit);
`;

export const NEW_LIGHT = true; // false: the level is drawn as before the new light
export const FINE = {
  hush: 1.4, catapult: 0.85, // the Eye, the catapult and the gate after sunset
  byHour: [0,1,1], sunset: .94,
  calm: .166, shadows: .72,
  hours: {
    dusk: ['#302162','#96396e','#ff7841','#ff8964','#ff9557',4.2,'#c998da','#a45a68',1.22,'#904460',1.04],
    night: ['#040f31','#0b306b','#344f90','#253b70','#94bfff',2.1,'#6087d3','#502f66',1.06,'#15295a',1.18]
  },
  moods: {
    deep: ['#24265c','#71437b','#e6835d','#ec9983','#ff995c',3.65,'#b996db','#934b6b',1.16,'#693e79',1.05]
  },
  // Let the continuously interpolated hemisphere carry the changing sky.
  // Limit the step when the cached sky reflection catches up at twilight.
  environment: .135, moonDim: .045,
  air: {strength: .24, start: 5, height: 12, colour: '#332766'},
  curve: {glow: .87, threshold: .89, source: [1,.78,.54], saturation: .96, vignette: .87},
  water: {ripple: .51, brightness: .86, mirror: [.94,.98,1]},
  figures: 1.2,
  red: {strength: .72, solid: [.88,.89,1.07], foliage: [.58,1.1,.37]},
  flags: {plain: [.95,.95,.94], dusk: [.60,.31,.38], night: [.205,.162,.126], lampNight: [.70,.68,.76], red: [.43,.123,.123]},
  glsl: {
    grade: `
      // The end of the sun's arc already uses the first half of the dusk mix.
      float eveningLight=smoothstep(.50,1.,uFine);
      float blood=smoothstep(.0,.72,uBlood);
      float blue=openNight*(1.-blood);
      if(sky>0.){
        // Keep the disc and the stars distinct from the coloured sky.
        vec3 moonlight=mix(vec3(.26,1.19,1.08),vec3(.21,.30,.40),smoothstep(.042,.29,c.b));
        vec3 twilight=mix(vec3(.83,.26,.67),moonlight,openNight);
        vec3 skyLight=mix(twilight,vec3(.77,.50,1.),blood);
        // The cached phone backdrop has no depth. Keep the sky tint off
        // plum rock and warm windows that share the same depth as the sky.
        if(rest>.5){
          float clearBlue=smoothstep(.03,.13,c.b-c.r);
          skyLight=mix(skyLight,vec3(1.,.90,1.),blue*(1.-clearBlue));
        }
        c*=mix(vec3(1.),skyLight,eveningLight*(1.-smoothstep(1.,2.,c.b)));
      }else{
        // Let the reds keep their value as the light leaves the other channels.
        vec3 canyon=vec3(1.)-blood*vec3(.20,.52,.21);
        canyon-=blue*vec3(.31,.25,.04)*smoothstep(.045,.26,c.r);
        // The character pass already models the light on faces and cloth.
        c*=mix(canyon,vec3(1.-eveningLight*(.52-.32*openNight+.05*blood)),actor);
        // Amber paper stays bright. Limit spill on the surrounding timber.
        vec3 frame=vec3(.95,.83,.86)-blue*vec3(.35,.25,.06);
        ordinaryLight*=mix(vec3(1.),mix(frame,vec3(.83,.97,.36)+blue*vec3(.12,.12,.15),pane),eveningLight);
        // Keep the doorway bright against the wall, with a tighter pool below.
        sampleLight.rgb*=1.-eveningLight*((.26-.16*openNight)*gate+pool*vec3(.37,.45,.26));
        // After sunset the gate and its pool are lit softly, more so under the red moon.
        sampleLight.rgb*=1.-gate*smoothstep(.6,1.,1.-daylight)*mix(.27,.33,blood);
      }
      // The portal's lower posts catch extra amber at sunset. Only its
      // geometry carries negative alpha, separate from the paving and cast.
      if(sampleLight.a<0.){
        float dusk=(1.-openNight)*(1.-smoothstep(0.,.5,uBlood));
        float post=dusk*(1.-smoothstep(2.4,3.4,elevation));
        float value=dot(sampleLight.rgb,vec3(.213,.715,.072));
        sampleLight.rgb=mix(sampleLight.rgb,vec3(value),.14*post)*(1.-.26*post);
      }
      // The town after dark as Arnaud picked it: colours stay in the glass and on the wood, nothing burns beside a lamp.
      float calmN=smoothstep(.45,1.,openNight)*(1.-smoothstep(0.,.7,uBlood))*(1.-gate)*(1.-smoothstep(0.,.3,actor));
      float paving=calmN*(1.-pane)*smoothstep(-.35,-.15,elevation)*(1.-smoothstep(.03,.14,elevation))*(1.-smoothstep(road+1.6,road+2.8,d));
      vec3 calmTone=vec3(1.);
      calmTone*=mix(vec3(1.),vec3(.66,.58,.58),paving);
      c*=calmTone; ordinaryLight*=calmTone; sampleLight.rgb*=mix(calmTone,vec3(1.),pool*.5);
    `,
    water: `
      colour*=1.+smoothstep(.5,1.,uFine)*vec3(-.03,-.08,.17)+uBlood*vec3(.26,.34,.02);
    `,
    spill: `
      // Canyon timber is vertex-painted (kind 0). Door planks use wood.
      if((ki==0 || ki==5) && vWP.z>-9.){
        float gate=paperPool(vWP-vec3(0.,0.,1.62),uGateLamps,vec3(.27,.28,.18));
        float tower=paperPool(vWP+vec3(0.,0.,2.74),uTowerLights,vec3(.52,.31,.58));
        // The paper already lights its own frame. Keep the extra bounce
        // on the timbers farther out, especially the ramp and door planks.
        // Avoid piling street light onto the glow behind the glass door.
        float light=pool*(1.-smoothstep(.0,.45,housePool(vWP)))+.67*gate+.3*tower;
        if(ki==0) light*=1.-smoothstep(.19,.74,max(pool,max(gate,tower)));
        outgoingLight+=lit*light*vec3(1.5,.65,.14)*(.042+diffuseColor.rgb)*(.86+.14*vUp);
        pool=light*.13;
      }else if(ki==0 && vWP.z<-10.){
        // The cliff house sits in blue shade between the lit screens.
        float facade=smoothstep(.0,.24,cliffPool(vWP));
        outgoingLight.gb+=vec2(.006,.021)*facade*uLocal.y*(1.-uBlood);
      }else pool*=.4;
    `,
    rock: detail => `
      finish=tri(uFinish,vP*gA.y*${detail.toFixed(5)},normalize(vN0),gA.x,slope);
      finish=mix(vec3(.5),finish,.54+.18*uLocal.y);
      slope*=.56+.10*uLocal.y;`,
    solid: tag => tag === 'strata' ? sandstone : `
      if(ki==15){
        outgoingLight*=mix(vec3(.51,.55,.82),vec3(.94,1.12,1.21),smoothstep(-.4,.75,vUp));
        // Roadside cactus pads and pine needles share the leafy material
        // with red buds. Keep the buds in their original light.
        float tip=max(vUp,0.);
        vec3 skyFill=vec3(.018,.056,.079)*tip*uLocal.y;
        if(uBlood>0. && diffuseColor.g>=diffuseColor.r){
          vec3 foliage=(outgoingLight+skyFill)*vec3(.43,.88,.36);
          foliage+=vec3(.073,.008,.002)*tip*(.4+grazing);
          outgoingLight=mix(outgoingLight+skyFill,foliage,uBlood/.72);
        }else{
          outgoingLight+=mix(vec3(.009,.094,.069),vec3(.087,.018,.009),uBlood)*tip*uLocal.y;
        }
      }
      if(ki==0) outgoingLight*=mix(vec3(.82,.83,1.)+vec3(.32,.25,0.)*smoothstep(.5,1.,uFine),vec3(.76,.72,.92),uLocal.y);
    `,
    ground: `
      vec2 dx=wp.x-vec2(uTwinA.x,uTwinB.x);
      float dz=wp.z+.5;
      vec2 spill=max(vec2(0.),1.-.13*dx*dx-.29*dz*dz);
      float lane=1.-smoothstep(.65,2.7,abs(wp.z));
      outgoingLight*=mix(vec3(.61,.57,.84),vec3(.94,.93,1.),lane);
      outgoingLight+=vec3(.018,.19,.33)*dot(spill*spill,vec2(uTwinA.w,uTwinB.w));
      float gate=paperPool(wp-vec3(0.,0.,1.22),uGateLamps,vec3(.28,.20,.27));
      float tower=paperPool(wp+vec3(0.,4.7,2.1),uTowerLights,vec3(.31,.28,.31));
      float warm=warmSpill(wp)+gate*.95+tower*.57+housePool(wp)*1.25+cliffPool(wp)*(1.32+.68*uLocal.y);
      outgoingLight+=warm*uLocal.x*diffuseColor.rgb*mix(vec3(.69,.48,.21),vec3(.40,.20,.13),smoothstep(.5,1.,uFine));
      outgoingLight+=diffuseColor.rgb*lane*mix(vec3(.15,.06,.02)*smoothstep(.50,1.,uFine),vec3(.10,.034,.039),uLocal.y);
    `
  }
};
