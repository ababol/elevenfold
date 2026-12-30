import {GRAIN} from './grain.js';
// Cormorant Night: its light, and how it changes along the road. The garden's areas, which the shared materials ask for by name, exist here and are zero.
const smooth = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
export const PALE = true;
export const RED_ACROSS = 0.726; // above the gap in the willows
export const AREA_GLSL = ['arF', 'arN', 'arW', 'arS', 'arA', 'arG', 'arL', 'arP'].map(n => `float ${n}(float x){return 0.;}`).join('') + '\n';
// Colours of an hour: top, middle, horizon, cloud, sun, its strength, light from above, from below, both, mist, exposure. The festival keeps the violet hour in the shadows.
export const LOOK = {
  hours: {
    day: ['#3f62c4', '#8b98e2', '#ffcdb0', '#ffd6cc', '#ffe0bc', 4.8, '#b9ccff', '#87788f', 1.25, '#8f9bd6', 1.08],
    dusk: ['#25257e', '#6156b4', '#ff9a84', '#dd8aa0', '#ffb48c', 3.5, '#9fa8f0', '#7d5e80', 1.1, '#6d69b4', 1.1],
    night: ['#110d44', '#28308a', '#6d90e2', '#544b98', '#a2d2ff', 3.1, '#8cb2ff', '#8f6590', 1.05, '#41589e', 1.18]},
  deep: ['#365aae', '#7a8cd2', '#ecbcac', '#e8c2be', '#ffd6b0', 4.3, '#a8c0f4', '#7a7086', 1.2, '#7888c6', 1.08], nest: ['#3b5cc0', '#8790dc', '#ffc4a6', '#ffcdc2', '#ffdab4', 4.7, '#b4c6fc', '#877488', 1.25, '#8894d2', 1.08],
  stone: ['#6f7596', '#9a9cb8', '#2c3050'], earth: ['#565a78', '#787a96'], moss: '#4f7470', overgrow: '#48706c', mist: '#8f8cd0'};
// deep: between the bamboo (WOODS in the rules). nest: the deep basin of the Long Whisker.
export const KEYS = ['deep', 'nest'], HOURS = LOOK.hours, MOODS = {deep: LOOK.deep, nest: LOOK.nest}, MIST = {deep: [20, 96], nest: [26, 130]}, OPEN = [24, 118]; // where the haze begins and closes
export const weigh = (k, x) => k === 'nest' ? smooth(236, 246, x) : k === 'deep' ? Math.max(0, ...[...WOODS, ...GROVES].map(([a, b]) => smooth(a * 0.05 - 5, a * 0.05 + 5, x) * (1 - smooth(b * 0.05 - 5, b * 0.05 + 5, x)))) : 0;
export const MODELS = [], glows = () => {};
export const plantAreas = () => ({halls: [], tear() {}, update() {}});

// Both the ordinary phone and the fine pass start with this light.
export const SURFACES = {
  glsl: 'uniform float uTownDay;uniform vec3 uCanalHour;',
  still: {colour: GRAIN.replace('weight=relief*', 'weight=.34*relief*') + `
    // Rows of round tiles: a dark joint, and a lighter lip just under it.
    if(diffuseColor.b>1.35*diffuseColor.r && diffuseColor.b>diffuseColor.g && vP.y>1.9 && abs(vN0.y)>.12 && (ki==6 || ki==0)){
      float course=vP.y*4.4, width=fwidth(course), tile=fract(course);
      float seen=1.-smoothstep(.18,.55,width);
      diffuseColor.rgb*=1.+seen*(.22*smoothstep(.62,.86,tile)*(1.-smoothstep(.90-width,.94,tile))-.50*(smoothstep(.90-width,.95,tile)+1.-smoothstep(.0,.05+width,tile)));
    }`, shine: `
    if(ki==13 && diffuseColor.r>.5){
      if(diffuseColor.g>.15 && diffuseColor.g<.30 && diffuseColor.b>.023){
        float panel=vP.y-(1.39+2.17*step(2.5,vP.y));
        float reach=1.-smoothstep(.08,.84,abs(panel));
        vec3 shoji=outgoingLight*vec3(.80,1.13,.91)*(.46+.76*reach);
        shoji+=vec3(.39,.44,.187)*reach;
        vec3 paper=outgoingLight*vec3(.81,1.12,.79)*(.69+.31*reach);
        outgoingLight=mix(outgoingLight,paper,dot(uCanalHour,vec3(.72,1.,.86)));
        outgoingLight=mix(outgoingLight,shoji,uTownDay);
      }else if(diffuseColor.g<.084 || (diffuseColor.g<.11 && diffuseColor.b>.008)){
        float facing=max(0.,dot(normal,normalize(vViewPosition)));
        vec3 lantern=outgoingLight*vec3(.53,.69,.46)*(.37+.57*facing);
        lantern+=vec3(1.02,1.12,.47)*facing*facing;
        vec3 lit=outgoingLight*vec3(.71,.73,.47)*(.6+.4*facing)+vec3(.33,.60,.155)*facing*facing;
        outgoingLight=mix(outgoingLight,lit,dot(uCanalHour,vec3(.54,.91,.72)));
        outgoingLight=mix(outgoingLight,lantern,uTownDay);
      }
    }`}
};

// The view through the gate's glass by day: the blue sky on the floor becomes warm wood. lum: how bright, day: 1 by day, 0 from the evening on.
export const GATE_VIEW = `float cold=smoothstep(.015,.10,colour.b-colour.r)*smoothstep(.12,.36,(colour.b-colour.g)/(colour.b+.03));
  colour=mix(colour,lum*vec3(1.10,.77,.55)+vec3(.012,.007,.005),cold*day);
  colour*=1.+.16*day;`;
// Front and back of the picture. front: richer colour, more light, still more light on people. back: how far the first houses, the far ones and the sky sink into the veil, and how much of that the lit windows are spared. veils: its colour by day, at dusk, at night, under the red moon.
export const LAYERS = {front: [.28, .22, .08, 0], back: [.18, .42, .10, .4], veils: [[.56,.64,.87], [.50,.42,.66], [.20,.25,.52], [.36,.17,.30]]};
export const NEW_LIGHT = true; // false: the level is drawn as before the new light
export const FINE = {
  hush: 0.85, catapult: 0.28, // the Eye, the catapult and the gate after sunset
  catapultDay: 0.17, // how bright its white paint is by day: as it comes it shone like a lamp here
  byHour: [1, 1, 1],
  // Give the moon-eating and woodblock passes the whole basin.
  arena: ({x}) => smooth(220, 241, x),
  hours: {
    day: ['#334ab2', '#817bd7', '#ffad91', '#f691ac', '#ffdbb6', 4.65, '#a8c0ff', '#77688a', 1.14, '#807fc8', 1.07],
    dusk: ['#21185d', '#503493', '#fc817c', '#ce6298', '#ffab79', 3.75, '#8a90ee', '#674776', .98, '#534895', 1.08],
    night: ['#0c0939', '#242480', '#6c84ea', '#51418c', '#9ecfff', 3.25, '#7b9bfe', '#634d88', .96, '#3c418d', 1.13]
  },
  moods: {
    deep: ['#3048ad', '#716fcf', '#f0a29b', '#e78aaa', '#ffdcba', 4.25, '#9cbaff', '#685c83', 1.12, '#706fc1', 1.07]
  },
  environment: .52, sunset: .20,
  calm: .13, shadows: .80,
  air: {strength: .23, start: 5, height: 7},
  curve: {threshold: .94, source: [1, .93, .69], glow: .86, saturation: .98, vignette: .72},
  lamps: {farGlow: true},
  figures: 1.2,
  flags: {day: [.52,.35,1.02], dusk: [.52,.35,1.02], night: [.50,.31,.29], lampNight: [.74,.90,.86], red: [.52,.12,.19]},
  water: {ripple: .49, brightness: .89, mirror: [1.03,1.04,1.1]},
  red: {strength: .74, sky: [1.1,.79,1.42], solid: [1,.75,.91]},
  glsl: {
    // Keep the deck below the lanterns in shade except near the basket fire.
    spill: `
      pool *= .65+uBlood*smoothstep(-3.,-1.6,vWP.z)
                        *(1.-smoothstep(1.2,2.5,vWP.y))*(1.08+max(vUp,0.));`,
    solid: `
      float quay = smoothstep(1.7, 6., -vWP.z);
      float farRow = smoothstep(8., 28., -vWP.z);
      if (ki == 13 && diffuseColor.r>.5) {
        if (diffuseColor.g>.15 && diffuseColor.g<.30 && diffuseColor.b>.023) {
          // A slight falloff towards the upper and lower shoji rails.
          float paneY = vP.y - (1.39 + 2.17*step(2.5,vP.y));
          base *= 1.+uFine*(.045-.16*smoothstep(.12,.84,abs(paneY)));
        } else if (diffuseColor.g>.084 && diffuseColor.g<.11 && diffuseColor.b<.008) {
          // Only the basket flame has this pigment, distinct from tower paper.
          float core = 1.-smoothstep(.85,1.48,vP.y);
          vec3 fire = mix(vec3(1.48,.078,.003),vec3(2.35,1.14,.043),core*core);
          base = mix(base,fire,min(1.,uBlood*1.36));
        } else if (diffuseColor.g<.11) {
          // The paper is a little denser at the curved edges of the lantern.
          float facing = max(0.,dot(normal,normalize(vViewPosition)));
          base *= 1.+uFine*(.14*facing*facing-.095);
        }
      } else {
        outgoingLight *= mix(vec3(.81,.8,.91), vec3(.55,.6,.83), quay);
        outgoingLight *= 1.+.18*(1.-uLocal.x)*smoothstep(1.,3.,-vWP.z);
        if (ki == 0) outgoingLight += quay*diffuseColor.rgb*vec3(.098,.095,.15);
        if (ki == 5) {
          outgoingLight *= 1.-.24*(gLight-1.);
          outgoingLight.r *= 1.-.22*uBlood*(1.-smoothstep(.1,1.5,vWP.y));
        }
        if (ki == 6) {
          outgoingLight *= .84+.26*smoothstep(.25,.9,vUp);
          float ridge = max(vUp,0.) * (.1 + 1.38*grazing);
          outgoingLight += vec3(.074,.18,.39)*ridge*(1.-.7*farRow);
        }
      }`,
    // Only the close surrounds use this skylight when farGlow is on.
    grade: `
      // The violet hour needs more restraint than the darker hours. Ease
      // the far bank and sky together, leaving the paper lights alone.
      festivalSky=sky;
      festivalLamp=pane;
      festivalActor=actor;
      float after=uCanalHour.y+uCanalHour.z;
      // By day the glow stays on the paper. Lattice, sills and eaves keep
      // their dark wood. The evening gives back some of it, the night all.
      vec3 haloLight=small.rgb*.22+large.rgb*.20;
      ordinaryLight-=haloLight*mix(canalDay*.48+uCanalHour.x*.72,(canalDay+uCanalHour.x)*.55,pane)*(1.-clamp(-sampleLight.a,0.,1.))*(1.-sky);
      // By day the paper turns to cream and stays below the shoulder of the
      // tone curve, so that its own shading shows.
      float paperPeak=max(ordinaryLight.r,max(ordinaryLight.g,ordinaryLight.b));
      float glowing=paperPeak*paperPeak/(paperPeak*paperPeak+3.2);
      float paper=mix(1.30*glowing,1.1*paperPeak/(paperPeak+1.2),smoothstep(road+7.,road+14.,d));
      vec3 cream=mix(ordinaryLight/max(.001,paperPeak),mix(vec3(1.,.63,.29),vec3(1.,.71,.41),glowing),mix(.34,.78,smoothstep(.3,.78,glowing)))*paper;
      // Petals share the mark of the lamps. Their pink keeps them out of this.
      float paperHue=1.-smoothstep(.22,.42,sampleLight.b/max(.001,sampleLight.r));
      ordinaryLight=mix(ordinaryLight,cream,pane*canalDay*paperHue);
      ordinaryLight*=1.-uCanalHour.x*pane*vec3(.36,.38,.45);
      ordinaryLight*=1.-after*.18*(1.-pane);
      // A brighter near lattice outlines passing figures. Keep the second bank quieter.
      float farPane=smoothstep(road+7.,road+14.,d);
      ordinaryLight*=1.+after*pane*mix(vec3(.155,.21,-.19),vec3(-.16,.025,.78),farPane);
      // The lanterns spill onto their own frames, not across the whole street.
      ordinaryLight+=vec3(.105,.057,.024)*small.a*surround*(.35*uCanalHour.x+.55*after);
      float deck=(1.-actor)*(1.-pane)*(1.-smoothstep(.22,.58,abs(elevation)))*(1.-smoothstep(road+1.,road+3.,d));
      vec3 cedar=1.+deck*(uCanalHour.y*vec3(.435,.30,.11)+uCanalHour.x*vec3(.18,.37,.31));
      // A cool glint follows the grain on the uprights and the roof ridges.
      float timber=(1.-actor)*(1.-pane)*(1.-sky)*(1.-deck);
      float facade=timber*smoothstep(-.55,.18,elevation)*(1.-smoothstep(road+10.,road+44.,d));
      vec3 lacquer=1.+facade*
        (uCanalHour.x*vec3(.105,.32,.44)+uCanalHour.y*vec3(.01,.18,.115));
      // A narrow warm return above the sill, fading away from the lamps.
      ordinaryLight+=vec3(.20,.09,.04)*small.a*facade*(.35*uCanalHour.x+.33*after);
      ordinaryLight+=vec3(.27,.20,.02)*pane*(1.-farPane)*uCanalHour.x;
      cedar*=lacquer;
      c*=cedar;
      ordinaryLight*=cedar;
      sampleLight.rgb*=cedar;
      float violet = smoothstep(.085,.15,air.r)*(1.-smoothstep(0.,.5,uBlood));
      float bank = smoothstep(road+7.,road+55.,d)*(1.-canalDay*sky);
      float peak = max(c.r,max(c.g,c.b));
      float strength = (.113*violet*bank+.103*uBlood)*(1.-pane)*(1.-actor);
      c = mix(c,vec3(dot(c,vec3(.2126,.7152,.0722))),strength*smoothstep(.04,.23,peak));
      c += sky*uBlood*.036*max(0.,c.r-.6);
      // The willows keep their green under the red moon.
      float willow=smoothstep(-.001,.0035,c.g-max(.60*c.r,.80*c.b))*(1.-actor)*(1.-pane)*(1.-sky);
      c*=1.+uBlood*willow*vec3(.40,.90,-.28);
      // More amber from the lamps and windows of the town at night.
      float amber=smoothstep(.012,.11,c.r-c.b)*(1.-actor)*(1.-uBlood)*openNight;
      vec3 amberLight=1.+amber*vec3(.60,.12,-.14);
      c*=amberLight; ordinaryLight*=mix(vec3(1.),amberLight,1.-pane);
      ordinaryLight*=1.+openNight*(1.-uBlood)*pane*(1.-farPane)*vec3(.06,-.05,-.16);
      // Separate lit folds and faces from the newly opened shadows.
      float key = dot(c,vec3(.2126,.7152,.0722));
      float fillLight = smoothstep(.015,.095,key)*(1.-smoothstep(.42,1.15,key));
      c *= 1.+actor*mix(.36,.16,violet)*fillLight;
      c *= 1.+.39*canalDay*actor*fillLight;
      // Amber behind the far lattice and blue tile glaze in the second row.
      float row=canalDay*smoothstep(road+10.,road+21.,d)*(1.-smoothstep(road+48.,road+68.,d));
      ordinaryLight+=row*pane*vec3(.24,.17,.06);
      c+=row*vec3(.013,.009,.006)*(1.-actor);
      float across = smoothstep(road+3.8,road+9.,d);
      float halo = across*surround*(1.-pane)*smoothstep(.1,.65,elevation)
                 * (1.-smoothstep(70.,100.,d));
      float fill = .60+.50*smoothstep(.072,.144,air.r);
      halo *= fill*(.89+.11*smoothstep(.04,.7,light));
      ordinaryLight += air*vec3(.38,.41,.25)*halo;
      ordinaryLight.gb += ordinaryLight.r*vec2(.03,.046)
                        *clamp(sampleLight.a-1.,0.,1.);
      // Bounce from the window lattices and lanterns on the far bank.
      // Follow both blur falloffs rather than adding a disc of haze.
      float bounce = surround*(1.-pane)*light/(light+.09);
      ordinaryLight+=canalDay*vec3(.022,.009,.004)*bounce;
      c+=canalDay*vec3(.012,.004,.002)*bounce;
      c += across*violet*(c+.14)*vec3(.24,.33,.41)*bounce;
      vec3 firelight = uBlood*vec3(.068,.013,.005)*bounce;
      c += firelight;
      ordinaryLight += firelight;

      // At night the glow stays on the glass. The frames, the wall and the roof keep out of it.
      float stillNight=smoothstep(.45,1.,openNight)*(1.-smoothstep(0.,.7,uBlood))*(1.-gate)*(1.-actor);
      ordinaryLight=max(ordinaryLight-stillNight*(small.rgb*.15+large.rgb*.13),ordinaryLight*.4);
      ordinaryLight*=mix(vec3(1.),vec3(.93,.86,.84),stillNight*pane*(1.-smoothstep(road+8.,road+14.,d)));
      // The portal sits on a wooden boat. Keep its lacquered deck warm
      // and bring up the grain under the weaker night light.
      float moon = smoothstep(0.,.74,uBlood);
      // Let the side of the boat catch the lamp, keeping the channel
      // between the posts dark under the red moon.
      float lowWall=surround*timber*
        (1.-smoothstep(1.3,2.4,elevation))*smoothstep(road+.5,road+2.,d);
      c*=1.-.40*lowWall*uCanalHour.z;
      ordinaryLight*=1.-.40*lowWall*uCanalHour.z;
      sampleLight.rgb *= 1.-gate*after*(.24-.55*pool);
      sampleLight.rgb *= 1.-gate*(uCanalHour.x*vec3(.20,.17,.24)+canalDay*(1.-pool)*vec3(.17,.16,.17));
      sampleLight.rgb *= 1.+pool*mix(vec3(.25,.24,.24)*(1.-violet),vec3(.19,-.08,-.19),moon);
      float posts = gate*(1.-pool)*(1.-smoothstep(2.4,3.2,elevation));
      sampleLight.rgb = mix(sampleLight.rgb,vec3(dot(sampleLight.rgb,vec3(.2126,.7152,.0722))),mix(.135,.035,moon)*posts);
      // The town after dark as Arnaud picked it: colours stay in the glass and on the wood, nothing burns beside a lamp.
      float calmN=smoothstep(.45,1.,openNight)*(1.-smoothstep(0.,.7,uBlood))*(1.-gate)*(1.-smoothstep(0.,.3,actor));
      float paving=calmN*(1.-pane)*smoothstep(-.35,-.15,elevation)*(1.-smoothstep(.03,.14,elevation))*(1.-smoothstep(road+1.6,road+2.8,d));
      vec3 calmTone=vec3(1.);
      ordinaryLight*=mix(vec3(1.),vec3(1.02,.80,.62),calmN*pane*(1.-smoothstep(road+8.,road+14.,d)));
      calmTone*=mix(vec3(1.),vec3(1.22,1.,.52),paving);
      // The deck in front of the gate glows orange, not pink.
      float deckN=smoothstep(.45,1.,openNight)*(1.-smoothstep(0.,.7,uBlood))*pool*(1.-smoothstep(0.,.3,actor));
      sampleLight.rgb*=mix(vec3(1.),vec3(1.22,.92,.50),deckN);
      c*=calmTone; ordinaryLight*=calmTone; sampleLight.rgb*=mix(calmTone,vec3(1.),pool*.5);
    `,
    ground: 'outgoingLight*=vec3(.55,.61,.8);',
    water: 'colour *= 1.-.11*nearBank;'
  }
};
