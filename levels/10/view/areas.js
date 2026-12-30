// The Library of Silk: its hours, and how light and haze change along the road. There are none of level 1's gardens here; this file says so in the words the shared view and materials ask for.
const smooth = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
export const AREA_GLSL = ['arF', 'arN', 'arW', 'arS', 'arA', 'arG', 'arL', 'arP'].map(n => `float ${n}(float x){return 0.;}`).join('') + '\nuniform vec4 uPane,uHall; uniform vec2 uSetting; uniform vec3 uGlassSun;\n';
// Colours of an hour: top, middle, horizon, cloud, sun, its strength, light from above, from below, both, haze, exposure
export const HOURS = {
  day: ['#4a4fa0', '#7672bd', '#a99ad6', '#c9c0ea', '#e6e6ff', 4.3, '#aec4ff', '#c07f97', 1.36, '#574c9c', 1.12],
  dusk: ['#3a2f72', '#80558f', '#d08c86', '#d7a6a6', '#ffc592', 2.7, '#a493e2', '#a4586f', 0.98, '#573b76', 1.08],
  night: ['#14123c', '#2f2a68', '#574c95', '#3f3a78', '#a9b8ff', 1.5, '#7486ee', '#7a4468', 0.95, '#2a2160', 1.2]};
// deep: between the tall stacks. nest: the wide binding hall where the griffin lives.
export const MOODS = {
  deep: ['#3a3f8c', '#645faa', '#9384c4', '#b9aee0', '#cfd6ff', 3.7, '#9cb6ff', '#b36f88', 1.24, '#4a4190', 1.12],
  nest: ['#4a4a9a', '#7d74c0', '#b0a0dc', '#cfc4ee', '#e6e4ff', 3.9, '#a9c0ff', '#c08098', 1.12, '#574a9c', 1.05]};
export const LOOK = {overgrow: '#3b2a58', mist: '#7f78c4', shaft: '#9db6ff'};
export const KEYS = ['deep', 'nest'], MIST = {deep: [24, 88], nest: [27, 84]}, OPEN = [26, 92]; // where the haze begins and closes; OPEN: everywhere else in the hall
const STACKS = [[128, 236]];
export const weigh = (k, x) => k === 'nest' ? smooth(236, 247, x) : k === 'deep' ? Math.max(0, ...STACKS.map(([a, b]) => smooth(a - 5, a + 5, x) * (1 - smooth(b - 5, b + 5, x)))) : 0;
export const MODELS = [], glows = () => {}, plantAreas = () => ({halls: [], tear() {}, update() {}});

// Reduce the light on the travel gate before tone mapping, including
// the reflected stone. Other jointed figures keep their original light.
export const gateShade = {value: 0};
export const SURFACES = {
  drawn: {
    uniforms: f => ({uGateShade: f.model.startsWith('gate-') ? gateShade : {value: 0}}),
    glsl: 'uniform float uGateShade;',
    shine: `
      if(uGateShade>0.){
        float pale=smoothstep(.20,.61,gl_FragColor.r);
        // The foot catches light from the step. The fan casts a soft
        // shadow down the posts, strongest directly under the lintel.
        float arch=.04+1.56*smoothstep(.89,1.72,vP.y);
        // The small glass fan is self-lit. Shade the limestone only.
        arch*=1.-smoothstep(2.6,2.88,vP.y);
        gl_FragColor.rgb*=1.-uGateShade*arch*pale*vec3(.94,1.,1.06);
      }`
  },
  // Phones also use this pass, before the extra desktop material shading.
  still: {shine: `
  // The shelves inside the shops catch a little lamplight under the eaves.
  if(vK>float(ki)+.1 && uHall.x>0.){
    float recess=smoothstep(.08,.53,vP.y)*(1.-smoothstep(1.86,2.52,vP.y));
    float bounce=recess*(.56+.44*max(0.,vUp))*uHall.x;
    outgoingLight+=bounce*vec3(1.,.51,.29)*(.053+.52*diffuseColor.rgb);
  }
  if(uArea>.5 && ki>=10 && ki<=13 && totalEmissiveRadiance.r>1.12*totalEmissiveRadiance.b){
    outgoingLight *= 1.+(uPane.w+uHall.x+uHall.z)*vec3(.025,.07,-.29);
  }
  // Recover the dyes on the spines. Keep linen and brass off this branch.
  if(uArea>.5 && ki==9 && vWP.z< -8.){
    float facing=smoothstep(-.1,.8,normal.z);
    float colour=uPane.w+.62*uHall.x+.22*uHall.z;
    vec3 dye=max(vec3(0.),vColor.rgb-.55*dot(vColor.rgb,vec3(.3,.55,.15)));
    outgoingLight+=dye*colour*(.32+.89*facing)*vec3(.98,.72,.74);
  }
  if(uPane.w>0. && uArea>.5 && (ki==5 || ki==4 || ki==1)){
    float back = smoothstep(5.,10.,-vWP.z);
    float high = smoothstep(.7,6.,vWP.y);
    float daylight = uPane.w*(.10+.90*back)*(.03+.97*high)*(1.-.79*smoothstep(14.,21.,-vWP.z));
    float gap = abs(mod(vWP.x+3.-uPane.x*(vWP.y-uPane.y),16.)-8.);
    float opening = 1.-smoothstep(.15,4.2,gap);
    float lit = daylight*(.58+1.6*opening)*(.67+.55*max(vUp,0.));
    if(ki==5 || ki==1){
      float timber = smoothstep(.0,.05,vColor.r-vColor.b)*(1.-smoothstep(.24,.62,vColor.r));
      outgoingLight.g += daylight*timber*outgoingLight.r*.14;
      outgoingLight += lit*diffuseColor.r*(.09+.52*timber)*vec3(1.,.39,.24);
    }else{
      outgoingLight += lit*(diffuseColor.rgb+vec3(.26,.17,.35)*dot(diffuseColor.rgb,vec3(.3,.55,.15)));
    }
    outgoingLight *= 1.+daylight*opening*uSetting.x*(uGlassSun*vec3(.56,.36,.25)-vec3(.58,.68,.77));
  }`}};

// The shafts in world.js repeat every 16 metres. Follow their slant on the
// shelves and floor, then turn the pattern with them under the red moon.
const panes = p => `
  float axis = ${p}.x - 5. - mix(mix(.31,-.45,uBlood),uPane.x,uPane.z)*(${p}.y-uPane.y);
  float pane = abs(mod(axis+8.,16.)-8.);
  float beam = 1.-smoothstep(.3,4.6,pane);
  vec3 ray = mix(vec3(.48,.71,1.21),vec3(1.,.26,.14),uBlood);
  ray=mix(ray,uGlassSun*.54,uSetting.x*uPane.z);`;

// Light from the two standard lamps in the silk aisle reaches the shelves
// behind them. They stand well behind the line of lamps along the road.
const aisle = p => `
  if(${p}.x>166. && ${p}.x<193.){
    vec3 d = ${p}-vec3(${p}.x<180.?171.:188.4,1.7,-5.7);
    // At midday the shade pools its light tightly around the pedestal.
    d.z *= .54+.46*uPane.w;
    float fall = max(0.,1.-dot(d,d)*.057);
    outgoingLight += vec3(.72,.53,.62)*(.5+.5*uNight-.15*uPane.w)*fall*fall*(.28+diffuseColor.rgb);
  }`;

const hall = `
  if(uArea>.5){
    ${panes('vWP')}
    float stacks = smoothstep(7.,10.,-vWP.z);
    float up = max(0.,vUp);
    float front = 1.-smoothstep(1.3,3.8,-vWP.z);
    // Skylight falls off under each balcony. Keep gold edges in the same
    // shadow as the books, including the brass inside the reading wheels.
    float tier = fract(vWP.y/4.8);
    // By day the books stay quietly behind the town. The rays before them do not dim.
    outgoingLight *= 1.-.17*stacks*uPane.w*(1.-uSetting.x);
    float shelf = 1.-.39*smoothstep(.56,.95,tier)*(1.-smoothstep(.95,1.,tier));
    vec3 indirect = mix(vec3(.78,.76,.81),vec3(.53,.64,.98)*shelf,stacks);
    indirect += stacks*uPane.w*shelf*vec3(.12,.12,.02);
    outgoingLight *= mix(indirect,vec3(1.),front*.65);
    // A narrow patch of cool light picks out the spines without filling
    // the cracks between them. The wall is below the panes, in shade.
    outgoingLight += stacks*uNight*(1.-uBlood)*vec3(.009,.005,.024)*shelf;
    float litEdge = smoothstep(2.5,5.,vWP.y);
    // The low bays are in the shadow of the balcony above them.
    if(ki<10) outgoingLight *= 1.-.33*uPane.w*(1.-front)*(1.-smoothstep(.6,2.4,vWP.y));
    float opening = beam*(.09+.40*stacks)*(.38+.62*up)*(1.-.56*uNight);
    outgoingLight += ray*opening*(.36+.64*litEdge)*diffuseColor.rgb;
    outgoingLight *= 1.-.26*(1.-front)*(1.-stacks)*(1.-litEdge);
    if(ki==5){
      // The blue slate and pale rails stay cooler than the rosewood.
      outgoingLight *= 1.-uPane.w*mix(vec3(.12,.23,.10),vec3(.21,.29,.12),uSetting.x)*smoothstep(.03,.16,vColor.g+vColor.b);
      // The rose skylight reaches the shelves below the brass trim.
      outgoingLight += mix(vec3(.022,.003,.014),vec3(.015,.007,.003),uPane.w)*(1.-uNight)*shelf;
      // Warm reflected light on raised wood, stronger on horizontal lips.
      outgoingLight += diffuseColor.rgb*vec3(.08,.034,.02)*(.18+.82*up);
    }
    if(ki==5 && uBlood>0. && vColor.b>1.3*vColor.r){
      // Deep blue in the hexagonal slates, even in crimson light.
      outgoingLight *= mix(vec3(1.),vec3(.04,.67,1.),uBlood);
      outgoingLight += vec3(.01,.185,.64)*vColor.b*uBlood;
    }
    if(ki==5 && vColor.b>1.3*vColor.r){
      outgoingLight *= 1.+uHall.y*vec3(-.44,.27,-.13);
    }
    if(ki==15){
      float crown = smoothstep(-.45,.95,vUp);
      outgoingLight *= mix(vec3(.42,.52,.78),vec3(1.18,1.23,1.19),crown);
      outgoingLight += diffuseColor.rgb*crown*(.12+.32*beam)*uSunCol;
      if(vColor.g>vColor.r) outgoingLight += uBlood*vec3(.0,.69,.74)*diffuseColor.rgb*(.18+.82*crown);
    }

    if(ki==13 && vColor.r<=vColor.b)
      outgoingLight = base*vec3(1.14,1.19,.96)*(.82+.24*abs(normal.z)-.23*grazing);
    if(ki==17 && abs(vWP.z)<.6) outgoingLight+=diffuseColor.rgb*vec3(.42,.27,.09);
    // Keep blue shade in the outer bays and violet shade nearer the town.
    if(ki<10){
      outgoingLight *= 1.-uHall.x*vec3(.13,.14,.08)-uHall.y*vec3(.19,.0,.12);
      outgoingLight *= 1.+uHall.w*vec3(.10,.02,.22);
    }
    if(ki==5 && vColor.b>1.3*vColor.r){
      // At noon the slate stays slate.
      float sheen=max(0.,outgoingLight.b-.15);
      outgoingLight *= 1.-uPane.w*(1.-uSetting.x)*.62*sheen/(sheen+.15);
    }
    ${aisle('vWP')}
    // The four table lamps sit at alternating depths, 5.5 m apart.
    if(vWP.x>88.4 && vWP.x<110.4 && vWP.z< -2. && vWP.z> -8. && ki!=13){
      float desk = floor((vWP.x-91.09)/5.5+.5);
      vec3 delta = vWP-vec3(91.09+desk*5.5,2.38,-4.4-1.1*mod(desk,2.));
      outgoingLight += vec3(.28,.13,.06)*(.12+diffuseColor.rgb)*exp2(-1.5*dot(delta,delta));
    }
  }`;
const silk = dyed => `
  if(ki==9){
    ${panes('vWP')}
    float weft = smoothstep(.08,.70,abs(normal.x));
    float light = 1.-smoothstep(.2,3.8,abs(vP.y-3.5+.48*vP.x));
    outgoingLight = base*${dyed ? 'vec3(.71,.71,.88)' : 'vec3(.75,.70,.87)'} + diffuseColor.rgb*(1.-.75*uNight)*
      (light*(.42+.58*weft)*${dyed ? '1.25' : '.19'}*vec3(1.,.83,.64) + ray*beam*.14);
    ${dyed ? '' : 'outgoingLight *= 1.-.16*uPane.z*(1.-uLocal.y)*(1.-smoothstep(1.,3.,vWP.y));'}
    outgoingLight *= 1.+vec3(.15,.06,.12)*uHall.w-uHall.x*vec3(.26,.29,.26);
  }`;

export const NEW_LIGHT = true; // false: the level is drawn as before the new light
export const FINE = {
  hush: 0.68, catapult: 0.42, frame: 0.36, // the Eye, the catapult and the gate after sunset
  catapultDay: 0.27, // how bright its white paint is by day: as it comes it shone like a lamp here
  calm:.134, shadows:.70,
  byHour: [1,1,1], air: {strength:0}, environment:.54,
  arena: ({x}) => smooth(221,241,x), // back in the book's own light before the fight
  hours: {
    day: ['#41469b','#6668b8','#9e98d7','#c9c0ea','#e3e5ff',4.65,'#99baff','#b06c85',1.14,'#413985',1.13],
    dusk: ['#352363','#7c4887','#d98b76','#d7a6a6','#ffc28a',3.08,'#9783ea','#944664',.91,'#502f73',1.10],
    night: ['#100e36','#252260','#49448e','#3f3a78','#9bbcff',1.88,'#657de5','#643b68',.87,'#251c5f',1.19]
  },
  moods: {
    deep: ['#353681','#55519e','#8d80bd','#b9aee0','#c7d6ff',4.1,'#93b6ff','#a46485',1.09,'#39337e',1.12]
  },
  outside: () => .55, figures:1.145,
  flags: {lampNight:[.51,.48,.97], day:[.128,.022,.209], dusk:[.128,.022,.209], night:[.37,.21,.115], red:[.24,.07,.08]},
  curve:{glow:.85, saturation:.97, vignette:.86, threshold:.97},
  lamps:{haloNight:.52,warm:['#ffc76a','#ff9a48','#ffb65c'],colour:[1,.49,.15],pool:.14,boost:0,reach:1.1,tint:'#ffc76a'},
  red:{strength:.64,solid:[1,.88,1.02],foliage:[.21,1.15,1.08]}, water:{ripple:.54, brightness:.89, mirror:[.98,.97,1]},
  glsl:{
    // Opening the stacks brings up colour in the bindings. Soften the rich
    // darks before the film curve, leaving linen, people and lamps alone.
    contact:`
      float contact=shade*(1.-.94*smoothstep(24.,45.,d));
      contact*=smoothstep(.001,.025,abs(sampleLight.a-.8));`,
    grade:`
      libraryMask=vec3(actor,pane,gate);
      // By day the lamps light their own shades and little else: the glow stays
      // tight round them and the wood beside them keeps its colour. The evening
      // sits in between, night and red moon keep the whole of it.
      float byDay=uPane.w*(1.-uSetting.x), dusky=uPane.z*(1.-byDay)*(1.-openNight)*(1.-uBlood);
      // The pool before the travel gate keeps to the stone. On the red runner it
      // gave a pink shine.
      float runner=byDay*(1.-actor)*(1.-smoothstep(.06,.16,elevation))*smoothstep(.18,.50,(c.r-c.g)/max(.01,c.r))*pool;
      gate=mix(gate,clamp(-sampleLight.a,0.,1.),runner);
      libraryMask.z=gate;
      c=mix(c,vec3(.94,.86,.90)*mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,.80),runner);
      float beside=(1.-pane)*(1.-gate)*(1.-actor);
      vec3 around=small.rgb*.22+large.rgb*.20;
      ordinaryLight-=beside*(around*(.64*byDay+.38*dusky)+c*.13*dusky);
      c-=beside*byDay*.75*clamp(light/max(.001,small.r+large.r),0.,1.)*.85*bloom*(small.rgb*.144+large.rgb*.16);
      local=mix(local,max(pane,local*.36),byDay*(1.-gate));
      ordinaryLight*=1.-byDay*pane*vec3(.11,.12,.08);
      // Shape the indirect light behind the road. Retain the gold highlights
      // along the back of the lane so dark boots have a distinct contour.
      float shadowWall=smoothstep(road+.85,road+2.35,d)*(1.-smoothstep(road+5.,road+9.,d));
      float shadeBack=.55*openNight*shadowWall;
      // Preserve silhouettes where red light grazes the back of the lane.
      float back=smoothstep(road+.85,road+2.35,d)*(1.-smoothstep(5.,9.,elevation));
      shadeBack=max(shadeBack,.45*uBlood*back);
      c*=1.-shadeBack*(1.-actor)*(1.-local);
      float value = dot(c,vec3(.2126,.7152,.0722));
      float low = (1.-smoothstep(.012,.065,value))*(1.-actor)*(1.-local);
      float range = max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));
      float rich = smoothstep(.004,.032,range);
      c = mix(c,vec3(value),(.10+.068*openNight-.07*uBlood)*low*rich);
      c *= 1.+.25*uBlood*low;
      // The violet of the hall lies on the shelves, and the bindings keep
      // their reds, blues and golds. Windows, lamps and people stay as they are.
      float hallWall=smoothstep(road+6.5,road+9.5,d)*(1.-actor)*(1.-local)*(1.-uBlood)*(1.-smoothstep(.14,.32,value));
      vec3 vivid=max(vec3(0.),mix(vec3(value),c,1.45));
      float binding=smoothstep(.25,.7,range/max(.002,max(c.r,max(c.g,c.b))));
      // By day the leather is russet and ochre and the blue cloth leans to teal.
      float russet=smoothstep(-.08,.30,(c.r-c.b)/max(.002,max(c.r,c.b)));
      float bay=max(smoothstep(road+9.5,road+12.5,d),smoothstep(5.2,6.2,elevation));
      vec3 leather=mix(vec3(.86,1.12,1.18),mix(vec3(1.06,1.06,1.06),vec3(1.15,1.24,.80),bay),russet);
      vivid*=mix(mix(vec3(1.02,.80,1.62),vec3(1.22,1.02,1.34),binding),mix(vec3(1.,.80,1.46),leather,binding),byDay);
      c=mix(c,vivid,hallWall*mix(1.,.45,openNight)*(1.-min(1.,uHall.y*1.6)));
      // The shelves and the houses for the last step in level.js.
      libraryWall=smoothstep(road+6.5,road+9.5,d)*(1.-actor)*(1.-local);
      libraryShelf=libraryWall*max(smoothstep(road+9.5,road+12.5,d),smoothstep(5.2,6.2,elevation));
      libraryFar=smoothstep(road+10.,road+19.,d);
      libraryTown=smoothstep(road+.6,road+1.8,d)*(1.-smoothstep(road+6.,road+8.5,d))*(1.-actor)*(1.-pane)*(1.-gate);
      // Pale rails are ivory by day, and the boards behind the lane stay in blue shade.
      c*=mix(vec3(1.),vec3(.96,1.025,1.02),byDay*libraryWall*smoothstep(.14,.32,value));
      float boards=smoothstep(road+.9,road+1.8,d)*(1.-smoothstep(.04,.16,elevation))*(1.-actor)*(1.-pane)*(1.-gate);
      c*=mix(vec3(1.),vec3(1.,.88,1.14),byDay*boards);
      c*=1.+.16*byDay*libraryTown*(1.-smoothstep(.05,.16,value));
      // Deeper shade under the eaves and between the boards of the houses.
      c*=1.+.16*(1.-actor)*(1.-uBlood)*(1.-hallWall)*(smoothstep(.02,.09,value)-smoothstep(.09,.30,value));
      // The town after dark, as Arnaud picked it: small lamps, blue roofs, red-brown
      // wood, and shelves whose books keep their own colours under a quiet blue light.
      float still=smoothstep(.45,1.,openNight)*(1.-smoothstep(0.,.7,uBlood))*(1.-actor);
      if(still>0.){
        ordinaryLight=max(ordinaryLight-still*beside*around*.42,ordinaryLight*.4);
        ordinaryLight*=mix(vec3(1.),vec3(.82,.70,.78),still*pane);
        float top=max(c.r,max(c.g,c.b));
        float cool=smoothstep(.0,.25,(c.b-c.r)/max(.002,top));
        float house=libraryTown*(1.-smoothstep(road+4.5,road+6.,d))*smoothstep(.12,.3,elevation);
        vec3 wood=mix(vec3(2.7,3.2,2.3),vec3(1.2,1.32,1.2),smoothstep(.006,.07,top));
        vec3 cloth=mix(vec3(1.1,3.,4.2),vec3(1.,1.3,1.5),smoothstep(.02,.14,top));
        vec3 calmer=mix(vec3(1.),mix(wood,cloth,cool),house);
        float slate=smoothstep(road+4.5,road+6.,d)*(1.-libraryShelf)*cool*(1.-pane)*(1.-sky);
        calmer*=mix(vec3(1.),vec3(.72,.70,.54),slate);
        // The carpet stays violet beside the fire.
        float floorLight=(1.-smoothstep(.06,.16,elevation))*(1.-smoothstep(road+1.5,road+2.5,d))*smoothstep(-.12,-.04,elevation);
        calmer*=mix(vec3(1.),mix(vec3(.92,.9,1.25),vec3(.60,.82,.80),smoothstep(.10,.45,c.r)),floorLight);
        c*=mix(vec3(1.),calmer,still); ordinaryLight*=mix(vec3(1.),calmer,still*(1.-pane));
        float shelves=still*libraryShelf*(1.-pane)*(1.-sky);
        // Red bindings turn russet, blue ones teal, and the boards between them stay violet.
        float reds=smoothstep(.24,.52,c.r/max(.002,c.b)), lum=dot(c,vec3(.2126,.7152,.0722));
        float bound=smoothstep(.006,.022,lum);
        vec3 spine=c*mix(vec3(.90,.72,.94),mix(vec3(.80,1.22,.74),vec3(1.62,1.06,.58),reds),bound);
        // Pale rails stay lilac, and the rays are fainter.
        spine=mix(spine,c*vec3(.80,.78,.72),smoothstep(.05,.16,min(c.r,c.g)));
        spine*=mix(1.,.60,smoothstep(.07,.30,c.b));
        c=mix(c,spine,shelves*(1.-uHall.y));
        // The halls away from the town are deep blue at night, not green.
        float hue=still*uHall.y*(1.-pane)*(1.-gate)*smoothstep(road+4.5,road+7.,d)*(1.-smoothstep(road+400.,road+500.,d));
        float green=max(0.,c.g-max(c.r*.9,c.b*.34));
        c+=hue*green*vec3(.16,-.62,.42);
        sampleLight.rgb*=mix(vec3(1.),vec3(.95,.86,.88),still*gate);
      }`,
    pigment:`
      outgoingLight=mix(base,outgoingLight,.20);
      // Leave only a trace of the wood texture on the bands of pale ash.
      if(ki==5){
        float ash = smoothstep(.12,.22,vColor.g)*smoothstep(.21,.36,vColor.r);
        float soften = mix(1.,1./max(.32,mix(1.,gLight,.85)),.98*ash);
        outgoingLight *= soften;
        diffuseColor.rgb *= soften;
      }`,
    recess:'lit=.48+.52*uNight;',
    spill:`
      // The gate carries its own lamp on the near side of the road.
      // Let the wood take the light and keep the metal joints in shadow.
      if(abs(vWP.z-vP.z)<.001 && vWP.z<0.){
        vec3 door = (vP-vec3(0.,1.88,1.62))*vec3(1.,.85,.49);
        pool += .035*max(0.,1.-dot(door,door)*.135);
      }
      if(ki==5 && vColor.b>1.3*vColor.r) pool *= .14;
      else pool *= ki==5 ? .68+.32*smoothstep(.04,.26,vColor.r) : .48;`,
    solid: tag => tag==='dyedsilk' || tag==='silkpage' ? silk(tag==='dyedsilk') : hall,
    ground:`
      ${panes('wp')}
      float lane = smoothstep(-2.5,-1.4,wp.z);
      outgoingLight *= mix(vec3(.62,.64,.78),vec3(1.02,1.02,1.07),lane);
      outgoingLight += diffuseColor.rgb*ray*beam*.45*(1.-.67*uLocal.y);
      // Skylight scattered by the polished boards. Keep the woven runner matte.
      float under = smoothstep(1.,2.4,-wp.z)*(1.-smoothstep(6.,11.,-wp.z));
      float stacks = smoothstep(123.,133.,wp.x)*(1.-smoothstep(231.,241.,wp.x));
      outgoingLight *= 1.-uPane.w*(.11+(.32-.21*stacks)*under);
      outgoingLight += uPane.w*beam*beam*(1.-stacks*under)*mix(.37,1.,smoothstep(5.,9.,-wp.z))*vec3(.031,.041,.046);
      // The dyed lengths intercept the skylight between the lamps.
      float silk = 1.-smoothstep(7.,11.,abs(wp.x-179.65+3.5*uPane.x));
      float shade = uPane.z*(1.-uLocal.y)*(1.-lane)*(1.-smoothstep(7.,10.,-wp.z));
      outgoingLight *= 1.-.64*shade*silk;
      outgoingLight += uHall.w*(.07+.35*under)*(1.-.75*shade*silk)*vec3(.092,.043,.15);
      outgoingLight *= 1.+uPane.w*mix(vec3(.10,.10,.09),vec3(.25,.05,.06),uSetting.x)+uHall.w*vec3(.18,.15,.23);
      outgoingLight *= 1.+uHall.z*vec3(.40,.0,.26);
      outgoingLight *= 1.+lane*(uHall.x-uHall.y)*vec3(.24,-.08,-.13);
      outgoingLight += uSetting.x*uPane.z*uGlassSun*beam*vec3(.032,.024,.018);
      outgoingLight += vec3(1.,.48,.14)*warmSpill(wp)*(.48+.52*uNight)*(.125+diffuseColor.rgb);
      ${aisle('wp')}
      // By day the runner is matte: no red shine where a lamp stands near it.
      float glare=max(0.,outgoingLight.r-.22);
      outgoingLight *= 1.-uPane.w*(1.-uSetting.x)*lane*.55*glare/(glare+.22);
      outgoingLight += uPane.w*(1.-uSetting.x)*lane*smoothstep(0.,.05,outgoingLight.b-outgoingLight.r)*vec3(.016,.013,.010);`
  }
};
