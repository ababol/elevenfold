import {GRAIN} from './grain.js';
// Pearl Lowlands: its light, hour by hour, and how it changes along the road. Level 1's gardens are not here; the shared view and materials still ask for their names, so they are zero.
const smooth = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
export const RED_ACROSS = 0.613; // between the headland and the tower
export const AREA_GLSL = ['arF', 'arN', 'arW', 'arS', 'arA', 'arG', 'arL', 'arP'].map(n => `float ${n}(float x){return 0.;}`).join('') + 'uniform vec4 uPortA,uPortB,uTideTone,uSetting;\n';
// Low tide exposes the reef to sunlight. The old blue hour leads into high tide.
// Colours of an hour: top, middle, horizon, cloud, sun or moon, its strength, light from above, from below, both, mist, exposure
export const HOURS = {
  day: ['#415688', '#588ab3', '#6dbacb', '#ceddef', '#c8ecff', 3.5, '#9db8ff', '#5fa9b4', 1.32, '#176080', 1.10],
  dusk: ['#120f45', '#2a4488', '#7f7fb8', '#7a74a8', '#f4e0ea', 3.0, '#b0a4f0', '#6a86a8', 1.28, '#35528a', 1.14],
  night: ['#060b30', '#0d2f66', '#157a92', '#38507e', '#bfe2ff', 2.9, '#8a9ef0', '#3f8fa0', 1.22, '#0f4668', 1.16]};
// deep: the forests of coral trees (WOODS in the rules). nest: the reef where the Net Kraken lives.
export const MOODS = {
  lagoon: HOURS.day,
  bay: ['#0b1a4a', '#14508a', '#2c93a4', '#5a78a8', '#c8ecff', 3.5, '#9db8ff', '#5fa9b4', 1.32, '#176080', 1.14],
  deep: ['#071640', '#0c4a6c', '#1d9a94', '#467a94', '#b8ffee', 2.9, '#86b8ee', '#4fae9c', 1.3, '#0f5c6a', 1.14],
  nest: ['#0a1140', '#1c3f78', '#2d9a8c', '#5a6a9c', '#d2f2ff', 3.3, '#a0b0ff', '#5ab09c', 1.3, '#15536c', 1.16]};
export const KEYS = ['lagoon', 'bay', 'deep', 'nest'], OPEN = [34, 190];
export const MIST = {lagoon: OPEN, bay: OPEN, deep: [26, 150], nest: OPEN}; // where the haze begins and closes
export const weigh = (k, x) => k === 'nest' ? smooth(244, 257, x) : k === 'deep' ? Math.max(0, ...WOODS.map(([a, b]) => smooth(a * 0.05 - 5, a * 0.05 + 5, x) * (1 - smooth(b * 0.05 - 5, b * 0.05 + 5, x)))) : 0;
export const LOOK = {sand: ['#a08e84', '#c9b2a0', '#7a7690'], overgrow: '#1f7a72', motes: '#9fffe8'};
// The sun has a clear limb even over the brightest clouds. The moon keeps
// its larger, mottled face. The two paths cross below the horizon.
export const DISC = `if(red<1.){
  if(night<.5){
    float r=q.z<0.?length(q.xy/max(.2,-q.z)-sunD.xy/max(.2,-sunD.z)):1.;
    float face=1.-smoothstep(.025,.027,r);
    c=mix(c,daySunGlow.rgb,daySunGlow.a*.22*pow(s,28.));
    c+=mix(vec3(1.,.84,.58),daySunGlow.rgb,daySunGlow.a)*(.11*pow(s,120.)+.46*pow(s,680.))*(1.-.48*daySunGlow.a)*(1.-red);
    c=mix(c,mix(vec3(5.,4.47,3.10),daySunColor,smoothstep(0.,.77,daySunGlow.a)),face*(1.-red));
    #ifdef SKY_DISC
      // The shared mask for a custom disc assumes the .062 moon radius.
      // Give it the same edge as the smaller sun, leaving the halo outside.
      s=max(0.,1.-2.84*r*r);
    #endif
  }else{
    vec3 a=normalize(cross(vec3(0.,1.,0.),sunD)),b=cross(sunD,a);vec2 m=vec2(dot(q,a),dot(q,b))/.062;float disc=smoothstep(1.,.965,length(m))*step(0.,dot(q,sunD));float sea=smoothstep(.42,.62,fb(m*1.7+3.));c=mix(c,mix(vec3(.86,.98,1.),vec3(3.2,1.9,.78),warm)*mix(1.55,1.12,sea)*(1.-.22*dot(m,m)),disc*(1.-red));c+=sunC*(pow(s,90.)*.22+pow(s,14.)*.10)*(1.-disc);}
}`;
export const MODELS = [], glows = () => {}, plantAreas = () => ({halls: [], tear() {}, update() {}});

// Keep the lagoon open to the sky until the blue hour. The deep and
// nest palettes below are the original moonlight on the two reefs.
export const BASE = {
  // Blue-green light catches the side of the stacks and smooth basalt.
  solid: `
    if(ki==0 && abs(vWP.y-vP.y+2.4)<.001){
      // Shell grit takes warm reflected light at low tide.
      diffuseColor.rgb*=1.+uTideTone.x*vec3(.98,.24,.14)
                          +uTideTone.y*vec3(1.,-.16,-.02)
                          +uTideTone.w*vec3(.72,.49,.98);
    }else if(ki==3 || (ki==0 && diffuseColor.b>diffuseColor.r)){
      float rim=clamp(.45+.42*vUp+.33*vN0.x,0.,1.);
      diffuseColor.rgb+=gLight*rim*(uTideTone.x*vec3(0.,.018,.021)+uTideTone.z*vec3(.002,.13,.107));
    }
    if(uSetting.a>0.){
      // Low sun grazes the upper edges and the west faces of the stacks.
      float west=clamp(.42*vUp-.86*vN0.x,0.,1.);
      diffuseColor.rgb+=uSetting.a*west*gLight*vec3(.105,.041,.018)*uSetting.rgb;
    }
    if(uNight<.75 && (ki==3 || (ki==0 && abs(vWP.z-vP.z+.95)<.001))){
      float face=clamp(.47+.41*vUp+.4*vN0.x,0.,1.);
      diffuseColor.rgb+=gLight*(.75-uNight)*face*vec3(.085,1.05,.47);
    }`,
  apart: (m,k) => k - .7*m.flood,
  weight: (k,dusk,night) => {
    if (k === 'lagoon') return .8 * (1 - smooth(.42, 1, dusk));
    if (k === 'bay') return 1;
    return smooth(.62,1,dusk)*(1-night*.9)*(1-dusk*.45);
  }
};
// The same sky lights the road and the bay. The standing sea handles its own depth.
// The view through the gate's glass gets the level's own light: a calm, deep sea. lum: how bright, day: 1 by day, 0 from the evening on.
export const GATE_VIEW = `float sea=smoothstep(.03,.22,colour.b-colour.r);
  colour=mix(colour,colour*vec3(1.,.44,.52)+vec3(.016,0.,0.),sea*day);`;
export const NEW_LIGHT = true; // false: the level is drawn as before the new light
export const FINE = {
  catapult: 0.45, // the Eye, the catapult and the gate after sunset
  catapultDay: 0.2, // how bright its white paint is by day: as it comes it shone like a lamp here
  byHour: [1, 1, 1], boss: {asleep: 1, awake: 1, fallen: 1},
  hours: {
    day: ['#1f4588','#3f79ae','#58b1c4','#c5dcf2','#afe7ff',3.65,'#8fabff','#438b9f',1.14,'#0c4868',1.06],
    dusk: ['#100e40','#292d73','#5b609e','#725186','#efd9f8',3.1,'#aaa0ef','#506ea5',1.1,'#29396a',1.12],
    night: ['#0c163a','#22396e','#23738f','#3b517f','#a7dbff',3.05,'#7c93ea','#297998',1.06,'#083857',1.14]
  },
  moods: {
    bay: ['#0b1440','#103974','#12889b','#415e96','#afe7ff',3.65,'#8fabff','#438b9f',1.14,'#0c4868',1.12],
    deep: ['#09143c','#074777','#16b0a7','#366388','#afffe9',3.1,'#72b0f4','#359e98',1.13,'#0a6575',1.13],
    nest: ['#091039','#183666','#188883','#425989','#ccefff',3.25,'#98aaff','#459d9c',1.2,'#0d4865',1.13]
  },
  light({u, shared, fine, dusk, night, path, keyLight}) {
    // Limit the halo without weakening the directional light that casts the shadows.
    u.sunC.value.multiplyScalar(1 - .63 * fine);
    // The two arcs meet below the horizon. Sink the halo before switching
    // sides at half night. A red turn already moves the disc on its own arc.
    if (path?.high == null && night > 0 && night < 1) {
      const distance = Math.abs(night - .5);
      const dip = fine * (1 - smooth(.04, .5, distance));
      const disc = u.sunD.value;
      disc.y -= .36 * dip;
      disc.lerp(keyLight.set(0, -.55, -.84), fine * (1 - smooth(.01, .19, distance))).normalize();
      u.sunC.value.multiplyScalar(1 - .75 * dip);
    }
    u.weights.value.set(dusk, night, 0);
    shared.uEmber.value = shared.uPale.value = shared.uCool.value = 0;
  },
  air: {strength: .4, start: 5, height: 10}, environment: .59,
  curve: {threshold: 1.16, glow: .72, saturation: .98, vignette: .8},
  calm: .12, shadows: .68,
  figures: 1.18,
  // uNight ranges from .705 to 1 here. At dusk the linen receives
  // 57% of the night fill, so offset its warm red to keep the effective fill
  // at [.095,.15,.22]. The day entry is for cores with a separate day fill.
  flags: {day: [.095,.15,.22], dusk: [-.166,.021,.18], night: [.293,.248,.251], lampNight: [.68,.64,.79], red: [.28,.15,.13]},
  water: {ripple: .53, brightness: .84, mirror: [1.01,1.04,1.08]},
  red: {strength: .58, sky: [.96,.56,.88], solid: [.79,.8,1.04], foliage: [.08,1.55,1.46]},
  glsl: {
    spill: `
      // Only the doorsteps and the boards underneath the windows need extra
      // spill. Keep it off the lamp posts themselves and the sand below.
      pool*=1.-.39*uTideTone.y-.22*uTideTone.z;
      if(ki==0) pool*=.54;
      if(ki==5 && vWP.y>-.45 && vWP.y<2.8){
        vec4 distX=min(abs(vWP.x-uPortA),abs(vWP.x-uPortB));
        vec2 pair=min(distX.xy,distX.zw);
        float dx=min(pair.x,pair.y);
        vec2 yz=(vWP.yz-vec2(.55,-1.45))*vec2(1.48,.77);
        pool+=.44*(1.-.65*uTideTone.y)*(1.-smoothstep(.2,12.,dx*dx+dot(yz,yz)))*smoothstep(-.45,0.,vWP.y);
      }`,
    solid: `
      float redMoon=smoothstep(0.,.58,uBlood);
      float topLight=smoothstep(-.4,.85,vUp);
      if(ki==13){
        // The shared lighting handles warm panes and bulbs. Keep the pearls and reef lights local.
        float dome=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
        float core=dome*dome;
        if(diffuseColor.r>diffuseColor.b*2.){
          outgoingLight=base;
        }else if(diffuseColor.r>diffuseColor.g){
          outgoingLight=vec3(3.9,.86,2.96)*(.48+.62*core)+vec3(0.,2.52,1.05)*core*core;
        }else{
          outgoingLight=base*(.42+.41*core);
        }
      }else{
        float distant=smoothstep(5.,30.,-vWP.z);
        outgoingLight*=mix(.72,1.,topLight)*(1.-.32*distant);
        if(ki==5){
          outgoingLight*=mix(vec3(.64,.76,.98),vec3(.91,.95,1.),smoothstep(-2.,.1,vWP.y));
        }

        // The hulls use the same lacquer for timber, roof paint and shell fans.
        // Let their pigments filter the lamp pool, keeping the modelling in it.
        float harbour=max(uLocal.x,redMoon);
        if(harbour>0. && vWP.y>0. && (ki==5||ki==1)){
          vec3 dye=diffuseColor.rgb;
          if(dye.b>1.45*dye.r && dye.b>dye.g){
            bool violet=ki==5 && dye.r>.24*dye.b;
            vec3 filterLight=violet?vec3(.44,.30,1.18):vec3(.13,.61,1.09);
            outgoingLight=mix(outgoingLight,outgoingLight*filterLight+dye*(.19+.57*uBlood),harbour);
          }else if(ki==1 && dye.r>3.*dye.b){
            // A narrow glint along the curved brass bands.
            float shine=max(0.,dot(normal,vec3(-.32,.16,.934)));
            shine*=shine; shine*=shine; shine*=shine; shine*=shine;
            outgoingLight+=harbour*(vec3(.72,.49,.21)*shine*shine-.41*outgoingLight);
          }
        }
        // The tower sits on the -3.3 m row. The curved brass ribs catch
        // the light on one side, with a much softer return on the blue paint.
        if(redMoon>0. && (ki==1||ki==5) && abs(vWP.z-vP.z+3.3)<.01){
          vec2 offset=(vP.xy-vec2(-.37,1.97))*vec2(1.94,.37);
          float rib=1.-smoothstep(.0,1.58,dot(offset,offset));
          float fall=smoothstep(.04,.44,vP.y)*(1.-smoothstep(2.85,4.35,vP.y));
          outgoingLight+=redMoon*fall*(.05+rib)*vec3(1.,.57,.22)*
                         (diffuseColor.r>diffuseColor.b ? .24+diffuseColor.rgb : vec3(.105));
        }
        // Reflected light in the timber around the recessed round windows.
        if((ki==0||ki==5) && vWP.z-vP.z< -4.6 && vWP.z> -5.5 && diffuseColor.r>diffuseColor.b){
          vec2 frame=(vWP.yz-vec2(1.36,-3.93))*vec2(1.32,1.);
          float wall=1.-smoothstep(.05,2.4,dot(frame,frame));
          outgoingLight+=wall*((1.-uLocal.x)*vec3(.021,.021,.018)+redMoon*vec3(.044,.014,.006));
        }
        // A little violet remains in the shaded branches of the pink coral.
        if(uBlood>0. && ki==0 && diffuseColor.r>diffuseColor.b){
          float coral=smoothstep(.0,.08,diffuseColor.b-.87*diffuseColor.g)*smoothstep(1.,3.,-vWP.z);
          outgoingLight+=vec3(.74,.08,.42)*coral*diffuseColor.b*uBlood*(1.-.33*topLight);
        }

        // The instanced strip of shell grit lies at BED (48 px below the quay).
        // Its sculpted normals supply the ripples along the path.
        if(ki==0 && abs(vWP.y-vP.y+2.4)<.001){
          float wet=smoothstep(.45,3.55,vWP.z);
          outgoingLight+=vec3(.092,.018,.024)*uTideTone.x*(.52+.48*topLight);
          float glint=smoothstep(.02,.24,vN0.x+.42*vN0.z);
          outgoingLight*=mix(vec3(.64,.74,.96),vec3(.53,.64,.85),wet);
          outgoingLight*=mix(vec3(1.),vec3(1.48,1.28,1.05),uBlood);
          // Warm reflection on the back of the sand bank below the lit pier.
          outgoingLight*=1.+redMoon*(1.-smoothstep(-6.,-2.,vWP.z))*vec3(.56,.04,-.09);
          outgoingLight+=mix(vec3(.028,.115,.16),vec3(.15,.039,.061),uBlood)*glint*(.16+.58*wet)*smoothstep(-.3,0.,vP.y);
          // Soften the blue bounce on the pale ridges in the open, keeping the glints.
          float blue=smoothstep(.0,.06,outgoingLight.b-outgoingLight.r);
          outgoingLight=mix(outgoingLight,vec3(dot(outgoingLight,vec3(.21,.72,.07))),.34*blue);
          outgoingLight*=1.-.71*uTideTone.x*(1.-smoothstep(-1.6,.5,vWP.z));
        }else if(ki==0||ki==3||ki==15){
          if(redMoon>0. && (ki==3 || (ki==0 && diffuseColor.b>max(diffuseColor.r,diffuseColor.g)))){
            float shade=1.-smoothstep(.02,.12,max(outgoingLight.r,outgoingLight.b));
            // Even in the red light, submerged stone catches the cold sea.
            vec3 cool=vec3(.001,.036,.043)*(.52+.70*topLight);
            outgoingLight=mix(outgoingLight,outgoingLight*vec3(.21,.97,1.)+cool,shade*redMoon);
          }
          if(ki==15) outgoingLight+=vec3(0.,.124,.095)*uBlood*(.14+.86*topLight);
          float rim=topLight*(.12+.6*grazing);
          outgoingLight+=rim*uSunCol*(.075+.46*diffuseColor.rgb)*(1.-.67*distant);
        }
        // The bulbs hang on the seaward face of the deck. Carry the light
        // along the ropes and piles, with a cool return from the high tide.
        if(vWP.y<0. && vWP.z>0. && ki!=15){
          float edge=smoothstep(.35,1.8,vWP.z)*smoothstep(-1.9,-1.,vWP.y)*smoothstep(0.,.26,-vWP.y);
          // Leave the two timber piles in each quay tile out of the red bounce.
          if((ki==5 || ki==1) && abs(vP.z-1.94)<.30 && vP.y<-.3) edge*=1.-redMoon;
          vec3 beam=base*mix(vec3(.71,.81,1.77),vec3(2.45,1.28,.79),redMoon);
          outgoingLight=mix(outgoingLight,beam,edge*max(redMoon,uLocal.y));
        }
      }`,
    ground: `
      // The wet faces of the ridges catch a broken band of sky.
      float ridge=smoothstep(.04,.31,gN.x+.56*gN.y);
      float wet=.22+.78*gW;
      outgoingLight*=mix(vec3(.81,.88,.99),vec3(.54,.67,.9),wet);
      outgoingLight*=mix(vec3(1.),vec3(1.38,1.26,1.04),uBlood);
      outgoingLight+=mix(vec3(.025,.107,.15),vec3(.15,.039,.061),uBlood)*wet*ridge*(.28+.72*n);`,
    // At high tide the shaded water beneath the piles reflects the blue sky.
    // Keep the amber streaks intact and fade back to the open sea.
    water: `
      float under=smoothstep(-1.6,-.85,world.y)*(1.-smoothstep(2.,6.,abs(world.z)));
      under*=smoothstep(.0,.032,colour.b-colour.r)*(1.-smoothstep(.26,.65,colour.b));
      colour*=mix(vec3(1.),vec3(.67,.92,1.72),under);`,
    // Ease back bright architecture behind the lane, keeping the disc clear.
    grade: `
      // Each rule runs only where it changes something: people, the red sky, a band of depth.
      if(d>25. && d<37.){
      float rear=smoothstep(25.,27.4,d)*(1.-smoothstep(31.,37.,d));
      c*=1.-.29*rear*smoothstep(.22,.85,min(c.g,c.r));
      c.b+=.125*rear*smoothstep(.27,.64,c.g)*smoothstep(.06,.36,c.r-c.b);
      }
      float blood=smoothstep(0.,.58,uBlood);
      // Blended edges on the distant arches can share the figures' alpha.
      actor*=(1.-sky)*(1.-smoothstep(road+5.,road+10.,d));
      // Keep the night fill on faces below the whites of the windows.
      float clothShade=0.;
      if(actor>0.){
      clothShade=1.-smoothstep(.055,.46,dot(c,vec3(.21,.72,.07)));
      c*=1.-actor*((.29+.48*clothShade)*uTideTone.y+(.08+.17*clothShade)*uTideTone.z+.29*clothShade*uTideTone.x);
      }
      if(blood>0.){
      // Bring the bright face and its cloud cover through the same curve.
      c+=sky*blood*smoothstep(.48,1.65,c.r)*vec3(.17,.103,.072);
      // Red skylight behind the ramparts contrasts with the shaded archers.
      float horizon=smoothstep(.075,.4,c.r);
      c*=1.+sky*blood*mix(vec3(-.14,-.12,-.11),vec3(.65,.39,.09),horizon)*(1.-smoothstep(.48,1.08,c.r));
      // The boards pick up more red than the sky. Spare the warmer return
      // on the beams directly below the lamps.
      float ruby=blood*smoothstep(.015,.18,c.r-max(c.g,c.b))*(1.-actor);
      float beam=smoothstep(-1.6,-1.,elevation)*(1.-smoothstep(-.4,0.,elevation));
      c=mix(c,vec3(dot(c,vec3(.21,.72,.07))),ruby*mix(.106*(1.-beam),.026,sky));
      }
      // The blue night leaves the shell glass dimmer than the posts. Blend
      // a little of the harbour light into the fan, keeping the live view.
      float highTide=openNight*(1.-blood);
      if(gate>0.){
        float fan=smoothstep(2.45,3.2,elevation);
        sampleLight.rgb*=1.+.18*highTide*fan;
        float diffuse=dot(sampleLight.rgb,vec3(.21,.72,.07));
        float paving=mix(-.21*highTide,.052,blood);
        float glass=mix(.13*highTide,.065,blood);
        float pigment=mix(mix(glass,.14*highTide,fan),paving,pool);
        sampleLight.rgb=max(vec3(0.),mix(vec3(diffuse),sampleLight.rgb,1.+pigment*gate));
        // After sunset the gate and its pool are lit softly, more so under the red moon.
        float hush=1.-gate*smoothstep(.6,1.,1.-daylight)*mix(.30,.42,blood);
        sampleLight.rgb*=hush*mix(vec3(1.),vec3(1.03,.95,1.02),gate*highTide); small.rgb*=hush; large.rgb*=hush;
      }
      pool*=1.-highTide;
      vec2 distanceToDoor=abs(canopy.x+(v.x-.5)*canopy.y*d-uDoors.xy);
      vec2 lanterns=uDoors.zw*(1.-smoothstep(vec2(8.),vec2(24.),distanceToDoor));
      float quay=max(lanterns.x,lanterns.y);
      if(actor>0.){
      // Lift half-lit cloth and faces without clipping the helmet highlights.
      float mid=1.-smoothstep(.16,1.1,max(c.r,max(c.g,c.b)));
      // The Eye and ledge chests share the figure pass, in front of the archers.
      // Recover depth from the tilted camera to keep their existing fill.
      float behind=(d+altitude.y*(altitude.x-elevation))*inversesqrt(1.-altitude.y*altitude.y)-road;
      float people=blood*(1.-smoothstep(3.,4.,elevation)*(1.-smoothstep(2.18,2.44,behind)));
      // Under the red moon return to the original 1.06 figure exposure.
      c*=1.+actor*mix(mid*(.13+.31*max(openNight,blood)),1.06/1.18-1.,people);
      // Soft sky fill on the shaded side of the people and reef creatures.
      // Let the highlights roll off before the white tunics and hair.
      float ebbLight=uSolar.w*actor;
      float shadeFill=1.-smoothstep(.2,1.35,max(c.r,max(c.g,c.b)));
      // In town the faces take no more light than in today's game.
      float street=1.-smoothstep(10.,26.,min(distanceToDoor.x,distanceToDoor.y));
      c*=1.+ebbLight*(1.-street)*(.19+shadeFill*(.48+.65*(1.-smoothstep(-2.,-.3,elevation))));
      c*=1.-ebbLight*street*.10;
      // The quay bounce reaches through the stalls, fading out on the reef.
      float cloth=1.-smoothstep(.28,1.05+.28*blood,dot(c,vec3(.21,.72,.07)));
      c*=1.+quay*actor*cloth*smoothstep(-1.6,-.3,elevation)*(.52*(1.-.9*uSolar.w)+.08*openNight+1.06*blood)*(1.-people);
      }
      float recess=smoothstep(2.2,5.,min(distanceToDoor.x,distanceToDoor.y));
      float moonReturn=smoothstep(.5,1.,highTide)*uTideTone.y;
      if(actor>0.){
      // Warm cloth in the harbour, with a cooler silhouette up on the wall.
      c*=1.-actor*((.04+.60*clothShade)*uSetting.a*(1.-.92*recess)+.11*(1.-recess)*moonReturn+quay*openNight*uTideTone.y*vec3(.16,.33,.31)
                     +blood*smoothstep(3.,5.,elevation)*vec3(.26,.24,.08));
      // Keep dark hair and jackets clear of the unlit stall interiors.
      c*=1.+actor*moonReturn*recess*clothShade*.62;
      }
      // The boards carry a softer return at ankle height than the sills.
      float boards=(1.-actor)*(moonReturn+1.05*uSetting.a)*quay*(1.-smoothstep(.06,.45,abs(elevation)));
      if(boards>0.){
      c*=1.+.49*boards;
      ordinaryLight*=1.+.36*boards;
      }
      // Shade the inside of the stalls behind the figures, below the eaves.
      if(d>road+.4 && elevation<3.){
      float stalls=smoothstep(1.6,3.8,d-road)*(1.-smoothstep(1.6,3.,elevation))*smoothstep(-.1,.4,elevation);
      c*=1.-stalls*(1.-actor)*recess*(.21*quay+.31*uTideTone.y+.56*blood+.18*moonReturn);
      // A low key leaves the walls in shade even beneath a bright roof.
      float eaves=uSetting.a*stalls*(1.-actor)*(.24+.23*recess);
      c*=1.-eaves;
      ordinaryLight*=1.-eaves*(1.-pane);
      // The shaded supports sit behind the playing lane at low tide.
      float support=smoothstep(.4,2.,d-road)*(1.-smoothstep(4.,8.,d-road));
      c*=1.-support*(1.-actor)*(.38*uTideTone.x+.39*blood);
      // Keep the coloured lantern return on timber at the edge of the doorway.
      float oak=smoothstep(.02,.16,c.r-c.b)*(1.-smoothstep(.25,.68,c.r));
      float reflected=oak*(1.-recess)*quay*stalls*(1.-actor);
      // A low-tide return on the wood immediately below the lit sills.
      c*=1.+reflected*(vec3(.27,.12,.02)+.62*moonReturn);
      ordinaryLight*=1.+reflected*(vec3(.13,.05,.0)+.62*moonReturn);
      }
      if(elevation>=3. && d>road+.4){
        float support=smoothstep(.4,2.,d-road)*(1.-smoothstep(4.,8.,d-road));
        c*=1.-support*(1.-actor)*(.38*uTideTone.x+.39*blood);
      }
      if(light>.015){
      // Recover the small exposure loss at the glass. The bulbs below the
      // quay also light the hanging shells, using the existing narrow blur.
      float bulbs=(1.-smoothstep(-.55,-.14,elevation))*smoothstep(.015,.24,light);
      ordinaryLight*=1.+(.065+.09*blood)*pane+.09*bulbs;
      ordinaryLight+=bulbs*small.rgb*(.16+.55*blood);
      }else ordinaryLight*=1.+(.065+.09*blood)*pane;
      ordinaryLight*=1.+uSetting.a*pane*vec3(.17,.067,-.12);
      ordinaryLight*=1.+uTideTone.y*pane*vec3(0.,.48,-.17);
      if(openNight*(1.-blood)>0.){
      // Away from the lamps of the town the moonlight on the reef is teal.
      vec2 away=abs(canopy.x-uDoors.xy);
      float lagoon=smoothstep(16.,38.,min(away.x,away.y))*openNight*(1.-blood);
      // Sand, shells and everyone on the road keep their own colours.
      if(lagoon>0.){
      float blue=(1.-smoothstep(.14,.30,c.r/max(.001,c.b)))*lagoon*(1.-actor);
      c=mix(c,vec3(c.r*.4,max(c.g,c.b*mix(.58,.93,smoothstep(.02,.20,c.b))),c.b*.98),blue*(1.-.55*sky));
      // Moonlight fills the corals, the rocks and the sand; the people keep
      // the light they have, and the water in front stays deep.
      float dim=1.-smoothstep(.16,.46,max(c.r,max(c.g,c.b)));
      c*=1.+lagoon*(1.-actor)*(1.-.7*sky)*dim*mix(.50,1.25*smoothstep(-6.,-3.,d-road),blue);
      }
      // In the town the shaded wood, the roofs and the people keep their grain
      // at night, and the roofs stay blue instead of violet.
      float quiet=openNight*(1.-blood)*(1.-lagoon)*(1.-sky);
      if(quiet>0.){
      float shadeN=1.-smoothstep(.06,.34,max(c.r,max(c.g,c.b)));
      float violet=smoothstep(.0,.03,min(c.r,c.b*.7)-c.g)*(1.-actor);
      c=mix(c,vec3(c.r*.55,c.g+.45*(c.r-c.g),c.b),quiet*violet*smoothstep(1.4,1.9,c.b/max(.002,c.r)));
      c*=1.+quiet*shadeN*mix(.55,.35,actor);
      }
      }
      // By day the panes are pale cream and keep their light to themselves:
      // hardly any on the wall, and the lattice stands clear in front of them.
      // At sunset the glow is nearly back, before the lamps take over.
      float noon=uSolar.w*(1.-.7*uSetting.a);
      if(noon>0. && light>0.){
        float glazing=clamp(sampleLight.a-1.,0.,1.)*noon;
        ordinaryLight*=mix(vec3(1.),vec3(.96,1.33,1.05),glazing);
        float around=noon*(1.-pane)*(1.-actor)*(1.-gate);
        ordinaryLight=max(ordinaryLight-around*(small.rgb*.17+large.rgb*.15),ordinaryLight*.45);
        ordinaryLight*=1.-.20*around*smoothstep(.02,.35,light);
      }
      vec3 halo=small.rgb;
      float rose=max(0.,min(halo.r,halo.b)-halo.g);
      c+=vec3(.72,.115,.47)*rose;
      // Open the shade of the tarred walls a little, with clear steps
      // between lit and hollow boards. Sky, people and panes stay.
      if(actor<.5 && sky<.5 && d>road-1. && d<road+36.){
        float tar=dot(c,vec3(.2126,.7152,.0722));
        float town=smoothstep(-1.,1.,d-road)*(1.-smoothstep(22.,36.,d-road))*(1.-pane);
        c*=1.+town*(.40*(1.-smoothstep(.002,.024,tar))+.17*(smoothstep(.024,.08,tar)-smoothstep(.09,.30,tar)));
      }
      // The town after dark as Arnaud picked it: colours stay in the glass and on the wood, nothing burns beside a lamp.
      float calmN=smoothstep(.45,1.,openNight)*(1.-smoothstep(0.,.7,uBlood))*(1.-gate)*(1.-smoothstep(0.,.3,actor));
      float paving=calmN*(1.-pane)*smoothstep(-.35,-.15,elevation)*(1.-smoothstep(.03,.14,elevation))*(1.-smoothstep(road+1.6,road+2.8,d));
      vec3 calmTone=vec3(1.);
      ordinaryLight*=mix(vec3(1.),vec3(1.,.88,.74),calmN*pane);
      calmTone*=mix(vec3(1.),vec3(.86,.76,.74),paving);
      calmTone*=mix(vec3(1.),vec3(1.32,1.28,.92),calmN*(1.-pane)*(1.-smoothstep(-.8,-.4,elevation))*smoothstep(.0,.03,c.r-c.b*.8));
      c*=calmTone; ordinaryLight*=calmTone; sampleLight.rgb*=mix(calmTone,vec3(1.),pool*.5);
    `,
    contact: 'float contact=shade*(1.-.85*smoothstep(29.,56.,d));'
  }
};
FINE.moods.lagoon = FINE.hours.day;

// Tarred planks, shingles and worn fittings keep their grain in the blue shade (view/grain.js).
// The houses have painted planks already: a third of the strength, or it looks like fur.
export const SURFACES = {still: {colour: GRAIN.replace('weight=relief*', 'weight=.36*relief*')}};
