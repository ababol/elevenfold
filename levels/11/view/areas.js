// The Last Hunt: its colours, and how light and haze change along the ride. The shared materials also ask for the areas of level 1; they are zero here.
const smooth = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
// Side view, measured on the projection plane. Leave the top limb in frame.
export const SUN_WAY = {low: .194, high: .201};
export const SUN_GAP = 0.62; // the opening above the shop
export const RED_ACROSS = SUN_GAP, RED_HIGH = 0.069, RED_RADIUS = 0.033; // leave a rim of sky inside the arch
export const AREA_GLSL = ['arF', 'arN', 'arW', 'arS', 'arA', 'arG', 'arP', 'arL'].map(n => `float ${n}(float x){return 0.;}`).join('') + `
uniform vec4 uHuntLights;
float huntSpill(vec3 p){
  vec4 delta=p.x-uHuntLights;
  vec2 nearest=min(delta.xy*delta.xy,delta.zw*delta.zw);
  vec2 offset=(p.yz-vec2(1.48,-1.55))*vec2(1.14,.68);
  return 1.-smoothstep(.15,8.6,min(nearest.x,nearest.y)+dot(offset,offset));
}
`;
// Colours of an hour: top, middle, horizon, cloud, sun, its strength, light from above, from below, both, mist, exposure
export const LOOK = {
  hours: {
    day: ['#12438a', '#2777be', '#ffb035', '#fff2bc', '#ffdf9a', 5.4, '#bce6f6', '#b87963', 1.04, '#ab867c', 1.0],
    dusk: ['#2a2158', '#8a3a62', '#ff7a2e', '#ffb27a', '#ff9348', 4.0, '#c7a0cc', '#8d5548', 0.95, '#9a5c5e', 1.04],
    night: ['#0a0f2e', '#1f2a5c', '#5a4a80', '#3a4276', '#b6c6ff', 1.6, '#7488d0', '#4a3550', 1.05, '#33315c', 1.22]},
  deep: ['#143f84', '#2b70b4', '#f7a53c', '#ffe9b4', '#ffd892', 5.0, '#b0d8ee', '#a86d5e', 1.0, '#9a7674', 1.0], glade: ['#1a4c96', '#3a86c8', '#ffbb4c', '#fff4cc', '#ffe2a4', 5.2, '#c4e8f6', '#c08468', 1.06, '#b4907e', 1.0],
  camp: ['#1f62b4', '#5aa6de', '#ffd27a', '#fff6d8', '#ffe8b4', 5.7, '#cdeefa', '#c8906c', 1.08, '#c4a088', 1.0], // the open lawn with the tents of the royal hunt
  court: ['#34388e', '#9a62a8', '#ff8f6a', '#ffd2c0', '#ffb98a', 4.9, '#dcc4ec', '#a4626e', 1.03, '#a87c90', 1.02], // the fountain court, under a rose sky
  moss: ['#a08a48', '#c2a45c', '#dcb868', '#8a7048'], earth: ['#b98a52', '#e0b47a'], stone: ['#a39488', '#cbb9a6', '#4e3f3e'], leaf: ['#b8501c', '#e08a2c'], overgrow: '#5a4a30', mist: '#c8906c', shaft: '#ffca62'};
// deep: between the thick hedges (WOODS in the rules). glade: the wide lawn at the end, where the White Archer hunts.
export const PLACES = {camp: [95.9, 124.5], court: [153.1, 181.7]}; // metres: here the high hedge beside the ride is gone and the garden behind it lies open
export const KEYS = ['deep', 'camp', 'court', 'glade'], MOODS = {deep: LOOK.deep, camp: LOOK.camp, court: LOOK.court, glade: LOOK.glade}, MIST = {deep: [24, 120], camp: [30, 140], court: [26, 125], glade: [28, 135]}, OPEN = [26, 128]; // where the haze begins and closes; OPEN: between these places
export const HOURS = LOOK.hours, MODELS = [], glows = () => {}, plantAreas = () => ({halls: [], tear() {}, update() {}});
export const weigh = (k, x) => k === 'glade' ? smooth(ARENA * 0.05 - 1, ARENA * 0.05 + 8, x) : k === 'deep' ? Math.max(0, ...WOODS.map(([a, b]) => smooth(a * 0.05 - 5, a * 0.05 + 5, x) * (1 - smooth(b * 0.05 - 5, b * 0.05 + 5, x)))) : PLACES[k] ? smooth(PLACES[k][0] - 5, PLACES[k][0] + 5, x) * (1 - smooth(PLACES[k][1] - 5, PLACES[k][1] + 5, x)) : 0;

export const BASE = {apart: (m,k) => k - .7*m.flood};
// The court shares its fade with the gap in the beech. Use the viewer's
// position even while looking through a gate. Keep the Archer's own light.
export const NEW_LIGHT = true; // false: the level is drawn as before the new light
export const FINE = {
  catapult: 0.55, // the Eye, the catapult and the gate after sunset
  byHour: [0, 1, 1],
  place: ({x, normal}) => normal + (1 - normal) * weigh('court', x),
  boss: {asleep: 0, awake: 0, fallen: 0},
  hours: {
    dusk: ['#25144e', '#882657', '#ff7031', '#fa8665', '#ff994f', 4.3, '#b68dcc', '#80445b', .99, '#663852', 1.05],
    night: ['#061338', '#03285b', '#164488', '#294678', '#becaff', 1.85, '#8884d4', '#583459', 1.07, '#13204c', 1.18]
  },
  moods: {
    court: ['#402871', '#a75d9a', '#ff876c', '#ff9d87', '#ffb578', 4.95, '#c6a9e3', '#913d59', 1.01, '#8e4966', 1.04]
  },
  sunset: .52, environment: .42, moonDim: .03,
  // The wine and copper are already dark. Keep their colour in the
  // opened shadows and let the strongest highlights lose more chroma.
  calm: .172, shadows: .82,
  air: {strength: .33, start: 3, height: 9},
  curve: {threshold: 1.12, glow: .83, source: [1, .97, .81], saturation: .98, vignette: .85},
  figures: {props: .83, actors: 1.0},
  flags: {day: [.45,.27,.54], dusk: [.45,.27,.54], night: [.34,.232,.098], lampNight: [.72,.685,.61], red: [.42,.17,.14]},
  lamps: {haloNight: .88, tint: '#ffbf69', boost: 0, pool: .29, reach: .91,
    colour: [1,.61,.255]},
  water: {ripple: .49, brightness: .94, mirror: [1.05,1.11,1.02]},
  red: {strength: .74, sky: [1.22,.63,.54], solid: [.98,.94,.85]},
  glsl: {
    // Give the court half light even while the clock says day.
    recess: 'lit=.48+.52*lit;',
    spill: `
      pool=max(pool,1.04*huntSpill(vWP));
      // Split the pool over the raised trim and the dark recesses.
      float metal=(ki==1 || ki==2 || ki==17)?1.:0.;
      float pigment=smoothstep(.014,.29,max(diffuseColor.r,diffuseColor.g));
      pool*=(.24+.55*pigment)*(.71+.29*gLight)*(1.-.33*metal);`,
    solid: `
      // Ease back the oak and canvas between the pools of lamplight.
      if(ki==5 || ki==9) outgoingLight*=mix(vec3(.60,.67,.81),vec3(.78,.78,.85),max(0.,vUp));
      if(ki==3 || ki==4) outgoingLight*=vec3(.78,.79,.87);
      if(ki==1 || ki==2 || ki==17) outgoingLight*=.79+.18*max(0.,vUp);
      // A narrow warm return along the bronze rims of the fountains.
      if(ki==2 && vWP.z < -3.) outgoingLight+=vec3(.14,.051,.022)*grazing*(.5+.5*vUp);
      // Light inside the hunting tents falls off up the canvas.
      if(ki==9 && vWP.z < -4.){
        float canvas=uLocal.x*smoothstep(4.,5.,-vWP.z);
        // Pick up cool sky on the outward folds and the gold braid.
        outgoingLight+=diffuseColor.rgb*vec3(.14,1.03,.86)*canvas*(.52+.48*max(vUp,0.));
        float opening=1.-smoothstep(.2,2.4,abs(vP.x));
        outgoingLight+=vec3(.37,.145,.02)*canvas*opening*(1.-smoothstep(.45,2.9,vP.y))*gLight;
      }
      // Green glass throws a little of its colour onto the nearest boards.
      #ifndef USE_INSTANCING
      if(ki==5 && vWP.z < -4.){
        vec3 lampDelta=vP-vec3(1.76,1.63,.93);
        outgoingLight+=vec3(.07,.17,.052)*uLocal.x*smoothstep(4.,4.7,-vWP.z)*(1.-smoothstep(.0,1.56,dot(lampDelta,lampDelta)))*gLight;
      }
      #endif
    `,
    ground: `
      // mid and it come from the ride's paving shader. Keep its sun patches.
      float dayCourt=(1.-uLocal.x)*smoothstep(${PLACES.court[0]-5},${PLACES.court[0]+5},wp.x)
        *(1.-smoothstep(${PLACES.court[1]-5},${PLACES.court[1]+5},wp.x));
      vec3 road=mix(vec3(.79,.83,.88),vec3(1.25,1.3,1.31),dayCourt);
      vec3 lawn=mix(vec3(.63,.78,.67),vec3(.81,1.14,.73),dayCourt);
      outgoingLight*=mix(lawn,road,mid)*(1.-.145*uBlood);
      float grass=1.-mid;
      outgoingLight+=gc*vec3(.09,.27,.059)*grass*(.48+.52*dayCourt);
      outgoingLight+=gc*vec3(.084,.076,.013)*mid*(1.-it)*uLocal.x;
      float pool=max(warmSpill(wp),huntSpill(wp));
      vec3 bounce=vec3(.51,.265,.11)*(.42+.96*gc)*(.32+.68*mid);
      outgoingLight+=bounce*pool*(.48+.52*uLocal.x);
      // Evening cools the paving between the last spots of direct light.
      vec3 shade=mix(vec3(.71,.63,.59),vec3(.52,.68,.78),smoothstep(.52,.98,uLocal.y));
      shade=mix(shade,vec3(.46,.51,.78),min(1.,uBlood*1.35));
      outgoingLight*=mix(vec3(1.32,1.18,1.19),shade,uLocal.x);
      // A low strip of warm reflected light separates boots and hemlines
      // from the back edge of the path without lifting the whole foreground.
      float backEdge=1.-smoothstep(.65,3.,abs(wp.z+1.55));
      vec3 reflected=vec3(.43,.29,.19)+uBlood*vec3(.12,.05,.024);
      outgoingLight+=(gc+.07*grass)*reflected*backEdge*(.87-.36*mid);
      outgoingLight*=mix(vec3(1.),vec3(.33,.50,.71),grass*smoothstep(2.6,4.8,-wp.z)*(1.-.75*pool));`,
    grade: `
      // Green glass keeps its own narrow glow.
      // Keep the wider bloom behind the playing plane.
      vec3 halo=small.rgb;
      float green=smoothstep(.015,.16,halo.g-halo.r);
      c+=halo*(.32*green)*(1.-bloom);
      // Bring out faces and dyed cloth against the lifted shadows without
      // pushing the pale hair and helmets further into the shoulder.
      float key=dot(c,vec3(.213,.715,.072));
      float fill=smoothstep(.04,.16,key)*(1.-smoothstep(.26,.86,key));
      float fold=1.-smoothstep(.046,.18,key);
      float dusk=uHuntTone.x*(1.-max(uHuntTone.y,uHuntTone.z));
      float edge=smoothstep(.17,.36,key)*(1.-smoothstep(.46,.79,key));
      c*=1.+actor*(.17*fill-(.72-.12*(1.-uHuntTone.x))*fold
        +(.31-.28*dusk)*edge-(.18+.08*dusk)*smoothstep(.31,.76,key)*uHuntTone.x);
      // Recess shaded wood just behind the playing lane, keeping the small warm lights.
      float height=altitude.x+road*(altitude.y+altitude.z*(v.y-.5));
      float back=smoothstep(.15,.88,d-road)*(1.-actor)*(1.-pane)*(1.-sky);
      float shadeLane=back*smoothstep(.34,.96,height)*(1.-smoothstep(1.8,3.5,height));
      // Additional cool shade behind the elevated archers and lookout.
      float arch=back*smoothstep(4.,8.,d-road)*smoothstep(2.,3.7,height)*(1.-smoothstep(5.5,8.,height));
      c*=1.-uBlood*arch*vec3(.46,.42,.26);
      vec3 shadeWood=mix(vec3(1.),vec3(.125,.24,.46)+uBlood*vec3(.07,.015,.29),.58*shadeLane);
      c*=shadeWood;
      ordinaryLight*=mix(shadeWood,vec3(1.),.44);
      // At night the glow stays on the glass. The frames, the wall and the roof keep out of it.
      float hushed=smoothstep(.45,1.,openNight)*(1.-smoothstep(0.,.7,uBlood))*(1.-actor);
      float stillNight=hushed*(1.-gate);
      ordinaryLight=max(ordinaryLight-stillNight*(small.rgb*.11+large.rgb*.09),ordinaryLight*.4);
      ordinaryLight*=mix(vec3(1.),vec3(.86,.90,.86),stillNight*pane*(1.-smoothstep(road+8.,road+14.,d)));
      if(hushed>0.){
        float land=stillNight*(1.-pane)*(1.-sky),far=smoothstep(road+9.,road+15.,d),trees=max(far,smoothstep(road+3.5,road+6.,d)*smoothstep(3.3,4.2,elevation)); // not the shields on the wall
        // Dark canvas on the roofs, less yellow on the grass and in front of the gate.
        float canvas=smoothstep(.45,.65,(c.g-c.r)/max(c.g,.004))*smoothstep(1.8,2.6,elevation)*(1.-far);
        float lawn=(1.-smoothstep(.1,.35,elevation))*smoothstep(.9,1.4,d-road)*(1.-far)*smoothstep(.0,.03,c.r-c.b);
        vec3 calmer=mix(vec3(1.),vec3(.40,.47,.52),canvas*land)*mix(vec3(1.),vec3(.80,.56,.42),lawn*land);
        // Copper leaves over blue shade: the trees keep their autumn after dark.
        float leafy=dot(c,vec3(.33,.45,.22));
        vec3 copper=mix(vec3(.62,.70,1.),mix(vec3(1.55,.80,.60),vec3(.86,.62,.44),smoothstep(.05,.22,leafy)),smoothstep(.010,.034,leafy));
        calmer*=mix(vec3(1.),copper,land*trees*(1.-canvas)*(1.-smoothstep(.10,.35,(c.g-c.r)/max(c.g,.004))));
        // A clear blue sky, deepest away from the moon.
        calmer*=mix(vec3(1.),mix(vec3(.25,1.75,1.28),vec3(.50,.80,.95),smoothstep(.10,.50,c.b)),hushed*sky);
        c*=calmer; ordinaryLight*=mix(calmer,vec3(1.),sky);
        sampleLight.rgb*=mix(vec3(1.),mix(vec3(.84,.79,.70),vec3(.86,.78,.66),pool),hushed*gate);
      }
      // Lift the hedges and wagons behind the lane, and hush the gate after dark.
      c*=1.+uHuntTone.x*back*(.34+.26*uBlood)*(1.-smoothstep(.16,.42,key));
      sampleLight.rgb*=1.-gate*uHuntTone.x*mix(.30,.44,uBlood);
      // The wine reflects a little red back onto the lower timber and the grass.
      c+=uBlood*back*vec3(.092,.018,.006)*(1.-smoothstep(.07,.58,height))*smoothstep(.7,1.9,d-road);`
  }
};
