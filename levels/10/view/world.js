// The land of The Library of Silk: a road of red lacquer through a hall of books, side halls that open behind it, blue light from round panes, warm silk lamps, and a canal of violet ink that mirrors all of it.
// makeWorld() returns W with trees(), fell(), falls(), update() ... for core/view/view.js, like the garden's world.
import {daySunColor} from './sky.js';
import {createLiquid} from '../water/canal-water.js';
import * as T from 'three';
import {X, S, rnd, lerp, clamp01, smooth, Build, cut, box, cyl, ball} from './kit.js';
import {FINE, PHONE, shared, solid, KINDS} from './mat.js';
import {split} from './parts.js';
import {M, still, many, figure, relod} from './models.js';
import {loadGlb} from './glb.js';
import {AREA_GLSL, LOOK as C} from './areas.js';

const lin = h => { const c = new T.Color(h); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; };
export const LAND = {from: -140, to: 340, water: -0.32, twin: 0}; // nobody fishes here (LEVEL.dry)
export const NATURE = [];
// What the materials of Astra's library are made of; names that start with "glow" shine.
export const SURFACES = {'glow*': 'ember', 'rosewood*': 'wood', 'ash*': 'wood', 'ebony*': 'wood', 'antique*': 'brass', 'ormolu*': 'brass', 'spine*': 'cloth', 'vellum*': 'plaster', 'lacquer*': 'enamel', 'satin*': 'cloth', 'warp*': 'cloth', 'brocade*': 'cloth', 'mulberry*': 'cloth', 'dye*': 'cloth', 'leaf*': 'leafy', 'paper*': 'plaster'};
const lib = (name, o = {}) => ({url: `silk/${name}.glb`, joints: false, kinds: SURFACES, exact: name === 'page' || undefined /* waves in the wind */, loose: name === 'ceiling' ? 0.08 : 0 /* far above everybody */, ...o}), SMALL = ['small-a', 'small-b'];
export async function loadLand(onPart) {
  await loadGlb({...Object.fromEntries(['gallery', 'gallery-far', 'ceiling', 'page', 'rent-a', 'rent-b', 'rent-c', 'vine', 'desks', 'stair', 'lamp-table', 'way-in', 'bank', 'bank-near'].map(n => [n, lib(n)])), lamp: lib('lamp', {size: 1.12}), wheel: lib('wheel', {joints: true}), ...Object.fromEntries([60, 45, 35].map((w, i) => [`ledge-${i}`, lib(`shelf-${w}`)])), /* hanging shelves to stand on (rules: RUINS) */ 'small-a': lib('small-a', {joints: true}), 'small-b': lib('small-b', {joints: true}), feather: lib('feather')}, '', onPart);
  for (const k of SMALL) split(k, 'trunk', k + '-top', k + '-stump'); 
}
const keep = (name, b) => { const g = b.done(), n = b.glow.length, kj = new Float32Array(n * 2); b.glow.forEach((k, i) => { kj[i * 2] = k; }); g.setAttribute('_kj', new T.BufferAttribute(kj, 2)); g.deleteAttribute('glow'); g.computeBoundingSphere(); M[name] = {name, solid: [g], leaf: [], glass: [], joints: []}; }, K = name => ({g: KINDS.findIndex(k => k[0] === name), lo: 1});
/* ---------- shape of the ground: flat boards, and the trough of the canal ---------- */
export const SPOUTS = [];
export const CANAL = {from: 2.38, to: 9.6, water: -0.32, bed: -1.7};
export function groundAt(x, z) { const cut = smooth(CANAL.from + 0.02, CANAL.from + 0.1, z) * (1 - smooth(CANAL.to + 0.05, CANAL.to + 0.2, z)); return CANAL.bed * cut; }
const GROUND = `uniform vec4 uGateLamps;${AREA_GLSL}float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float inTown(float x){return smoothstep(uTownL-.05,uTownL+.05,x)*(1.-smoothstep(uTownR-.05,uTownR+.05,x));}
vec3 dt(float l,vec2 p){vec3 t=texture(uDetail,vec3(p,l)).rgb;return vec3(t.rg*2.-1.,t.b*2.);}
vec3 slab(vec2 p,vec2 size,float shift,out float gap){float r=floor(p.y/size.y);vec2 q=vec2(p.x/size.x+mod(r,2.)*shift,p.y/size.y);vec2 f=fract(q),id=floor(q);float e=min(min(f.x,1.-f.x)*size.x,min(f.y,1.-f.y)*size.y);gap=smoothstep(.004,.022,e);return vec3(h21(id+3.),h21(id+9.),e);}
float gem(vec2 p,float step_,float size){p.x=(fract(p.x/step_)-.5)*step_;return smoothstep(size,size-.018,abs(p.x)*.72+abs(p.y));}
float band(float v,float at,float w){return smoothstep(w,w-.012,abs(v-at));}
// The road: long boards of red lacquer, a gold line and gold diamonds along both edges. A town that grows lays a silk runner on it and inlays more gold.
vec3 road(vec2 p,float s,out vec3 g,out float ro,out float gold){float gap;vec3 q=slab(p,vec2(3.1,.43),.37,gap);g=dt(4.,vec2(p.x*.42+q.x*7.,p.y*.8));vec3 c=mix(${lin('#6d1328')},${lin('#a3233c')},q.x*.75+.25*g.z*.5)*mix(.86,1.1,g.z*.5);c=mix(${lin('#2c0814')},c,gap);ro=.34+.12*q.y;
 gold=max(gem(p-vec2(0.,-1.42),.86,.13),gem(p-vec2(.43,1.93),.86,.12));gold=max(gold,max(band(p.y,-1.7,.022),band(p.y,2.2,.022)));
 if(s>.5){float in_=smoothstep(1.12,1.10,abs(p.y-.2));vec3 r=mix(${lin('#3a1d58')},${lin('#4c2a72')},smoothstep(.35,.65,vn(p*vec2(5.,60.))));float hem=band(abs(p.y-.2),1.0,.03);vec2 d=vec2(p.x,p.y-.2);float lat=s>1.5?gem(d,1.72,.34)-gem(d,1.72,.27):0.;if(s>2.5)lat=max(lat,gem(d-vec2(.86,0.),1.72,.16));r=mix(r,${lin('#a03352')},gem(d,1.72,.27)*step(1.5,s)*.8);c=mix(c,r,in_);ro=mix(ro,.8,in_);g=mix(g,vec3(0.,0.,1.),in_);gold=max(gold*(1.-in_),in_*max(hem,lat));}
 return c;}
// The reading room beside it: dark boards laid in a zigzag.
vec3 room(vec2 p,out vec3 g,out float ro){float k=floor(p.x/1.1),w=mod(k,2.)<.5?1.:-1.;vec2 q=vec2(p.x-k*1.1,p.y+w*(p.x-k*1.1));float gap;vec3 b=slab(q.yx,vec2(.32,1.1),0.,gap);float f=fract(p.x/1.1);gap=min(gap,smoothstep(.0,.02,min(f,1.-f)));g=dt(4.,vec2(q.x*.5+b.x*5.,q.y*.9));ro=.5;return mix(${lin('#1c0d1c')},mix(${lin('#4a2638')},${lin('#6b3a48')},b.x)*mix(.8,1.15,g.z*.5),gap);}
// Pools of light under the round panes of the roof
float pool(vec3 p){
  vec2 q=p.xz-p.y*vec2(1.1,.38);
  q.x=mix(q.x/16.+.12, (p.x-5.-uPane.x*(p.y-uPane.y))/16.+.5,uPane.z);
  q.x=(fract(q.x)-.5)*16.;
  return smoothstep(1.,.35,length(q/vec2(4.6,5.2)-vec2(0.,-.35)));}
`;

// Sweep the section of each moulding up both jambs and around the arch.
// Origin at spring height, glass at z=0. All the joinery and leadwork
// share the gallery's solid material and a single vertex buffer.
function makeCasement() {
  const b = new Build(), wood = K('wood'), stone = K('plaster');
  const foot = -2.37, segments = 44;
  function sweep(profile) {
    const hoop = (r, z) => {
      const row = [[r, foot, z]];
      for (let i = 0; i <= segments; i++) {
        const a = i * Math.PI / segments;
        row.push([r * Math.cos(a), .91 * r * Math.sin(a), z]);
      }
      row.push([-r, foot, z]);
      return row;
    };
    let prev;
    for (const [radius, depth, colour] of profile) {
      const edge = hoop(radius, depth);
      if (prev) {
        const vertices = [];
        for (let i = 1; i < edge.length; i++) {
          vertices.push(...prev[i-1], ...edge[i-1], ...edge[i], ...prev[i-1], ...edge[i], ...prev[i]);
        }
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
        g.computeVertexNormals();
        b.add(g, colour, 0, 0, 0, 1, wood);
      }
      prev = edge;
    }
  }
  // Splayed reveal, a bead in the light, a hollow and the broad fascia.
  sweep([[2.16,-.02], [2.18,.08,'#442034'], [2.27,.39,'#754052'],
    [2.29,.43,'#e1ad75'], [2.33,.435,'#aa6860'], [2.36,.40,'#452136'],
    [2.40,.43,'#663041'], [2.45,.52,'#854958'], [2.57,.52,'#5d293d'],
    [2.60,.55,'#ac6663'], [2.65,.55,'#65364c'], [2.69,.49,'#39192e'],
    [2.69,-.04,'#34172d']]);
  const ledge = (x,y,w,h,d,c,mat=wood) =>
    b.add(cut(w,h,d,Math.min(.025,h*.23)), c, x,y,d/2-.025, 1,mat);
  for (const side of [-1,1]) {
    const x = side*2.47;
    ledge(x,-.205,.46,.085,.59,'#824554');
    ledge(x,-.125,.53,.095,.64,'#58293c');
    ledge(x,-.02,.61,.135,.71,'#d7a47d',stone);
    ledge(x,.068,.65,.045,.74,'#f3d4a9',stone);
    ledge(x,-2.27,.51,.23,.62,'#693649');
    ledge(x,-2.17,.54,.055,.65,'#aa705b');
  }
  ledge(0,-2.55,5.43,.16,.53,'#432337');
  ledge(0,-2.48,5.56,.09,.69,'#936052');
  ledge(0,-2.39,5.66,.105,.79,'#e5bf9d',stone);
  // Wedge cut wider at the crown, with a projecting cap.
  const wedge = b.pos.length;
  b.add(box(),'#b38363',0,2.24,.36,[.29,.58,.72],stone);
  for (let i=wedge; i<b.pos.length; i+=3) b.pos[i]*=1.+1.06*(b.pos[i+1]-2.24);
  ledge(0,2.52,.407,.082,.78,'#e3b78e',stone);
  ledge(0,2.035,.249,.075,.76,'#6c3640');
  // Concentric lights and five spokes between the arches.
  const lead = '#332035';
  for (const r of [1.01,1.66]) sweep([[r-.033,.025],[r-.033,.088,lead],
    [r+.019,.088,lead],[r+.033,.068,'#815560'],[r+.033,.025,lead]]);
  for (let i=0; i<=6; i++) {
    const a=i*Math.PI/6;
    b.push(0,0,0,0,[1,.91,1]);
    b.add(box(),lead,1.595*Math.cos(a),1.595*Math.sin(a),.052,[1.17,.061,.052],{...wood,rz:a});
    b.pop();
  }
  keep('casement',b);
}

export function makeWorld(scene, sky) {
  const W = {}; scene.add(sky.mesh);
  // Slope, height of the opening, normal cycle and direct daylight.
  // Night, blue light beyond the town, blood moon and light in the stacks.
  shared.uGateLamps = {value: new T.Vector4()};
  shared.uHall = {value: new T.Vector4()};
  shared.uSetting = {value: new T.Vector2()};
  shared.uGlassSun = {value: new T.Vector3()};
  shared.uPane = {value: new T.Vector4(.31, 7.4, 0, 0)};
  const inject = (m, tag, f) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, shared); f(s); }; m.customProgramCacheKey = () => tag; return m; };
  /* ---------- ground ---------- */
  const xs = [], zs = [-60, -44, -30, -22, -15, -11, -8, -5.5, -3.5, -2, 0, 1.4, 10.4, 14, 24, 44, CANAL.from, CANAL.from + 0.05, CANAL.from + 0.1, CANAL.to + 0.05, CANAL.to + 0.12, CANAL.to + 0.2].sort((a, b) => a - b); for (let x = LAND.from; x <= LAND.to; x += 4) xs.push(x);
  const gp = [], gi = []; for (const z of zs) for (const x of xs) gp.push(x, groundAt(x, z), z);
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) { /* column by column: a stretch of road is one run of the list */ const a = j * xs.length + i, b = a + xs.length; gi.push(a, b, a + 1, b, b + 1, a + 1); }
  const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(gp, 3)); gg.setIndex(gi); gg.setAttribute('normal', new T.Float32BufferAttribute(new Float32Array(gp.length).map((_, i) => i % 3 === 1 ? 1 : 0), 3));
  const ground = W.ground = new T.Mesh(gg, inject(new T.MeshStandardMaterial({roughness: 1, envMapIntensity: 0.75}), 'libraryground', s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nprecision highp sampler2DArray;uniform sampler2DArray uDetail;varying vec3 vW;uniform float uTime,uTownL,uTownR,uStage,uFrom,uSpread,uNight;vec3 gN;float gR,gGold;${GROUND}`).replace('#include <color_fragment>', `
      vec2 q=vW.xz;float it=inTown(q.x),mid=step(-1.88,q.y)*step(q.y,2.4);vec3 g0,g1;float r0,r1;
      vec3 c0=room(q,g0,r0),c1=road(q,it>.5?(abs(q.x)<uSpread?uStage:uFrom):0.,g1,r1,gGold);gGold*=mid;
      vec3 gc=mix(c0,c1,mid);gN=mix(g0,g1,mid);gR=mix(r0,r1,mid);
      float sill=smoothstep(.10,.08,abs(q.y+1.95));gc=mix(gc,${lin('#2a1220')},sill);gc=mix(gc,${lin('#e0a552')},gGold);gR=mix(gR,.3,gGold);
      gc*=mix(.62,1.,smoothstep(-13.,-3.,q.y))*mix(vec3(.80,.80,.95),vec3(1.22,1.2,1.24),pool(vW)*(1.-.5*uNight));gc*=1.-.55*smoothstep(.12,.0,abs(q.y+1.86))*(1.-sill);
      // Dyed lacquer absorbs red light below the travel gate. Keep the
      // brass diamonds and the dark lines between boards distinct.
      vec2 fall=1.-smoothstep(vec2(.4),vec2(3.2),abs(q.x-uGateLamps.xy));
      float wash=dot(fall,uGateLamps.zw)*mid;
      gc.r*=1.-.76*wash*(1.-gGold)*smoothstep(.08,.26,gc.r);
      diffuseColor.rgb=gc;`).replace('#include <opaque_fragment>', `
      // Attenuate just the pool, leaving the gate lamp on passing figures.
      outgoingLight*=1.-wash*smoothstep(.18,.67,max(outgoingLight.g,outgoingLight.r))*vec3(.48,.51,.55);
      #include <opaque_fragment>`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gGold*.7;').replace('#include <normal_fragment_maps>', 'normal=normalize(normal+(viewMatrix*vec4(-gN.x,0.,gN.y,0.)).xyz*.16);');
  })); ground.receiveShadow = true; ground.frustumCulled = false; ground.renderOrder = 2; scene.add(ground);
  W.lay = (x, r = 1e4) => { const n = xs.length - 1, one = (zs.length - 1) * 6; let a = 0, b = n; while (a < n - 1 && xs[a + 1] < x - r) a++; while (b > a + 1 && xs[b - 1] > x + r) b--; gg.setDrawRange(a * one, (b - a) * one); }; W.thick = W.graze = () => {}; // there is no meadow here
  // what view.js asks for and this land doesn't have
  const c0 = () => ({value: new T.Color()}); W.water = {material: {uniforms: {fogColor: c0(), deep: c0(), shallow: c0(), glint: c0()}}, getRenderTarget: () => ({setSize() {}})}; W.farMats = []; W.far = new T.Group(); shared.uMoss.value.set(C.overgrow);

  /* ---------- the galleries: bays of 8 m in a row behind the road, side halls between them, the far row at their end ---------- */
  const chunks = [], plant = (names, cx, o = {}) => { for (const [name, list] of Object.entries(names)) { if (!list.length) continue; const g = many(name, list, o.lod || 0, {shadow: o.shadow, solid: o.solid}); if (o.layer) g.traverse(m => m.layers.set(o.layer)); scene.add(g); chunks.push({g, x: cx, r: o.r || 60, wild: !!o.wild, fine: !!o.fine}); } }, put = (o, name, e) => (o[name] ||= []).push(e);
  const bays = [], BAY = 8, far = M['gallery-far'] ? 'gallery-far' : 'gallery', rowAt = x => x > 247 ? -15.5 : x > 126 && x < 239 ? -9.6 : -14, OPENINGS = [[-20, 2], [20, 2], [68, 3], [116, 2], [148, 2], [188, 3], [252, 2]].map(([a, n]) => [a, a + n * BAY]), opening = x => OPENINGS.find(([a, b]) => x > a && x < b), FAR = -33;
  W.openings = OPENINGS; W.rowAt = rowAt;
  for (let x = LAND.from + 4; x < LAND.to; x += BAY) if (!opening(x)) bays.push([x, rowAt(x)]);
  for (let cx = LAND.from; cx < LAND.to; cx += BAY * 3) { // three bays are one thing to draw
    const near = {}, back = {}, turned = {}, roof = {}, green = {}; const here = v => v >= cx && v < cx + BAY * 3;
    for (const [x, z] of bays) if (here(x)) { put(near, 'gallery', {x, z}); if (rnd(x, 5) < 0.42) put(green, 'vine', {x: x + (rnd(x, 6) - 0.5) * 5, y: (rnd(x, 7) < 0.6 ? 4.81 : 9.6), z: z + 1.45, s: 0.85 + rnd(x, 8) * 0.5, turn: (rnd(x, 9) - 0.5) * 0.6}); }
    for (const [a, b] of OPENINGS) { for (let x = a + 4; x < b; x += BAY) if (here(x)) put(back, far, {x, z: FAR}); const z0 = Math.max(rowAt(a - 1), rowAt(b + 1)) - 4; for (const [x, turn] of [[a - 0.4, Math.PI / 2], [b + 0.4, -Math.PI / 2]]) if (here(x)) for (let z = z0; z > FAR; z -= BAY) put(turned, far, {x, z, turn}); }
    for (let x = cx; x < cx + BAY * 3; x++) if (((x % 16) + 16) % 16 === 4) for (const z of [-4, ...(x > 225 ? [12] : []), ...(opening(x) || rowAt(x) < -12 ? [-20] : []), ...(opening(x) ? [-36] : [])]) put(roof, 'ceiling', {x, y: 14.75, z});
    plant(near, cx + 12, {r: 46}); plant(back, cx + 12, {r: 62}); plant(turned, cx + 12, {r: 50}); plant(roof, cx + 12, {r: 60}); plant(green, cx + 12, {r: 44});
  }
  /* ---------- what stands in the hall: reading wheels that turn in the side halls, spiral stairs, desks, lamps ---------- */
  const marks = W.marks = [], wheels = [], mark = (name, x, z, o = {}) => { const g = still(name); g.position.set(x, o.y || 0, z); g.rotation.y = o.turn || 0; g.scale.setScalar(o.s || 1); scene.add(g); marks.push({g, x, wild: !!o.wild, r: o.r || 60}); return g; }; W.lamps = [];
  const lamp = (x, y, z, s = 1.25) => { mark('lamp', x, z, {y, s, r: 40}); W.lamps.push([x, y + 1.35 * s, z]); };
  OPENINGS.forEach(([a, b], i) => { const x = (a + b) / 2, wide = b - a > 20;
    if (i % 2 === 0 || wide) { const f = figure('wheel'), mover = f.J.wheel && f.joints.length > 2 ? f.J.wheel : null; f.root.position.set(x, 0, -21); f.root.rotation.y = wide ? 0.35 : -0.3; f.root.userData.live3 = true; /* phones: never in the far picture, where it would show twice as it turns (core/view/backdrop.js) */ scene.add(f.root); wheels.push({f, mover, x, books: Object.keys(f.J).filter(k => /^shelf/.test(k)).map(k => f.J[k])}); marks.push({g: f.root, x, r: 60}); lamp(x + 3.4, 0, -15.5, 1.5); }
    else { mark('stair', x + 1, -20, {turn: 0.6}); lamp(x - 3.6, 0, -17, 1.5); }
    if (wide) mark('stair', b - 4, rowAt(b + 1) - 6, {turn: 2.4}); });
  for (let x = 74; x < 238; x += 11) { const i = Math.round(x), z = rowAt(x) + 3.2; if (opening(x)) continue; if (rnd(i, 21) < 0.36) { mark('desks', x, z + 0.4, {turn: (rnd(i, 22) - 0.5) * 0.3, wild: true, r: 44}); if (rnd(i, 25) < 0.6) mark('lamp-table', x - 0.41, z + 0.89, {y: 1.81, r: 34}); lamp(x + 2.9, 0, z + 0.9, 1.1); } else if (rnd(i, 23) < 0.6) lamp(x, 0, z + 0.6, 1.3); if (rnd(i, 24) < 0.4) lamp(x + 3, 4.82, z - 1.35, 0.95); }
  // the study: desks close to the road with a lamp on each, between the first grove and the hanging shelves
  for (const [i, x] of [91.5, 97, 102.5, 108].entries()) { mark('desks', x, -4.9 - (i % 2) * 1.1, {turn: [0.16, -0.12, 0.1, -0.2][i], wild: true, r: 44}); mark('lamp-table', x - 0.41, -4.4 - (i % 2) * 1.1, {y: 1.81, r: 34, wild: true}); W.lamps.push([x - 0.41, 2.3, -4.2 - (i % 2) * 1.1]); }
  { // the dyers' silks: coloured lengths that hang to dry behind the road before the fourth outer wall. Flat to the picture and off the floor, so nobody takes one for a page that stops arrows
    const DYES = ['#2f7f86', '#d99a2e', '#3d4fa8', '#c2415a', '#5f9a5a', '#e0b45c', '#7a3f9a'];
    for (let i = 0; i < 7; i++) { const u = {uDye: {value: new T.Color(DYES[i])}, uSeed: {value: i * 1.7}, uTime: shared.uTime}, mat = solid({tag: 'dyedsilk', side: T.DoubleSide, patch: s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('void main()', 'uniform float uSeed;\nvoid main()').replace('#include <project_vertex>', 'transformed.z+=.16*sin(uTime*.8+position.y*.9+uSeed)*(1.-clamp(position.y/6.6,0.,1.));\n#include <project_vertex>'); s.fragmentShader = s.fragmentShader.replace('void main()', 'uniform vec3 uDye;\nvoid main()').replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb*=uDye*1.35;'); }}), g = new T.Group(); for (const q of M.page.solid) { const m = new T.Mesh(q, mat); m.castShadow = i % 2 === 0; m.receiveShadow = true; g.add(m); } g.position.set(172.6 + i * 2.35, 1.5 + [0.5, 0, 0.9, 0.3, 0.7, 0.1, 0.6][i], -6.4 - (i % 3) * 0.7); g.rotation.y = -0.12 + (i % 2) * 0.24; g.scale.set(0.62, 0.86, 0.62); scene.add(g); marks.push({g, x: g.position.x, wild: true, r: 44}); } lamp(171, 0, -5.6, 1.2); lamp(188.4, 0, -5.8, 1.2); }
  for (const x of [247.5, 258, 269, 280, 291, 301]) lamp(x, 0, -11.6, 1.6); for (const [x, y] of [[-57.2, 0], [-53.7, 0]]) lamp(x, y, -2.9, 1.2);
  { // the hatch Sella came up through, a closed end of the hall on both sides
    for (const [x, t] of [[-65.2, 1], [306, -1]]) for (const z of [-4, ...(x > 225 ? [12] : []), -12, 4]) { const g = mark('gallery', x, z - 1, {turn: t * Math.PI / 2, r: 70}); g.traverse(m => { m.castShadow = false; }); } mark('stair', -59.7, -4.6, {turn: 0.5}); mark('way-in', -47.2, -4.6); W.lamps.push([-48.4, 1.2, -3.3]); }
  { // behind and above everything: the dark of the building, so that no gap shows the sky
    const dark = W.dark = new T.MeshBasicMaterial({color: '#1d1438', side: T.DoubleSide}), wall = new T.Mesh(new T.PlaneGeometry(LAND.to - LAND.from + 80, 40), dark), roof = new T.Mesh(new T.PlaneGeometry(LAND.to - LAND.from + 80, 70), dark); wall.position.set((LAND.from + LAND.to) / 2, 10, -46); roof.rotation.x = Math.PI / 2; roof.position.set((LAND.from + LAND.to) / 2, 15.4, -15); for (const m of [wall, roof]) { m.frustumCulled = false; scene.add(m); } }
  { // low things on the camera's side of the canal: piles of books and scrolls, never high enough to hide the road
    const TONES = ['#a4484f', '#5a4a82', '#c08a52', '#3c5470', '#8a5a48', '#744060', '#d9bd94']; for (let v = 0; v < 3; v++) { const b = new Build(); let y = 0; for (let i = 0; i < 2 + v; i++) { const h = 0.09 + rnd(i, v + 40) * 0.07; b.add(cut(0.62 - i * 0.05, h - 0.03, 0.44, 0.012), '#e6d3b0', 0.01, y + h / 2, 0, 1, {...K('plaster'), ry: (rnd(i, v + 41) - 0.5) * 0.9}); b.add(cut(0.66 - i * 0.05, 0.02, 0.47, 0.008), TONES[(i * 2 + v) % 7], 0, y + h, 0, 1, {...K('cloth'), ry: (rnd(i, v + 41) - 0.5) * 0.9}); b.add(cut(0.66 - i * 0.05, 0.02, 0.47, 0.008), TONES[(i * 2 + v) % 7], 0, y + 0.01, 0, 1, {...K('cloth'), ry: (rnd(i, v + 41) - 0.5) * 0.9}); y += h; } for (let i = 0; i < v; i++) b.add(cyl(1, 8), '#e0caa2', 0.7 + i * 0.16, 0.06, 0.1, [0.055, 0.6, 0.055], {...K('plaster'), rx: Math.PI / 2, ry: 0.3 + i * 0.5}); keep('pile-' + v, b); }
    for (let cx = LAND.from; cx < LAND.to; cx += 24) { const low = {}; for (let i = 0; i < 6; i++) { const g = cx + (i + rnd(i, cx + 90)) * 4; if (rnd(i, cx + 91) < 0.75) for (let j = 0; j < 3; j++) if (rnd(j, g) < 0.6) put(low, 'pile-' + Math.floor(rnd(j, g + 1) * 3), {x: g + j * 0.95, z: 11 + rnd(i, cx + 92) * 3.4 + rnd(j, g + 2) * 0.6, turn: rnd(j, g + 3) * 6.28, s: 0.85 + rnd(j, g + 4) * 0.4}); } plant(low, cx + 12, {r: 40, fine: true, layer: 1}); } }
  W.turn = (dt, t) => { for (const w of wheels) if (w.mover) { w.mover.rotation.z = t * 0.12; for (const b of w.books) b.rotation.z = -t * 0.12; } };

  /* ---------- the canal of ink: its ebony lip with a gold line. All of it on layer 1: the mirror leaves it out ---------- */
  const canal = W.canal = createLiquid(T, {preset: 'dusk', x: (LAND.from + LAND.to) / 2, length: LAND.to - LAND.from, farZ: CANAL.from, nearZ: CANAL.to, y: CANAL.water, own: false, most: [960, 640]}); canal.uniforms.style.value.set(1.12, 0.38, 0.42, 0); /* still, heavy ink: a clear mirror */ canal.mesh.renderOrder = 1; canal.mesh.layers.set(1); scene.add(canal.mesh); ground.layers.set(1);
  // The setting sun leaves a narrow trail on the ripples already sampled by the canal.
  const ink = canal.mesh.material;
  const transit = {value: new T.Vector4()};
  Object.assign(ink.uniforms, {transit, uLens: {value: 1}, uSetting: shared.uSetting, uGlassSun: shared.uGlassSun, uPane: shared.uPane, uHall: shared.uHall});
  ink.fragmentShader = 'uniform vec4 transit; uniform float uLens;' + AREA_GLSL + ink.fragmentShader.replace('colour*=.69', `
    colour *= 1. - uHall.y*vec3(.46,-.08,.08) + uHall.w*vec3(.14,.08,.19);
    if(uSetting.x>0.){
      float track=(world.x-cameraPosition.x)*uLens/(cameraPosition.z-world.z)-transit.w;
      float streak=max(0.,1.-abs(track+.06*wave)*11.);
      colour+=uGlassSun*(.016+.12*wave*wave)*streak*streak*uSetting.x*uPane.z;
    }
    colour*=.69`);
  { const b = new Build(); b.add(cut(8.02, 0.16, 0.2, 0.03), '#2c1424', 0, -0.075, CANAL.from + 0.06, 1, K('wood')); b.add(box(), '#c98d42', 0, -0.17, CANAL.from + 0.15, [8.02, 0.03, 0.02], K('brass')); b.add(box(), '#231020', 0, -0.5, CANAL.from + 0.12, [8.02, 0.62, 0.05], K('wood')); b.add(cut(8.02, 0.14, 0.24, 0.03), '#2c1424', 0, -0.06, CANAL.to + 0.12, 1, K('wood')); for (let i = 0; i < 4; i++) b.add(ball(8, 6), '#d9a04c', -3 + i * 2, -0.075, CANAL.from + 0.17, 0.035, K('brass')); if (!M.bank) keep('bank', b); }
  for (let cx = LAND.from; cx < LAND.to; cx += 24) { const banks = {}; for (let i = 0; i < 3; i++) for (const n of ['bank', 'bank-near']) if (M[n]) put(banks, n, {x: cx + i * 8 + 4, z: 0}); plant(banks, cx + 12, {r: 44, layer: 1}); }
  let drop = 1; W.wet = (dt, x) => { canal.update(dt); if ((drop -= dt) < 0) { drop = 1.2 + Math.random() * 2.4; canal.ripple(x + (Math.random() - 0.5) * 24, 3.4 + Math.random() * 5, 0.18 + Math.random() * 0.2); } };

  /* ---------- the mulberry trees that feed the silk worms can be cut. Inside the town they move behind its wall ---------- */
  const D = new T.Object3D(), kindOf = o => SMALL[/teal|pink/.test(o.kind) ? 1 : 0], road = {}; for (const k of SMALL.flatMap(k => [k, k + '-stump'])) { road[k] = many(k, [], 0, {max: 90, shadow: true, wide: true}); scene.add(road[k]); }
  const sizeOf = i => 0.74 + rnd(i, 61) * 0.2, treeZ = (x, r) => (x > ARENA ? -6.2 : -3.3) - r * 2.6;
  let grown = {}, stood = [0, 1e4]; W.trees = (list, hidden) => { grown = {}; list.forEach((o, i) => { const k = kindOf(o) + (o.cut ? '-stump' : ''), inn = hidden(o.x), r = rnd(i, 60); if (o.cut && inn) return; if (inn) return; D.position.set(X(o.x), 0, treeZ(o.x, r)); D.rotation.set(0, r * 6.28, 0); D.scale.setScalar(sizeOf(i)); D.updateMatrix(); (grown[k] ||= []).push([D.position.x, D.matrix.clone()]); }); W.stand(); };
  W.stand = (x = stood[0], r = stood[1]) => { stood = [x, r]; for (const k in road) { let n = 0; for (const [at, matrix] of grown[k] || []) if (Math.abs(at - x) < r) { for (const m of road[k].children) m.setMatrixAt(n, matrix); n++; } for (const m of road[k].children) { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; } } }; // only the trees in the picture
  const falling = []; W.fell = (o, i, side) => { const k = kindOf(o) + '-top', g = new T.Group(), m = still(k), r = rnd(i, 60), z = treeZ(o.x, r), s = sizeOf(i); m.rotation.y = r * 6.28; g.add(m); g.position.set(X(o.x), M[k].pivot[1] * s, z); g.scale.setScalar(s); scene.add(g); falling.push({g, t: 0, side, y: g.position.y}); };
  W.falls = dt => { for (const f of [...falling]) { f.t += dt; const k = clamp01(f.t / 1.1), hop = f.t > 1.1 ? 0.06 * Math.exp(-(f.t - 1.1) * 5) * Math.abs(Math.sin((f.t - 1.1) * 13)) : 0; f.g.rotation.z = -f.side * (0.95 * k ** 3 - hop); f.g.position.y = f.y - Math.max(0, f.t - 1.9) * 1.5; if (f.t > 3.8) { scene.remove(f.g); falling.splice(falling.indexOf(f), 1); } } };

  /* ---------- the air: haze in the side halls, shafts of blue light from the panes, gold dust in them, pools of lamp light ---------- */
  const NOISE = 'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}', ADD = {blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor};
  const mistU = {color: {value: new T.Color(C.mist)}}, sheets = [[-16.5, 6, 0.2, 0.02], [-27, 9, 0.3, 0.014]].map(([z, high, a, v]) => { const m = new T.Mesh(new T.PlaneGeometry(130, high), new T.ShaderMaterial({transparent: true, depthWrite: false, uniforms: {uTime: shared.uTime, c: mistU.color, a: {value: a}, v: {value: v}}, vertexShader: 'varying vec2 u;varying vec3 w;void main(){u=uv;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}', fragmentShader: `uniform float uTime,a,v;uniform vec3 c;varying vec2 u;varying vec3 w;${NOISE}void main(){vec2 p=vec2(w.x*.12-uTime*v*3.,w.y*.4+w.z);float k=n(p)*.6+n(p*2.3+4.)*.4;gl_FragColor=vec4(c,min(.8,a*smoothstep(.2,.8,k+.2)*pow(max(0.,1.-u.y),1.4)*smoothstep(0.,.1,u.y)*2.));}`})); m.position.set(0, high / 2 - 0.2, z); m.renderOrder = 3; m.layers.set(1); m.frustumCulled = false; scene.add(m); return m; });
  // One fixed opening in each long run of bookcases. Reuse the same pair
  // of meshes once the previous opening is beyond the edge of the view.
  const openings = [-108, -48, 10.92, 61, 110.5, 174];
  const glass = {transit, warmth: {value: 0}, shade: {value: 0}, moon: {value: 0},
    light: {value: 0}, beam: {value: 0}, uHall: shared.uHall, sunRGB: shared.uGlassSun};
  if (!M.casement) makeCasement();
  const frame = new T.Mesh(M.casement.solid[0], solid({tag:'casement',patch:s=>{
    // A trace of transmitted light along the lead, strongest across the sun.
    s.uniforms.disc = transit;
    s.uniforms.sunlit = glass.beam;
    s.fragmentShader = 'uniform vec4 disc; uniform float sunlit;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 distToSun=vP.xy-disc.xy;
      float edgeLight=1./(1.+4.*dot(distToSun,distToSun));
      float backlit=1.-smoothstep(.10,.51,vP.z);
      outgoingLight+=uGlassSun*sunlit*backlit*(.005+.36*edgeLight*edgeLight);
      #include <opaque_fragment>`);
  }}));
  const windows = new T.Mesh(new T.PlaneGeometry(8,8), new T.ShaderMaterial({
    // Keep the glass mark for the contact pass. The depth behind the sky
    // belongs to the shelves and must never shadow the sun.
    name:'LibraryGlass', transparent:true, depthWrite:false, ...ADD, blendDst:T.OneMinusSrcAlphaFactor,
    blendSrcAlpha:T.ConstantAlphaFactor, blendDstAlpha:T.OneMinusSrcAlphaFactor,
    blendAlpha:.8, uniforms:glass,
    vertexShader:`
      varying vec2 pane;
      void main(){
        pane=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform vec4 transit,uHall;
      uniform float warmth,shade,moon,light;
      uniform vec3 sunRGB;
      varying vec2 pane;
      void main(){
        float gap=min(2.16-length(vec2(pane.x,max(0.,pane.y)/.91)),pane.y+2.35);
        vec2 delta=pane-transit.xy;
        float d=dot(delta,delta);
        float day=light*(1.-moon);
        if(gap<-.015){
          // A narrow cast shadow under the arch, then light on nearby spines.
          float under=1.-smoothstep(-2.39,-2.28,pane.y);
          float distanceOut=-gap+.26*under;
          float occlusion=.55*(1.-smoothstep(.53,1.01,distanceOut));
          float bounce=.095*(1.-smoothstep(.62,1.68,distanceOut))*day/(1.+.05*d);
          vec3 spill=mix(vec3(.26,.39,.66),sunRGB*.20,warmth);
          float opacity=occlusion+bounce;
          gl_FragColor=vec4((spill*bounce+vec3(.006,.001,.012)*occlusion)/max(.001,opacity),opacity);
          return;
        }
        float h=clamp((pane.y+2.35)*.222,0.,1.);
        float cloud=1.-smoothstep(.0,.63,abs(pane.y+1.57-.14*sin(pane.x*1.7)-.28*pane.x));
        vec3 blue=mix(vec3(.61,.87,1.28),vec3(.18,.42,.88),h);
        blue+=vec3(.13,.11,.08)*cloud;
        vec3 dusk=mix(vec3(.95,.29,.12),vec3(.22,.065,.22),h);
        dusk+=sunRGB*.05*cloud;
        vec3 night=mix(vec3(.007,.013,.047),vec3(.002,.003,.018),h);
        vec3 sky=mix(mix(blue,dusk,warmth),night,shade);
        sky=mix(sky,vec3(.085,.003,.012)*(1.-.7*h),uHall.z);
        vec3 glow=mix(sunRGB*vec3(.31,.28,.20),vec3(.012,.034,.09),moon);
        sky+=light*glow/(1.+d*1.65);
        // Dark return on the glass. The sun stays clear of it at either end.
        sky*=.28+.72*smoothstep(-.05,.44+.12*transit.x*pane.x,gap);
        vec2 bite=delta-vec2(.17,.085);
        float crescent=smoothstep(.066,.09,dot(bite,bite));
        vec3 face=sunRGB*mix(vec3(1.21,1.21,1.23),vec3(1.48,1.27,1.1),warmth);
        face+=vec3(.68,.65,.56)*(1.-smoothstep(.04,.40,d));
        face=mix(face,vec3(.012,.032,.078)+crescent*vec3(.18,.32,.49),moon);
        float disc=1.-smoothstep(.31,.52,d*(1.+3.45*moon));
        gl_FragColor=vec4(mix(sky,face,disc*light),1.);
      }`
  }));
  // Both parts travel together on the live side of the phone backdrop.
  for (const mesh of [frame,windows]) {
    mesh.userData.span3 = [-6.8,-6.0];
    mesh.layers.set(1);
    scene.add(mesh);
  }
  windows.renderOrder = 3;
  const centre = new T.Vector3();
  W.sunSpot = {value: new T.Vector4()};
  windows.onBeforeRender = (renderer, scene, camera) => {
    if (camera !== W.eye || !shared.uPane.value.w) return;
    const m = camera.projectionMatrix.elements;
    centre.set(transit.value.x,transit.value.y,0).multiplyScalar(windows.scale.x).add(windows.position).applyMatrix4(camera.matrixWorldInverse);
    const scale = -2 * centre.z / windows.scale.x;
    centre.applyMatrix4(camera.projectionMatrix);
    W.sunSpot.value.set(.5 + .5 * centre.x, .5 + .5 * centre.y, scale / m[0], scale / m[5]);
  };

  // Batch the twelve shafts into a single draw. Each quad wraps outside
  // the view, keeping its old dust pattern and distance from the road.
  const shaftU = {uTime: shared.uTime, c: {value: new T.Color(C.shaft)}, a: {value: 1},
    transit, uPane: shared.uPane, aperture: {value:new T.Vector4()}, beam:glass.beam,
    eyeX: shared.uCam, tilt: {value: new T.Vector3()}};
  const rays = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1, 17));
  const places = [];
  for (let i = 0; i < 12; i++) {
    const set = i % 3;
    places.push(Math.floor(i / 3) * 16 + 5 + [0, 2.6, -2.2][set],
      -4.4 - set * 1.6 - (i % 2) * 2.4, [3.4, 1.1, .5][set]);
  }
  // The last instance carries the wide shaft from the arched window.
  places.push(0,0,0);
  rays.setAttribute('place', new T.InstancedBufferAttribute(new Float32Array(places), 3));
  rays.instanceCount = places.length / 3;
  const shafts = new T.Mesh(rays, new T.ShaderMaterial({
    name:'LibraryShafts', transparent: true, depthWrite: false, ...ADD, uniforms: shaftU,
    vertexShader: `
      attribute vec3 place;
      uniform vec4 transit; uniform float eyeX,beam; uniform vec4 aperture;
      uniform vec4 uPane;
      uniform vec3 tilt;
      varying vec2 u; varying float k,power,head;
      void main(){
        u=uv;
        k=place.x+64.*floor((eyeX-place.x)/64.+.5);
        vec2 v=vec2(position.x*place.z*(1.-.45*uPane.w),position.y);
        vec2 xy=mat2(tilt.x,tilt.y,-tilt.y,tilt.x)*v+vec2(k+tilt.z,7.4);
        power=1.-uPane.w*(place.z<.8?.25:.12);
        head=(xy.y-9.6)*uPane.w;
        float depth=place.y;
        if(place.z==0.){
          float drop=5.45*(1.-uv.y);
          xy=aperture.xy+transit.xy-vec2(1.96*transit.z,1.)*drop;
          xy.x+=position.x*(3.05+.97*drop);
          xy=mix(aperture.xy,xy,aperture.w);
          depth=aperture.z+(.85+.26*drop)*aperture.w;
          k=3.7;
          power=1.10*beam;
          head=-64.; // fan from the arch, free of the roof cutoff
        }
        gl_Position=projectionMatrix*viewMatrix*vec4(xy,depth,1.);
      }`,
    fragmentShader: `uniform float uTime,a;uniform vec3 c;varying vec2 u;varying float k,power,head;
      ${NOISE}
      void main(){
        float e=smoothstep(0.,.45,u.x)*smoothstep(1.,.55,u.x);
        float rib=.55+.45*n(vec2(u.x*6.+k,uTime*.07));
        if(head < -50.) rib*=.91+.24*cos(u.x*36.);
        float end=smoothstep(0.,.35,u.y)*smoothstep(1.,.8,u.y)*(1.-smoothstep(0.,1.5,head));
        gl_FragColor=vec4(c,e*rib*end*(.85+.15*sin(uTime*.23+k))*a*power);
      }`
  }));
  shafts.renderOrder = 4; shafts.layers.set(1); shafts.frustumCulled = false; scene.add(shafts);
  const settingLight = new T.Color(), gold = new T.Color('#ffb842'), blood = new T.Color('#ff2915');
  const daylight = new T.Color('#bbdeff'), lunar = new T.Color('#799cff');
  W.air = (x, n, day, L) => {
    for (const m of sheets) m.position.x = x;
    mistU.color.value.set(C.mist).lerp(n.fog, 0.6);
    const sun = n.shaft ?? 1, red = n.red || 0, warm = n.warm || 0;
    const hall = W.title ? 0 : 1 - smooth(221, 241, x);
    const cycle = hall * sun;
    // Moonrise starts on the right as soon as the sun sets.
    // Ease onto the sky's moon direction when it becomes available at .5.
    // At dawn the sky still carries the last moon position until .5.
    const rising = clock.part === 'night' && clock.turn == null;
    const moon = rising ? smooth(0, .44, n.night) : smooth(.22, .78, n.night);
    const across = rising && moon > .5 ? lerp(.76, n.across, smooth(.5, .76, n.night)) : n.across;
    const visible = Math.abs(1 - 2 * moon);
    const slope = .62 * across * visible;
    const height = 7.4 + 2.35 * cycle;
    const direct = cycle * (1 - smooth(.66, 1, L));
    shared.uPane.value.set(slope, height, cycle, direct);

    const eye = W.eye;
    let bay = openings[0];
    for (const centre of openings) if (Math.abs(eye.position.x-centre) < Math.abs(eye.position.x-bay)) bay=centre;
    const z = rowAt(bay)+2.34;
    // The silks hang below the raised gallery in the nearer stacks.
    windows.position.set(bay, z > -10 ? 10.31 : 9.63, z);
    // The phone's live camera stops 8 m behind the road. Move the
    // opening along the sightline and shrink it by the same ratio so
    // the frame, glass and shaft still register with the distant books.
    const ratio = PHONE ? (eye.position.z+6.8)/(eye.position.z-z) : 1;
    if (PHONE) windows.position.lerp(eye.position,1-ratio);
    windows.scale.setScalar(ratio);
    frame.position.copy(windows.position);
    frame.scale.copy(windows.scale);
    shaftU.aperture.value.copy(windows.position).w = ratio;
    frame.visible = windows.visible = !W.title && !hushed;
    const span = (eye.position.z-z)/eye.projectionMatrix.elements[0];
    // Finish the sun's arc before the sky direction switches to the moon.
    const path = lerp((1 - n.across) * .5, 1, rising ? smooth(0, .34, n.night) : 0);
    glass.warmth.value = smooth(.80, .92, path);
    const travel = lerp(1-2*path, .86*across, smooth(.48, .52, moon));
    const dx = 1.44*travel;
    const dy = -.21-(.48+.85*glass.warmth.value*(1-moon))*travel*travel;
    transit.value.set(dx,dy,travel,(bay+dx-eye.position.x)/span);
    // Clear the last-pass highlight when the aperture is off camera.
    W.sunSpot.value.set(-1,-1,1,1);
    glass.moon.value = moon;
    // The glass darkens over twilight, well before the moon clears the sill.
    glass.shade.value = smooth(.63, 1.56, L);
    ink.uniforms.uLens.value = W.eye?.projectionMatrix.elements[0] ?? 1;
    const evening = glass.warmth.value * (1 - smooth(0, .48, moon));
    shared.uSetting.value.set(evening, 0);
    const rgb = daySunColor(path, shared.uGlassSun.value);
    const night = n.night * cycle;
    shared.uHall.value.set(night, night * smooth(20,62,Math.abs(x)), hall * red, direct * smooth(123,133,x));

    glass.light.value = visible*cycle;
    glass.beam.value = glass.light.value*(1-moon)*(1-smooth(18,24,Math.abs(eye.position.x-bay)));
    shaftU.c.value.set(C.shaft).lerp(daylight, hall).lerp(lunar, hall * moon).lerp(gold, warm).lerp(blood, 1 - sun);
    if (evening > 0) shaftU.c.value.lerp(settingLight.setRGB(rgb.x*.37,rgb.y*.33,rgb.z*.29), evening * cycle * (1 - moon));
    shaftU.a.value = (0.05 + 0.13 * day + 0.52 * warm) * sun + 0.42 * red;
    shaftU.a.value *= lerp(1, (.25 + .92 * visible) * (1 + .68 * moon), cycle);
    shaftU.a.value *= 1 + .11 * direct - .15 * evening * cycle * warm;
    const angle = lerp(-.3, -Math.atan(slope), hall) * sun + .42 * (n.rise || 0);
    shaftU.tilt.value.set(Math.cos(angle), Math.sin(angle), (7.4 - height) * slope);
  };
  // lamp light: a soft halo and a pool on the floor for every lamp near by
  {
    // All the shades use the same depth-tested batch. The unused Z scale
    // of each plane carries the strength of the light.
    const slots = new Map(), centres = new Map(), capacity = FINE ? 160 : 52;
    function bulbs(name) {
      const lights = [];
      // Locate the bulbs on the finished model, after scaling and assembly.
      // Keep the panes in a window together, including the little round one.
      const g = M[name].solid[0];
      if (!g) return lights;
      const {position, _kj, color} = g.attributes;
      for (let i = 0; i < position.count; i++) {
        if (_kj.getX(i) !== 13 || color.getX(i) <= color.getZ(i)) continue;
        const p = new T.Vector3().fromBufferAttribute(position, i);
        const light = lights.find(q => q.distanceToPoint(p) < .64);
        if (light) light.expandByPoint(p);
        else lights.push(new T.Box3(p.clone(), p));
      }
      return lights.map(b => b.getCenter(new T.Vector3()));
    }
    W.shades = slot => {
      if (!FINE) return;
      const name = slot.model.userData.model;
      if (!centres.has(name)) centres.set(name, bulbs(name));
      const lights = centres.get(name);
      if (lights.length) slots.set(slot, lights);
      else slots.delete(slot);
    };
    const glow = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({
      transparent: true, depthWrite: false, ...ADD, uniforms: {k: {value: 1}, fine: shared.uFine, night: shared.uNight},
      vertexShader: `
        uniform float fine;
        varying vec2 u; varying float f, power;
        void main(){
          u=uv*2.-1.;
          f=instanceMatrix[1][1]<.5?1.:0.;
          power=length(instanceMatrix[2].xyz);
          vec4 v;
          if(f>.5) v=viewMatrix*(modelMatrix*instanceMatrix*vec4(position,1.));
          else{
            v=viewMatrix*modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
            // Move towards the eye on the bulb's own ray, even at screen edges.
            v.xyz*=1.+fine*.6/min(-1.,v.z);
            v.xy+=position.xy*instanceMatrix[0][0]; v.z+=.6*(1.-fine);
          }
          gl_Position=projectionMatrix*v;
        }`,
      fragmentShader: `
        uniform float k, fine, night;
        varying vec2 u; varying float f, power;
        void main(){
          float d=length(u), a=pow(max(0.,1.-d),2.);
          float pool=max(0.,1.-d*d);
          float lamp=f>.5?.18*pool*pool:a*(.18+.13*a);
          float alpha=mix(a*(f>.5?.55:.34)*k,lamp*(.52+.48*night),fine);
          gl_FragColor=vec4(vec3(1.,.56,.24),alpha*power);
        }`
    }), capacity);
    glow.frustumCulled = false; glow.renderOrder = 6; scene.add(glow);
    const O = new T.Object3D(), centre = new T.Vector3();
    let n;
    function spot(x, y, z, width, depth, power) {
      if (n >= capacity) return;
      O.position.set(x, y, z);
      O.rotation.set(depth ? -Math.PI / 2 : 0, 0, 0);
      O.scale.set(width, depth || width, power);
      O.updateMatrix(); glow.setMatrixAt(n++, O.matrix);
    }
    W.glow = (x, k) => {
      n = 0;
      const fine = shared.uFine.value;
      glow.material.uniforms.k.value = k;
      for (const [a, y, z] of W.lamps) {
        if (Math.abs(a - x) > 36) continue;
        spot(a, y, z, 4.4 - 1.15 * fine, 0, 1);
        spot(a, y > 4 ? 4.87 : .03, z, 4.6 + fine, 4.6 + 2 * fine, 1);
      }
      if (fine) for (const [{m}, lights] of slots) {
        if (!m.visible || Math.abs(m.position.x - x) > 32) continue;
        m.updateMatrix();
        for (const p of lights) {
          centre.copy(p).applyMatrix4(m.matrix);
          const {x: a, y, z} = centre, weight = fine * m.scale.y;
          spot(a, y, z, 2.12, 0, weight);
          if (p.y < 3.2) spot(a, .03, Math.min(.25, z + .65), 5.3, 5.9, weight * .62);
        }
      }
      glow.count = n; glow.instanceMatrix.needsUpdate = true;
    };
  }
  { const N = 150, p = new Float32Array(N * 3); for (let i = 0; i < N; i++) p.set([rnd(i, 1) * 50, 0.3 + rnd(i, 2) * 8, -11 + rnd(i, 3) * 13], i * 3); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3));
    W.motes = new T.Points(g, new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: {uTime: shared.uTime, uCam: shared.uCam, high: {value: 720}}, vertexShader: 'uniform float uTime,uCam,high;varying float a;void main(){vec3 p=position;float k=p.x*7.3;p.x=mod(p.x+uTime*.1+sin(uTime*.3+k)*.5-uCam+25.,50.)-25.+uCam;p.y=mod(p.y-uTime*.05,8.)+sin(uTime*.4+k)*.25;vec4 m=modelViewMatrix*vec4(p,1.);a=(.3+.7*smoothstep(.0,.9,sin(uTime*.7+k*3.)*.5+.5))*(1.-smoothstep(20.,25.,abs(p.x-uCam)));gl_Position=projectionMatrix*m;gl_PointSize=.05*(.6+.8*fract(k))*high/-m.z*1.6;}', fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.,.82,.52)*smoothstep(1.,.0,d)*a*.7,1.);}'})); W.motes.frustumCulled = false; W.motes.layers.set(1); scene.add(W.motes); }

  W.castle = new T.Group(); W.castle.userData = {haze: {value: new T.Color()}, hazeAmount: {value: 0}, first: {value: 0}, relod() {}}; // no floating castle: we are inside it
  // The great silk or the paper hall covers what stands behind the road: then it isn't drawn.
  const BOX = new T.Box3(), covered = g => { g.updateMatrixWorld(true); BOX.setFromObject(g); return BOX.min.x > 247 && BOX.max.z < -9; }; // wholly behind them, from wherever the road can be seen: they hang from x 236 on, at z -8.75 and nearer
  let hushed = false; W.hush = on => { if (on === hushed) return; hushed = on; for (const k in road) road[k].visible = !on; shafts.visible = !on; frame.visible = windows.visible = !on && !W.title; for (const m of sheets) m.visible = !on; for (const o of [...chunks, ...marks]) { o.under ??= covered(o.g); if (o.under) o.g.visible = !on; } if (!on) W.uncovered?.(); };
  W.update = (x, hidden, near = 1, coarse = 0, behind = 0, more = 0) => {
    for (const c of chunks) { const d = Math.abs(c.x - x); c.g.visible = d < (c.fine ? c.r * near * (1 + behind * 0.5) : c.r + behind * 40 + more) && !(c.wild && hidden(c.x)) && !(hushed && c.under); }
    for (const m of marks) { const d = Math.abs(m.x - x); m.g.visible = d < m.r + more && !(m.wild && hidden(m.x)) && !(hushed && m.under); }
  };
  return W;
}
