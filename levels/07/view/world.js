// The land of Canyon of Twins: a sandstone road beside a red river, cactus fans, cliff houses, and rows of banded mesas under a blue sky, with the castle's round wall far behind.
// Same shape as level 1's view/world.js: makeWorld() returns W with trees(), fell(), falls(), update() ... for view.js.
import {createLiquid} from '../water/canal-water.js';
import * as T from 'three';
import {X, Y, S, rnd, clamp01, smooth} from './kit.js';
import {shared, solid, FINE, PHONE} from './mat.js';
import {split} from './parts.js';
import {M, still, many, relod} from './models.js';
import {loadGlb} from './glb.js';
import {inside} from './inside.js';
import {AREA_GLSL, LOOK, weigh} from './areas.js';

// ?grass=today keeps the original scrub.
const field = new URLSearchParams(location.search).get('grass') === 'today' ? null : await import('./grass.js');
let grass = PHONE && !field?.PHONE_GRASS ? null : field;
if (grass && !await grass.loadGrass()) grass = null; // the painting is lost: the floor without its plants

const lin = h => { const c = new T.Color(h); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; }, C = LOOK;
export const LAND = {from: -138, to: 338, water: -0.72, cast: 4.9, twin: 0, twinFrom: 1e5, twinTo: 1e5};
export const NATURE = ['rock-a', 'rock-b', 'rock-c'];
const own = {still: false}, ROCK = {kinds: {'*': 'rock', 'glow*': 'ember'}, joints: false}, PLANT = {kinds: {'*': 'leafy'}, joints: false};
const SMALL = ['tree-a', 'tree-b'], FANS = ['fan-a', 'fan-b', 'fan-c'], CLIFFS = ['mesa-a', 'mesa-b', 'butte'];
// Takes the light out of the palest beds (the sand and the rock tops) and leaves all others as Astra made them.
const calmed = new Set(); export function calm(g, most = 0.42) { if (calmed.has(g)) return; calmed.add(g); const c = g.attributes.color, k = g.attributes._kj; for (let i = 0; i < c.count; i++) { if (k.getX(i) === 13) continue; const r = c.getX(i), n = c.getY(i), b = c.getZ(i), l = 0.3 * r + 0.55 * n + 0.15 * b; if (l <= most) continue; const f = (most + (l - most) * 0.25) / l; c.setXYZ(i, r * Math.min(1, f * 1.2), n * f * 0.92, b * f * 0.78); } }
export async function loadLand(onPart) {
  const lods = async (name, o) => { await loadGlb(Object.fromEntries(['', '.1'].map(n => [name + n, {url: `canyon/${name}${n}.glb`, ...o}])), '', onPart); M[name].solid[1] = M[name + '.1'].solid[0]; };
  await Promise.all([...CLIFFS.map(k => lods(k, ROCK)), lods('cave-homes', {joints: false}), ...FANS.map(k => lods(k, PLANT)), loadGlb({...Object.fromEntries(['scrub-a', 'scrub-b', 'flower'].map(k => [k, {url: `canyon/${k}.glb`, ...PLANT}])), ...Object.fromEntries(['arch', 'bank', 'spur', 'spur-tall'].map(k => [k, {url: `canyon/${k}.glb`, ...ROCK}])), 'way-in': {url: 'canyon/way-in.glb', joints: false}, hoop: {url: 'canyon/hoop.glb', joints: false, kinds: {'glow*': 'cool'}}, ...Object.fromEntries(SMALL.map(k => [k, {url: `canyon/${k}.glb`, kinds: {'canyon wood': 'bark', 'leaf*': 'leafy'}}]))}, '', onPart).then(() => { for (const k of SMALL) split(k, 'trunk', k + '-top', k + '-stump'); }), inside('canyon/vault.glb', {near: 0.5, far: 0.88}).then(h => { own.hall = h; onPart?.(); })]);
  for (const n of ['bank', 'arch', 'cave-homes', 'way-in', ...CLIFFS]) for (const g of M[n].solid) calm(g); // Arnaud: mid tones, no pale ground against a pale sky
}

/* ---------- shape of the ground: a flat road, soft mounds behind it, a low bank in front ---------- */
const wave = (x, z) => Math.sin(x * 0.17 + 1) * Math.cos(z * 0.21 + x * 0.05) + 0.5 * Math.sin(x * 0.31 + z * 0.24);
// The canal along the front of the road (Arnaud, 2026-12-24: every level has water or another liquid that mirrors): the ground makes room for it.
export const CANAL = {from: 2.38, to: 9.6, water: -0.32, bed: -1.7};
export function groundAt(x, z) { const y = land(x, z), cut = smooth(CANAL.from + 0.02, CANAL.from + 0.3, z) * (1 - smooth(CANAL.to + 0.35, CANAL.to + 0.75, z)); return y + (CANAL.bed - y) * cut; }
const land = (x, z) => { return smooth(-3.4, -9, z) * (0.5 + 0.45 * wave(x, z)) + smooth(-14, -50, z) * (0.6 + 1.2 * wave(x * 0.5, z * 0.4)) + smooth(1.75, 2.5, z) * -0.22 + smooth(2.6, 7, z) * (0.12 + 0.16 * wave(x * 1.4, z)) - smooth(9, 20, z) * 0.5; }
const GROUND = `${AREA_GLSL}float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float inTown(float x){return smoothstep(uTownL-.05,uTownL+.05,x)*(1.-smoothstep(uTownR-.05,uTownR+.05,x));}
// Shadows of slow clouds, wide and soft
float dapple(vec3 p){vec2 q=p.xz*.09;q.x-=uTime*.02;return smoothstep(.30,.52,vn(q)*.7+vn(q*2.3+5.)*.3);}
vec3 dt(float l,vec2 p){vec3 t=texture(uDetail,vec3(p,l)).rgb;return vec3(t.rg*2.-1.,t.b*2.);}
vec3 slab(vec2 p,vec2 size,float shift,out float gap){float r=floor(p.y/size.y);vec2 q=vec2(p.x/size.x+mod(r,2.)*shift,p.y/size.y);vec2 f=fract(q),id=floor(q);float e=min(min(f.x,1.-f.x)*size.x,min(f.y,1.-f.y)*size.y);gap=smoothstep(.012,.05,e+(vn(p*9.)-.5)*.02);return vec3(h21(id+3.),h21(id+9.),e);}
// Sand: rust and rose in wide bands, darker where the wind left it, paler on the ridges of small ripples
vec3 sand(vec2 p){float n=vn(p*.16)*.65+vn(p*.7+7.)*.35;vec3 c=mix(${lin(C.sand[0])},${lin(C.sand[1])},smoothstep(.2,.8,n));c=mix(c,${lin(C.sand[2])},smoothstep(.62,.95,vn(p*vec2(.11,.5)+31.))*.6);float r=sin((p.y+.35*sin(p.x*.6)+vn(p*.8)*1.2)*7.);c*=1.+.07*r*smoothstep(.35,.7,vn(p*.3+13.));return mix(c,${lin(C.sand[3])},smoothstep(-9.,-34.,p.y)*.55);}
vec3 wild(vec2 p,out vec3 g){vec2 w=p+.16*vec2(vn(p*1.3)-.5,vn(p*1.3+9.)-.5);float gap;vec3 q=slab(w,vec2(1.9,.95),.42,gap);g=dt(7.,p*.35+q.xy*5.);vec3 s=mix(mix(${lin(C.stone[0])},${lin(C.stone[1])},q.x),${lin(C.stone[3])},step(.8,q.y)*.55)*mix(.72,1.1,g.z*.5);float lay=vn(vec2(p.x*.7+q.x*9.,p.y*6.));s*=.9+.2*lay;s=mix(s,sand(p)*1.08,smoothstep(.55,.8,vn(p*.7+3.)+.2*vn(p*5.))*.75);return mix(${lin(C.stone[2])},s,gap);}
vec3 pave(vec2 p,float s,out vec3 g,out float rough){float gap;rough=.9;if(s<.5)return wild(p,g);
 if(s<1.5){vec3 q=slab(p.yx,vec2(9.,.30),.37,gap);g=dt(4.,vec2(p.y*.55+q.x*7.,p.x*.55));rough=.7;return mix(${lin('#3a231f')},mix(${lin('#8c5a3e')},${lin('#b9825a')},q.x)*g.z*.5*1.9,gap);}
 if(s<2.5){vec3 q=slab(p,vec2(1.05,.58),.5,gap);g=dt(2.,p*.5+q.xy*5.);rough=.78;return mix(${lin(C.stone[2])},mix(${lin(C.stone[0])},${lin(C.stone[1])},q.x)*g.z*1.02,gap);}
 vec3 q=slab(p,vec2(.875),0.,gap);vec2 id=floor(p/.875),f=abs(fract(p/.875)-.5)*.875;float k=mod(id.x+id.y,2.);g=dt(2.,p*.45+q.xy*3.);rough=mix(.42,.36,k);float in_=smoothstep(.02,.0,abs(f.x+f.y-.40)-.012);vec3 c=mix(mix(${lin('#e2c9a4')},${lin('#cfae86')},q.x),mix(${lin('#2f7f80')},${lin('#4d9a94')},q.y),k*.6)*mix(1.,g.z,.55);c=mix(c,${lin('#c9a970')},in_*(1.-k)*.8);return mix(${lin('#6f5238')},c,gap);}
`;

export function makeWorld(scene, sky) {
  const W = {}; scene.add(sky.mesh);
  const inject = (m, tag, f) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, shared); f(s); }; m.customProgramCacheKey = () => tag; return m; };
  // Road hoops are far enough apart for the two closest pairs to cover the
  // view. Use their actual water levels, including the drain behind a new wall.
  const left = new T.Vector4(), right = new T.Vector4();
  const cliffWindows = new T.Vector4(), facades = [];
  if (FINE) {
    shared.uCliffWindows = {value: cliffWindows};
    shared.uTwinA = {value: left};
    shared.uTwinB = {value: right};
  }
  function hoopLight(x) {
    let a = 30, b = 30;
    left.w = right.w = 0;
    for (const h of hoops) {
      if (h.boss) continue;
      const lo = X(h.lo.x), hi = X(h.hi.x), d = Math.abs((lo + hi) * .5 - x);
      if (d >= b) continue;
      if (d < a) {
        right.copy(left);
        b = a;
        a = d;
        left.set(lo, hi, Y(h.hi.y), h.full);
      } else {
        b = d;
        right.set(lo, hi, Y(h.hi.y), h.full);
      }
    }
    left.w *= 1 - smooth(21, 30, a);
    right.w *= 1 - smooth(21, 30, b);
  }
  const twins = FINE ? 'uniform vec4 uTwinA,uTwinB;\n' : '';
  /* ---------- ground ---------- */
  const xs = [], zs = []; for (let x = LAND.from; x <= LAND.to; x += 1.6) xs.push(x); for (let z = -110; z < -30; z += 7) zs.push(z); for (let z = -30; z < -12; z += 1.6) zs.push(z); for (let z = -12; z < 9; z += 0.75) zs.push(z); for (let z = 9; z <= 44; z += 4) zs.push(z); zs.push(CANAL.from, CANAL.from + 0.1, CANAL.from + 0.3, CANAL.to + 0.35, CANAL.to + 0.55, CANAL.to + 0.75, 11.5); zs.sort((a, b) => a - b);
  const gp = [], gi = []; for (const z of zs) for (const x of xs) gp.push(x, groundAt(x, z), z);
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) { /* column by column: a stretch of road is one run of the list */ const a = j * xs.length + i, b = a + xs.length; gi.push(a, b, a + 1, b, b + 1, a + 1); }
  const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(gp, 3)); gg.setIndex(gi); gg.computeVertexNormals();
  const ground = W.ground = new T.Mesh(gg, inject(new T.MeshStandardMaterial({roughness: 1, envMapIntensity: 0.55}), 'canyonground', s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nprecision highp sampler2DArray;uniform sampler2DArray uDetail;varying vec3 vW;uniform float uCanyonDay,uTime,uTownL,uTownR,uStage,uFrom,uSpread,uNight;vec3 gN;float gR;${twins}${GROUND}`).replace('#include <color_fragment>', `
      vec2 q=vW.xz;float it=inTown(q.x),mid=smoothstep(-1.95,-1.9,q.y)*(1.-smoothstep(2.4,2.45,q.y));vec3 g1=dt(10.,q*.5),g0=dt(9.,q*.3),g2;float ro;
      vec3 gc=sand(q)*mix(.72,1.12,g1.z*.5)*mix(.86,1.12,vn(q*2.3));gN=vec3(g1.xy*.5,0.);gR=.95;
      gc=mix(gc,mix(${lin(C.earth[0])},${lin(C.earth[1])},vn(q*1.1))*g0.z*.9,smoothstep(.60,.82,vn(q*.4+11.))*.55);
      vec3 rc=pave(q,it>.5?(abs(q.x)<uSpread?uStage:uFrom):0.,g2,ro);
      gc=mix(gc,gc*.6,smoothstep(.9,.0,min(abs(q.y+1.92),abs(q.y-2.42)))*.7*(1.-mid));gc=mix(gc,rc,mid);gN=mix(gN,vec3(g2.xy,0.),mid);gR=mix(gR,ro,mid);
      float curb=smoothstep(.10,.07,min(abs(q.y+1.86),abs(q.y-2.3)))*smoothstep(.006,.03,abs(fract(q.x/2.4)-.5)*2.4-.02);gc=mix(gc,${lin(C.curb)}*(1.+.4*g2.z),curb*.92);gR=mix(gR,.45,curb);
      gc*=mix(vec3(.80,.78,.90),vec3(1.06,1.03,1.),dapple(vW)*(1.-.7*uNight)+.35*uNight);
      // Cool the sunlit bricks independently of faces and paper lights.
      diffuseColor.rgb=gc*(1.-uCanyonDay*mix(vec3(.23,.25,.12),vec3(.22,.31,.16),mid));`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;').replace('#include <normal_fragment_maps>', 'normal=normalize(normal+(viewMatrix*vec4(-gN.x,0.,gN.y,0.)).xyz*.5);');
  })); ground.receiveShadow = true; ground.frustumCulled = false; ground.renderOrder = 2; scene.add(ground); // after what stands on it, before the mist
  W.lay = (x, r = 1e4) => { const n = xs.length - 1, one = (zs.length - 1) * 6; let a = 0, b = n; while (a < n - 1 && xs[a + 1] < x - r) a++; while (b > a + 1 && xs[b - 1] > x + r) b--; gg.setDrawRange(a * one, (b - a) * one); }; W.thick = W.graze = () => {}; // there is no meadow here
  // what view.js asks for and this land doesn't have
  W.grass = {geometry: {}}; W.water = {material: {uniforms: Object.fromEntries(['fogColor', 'deep', 'shallow', 'glint'].map(k => [k, {value: new T.Color()}]))}, getRenderTarget: () => ({setSize() {}})}; W.farMats = []; W.far = new T.Group();
  W.hall = own.hall; scene.add(W.hall.group); W.hall.group.userData.rear3 = true; /* the great vault stands wholly behind the road: core/view/backdrop.js */ shared.uMoss.value.set(C.overgrow);

  /* ---------- planting ---------- */
  // Lateral offsets in metres, keyed by the western edge of a 24 m strip.
  // Cluster the tall outcrops in the three rows, leaving staggered gaps
  // between them. The towers and vault keep their full height.
  const breaks = {
    near: {54: {'mesa-a': .7}, 174: {butte: -1}},
    mid: {'-42': {butte: -1}, 6: {'mesa-b': -11.5}, 54: {'mesa-b': 1},
      78: {butte: -5}, 126: {butte: 7}, 150: {'mesa-b': -6}, 174: {'mesa-a': -3}},
    far: {'-66': {'mesa-a': -6}, '-42': {'mesa-a': 8, 'mesa-b': 4.5},
      '-18': {butte: 7.5}, 6: {'mesa-a': 2.5}, 54: {'mesa-b': -3},
      78: {butte: 10}, 102: {'mesa-b': -6}, 126: {butte: 2},
      150: {'mesa-a': -11}, 174: {butte: 7}, 198: {'mesa-a': 3}}
  };
  const ridges = [];
  let daylight = 0;
  W.ridges = amount => {
    if (amount === daylight) return;
    daylight = amount;
    for (const {g, offset} of ridges) g.position.x = amount * offset;
  };
  const chunks = [], plant = (names, cx, o = {}) => { for (const [name, list] of Object.entries(names)) {
    if (PHONE && grass && o.fine) grass.clearScrub(list);
    if (!list.length) continue;
    const g = many(name, list, o.lod || 0, {shadow: o.shadow, solid: o.solid});
    if (CLIFFS.includes(name)) {
      const z = list[0].z;
      const offset = (z < -60 ? breaks.far : z < -30 ? breaks.mid : breaks.near)[cx - 12]?.[name];
      if (offset) ridges.push({g, offset});
    }
    if (o.layer) g.traverse(m => m.layers.set(o.layer));
    scene.add(g);
    chunks.push({g, x: cx, r: o.r || 90, wild: !!o.wild, fine: !!o.fine});
  } }, put = (o, name, e) => (o[name] ||= []).push(e);
  // Sandstone: thin beds of colour across every cliff, in the metres of the world, so neighbours share their layers. Dark violet at the foot.
  // Light only the caps and grazing faces near the sun's direction.
  // The vault and cliffs still occlude the actual disc.
  W.rim = {value: new T.Vector4()};
  const strata = solid({tag: 'strata', patch: s => {
    s.uniforms.uRim07 = W.rim;
    s.fragmentShader = 'uniform vec4 uRim07;\n' + twins + s.fragmentShader
      .replace('#include <opaque_fragment>', `
        if(uRim07.z>0.){
          vec2 offset07=-vViewPosition.xy/max(1.,vViewPosition.z)-uRim07.xy;
          float proximity=max(0.,1.-dot(offset07,offset07)*32.);
          float edge07=clamp(vUp+1.-abs(normal.z),0.,1.);
          outgoingLight+=edge07*(proximity*proximity*uRim07.z*vec3(.47,.27,.12)
             +uRim07.w*vec3(.15,.046,.009));
        }
        #include <opaque_fragment>`)
      .replace('#include <roughnessmap_fragment>', `{vec3 w=vWP;float bed=w.y+.16*sin(w.x*.31)+.12*sin(w.z*.43)+.5*cn(w*.35);float b=cn(vec3(w.x*.05,bed*1.1,w.z*.05))-.5,t=cn(vec3(w.x*.16,bed*5.5,w.z*.16))-.5;diffuseColor.rgb*=clamp(1.+.55*b+.5*t,.45,1.5);diffuseColor.rgb*=mix(vec3(.62,.50,.74),vec3(1.),smoothstep(-1.,3.2,w.y+1.2*cn(w*.6)));}\n#include <roughnessmap_fragment>`); }}); W.rock = strata;
  const plantMat = new T.MeshStandardMaterial({vertexColors: true, side: T.DoubleSide, roughness: 0.62, envMapIntensity: 0.5}); inject(plantMat, 'cactus', s => { // stiff in the wind, lets a little light through, varies in colour from plant to plant
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime,uWind;varying float vTone,vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{vec3 w0=instanceMatrix[3].xyz;vTone=fract(sin(dot(w0.xz,vec2(12.98,78.23)))*4375.5);vUp=position.y;float h=clamp(position.y*.5,0.,1.);transformed.xz+=vec2(.03,.02)*h*h*uWind*(sin(uTime*1.3+w0.x*.7+position.x*2.)+.4*sin(uTime*2.9+position.z*4.+w0.x));}');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vTone,vUp;uniform vec3 uSunDir,uSunCol;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=mix(vec3(.88,.95,1.06),vec3(1.12,1.08,.94),vTone)*mix(.62,1.06,smoothstep(.0,.5,vUp));')
      .replace('#include <opaque_fragment>', '{vec3 sv=normalize((viewMatrix*vec4(uSunDir,0.)).xyz);float back=pow(clamp(dot(normalize(vViewPosition),-sv),0.,1.),2.);outgoingLight+=diffuseColor.rgb*uSunCol*(.05+.4*back);}\n#include <opaque_fragment>');
    if (FINE) s.fragmentShader = 'uniform float uFine,uBlood;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `
      if(uFine>0.){
        float top=smoothstep(.03,.94,normal.y);
        vec3 desert=outgoingLight*mix(vec3(.61,.7,.82),vec3(.98,1.17,1.13),top);
        desert+=diffuseColor.rgb*(.18+.82*top)*mix(vec3(.15,.43,.45),vec3(.62,.27,.11),uBlood);
        if(uBlood>0.){
          // Green pads, including the little fans at the bank. Leave the red
          // buds alone and warm only the curved, upward-facing edges.
          float pad=smoothstep(.0,.04,diffuseColor.g-diffuseColor.r);
          float edge=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
          vec3 bronze=desert*vec3(.79,1.21,.48)+diffuseColor.g*vec3(.014,.092,.03);
          bronze+=vec3(.085,.012,.002)*top*edge*edge;
          desert=mix(desert,bronze,pad*uBlood/.72);
        }
        outgoingLight=mix(outgoingLight,desert,uFine);
      }
      #include <opaque_fragment>`);
  });
  for (let cx = LAND.from; cx < LAND.to; cx += 24) { // three rows of mesas. In the narrow parts of the canyon (NARROWS) the first one closes, elsewhere you see far
    const near = {}, mid = {}, far = {}, nest = weigh('nest', cx + 12), deep = weigh('deep', cx + 12);
    for (let i = 0; i < 2; i++) { if (rnd(i, cx + 40) > 0.34 + deep * 0.5 - nest * 0.3) continue; const x = cx + (i + 0.25 + rnd(i, cx) * 0.5) * 12, s = 0.55 + rnd(i, cx + 2) * 0.28 + deep * 0.12; put(near, CLIFFS[Math.floor(rnd(i, cx + 4) * 3)], {x, z: -15.5 - s * 5 - rnd(i, cx + 1) * 3, y: -0.4, s, tall: 0.95 + rnd(i, cx + 5) * 0.35, turn: rnd(i, cx + 3) * 6.28}); }
    for (let i = 0; i < 2; i++) { if (rnd(i, cx + 41) < 0.22) continue; const x = cx + (i + 0.1 + rnd(i, cx + 10) * 0.8) * 12; put(mid, CLIFFS[Math.floor(rnd(i, cx + 14) * 3)], {x, z: -36 - rnd(i, cx + 11) * 9, y: -1, s: 0.85 + rnd(i, cx + 12) * 0.5, tall: 0.85 + rnd(i, cx + 15) * 0.55, turn: rnd(i, cx + 13) * 6.28}); }
    for (let i = 0; i < 2; i++) put(far, CLIFFS[Math.floor(rnd(i, cx + 24) * 3)], {x: cx + (i + rnd(i, cx + 20)) * 12, z: -66 - rnd(i, cx + 21) * 26, y: -1, s: 1.15 + rnd(i, cx + 22) * 0.8, tall: 0.8 + rnd(i, cx + 25) * 0.6, turn: rnd(i, cx + 23) * 6.28});
    plant(near, cx + 12, {shadow: true, r: 60, wild: false, solid: strata}); plant(mid, cx + 12, {lod: 1, r: 80, solid: strata}); plant(far, cx + 12, {lod: 1, r: 120, solid: strata});
  }
  for (let cx = LAND.from; cx < LAND.to; cx += 12) { // cactus fans in small families with calm sand between them, dry scrub at their feet
    const back = {}, low = {}, bank = {}, stars = {}, nest = weigh('nest', cx + 6), family = (o, x0, z0, s, k) => { for (let i = 0; i < 3; i++) { const x = x0 + [0, 0.92, -0.74][i] * s, z = z0 + [0, 0.25, 0.34][i]; put(o, FANS[Math.floor(rnd(i, k) * 3)], {x, z, y: groundAt(x, z) - 0.05, s: s * [1, 0.5, 0.36][i] * (0.85 + rnd(i, k + 1) * 0.3), turn: rnd(i, k + 2) * 6.28}); } }, tufts = (o, n, x0, z0, wx, wz, s, k) => { for (let i = 0; i < n; i++) { const a = rnd(i, k) * 6.28, r = Math.sqrt(rnd(i, k + 1)), x = x0 + Math.cos(a) * r * wx, z = z0 + Math.sin(a) * r * wz; put(o, i % 5 === 4 ? 'flower' : i % 3 ? 'scrub-a' : 'scrub-b', {x, z, y: groundAt(x, z) - 0.03, s: s * (0.6 + rnd(i, k + 2) * 0.7), turn: rnd(i, k + 3) * 6.28}); } };
    if (rnd(1, cx + 60) < 0.7 - nest * 0.4) family(back, cx + rnd(2, cx + 60) * 12, -5 - rnd(3, cx + 60) * 3, 0.62 + rnd(4, cx + 60) * 0.3, cx * 11); if (rnd(5, cx + 60) < 0.6) family(back, cx + rnd(6, cx + 60) * 12, -9.5 - rnd(7, cx + 60) * 3, 0.9 + rnd(8, cx + 60) * 0.35, cx * 11 + 40);
    for (let i = 0; i < 2; i++) tufts(stars, 5, cx + (i + rnd(i, cx + 54)) * 6, -3.6 - rnd(i, cx + 55) * 3, 1.9, 0.7, 0.8, cx * 5 + i * 13);
    tufts(low, 6, cx + rnd(3, cx + 56) * 12, 11.0 + rnd(4, cx + 56) * 0.5, 2.4, 0.4, 0.75, cx * 7); if (rnd(6, cx + 56) < 0.45) { const x = cx + rnd(7, cx + 56) * 12; put(bank, FANS[Math.floor(rnd(8, cx) * 3)], {x, z: 13.6, y: groundAt(x, 13.6) - 0.1, s: 0.42, turn: rnd(9, cx) * 6.28}); }
    plant(back, cx + 6, {r: 46, wild: true, shadow: true, solid: plantMat}); plant(stars, cx + 6, {r: 34, fine: true, wild: true, solid: plantMat}); plant(low, cx + 6, {r: 32, fine: true, solid: plantMat, layer: 1}); plant(bank, cx + 6, {r: 38, lod: 1, solid: plantMat, layer: 1});
  }
  /* ---------- the red river (Astra): sandstone banks and springs. All of it on layer 1: the mirror leaves it out ---------- */
  const canal = W.canal = createLiquid(T, {preset: 'silver', x: (LAND.from + LAND.to) / 2, length: LAND.to - LAND.from, farZ: CANAL.from, nearZ: CANAL.to, y: CANAL.water, own: false, most: [960, 640]}); canal.uniforms.style.value.x = 0.94; canal.mesh.renderOrder = 1; canal.mesh.layers.set(1); scene.add(canal.mesh); ground.layers.set(1);
  for (let cx = LAND.from; cx < LAND.to; cx += 24) {
    const banks = {}; for (let i = 0; i < 3; i++) put(banks, 'bank', {x: cx + i * 8 + 4, y: 0, z: 0});
    plant(banks, cx + 12, {r: 44, layer: 1, solid: strata});
  }
  // Rings on the water: every now and then one where something small falls in, and where the rules say so.
  let drop = 1; W.wet = (dt, x) => { canal.update(dt); if ((drop -= dt) < 0) { drop = 0.8 + Math.random() * 1.6; canal.ripple(x + (Math.random() - 0.5) * 24, 3.4 + Math.random() * 5, 0.25 + Math.random() * 0.3); } };
  /* ---------- landmarks: houses in the cliffs, a great arch, and the cliffs that close both ends of the road ---------- */
  const marks = W.marks = [], mark = (name, x, z, o = {}) => {
    const g = still(name, 0, {solid: o.solid});
    g.position.set(x, groundAt(x, z) - (o.sink || 0), z);
    g.rotation.y = o.turn || 0;
    g.scale.setScalar(o.s || 1);
    scene.add(g);
    marks.push({g, x, wild: !!o.wild});
    return g;
  };
  for (const [x, z, s, t] of [[-14, -17, 0.8, 0.2], [58, -17.5, 0.85, -0.3], [112, -17, 0.8, 0.35], [166, -18, 0.9, 0], [212, -17, 0.8, -0.3], [246, -21, 1, 0.2], [284, -21, 1.05, -0.1]]) {
    mark('cave-homes', x, z, {s, turn: t, sink: 0.4});
    facades.push([x + 3*s*Math.sin(t), z + 3*s*Math.cos(t)]);
  }
  for (const [x, z, s, t] of [[137, -21, 0.9, 0.2], [190, -21, 0.9, 0.1], [264, -24, 1, -0.15]]) mark('arch', x, z, {s, turn: t, sink: 0.5, solid: strata});
  for (const [x, z, t, s] of [[-69.2, -8, 1.2, 0.8], [-75.2, 9, 1.7, 0.7], [-67.2, -22, 0.4, 1]]) mark('mesa-a', x, z, {turn: t, s, sink: 0.5, solid: strata}); mark('way-in', -54, 0); // the gate of the floor below, where Sella came in
  for (const [x, z, t, s] of [[319, -9, -1.3, 0.75], [321, 7, -1.6, 0.7], [315, -26, -0.6, 1.1]]) mark('mesa-b', x, z, {turn: t, s, sink: 0.5, solid: strata});

  /* ---------- trees that can be cut stand along the road. Inside the town they move behind its wall ---------- */
  const D = new T.Object3D(), kindOf = o => SMALL[/teal|pink/.test(o.kind) ? 1 : 0], road = {}; for (const k of SMALL.flatMap(k => [k, k + '-stump'])) { road[k] = many(k, [], 0, {max: 90, shadow: true, wide: true}); scene.add(road[k]); }
  const sizeOf = i => 0.9 + rnd(i, 61) * 0.22, treeZ = (x, r) => (x > ARENA ? -6.2 : -3.3) - r * 2.6;
  let grown = {}, stood = [0, 1e4]; W.trees = (list, hidden) => { grown = {}; list.forEach((o, i) => { const k = kindOf(o) + (o.cut ? '-stump' : ''), inn = hidden(o.x), r = rnd(i, 60); if (o.cut && inn) return; D.position.set(X(o.x), 0, inn ? -12.6 - r * 3 : treeZ(o.x, r)); D.position.y = groundAt(D.position.x, D.position.z) - 0.08; D.rotation.set(0, r * 6.28, 0); D.scale.setScalar(sizeOf(i)); D.updateMatrix(); (grown[k] ||= []).push([D.position.x, D.matrix.clone()]); }); W.stand(); };
  W.stand = (x = stood[0], r = stood[1]) => { stood = [x, r]; for (const k in road) { let n = 0; for (const [at, matrix] of grown[k] || []) if (Math.abs(at - x) < r) { for (const m of road[k].children) m.setMatrixAt(n, matrix); n++; } for (const m of road[k].children) { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; } } }; // only the trees in the picture
  grass?.plant(W, scene, groundAt, treeZ, xs, zs);
  // A cut tree tips over the edge of its stump and slides off it at the end (numbers from Astra), lies there and sinks.
  const falling = [], EDGE = [0.31, 0.68, 0.49]; W.fell = (o, i, side) => { const k = kindOf(o) + '-top', g = new T.Group(), m = still(k), r = rnd(i, 60), z = treeZ(o.x, r), s = sizeOf(i); m.rotation.y = r * 6.28; g.add(m); g.position.set(X(o.x), groundAt(X(o.x), z) - 0.08 + M[k].pivot[1] * s, z); g.scale.setScalar(s); scene.add(g); falling.push({g, t: 0, side, s, x: g.position.x, y: g.position.y}); };
  W.falls = dt => { for (const f of [...falling]) { f.t += dt; const k = clamp01(f.t / 1.1), hop = f.t > 1.1 ? 0.06 * Math.exp(-(f.t - 1.1) * 5) * Math.abs(Math.sin((f.t - 1.1) * 13)) : 0; const a = 1.571 * k ** 3 - hop, L = smooth(1.22, 1.571, a); f.g.rotation.z = -f.side * a; f.g.position.x = f.x + f.side * f.s * (EDGE[0] * (1 - Math.cos(a)) + EDGE[1] * L); f.g.position.y = f.y + f.s * (EDGE[0] * Math.sin(a) - EDGE[2] * L) - Math.max(0, f.t - 2.4) * 1.5; if (f.t > 4.4) { scene.remove(f.g); falling.splice(falling.indexOf(f), 1); } } };

  /* ---------- the air: clear, with a few shafts of late light and golden dust ---------- */
  const NOISE = 'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}';
  const SHAFTS = 3, shaftU = {uTime: shared.uTime, c: {value: new T.Color(C.shaft)}, a: {value: 1}}, shaftMat = new T.ShaderMaterial({transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, uniforms: shaftU, vertexShader: 'varying vec2 u;varying float k;void main(){u=uv;k=modelMatrix[3].x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float uTime,a;uniform vec3 c;varying vec2 u;varying float k;${NOISE}void main(){float e=smoothstep(0.,.4,u.x)*smoothstep(1.,.6,u.x);float rib=.6+.4*n(vec2(u.x*7.+k,uTime*.12));gl_FragColor=vec4(c,e*rib*smoothstep(0.,.3,u.y)*smoothstep(1.,.75,u.y)*(.8+.2*sin(uTime*.31+k))*a);}`});
  const shafts = []; for (let i = 0; i < SHAFTS * 2; i++) { const w = 0.5 + rnd(i, 200) ** 2 * 3.4, m = new T.Mesh(new T.PlaneGeometry(w, 24), shaftMat); m.userData = {at: (i + rnd(i, 201) * 0.8) * (64 / SHAFTS / 2), z: -4.4 - rnd(i, 202) * 14, high: 7.2, lean: (rnd(i, 203) - 0.5) * 0.12}; m.renderOrder = 4; m.layers.set(1); m.frustumCulled = false; scene.add(m); shafts.push(m); }
  // light: direction of the sun, how strong it is by day (0 to 1), colour of the mist
  W.air = (x, dir, day, fog) => { const lean = Math.max(-0.95, Math.min(0.95, Math.atan2(dir.x, dir.y) * 0.8)); if (FINE && shared.uFine.value) hoopLight(x);
    shaftU.a.value = (0.02 + 0.07 * day) * (1 - (.72 * smooth(.5, .9, shared.uNight.value) - .25) * shared.uFine.value); for (const m of shafts) { const u = m.userData, k = Math.round((x - u.at) / 64); m.position.set(u.at + k * 64, u.high, u.z); m.rotation.z = -lean + u.lean; } };
  { const N = 130, p = new Float32Array(N * 3); for (let i = 0; i < N; i++) p.set([rnd(i, 1) * 50, 0.3 + rnd(i, 2) * 8, -12 + rnd(i, 3) * 15], i * 3); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3));
    W.motes = new T.Points(g, new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: {uTime: shared.uTime, uCam: shared.uCam, uNight: shared.uNight, high: {value: 720}, c: shaftU.c}, vertexShader: 'uniform float uTime,uCam,uNight,high;varying float a;void main(){vec3 p=position;float k=p.x*7.3;p.x=mod(p.x+uTime*.16+sin(uTime*.3+k)*.5-uCam+25.,50.)-25.+uCam;p.y=mod(p.y-uTime*.06,8.)+sin(uTime*.4+k)*.25;vec4 m=modelViewMatrix*vec4(p,1.);a=(.35+.65*smoothstep(.0,.9,sin(uTime*.9+k*3.)*.5+.5))*(1.-smoothstep(20.,25.,abs(p.x-uCam)));gl_Position=projectionMatrix*m;gl_PointSize=mix(.05,.08,uNight)*(.6+.8*fract(k))*high/-m.z*1.6;}', fragmentShader: 'uniform vec3 c;uniform float uNight;varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(mix(c,vec3(.5,.9,1.4),uNight)*smoothstep(1.,.0,d)*a*.8,1.);}'})); W.motes.frustumCulled = false; W.motes.layers.set(1); scene.add(W.motes); }

  W.castle = new T.Group(); W.castle.userData = {haze: {value: new T.Color()}, hazeAmount: {value: 0}, first: {value: 0}, relod() {}}; // no floating castle: we are inside it
  W.update = (x, hidden, near = 1, coarse = 0, behind = 0) => {
    if (FINE) {
      cliffWindows.setScalar(1e4);
      let i = 0;
      for (const [cx, cz] of facades) if (Math.abs(x - cx) < 33) {
        cliffWindows.setComponent(i, cx).setComponent(i + 2, cz);
        i++;
      }
    }
    for (const c of chunks) { const d = Math.abs(c.x - x); c.g.visible = d < (c.fine ? c.r * near * (1 + behind * 0.5) : c.r) && !(c.wild && hidden(c.x)); }
    for (const m of marks) { const d = Math.abs(m.x - x); m.g.visible = d < 90 && !(m.wild && hidden(m.x)); relod(m.g, (d < 40 ? 0 : 1) + coarse); }
  };
  return W;
}
