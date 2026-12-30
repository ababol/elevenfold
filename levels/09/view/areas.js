// Aurora Works: the colours of its sky at each hour, and the materials only it has. There are none of level 1's gardens here; this file says so in the words the shared view and materials ask for.
const smooth = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
export const PALE = false;
export const AREA_GLSL = ['arF', 'arN', 'arW', 'arS', 'arA', 'arG', 'arL', 'arP'].map(n => `float ${n}(float x){return 0.;}`).join('') + '\n';
// Colours of an hour: top, middle, horizon, northern lights, light (moon or lamp), its strength, light from above, from below, both, haze, exposure.
// By day green northern lights stand over it and warm light falls on the brass; at dusk they turn violet; at night they burn low and red-gold lamps take over.
export const LOOK = {
  hours: {
    day: ['#030f26', '#0a2b4a', '#1f5675', '#1fd08a', '#ffe2ba', 4.1, '#b4dcff', '#b08c74', 1.5, '#17405c', 1.16],
    dusk: ['#120c30', '#2f2a5c', '#7a5f8e', '#8a6cff', '#ffcfa6', 3.0, '#bcb4f4', '#8a5f6c', 1.35, '#3a3a66', 1.14],
    night: ['#040c22', '#0c2440', '#2c4a6e', '#2b9fb4', '#cfe2ff', 2.3, '#8fb4f0', '#7a5a58', 1.35, '#16304a', 1.24]},
  far: ['#030e22', '#0b2f4a', '#246a78', '#3cf09a', '#ffdcac', 4.1, '#b6e2f4', '#b48a66', 1.5, '#194858', 1.16], // the land of the hand: the lights are strongest here
  tide: ['#07041c', '#1d1440', '#4a3570', '#7a4cff', '#e8d4ff', 3.4, '#b8b0f0', '#7a5a70', 1.35, '#2a2350', 1.14], // the hand has drunk the canal: the lights turn violet
  bloom: ['#01060f', '#04142a', '#0c3348', '#22e08e', '#c8f4e0', 3.3, '#8fdcd8', '#6f6a5a', 1.35, '#0d2c40', 1.2], // it has pulled the lights down: the sky is nearly empty
  dawn: ['#1c4a78', '#6a9ec0', '#ffc890', '#ffe2a8', '#ffeccc', 4.3, '#cfe6ff', '#c49a78', 1.5, '#8f98a0', 1.02], // after the hand: morning
  overgrow: '#2f6f62', flower: '#e8f0ff'};
export const KEYS = ['far', 'tide', 'bloom', 'dawn'], MOODS = {far: LOOK.far, tide: LOOK.tide, bloom: LOOK.bloom, dawn: LOOK.dawn}, MIST = {far: [26, 120], tide: [24, 105], bloom: [26, 115], dawn: [34, 170]}, OPEN = [26, 120]; // where the haze begins and closes
export const morning = {k: 0}, storm = {tide: 0, bloom: 0, eye: 0}; // storm: what the fight does to the sky, set by view/level.js
export const weigh = (k, x) => k === 'dawn' ? morning.k : k in storm ? storm[k] * (1 - morning.k) : smooth(238, 252, x) * (1 - morning.k);
export const MODELS = [], glows = () => {};
export function plantAreas(scene, {shared}) {
  // The shop is loaded by now. Hide only the floating ware halos,
  // leaving the cart's lantern and the items themselves intact.
  const halos = [];
  scene.traverse(o => {
    if (o.isSprite && o.position.z === -.15 && o.material.color.getHex() === 0xffe2a0) halos.push(o);
  });
  return {halls: [], tear() {}, update() {
    for (const halo of halos) halo.material.color.setHex(0xffe2a0).multiplyScalar(1 - shared.uFine.value);
  }};
}

/* ---------- materials ---------- */
// The worn metals (alloy, deck): what they mirror is worked out from the direction alone: the green curtain, two tall windows and a warm floor. After Astra's foundry (mixa-shared/shared.js), without a picture to look up.
export const WORKS = `float wst(float u,float w){return 1.-smoothstep(w*.45,w,abs(u));}
vec3 works(vec3 n){float h=n.y,a=atan(n.x,n.z);return vec3(.10,.62,.40)*wst(h-.54-.19*sin(4.*a),.24)+vec3(2.0,1.78,1.26)*wst(a+.45-.52*h,.24)*wst(h-.1,.85)+vec3(1.1,1.0,.84)*wst(a-.95+.5*h,.26)*wst(h,.74)+vec3(1.3,1.5,1.6)*wst(abs(a)-1.61,.22)*wst(h-.13,.66)+vec3(.62,.46,.32)*wst(h+.54,.2);}`;
// Light climbs the fibres of the seed in the hand (after Astra's shots.js). p: from the middle of the seed
const RESIN = `vec3 resin(vec3 p, float facing) { float y = p.y / 1.89, x = p.x - .246 * y * y, a = atan(x, p.z * 1.5), t = a + .057 * sin(5. * y) + .02 * sin(7. * a + 9. * y), v = abs(sin(t * 6. + 1.1 * y)), vein = 1. - smoothstep(.032, .21, v), bud = abs(x + .08 * y) + .73 * y * y;
  vec3 c = mix(vec3(.30, .05, .004), vec3(1.54, .32, .012), pow(max(facing, 0.), 1.4)) * (.77 + .23 * v); c += exp(-6. * x * x - 3. * y * y) * vec3(1.6, .62, .02); c += vec3(1.7, .95, .08) * (1. - smoothstep(.132, .268, bud)); return c + vein * vec3(1.3, .52, .06); }`;
// Their numbers go on from the shared ones (KINDS in view/mat.js): 23 alloy, 24 deck, 25 resin, 26 tide.
export const SURFACES = {
  kinds: [['alloy', 1, 0.8, 0.8, 0.32, 0.16, 0.0, 0, 0], ['deck', 1, 0.42, 0.5, 0.44, 0.35, 0.0, 0, 0], ['resin', 0, 0.3, 0.0, 0.3, 0.1, 0.0, 1.6, 1.8], ['tide', 0, 0.1, 0.6, 0.12, 0.05, 0.0, 0, 0]],
  glsl: 'uniform float uWorksDay;uniform vec3 uEvening;\n' + WORKS, bare: [25],
  still: { // green verdigris in the hollows, and the mirrored lights
    colour: 'if(ki==23||ki==24){float pt=smoothstep(.50,.80,cn(vP*1.15)*.75+cn(vP*4.3)*.25+(1.-gLight)*.35);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.028,.115,.085),pt*(ki==24?.42:.50));}',
    shine: `if(ki==23||ki==24){vec3 rw=(vec4(reflect(-normalize(vViewPosition),normal),0.)*viewMatrix).xyz;outgoingLight+=works(rw)*(diffuseColor.rgb*.85+.03)*(ki==24?.30:.72)*(1.-.45*uNight);}
      // Pick up amber from the lamps in the brushed walking surface.
      if(ki==24 && uEvening.z>0.){
        outgoingLight*=1.+uEvening.z*max(0.,vUp)*vec3(.82,1.25,1.28);
      }
      // A low golden rim on the lit side. Keep the original shade,
      // glass, signs and foreground deck, including the green reflections.
      if(uWorksDay>0. && (ki==23 || ki==1 || ki==7)){
        float facing=max(0.,dot(normal,directionalLights[0].direction));
        float rim=facing*facing*(1.-abs(normal.z));
        outgoingLight+=uWorksDay*(.16*reflectedLight.directDiffuse+
          vec3(.128,.070,.022)*rim*(ki==7?.36:1.));
        if(ki==23 && vWP.z< -12.)
          outgoingLight+=uWorksDay*vec3(.19,.109,.032)*rim;
      }
      // The bank and eaves keep the foot of the town in cool shade.
      // No change to people, the walking lane or the glass itself.
      if(uWorksDay>0. && (ki<10 || ki==23)){
        float bank=smoothstep(.35,1.9,-vWP.z)*(1.-smoothstep(1.05,3.8,vWP.y));
        outgoingLight*=1.-bank*vec3(.66,.57,.46)*uWorksDay;
      }`},
  drawn: {glsl: '\nuniform float uSeed;\n' + RESIN, uniforms: f => ({uSeed: f.seed = {value: 1}}),
    shine: 'if (ki == 23) { vec3 rw = (vec4(reflect(-normalize(vViewPosition), normal), 0.) * viewMatrix).xyz; gl_FragColor.rgb += works(rw) * (diffuseColor.rgb * .9 + .02) * .55; } if (ki == 26) { vec3 ii = normalize(normal + .09 * sin(vP.yzx * 4. + uTime2 * vec3(1.7, 2.3, 1.9))), rw = (vec4(reflect(-normalize(vViewPosition), ii), 0.) * viewMatrix).xyz; float fr = pow(1. - clamp(dot(normalize(vViewPosition), ii), 0., 1.), 2.6); gl_FragColor.rgb = vec3(.010, .011, .020) + works(rw) * .11 + vec3(.34, .26, .95) * fr * .42 + vec3(1.5, .05, .09) * smoothstep(.16, .5, diffuseColor.r); } if (ki == 25) gl_FragColor.rgb = resin(vP - vec3(-.46, 2.39, 1.55), dot(normalize(vViewPosition), normal)) * uSeed;\n        '}};

// The curtains run through all three hours.
export const NEW_LIGHT = true; // false: the level is drawn as before the new light
export const FINE = {
  hush: 0.72, catapult: 0.28, // the Eye, the catapult and the gate after sunset
  catapultDay: 0.2, // how bright its white paint is by day: as it comes it shone like a lamp here
  byHour: [1, 1, 1],
  // The Ivory Hand is nearly white: in parts 2 and 3 it keeps today's light, or its shading burns out.
  boss: {asleep: 1, awake: 1, 2: 0, 3: 0, fallen: 1},
  air: {strength: 0}, figures: 1.18,
  calm: .097, shadows: .43,
  curve: {glow: .72, threshold: 1.12, saturation: .987, vignette: .69},
  flags: {lampNight: [.805, .87, .81], day: [.135, .134, .50], dusk: [.135, .134, .50], night: [.225, .19, .236], red: [.34, .075, .14]},
  // Keep the original point lights. An extra pool on the reflective
  // deck washes over the watchtower door and the foot of the lamp.
  lamps: {boost: 0, tint: '#ffc76a', pool: 0},
  water: {ripple: .56, brightness: .88, mirror: [.94, .97, 1]},
  red: {strength: .64, solid: [1, .84, .96]},
  glsl: {
    // Roll the hottest amber and ivory back into the arch, especially
    // above the actors. The cyan poles have very little red.
    grade: `
      // The gate lantern hangs in front of the road. Carry the same
      // halo onto its brasswork on either side of the playing lane.
      float casing=smoothstep(.78,1.35,abs(d-road))*max(smoothstep(.15,.55,elevation),smoothstep(2.5,4.,d-road));
      local=max(local,casing*smoothstep(.002,.065,light));
      // Keep the falloff on the wall close to the window bars.
      figure=actor;
      float spill=(1.-pane)*(1.-actor)*(1.-pool);
      ordinaryLight*=1.-spill*dot(uEvening,vec3(.04,.44,.38));
      // Compensate for the lower red exposure around lamps and windows.
      ordinaryLight*=1.+.18*uBlood*(1.-pane)*smoothstep(.002,.07,light);
      // The portal sits on polished metal. Keep the warm reflection
      // in the plates and trim the night reflection in the ivory posts.
      sampleLight.b*=1.-.19*uBlood*pool*(1.-actor);
      sampleLight.rgb*=1.-.30*openNight*(1.-smoothstep(.0,.6,uBlood))*gate*(1.-pool);
      // Shade the portal enamel separately from its light on the road.
      float porcelain=gate*(1.-pool);
      sampleLight.rgb*=1.-porcelain*dot(uEvening,vec3(.44,.12,.36))
                         -pool*dot(uEvening,vec3(.06,.14,.56));
      // Keep the enamel fill out of the lit bars of the windows.
      if(light>.02 && d<road+8.){
        float enamel=smoothstep(.005,.03,sampleLight.g-sampleLight.r)*smoothstep(.02,.55,light);
        ordinaryLight.gb-=min(ordinaryLight.gb,sampleLight.gb)*(.45*enamel);
      }
      // The day curtains and the distant mills share the same light.
      // Ease their strongest blues and greens before the film curve.
      float distantSky=smoothstep(road+32.,road+55.,d);
      float polarDay=(1.-openNight)*(1.-uBlood);
      float blue=smoothstep(.018,.095,c.b-c.g);
      // Favour the high folds. The deep blue along the horizon is
      // already muted and separates the dark wheels from the trees.
      float highSky=smoothstep(-.02,.075,altitude.y+altitude.z*(v.y-.5));
      float ease=polarDay*(.05+.12*blue)*(.26+.74*highSky)+.024*uBlood;
      c=mix(c,vec3(dot(c,vec3(.2126,.7152,.0722))),distantSky*ease);
      float ivory=smoothstep(.47,1.05,min(c.r,c.g*1.35));
      c*=1.-.32*ivory*smoothstep(1.8,3.7,elevation)*(1.-smoothstep(42.,55.,d));
      // Separate faces and cloth from the opened shadows. Ease the fill
      // out of dark outlines and the brightest metal and hair.
      float key=dot(c,vec3(.2126,.7152,.0722));
      // Keep ink and shaded folds cool in front of glowing shops.
      // Let the key pick out hair and armour without raising the whites.
      float fill=(.17+.18*openNight)*smoothstep(.006,.055,key)*(1.-smoothstep(.36,1.2,key));
      c*=1.+actor*fill;
      // By day the sky opens the middle tones of houses and road. People, lamps and the deepest folds keep their light.
      float open=polarDay*(1.-distantSky)*(1.-actor)*(1.-pane)*(1.-gate)*(1.-smoothstep(.10,.55,key));
      c=c*(1.+.42*open)+open*vec3(.0022,.0040,.0062);
      // Give the pale machinery above the road a softer key.
      float metal=smoothstep(.22,.64,key)*(1.-gate)*(1.-actor)*(1.-pane);
      c*=1.-metal*smoothstep(1.3,3.8,elevation)*dot(uEvening,vec3(.52,.19,.38));
      // The gate's light on the ground, as Arnaud picked it: a wide warm glow with the stones showing through, never a white glare.
      float groundN=smoothstep(.45,1.,openNight)*(1.-smoothstep(0.,.7,uBlood))*(1.-smoothstep(0.,.3,actor))*smoothstep(-.6,-.4,elevation)*(1.-smoothstep(.06,.16,elevation))*(1.-smoothstep(road+1.6,road+2.8,d));
      if(groundN>0.){
        vec2 besideN=(canopy.x+(v.x-.5)*canopy.y*d-uDoors.xy)/3.3;
        float nearN=max(exp(-besideN.x*besideN.x)*uDoors.z,exp(-besideN.y*besideN.y)*uDoors.w)*groundN;
        float glareN=dot(sampleLight.rgb,vec3(.2126,.7152,.0722)), overN=max(0.,glareN-.20);
        vec3 softN=sampleLight.rgb*(min(glareN,.20)+overN/(1.+overN*8.))/max(glareN,.0001)*mix(vec3(1.),vec3(1.12,.93,.72),smoothstep(.20*.2,.20*1.2,glareN));
        sampleLight.rgb=mix(sampleLight.rgb,softN,groundN*step(.0001,pool));
        // The polish is uneven, so the glow is too.
        vec2 atN=vec2(canopy.x+(v.x-.5)*canopy.y*d,d);
        softN*=1.+.16*sin(atN.x*7.3+2.1*sin(atN.y*5.7))*sin(atN.y*9.1+1.7*sin(atN.x*4.3))+.10*sin(atN.x*19.+atN.y*13.)*sin(atN.y*27.-atN.x*11.);
        vec3 warmN=vec3(1.)+nearN*vec3(.35,.16,.02);
        c*=warmN; ordinaryLight*=warmN; sampleLight.rgb*=mix(vec3(1.),warmN,.8);
      }
    `,
    ground: `
      if(wp.y<-.98){
        // Narrow streaks of northern light on the lake beyond the rim.
        float streak=abs(fract(wp.x*.047+wp.z*.003)-.5);
        float broad=abs(fract(wp.x*.017-wp.z*.004)-.5);
        streak*=.54+broad;
        outgoingLight*=.79+.27*smoothstep(.09,.43,streak);
        outgoingLight+=mix(vec3(.002,.026,.032),vec3(.044,.002,.006),uBlood)
          *smoothstep(.13,.5,streak)*(1.-smoothstep(19.,48.,-wp.z));
      }else{
        outgoingLight*=.63;
        // The blue iron terrace behind the warm brass walking lane.
        outgoingLight+=uBlood*vec3(.032,.035,.086)*diffuseColor.g*7.;
      }
    `,
    solid: `
      // The lower edge of the curtain catches upward bevels. Opposite
      // faces see different colours, even on a wheel turning in shadow.
      vec3 polar=mix(vec3(.026,.38,.245),vec3(.20,.095,.46),smoothstep(-.65,.58,normal.x));
      polar=mix(polar,vec3(.54,.075,.028),uBlood);
      float lip=max(0.,normal.y+.24*grazing);
      float back=smoothstep(8.,19.,-vWP.z);
      if(ki==23 || ki==1){
        vec3 r=reflect(-normalize(vViewPosition),normal);
        float band=wst(r.y-.42-.31*r.x,.23);
        float bevel=lip*lip+.33*grazing;
        outgoingLight*=mix(.71,.43,back);
        outgoingLight+=polar*(.12+diffuseColor.rgb)*(.85*band+.55*bevel)*(1.-.6*back);
        outgoingLight+=vec3(.71,.39,.11)*diffuseColor.rgb*wst(r.x+.46-.18*r.y,.115)*(.38+.62*lip);
        // The bevel on the near brass wheels faces the street lights.
        if(vWP.z< -12. && uLocal.y>0.){
          float brass=smoothstep(.0,.08,diffuseColor.r-1.25*diffuseColor.b);
          outgoingLight+=vec3(.76,.49,.21)*diffuseColor.r*(.1+.74*bevel+.25*band)*brass*uLocal.y*(1.-1.5*uBlood);
          // A narrow brass glint where the bevel faces the low moon.
          float glint=wst(r.x+.8,.21)*smoothstep(.04,.4,r.y);
          outgoingLight+=vec3(.54,.32,.13)*glint*brass*uLocal.y*(1.-1.5*uBlood);
        }
        // The buildings' malachite shares the alloy shader. Read its
        // pigment before patina so worn brass never picks up this fill.
        // Stay behind the playable ledges and in front of the mill wheels.
        #ifdef USE_COLOR
        if(ki==23 && vColor.g>3.*vColor.r && vWP.z< -1.05 && vWP.z> -12.){
          float shade=1.-smoothstep(.055,.185,max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b)));
          outgoingLight.r*=1.-(.4+.56*uBlood)*shade;
          outgoingLight.r*=1.-.44*uLocal.y*shade;
          outgoingLight+=vec3(.012,.46,.32)*vColor.g*shade*(.84+.16*gLight);
        }
        #endif
        // Retain the reflected light in polished window and lamp trim.
        float trim=smoothstep(-15.,-8.,vWP.z);
        outgoingLight=mix(outgoingLight,base,smoothstep(.02,.31,base.r-base.b)*max(trim,smoothstep(.73,1.6,base.r)));
        // Warm the midtones of the vertical brass plates under the red moon.
        outgoingLight.rg*=1.+uEvening.z*vec2(.66,1.08)*smoothstep(.035,.14,diffuseColor.r-diffuseColor.b)*
            smoothstep(-12.,-7.,vWP.z)*(1.-smoothstep(.18,.48,outgoingLight.r));
      }else if(ki==7){
        float high=smoothstep(-.1,4.2,vWP.y);
        outgoingLight*=.79+.26*high;
        outgoingLight+=polar*(.024+.22*high+.25*uEvening.y)*(.34*grazing+lip*lip)*gLight;
      }else if(ki==24){
        outgoingLight*=vec3(.78,.76,.76);
        // Keep the brushed brass warm where the sky reflects in the road.
        outgoingLight.b*=1.-(.17+.09*(1.-uLocal.y))*(1.-uBlood)*max(0.,vUp);
      }else if(ki==4){
        outgoingLight=base;
      }else if(ki==11 || ki==12){
        // Undo the red hour's exposure cut for the glass. The shared
        // lamp pass takes its colour directly from this source.
        base/=1.-.09*uBlood;
        // By day the panes are a calmer amber, brighter towards the top of each window. The evening keeps a third of that. At night and under the red moon they burn as before.
        float high=vWP.y<3.7?smoothstep(.7,3.1,vWP.y):smoothstep(4.6,5.6,vWP.y);
        // Only the bright glass steps down. The dim shelves of the shops stay readable.
        float burn=max(base.r,max(base.g,base.b)), hot=smoothstep(.35,.9,burn);
        vec3 amber=base*vec3(1.,1.+.23*hot,1.)/(1.+.75*burn*burn)*mix(1.,mix(.73,1.07,high),hot)+vec3(.03,.038,.05)*hot;
        base=mix(base,amber,max(uWorksDay,.35*uEvening.x)*(ki==11?.5:1.));
      }else if(ki==3 || ki==5 || ki==8){
        outgoingLight*=.67+.12*max(vUp,0.);
      }
    `,
  }
};
