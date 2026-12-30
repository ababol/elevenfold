// The new areas of the garden, all in one place: where they are, their light, what grows there and their weather.
// flood = flooded glasshouses, night = night garden, winter = frozen winter garden. Metres along the road.
import * as T from 'three';
export const SUN_WAY = {low: .17, high: .192};
export const GLASS_ROOF = true; // keep the light low as it passes the greenhouse
const rnd = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); }, smooth = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); }; // own copies: kit.js reads the materials, which read this file
// The numbers below are the places of the long level; `moved` brings them to the shorter road of the tower defence test (null: left out).
export const moved = x => x <= 90 ? x : x < 150 ? null : x < 197 ? x - 60 : x < 258 ? null : x < 334 ? x - 123 : x - 116;
export const AREAS = {flood: [98, 132, 3], night: [152.5, 207, 4.5], winter: [219, 429, 3]}, KEYS = [...Object.keys(AREAS), 'forest', 'plain', 'spring', 'autumn'];
// Forest and plain: where they are stands in the rules (WOODS, PLAINS), because trees that can be cut follow them too.
const LANDS = {forest: WOODS.map(([a, b]) => [a * 0.05, b * 0.05, 5]), plain: PLAINS.map(([a, b]) => [a * 0.05, b * 0.05, 4])};
// The road runs through these: a palm house, a cave under a hill, a glass gallery. Light and season change inside them. Name, middle, half width, height of the hill behind it that hides the next area.
export const PASSAGES = [['flood-hall', 98, 8, 0], ['night-cave', 155.5, 10.5, 15], ['winter-gallery', 219, 8, 15]];
// Where the town can build in the gardens: dry ground in the water, and no plant or old stone in the way. how far x is from the middle of such a place: 1 on it, 0 beside it.
const SITES = [...FARMS, ...COTTAGES.map(([x]) => x), ...LINES, ...TOWERS].filter(x => x > LINES[1]).map(x => x * 0.05);
export const site = (x, half = 2.3, soft = 1.4) => SITES.reduce((m, s) => Math.max(m, 1 - smooth(half, half + soft, Math.abs(x - s))), 0);
export const inPassage = (x, z = -3, more = 0.6) => z < 0 && z > -10 && PASSAGES.some(([, c, w]) => Math.abs(x - c) < w + more);
// First a rock step the passage leans on, then a soft green slope that rises behind it.
export const hill = (x, z) => PASSAGES.reduce((h, [, c, w, high]) => { if (!high || z > -7) return h; const d = Math.abs(x - c + Math.sin(z * 0.13 + c) * 2.2), back = smooth(-9, -36, z); return h + (high * 0.3 * smooth(-8.4, -11.5, z) * (1 - smooth(w - 2, w + 5, d)) + high * 0.85 * back * (1 - smooth(w - 4, w + 20, d))) * (0.9 + 0.1 * Math.sin(x * 0.43 + z * 0.17)); }, 0);
export const weigh = (k, x) => LANDS[k] ? Math.max(0, ...LANDS[k].map(r => part(r, x))) : AREAS[k] ? part(AREAS[k], x) : 0;
const part = ([a, b, s], x) => {return smooth(a - s, a + s, x) * (1 - smooth(b - s, b + s, x)); };
const g = ([a, b, s], n) => `float ${n}(float x){return smoothstep(${(a - s).toFixed(1)},${(a + s).toFixed(1)},x)*(1.-smoothstep(${(b - s).toFixed(1)},${(b + s).toFixed(1)},x));}`;
export const AREA_GLSL = g(AREAS.flood, 'arF') + g(AREAS.night, 'arN') + g(AREAS.winter, 'arW0') + `uniform vec4 uGlobe;float arQ(float x){float d=abs(x-uGlobe.x);return 1.-smoothstep(uGlobe.y-3.,uGlobe.y+3.,d);}float arE(float v,float s){return clamp(1.-abs(v-s),0.,1.);}float arT(float x,float s){return (1.-smoothstep(86.,92.,abs(x-uGlobe.x)))*mix(arE(uGlobe.z,s),arE(uGlobe.w,s),arQ(x));}float arS(float x){return arT(x,2.);}float arA(float x){return arT(x,3.);}float arW(float x){return arW0(x)*(1.-min(1.,arS(x)+arA(x)));}` + /* the seasons of the boss fight (globe.js): uGlobe = where it begins, how far it has come, the old season, the new one */ LANDS.forest.map((r, i) => g(r, 'arG' + i)).join('') + LANDS.plain.map((r, i) => g(r, 'arL' + i)).join('') + `float arG(float x){return ${LANDS.forest.map((r, i) => `arG${i}(x)`).join('+')};}float arL(float x){return ${(LANDS.plain.map((r, i) => `arL${i}(x)`).join('+') || '0.')};}` + `float arP(float x){return ${PASSAGES.map(([, c, w]) => `step(abs(x-${c.toFixed(1)}),${(w + 0.2).toFixed(1)})`).join('+')};}` + '\n';
// Same order as HOURS in sky.js: top, middle, horizon, cloud, sun, its strength, light from above, from below, both, mist, exposure

// From the cave on, the gardens use the evening renderer by day too, up to
// the end of the road. It begins under the cave's roof and may not end in the
// open: people walk up and down at the last wall (Arnaud, 30 December 2026).
const gardenMix = x => smooth(148,157,x);
// How far the evening has come. Only this turns the sun, never the place.
let evening = 0;
const DAZZLE = .38;
const EVENING = {
  night: ['#090c36', '#242566', '#674b84', '#54488a', '#b6deff', 2.45, '#5968da', '#254699', 0.74, '#272365', 1.22],
  winter: ['#5a87c2', '#98bce0', '#e9eef2', '#f4f7fa', '#fff0de', 2.7, '#b0d7ff', '#adc4e6', 1.0, '#d5e1ea', 0.98]};

export const BASE = {
  mood(m,x,end) { m.forest *= smooth(end-2,end+9,x); },
  weight: (k,dusk,night) => (1-night*(k==='winter'?.7:.9))*(1-dusk*(k==='night'?0:.45)),
  dark: m => m.night,
  apart: (m,k) => k-.65*m.night-.3*m.winter-.7*m.flood-.3*m.forest,
  head: 'uniform float uPlain;', // full daylight in town, 0 to 1 (level.js)
  solid: `
      if(uArea>.5){float aw=arW(vWP.x),af=arF(vWP.x);if(aw>.01&&ki!=11&&ki!=12&&ki!=13&&ki!=18){gSnow=aw*smoothstep(.38,.62,vUp+(cn(vWP*1.7)-.5)*.5+(cn(vWP*6.)-.5)*.2);diffuseColor.rgb*=mix(vec3(1.),vec3(.86,.93,1.04),aw);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.90,.97)*(.75+.25*gLight),gSnow);}
       if(af>.01)diffuseColor.rgb*=mix(vec3(1.),vec3(.50,.58,.46),af*smoothstep(-.15,-.45,vWP.y+.12*cn(vWP*2.)));}`,
leaves: `
      // The woods on the hills behind the town: a deeper green by day and at
      // dusk, with darker hollows between the lit crowns.
      if(uArea>.5){
        float woods=smoothstep(-9.,-13.,vWP.z)*(1.-smoothstep(46.,72.,abs(vWP.x)))*smoothstep(.0,.18,(uSunCol.r-uSunCol.b)/max(.001,uSunCol.r));
        // The lilacs keep their flowers.
        woods*=1.-smoothstep(-.02,.05,diffuseColor.b-diffuseColor.g);
        float l=dot(diffuseColor.rgb,vec3(.21,.72,.07));
        vec3 deep=mix(vec3(l),diffuseColor.rgb,mix(1.30,1.02,uPlain))*mix(vec3(.90,.91,.50),vec3(.70,.67,.49),uPlain)*mix(.52,mix(1.04,.92,uPlain),smoothstep(.03,.30,l));
        diffuseColor.rgb=mix(diffuseColor.rgb,max(deep,0.),woods);
      }
      // Temper the hanging violet flowers in town, including in daylight.
      if(uArea>.5 && abs(vWP.x)<32.){
        float violet=smoothstep(.01,.12,diffuseColor.b-diffuseColor.g);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.21,.72,.07))),.25*violet);
      }
      if(uArea>.5){float aw=arW(vWP.x),an=arN(vWP.x),l=dot(diffuseColor.rgb,vec3(.3,.6,.1)),gr=smoothstep(-.02,.05,diffuseColor.g-max(diffuseColor.b,diffuseColor.r*.92));
       if(an>.01)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.62,.66)*l*1.15+vec3(.006,.012,.03),an*(.25+.6*gr));
       {float as_=arS(vWP.x),aa=arA(vWP.x);if(as_+aa>.01){float hv=fract(sin(dot(floor(vWP*vec3(.55,.8,.55)),vec3(12.9,78.2,37.7)))*4375.5);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.96,.50,.62),vec3(1.,.80,.84),hv)*(.35+l*1.6),as_*.85);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.72,.16,.05),vec3(1.,.56,.12),hv)*(.25+l*1.7),aa*.92);}}
       if(aw>.01)diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.30,.42,.50),vec3(.90,.95,1.),smoothstep(.03,.42,l)),aw*.9);}`,
};
// Daylight and moonlight in town. Only the travel gate needs a softer
// enamel reflection at night. The travellers keep their own lighting.
export const townLight = {value: new T.Vector2()};
const unlit = {value: new T.Vector2()};
export const gateLight = {value: new T.Vector2()}; // evening and night, red moon: the gate stands a step below the lamps (Arnaud, 28 December 2026)
export const SURFACES = {
  // Start with cream glass in both renderers, before the evening bloom.
  still: {shine: `
    if(uArea>.5 && (ki==10||ki==11||ki==12)){
      float pane=uNight*(1.-smoothstep(20.,50.,abs(vWP.x)));
      outgoingLight*=mix(vec3(1.),vec3(1.05,.82,.52),pane);
    }`},
  drawn: {
    uniforms: f => ({uGateLight: f.model === 'gate-a' ? townLight : unlit, uGateHush: f.model === 'gate-a' ? gateLight : unlit}),
    glsl: 'uniform vec2 uGateLight,uGateHush;',
    shine: `
      if(uGateLight.y>0.){
        vec3 enamel=gl_FragColor.rgb;
        float fan=smoothstep(2.94,3.10,vP.y);
        vec3 quiet=mix(vec3(dot(enamel,vec3(.213,.715,.072))),enamel,.81);
        gl_FragColor.rgb=mix(enamel,quiet*mix(.79,.66,fan),uGateLight.y);
      }
      if(uGateHush.x>0.){
        vec3 enamel=gl_FragColor.rgb;
        float value=dot(enamel,vec3(.213,.715,.072)),fan=smoothstep(2.94,3.10,vP.y),paint=smoothstep(.12,.55,value);
        // The leaves of the fan stay clearly lit, their yellow and mint no longer burn.
        vec3 calm=mix(vec3(value),enamel,mix(.84,.74,fan));
        calm*=mix(1.,mix(.55,.50,fan),paint)*mix(vec3(1.),vec3(.92,.74,.68),uGateHush.y);
        gl_FragColor.rgb=mix(enamel,calm,uGateHush.x*(1.-.6*uGateLight.y));
      }`
  }
};
// The garden behind the town gate is full of sunlit leaves (view/gates/gate-a.js).
export const GATE_LEAVES = true;
export const NEW_LIGHT = true; // false: the level is drawn as before the new light
export const FINE = {
  flags: {localNight:true, dusk:[1.10,.86,.66], plain:[1.50,1.35,1.16], night:[.54,.47,.49], lampNight:[.60,.74,.96], red:[.78,.149,.27]},
  weight({x, hour, active, phase, gate, age}) {
    evening = smooth(0,1,hour);
    if (active || phase === 'fallen' && !gate) return 0;
    return Math.max(evening, gardenMix(x)) * (gate ? smooth(0,4,age) : 1);
  },
  environment: .81, moonDim: .77, moods: EVENING, image: 'blend', sunset: 1, leaves: {blur:.94},
  outside: m => 1-Math.max(m.night,m.winter),
  light({now,shared,u,path,mood,fine,dusk,night,q,keyLight}) {
      // The seasonal colours already enter gradually with the passage weight.
      if(path){
        const up = Math.sin(Math.PI*T.MathUtils.clamp(night>=.5 ? path.moon : path.sun,0,1));
        const key=keyLight.copy(now.dir);
        key.y=.39+.56*up;
        now.light.lerp(key.normalize(),Math.min(fine,evening)).normalize();
        now.strength*=1+fine*(.38-.36*(mood.winter||0));
        now.exposure*=1-.14*fine*(mood.winter||0);
      }
      shared.uCool.value=mood.night||0;
      const frost=shared.uPale.value=(mood.winter||0)*fine;
      now.sun.lerp(q.set('#ffca88'),frost*(1-night)*.93);
      now.hemi[0].lerp(q.set('#80baff'),frost*.86);
      now.hemi[1].lerp(q.set('#6c99de'),frost*.8);
      now.fog.lerp(q.set('#9ebce6'),frost*(1-night)*.82);
      now.strength*=1+.34*frost*(1-night);
      // By day the sun shines on the snow from the front: less of it, or the snow burns out.
      now.strength*=1-DAZZLE*frost*(1-evening);
      const ember=shared.uEmber.value=T.MathUtils.smoothstep(dusk,.64,1)*(1-T.MathUtils.smoothstep(night,.5,.92))*
        (1-Math.max(mood.night||0,mood.winter||0))*fine*(1-(path?.turnFade||0));
      now.hemi[0].lerp(q.set('#879eee'),ember);
      now.hemi[1].lerp(q.set('#554366'),ember);
      now.fog.lerp(q.set('#ab7299'),ember*.85);
      now.sun.lerp(q.set('#ff9351'),ember*.92);
      now.power*=1-.24*ember; now.exposure*=1-.12*ember;
      u.sunC.value.copy(now.sun);
      u.weights.value.set(dusk,Math.max(night,(mood.night||0)*.49),frost);
      now.exposure*=1+fine*(.14+night*.17-.16*dusk*(1-night));
      if(path){
        // Moonlight picks out the crowns. Keep the sky bounce off the hill
        // and glasshouse low, including when the reflection probe refreshes.
        const openNight = night * (1-Math.max(mood.night||0,mood.winter||0));
        now.strength*=1-.24*openNight;
        now.power*=1-.15*openNight;
        // Compensate for the lean ground and cooler indirect light.
        now.hemi[0].lerp(q.set('#8dcdff'),frost*.55);
        now.power*=1+fine*(.36*frost+.06*shared.uCool.value);
        now.exposure*=1+fine*(.10*frost+.036*shared.uCool.value-.10*T.MathUtils.smoothstep(night,.55,1));
      }
  },
  glsl: {
    contact: `// Occlusion samples below the snow line see the flat ice as an occluder.
        float contact=shade*(1.-.94*smoothstep(24.,45.,d))*(1.-uPale*(1.-smoothstep(-.55,-.03,elevation)));`,
    grade: `// Moonlit foliage and snow retain blue skylight in the shade.
        if(uCool>0.)c*=mix(vec3(1.),vec3(.86,.97,1.115),uCool);
        if(uPale>0.)c+=vec3(.016,.023,.032)*uPale*smoothstep(.0,.086,c.g)*(1.-smoothstep(.10,.51,c.g));`,
    rock: (detail) => `
        // Keep the full-size rock relief on the mushroom cave. The normal
        // map is already available in the level's ordinary material array.
          float cave=arN(vWP.x);
          if(cave>0.){
            vec3 stone=tri(uDetail,vP*gA.y*${detail.toFixed(3)},normalize(vN0),gA.x,slope);
            finish=mix(finish,stone,cave);
            slope*=.81*cave;
          }
`,
    pigment: `
      if(ki==15){
        outgoingLight-=totalSpecular*.88;
        float soft=smoothstep(.33,1.16,outgoingLight.g);
        outgoingLight*=mix(vec3(1.),vec3(.48,.61,.54),soft);
      }
      if(vWP.z>3.){
        float soak=1.-smoothstep(-.72,-.5,vWP.y);
        outgoingLight*=mix(vec3(1.),vec3(.37,.45,.47),soak);
        // Low tufts on the wet stones sit in the bank's shadow.
        if(ki==15)outgoingLight*=mix(vec3(.48,.62,.56),vec3(1.),soak);
        outgoingLight+=soak*diffuseColor.rgb*vec3(.16,.29,.26);
        if(ki==15)outgoingLight+=soak*diffuseColor.rgb*vec3(.20,.25,.16);
        outgoingLight=mix(outgoingLight,vec3(.30,.39,.5),.64*arW(vWP.x));
        // The large flooded-garden pads are solid meshes, unlike the little shore lilies.
        if(vWP.z>4.5 && vWP.y<-.46 && uLocal.x>0.){
          float green=smoothstep(.0,.06,diffuseColor.g-max(diffuseColor.r,diffuseColor.b));
          float value=dot(outgoingLight,vec3(.2,.7,.1));
          vec3 moonPad=vec3(.002,.009,.017)+value*vec3(.11,.40,.48);
          outgoingLight=mix(outgoingLight,mix(outgoingLight*vec3(.76,.60,.69),moonPad,uLocal.y),green*uLocal.x);
        }
      }
      if(diffuseColor.g>diffuseColor.b*1.7 && diffuseColor.g>.75*diffuseColor.r){
        outgoingLight*=mix(vec3(1.),vec3(.46,.56,.52),smoothstep(.36,.96,outgoingLight.g));
      }
      // Bring back the warm middle values in stone and timber. Avoid
      // tiny isolated white tufts competing with faces under the canopy.
      if(ki==15)outgoingLight/=1.+.83*outgoingLight.g;
`,
    dusk: `
        // The high tower panes reflect blue sky, unlike the lit windows below.
        if(ki==10 && vP.y>5.5)
          outgoingLight=mix(outgoingLight,outgoingLight*vec3(.42,.64,.76)+vec3(.021,.055,.072),uEmber);
        // Keep the grazing reflection on the paving below the lamp glow.
        if((ki==20||ki==19) && vWP.y<.10 && vWP.z<-1.5){
          outgoingLight-=totalSpecular*vec3(.61,.60,.77)*uEmber;
          outgoingLight/=1.+uEmber*max(0.,outgoingLight.b-.11)*4.;
        }
`,
    recess: `
        // A little more air between the road and the long garden wall.
        float farWall=smoothstep(3.,10.,-vWP.z);
        if(ki<=6||ki==19||ki==20){
          outgoingLight+=(1.-smoothstep(.015,.13,outgoingLight.g))*vec3(.003,.004,.009)*lit;
          outgoingLight=mix(outgoingLight,vec3(.083,.088,.15),farWall*.125);
        }
`,
    spill: `
          // Warm the wall panes and keep the dome translucent above its lit band.
          float town=1.-smoothstep(20.,50.,abs(vWP.x));
          float amber=town*lit*(1.-uBlood);
          if(ki==11||ki==12||ki==10)outgoingLight*=mix(vec3(1.),vec3(.83,.82,.70),amber);
          if(vWP.y>4. && vWP.z>-8. && vWP.z<0. && ki!=11 && ki!=12)
            outgoingLight+=vec3(.145,.147,.14)*amber*smoothstep(4.,5.2,vWP.y);
          // Transoms light the recess and the stones around the doorway.
          vec2 lintel=(vP.xy-vec2(0.,2.15))*vec2(1.48,1.82);
          if(ki<=5||ki==12)pool+=.36*exp2(-dot(lintel,lintel))*smoothstep(-6.,-3.,vWP.z);
          // The garden wall repeats every four metres. Light falls away
          // from the recessed windows before it reaches the next buttress.
          vec3 reveal=vec3(mod(vWP.x+2.,4.)-2.,vWP.y-2.1,vWP.z+10.);
          pool+=.095*exp2(-dot(reveal,reveal));
`,
    solid: (tag) => `
      // The glasshouse has its own material set and receives no garden-wall light.
      ${tag==='own' ? `
      if(vWP.z<2.8 && vWP.y>-.05){
        if(ki<=4||ki==19||ki==20){
          outgoingLight+=uLocal.x*arF(vWP.x+10.)*vec3(.013,.023,.052)*(.36+.64*max(vUp,0.));
        }
      }` : ''}
      if(ki==15 && uLocal.x>0. && vWP.z<2.8 && vWP.y>0.){
        float fruit=smoothstep(.03,.24,diffuseColor.r-diffuseColor.g);
        outgoingLight+=uLocal.x*(diffuseColor.rgb*(vec3(.115,.19,.235)+fruit*vec3(.50,.29,.12))
          +vec3(.002,.009,.019))*(.68+.54*max(vUp,0.));
        vec3 cool=mix(vec3(.72,.60,.76),vec3(.38,.54,.88),uLocal.y);
        outgoingLight*=mix(vec3(1.),cool,uLocal.x*(1.-fruit));
      }
      if(ki==9)outgoingLight+=grazing*(.08+diffuseColor.rgb)*.34;
      if(ki==21||gSnow>.1){
        // The blue skylight reaches the cavities, the sun passes through exposed edges.
        outgoingLight+=uSunCol*(.12+grazing*.62)*max(gSnow,.45);
      }
`,
    canopy: `
      // Ground cover and crown occlusion share the same forest boundary.
      float wood=arG(vWP.x);
      if(wood>0. && vWP.y<1.6 && vWP.z<0.){
        outgoingLight=mix(outgoingLight,outgoingLight*.78/(1.+outgoingLight.g*1.12)+vec3(.016,.039,.014),wood);
      }
      if(vWP.z>3.){
        // Keep the pad and blossom pigments in the same light as the reflected sky.
        float ice=arW(vWP.x), blue=arN(vWP.x);
        outgoingLight=base+scatter*thin*.30;
        if(vWP.y<-.46){
          outgoingLight=mix(outgoingLight,outgoingLight*vec3(.78,1.2,.82)+vec3(.008,.054,.037),blue);
          // Sky in the waxy pads. Preserve the flowers and the frozen canal.
          float blossom=smoothstep(.12,.48,diffuseColor.b-diffuseColor.g);
          vec3 pad=outgoingLight*vec3(.64,.60,.59)+vec3(.002,.006,.012);
          vec3 moonPad=vec3(.003,.012,.020)+dot(outgoingLight,vec3(.2,.7,.1))*vec3(.05,.18,.22);
          outgoingLight=mix(outgoingLight,mix(pad,moonPad,uLocal.y),uLocal.x*(1.-blossom));
          outgoingLight+=blossom*vec3(.15,.128,.21);
          outgoingLight=mix(outgoingLight,vec3(.28,.45,.57)+diffuseColor.rgb*.32,ice*.83);
        }
      }else{
        // Keep the painted variation within each tuft. Avoid grazing highlights
        // on individual leaf cards, whose normals turn abruptly at their seams.
        float high=smoothstep(.6,5.5,vWP.y);
        float green=smoothstep(-.013,.028,diffuseColor.g-max(diffuseColor.r*.9,diffuseColor.b));
        vec3 pigment=diffuseColor.rgb;
        if(uCool>0.){
          vec3 cool=(base-totalSpecular)*vec3(.95,1.03,1.08)+pigment*vec3(.03,.07,.095);
          cool+=vec3(.005,.023,.032)*high*(.65+.35*crown);
          outgoingLight=mix(outgoingLight,cool,uCool*.55);
        }
        if(uLocal.x>0.){
          // Only the sun-facing tops receive orange. Use broad diffuse
          // lighting in the hollows, losing red as the moon takes over.
          float dark=smoothstep(.22,.96,uLocal.y);
          vec3 light=base-totalSpecular;
          vec3 shade=light*vec3(.46,.51,.51)+pigment*vec3(.16,.19,.104)+vec3(.010,.009,.017);
          float sunward=smoothstep(-.25,.84,dot(normal,sv)+.23*leafUp);
          shade+=vec3(.062,.025,.009)*sunward*sunward*high;
          vec3 moon=light*vec3(.25,.46,.39)+pigment*vec3(.015,.078,.044)+vec3(.001,.006,.009);
          moon+=vec3(.004,.012,.022)*crown*high;
          vec3 twilight=mix(shade,moon,dark);
          outgoingLight=mix(outgoingLight,twilight,green*uLocal.x);
          outgoingLight+=uLocal.x*(vec3(.23,.115,.033)*warmSpill(vWP)*(.15+pigment));
          outgoingLight+=uLocal.x*(1.-green)*pigment*vec3(.21,.12,.19);
        }
      }
`,
    glass: `
      if(abs(wp.x)<30. && wp.y>4.){
        float dome=smoothstep(4.,5.2,wp.y)*uLocal.x*(1.-uBlood);
        outgoingLight+=dome*vec3(.46,.43,.36);
        diffuseColor.a+=.22*dome*(1.-diffuseColor.a);
      }
      if(uPale>.01){
        vec2 st=vec2(wp.x+wp.z,wp.y-.2*wp.z);
        vec4 crystals=texture(uFinish,vec3(st*.23,7.));
        float rime=smoothstep(.53,1.08,crystals.b+.42*crystals.a+.24*edge)*uPale;
        outgoingLight=mix(outgoingLight,vec3(.64,.86,1.1),rime*.76);
        diffuseColor.a+=rime*(1.-diffuseColor.a)*.72;
      }
`,
  }
};

export const MOODS = {
  flood: ['#3a7f9e', '#7fc6cf', '#f3f4cf', '#fbf7e2', '#ffe9b0', 4.7, '#cfeee6', '#8fae86', 1.0, '#bfded0', 1.02],
  night: ['#0d1a44', '#1f3f78', '#4f7f9c', '#35528a', '#a9c4ff', 1.75, '#6c93d6', '#2c5560', 0.95, '#24506a', 1.22],
  forest: ['#3f86b4', '#86bccb', '#dfeed0', '#f4f6e4', '#ffe7b0', 3.7, '#c4e0c0', '#6d8a58', 0.95, '#a9cdb0', 1.0],
  plain: ['#2f7fc4', '#7cc0e4', '#f8f1d2', '#ffffff', '#fff0c4', 4.9, '#d6ebf5', '#a9b774', 1.05, '#d8e9e4', 1.03],
  spring: ['#4f9ed6', '#a4d3e8', '#ffe3ea', '#fff3f4', '#ffeccb', 4.4, '#ffe9f0', '#a8bd7c', 1.05, '#f3dbe2', 1.03],
  autumn: ['#3a2a4e', '#a5503a', '#ffb164', '#f39a63', '#ffab5a', 4.0, '#f4b48c', '#8a5636', 1.0, '#e09a6a', 1.1],
  winter: ['#7f9fc0', '#b4cbdc', '#e9eef2', '#f4f7fa', '#fff0de', 2.7, '#dce9fa', '#b9c6d6', 1.0, '#d5e1ea', 0.98]};
export const MIST = {flood: [42, 290], night: [20, 170], forest: [22, 115], plain: [60, 420], winter: [20, 210], spring: [34, 300], autumn: [40, 260]}; // where the haze begins and closes
export const MODELS = ['flood-nave', 'flood-gable', 'flood-lilies', 'flood-palm', 'night-caps', 'night-low', 'night-bells', 'night-tree', 'winter-dome', 'winter-tree', 'winter-fountain', 'winter-plants', 'winter-ice', ...PASSAGES.map(p => p[0])];
// Old landmarks that make room (by their place in metres)
export const clears = (name, x) => PASSAGES.some(([, c, w]) => Math.abs(x - c) < w + 5) || weigh('flood', x) > 0.3 && /ruin|statue|cliff|rock/.test(name) || weigh('night', x) > 0.3 && /ruin|tree-landmark/.test(name) || weigh('winter', x) > 0.3 && /ruin-dome|tree-landmark/.test(name) || weigh('plain', x) > 0.4 && /cliff|column|rock|tree-landmark/.test(name) || !/cliff/.test(name) && site(x, 3.2, 0.1) > 0;
// name, x, z, turn, size, height
const PLACES = [
  ['flood-nave', 178.5, -13.4, 0.05, 1.05], ['flood-gable', 190.5, -8.6, -0.25, 0.95], ['flood-palm', 168.8, -8.4, 2.2, 1.1], ['flood-palm', 192.5, -12, 4, 1.15],
  ['flood-lilies', 171.6, -6.1, 3.3, 1.05], ['flood-lilies', 180, -6.4, 0.3, 0.95], ['flood-lilies', 188.6, -6.6, 2.9, 1], ['flood-lilies', 164, 6.4, 0.2, 0.9], ['flood-lilies', 173.4, 7.4, 2.8, 1], ['flood-lilies', 185, 6.6, 0.1, 0.85],
  ['night-tree', 299.5, -12, 0.15, 1], ['night-caps', 292.8, -8.6, 0.1, 0.95], ['night-caps', 314.5, -9.4, -0.5, 1.15], ['night-caps', 306.5, -20, 0.6, 1.7], ['night-caps', 317.5, -22, 0.2, 1.8],
  ['night-bells', 291.2, -4.4, 0.3, 0.9], ['night-bells', 304.4, -5.4, 1.4, 1], ['night-bells', 319.8, -4.9, 2.6, 1], ['night-bells', 325, -5.4, 0.7, 0.9],
  ...[290.6, 295.4, 297.2, 302.6, 310.4, 313, 317.2, 322.4, 325.6].map((x, i) => ['night-low', x, i % 3 === 2 ? 2.15 : -2.35 - rnd(i, 4) * 0.7, rnd(i, 5) * 6, i % 3 === 2 ? 0.6 : 0.85 + rnd(i, 6) * 0.5]),
  /* no trees behind the boss (Arnaud, 2026-12-25) */ ['winter-dome', 365, -14, 0, 1], ['winter-fountain', 350.6, -7.4, 0.2, 1], ['winter-fountain', 381.5, -8.2, -0.3, 0.9], ['winter-tree', 344.4, -8.8, 0.5, 1],
  ['winter-plants', 347.2, -3.9, 0.05, 1], ['winter-plants', 358.6, -4.1, 3.2, 0.95], ['winter-plants', 372.2, -3.9, 0.1, 1.05], ['winter-plants', 384.6, -4, 3.1, 1], ['winter-ice', 354.6, -4.4, 0.2, 0.9], ['winter-ice', 377.4, -4.8, 2.7, 1.15], ['winter-ice', 392.5, -6, 0.8, 1.5], ['winter-ice', 363, 6.6, 0.4, 0.7], ['winter-ice', 382, 7.4, 2.2, 0.85]];
// Light that falls on the road from glowing plants, for the few lamps of the game: x, y, z, colour, strength, reach
export const GLOWS = [[277, 2.4, -3.5, '#6fdcff', 0.8, 9], [284.5, 2.6, -3.5, '#5fe6ff', 1.6, 12], [292.8, 3.4, -5.5, '#5fe6ff', 1.5, 14], [299.5, 3, -7.5, '#59c8ff', 1.3, 13], [304.4, 2, -3.5, '#7aa8ff', 0.9, 9], [314.5, 3.6, -6, '#5fe6ff', 1.6, 15], [319.8, 2, -3.4, '#7aa8ff', 0.9, 9], [325, 1.2, -1.6, '#7ad0ff', 0.7, 8]].map(([x, ...o]) => [moved(x), ...o]);

export function plantAreas(scene, {still, relod, have, groundAt, water, mats, shared}) {
  const all = [], live = []; const add = (m, x, reach) => { scene.add(m); all.push({m, x, reach}); return m; };
  for (const [name, x0, z, turn, s] of PLACES) { const x = moved(x0); if (!have(name) || z > -10 && z < 3 && site(x, /palm|caps|tree|gable|lilies/.test(name) ? 3.4 : 2.4, 0.1) > 0) continue; const m = still(name, 1, mats()), wet = name.startsWith('flood') || z > 3; m.position.set(x, wet ? (weigh('flood', x) > 0.5 || z > 3 ? water : groundAt(x, z) + 0.2) : groundAt(x, z) - 0.04, z); m.rotation.y = turn; m.scale.setScalar(s); add(m, x, 60); all.at(-1).size = s; m.userData.fine = true; }
  // The angry boss walks to the town: it tears down what stands in its way, and that stays down until a new game.
  const halls = []; for (const [name, c, w] of PASSAGES) { if (!have(name)) continue; const own = mats(true), m = still(name, 0, own); m.position.set(c, 0, 0); add(m, c, 60); halls.push({m, c, w, own, gone: 0}); m.userData.hall = true; }
  const tear = (bossAt, dt) => { for (const h of halls) { if (bossAt === null) h.gone = 0; else if (Math.abs(bossAt - h.c) < h.w + 9 || h.gone) h.gone = Math.min(1, h.gone + dt * 0.7); for (const k of ['solid', 'leaf']) h.own[k].uniforms2.uFade.value = h.gone; if (h.gone >= 1) h.m.visible = false; for (const q of h.m.children) if (q.name === 'glass') q.visible = h.gone < 0.1; else q.castShadow = h.gone < 0.5; } };
  /* mist that lies between the plants */
  const mist = (from, to, z, high, color, a, speed) => { const m = new T.Mesh(new T.PlaneGeometry(to - from, high), new T.ShaderMaterial({transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: {uTime: shared.uTime, c: {value: new T.Color(color)}, a: {value: a}, v: {value: speed}, fade: {value: 1}}, vertexShader: 'varying vec2 u;varying vec3 w;void main(){u=uv;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}', fragmentShader: `uniform float uTime,a,v,fade;uniform vec3 c;varying vec2 u;varying vec3 w;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){vec2 p=vec2(w.x*.16-uTime*v,w.y*.5+w.z);float k=n(p)*.6+n(p*2.3+4.)*.4;float e=smoothstep(0.,.08,u.x)*smoothstep(1.,.92,u.x);gl_FragColor=vec4(c,a*fade*e*smoothstep(.25,.85,k+.25)*pow(max(0.,1.-u.y),1.5)*smoothstep(0.,.35,u.y)*2.);}`})); m.position.set((from + to) / 2, high / 2 - (color === '#e9f6d8' ? 0.9 : 0.5), z); m.renderOrder = 3; m.layers.set(1); add(m, (from + to) / 2, (to - from) / 2 + 30); live.push(m.material.uniforms.fade); return m; };
  mist(163, 205, -4.4, 2.2, '#5fb4c8', 0.30, 0.05); mist(165, 205, -10.8, 4, '#3d8fb0', 0.42, 0.035); mist(168, 202, -17, 7, '#2f6f9a', 0.5, 0.02);
  mist(225, 296, -5.2, 1.5, '#f2f8ff', 0.4, 0.35); mist(229, 296, -10.5, 3.4, '#e4eef8', 0.45, 0.25); mist(107, 136, -9, 2.4, '#e9f6d8', 0.2, 0.03);
  /* sun through the broken roof */
  const beam = new T.ShaderMaterial({transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: {uTime: shared.uTime, a: {value: 1}}, vertexShader: 'varying vec2 u;varying float k;void main(){u=uv;k=modelMatrix[3].x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float uTime,a;varying vec2 u;varying float k;void main(){float e=smoothstep(0.,.35,u.x)*smoothstep(1.,.65,u.x);gl_FragColor=vec4(vec3(1.,.93,.66)*e*smoothstep(0.,.25,u.y)*smoothstep(1.,.7,u.y)*(.8+.2*sin(uTime*.35+k))*.17*a,1.);}'}), beams = [];
  for (const [x, z, w, h] of [[159.5, -4.4, 1.2, 9], [162.4, -5, 1.7, 9.5], [174.5, -13.4, 1.6, 9.5], [178, -14, 2.4, 10], [182, -13, 1.5, 9], [190.5, -8, 1.7, 8.4]]) { const m = new T.Mesh(new T.PlaneGeometry(w, h), beam); m.position.set(moved(x), h * 0.42 - 0.6, z); m.rotation.z = -0.5; m.renderOrder = 4; m.layers.set(1); beams.push(add(m, moved(x), 40)); }
  /* fireflies that live in the night garden */
  const cloud = (n, put, vertex, fragment, x, reach, blend) => { const q = new Float32Array(n * 3); for (let i = 0; i < n; i++) q.set(put(i), i * 3); const b = new T.BufferGeometry(); b.setAttribute('position', new T.BufferAttribute(q, 3)); const m = new T.Points(b, new T.ShaderMaterial({transparent: true, depthWrite: false, blending: blend, uniforms: {uTime: shared.uTime, uCam: shared.uCam, uGlobe: shared.uGlobe, uFall: shared.uFall, uStorm: shared.uStorm, high: {value: 720}, amount: {value: 0}}, vertexShader: 'uniform float uTime,uCam,high,amount,uFall,uStorm;varying float a;varying vec3 tint;' + vertex, fragmentShader: 'varying float a;varying vec3 tint;' + fragment})); m.frustumCulled = false; m.layers.set(1); return add(m, x, reach); };
  const flies = cloud(110, i => [154 + rnd(i, 1) * 50, 0.5 + rnd(i, 2) ** 1.4 * 5, -13 + rnd(i, 3) * 15.5], 'void main(){vec3 p=position;float k=p.x*7.3+p.z;p.x+=sin(uTime*.31+k)*.7;p.y+=sin(uTime*.47+k*2.)*.35;p.z+=cos(uTime*.27+k)*.5;vec4 m=modelViewMatrix*vec4(p,1.);a=smoothstep(.0,.9,sin(uTime*1.1+k*3.)*.5+.55);gl_Position=projectionMatrix*m;gl_PointSize=.17*high/-m.z*1.6;}', 'void main(){float d=length(gl_PointCoord-.5)*2.;float core=smoothstep(.34,.12,d),glow=pow(max(0.,1.-d),2.4);gl_FragColor=vec4((vec3(1.6,1.9,.9)*core+vec3(.55,1.,.55)*glow*.55)*a,1.);}', 185, 60, T.AdditiveBlending);
  /* snow that blows across, nearer flakes bigger; it travels with the camera and thins out at the edge of the area */
  const snow = cloud(900, i => [rnd(i, 1) * 60, rnd(i, 2) * 13, -17 + rnd(i, 3) * 26], `${AREA_GLSL}void main(){vec3 p=position;float k=fract(p.x*7.31+p.z*3.7),v=.6+k*.8;p.x=mod(p.x-uFall*(1.5+k*1.6)+sin(uTime*.7+k*40.)*.5-uCam+30.,60.)-30.+uCam;p.y=mod(p.y-uFall*v,13.)*(1.+uStorm*.7);p.z+=sin(uTime*.6+k*30.)*.5;vec4 m=modelViewMatrix*vec4(p,1.);{float s=arS(p.x),q=arA(p.x);a=max(arW(p.x),max(s,q)*(step(.45,k)+uStorm))*smoothstep(0.,.6,p.y)*(.55+.45*k);a=min(a,1.);tint=mix(vec3(1.,1.02,1.06),mix(vec3(1.,.55,.68),vec3(1.,.86,.90),fract(k*17.)),s);tint=mix(tint,mix(vec3(1.4,.30,.06),vec3(1.5,.85,.22),fract(k*17.)),q);}gl_Position=a<.02?vec4(9.):projectionMatrix*m;gl_PointSize=(.045+.075*k*k)*(1.+.9*max(arS(p.x),arA(p.x)))*high/-m.z*1.6;}`, 'void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(tint,smoothstep(1.,.35,d)*a*.95);}', 256, 70, T.NormalBlending);
  const cold = all.filter(o => /winter-(ice|plants)/.test(o.m.userData.model || '')), foggy = all.filter(o => o.m.isMesh && o.m.material.uniforms?.fade && o.x > 219);
  return {tear, halls, thaw(k) { for (const o of cold) { o.m.scale.y = o.size * Math.max(0.001, 1 - k * 1.02); if (k > 0.97) o.m.visible = false; } for (const o of foggy) o.m.visible &&= k < 0.97; }, /* k: how far another season has pushed the winter away */ update(x, high, coarse, sunny, more = 0) { for (const o of all) { const d = Math.abs(o.x - x); o.m.visible = d < o.reach + more; if (o.m.visible && (o.m.userData.fine || o.m.userData.hall && (coarse || o.m.userData.lod))) relod(o.m, Math.min(2, (d < 26 && o.m.position.z > -15.5 ? 0 : 1) + (o.m.userData.hall ? coarse >> 1 : coarse))); /* a hall stands right behind the road: its studs and its paint are seen */ } for (const m of [flies, snow]) m.material.uniforms.high.value = high; beam.uniforms.a.value = sunny; for (const f of live) f.value = 0.3 + 0.7 * sunny; }, snow, all};
}
export const glows = (x, add) => { const w = weigh('night', x); if (w > 0.05) for (const [gx, y, z, c, a, r] of GLOWS) add(gx, y, z, c, a * w, r); };
