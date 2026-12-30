// The land of the garden: sky, ground, meadow, river, woods, ruins, mountains and the floating castle.
import * as T from 'three';
import {Reflector} from '../vendor/Reflector.js';
import {X, rnd, lerp, clamp01, smooth} from './kit.js';
import {FINE, poolsGLSL, shared, solid, leaves, glass, PHONE} from './mat.js';
import {nearFirst, M, PARTS, still, many, relod} from './models.js';
import {createGroundSheet} from './groundsheet.js';
import {bladeSheet, bunch, instances} from './blades.js';
import {townLight, GLOWS, AREAS, AREA_GLSL, weigh, clears, inPassage, hill, moved, site} from './areas.js';

// Loaded here, because a level exporting `first` takes over loading its monsters as well.
const field = new URLSearchParams(location.search).get('meadow') === 'today' ? null : await import('./meadow.js');
let meadow = PHONE && !field?.PHONE_MEADOW ? null : field;
if (meadow && !await meadow.loadMeadow()) meadow = null; // the painting is lost: the short lawn

const lin = h => { const c = new T.Color(h); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; };
// Beyond the end of the level lies a copy of the old garden around metre 166, `twin` metres further: the title screen stands there, whatever the level gets at 166.
export const LAND = {from: -150, to: 500, water: -0.72, twin: 480, twinFrom: 570, twinTo: 740};
const home = x => x > LAND.twinFrom - 8 ? x - LAND.twin : x;
// Everything the land needs before it can be shown.
const SPIRES = [[-27, -47, .46, 1.5], [-21.5, -52, .52, 1.6], [-8, -50, .42, 1.5], [9.5, -49, .46, 1.55], [15, -54, .52, 1.45], [30, -50, .48, 1.6], [35.5, -46, .42, 1.5]]; // x, z, size, stretch
export const NATURE = ['castle', 'airship', 'tree-landmark', 'tree-a', 'tree-b', 'tree-c', 'wood-a', 'wood-b', 'wood-c', 'stump', 'bush-a', 'bush-b', 'bush-c', 'rock-a', 'rock-b', 'rock-c', 'cliff-a', 'tuft-a', 'tuft-b', 'flower-a', 'flower-b', 'flower-c', 'flower-d', 'reeds', 'lily', 'ruin-arch', 'ruin-column', 'ruin-dome', 'statue'];

/* ---------- shape of the ground ---------- */
const wave = (x, z) => Math.sin(x * 0.045 + 1) * Math.cos(z * 0.06 + x * 0.01) + 0.5 * Math.sin(x * 0.11 + z * 0.09) + 0.35 * Math.sin(z * 0.17 - x * 0.05);
export function groundAt(x, z) {
  const real = x; x = home(x);
  const back = smooth(-13, -70, z), hills = back * (1.6 + 3.6 * wave(x, z) + back * 7) * (1 - 0.72 * weigh('plain', real) * (1 - 0.5 * smooth(-40, -75, z)));
  const bank = -2.2 * smooth(2.75, 4.0, z + 0.25 * Math.sin(x * 0.8) + 0.2 * Math.sin(x * 0.31)), far = smooth(29, 38, z) * (3.1 + smooth(36, 80, z) * (7 + 4 * wave(x, z)));
  const pool = weigh('flood', real) * (z > -12 ? 1 - site(real) * smooth(-10.5, -8, z) : 1) * smooth(-1.75, -2.5, z + 0.18 * Math.sin(x * 0.9)) * (1 - smooth(-25, -32, z)), dry = Math.max(-3, hills) * (z < 0 ? 1 : 0) + bank + far + hill(real, z) - (inPassage(real, z, 0) && z < -2 ? 0.14 : 0); return dry + (-1.1 - 0.12 * Math.sin(x * 0.7 + z) - dry) * pool;
}
const gardenLight = `
vec3 poolAt(vec2 p){
  float glow=0.;
  if(arN(p.x)>.01){
    ${GLOWS.map(([x,,z,,,reach])=>`{vec2 d=p-vec2(${x.toFixed(2)},${z.toFixed(2)});glow+=exp2(-dot(d,d)*${(20/reach**2).toFixed(3)});}`).join('')}
  }
  return vec3(.015,.65,1.)*glow;
}`;
const GROUND = `
${AREA_GLSL}float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
vec3 grassCol(vec2 p){float n=vn(p*.09)*.65+vn(p*.45+7.)*.35;vec3 c=mix(${lin('#54783a')},${lin('#86a349')},smoothstep(.2,.8,n));c=mix(c,${lin('#b0b566')},smoothstep(.62,.95,vn(p*.17+31.))*.5);c=mix(c,${lin('#5d8a5c')},smoothstep(-24.,-70.,p.y)*.6);
 float gf=arG(p.x),gl=arL(p.x);c*=mix(vec3(1.),vec3(.66,.80,.62),gf*smoothstep(3.,-6.,p.y));c=mix(c,mix(${lin('#a9ab52')},${lin('#c9bf72')},n),gl*.55);
 float j=(vn(p*.7)-.5)*3.;c=mix(c,c*vec3(.72,1.05,.62),arF(p.x+j)*.8);c=mix(c,mix(${lin('#123a42')},${lin('#2f7a72')},n),arN(p.x+j)*.9);{float as_=arS(p.x+j),aa=arA(p.x+j);c=mix(c,mix(${lin('#6f9a44')},${lin('#a9c65c')},n),as_*.7);c=mix(c,${lin('#f5b3c4')},as_*smoothstep(.56,.72,vn(p*1.7+3.))*.75);c=mix(c,mix(${lin('#8a5a2c')},${lin('#d2963f')},n),aa*.85);c=mix(c,${lin('#c4431f')},aa*smoothstep(.52,.70,vn(p*1.9+3.))*.8);}return mix(c,mix(${lin('#c4d6e6')},${lin('#f0f5fa')},n),arW(p.x+j)*.97);}
float road(vec2 p,float inside){float w=mix(1.35+vn(vec2(p.x*.35,3.))*.5+(vn(p*2.6)-.5)*.35,1.75,inside);return 1.-smoothstep(w-.1,w+.12,abs(p.y-.1));}
float inTown(float x){return smoothstep(uTownL-.05,uTownL+.05,x)*(1.-smoothstep(uTownR-.05,uTownR+.05,x));}
`;
// The road in its four stages. A surface is a colour, a grain layer, how much the joints sink (rgb, joint) and its roughness.
const ROAD = `
vec3 dt(float l,vec2 p){vec3 t=texture(uDetail,vec3(p,l)).rgb;return vec3(t.rg*2.-1.,t.b*2.);}
vec3 slab(vec2 p,vec2 size,float shift,out float gap){float r=floor(p.y/size.y);vec2 q=vec2(p.x/size.x+mod(r,2.)*shift,p.y/size.y);vec2 f=fract(q),id=floor(q);float e=min(min(f.x,1.-f.x)*size.x,min(f.y,1.-f.y)*size.y);gap=smoothstep(.012,.05,e+(vn(p*9.)-.5)*.02);return vec3(h21(id+3.),h21(id+9.),e);}
vec3 dirt(vec2 p,out vec3 g){g=dt(9.,p*.42);vec3 s=dt(7.,p*.23+3.);float n=vn(p*vec2(.8,1.6));vec3 c=mix(${lin('#a48a63')},${lin('#c9b083')},n)*mix(.72,1.2,g.z*.5)*mix(.85,1.12,s.z*.5);float rut=smoothstep(.16,.0,abs(abs(p.y-.1)-.62)-.05)*(.35+.65*vn(p*vec2(.6,3.)));return mix(c,${lin('#8a7050')},rut*.55);}
vec3 pave(vec2 p,float s,out vec3 g,out float rough){float gap;rough=.95;if(s<.5)return dirt(p,g);
 if(s<1.5){vec3 q=slab(p.yx,vec2(9.,.30),.37,gap);g=dt(4.,vec2(p.y*.55+q.x*7.,p.x*.55));rough=.7;return mix(${lin('#3c2c20')},mix(${lin('#97714c')},${lin('#c29a6b')},q.x)*g.z*.5*1.9,gap);}
 if(s<2.5){vec3 q=slab(p,vec2(1.05,.58),.5,gap);g=dt(2.,p*.5+q.xy*5.);rough=.82;return mix(${lin('#5d6248')},mix(${lin('#a9a493')},${lin('#cdc6b2')},q.x)*g.z*.95,gap);}
 vec3 q=slab(p,vec2(.875),0.,gap);vec2 id=floor(p/.875),f=abs(fract(p/.875)-.5)*.875;float k=mod(id.x+id.y,2.);g=dt(2.,p*.45+q.xy*3.);rough=mix(.42,.36,k);float in_=smoothstep(.02,.0,abs(f.x+f.y-.40)-.012);
 vec3 c=mix(mix(${lin('#efe6cf')},${lin('#dccfb1')},q.x),mix(${lin('#a3b7a4')},${lin('#b9c6b0')},q.y),k*.45)*mix(1.,g.z,.55);c=mix(c,${lin('#c9a970')},in_*(1.-k)*.7);return mix(${lin('#8f7a52')},c,gap);}
`;

export function makeWorld(scene, sky) {
  const W = {}, uCam = shared.uCam; scene.add(sky.mesh);
  const inject = (m, tag, f) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, shared); f(s); }; m.customProgramCacheKey = () => tag; return m; };

  /* ---------- ground ---------- */
  const xs = [], zs = []; for (let x = LAND.from; x <= LAND.twinTo + 20; x += 2) if (x <= LAND.to || x >= LAND.twinFrom - 6) xs.push(x);
  for (let z = -150; z < -14; z += lerp(1.6, 7, clamp01((-z - 14) / 90))) zs.push(z); for (let z = -14; z < -4; z += 2) zs.push(z); for (let z = -4; z < -1.2; z += 0.3) zs.push(z); for (let z = -1; z < 2.4; z += 1.2) zs.push(z); for (let z = 2.4; z < 6; z += 0.25) zs.push(z); for (let z = 6; z < 27; z += 4) zs.push(z); for (let z = 27; z < 110; z += 3) zs.push(z);
  const gp = [], gi = []; zs.forEach(z => xs.forEach(x => gp.push(x, groundAt(x, z), z)));
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) { /* column by column: a stretch of road is one run of the list */ const a = j * xs.length + i, b = a + xs.length; gi.push(a, b, a + 1, b, b + 1, a + 1); }
  const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(gp, 3)); gg.setIndex(gi); gg.computeVertexNormals();
  const HEAD = `precision highp sampler2DArray;uniform sampler2DArray uDetail;varying vec3 vW;uniform float uTownL,uTownR,uStage,uFrom,uSpread;vec3 gN;float gR;${GROUND}${ROAD}`, LOOK = `
      vec2 q=vW.xz;float it=inTown(q.x),mid=step(-3.,q.y)*step(q.y,3.),rd=road(q,it),r=rd*mid;vec3 g1=dt(10.,q*.55),g0=dt(9.,q*.3),g2;float ro;
      gc=grassCol(q)*mix(.62,1.12,g1.z*.5)*mix(.8,1.15,vn(q*1.7));gN=vec3(g1.xy*.7,0.);gR=.95;
      float bare=smoothstep(.62,.8,vn(q*.33+11.)+.25*(vn(q*2.1)-.5))*.55*mix(1.,1.3,it);vec3 so=mix(${lin('#7d6a4b')},${lin('#a08a60')},vn(q*1.1))*g0.z*.5*1.8;gc=mix(gc,so,bare*.7);
      vec3 rc;if(it>.5)rc=pave(q,abs(q.x)<uSpread?uStage:uFrom,g2,ro);else{rc=dirt(q,g2);ro=.97;}
      gc=mix(gc,gc*.62,smoothstep(.4,.0,abs(rd-.35))*.6*mid);gN=mix(gN,vec3(g2.xy,0.),r);gR=mix(gR,ro,r);
      float ar=(vn(q*.7)-.5)*3.,af=arF(q.x+ar),aw=arW(q.x+ar),an_=arN(q.x+ar),low=max(step(2.,q.y),step(q.y,-1.5)*step(.02,arF(q.x)));
      if(af>.01){vec3 g3;float r3;vec3 ps=pave(q,2.,g3,r3);float pud=smoothstep(.52,.64,vn(q*vec2(.55,1.1)+3.)+.12*(vn(q*4.)-.5))*r;ps=mix(ps*vec3(.70,.74,.66),ps*vec3(.26,.32,.30),pud);gc=mix(gc,gc*vec3(.75,.85,.7),af*.5);rc=mix(rc,ps,af);gN=mix(gN,vec3(g3.xy*(1.-pud),0.),af*r);gR=mix(gR,mix(.5,.05,pud),af*r);}
      if(aw>.01){float tread=r*(.55+.45*vn(q*vec2(1.3,3.)));vec3 sn=mix(${lin('#d3e0ec')},${lin('#f4f8fc')},vn(q*.9))*mix(.94,1.04,g1.z*.5);rc=mix(rc,mix(sn,${lin('#a9b4c2')},tread*.75)*mix(.9,1.06,g2.z*.5),aw*.96);gc=mix(gc,sn,aw);gN*=1.-.55*aw;gR=mix(gR,.8,aw);}
      float cliff=smoothstep(-.10,-.32,vW.y+.12*(vn(q*2.7)-.5))*low;vec2 cp=vec2(q.x,vW.y*1.5);vec3 e0=dt(7.,cp*.35);float layer=.6*vn(vec2(q.x*.5,vW.y*6.+vn(q*.7)*2.))+.4*vn(vec2(q.x*3.,vW.y*14.));vec3 earth=mix(${lin('#6d5a45')},${lin('#a08a6a')},layer)*mix(.55,1.5,e0.z*.5)*(.78+.3*smoothstep(-.9,-.1,vW.y));{vec2 pb=vec2(q.x,vW.y*1.3)*3.1,pi_=floor(pb),pf=fract(pb)-.5;float pr=h21(pi_);vec2 po=(vec2(h21(pi_+7.),h21(pi_+19.))-.5)*.5;float pd=length((pf-po)*vec2(.8,1.25));earth=mix(earth,mix(${lin('#7d776a')},${lin('#b3a88f')},h21(pi_+31.))*(1.15-pd*1.3),step(.62,pr)*smoothstep(.30,.25,pd));}float gap;
      vec3 sq=slab(vec2(q.x,vW.y*1.25),vec2(1.3,.42),.5,gap);vec3 st=dt(2.,cp*.45+sq.xy*3.);earth=mix(earth,mix(${lin('#4c5140')},mix(${lin('#9d9886')},${lin('#c4bca6')},sq.x)*st.z*.95,gap),max(it*step(1.5,uStage),af*step(q.y,0.)));earth=mix(earth,mix(${lin('#9fb0c0')},${lin('#eef4fa')},smoothstep(-.8,-.1,vW.y+.5*(vn(q*vec2(1.5,3.))-.5))),aw*.85);
      gc=mix(mix(gc,rc,r),earth,cliff);gN=mix(gN,vec3(e0.xy,0.),cliff);float wet=smoothstep(-.35,-.75,vW.y);gc=mix(gc,mix(${lin('#b7a077')},gc,.35)*.8,wet*.8*low*(1.-aw));gR=mix(gR,.45,wet*low*(1.-aw));gc=mix(gc,${lin('#3f5a3c')},af*wet*step(q.y,0.)*.7);
      {vec3 nw=normalize(cross(dFdx(vW),dFdy(vW)));float steep=smoothstep(.80,.62,abs(nw.y)+.10*(vn(q*.6)-.5))*step(q.y,-7.);vec3 rk=mix(${lin('#77705f')},${lin('#aaa08a')},vn(vec2(q.x*.3+q.y*.3,vW.y*1.3)))*mix(.7,1.25,g0.z*.5);rk=mix(rk,rk*vec3(.45,.58,.85),an_);rk=mix(rk,${lin('#c8d4e0')},aw*.45);gc=mix(gc,rk,steep*.85);}`;
  const sheet = W.sheet = PHONE ? createGroundSheet({geometry: gg, uniforms: Object.fromEntries(['uDetail', 'uTownL', 'uTownR', 'uStage', 'uFrom', 'uSpread', 'uGlobe'].map(k => [k, shared[k]])), head: HEAD, body: 'vec3 gc=vec3(0.);' + LOOK, across: xs, column: (zs.length - 1) * 6, near: 2.4, far: -14, bank: [2.4, 5.2]}) : null;
  const ground = W.ground = new T.Mesh(gg, inject(new T.MeshStandardMaterial({roughness: 1, envMapIntensity: 0.6}), 'ground', s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;' + (sheet?.vertex || '')).replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;' + (sheet?.place || '')); if (sheet) Object.assign(s.uniforms, sheet.uniforms);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${sheet ? sheet.fragment : ''}${HEAD}`).replace('#include <color_fragment>', `${sheet ? sheet.wrap(LOOK) : 'vec3 gc;' + LOOK}
      diffuseColor.rgb=gc;`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;').replace('#include <normal_fragment_maps>', 'normal=normalize(normal+(viewMatrix*vec4(-gN.x,0.,gN.y,0.)).xyz*.55);');
    // Keep daylight on the verge and temper the pale paving on both renderers.
    s.uniforms.townLight=townLight;
    s.fragmentShader='uniform vec2 townLight;\n'+s.fragmentShader.replace('#include <opaque_fragment>', `
      outgoingLight*=mix(vec3(1.),vec3(.82,.74,.83),townLight.x*(1.-smoothstep(.92,1.52,abs(vW.z))));
      #include <opaque_fragment>`);
    if(FINE) {
      // On steep banks the tiled normal map repeats at grazing angles.
      s.fragmentShader=s.fragmentShader.replace('gN.y,0.)).xyz*.55','gN.y,0.)).xyz*.55*(1.-uFine*.88*max(smoothstep(2.2,3.2,vW.z),smoothstep(8.,21.,-vW.z)))')
        .replace('#include <opaque_fragment>', `
        if(uFine>0.){
          vec3 original=outgoingLight;
          vec2 pos=vW.xz;
          float snow=arW(pos.x),pond=arF(pos.x),lane=road(pos,inTown(pos.x));
          float fleck=smoothstep(.43,.69,vn(pos*.61)+.33*(vn(pos*2.7)-.5));
          outgoingLight-=totalSpecular*(.86-.43*pond);
          if(snow>.01){
            float sunlit=smoothstep(.06,.68,reflectedLight.directDiffuse.r);
            float crest=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),4.);
            outgoingLight*=mix(vec3(1.),mix(vec3(1.03,1.,.96),vec3(1.15,1.02,.87),sunlit),snow);
            outgoingLight+=snow*(vec3(.097,.084,.055)*(1.-sunlit)+vec3(.29,.28,.24)*crest*sunlit);
          }
          outgoingLight+=gc*groundSun*fleck*.23*(1.-snow)*(1.-arN(pos.x));
          if(uLocal.x>.01){
            outgoingLight-=totalSpecular*.12*uEmber;
            outgoingLight*=mix(vec3(1.),vec3(.53,.58,.82),uEmber);
            float spill=warmSpill(vW);
            outgoingLight+=mix(vec3(1.,.58,.22),vec3(.82,.45,.16)*spill,townLight.y)*(.15+gc)*spill*uLocal.x*1.85;
          }
          // Soft skylight reaches the vertical earth and the stone courses.
          float bankSide=smoothstep(2.15,3.2,pos.y)*smoothstep(.0,.22,-vW.y);
          outgoingLight+=bankSide*uLocal.x*(.12+gc)*mix(vec3(.123,.077,.083),vec3(.045,.088,.14),uLocal.y);
          vec3 glow=poolAt(pos);
          outgoingLight+=glow*(.071+.86*gc);
          outgoingLight*=1.-.24*lane*(1.-snow);
          outgoingLight+=(1.-smoothstep(2.2,3.55,pos.y))*(uLocal.x*vec3(.018,.026,.037)+glow*lane*.19);
          outgoingLight=mix(outgoingLight,vec3(.51,.61,.79),snow*(.82*lane+.47*smoothstep(-.10,-.32,vW.y)));
          outgoingLight*=mix(vec3(1.),vec3(1.,.86,.68),smoothstep(.28,.92,outgoingLight.g)*(1.-snow));
          if(uBlood>0.){
            vec3 dusk=outgoingLight*vec3(1.04,.48,.60);
            dusk.r+=.37*max(outgoingLight.g,outgoingLight.b);
            outgoingLight=mix(outgoingLight,dusk,uBlood);
          }
          outgoingLight*=mix(vec3(1.),vec3(1.,.90,.84),townLight.y*lane);
          outgoingLight=mix(original,outgoingLight,uFine);
        }
        #include <opaque_fragment>`);
      s.uniforms.groundSun=shared.uSunCol;
      s.fragmentShader=s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 groundSun;uniform float uFine;'+poolsGLSL).replace('void main()',gardenLight+'\nvoid main()');
    }
  })); ground.receiveShadow = true; ground.renderOrder = 5; /* after what stands on it: costly surfaces last, so covered parts cost nothing */ ground.frustumCulled = false; sheet?.use(ground); scene.add(ground);

  /* ---------- grass: one patch of blades that travels with the camera ---------- */
  const PATCH = 76, blade = new T.InstancedBufferGeometry(), COUNT = 90000, V = PHONE ? [[-0.037, 0], [0.037, 0], [0, 1]] : [[-0.03, 0], [0.03, 0], [-0.022, 0.5], [0.022, 0.5], [0, 1]]; // phones: a blade is about 2 points wide and 14 high there, so one triangle of the same area does
  blade.setAttribute('position', new T.Float32BufferAttribute(V.flatMap(([x, y]) => [x, y, 0]), 3)); blade.setIndex(PHONE ? [0, 1, 2] : [0, 1, 2, 2, 1, 3, 2, 3, 4]); blade.setAttribute('normal', new T.Float32BufferAttribute(V.flatMap(() => [0, 1, 0]), 3));
  // The blades lie in cells of 4.75 m, near and far ones apart, so that only cells inside the picture are drawn. They travel with the camera, so which place a cell has changes: see W.graze.
  const CELLS = PHONE ? 6 : 16 /* phones: fewer orders count more than fewer blades */, ROWS = PHONE ? [-8, -12] : [-7] /* phones: where the far land may begin (core/view/view.js: BEHIND); a row lies wholly on one side of that */, WIDE = PATCH / CELLS, sorted = Array.from({length: CELLS * (ROWS.length + 1)}, () => []); for (let i = 0; i < COUNT; i++) { const back = rnd(i, 2) ** 1.3, front = rnd(i, 5) < 0.2, x = rnd(i, 1) * PATCH, z = front ? 1.45 + rnd(i, 6) ** 0.7 * 1.72 : -1.2 - back * 17; sorted[Math.min(CELLS - 1, x / WIDE | 0) + ROWS.filter(r => z < r).length * CELLS].push(x, z, 0.14 + rnd(i, 3) ** 1.6 * 0.3, rnd(i, 4) * 6.28); }
  const PLACE = `float gx=mod(spot.x-uCam+${PATCH / 2}.,${PATCH}.)-${PATCH / 2}.+uCam;vec2 gq=vec2(gx,spot.y);`, KEEP = `float keep=(1.-smoothstep(.0,.25,road(gq,gi)))*mix(1.,.55,gi);keep*=mix(.5,1.45,vn(gq*.22+5.))*mix(.6,1.25,vn(gq*1.3));keep*=(1.-arW(gx+(vn(gq)-.5)*4.)*(1.-.45*step(.80,vn(gq*1.1+9.))))*(1.-smoothstep(.05,.25,arF(gx))*step(gq.y,-1.7))*(1.-arP(gx)*step(gq.y,-1.5))*(1.+.25*arN(gx))*(1.+arL(gx)*(.35+.55*step(gq.y,-1.7)*vn(gq*.3+vec2(uTime*.25*uWind,0.))));`, HUE = 'vG=grassCol(gq)*mix(.75,1.2,fract(spot.w*7.1));vG=mix(vG,vG*vec3(1.35,1.15,.8),step(.82,fract(spot.w*2.3))*.7);';
  const lawnLight = `${PLACE}float gi=inTown(gx);${KEEP}vec3 vG;${HUE}hue=vG;held=keep;at=vec3(gx,spot.z*keep*.5,spot.y);glow=vec3(1.,1.05,.5)*uSunCol*.07;`;
  const standard = () => new T.MeshStandardMaterial({side: T.DoubleSide, roughness: 0.8, envMapIntensity: 0.5}), blades = PHONE ? bladeSheet({scene, uniforms: shared, lit: standard(), head: `uniform float uTime,uWind,uCam,uTownL,uTownR;uniform vec3 uSunCol;${GROUND}`, body: meadow ? meadow.meadowLight(lawnLight) : lawnLight}) : null; // blades.js: phones light each blade once
  const grassOf = (m, tag, blades) => inject(m, tag, s => {
    if(FINE){
      s.vertexShader='uniform float uFine;\n'+s.vertexShader;
      s.fragmentShader=`
        uniform float uFine,uCool,uBlood;
        uniform vec2 uLocal;
        vec3 redGrass(vec3 c){
          float lit=dot(c,vec3(.28,.55,.17));
          return mix(c,lit*vec3(1.35,.35,.30),uBlood*.84);
        }\n`+s.fragmentShader;
    }
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 spot;varying vec3 vG;varying float vT;uniform float uTime,uWind,uCam,uTownL,uTownR;uniform vec3 uPlayer;${GROUND}${FINE ? gardenLight : ""}${blades?.vertex || ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>
      ${PLACE}${blades && meadow ? meadow.skipLawn : ''}${blades ? 'vec4 blade=bladeOf();float keep=blade.a;' : `float gi=inTown(gx);${KEEP}`}keep*=1.-smoothstep(29.,37.,abs(gx-uCam));
      float c=cos(spot.w*.5-1.5),n2=sin(spot.w*.5-1.5);if(keep<.34)keep=0.;${FINE ? "keep*=1.-.19*uFine;" : ""}float hh=spot.z*keep,lean=(fract(spot.w*3.7)-.5)*1.1;transformed=vec3(position.x*c,position.y*hh,position.x*n2);
      float bend=position.y*position.y;float gust=vn(vec2(gx*.16-uTime*.8,spot.y*.2))-.4;
      vec2 away=vec2(gx,spot.y)-uPlayer.xz;float push=(1.-smoothstep(.2,.8,length(away)))*step(uPlayer.y,.4);
      transformed.x+=bend*hh*(gust*.6*uWind+.10+lean);transformed.z+=bend*hh*(fract(spot.w*5.3)-.5)*.9;transformed.x+=bend*push*.25*sign(away.x);transformed.y*=1.-push*.45;transformed+=vec3(gx,hh<.01?-9.:0.,spot.y);
      vT=position.y;${blades ? 'vG=blade.rgb;' : HUE}${FINE ? `
      if(uFine>0. && arN(gx)>.01)vG+=uFine*poolAt(gq)*(.11+.26*vT);` : ''}`); if (blades) Object.assign(s.uniforms, blades.uniforms); if (blades) { s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;varying float vT;').replace('#include <color_fragment>', FINE ? 'diffuseColor.rgb=vG*mix(.42,1.38,vT);if(uFine>0.)diffuseColor.rgb=mix(diffuseColor.rgb,vG*mix(.44,.62,vT)+vec3(.031,.046,.042)*uLocal.x+vec3(.003,.023,.028)*uCool,uFine);if(uBlood>0.)diffuseColor.rgb=redGrass(diffuseColor.rgb);' : 'diffuseColor.rgb=vG*mix(.42,1.38,vT);'); return; }
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;varying float vT;uniform vec3 uSunCol;').replace('#include <color_fragment>', 'diffuseColor.rgb=vG*mix(.42,1.38,vT);').replace('#include <opaque_fragment>', 'outgoingLight+=diffuseColor.rgb*vec3(1.,1.05,.5)*uSunCol*.10*vT;\n#include <opaque_fragment>').replace('#include <normal_fragment_begin>', T.ShaderChunk.normal_fragment_begin.replace(/float faceDirection = [^;]+;/, 'float faceDirection = 1.0;'));
    if(FINE)s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>', `
      if(uFine>0.){
        vec3 soft=(outgoingLight-totalSpecular*.93)*.62+diffuseColor.rgb*.075*uSunCol+vec3(.031,.046,.042)*uLocal.x+vec3(.003,.023,.028)*uCool;
        outgoingLight=mix(outgoingLight,soft,uFine);
        if(uBlood>0.)outgoingLight=redGrass(outgoingLight);
      }
      #include <opaque_fragment>`);
  }), full = grassOf(standard(), 'grass'), grassMat = blades ? grassOf(new T.MeshBasicMaterial({side: T.DoubleSide, userData: {blades: true}}), 'grass-lit', blades) : full; W.grass = new T.Group(); scene.add(W.grass); Object.defineProperty(W.grass, 'material', {get: () => full, set: m => { for (const o of W.grass.children) o.material = m === full ? grassMat : m; }}); // the title screen gives it another one
  sorted.forEach((spots, i) => { const g = PHONE ? bunch(blade, spots) : instances(blade, spots); const m = new T.Mesh(g, grassMat); blades?.part(m, spots); m.userData = {all: spots.length / 4, x: (i % CELLS + 0.5) * WIDE, far: i >= CELLS, span3: PHONE && [ROWS[i / CELLS | 0] ?? -99, ROWS[(i / CELLS | 0) - 1] ?? 99]}; m.receiveShadow = true; m.frustumCulled = false; m.matrixAutoUpdate = false; m.layers.set(1); W.grass.add(m); });
  W.thick = k => { for (const m of W.grass.children) m.geometry.instanceCount = Math.round(m.userData.all * k); }; // k: how much of the grass, 0 to 1
  W.graze = (x, near = 99, far = 99) => { for (const m of W.grass.children) { const d = ((m.userData.x - x + PATCH / 2) % PATCH + PATCH) % PATCH - PATCH / 2; m.visible = Math.abs(d) < (m.userData.far ? far : near) + WIDE / 2 + 0.6;
    if (PHONE && meadow && m.visible && Math.abs(d) < (PATCH - WIDE) / 2 && meadow.meadowCell(x + d, WIDE / 2)) m.visible = false;
  } }; // how far to each side the picture reaches at the near and the far grass
  W.lay = (x, r = 1e4) => { const at = v => { let n = 0; while (n < xs.length - 1 && xs[n] < v) n++; return n; }, one = (zs.length - 1) * 6, a = Math.max(0, at(x - r) - 1), b = Math.min(xs.length - 1, at(x + r) + 1); gg.setDrawRange(a * one, (b - a) * one); }; // the stretch of ground in the picture

  /* ---------- river ---------- */
  const water = W.water = new Reflector(new T.PlaneGeometry(1300, 115, 1, 1), {textureWidth: 960, textureHeight: 540, clipBias: 0.02, multisample: 0, shader: {name: 'River',
    uniforms: {color: {value: null}, tDiffuse: {value: null}, textureMatrix: {value: null}, uTime: shared.uTime, deep: {value: new T.Color('#1b5a5c')}, shallow: {value: new T.Color('#5f9a80')}, glint: {value: new T.Color('#ffffff')}, fogColor: {value: new T.Color()}, sunD: shared.uSunDir, uGlobe: shared.uGlobe, uTownL: shared.uTownL, uTownR: shared.uTownR},
    vertexShader: 'uniform mat4 textureMatrix;varying vec4 vUv4;varying vec3 vW;void main(){vUv4=textureMatrix*vec4(position,1.);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform sampler2D tDiffuse;uniform vec3 deep,shallow,glint,fogColor,sunD;uniform float uTime,uTownL,uTownR;varying vec4 vUv4;varying vec3 vW;${GROUND}
      float hgt(vec2 p){float t=uTime*.5;return vn(vec2(p.x*.4-t*.30,p.y*1.1))+.28*vn(vec2(p.x*1.1-t*.45,p.y*2.6+t*.12))+.06*vn(p*vec2(3.1,7.)+vec2(-t*.7,t*.2));}
      void main(){vec2 p=vW.xz;if(p.y<2.&&arF(p.x)<.004)discard;float t=uTime,e=.07,aw=arW(p.x+(vn(p*.6)-.5)*5.),an=arN(p.x),af=arF(p.x)*step(p.y,2.);float h=hgt(p);vec2 n=vec2(hgt(p+vec2(e,0.))-h,hgt(p+vec2(0.,e))-h)/e;float dist=length(cameraPosition-vW);n*=.055/(1.+dist*.012)*(1.-.92*aw)*(1.-.45*af);
        vec4 uv=vUv4;uv.x+=n.x*.30*uv.w;uv.y+=n.y*.34*uv.w;vec3 refl=texture2DProj(tDiffuse,uv).rgb;
        float shore=p.y+.25*sin(p.x*.8)+.2*sin(p.x*.31);float near=1.-smoothstep(3.4,7.2,shore);near=max(near,smoothstep(27.,31.,p.y));near=mix(near,.35+.5*vn(p*.4),af);
        vec3 v=normalize(cameraPosition-vW),nn=normalize(vec3(-n.x,1.,-n.y));float fres=.10+.78*pow(max(0.,1.-max(dot(v,nn),0.)),3.2);vec3 c=mix(mix(deep,shallow,near*.75)*glint*mix(vec3(1.),vec3(.85,1.15,.8),af),refl,clamp(fres+.12*af,0.,.92));c*=mix(vec3(1.),vec3(.55,.72,1.),an*.6);
        vec3 hv=normalize(v+sunD);c+=glint*pow(max(dot(nn,hv),0.),420.)*5.;
        float line=smoothstep(.07,.0,abs(shore-3.42-.10*sin(t*.9+p.x*.6)-.12*vn(p*2.)))*.22*vn(p*vec2(6.,9.)+t*.2);c=mix(c,glint*.9,line*(1.-aw));
        if(aw>.01){float k=vn(p*vec2(.5,.9)),cr=min(abs(vn(p*.9+7.)-.5),abs(vn(p*1.7+2.)-.5)*1.6);vec3 ice=mix(vec3(.24,.42,.55),vec3(.46,.63,.74),k)*glint;ice=mix(ice,refl,clamp(fres*.75+.10,0.,.7));ice=mix(ice,vec3(.80,.90,.97)*glint,smoothstep(.016,.003,cr)*.6);float dr=smoothstep(.50,.64,vn(p*vec2(.28,.75)+11.)+.16*vn(p*2.3)-.06+.35*smoothstep(4.6,3.2,shore));ice=mix(ice,vec3(.80,.87,.95)*glint,dr*.95);c=mix(c,ice,aw);}
        c=mix(c,fogColor,smoothstep(60.,240.,dist)*.8);gl_FragColor=vec4(c,1.);}`}});
  for (const k of ['uTime', 'uTownL', 'uTownR']) water.material.uniforms[k] = shared[k]; water.material.uniforms.sunD = shared.uSunDir; water.material.uniforms.uGlobe = shared.uGlobe; // the reflector copies its settings, these must stay live
  if(FINE){
    const m=water.material;
    for(const k of ['uFine','uEmber','uBlood','uPools','uLocal'])m.uniforms[k]=shared[k];
    m.uniforms.townLight=townLight;
    m.uniforms.sunRadiance=shared.uSunCol;
    m.uniforms.disc=sky.u.sunD;
    m.uniforms.mirrorScale={value:1};
    // The warm path of the sun on the canal, at every hour the sun is up (level.js sets its strength).
    m.uniforms.daySun=sky.u.daySun; m.uniforms.daySunColor=sky.u.daySunColor; m.uniforms.sunPath=W.sunPath={value:0};
    // Keep an unmodified entry point for the title's own wave and lamp treatment.
    m.userData.evening=`uniform sampler2D tDiffuse;uniform float mirrorScale;uniform vec3 deep,shallow,glint,fogColor,sunD,sunRadiance;uniform float uTime,uTownL,uTownR;${poolsGLSL}varying vec4 vUv4;varying vec3 vW;${GROUND}
      float hgt(vec2 p){float t=uTime*.5;return vn(vec2(p.x*.65-t*.30,p.y*1.25))+.32*vn(vec2(p.x*1.37-t*.45,p.y*3.1+t*.12))+.078*vn(p*vec2(3.5,8.)+vec2(-t*.7,t*.2));}
      void main(){vec2 p=vW.xz;if(p.y<2.&&arF(p.x)<.004)discard;float t=uTime,e=.07,aw=arW(p.x+(vn(p*.6)-.5)*5.),an=arN(p.x),af=arF(p.x)*step(p.y,2.);float h=hgt(p);vec2 n=vec2(hgt(p+vec2(e,0.))-h,hgt(p+vec2(0.,e))-h)/e;float dist=length(cameraPosition-vW);n*=.055/(1.+dist*.012)*(1.-.92*aw)*(1.-.53*af);
        n*=1.-.24*townLight.y;
        vec4 uv=vUv4;uv.x+=n.x*.21*uv.w;uv.y+=n.y*.197*uv.w*mirrorScale;vec2 coord=uv.xy/uv.w;
        vec3 refl=texture2D(tDiffuse,coord).rgb;
        ${PHONE?'':`// Stretch reflected highlights along the wave slope.
        vec2 spread=vec2(.0016,(.0016+.021*abs(n.y))*mirrorScale);
        refl=.5*refl+.25*(texture2D(tDiffuse,coord+spread).rgb+texture2D(tDiffuse,coord-spread).rgb);`}
        float shore=p.y+.25*sin(p.x*.8)+.2*sin(p.x*.31);float near=1.-smoothstep(3.4,7.2,shore);near=max(near,smoothstep(27.,31.,p.y));near=mix(near,.35+.5*vn(p*.4),af);
        vec3 v=normalize(cameraPosition-vW),nn=normalize(vec3(-n.x,1.,-n.y));float fres=.0204+.9796*pow(1.-clamp(dot(v,nn),0.,1.),5.);
        float bank=1.-smoothstep(3.2,4.55,shore);
        // At grazing angles even a fine capillary wave reflects the sky.
        // Keep the absorption layer dark enough to see the image through it.
        vec3 bed=mix(deep*vec3(.32,.54,.75),shallow*vec3(.35,.68,.59),near);
        bed=mix(bed,shallow*.34,.57);
        bed=bed*(.74+.19*smoothstep(.35,.8,h))+vec3(.046,.070,.062);
        bed=mix(bed,vec3(.026,.12,.166),an);
        vec3 pool=refl/(1.+refl);
        if(p.y<2.){
          // The inland pool sits under the canopy. Its bed follows the hour,
          // and glints from the exposed canal cannot reach it.
          vec3 silt=mix(deep,shallow,.28*near)*glint*vec3(.33,.40,.16);
          vec3 pond=silt+pool*vec3(.45,1.23,.49)*(.2+.49*fres);
          if(uBlood>0.)pond=mix(pond,vec3(pond.r+.63*pond.g,.26*pond.g,.52*pond.b),uBlood);
          gl_FragColor=vec4(pond/(1.+2.2*pond),1.);
          return;
        }
        // Soft ripple footprint, with the lamp and mushroom highlights intact.
        float peak=max(refl.r,max(refl.g,refl.b));
        refl/=1.+.11*peak;
        float coverage=mix(.46,.93,fres)*(.84+.16*near);
        vec3 c=mix(bed*glint,refl,coverage);
        c*=mix(vec3(1.),vec3(.77,1.05,1.22),an);
        if(townLight.y>0.)c*=mix(vec3(1.),vec3(.71,.86,1.),townLight.y*(1.-smoothstep(.10,.9,peak)));
        c+=an*vec3(.44,.67,.61)*refl*smoothstep(.085,.45,refl.b);
        vec3 hv=normalize(v+sunD);float nh=clamp(dot(nn,hv),0.,1.);
        float rough=.00095+.00064*smoothstep(.0,.08,length(n));
        float glitter=rough/(1.+rough-nh*nh);
        // Keep the reflected sky subdued among the lily pads.

        c*=1.-bank*.35*(1.-af);
        c+=sunRadiance*glitter*glitter*.65*(1.-bank);
        c+=glint*pow(max(0.,h-.05),6.)*.021*near;
        float line=smoothstep(.07,.0,abs(shore-3.42-.10*sin(t*.9+p.x*.6)-.12*vn(p*2.)))*.22*vn(p*vec2(6.,9.)+t*.2);c=mix(c,glint*.9,line*(1.-aw));
        if(aw>.01){
          float crack=min(abs(vn(p*.9+7.)-.5),abs(vn(p*1.7+2.)-.5)*1.6);
          vec3 ice=mix(vec3(.27,.46,.61)*glint,refl,.39+.45*fres);
          ice=mix(ice,vec3(.80,.90,.97)*glint,(1.-smoothstep(.003,.016,crack))*.48);
          float drift=vn(p*vec2(.28,.75)+11.)+.16*vn(p*2.3)+.29*bank;
          ice=mix(ice,vec3(.80,.87,.95)*glint,smoothstep(.57,.74,drift)*.87);
          c=mix(c,ice,aw);
        }
        if(uBlood>0.){
          // Preserve the ripple contrast and bright lamp reflections.
          vec3 wine=c*vec3(1.2,.39,.39)+vec3(.043,.001,.004);
          wine.r+=.30*max(c.g,c.b);
          c=mix(c,wine,uBlood*(1.-.84*smoothstep(.15,.83,c.r)));
        }
        c=mix(c,fogColor,smoothstep(60.,240.,dist)*.8);gl_FragColor=vec4(c,1.);}`;
    const wave=m.userData.evening.slice(m.userData.evening.indexOf('float hgt('))
      .replaceAll('hgt(', 'ripple(').replaceAll('sunD','disc').replace('void main()', 'void twilight()');
    m.fragmentShader=`uniform vec2 townLight;uniform float uFine,mirrorScale;uniform vec3 sunRadiance,disc;
      ${poolsGLSL}`+m.fragmentShader.replace('void main()', 'void ordinary()')+wave+`
      uniform vec3 daySun,daySunColor;uniform float sunPath;
      void sunlit(){
        vec3 look=vW-cameraPosition;
        // Where a mirror would show the disc, drawn out by the waves into short flat strokes.
        float across=look.x/max(.01,-look.z)-daySun.x, t=uTime*.5;
        vec2 p=vW.xz;
        float wave=vn(vec2(p.x*2.1-t*.45,p.y*7.5+t*.34))+.45*vn(vec2(p.x*4.6+t*.5,p.y*17.-t*.5));
        float wide=.034+.030*smoothstep(4.,16.,p.y);
        across+=.06*(vn(vec2(p.y*1.7+t*.3,3.))-.5);
        float path=exp(-across*across/(wide*wide));
        float stroke=smoothstep(.70,1.05,wave+.14*path);
        gl_FragColor.rgb+=sunPath*daySun.z*daySunColor*vec3(1.,.74,.42)*path*(.022+.46*stroke)*smoothstep(3.9,5.1,p.y);
      }
      void main(){
        if(uFine<=0.)ordinary();
        else if(uFine>=1.)twilight();
        else{
          ordinary();vec4 day=gl_FragColor;twilight();
          gl_FragColor=mix(day,gl_FragColor,uFine);
        }
        if(sunPath>0.)sunlit();
      }`;
  }
  water.rotation.x = -Math.PI / 2; water.position.set(300, LAND.water, 25.5); scene.add(water); water.renderOrder = 4;
  // What the water mirrors is drawn before the picture, not in the middle of it: Apple's graphics cards would have to put the half-made picture aside and fetch it back.
  const reflect = water.onBeforeRender; water.onBeforeRender = () => {}; const swapped = [], wide = new T.Frustum(), eye = new T.Matrix4();
  // Not where nobody sees the water: above the clouds, and wherever a film looks past it. (On a first visit the drawing for a mirror that was not even in the picture stopped the zeppelin for 0.6 s.)
  const seen = camera => { for (let o = water; o; o = o.parent) if (!o.visible) return false; return wide.setFromProjectionMatrix(eye.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)).intersectsObject(water); };
  W.mirror = (renderer, camera) => { water.updateMatrixWorld(); camera.updateMatrixWorld(); if (!seen(camera)) return;
    scene.traverseVisible(o => { if (PHONE && small(o)) { o.castShadow = false; hidden.push(o, o.layers.mask); o.layers.mask = 0; return; } const far = o.isMesh && !o.isSkinnedMesh && o.layers.mask & 1 && o.geometry.userData.coarse; if (far) { swapped.push(o, o.geometry); o.geometry = far; } }); // one version coarser: ripples hide the difference
    reflect.call(water, renderer, scene, camera); for (let i = 0; i < swapped.length; i += 2) swapped[i].geometry = swapped[i + 1]; swapped.length = 0; for (let i = 0; i < hidden.length; i += 2) hidden[i].layers.mask = hidden[i + 1]; hidden.length = 0; };
  // Smaller than 40 cm to each side (bottles, rods, cords): on a phone nobody sees their shadow or their reflection.
  const hidden = [], small = o => { if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || o === water) return false; const u = o.userData; if (u.small === undefined) { const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); u.small = !g.isInstancedBufferGeometry && g.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis() < 0.4 && o.matrixWorld.getMaxScaleOnAxis() > 0.5; } return u.small; };

  /* ---------- planting ---------- */
  const BOSS_LAND = (LINES[LAST] - 100) * 0.05; // metres
  const chunks = []; // {g, x, from: the first and last metre at which it shows, wild: hidden inside the town}
  const talls = []; // the front row of tall trees: each one goes with the road tree next to it
  let off = 0; const gnd = (x, z) => groundAt(x + off, z), at = (k, x) => weigh(k, x + off), inside_ = (x, z, m) => inPassage(x + off, z, m); // off: 0, or `twin` while the copy is planted
  const strips = step => { const l = []; for (let x = LAND.from; x < LAND.twinTo; x += step) if (x < LAND.to) l.push([x, 0]); else if (x >= LAND.twinFrom) l.push([x - LAND.twin, LAND.twin]); return l; };
  const plant = (names, cx, o = {}) => { for (const [name, list] of Object.entries(names)) { if (!list.length) continue; if (off) for (const e of list) e.x += off; const g = many(name, list, o.lod || 0, {shadow: o.shadow}); if (o.layer) g.traverse(m => m.layers.set(o.layer)); scene.add(g); for (const m of g.children) m.matrixAutoUpdate = false; chunks.push({g, x: cx + off, r: o.r || 400, wild: !!o.wild, fine: !!o.fine}); } };
  const put = (o, name, e) => (o[name] ||= []).push(e);
  // Keep the distant crowns below the sun's lower rim in the side view.
  // Vary the skyline with the grove, and leave the title copy and boss alone.
  const crown = (name, tree) => {
    if (!off && tree.x < BOSS_LAND) {
      const slope = .116 + .030 * rnd(tree.x, tree.z);
      const top = 4.6 + (21.5 - tree.z) * slope;
      const height = M[name].leaf[0].boundingBox.max.y * tree.s;
      tree.tall = Math.min(tree.tall, Math.max(.54, (top - tree.y) / height));
    }
    return tree;
  };
  // Woods behind the town, in groves, thinner in places so the hills and the castle show.
  for (const [cx, o] of strips(40)) { off = o;
    const near = {}, mid = {}, far = {}, wet = (x, z) => at('flood', x) > 0.1 && z > -27 && z < 0;
    for (let i = 0; i < 44; i++) {
      const x = cx + rnd(i, cx) * 40, d = rnd(i + 7, cx + 3), z = -15.5 - d * d * 80, open = Math.sin(x * 0.07 + 2) + Math.sin(x * 0.19 + z * 0.05); if (open > -0.15 && z > -62 && at('forest', x) < 0.5 || wet(x, z) || !off && x > BOSS_LAND && z > -46 /* no trees behind the boss (Arnaud, 2026-12-25), only the far hills */ || at('plain', x) > 0.4 && (z > -52 || i % 2)) continue;
      const pick = rnd(i, cx + 5), grove = Math.sin(x * 0.045 + 1), k = pick < 0.44 + grove * 0.2 ? 'wood-a' : pick < 0.8 ? 'wood-b' : 'wood-c', s = (z > -30 ? 0.42 : 0.55) + rnd(i, 8) * 0.32;
      put(z > -19 ? near : z > -46 ? mid : far, k, crown(k, {x, y: gnd(x, z) - 0.15, z, s, tall: 0.9 + rnd(i, 9) * 0.3, turn: rnd(i, 10) * 6.28}));
    }
    // No trees on the near side of the water (Arnaud, 2026-12-23): in a narrow window the camera stood among them during the boss fight.
    const slope = {}; for (let i = 0; i < 42; i++) { const x = cx + rnd(i, cx + 110) * 40, z = -13 - rnd(i, cx + 111) * 26, k = ['tuft-b', 'flower-d', 'bush-b', 'flower-c', 'tuft-b', 'bush-a', 'flower-a', 'bush-c', 'rock-b'][Math.floor(rnd(Math.floor(x / 4), Math.floor(z / 4) + i % 3) * 9)]; if (wet(x, z) || at('winter', x) > 0.4 && /flower|tuft/.test(k) && i % 3 || at('plain', x) > 0.4 && /bush|rock/.test(k) && i % 7) continue; put(slope, k, {x, y: gnd(x, z) - 0.05, z, s: (/tuft|flower/.test(k) ? 1.5 : k === 'rock-b' ? 0.8 : 1.0) + rnd(i, 112) * 0.6, turn: rnd(i, 113) * 6.28}); }
    // A few tall pointed trees between the round crowns on the hill behind the town. They come on top of the others: none is moved.
    if (!off) { const spires = {}; for (const [x, z, s, tall] of SPIRES) if (x >= cx && x < cx + 40) put(spires, 'wood-b', {x, y: gnd(x, z) - 0.15, z, s, tall, turn: x * 1.7}); plant(spires, cx + 20, {lod: 1, r: 180}); }
    plant(slope, cx + 20, {r: 75, layer: 1}); plant(near, cx + 20, {lod: 0, shadow: true, r: 130}); plant(mid, cx + 20, {lod: 1, r: 180}); plant(far, cx + 20, {lod: 2});
  }
  // Meadow: flowers in drifts, tall grass, bushes and stones. Between the houses the wild ones make room.
  const FL = ['flower-c', 'flower-b', 'flower-a', 'flower-d'];
  for (const [cx, o] of strips(12)) { off = o; const G = at('forest', cx + 6), L = at('plain', cx + 6);
    const back = {}, front = {}, big = {}, shore = {};
    for (let i = 0; i < 40; i++) { const x = cx + rnd(i, cx + 60) * 12, z = -5 - rnd(i, cx + 61) ** 1.25 * 10.5, drift = Math.sin(x * 0.42 + z * 0.8) + Math.sin(x * 0.13 - z * 0.5 + 2) + L * 0.45; let k = drift > 0.7 ? FL[Math.floor(rnd(Math.floor(x / 14), 1) * 4)] : drift < -0.5 ? '' : i % 3 ? 'tuft-a' : 'tuft-b'; if (G > 0.5) k = i % 4 === 0 ? 'bush-b' : i % 4 === 1 ? 'tuft-b' : ''; if (!k || at('flood', x) > 0.1 || inside_(x, z) || at('winter', x) > 0.4 && (/flower/.test(k) || i % 2) || at('night', x) > 0.4 && i % 2) continue; put(back, k, {x, z, y: gnd(x, z) - 0.02, s: 0.8 + rnd(i, 62) * 0.5, turn: rnd(i, 63) * 6.28}); }
    for (let i = 0; i < 9; i++) { const x = cx + rnd(i, cx + 70) * 12, z = 1.95 + rnd(i, cx + 71) * 0.85; const k = i % 5 === 0 ? 'flower-c' : 'tuft-a'; if (at('winter', x) > 0.4 && (i % 5 === 0 || i % 3)) continue; put(front, k, {x, z, y: gnd(x, z) - 0.02, s: 0.5 + rnd(i, 72) * 0.25, turn: rnd(i, 73) * 6.28}); }
    for (let i = 0; i < 3; i++) { const x = cx + rnd(i, cx + 80) * 12, z = -7.6 - rnd(i, cx + 81) * 8, k = ['bush-a', 'bush-b', 'rock-a', 'bush-c', 'bush-a', 'rock-b', 'bush-b'][Math.floor(rnd(i, cx + 82) * 7)]; if (at('flood', x) > 0.1 || inside_(x, z, 2) || L > 0.4 && i) continue; put(big, k, {x, z, y: gnd(x, z) - 0.05, s: (k === 'rock-b' ? 0.6 : 0.75) + rnd(i, 83) * 0.4, turn: rnd(i, 84) * 6.28}); }
    for (let i = 0; i < 9; i++) { const c = cx + rnd(Math.floor(i / 3), cx + 90) * 12, x = c + (i % 3) * 0.45, z = 3.9 + rnd(i, cx + 91) * 0.6; if (rnd(Math.floor(i / 3), cx + 92) > 0.6) continue; put(shore, 'reeds', {x, z, y: -0.98, s: 0.62 + rnd(i, 93) * 0.25, turn: i}); }
    for (let i = 0; i < 3; i++) if (rnd(i, cx + 95) < 0.55 && at('winter', cx + 6) < 0.3 && at('flood', cx + 6) < 0.5) put(shore, 'lily', {x: cx + rnd(i, cx + 96) * 12, z: 5.2 + rnd(i, 97) * 2.6, y: LAND.water + 0.015, s: 1 + rnd(i, 98) * 0.6, turn: i * 2});
    for (let i = 0; i < 3; i++) put(shore, 'rock-a', {x: cx + rnd(i, cx + 99) * 12, z: 3.7 + rnd(i, cx + 100) ** 2 * 3, y: -0.95, s: 0.7 + rnd(i, 101) * 0.6, turn: i * 3 + cx});
    if (at('flood', cx + 6) > 0.5) for (let i = 0; i < 12; i++) { const c = cx + rnd(Math.floor(i / 4), cx + 120) * 12, x = c + (i % 4) * 0.42, z = (i < 8 ? -4.6 : -10.5) - rnd(i, cx + 121) * 1.6; put(shore, 'reeds', {x, z, y: -1.0, s: 0.75 + rnd(i, 122) * 0.3, turn: i}); if (i % 3 === 0) put(shore, 'lily', {x: cx + rnd(i, cx + 123) * 12, z: -5.4 - rnd(i, cx + 124) * 9, y: LAND.water + 0.015, s: 1 + rnd(i, 125) * 0.7, turn: i * 2}); }
    // Forest: tall trunks in rows right behind the road, the nearest ones thin enough to look through. Each strip goes when the town reaches it.
    if (G > 0.3) { const tall = {}, deep = {}; for (let i = 0; i < 9; i++) { const x = cx + (i + 0.15 + rnd(i, cx + 130) * 0.7) * 12 / 9, row = i % 3, z = -7.4 - row * 2.9 - rnd(i, cx + 131) * 1.8; if (inside_(x, z, 5)) continue;
      const name = ['wood-b', 'wood-a', 'wood-c', 'wood-a', 'wood-b'][Math.floor(rnd(i, cx + 132) * 5)];
      const tree = {x, z, y: gnd(x, z) - 0.15, s: 0.72 + row * 0.12 + rnd(i, 133) * 0.22, tall: 1.04 + rnd(i, 134) * 0.2, turn: rnd(i, 135) * 6.28};
      put(row ? deep : tall, name, crown(name, tree));
    }
      const from = chunks.length; plant(tall, cx + 6, {lod: 0, shadow: true, r: 60, wild: true}); Object.entries(tall).forEach(([name, list], i) => talls.push({g: chunks[from + i].g, name, list, off: list.map(() => false)})); plant(deep, cx + 6, {lod: 1, shadow: true, r: 75, wild: true}); }
    plant(back, cx + 6, {layer: 1, r: 34, wild: true, fine: true}); plant(front, cx + 6, {layer: 1, r: 34, fine: true}); plant(big, cx + 6, {r: 60, wild: true, shadow: true}); plant(shore, cx + 6, {r: 50});
  }
  off = 0;
  // Landmarks: things to remember a place by.
  const marks = W.marks = []; const mark = (name, x0, z, o = {}) => { if (x0 < LAND.twinFrom - 8 && home(x0 + LAND.twin) === x0 && x0 > 60 && x0 < 270) mark(name, x0 + LAND.twin, z, o); const x = x0 > LAND.to ? x0 : moved(x0); if (x === null) return; /* the copy for the title keeps the old places */ if (z > -26 && x < LAND.to && clears(name, x)) return; const g = still(name, 1); g.position.set(x, groundAt(x, z) - (o.sink || 0), z); g.rotation.y = o.turn || 0; g.scale.setScalar(o.s || 1); scene.add(g); marks.push({g, x, wild: !!o.wild}); };
  // The level starts at a cliff: rocks and a big tree close the road behind the yard.
  const room = (HALL?.room || 0) * 0.05; // the music hall stands before it
  for (const [x, z, t, k] of [[-38.5, -0.5, 1.57, 1.25], [-41, -9, 1.2, 1.5], [-46, 4, 1.7, 1.3]]) mark('cliff-a', x - room, z, {turn: t, s: k, sink: 0.5}); mark('rock-c', -33.6 - room, -4.6, {turn: 1, sink: 0.2}); mark('rock-c', -33.8 - room, 2.2, {turn: 2.4, s: 0.7, sink: 0.2});
  mark('tree-landmark', -37 - room, -18.5); mark('tree-landmark', 58, -19, {turn: 2, s: 0.95}); mark('tree-landmark', -92, -9.5, {turn: 1.2, wild: true}); mark('tree-landmark', 131, -9.5, {turn: 0.4, wild: true}); mark('tree-landmark', -138, -12, {turn: 3});
  mark('ruin-dome', -106, -17, {turn: 0.3, wild: true}); mark('ruin-dome', 120, -19, {turn: -0.5}); mark('ruin-arch', 95, -8.2, {turn: 0.25, wild: true}); mark('ruin-arch', -126, -8.6, {turn: -0.3}); mark('ruin-arch', 158, -9, {turn: 0.15}); for (const [x, z] of [[88, -6.2], [101, -7], [-97, -6.6], [-119, -6.4], [114, -7], [150, -6.6], [164, -7]]) mark('ruin-column', x, z, {turn: x, wild: true}); mark('statue', 91, -5.2, {turn: 0.2, wild: true}); mark('statue', -101, -5.2, {turn: -0.2, wild: true});
  for (const [x, z, t, s] of [[-131, -24, 0.2, 1], [138, -23, -0.3, 1.1], [172, -21, 0.4, 1.2], [-152, -19, 0.1, 1.2], [20, -44, 0, 1.6], [-70, -40, 0.4, 1.5], [84, -38, -0.2, 1.4], [190, -15, -0.4, 1.3]]) mark('cliff-a', x, z, {turn: t, s, sink: 0.4}); for (const [x, z] of [[-86, -7.5], [106, -7.4], [144, -8], [-133, -7.6], [172, -7.5]]) mark('rock-c', x, z, {turn: x * 1.7, sink: 0.15, wild: true});

  // The far land: every stretch of road has its own thing to remember it by, so you know how far you are.
  for (const [n, x, z, o] of [['statue', 172, -5.4, {turn: 0.2}], ['ruin-dome', 208, -10.5, {turn: 0.4}], ['ruin-column', 201, -6.8, {}], ['ruin-column', 215, -7, {turn: 2}], ['tree-landmark', 233, -10, {turn: 1.7}], ['cliff-a', 222, -20, {turn: 0.3, s: 1.3, sink: 0.4}], ['ruin-arch', 243, -8.4, {turn: -0.2}], ['statue', 246, -5.3, {turn: -0.25}],
    ['cliff-a', 262, -14, {turn: -0.2, s: 1.2, sink: 0.4}], ['rock-c', 270, -7.5, {turn: 1, sink: 0.15}], ['tree-landmark', 283, -11, {turn: 0.8}], ['ruin-arch', 288, -8.5, {turn: 0.2}], ['ruin-arch', 294, -8.7, {turn: 0.2}], ['ruin-arch', 300, -8.5, {turn: 0.2}], ['ruin-column', 305.5, -7, {}], ['ruin-dome', 318, -18, {turn: -0.4, s: 1.2}],
    ['cliff-a', 331, -13, {turn: 0.2, s: 1.3, sink: 0.4}], ['cliff-a', 341, -20, {turn: -0.3, s: 1.6, sink: 0.4}], ['ruin-column', 346, -6.6, {turn: 1}], ['ruin-column', 352, -7.2, {turn: 2}], ['ruin-dome', 362, -11, {turn: 0.2, s: 1.15}], ['statue', 356, -5.3, {turn: 0.2}], ['statue', 368, -5.3, {turn: -0.2}], ['ruin-column', 378, -6.8, {}],
    ['tree-landmark', 388, -13, {turn: 2.6}], ['cliff-a', 403, -7, {turn: -1.3, s: 1.4, sink: 0.5}], ['cliff-a', 408, 2, {turn: -1.6, s: 1.3, sink: 0.5}], ['cliff-a', 398, -20, {turn: -0.6, s: 1.7, sink: 0.4}]]) mark(n, x, z, o);

  // Trees that can be cut stand along the road. Inside the town they move behind its wall.
  const D = new T.Object3D(), KIND = {oak: 'tree-a', teal: 'tree-b', gold: 'tree-a', pink: 'tree-c'}, road = {}; for (const k of ['tree-a', 'tree-b', 'tree-c', 'stump']) { road[k] = many(k, [], 0, {max: 90, shadow: true, wide: true}); scene.add(road[k]); }
  const shown = new T.Matrix4(), partner = (x, list) => list.reduce((b, t) => !b || Math.abs(X(t.x) - x) < Math.abs(X(b.x) - x) ? t : b, null), gone = (e, list) => { const t = partner(e.x, list); return !!t?.cut && Math.abs(X(t.x) - e.x) < 2.4; };
  const thin = list => { for (const o of talls) o.list.forEach((e, i) => { const off = gone(e, list); if (off === o.off[i]) return; o.off[i] = off; D.position.set(e.x, e.y, e.z); D.rotation.set(0, e.turn, 0); D.scale.set(e.s, e.s * e.tall, e.s); D.updateMatrix(); if (off) shown.makeScale(0, 0, 0); else shown.copy(D.matrix); for (const m of o.g.children) { m.setMatrixAt(i, shown); m.instanceMatrix.needsUpdate = true; } }); };
  const treeZ = (x, r) => (x > ARENA ? -6.2 : -3.3) - r * 2.6; // further back where the boss walks: they stood in its hands
  W.trees = (list, hidden) => { thin(list); const n = {}; list.forEach((o, i) => { const k = o.cut ? 'stump' : KIND[o.kind.slice(5)], inside = hidden(o.x), r = rnd(i, 60); if (o.cut && inside) return; D.position.set(X(o.x), 0, inside ? -12.6 - r * 3 : treeZ(o.x, r)); D.position.y = groundAt(D.position.x, D.position.z); D.rotation.set(0, r * 6.28, 0); D.scale.setScalar(o.cut ? 1 : 0.86 + rnd(i, 61) * 0.2); D.updateMatrix(); (n[k] ||= []).push([D.position.x, D.matrix.clone()]); }); grown = n; W.stand(); };
  meadow?.plant(W, scene, groundAt, treeZ, blades);
  // Only the trees near enough to be in the picture, or to throw a shadow into it, are drawn.
  let grown = {}, stood = [0, 1e4]; W.stand = (x = stood[0], r = stood[1]) => { stood = [x, r]; for (const k in road) { let n = 0; for (const [at, matrix] of grown[k] || []) if (Math.abs(at - x) < r) { for (const m of road[k].children) m.setMatrixAt(n, matrix); n++; } for (const m of road[k].children) { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; } } };

  // A tree that was just cut falls over: it gives way slowly, hits the ground 1.1 s later (when the sound does), then sinks away.
  const falling = []; W.fell = (o, i, side, all = []) => { for (const w of talls) w.list.forEach((e, n) => { if (w.off[n] || partner(e.x, all) !== o || Math.abs(X(o.x) - e.x) >= 2.4) return; const g = still(w.name, 1); g.position.set(e.x, e.y, e.z); g.rotation.order = 'ZYX'; g.rotation.y = e.turn; g.scale.set(e.s, e.s * e.tall, e.s); scene.add(g); falling.push({g, t: -0.45, side}); }); const g = still(KIND[o.kind.slice(5)], 0), r = rnd(i, 60), z = treeZ(o.x, r); g.position.set(X(o.x), groundAt(X(o.x), z), z); g.rotation.order = 'ZYX'; g.rotation.y = r * 6.28; g.scale.setScalar(0.86 + rnd(i, 61) * 0.2); scene.add(g); falling.push({g, t: 0, side}); };
  W.falls = dt => { for (const f of [...falling]) { f.t += dt; const k = clamp01(f.t / 1.1), bounce = f.t > 1.1 ? 0.05 * Math.exp(-(f.t - 1.1) * 6) * Math.abs(Math.sin((f.t - 1.1) * 14)) : 0; f.g.rotation.z = -f.side * (1.5 * k ** 3 - bounce); if (f.t > 1.9) f.g.position.y -= dt * 1.5; if (f.t > 3.6) { scene.remove(f.g); falling.splice(falling.indexOf(f), 1); } } };

  /* ---------- pollen by day, fireflies by night ---------- */
  { const N = 32, p = new Float32Array(N * 3); for (let i = 0; i < N; i++) p.set([rnd(i, 1) * 50, 0.4 + rnd(i, 2) * 3.4, -9 + rnd(i, 3) * 11], i * 3); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3));
    W.motes = new T.Points(g, new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: {uTime: shared.uTime, uCam: shared.uCam, uNight: shared.uNight, high: {value: 720}}, vertexShader: 'uniform float uTime,uCam,uNight,high;varying float a;void main(){vec3 p=position;float k=p.x*7.3;p.x=mod(p.x+uTime*.12+sin(uTime*.3+k)*.5-uCam+25.,50.)-25.+uCam;p.y+=sin(uTime*.4+k)*.25;vec4 m=modelViewMatrix*vec4(p,1.);a=mix(.22,smoothstep(.1,.9,sin(uTime*1.1+k*3.)*.5+.5),uNight)*(1.-smoothstep(20.,25.,abs(p.x-uCam)));gl_Position=projectionMatrix*m;gl_PointSize=mix(.035,.09,uNight)*high/-m.z*1.6;}',
      fragmentShader: 'uniform float uNight;varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(mix(vec3(1.,.95,.75),vec3(1.5,1.7,.5),uNight)*smoothstep(1.,.0,d)*smoothstep(1.,.2,d)*a,1.);}'})); W.motes.frustumCulled = false; W.motes.layers.set(1); scene.add(W.motes); }

  /* ---------- mountains, far away on every side ---------- */
  W.far = new T.Group(); W.far.scale.y = 0.62; scene.add(W.far);
  const farMat = o => new T.MeshBasicMaterial({vertexColors: true, fog: false, ...o}); W.farMats = [];
  function range(radius, high, n, seed, base, snow, haze, rows) {
    const pos = [], c = [], a = new T.Color(base), w = new T.Color(snow), h = new T.Color(haze), q = new T.Color(), at = (i, j) => { // a jagged ring, lit on its left faces
      i %= n; const t = i / n * Math.PI * 2, saw = k => 1 - Math.abs(((t * k / 6.2832 + seed * 0.37) % 1) * 2 - 1), peak = high * (0.2 + 0.5 * saw(9) ** 1.25 * (0.55 + 0.45 * Math.sin(t * 3 + seed)) + 0.24 * saw(23) + 0.12 * saw(61) + 0.05 * rnd(i, seed)), f = j / (rows - 1), rib = saw(47 + 0) * 0.35 + 0.65 * (1 - Math.abs(((t * 29 / 6.2832 + f * 1.6 * Math.sin(i * 0.07 + seed) + seed) % 1 + 1) % 1 * 2 - 1)), out = radius - (1 - f) * 130 - rib * 26 * f * (1 - f) * 4 + (rnd(i, j + seed) - 0.5) * 7 * (j && j < rows - 1 ? 1 : 0); return [Math.sin(t) * out, -14 + f * Math.max(8, peak), -Math.cos(t) * out, peak]; };
    for (let i = 0; i < n; i++) for (let j = 0; j < rows - 1; j++) { const A = at(i, j), B = at(i + 1, j), E = at(i, j + 1), F = at(i + 1, j + 1);
      for (const tri of [[A, B, E], [B, F, E]]) { const u = new T.Vector3(...tri[1].slice(0, 3)).sub(new T.Vector3(...tri[0].slice(0, 3))), v = new T.Vector3(...tri[2].slice(0, 3)).sub(new T.Vector3(...tri[0].slice(0, 3))), nn = u.cross(v).normalize(), y = (tri[0][1] + tri[1][1] + tri[2][1]) / 3, light = clamp01(0.5 + nn.y * 0.4 - nn.x * 0.36 * Math.sign(-tri[0][2] || 1) + nn.z * 0.12);
        q.copy(a).multiplyScalar(0.72 + light * 0.5); if (snow && y > high * 0.36 + (rnd(i, j + 5) - 0.5) * high * 0.12 - light * high * 0.1) q.copy(w).multiplyScalar(0.55 + light * 0.42); q.lerp(h, clamp01(1 - (y + 8) / (high * 0.55)) * 0.75); q.lerp(h, 0.28); for (const p of tri) { pos.push(p[0], p[1], p[2]); c.push(q.r, q.g, q.b); } } }
    const mat = farMat({side: T.DoubleSide}), parts = PHONE ? 12 : 1, step = Math.ceil(n / parts) * (rows - 1) * 18; W.farMats.push(mat); // phones: the ring in pieces, so that what lies beside and behind the camera isn't drawn
    for (let i = 0; i < pos.length; i += step) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos.slice(i, i + step), 3)); g.setAttribute('color', new T.Float32BufferAttribute(c.slice(i, i + step), 3)); const m = new T.Mesh(g, mat); m.frustumCulled = parts > 1; W.far.add(m); }
  }
  range(620, 104, 330, 1.3, '#7d9ab4', '#cfdde6', '#c3dbe2', 13); range(500, 74, 300, 7.7, '#7ba3a6', '#c9dadf', '#bcd6d8', 11); range(400, 40, 220, 4.1, '#6f9468', null, '#b4cfc2', 7);

  /* ---------- the floating castle and its airship ---------- */
  const haze = {value: new T.Color('#cfeaf2')}, hazeAmount = {value: 0.35}, first = {value: 0}, cosy = {value: 0}, air = s => { Object.assign(s.uniforms, {haze, hazeAmount, first, cosy}); s.vertexShader = s.vertexShader.replace('void main() {', 'varying float vHigh;void main() {vHigh=position.y;'); s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform vec3 haze;uniform float hazeAmount,first,cosy;varying float vHigh;void main() {').replace('#include <lights_fragment_begin>', 'totalEmissiveRadiance*=mix(vec3(1.),vec3(1.05,.50,.09),cosy);\n#include <lights_fragment_begin>').replace('#include <opaque_fragment>', 'outgoingLight+=diffuseColor.rgb*vec3(1.4,.95,.45)*first*smoothstep(11.6,12.4,vHigh)*(1.-smoothstep(15.4,16.2,vHigh));outgoingLight=mix(outgoingLight,haze,hazeAmount*(1.-.4*smoothstep(0.,30.,vHigh)));\n#include <opaque_fragment>'); };
  const box = M.castle.solid[0].boundingBox, inner = still('castle', 0, {solid: solid({tag: 'castle', fog: false, patch: air, detail: 0.6}), leaf: leaves({tag: 'castle', still: true, fog: false, patch: air}), glass: glass({tag: 'castle', fog: false}), shadow: false}); inner.traverse(m => { m.receiveShadow = false; }); inner.position.y = -box.min.y - (box.max.y - box.min.y) * 0.38; const cs = 140 / (box.max.y - box.min.y); inner.scale.setScalar(cs); inner.position.multiplyScalar(cs);
  W.castle = new T.Group(); W.castle.add(inner); W.castle.userData = {haze, hazeAmount, first, cosy, box, relod: n => relod(inner, n)}; scene.add(W.castle);

  // near: how far things are drawn; 1 is everything, less is less
  W.update = (x, inside, near = 1, coarse = 0, behind = 0, more = 0) => { // more: metres further to each side, in the ending's flight
    if (x >= LAND.twinFrom) townLight.value.set(0, 0); // The title has its own lights.
    for (const c of chunks) { const d = Math.abs(c.x - x); c.g.visible = d < (c.fine ? c.r * near * (1 + behind * 0.5) : c.r) + more && !(c.wild && inside(c.x)); }
    for (const m of marks) { const d = Math.abs(m.x - x); m.g.visible = d < 170 + more && !(m.wild && inside(m.x)); relod(m.g, (d < 30 ? 0 : d < 70 ? 1 : 2) + coarse); }
  };
  // Phones: the plants of all stretches of road that are in the picture go into one drawing order for each kind, not one for each stretch: about 230 orders fewer in every two pictures. The stretches themselves are only kept as lists.
  // W.sees(z): how far to each side the camera looks at the depth z, set by view.js; null = not known, then everything near enough is drawn.
  W.sees = null;
  if (PHONE) {
    const pools = new Map(), own = g => { const q = new T.BufferGeometry(); q.index = g.index; Object.assign(q.attributes, g.attributes); q.boundingSphere = g.boundingSphere; q.boundingBox = g.boundingBox; q.groups = g.groups; q.drawRange = g.drawRange; q.userData = {...g.userData}; if (g.userData.coarse) q.userData.coarse = own(g.userData.coarse); return q; }; /* the same points under another name: two orders that share their points would undo each other's settings in every picture */ let dirty = true;
    for (const c of chunks) { scene.remove(c.g); for (const m of c.g.children) { const key = [m.geometry.uuid, m.material.uuid, m.layers.mask, m.castShadow].join(); if (!pools.has(key)) pools.set(key, {from: m, list: [], room: 0, last: '-'}); const q = pools.get(key); q.list.push({c, m}); q.room += m.count; } }
    for (const q of pools.values()) { const m = q.one = new T.InstancedMesh(own(q.from.geometry), q.from.material, q.room); m.name = q.from.name; m.castShadow = q.from.castShadow; m.receiveShadow = q.from.receiveShadow; m.layers.mask = q.from.layers.mask; m.frustumCulled = false; m.matrixAutoUpdate = false; m.count = 0; m.visible = false; scene.add(m); }
    const gather = x => {
      for (const q of pools.values()) {
        const more = q.from.castShadow ? 15 : 7, on = q.list.filter(({c, m}) => { if (!c.g.visible) return false; const s = m.boundingSphere; return !W.sees || !s || Math.abs(s.center.x - x) < s.radius + W.sees(s.center.z - s.radius) + more; }), sig = on.map(e => q.list.indexOf(e)).join(); // more: the picture moves on before the next look, and shadows fall into it from outside
        if (sig === q.last && !dirty) continue; q.last = sig; let n = 0; const to = q.one.instanceMatrix; for (const {m} of on) { to.array.set(m.instanceMatrix.array.subarray(0, m.count * 16), n * 16); n += m.count; }
        if (n && q.from.name === 'leaf') nearFirst(to.array, n); q.one.count = n; q.one.visible = n > 0; to.clearUpdateRanges(); if (n) { to.addUpdateRange(0, n * 16); to.needsUpdate = true; }
      } dirty = false; };
    const update = W.update, trees = W.trees; let at = 0; W.update = (x, ...o) => { update(x, ...o); gather(at = x); }; W.trees = (...o) => { trees(...o); dirty = true; gather(at); }; // cut trees take the thin ones beside them along
  }
  return W;
}
