import {GRAIN} from './grain.js';
// The light of level 2. The plain is one land from end to end, so there are none of level 1's gardens here; this file says so in the words the shared view and materials ask for.
export const RED_ACROSS = 0.742, RED_HIGH = 0.117; // in the pane to the left of the mill
export const KEYS = ['plain'], weigh = () => 1;
export const AREA_GLSL = ['arF', 'arN', 'arW', 'arS', 'arA', 'arG', 'arP'].map(n => `float ${n}(float x){return 0.;}`).join('') + 'float arL(float x){return 1.;}';
// Same order as HOURS in sky.js: top, middle, horizon, cloud, sun, its strength, light from above, from below, both, mist, exposure. Bright blue over yellow wheat.
export const MOODS = {plain: ['#0f62b8', '#2f94da', '#8ccbec', '#f3f6f4', '#ffe3ae', 5.2, '#b2d2f6', '#c69c62', 1.0, '#5f9fd2', 1.03]};
export const HOURS = {dusk: ['#2a5aa6', '#6fa9d2', '#ffd080', '#ffdba0', '#ffa83e', 4.8, '#a4b2ea', '#c98f50', 0.9, '#a9b4c4', 1.0]}; // a golden evening
export const MIST = {plain: [66, 400]}; // where the haze begins and closes
export const MODELS = [], glows = () => {};
export const plantAreas = () => ({halls: [], tear() {}, update() {}});

function ease(a, b, t) {
  const f = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return f * f * (3 - 2 * f);
}

let lastDayWarmth = 0;
export const NEW_LIGHT = true; // false: the level is drawn as before the new light
export const FINE = {
  hush: 0.72, catapult: 0.6, // the Eye, the catapult and the gate after sunset
  byHour: [0,1,1], sunset: .83,
  // The disc runs on a single crossing through day and dusk. Start the
  // colour change on that clock while the lamps still follow the hour.
  place({normal, active, gate}) {
    if (active || gate || clock.part === 'night') return normal;
    const crossing = (clock.t + (clock.part === 'dusk' ? TUNE.day : 0)) / (TUNE.day + TUNE.dusk);
    const warmth = ease(.85, .95, crossing);
    // Dusk can start from an earlier time of day. Carry the actual colour
    // across the handover while the sun catches up with the clock.
    if (clock.part === 'day') lastDayWarmth = warmth;
    return Math.max(normal, Math.min(warmth, lastDayWarmth + ease(0, 2, clock.t)));
  },
  light({shared, u, path, fine, dusk, night}) {
    const setting = Math.max(ease(.85,.935,path?.sun ?? 0), ease(.64,1,dusk));
    shared.uEmber.value = FINE.sunset * fine * setting * (1-ease(.5,.92,night)) * (1-(path?.turnFade || 0));
    u.weights.value.set(dusk,night,0);
  },
  calm: .105, shadows: .81,
  hours: {
    dusk: ['#373674','#704b92','#ffc553','#ff9252','#ffb768',3.34,'#aa9bee','#965858',1.18,'#825178',1.04],
    night: ['#080e30','#142969','#4267b4','#314b98','#81adff',1.55,'#668ded','#413970',1.02,'#233c7e',1.13]
  },
  moods: {plain: ['#252766','#5f4582','#ffbb50','#ec8563','#ffbc74',3.24,'#969de3','#96605d',1.12,'#654985',1.04]},
  // The sky reflection updates in steps. Carry the changing colour in the
  // continuous hemisphere light and leave the reflection for small highlights.
  environment: .185, moonDim: .05,
  air: {strength: .4, height: 7},
  curve: {threshold: .95, glow: .98, vignette: .8},
  figures: {props: 1.19, actors: 1.0},
  // The street lights already illuminate the tower directly.
  lamps: {tint: '#ffbb73', boost: 0, pool: .18, reach: .92, colour: [1,.41,.19]},
  water: {ripple: .46, brightness: .94, mirror: [.99,1,1.13]},
  red: {strength: .74, solid: [.88,.85,1.08], foliage: [.52,1.18,.24], low: [0,0,0], high: [0,0,0]},
  flags: {plain: [.97,.97,.97], dusk: [.82,.64,.78], night: [1.19,.59,.19], lampNight: [.69,.73,.77], red: [.455,.47,.79]},
  glsl: {
    // Raking light through the dome across the low land behind the road.
    grade: `
      // The sky beyond the mills includes the red moon. Its hot centre
      // belongs to the sky grade, even where it shines through the arches.
      local*=1.-smoothstep(122.,155.,d);
      float behind=d-road;
      float blood=smoothstep(0.,.74,uBlood);
      float night=smoothstep(.48,.95,openNight);
      float moon=night*(1.-blood);
      // Separate folds and boots from the wood without lifting skin or hair.
      if(actor>.5){
        float dye=dot(c,vec3(.2126,.7152,.0722));
        float shade=1.-smoothstep(.018,.138,dye);
        float cloth=smoothstep(.075,.20,dye)*(1.-smoothstep(.26,.55,dye));
        float ink=.33*shade+.18*cloth;
        c=max(vec3(0.),c+(c-dye)*night*ink);
        c*=1.+night*(.26*cloth-.57*shade);
      }
      if(local>0.){
        // Keep the glass warm through the blue hour and return a little of
        // its light to the shaded frames. Leave the playing plane alone.
        float house=1.-smoothstep(3.,7.,behind);
        ordinaryLight*=mix(vec3(1.),vec3(1.,1.05,1.16)-house*vec3(0.,.12,.34),pane);
        float wheel=(1.-smoothstep(.0,.5,sampleLight.a))*smoothstep(2.4,3.1,elevation);
        float frame=(1.-pane)*max(wheel,smoothstep(1.,2.6,behind));
        float shade=1.-smoothstep(.06,.45,ordinaryLight.r);
        ordinaryLight+=frame*shade*smoothstep(.01,.28,light)*vec3(.029,.032,.022);
        // The blue-hour fill is much darker on the mill plaster than it
        // is on the road. Let the same soft halo reach its shadowed side.
        if(sampleLight.a<.5){
          float dusk=(1.-smoothstep(0.,.74,plainRed))*(1.-smoothstep(.002,.026,scatter.b-scatter.r));
          // Use the glass colour in the blur to separate it from the
          // much redder light behind the dome, especially across a sail.
          float glass=smoothstep(.37,.58,(small.g+large.g)/max(.001,small.r+large.r));
          float edge=frame*shade*dusk*glass*light/(light+.055);
          ordinaryLight+=edge*vec3(.067,.064,.06);
        }
      }
      // The portal lights pale painted posts and a much darker wooden deck.
      // Balance them separately on the core's original-light path.
      if(gate>0. && actor<.5){
        float posts=1.-smoothstep(2.25,2.65,elevation);
        float deck=pool*(1.-smoothstep(.1,.45,abs(elevation)));
        float paint=mix(mix(-.045,.035,posts),.055*posts,blood);
        float soften=mix(paint,mix(.10,-.11,blood),deck);
        float grey=dot(sampleLight.rgb,vec3(.2126,.7152,.0722));
        sampleLight.rgb=max(vec3(0.),mix(sampleLight.rgb,vec3(grey),soften));
        // Retain the warm centre but let the plank grain show through.
        vec3 amber=mix(mix(vec3(.65,.46,.50),vec3(.52,.39,.32),moon),vec3(.36,.36,.38),blood);
        sampleLight.rgb*=mix(vec3(.82,.77,.73)+moon*vec3(.26,.19,.09),amber,deck);
        // After sunset the gate and its pool are lit softly.
        sampleLight.rgb*=1.-gate*smoothstep(.6,1.,1.-daylight)*mix(mix(.32,.12,moon),.24,blood);
      }
      // Light the open plain by depth, keeping the original glass and actors.
      if(actor<.5 && gate<1. && pane<1.){
        float lum=dot(c,vec3(.2126,.7152,.0722));
        float distant=smoothstep(100.,155.,d);
        float field=smoothstep(2.,4.,behind)*(1.-smoothstep(.9,2.,elevation));
        float bank=smoothstep(1.7,2.4,-behind)*(1.-smoothstep(3.75,4.35,-behind));
        bank*=1.-smoothstep(.3,.65,elevation);
        // The wheat stands up to 2.7 m on both sides of the road outside the
        // town. One colour from the foot to the ears: gold at dusk, dim straw at night.
        float acrossX=canopy.x+(v.x-.5)*canopy.y*d;
        float open=1.-smoothstep(townL-1.,townL,acrossX)*(1.-smoothstep(townR,townR+1.,acrossX));
        float straw=smoothstep(-.30,-.02,(c.g-c.b)/max(.001,c.g+c.b))*smoothstep(-.12,.02,(c.r*1.15-c.g)/max(.001,c.r+c.g));
        // In the crossings it stands on the road itself.
        float wild=max(max(step(35.,acrossX)*step(acrossX,55.),step(61.,acrossX)*step(acrossX,86.)),max(step(139.,acrossX)*step(acrossX,164.),step(187.,acrossX)*step(acrossX,207.)));
        float grain=open*straw*max(smoothstep(1.85,2.05,abs(behind)),wild*smoothstep(.02,.12,elevation))*smoothstep(-.5,-.3,elevation)
                   *(1.-smoothstep(2.3,2.8,elevation))*(1.-smoothstep(60.,95.,d));
        float blue=.04*smoothstep(2.,6.,behind)+.023*distant;
        float strength=mix(mix(.30,.29,distant),blue,night)*(1.-blood);
        strength+=blood*distant*.105*smoothstep(.04,.55,lum);
        strength*=1.-grain*(1.-night);
        c=mix(c,vec3(lum),strength);

        vec3 lunar=vec3(1.);
        vec3 ember=vec3(1.);
        vec3 crimson=vec3(1.);
        if(sky>0.){
          ember=vec3(1.03,1.,.98);
        }else if(behind>2.){
          // Back row under the glass, nearer plaster, bark and foliage.
          float farLand=smoothstep(18.,55.,behind);
          lunar=mix(vec3(.61,.86,.96),vec3(.52,.98,1.05),farLand);
          float stone=smoothstep(.055,.18,lum);
          lunar*=mix(vec3(1.),vec3(.8,.81,.94),stone);
          float wall=(1.-smoothstep(6.,12.,behind))*smoothstep(.1,.8,elevation);
          ember=mix(vec3(1.),vec3(.82,.73,.92),wall);
          crimson=mix(vec3(.92,.85,.73),vec3(.99,.97,.94),farLand);
          // The field keeps the bands of light between the dome ribs.
          if(field>0.){
            float x=canopy.x+(v.x-.5)*canopy.y*d;
            float beam=smoothstep(-.65,.85,sin(.39*x+.29*d)+.46*sin(.71*x-.25*d));
            vec3 ears=vec3(.8,.82,.69)+beam*smoothstep(.06,.85,elevation)*vec3(.20,.26,.49);
            float horizon=smoothstep(50.,92.,d);
            lunar=mix(lunar,mix(ears,vec3(.57,.69,.8),horizon),field);
            // Stubble at the path edge catches light under the darker ears.
            lunar*=1.+field*(1.-smoothstep(5.,9.,behind))*(1.-smoothstep(.25,.78,elevation))*vec3(.69,.53,.15);
            ember=mix(ember,mix(vec3(1.66,1.60,.76),vec3(1.19,1.2,1.14),horizon),field);
            // The shaded strip under the town wall catches little direct sunset.
            float shadow=(1.-smoothstep(.0,.24,elevation))*(1.-smoothstep(10.,15.,behind));
            lunar*=mix(vec3(1.),vec3(.74,.73,.92),field*shadow);
            ember*=mix(vec3(1.),vec3(.73,.65,1.04),field*shadow);
            crimson=mix(crimson,mix(vec3(.68,.72,.84),vec3(.88,.81,.8),horizon),field);
          }
          // Warm bounce dies away across the low masonry beneath the windows.
          float foundation=wall*(1.-smoothstep(1.2,2.1,elevation));
          crimson*=mix(vec3(1.),vec3(.82,.76,.76),foundation);
        }else{
          // Pale planks and masonry take more blue from the sky than oak.
          float pale=smoothstep(.055,.18,lum);
          lunar=mix(vec3(.85,.91,1.05),vec3(.57,.68,.85),pale);
          float paving=(1.-smoothstep(.1,.45,elevation))*smoothstep(.03,.12,c.b-c.r);
          lunar*=mix(vec3(1.),vec3(.95,1.12,.96),paving);
          crimson=mix(vec3(.91,.86,.78),vec3(.85,.76,.66),pale);
          if(behind < -1.7){
            float foot=1.-smoothstep(-.32,-.17,elevation);
            lunar=mix(vec3(.79,.92,1.),vec3(.96,.92,.9),bank);
            ember=mix(vec3(1.09,1.08,1.11),mix(vec3(1.40,1.34,.82),vec3(1.24,1.35,.84),foot),bank);
            crimson=mix(vec3(.9,.81,.82),mix(vec3(.85,.78,.94),vec3(.65,.54,.85),foot),bank);
          }
        }
        // The rows further back carry a much stronger yellow of their own.
        float rows=smoothstep(3.,10.,behind);
        // The earth path outside the boards takes the same evening gold as the
        // stubble on both sides of it. The boards keep their own red-brown.
        float earth=(1.-smoothstep(1.8,2.3,abs(behind)))*(1.-smoothstep(.04,.14,abs(elevation)))
                   *smoothstep(.56,.68,c.g/max(.001,c.r));
        ember=mix(ember,vec3(1.20,1.08,.74),earth);
        ember=mix(ember,mix(vec3(1.30,1.16,.66),vec3(1.12,1.06,.86),rows),grain);
        // By moonlight every row is the same dim olive straw, never grey: the lamps and the moon only change how bright it is.
        lunar=mix(lunar,vec3(.62,.64,.61),grain);
        c=mix(c,lum*vec3(1.13,1.0,.52),grain*moon*.86);
        c*=mix(mix(ember,lunar,night),crimson,blood);
        // The inhabited stretch moves as the town grows. Amber bounce
        // reaches the near bank, with cool gaps at the ends of the street.
        if(elevation<.55 && abs(behind)<4.4){
          float streetX=canopy.x+(v.x-.5)*canopy.y*d;
          float town=smoothstep(-3.,4.,min(streetX-townL,townR-streetX));
          float deck=(1.-smoothstep(1.65,2.1,abs(behind)))*(1.-smoothstep(.06,.35,abs(elevation)));
          float oak=smoothstep(.012,.065,c.r-c.b);
          c*=1.+moon*town*(bank*vec3(.30,.13,-.06)+deck*oak*vec3(.68,.53,.12)*(1.-smoothstep(.16,.5,lum)));
          c*=1.+moon*deck*(1.-town)*vec3(.07,.05,.02);
          c*=1.-deck*smoothstep(.22,.85,lum)*mix(vec3(.20,.32,.27),vec3(.26,.30,.36),earth);
        }
        if(elevation<-.5 && behind < -4.){
          float glint=smoothstep(.04,.31,lum);
          c*=mix(vec3(.80,.85,.82),vec3(.93,1.08,1.15)+glint*vec3(.81,.53,.18),moon);
          c*=1.+blood*(.1+glint*.78);
        }
      }
      // At night the plaster, planks and cloth stay readable in the shade, with
      // clearer steps between the lit grain and the hollows.
      if(actor<.5 && night>0.){
        float depthOf=dot(c,vec3(.2126,.7152,.0722));
        float town=smoothstep(-1.,1.,behind)*(1.-smoothstep(34.,60.,behind))*(1.-sky);
        c*=1.+night*town*(.34*(1.-smoothstep(.002,.022,depthOf))+.20*(smoothstep(.02,.07,depthOf)-smoothstep(.07,.26,depthOf)));
      }
    `,
    leaves: `
      outgoingLight=mix(outgoingLight,vec3(dot(outgoingLight,vec3(.213,.715,.072))),.22);
      if(uBlood>0.){
        // Keep the ivy and flowers' painted hues through the shared red mix.
        float petal=smoothstep(.0,.08,diffuseColor.b-diffuseColor.g);
        vec3 pigment=mix(vec3(.59,1.25,.78),vec3(1.28,.93,2.05),petal);
        // A little green bounce in the shaded ivy at the base of the columns.
        float ivy=(1.-petal)*(1.-smoothstep(1.3,2.65,vWP.y));
        pigment+=ivy*vec3(.11,.64,.12);
        vec3 plant=base*pigment;
        outgoingLight=mix(outgoingLight,mix(plant,vec3(dot(plant,vec3(.213,.715,.072))),.22),.96*uBlood);
        outgoingLight/=max(.26,1.-uBlood);
      }`,
    solid: tag => `
      if(ki==0){
        float moon=uLocal.y*(1.-smoothstep(0.,.74,uBlood));
        ${tag === 'own' ? '' : `
        // Only built facades receive the warm bounce under the eaves.
        // Trees and canal railings use the plain's own enamel material.
        float lacquer=smoothstep(.05,.4,diffuseColor.r-diffuseColor.g);
        float timber=moon*(1.-smoothstep(3.,7.,-vWP.z))*smoothstep(.12,.32,vWP.y);
        outgoingLight*=1.+vec3(.88,.52,.26)*lacquer*timber;
        float recess=timber*(1.-smoothstep(.06,.31,outgoingLight.r));
        outgoingLight+=recess*diffuseColor.rgb*vec3(.32,.134,.042);
        `}
        float farLand=smoothstep(4.,24.,-vWP.z);
        if(vWP.z < -3.) {
          // Soft sky bounce on the carts, sheaves and the shadowed faces of the sails.
          float bounceLight=uLocal.y*(1.-uBlood)*smoothstep(0.,5.,vWP.y);
          outgoingLight+=uLocal.y*(1.-uBlood)*diffuseColor.rgb*vec3(.105,.108,.125)*(1.-farLand)*max(.18,vUp);
          outgoingLight+=vec3(.009,.021,.048)*bounceLight*(.23+diffuseColor.rgb);
        }
        outgoingLight*=mix(vec3(1.),vec3(.81,.9,1.),uBlood*(1.-smoothstep(.1,.8,abs(vWP.y))));

        outgoingLight*=mix(vec3(1.), vec3(.77,.85,1.),farLand);
        outgoingLight+=vec3(.012,.036,.089)*uEmber*farLand*diffuseColor.rgb;
        // The town wall sits ten metres behind the lane. Its shaded base
        // receives the cool sky fill instead of the field's golden light.
        float baseShade=smoothstep(6.,9.,-vWP.z)*(1.-smoothstep(11.,14.,-vWP.z))
                       *(1.-smoothstep(1.15,2.35,vWP.y));
        outgoingLight*=mix(vec3(1.),vec3(.61,.55,1.04),baseShade*uEmber);
        // Cool plaster behind the warm linen and figures, up to the eaves.
        float plaster=smoothstep(7.,9.,-vWP.z)*(1.-smoothstep(11.,14.,-vWP.z));
        outgoingLight*=mix(vec3(1.),vec3(.69,.86,1.),plaster*moon);
      }
      if(ki==15){
        float front=(1.-smoothstep(6.,9.,-vWP.z))*(1.-smoothstep(3.6,5.2,vWP.y));
        float crown=smoothstep(1.5,5.,vWP.y+1.6*vUp+.5*front);
        outgoingLight*=mix(vec3(.57,.69,.88),vec3(1.1,1.21,1.24),crown);
        // Keep green in the lower row and let the sky colour the distant crowns.
        float moon=uLocal.y*(1.-uBlood);
        outgoingLight*=mix(vec3(1.),mix(vec3(.7,.82,.86),vec3(1.1,1.35,.78),front),moon);
        outgoingLight+=moon*mix(vec3(.008,.035,.068),vec3(.015,.033,.021),front)*crown*(.32+.68*max(vUp,0.))*(.36+diffuseColor.g);
        // Use the shadowed direct light already evaluated for this face.
        // Only the exposed tips catch yellow-green light above the blue shade.
        float tips=smoothstep(.48,.95,uLocal.y)*(1.-smoothstep(0.,.74,uBlood))
                   *crown*smoothstep(.032,.11,reflectedLight.directDiffuse.g);
        vec3 sunlit=mix(vec3(.087,.073,-.03),vec3(.155,.151,-.049),smoothstep(5.5,9.,vWP.y));
        outgoingLight+=tips*mix(sunlit,vec3(.045,.037,-.008),front);
        outgoingLight*=mix(vec3(1.),vec3(.74,1.39,.66),uBlood);
      }`
  }
};

// The surfaces of view/grain.js. The weave darkens the blue of red cloth least, so the canopy keeps its clear red here.
export const SURFACES = {
  still: {
    colour: GRAIN + `
    if(ki==0 && int(vK*32.)==5){
      float scarlet=smoothstep(2.,5.,diffuseColor.r/max(.004,max(diffuseColor.g,diffuseColor.b)));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(diffuseColor.r*1.22,diffuseColor.g*1.10,min(diffuseColor.b,diffuseColor.g)*.80),scarlet);
    }`
  }
};
