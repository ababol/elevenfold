// The land of level 2, The Threshing Plain: golden wheat in the wind, the plank road with its stretches of stone, the water channel, mills, silos, and the castle's round wall far away.
// Same interface as world.js of level 1. The ground beside the road lies a little lower at the front, so that you see the edge of the planks.
import {createLiquid} from '../water/canal-water.js';
import * as T from 'three';
import {X, rnd, lerp, clamp01, smooth} from './kit.js';
import {shared, solid, PHONE, FINE} from './mat.js';
import {plant, distance, chaff, soil, today, crossing, margin, cover, loadField} from './field.js';
import {bladeSheet, bunch, instances} from './blades.js';
import {still as plainStill, many as plainMany, figure, M} from './models.js';
import {loadGlb, split} from './glb.js';
import {setDoor} from './gates.js';
import {inside as hall} from './inside.js';
const lin = h => { const c = new T.Color(h); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; };
shared.uPlainDay = {value: 0};
shared.uStageX = {value: 372}; // the middle of the loose stone in the boss's fight (threshing.js), metres
export const LAND = {from: -150, to: 500, water: -0.72, cast: 5.75, twin: 0, twinFrom: 1e5, twinTo: 1e5}, NATURE = ['stump', 'rock-a', 'rock-b', 'reeds'];
const look = {kinds: {'glow*': 'window', '*': 'enamel'}}, OWN = {...Object.fromEntries(['road-mix', 'road-stone', 'gate', 'mill', 'mill-small', 'tent', 'tent-small', 'tree-a', 'tree-b', 'tree-c', 'fence', 'fence-end', 'channel', 'channel-bridge', 'sheaf', 'cart', 'bins-a', 'bins-b'].map(n => ['l2-' + n, {url: `plain/${n}.glb`, ...look}])), ...Object.fromEntries(['tree-a', 'tree-b', 'tree-c'].map(n => ['l2-' + n, {url: `plain/${n}.glb`, loose: 0.12, kinds: {'leaf*': 'leafy', '*': 'enamel'}, bright: 2.2}])), 'l2-sheaf': {url: 'plain/sheaf.glb', ...look, bright: 1.5, wash: '#f2c465'}, 'l2-road-plank': {url: 'plain/road-plank.glb', ...look, bright: 1.05, wash: '#e2b98c'},
  bull: {url: 'plain/red-mane.glb', kinds: {'*': 'enamel'}}, calf: {url: 'plain/yearling.glb', kinds: {'*': 'enamel'}}, ox: {url: 'plain/drum-ox.glb', kinds: {'*': 'enamel'}}, drum: {url: 'plain/drum.glb', kinds: {'*': 'enamel'}}, 'rein-ring': {url: 'plain/rein-ring.glb', kinds: {'*': 'brass'}}};
// Astra's walls, towers, town halls and town walls, under the names of level 1's four levels. Doors and sails are taken out, so that they can turn.
export const SAILS = {}; const BASE = [['gate-wall', 'wall', 0.75], ['archer-tower', 'tower', 0.75], ['hall', 'hall', 0.92], ['town-wall', 'town-wall', 1]];
export async function loadBase(level) {
  await loadGlb(Object.fromEntries(BASE.map(([name, file, size]) => [`${name}-${level}`, {url: `plain/base/${file}-${level + 1}.glb`, size, ...look}])));
  const door = split('gate-wall-' + level, 'door'); if (door) setDoor(level, door); const sails = level > 1 && split('hall-' + level, 'sails'); if (sails) SAILS[level] = sails; if (level > 1) M[`town-wall-${level}b`] = M['town-wall-' + level];
}
export const loadLand = async () => { await Promise.all([loadGlb(OWN), loadBase(0), loadField()]); vault = await hall('plain/vault.glb'); }; let vault = null;
export const loadBoss = () => loadGlb({barley: {url: 'plain/old-barley.glb', kinds: {'glow*': 'ember', '*': 'enamel'}}});
let both = null; const skin = () => both ||= solid({tag: 'own', side: T.DoubleSide}), still = (n, l) => plainStill(n, l, n.startsWith('l2-') ? {solid: skin()} : {}), many = (n, list, l, o = {}) => plainMany(n, list, l, n.startsWith('l2-') ? {solid: skin(), ...o} : o); // leaves and cloth are seen from both sides
const WIDER = 1.8, CH = [4.5, 4.5 + 2.2 * WIDER], MID = (CH[0] + CH[1]) / 2; // the water channel in front of the road, metres from the middle of the road
export function groundAt(x, z) { const ch = smooth(CH[0] - 0.35, CH[0] + 0.25, z) * (1 - smooth(CH[1] - 0.25, CH[1] + 0.35, z)); return (z > 1.95 ? -0.3 : z < -1.95 ? -0.02 - smooth(-30, -90, z) * 1.5 : -0.5) - ch * 0.75; }
const mown = `smoothstep(${(X(MOWN[0]) - 2).toFixed(1)},${(X(MOWN[0]) + 1).toFixed(1)},X)*(1.-smoothstep(${(X(MOWN[1]) - 1).toFixed(1)},${(X(MOWN[1]) + 2).toFixed(1)},X))`; // LEVEL: the field that is already cut
const NOISE = 'float mownAt(float X){return '+mown+';}float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}float inTown(float x){return smoothstep(uTownL-.05,uTownL+.05,x)*(1.-smoothstep(uTownR-.05,uTownR+.05,x));}';
// One gust after another runs over the whole plain: the same bands bend the wheat and make it shine.
const GUST = 'float gust(vec2 p){float a=vn(vec2(p.x*.045-uTime*.34,p.y*.05+uTime*.03)),b=vn(vec2(p.x*.16-uTime*.8,p.y*.12));return smoothstep(.42,.85,a*.7+b*.38);}';
// Where the sun falls through the open ribs of the ceiling, and where a cloud or a rib keeps it off: broad soft bands that drift over the fields.
const POOL = 'float pool(vec2 p){float a=vn(vec2(p.x*.036+p.y*.021-uTime*.05,p.y*.030+4.)),b=.5+.5*cos(p.x*.19+p.y*.12+a*3.);return smoothstep(.20,.52,a*.78+b*.24);}';
const GOLD = lin('#d29a3a'), PALE = lin('#ecc878'), STUBBLE = lin('#b98d44');

export function makeWorld(scene, sky) {
  const W = {}; scene.add(sky.mesh); const inject = (m, tag, f) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, shared); f(s); }; m.customProgramCacheKey = () => tag; return m; };
  // Soften the blue and contract the glow on the moving disc itself.
  const dome = sky.mesh.material;
  dome.uniforms.uPlainDay = shared.uPlainDay;
  dome.fragmentShader = 'uniform float uPlainDay;\n' + dome.fragmentShader.replace('float r2=dot(delta,delta);', `$&
      r2*=1.+.32*uPlainDay;`);
  // Colour the vault before the sky meets the silhouettes, in both camera
  // and canal. Leave the environment probe and the sun/moon disc alone.
  if (FINE) {
    const vaultSky = sky.mesh.material;
    const moonlight = 'uFine*smoothstep(.48,.95,night)*(1.-smoothstep(0.,.74,uBlood))';
    // Reuse the sky's existing cloud cover k, before the stars are added.
    vaultSky.fragmentShader = vaultSky.fragmentShader
      .replace('if(detail>.5&&night>.01){', `$&
        c+=vec3(.095,.062,.105)*k*${moonlight};
      `)
      .replace('if(warm>0.)', `
        float blueHour=${moonlight};
        if(blueHour>0.){
          float lum=dot(c,vec3(.2126,.7152,.0722));
          float glow=lum/(lum+.19);
          vec3 lunar=vec3(.28,1.38,1.04)/(1.+vec3(7.,7.1,3.3)*glow*glow);
          float star=smoothstep(.18,.5,lum)*smoothstep(.42,.77,c.r/max(.001,c.b));
          c*=mix(vec3(1.),lunar,blueHour*(1.-star));
          c+=blueHour*(1.-smoothstep(.015,.15,q.y))*vec3(.001,.018,.052);
          // A narrow glow close to the moon, leaving the rest of the sky dark.
          float nearMoon=max(0.,1.-360.*(1.-s));
          c+=blueHour*nearMoon*nearMoon*vec3(.075,.18,.4);
        }
        $&`);
  }
  /* ---------- ground ---------- */
  const xs = [LAND.from - 200, -60, 0, 60, 120, 180, 240, 300, 360, 420, LAND.to + 200], zs = [-420, -200, -90, -60, -30, -14, -1.97, -1.93, 1.93, 1.97, CH[0] - 0.35, CH[0] - 0.05, CH[0] + 0.25, CH[1] - 0.25, CH[1] + 0.05, CH[1] + 0.35, 14, 30, 90, 200, 400], gp = [], gi = [];
  if (!today) {
    for(const [a,b] of crossing)xs.push(a-2.45,a-1.94,a-.65,a,b,b+.65,b+1.94,b+2.45);
    xs.sort((a,b)=>a-b);
  }
  zs.forEach(z => xs.forEach(x => {
    let y=groundAt(x,z);
    if(!today&&cover(x)>=-1.94&&Math.abs(z)<1.95)y=-.019;
    if(!today&&z>1.95&&z<14){
      // A low earth slope dips into the open reach beyond each mouth.
      const lip=cover(x)+.24*Math.sin(z*1.58);
      y=lerp(y,-.16,smooth(-1.45,.31,lip));
    }
    gp.push(x,y,z);
  })); for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) { const a = j * xs.length + i, b = a + xs.length; gi.push(a, b, a + 1, b, b + 1, a + 1); }
  const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(gp, 3)); gg.setIndex(gi); gg.setAttribute('normal', new T.Float32BufferAttribute(gp.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); // all level: the few steps are hidden, and tilted light would run across the wide fields
  W.ground = new T.Mesh(gg, inject(new T.MeshStandardMaterial({roughness: 1, envMapIntensity: 0.5}), 'plainground', s => {
    if (!today) return soil(s,NOISE+POOL);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform float uTownL,uTownR,uTime;uniform vec3 uSunCol;uniform float uNight,uPlainDay;${NOISE}${GUST}${POOL}`).replace('#include <color_fragment>', `vec2 q=vW.xz;float it=inTown(q.x),n=vn(q*.7),m=vn(q*vec2(3.1,5.3)),row=.5+.5*sin(q.y*9.+vn(q*.4)*2.);vec3 c=mix(${STUBBLE},${PALE},.25+.35*n+.25*m);c*=mix(.80,1.06,row*.7+.3*m);
      vec3 earth=mix(${lin('#a98a5c')},${lin('#d6bf90')},n*.6+m*.4);c=mix(c,earth,it*smoothstep(-14.,-11.,q.y)*step(q.y,2.)*.9);float back=max(smoothstep(-20.,-34.,q.y),smoothstep(24.,40.,q.y));c=mix(c,mix(${GOLD},${PALE},.45+.4*vn(q*vec2(.09,.3))+.25*gust(q))*1.02,back);float bank=smoothstep(-.42,-.7,vW.y)*step(0.,q.y);c=mix(c,${lin('#6f5c3e')},bank);diffuseColor.rgb=c*mix(vec3(1.),mix(vec3(.74,.73,.80),vec3(1.14,1.08,.96),pool(q)),1.-.7*uNight);
      // By day the straw keeps its gold, and the near bank shows the stalks under the ears.
      if(uPlainDay>0.){
        float near=smoothstep(1.95,2.05,q.y)*(1.-bank);
        float stem=vn(vec2(q.x*26.,q.y*1.3))*.6+vn(vec2(q.x*61.+7.,q.y*2.1))*.4;
        vec3 reeds=mix(vec3(.68,.48,.46),vec3(1.32,1.01,.95),smoothstep(.15,.85,stem))*mix(1.,.74,smoothstep(2.6,4.4,q.y));
        diffuseColor.rgb*=mix(vec3(1.),mix(mix(vec3(1.),vec3(1.05,.94,.80),back),reeds,near),uPlainDay);
      }`); }));
  W.ground.renderOrder = 5; W.lay = (x, r = 1e4) => { const n = xs.length - 1, one = (zs.length - 1) * 6; let a = 0, b = n; while (a < n - 1 && xs[a + 1] < x - r) a++; while (b > a + 1 && xs[b - 1] > x + r) b--; gg.setDrawRange(a * one, (b - a) * one); }; // the stretch of ground in the picture, drawn after what stands on it
  W.ground.receiveShadow = true; W.ground.frustumCulled = false; scene.add(W.ground);

  /* ---------- wheat: one patch of stalks that travels with the camera ---------- */
  if (!today) plant(W,scene,NOISE+POOL);
  else {
  const PATCH = 78, COUNT = 90000, blade = new T.InstancedBufferGeometry(), V = PHONE ? [[-0.018, 0], [0.018, 0], [0, 0.66], [-0.058, 0.78], [0.058, 0.78], [0, 1.08]] /* one triangle from the ground to the ear, one for its tip: it is 3 points wide there */ : [[-0.012, 0], [0.012, 0], [-0.01, 0.62], [0.01, 0.62], [-0.045, 0.72], [0.045, 0.72], [-0.035, 0.88], [0.035, 0.88], [0, 1.08]];
  blade.setAttribute('position', new T.Float32BufferAttribute(V.flatMap(([x, y]) => [x, y, 0]), 3)); blade.setAttribute('normal', new T.Float32BufferAttribute(V.flatMap(() => [0, 0.8, 0.6]), 3)); blade.setIndex(PHONE ? [0, 4, 3, 3, 4, 5] : [0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5, 4, 5, 6, 6, 5, 7, 6, 7, 8]);
  // The stalks lie in cells, near and far ones apart, so that only cells inside the picture are drawn. They travel with the camera: see W.graze.
  const CELLS = PHONE ? 6 : 16 /* phones: fewer orders count more than fewer stalks */, WIDE = PATCH / CELLS, ROWS = PHONE ? [-8, -12] : [-7] /* phones: where the far land may begin (core/view/view.js: BEHIND); a row lies wholly on one side of that */, sorted = Array.from({length: CELLS * (ROWS.length + 1)}, () => []); for (let i = 0; i < COUNT; i++) { const r = rnd(i, 5), front = r < 0.13, bank = r > 0.93, x = rnd(i, 1) * PATCH, z = front ? 2.15 + rnd(i, 6) * 2.1 : bank ? CH[1] + 0.25 + rnd(i, 6) * 5 : -2.4 - rnd(i, 2) ** 1.35 * 27; sorted[Math.min(CELLS - 1, Math.floor(x / WIDE)) + ROWS.filter(r => z < r).length * CELLS].push(x, z, 0.72 + rnd(i, 3) * 0.4, rnd(i, 4) * 6.28); }
  // What stands still about a stalk: its plot, whether light falls on it, its height. Phones look it up (blades.js), computers work it out for each corner.
  const PLACE = `float gx=mod(spot.x-uCam+${PATCH / 2}.,${PATCH}.)-${PATCH / 2}.+uCam;vec2 gq=vec2(gx,spot.y);`, STILL = `float gi=inTown(gx),plot=vn(floor(vec2(gx/9.,spot.y/6.))*3.7+1.);float hh=spot.z*mix(.62,1.06,smoothstep(.2,.8,plot))*(.86+.28*vn(gq*.5));hh*=spot.y>${CH[1].toFixed(2)}?mix(.36,.72,smoothstep(${CH[1].toFixed(2)},${(CH[1] + 2).toFixed(2)},spot.y)):spot.y>0.?.40:1.;hh*=mix(1.,.0,gi*step(-13.,spot.y)*step(spot.y,0.));hh*=smoothstep(-2.3,-4.,spot.y)*.55+.45+step(0.,spot.y)*.55;hh*=mix(1.,.2+.12*step(.5,fract(spot.y*.42)),mownAt(gx)*step(-19.,spot.y)*step(spot.y,0.));`, lit = () => new T.MeshStandardMaterial({side: T.DoubleSide, roughness: 0.75, envMapIntensity: 0.55}), stalkSheet = (change = v => v) => PHONE ? bladeSheet({scene, uniforms: shared, lit: lit(), faces: [0, 0.8, 0.6], head: change(`uniform float uTime,uWind,uCam,uTownL,uTownR;${NOISE}`), body: change(`${PLACE}${STILL}hue=vec3(1.);held=hh;at=vec3(gx,hh*.7,spot.y);`)}) : null; // phones: the light on a stalk, and its height (blades.js)
  const stalks = (tag, change = v => v, blades = null) => inject(blades ? new T.MeshBasicMaterial({side: T.DoubleSide, userData: {blades: true}}) : lit(), tag, s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 spot;varying vec3 vG;varying float vT,vS,vP;uniform float uTime,uWind,uCam,uTownL,uTownR;uniform vec3 uPlayer;${NOISE}${GUST}${POOL}${blades ? 'varying vec3 vL;' + blades.vertex : ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>
      ${PLACE}${blades ? 'vec4 blade=bladeOf();float plot=vn(floor(vec2(gx/9.,spot.y/6.))*3.7+1.),hh=blade.a;vL=blade.rgb;' : STILL}hh*=1.-smoothstep(34.,39.,abs(gx-uCam));
      float c=cos(spot.w),n2=sin(spot.w)*.5,wide=1.+max(0.,-spot.y-8.)*.055;transformed=vec3(position.x*c*wide,position.y*hh,position.x*n2*wide);float g=gust(gq),bend=position.y*position.y;vS=g;vP=pool(gq);
      vec2 away=gq-uPlayer.xz;float push=(1.-smoothstep(.3,1.3,length(away)))*step(uPlayer.y,.6);
      transformed.x+=bend*hh*((g*.62-.08)*uWind*1.6+.10+(fract(spot.w*3.7)-.5)*.35+sin(uTime*2.6+spot.w*9.)*.035*uWind+push*.5*sign(away.x+.001));transformed.y-=bend*hh*g*.12;transformed.z+=bend*hh*(fract(spot.w*5.3)-.5)*.35;transformed+=vec3(gx,hh<.06?-9.:spot.y>0.?-.32:-.05,spot.y);
      vT=position.y;vG=mix(${lin('#dba84a')},${lin('#f5d98a')},.35+.65*fract(spot.w*7.1))*mix(.86,1.06,plot);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;varying float vT,vS,vP;uniform vec3 uSunCol,uSunDir;uniform float uNight,uPlainDay;').replace('#include <color_fragment>', `diffuseColor.rgb=mix(${lin('#a0651a')}*.62,vG,smoothstep(.12,.74,vT))*mix(vec3(1.),mix(vec3(.70,.69,.78),vec3(1.12,1.06,.94),vP),1.-.7*uNight);
      diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.92,.71,.66),vec3(1.38,1.17,1.10),smoothstep(.45,.95,vT)),uPlainDay);`).replace('#include <opaque_fragment>', 'outgoingLight+=diffuseColor.rgb*uSunCol*(.04+.26*vS)*(.25+.75*vP)*smoothstep(.45,1.,vT);\n#include <opaque_fragment>'); if (blades) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;').replace('outgoingLight+=', 'outgoingLight*=vL;outgoingLight+='); else s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', T.ShaderChunk.normal_fragment_begin.replace(/float faceDirection = [^;]+;/, 'float faceDirection = 1.0;')); s.vertexShader = change(s.vertexShader); if (blades) Object.assign(s.uniforms, blades.uniforms); }), rows = stalkSheet(), wheat = stalks('wheat', v => v, rows);
  W.grass = new T.Group(); scene.add(W.grass); Object.defineProperty(W.grass, 'material', {get: () => wheat, set: m => { for (const o of W.grass.children) o.material = m; }});
  sorted.forEach((spots, i) => { const g = PHONE ? bunch(blade, spots) : instances(blade, spots); const m = new T.Mesh(g, wheat); rows?.part(m, spots); m.userData = {all: spots.length / 4, x: (i % CELLS + 0.5) * WIDE, far: i >= CELLS, span3: PHONE && [ROWS[i / CELLS | 0] ?? -99, ROWS[(i / CELLS | 0) - 1] ?? 99]}; m.receiveShadow = true; m.frustumCulled = false; m.matrixAutoUpdate = false; m.layers.set(1); W.grass.add(m); });
  W.thick = k => { for (const m of W.grass.children) m.geometry.instanceCount = Math.round(m.userData.all * k); }; // k: how much of the wheat, 0 to 1
  W.graze = (x, near = 99, far = 99) => { for (const m of W.grass.children) { const d = ((m.userData.x - x + PATCH / 2) % PATCH + PATCH) % PATCH - PATCH / 2; m.visible = Math.abs(d) < (m.userData.far ? far * 1.4 : near) + WIDE / 2 + 1; } }; // the field reaches further back than level 1's meadow, so its far part is seen wider

  // The same wheat all round a middle, for the fight on the turning plain (threshing.js): the plain shows every side of itself there.
  W.roundField = middle => {
    const g = new T.Group(), swap = (v, a, b) => { if (!v.includes(a)) throw Error('wheat: ' + a); return v.replace(a, b); };
    const PIES = PHONE ? 12 : 20, RINGS = PHONE ? [45] : [] /* phones: only the pieces inside the picture, and not too many of them */, pies = Array.from({length: PIES * (RINGS.length + 1)}, () => []); for (let i = 0; i < 74000; i++) { const a = rnd(i, 21) * Math.PI * 2, r = 22.6 + rnd(i, 22) ** 1.35 * 49, x = Math.sin(a) * r, z = middle + Math.cos(a) * r; if (z > -2.5 && z < CH[1] + 0.3 || PHONE && i % (r > 38 ? 4 : 2)) continue; /* phones: half of them, each twice as wide, and half of those again where they are thinner than a point; they were a fifth of all triangles in the last fight */ pies[Math.floor(a / Math.PI / 2 * PIES) + RINGS.filter(b => r > b).length * PIES].push(x, z, 0.8 + rnd(i, 23) * 0.4, rnd(i, 24) * 6.28); }
    const round = PHONE ? stalkSheet(v => v.replace('uniform float uTime,', 'uniform float uStageX,uTime,').replace(`mod(spot.x-uCam+${PATCH / 2}.,${PATCH}.)-${PATCH / 2}.+uCam`, 'spot.x+uStageX')) : null;
    const m = stalks('wheatround', v => swap(swap(swap(v.replace('uniform float uTime,', 'uniform float uStageX,uTime,'), `mod(spot.x-uCam+${PATCH / 2}.,${PATCH}.)-${PATCH / 2}.+uCam`, 'spot.x+uStageX'), 'smoothstep(34.,39.,abs(gx-uCam))', `smoothstep(64.,72.,length(vec2(spot.x,spot.y-(${middle}.))))`), 'max(0.,-spot.y-8.)*.055', '1.7'), round);
    const wide = blade.clone(); wide.scale(2, 1, 1); pies.forEach((spots, i) => { const q = PHONE ? bunch(wide, spots) : instances(blade, spots); const o = new T.Mesh(q, m); round?.part(o, spots); o.userData = {all: spots.length / 4, angle: (i % PIES + 0.5) / PIES * Math.PI * 2}; o.receiveShadow = true; o.frustumCulled = PHONE; if (PHONE) { const B = new T.Box3(), v = new T.Vector3(); for (let k = 0; k < spots.length; k += 4) B.expandByPoint(v.set(spots[k], 0.6, spots[k + 1])); q.home = B.getBoundingSphere(new T.Sphere()); q.home.radius += 2; q.boundingSphere = q.home.clone(); } o.layers.set(1); g.add(o); });
    g.userData.turn = turn => { for (const o of g.children) { if (PHONE) o.geometry.boundingSphere.center.x = o.geometry.home.center.x + shared.uStageX.value; o.visible = Math.cos(o.userData.angle + turn) < (PHONE ? 0.8 : 0.55); } }; return g; // what lies behind the camera is not drawn
  };

  }
  /* ---------- the channel ---------- */
  const u = {uTime: shared.uTime, deep: {value: new T.Color('#0f5f68')}, shallow: {value: new T.Color('#3fa39c')}, glint: {value: new T.Color('#fff')}, fogColor: {value: new T.Color()}, sunD: shared.uSunDir, sunC: shared.uSunCol};
  W.water = new T.Mesh(new T.PlaneGeometry(1100, 1.62 * WIDER), new T.ShaderMaterial({uniforms: u, vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: `uniform float uTime;const float uTownL=0.,uTownR=0.;uniform vec3 deep,shallow,glint,fogColor,sunD,sunC;varying vec3 w;${NOISE}float hg(vec2 p){return vn(vec2(p.x*.8-uTime*.5,p.y*2.2))+.35*vn(vec2(p.x*2.3-uTime*.9,p.y*5.+uTime*.2));}
    void main(){vec2 p=w.xz;float h=hg(p),e=.06;vec2 n=vec2(hg(p+vec2(e,0.))-h,hg(p+vec2(0.,e))-h)/e*.09;vec3 v=normalize(cameraPosition-w),N=normalize(vec3(-n.x,1.,-n.y));float f=.06+.5*pow(max(0.,1.-dot(v,N)),3.);float edge=smoothstep(.9,.1,min(p.y-${(CH[0] + 0.3).toFixed(2)},${(CH[1] - 0.3).toFixed(2)}-p.y));vec3 c=mix(mix(deep,shallow,edge*.6+.3*h)*vec3(.35,1.15,1.2)*glint,fogColor*1.05,clamp(f,0.,.5));c+=sunC*pow(max(0.,dot(N,normalize(v+sunD))),160.)*3.;c+=glint*smoothstep(.93,1.,vn(p*vec2(1.6,7.)+vec2(-uTime*.8,0.)))*.35;gl_FragColor=vec4(c,1.);}`}));
  W.water.rotation.x = -Math.PI / 2; W.water.position.set(175, LAND.water + 0.02, (CH[0] + CH[1]) / 2); W.water.getRenderTarget = () => ({setSize() {}}); W.water.renderOrder = 6; // the channel mirrors nothing: no W.mirror
  scene.add(W.water); // only the title screen still shows this one: it puts its own river in its place

  // The water of the level (Arnaud, 2026-12-24: every level has a canal that mirrors), made by Astra. Road, stones, ground and wheat are on layer 1, which the mirror leaves out.
  const canal = W.canal = createLiquid(T, {preset: 'dusk', x: 175, length: 1100, farZ: MID - 0.81 * WIDER, nearZ: MID + 0.81 * WIDER, y: LAND.water + 0.02, own: false, most: [960, 640]}); canal.uniforms.style.value.x = 0.98; canal.mesh.layers.set(1); canal.mesh.renderOrder = 1; canal.mesh.visible = false; scene.add(canal.mesh); W.ground.layers.set(1);
  let drop = 1; const landed = new Map(); W.wet = (dt, x, lines = []) => { W.water.visible = false; canal.mesh.visible = true; canal.update(dt); if ((drop -= dt) < 0) { drop = 1.2 + rnd(x, 7) * 2; canal.ripple(x + (Math.random() - 0.5) * 26, 5.3 + Math.random() * 2.2, 0.2 + Math.random() * 0.25); }
    for (const [at, out, end] of lines) { if (out > 0.97 && !landed.get(at)) canal.ripple(end.x, end.z, 0.6); landed.set(at, out > 0.97); } }; // rings now and then, and where a fishing float lands

  /* ---------- the road: planks, and slabs where no arrow holds a rein ---------- */
  const chunks = [], add = (g, x, r, o = {}) => { scene.add(g); chunks.push({g, x, r, ...o}); return g; }, stones = STONES.map(([a, b]) => [X(a), X(b)]);
  const piece = (name, x, w=8, turn=0) => {
    const g=still(name,0);
    g.position.set(x,0,0);
    g.scale.x=w/8;
    g.rotation.y=turn;
    // The last few transverse boards sink into the earth at different
    // angles. Keep a private copy only at the joins.
    const joins=!today&&name==='l2-road-plank'&&Math.max(margin(x-w/2),margin(x+w/2))>-.01;
    g.traverse(m=>{
      m.castShadow=false; m.layers.set(1);
      if(!joins||!m.isMesh)return;
      m.geometry=m.geometry.clone();
      const p=m.geometry.attributes.position;
      for(let j=0;j<p.count;j++){
        const along=p.getX(j), end=margin(x+Math.cos(turn)*along*w/8);
        if(end<=-1.94)continue;
        const plank=Math.floor((along+4)*3);
        const sink=.046+.036*Math.sin(plank*7.9+x)+p.getZ(j)*.032*Math.cos(plank*4.5+x);
        p.setY(j,p.getY(j)-smooth(-1.94,-.32,end)*Math.max(.002,sink));
      }
    });
    add(g,x,40);
  };
  const fill = (name, a, b) => { const n = Math.max(1, Math.round((b - a) / 8)), w = (b - a) / n; for (let i = 0; i < n; i++) piece(name, a + (i + 0.5) * w, w, name === 'l2-road-plank' && i % 2 ? Math.PI : 0); };
  // Keep the paving pattern on either side of the planted ground.
  let from=-64;
  for(const [a,b] of [...(today?[]:crossing),[440,440]]){
    for(const [l,r] of stones){
      if(l-4<from||r+4>a)continue;
      fill('l2-road-plank',from,l-4);
      piece('l2-road-mix',l);
      fill('l2-road-stone',l+4,r-4);
      piece('l2-road-mix',r,8,Math.PI);
      from=r+4;
    }
    if(today||cover((from+a)/2)<0)fill('l2-road-plank',from,a);
    from=b;
  }
  fill('l2-road-plank',-112,-64);
  for (let x = -124; x < 440; x += 8) { const g = still('l2-channel', 0); g.position.set(x, LAND.water - 0.278, MID); g.scale.z = WIDER; g.traverse(m => { m.castShadow = false; m.layers.set(1); }); add(g, x, 44); }

  /* ---------- things to know a place by ---------- */
  const marks = W.marks = [], sails = [], mark = (name, x, z, o = {}) => { W.clearCrop?.(name,x,z); const g = still(name, 0); g.position.set(x, groundAt(x, z) - (o.sink || 0), z); g.rotation.y = o.turn || 0; g.scale.setScalar(o.s || 1); if (o.flat) g.traverse(m => { m.castShadow = false; }); scene.add(g); marks.push({g, x, r: o.r || 120, wild: o.wild}); return g; };
  if(!today){
    // Use the mill yard model in small tied groups along the near bank.
    const stacks=crossing.map(([a,b])=>{
      const x=(a+b)*.5;
      const g=many('l2-sheaf',[-.52,0,.51].map((x,i)=>({x,z:i===1?-.3:0,s:i===1?.6:.49,turn:i*2})));
      scene.add(g);
      g.position.set(x,-.16,4.35);
      return {x,g};
    });
    W.bundles=edge=>{
      for(const {x,g} of stacks){
        g.visible=edge>x&&Math.abs(shared.uCam.value-x)<30;
        if(g.visible)g.scale.y=smooth(x,x+3,edge);
      }
    };
  }
  const turning = []; const mill = (name, x, z, s, turn) => { W.clearCrop?.(name,x,z); const f = figure(name), g = f.root; for (const m of f.meshes) m.material.side = T.DoubleSide; g.position.set(x, groundAt(x, z), z); g.rotation.y = turn; g.scale.setScalar(s); g.userData.live3 = true; /* phones: its sails turn, so it is never in the picture of the far land (core/view/backdrop.js) */ scene.add(g); marks.push({g, x, r: 130}); (LEVEL.mills ||= []).push(x * 20); turning.push({f, g, v: 0.16 + rnd(x) * 0.08, at: rnd(x, 2) * 6}); };
  for (const [x, z, s, t] of [[38, -74, 0.92, 0.3], [108, -27, 0.62, 0.25], [168, -84, 1, 0.3], [250, -70, 0.9, 0.4], [-74, -84, 0.9, 0.5]]) mill('l2-mill', x, z, s, t); for (const [x, z, t] of [[91, -22, -0.4], [123, -40, 0.3], [205, -46, 0.35], [-34, -46, 0.4]]) mill('l2-mill-small', x, z, 1.1, t);
  W.turn = t => { for (const o of turning) if (o.g.visible) { o.f.J.sails.rotation.z = -(o.at + t * o.v); if (o.f.J.cap) o.f.J.cap.rotation.y = Math.sin(t * 0.07 + o.at) * 0.1; } };
  for (let i = 0; i < 17; i++) mark(i % 2 ? 'l2-bins-a' : 'l2-bins-b', -130 + i * 36 + rnd(i, 1) * 8, -112 - rnd(i, 4) * 34, {s: 0.8 + rnd(i, 3) * 0.45, turn: (rnd(i, 5) < 0.5 ? Math.PI : 0) + (rnd(i, 6) - 0.5) * 0.4, flat: true, r: 220});
  for (const [n, x, z, t] of [['tent', 64, -16, 0.35], ['tent-small', 74, -24, -0.3], ['tent-small', 81, -15, 0.2], ['tent', 146, -24, -0.3], ['tent', -58, -22, 0.4], ['tent-small', 199, -25, -0.35]]) mark('l2-' + n, x, z, {turn: t, r: 80, wild: true});
  // The mill yard: carts that bring the straw. The mown field: rows of sheaves back to the standing wheat. The grove: only trees. The floor of the boss: silos close behind it.
  for (const [n, x, z, t] of [['cart', 87, -4.6, 0.12], ['cart', 100, -9.5, -0.2], ['cart', 114, -8, 2.9], ['cart', 143.5, today?-5.2:-10.3, -0.1], ['cart', 157, -11, 0.3], ['cart', 218, -4.8, 3], ['sheaf', 90.5, -4, 1], ['sheaf', 91.6, -4.6, 2], ['sheaf', 103.6, -9, 0], ['sheaf', 104.6, -9.8, 3], ['sheaf', 117, -7.4, 1], ['sheaf', 222, -4.2, 1]]) mark('l2-' + n, x, z, {turn: t, r: 45, wild: true});
  for (let i = 0; i < 24; i++) { const row = i % 3, x = 141 + Math.floor(i / 3) * 3.1 + row * 1.2 + rnd(i, 81) * 0.7, z = -6.8 - row * 4.1 - rnd(i, 82) * 0.8; if (!today && row<2 || Math.abs(x - 157) < 3 && row === 1) continue; mark('l2-sheaf', x, z, {turn: rnd(i, 83) * 6, s: 1.15, r: 45, flat: row > 1}); }
  for (const [x, z, k] of [[216, -40, 0], [229, -46, 1], [243, -41, 0], [257, -47, 1]]) mark(k ? 'l2-bins-a' : 'l2-bins-b', x, z, {s: 0.72, r: 110, turn: (k - 0.5) * 0.3});
  mark('l2-gate', X(WORLD.max) + 4, 0); { let run = 0; for (let x = -110; x < 420; x += 4) { const n = Math.floor((x + 110) / 4) % 13; if (n > 7 || !today&&cover(x)>-2.5) continue; mark('l2-fence', x, 3.7, {r: 40, flat: true}); if (n === 0 || n === 7) mark('l2-fence-end', x + (n ? 2 : -2), 3.7, {r: 40, flat: true}); if (n === 7 && (today||cover(x+8)<-6)) { const g = mark('l2-channel-bridge', x + 8, MID, {r: 44, flat: true}); g.position.y = LAND.water + 0.175; g.scale.z = WIDER; } } }
  { const D2 = [[-46, -12], [22, -26], [52, -11], [84, -27], [126, -22], [133, -12.5], [176, -24], [186, -20], [191, -11.5], [197, -15], [203, -11], [207, -20], [211, -13], /* none behind the boss */ [-96, -14], [-120, -26]]; D2.forEach(([x, z], i) => { if(!today && (x===191||x===203))return; const g = many(i % 3 === 1 ? 'l2-tree-b' : 'l2-tree-a', [{x, y: groundAt(x, z) - 0.05, z, s: 0.95 + rnd(i, 3) * 0.35, turn: rnd(i, 4) * 6.28}], 0, {shadow: z > -30}); add(g, x, 75, {wild: z > -20}); }); }

  /* ---------- trees that can be cut ---------- */
  const D = new T.Object3D(), KIND = {oak: 'l2-tree-b', teal: 'l2-tree-b', gold: 'l2-tree-b', pink: 'l2-tree-c'}, road = {}; for (const k of ['l2-tree-b', 'l2-tree-c', 'stump']) { road[k] = many(k, [], 0, {max: 90, shadow: true, wide: true}); scene.add(road[k]); }
  const treeZ = (x, r) => (x > ARENA ? -6.2 : -3.6) - r * 2.6, big = (i, k) => (k === 'l2-tree-c' ? 1.25 : 0.72) + rnd(i, 61) * 0.18;
  let grown = {}, stood = [0, 1e4]; W.treeZ = treeZ; W.trees = (list, hidden) => { grown = {}; list.forEach((o, i) => { const k = o.cut ? 'stump' : KIND[o.kind.slice(5)] || 'l2-tree-b', inn = hidden(o.x), r = rnd(i, 60); if (o.cut && inn) return; D.position.set(X(o.x), 0, inn ? -12.6 - r * 3 : treeZ(o.x, r)); D.position.y = groundAt(D.position.x, D.position.z); D.rotation.set(0, r * 6.28, 0); D.scale.setScalar(o.cut ? 1 : big(i, k)); D.updateMatrix(); (grown[k] ||= []).push([D.position.x, D.matrix.clone()]); }); W.stand(); };
  W.stand = (x = stood[0], r = stood[1]) => { stood = [x, r]; for (const k in road) { let n = 0; for (const [at, matrix] of grown[k] || []) if (Math.abs(at - x) < r && (!W.keeps || W.keeps(at, matrix.elements[14]))) { for (const m of road[k].children) m.setMatrixAt(n, matrix); n++; } for (const m of road[k].children) { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; } } }; // only the trees in the picture
  const falling = []; W.fell = (o, i, side) => { const g = still(KIND[o.kind.slice(5)] || 'l2-tree-b', 0), r = rnd(i, 60), z = treeZ(o.x, r); g.position.set(X(o.x), groundAt(X(o.x), z), z); g.rotation.order = 'ZYX'; g.rotation.y = r * 6.28; g.scale.setScalar(big(i, KIND[o.kind.slice(5)])); scene.add(g); falling.push({g, t: 0, side}); };
  W.falls = dt => { W.turn(shared.uTime.value); for (const f of [...falling]) { f.t += dt; const k = clamp01(f.t / 1.1); f.g.rotation.z = -f.side * 1.5 * k ** 3; if (f.t > 1.9) f.g.position.y -= dt * 1.5; if (f.t > 3.6) { scene.remove(f.g); falling.splice(falling.indexOf(f), 1); } } };

  /* ---------- chaff in the light ---------- */
  if (!today) chaff(W,scene);
  else { const N = 90, p = new Float32Array(N * 3); for (let i = 0; i < N; i++) p.set([rnd(i, 1) * 50, 0.3 + rnd(i, 2) ** 1.5 * 6, -11 + rnd(i, 3) * 15], i * 3); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3));
    W.motes = new T.Points(g, new T.ShaderMaterial({transparent: true, depthWrite: false, uniforms: {uTime: shared.uTime, uCam: shared.uCam, uNight: shared.uNight, high: {value: 720}}, vertexShader: 'uniform float uTime,uCam,high;varying float a;void main(){vec3 p=position;float k=fract(p.x*7.31+p.z*3.7);p.x=mod(p.x+uTime*(.5+k*.9)-uCam+25.,50.)-25.+uCam;p.y+=sin(uTime*(.4+k*.5)+k*40.)*.35;vec4 m=modelViewMatrix*vec4(p,1.);a=.35+.65*abs(sin(uTime*(1.+k*2.)+k*30.));gl_Position=projectionMatrix*m;gl_PointSize=(.05+.06*k)*high/-m.z*1.6;}', fragmentShader: 'uniform float uNight;varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(mix(vec3(1.25,1.12,.8),vec3(.7,.85,1.2),uNight),a*smoothstep(1.,.35,d)*.85);}'})); W.motes.frustumCulled = false; W.motes.layers.set(1); scene.add(W.motes); }

  /* ---------- sun shafts: soft sheets of light that lean the way the sun shines, between the trees and mills ---------- */
  { const N = 16, g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 2, 1, 3]); g.setAttribute('at', new T.InstancedBufferAttribute(new Float32Array(Array.from({length: N}, (_, i) => [i / N * 150 + rnd(i, 71) * 7, -9 - rnd(i, 72) * 34, 1.1 + rnd(i, 73) ** 2 * 3.4, rnd(i, 74)]).flat()), 4)); g.instanceCount = N;
    W.shafts = new T.Mesh(g, new T.ShaderMaterial({transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: {uTime: shared.uTime, uCam: shared.uCam, uNight: shared.uNight, uSunDir: shared.uSunDir, uSunCol: shared.uSunCol}, vertexShader: `uniform float uTime,uCam;uniform vec3 uSunDir;attribute vec4 at;varying vec2 u;varying float k,e;void main(){float x=mod(at.x-uCam+75.,150.)-75.;e=1.-smoothstep(56.,74.,abs(x));k=at.w;u=vec2(position.x,position.y);vec2 lean=uSunDir.xy/max(.35,uSunDir.y);float h=position.y*34.;vec3 p=vec3(x+uCam+position.x*at.z*(1.+position.y*.35)+clamp(lean.x,-1.1,1.1)*h,h-.2,at.y);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `uniform float uTime,uNight;uniform vec3 uSunCol;varying vec2 u;varying float k,e;void main(){float side=1.-abs(u.x);side=side*side*(3.-2.*side)*(.75+.25*sin(u.x*9.+k*30.+uTime*.15));float a=side*smoothstep(${today ? '0.,.10' : '.06,.12'},u.y)*(1.-smoothstep(.45,1.,u.y))*(.55+.45*sin(uTime*(.13+k*.12)+k*40.))*e*(1.-uNight*.85);gl_FragColor=vec4(uSunCol*vec3(1.,.80,.50)*a*.17,1.);}`})); W.shafts.frustumCulled = false; W.shafts.layers.set(1); W.shafts.renderOrder = 3; scene.add(W.shafts); }

  /* ---------- the castle around us ---------- */
  W.far = new T.Group(); W.farMats = []; scene.add(vault.group); vault.group.userData.rear3 = true; /* it stands wholly behind the road: core/view/backdrop.js */ W.vault = vault;
  W.castle = new T.Group(); W.castle.userData = {haze: vault.haze, hazeAmount: {value: 0}, first: {value: 0}, relod() {}}; // the view still speaks of a castle: here it is the wall around us
  if (!today) W.day = distance(scene,sky,vault,W);
  W.around = (camera, n, along) => { vault.follow(camera, along); vault.haze.value.copy(n.fog).lerp(n.hemi[0], 0.12); vault.top.value.copy(sky.u.mid.value); vault.sun.value.copy(n.light); vault.sunCol.value.copy(n.sun).multiplyScalar(Math.min(1.3, n.strength * 0.27)); };
  W.update = (x, inside, near = 1, coarse = 0) => { for (const c of chunks) c.g.visible = Math.abs(c.x - x) < c.r && !(c.wild && inside(c.x)); for (const m of marks) m.g.visible = Math.abs(m.x - x) < m.r && !(m.wild && inside(m.x)); };
  return W;
}
