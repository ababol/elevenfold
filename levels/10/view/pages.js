// The silk pages of rules/silk.js as cloth: they hang turned a little to the camera, sway, are pushed aside by Sella so that she never disappears behind them, and an arrow tears a real hole.
//   const P = makePages(scene);   P.update(pages, x of the camera in metres, dt)
import * as T from 'three';
import {X, Y, rnd, clamp01} from './kit.js';
import {solid, shared} from './mat.js';
import {M} from './models.js';
import {silkWind} from './griffin-wind.js';
import {pageLift} from './change.js';
const TURN = -0.72, HOLE = 0.8, HIGH = 6.6, SHOWN = 9;
// One torn rim: tongues of silk that curl away from the hole to both sides, and loose threads. Used until the level has its own models rent-a, rent-b, rent-c.
function torn(seed) {
  const p = [], c = [], ix = []; let n = 0; const tone = [[1, 0.93, 0.78], [0.93, 0.8, 0.66], [0.62, 0.42, 0.44]];
  for (let i = 0; i < 46; i++) { const a = (i + rnd(i, seed) * 0.8) / 46 * 6.283, thread = i % 3 === 2, r0 = edge(a, seed) * HOLE, long = thread ? 0.32 + rnd(i, seed + 1) * 0.5 : 0.16 + rnd(i, seed + 2) ** 2 * 0.6, wide = thread ? 0.012 : 0.05 + rnd(i, seed + 3) * 0.06, side = rnd(i, seed + 4) < 0.62 ? 1 : -1, curl = (thread ? 0.34 : 0.2) * (0.4 + rnd(i, seed + 5)), bend = (rnd(i, seed + 6) - 0.5) * 0.7, N = 5;
    for (let j = 0; j <= N; j++) { const t = j / N, r = r0 - 0.05 + long * t, w = wide * (1 - t) ** 0.8 + 0.003, b = a + bend * t * t * 0.4, z = side * (0.03 + curl * Math.sin(t * 2.6)); for (const s of [-1, 1]) { p.push(Math.cos(b) * r - Math.sin(b) * s * w, Math.sin(b) * r + Math.cos(b) * s * w, z); const k = tone[thread ? 0 : j < 2 ? 0 : 1]; c.push(...k.map(v => v * (0.86 + 0.2 * rnd(i, 9)))); } if (j) ix.push(n - 2, n - 1, n, n, n - 1, n + 1); n += 2; } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
const edge = (a, seed) => 1 + 0.03 * Math.sin(a * 5 + seed * 3.1); // the same outline in the shader
const EDGE = 'float hem(float a,float s){return 1.+.03*sin(a*5.+s*3.1);}', CUT = `{for(int i=0;i<6;i++){vec4 h=uHole[i];if(h.z>.01){vec2 q=vP.xy-h.xy;float turn=mod(h.w,100.),a=atan(q.y,q.x)-turn*2.;float r=length(q)/(${HOLE.toFixed(2)}*h.z*hem(a,floor(h.w*.01)));if(r<1.)discard;tear=min(tear,r);}}}`;
const BEND = `if(uFold>0.){float f=abs(position.y-uFold);transformed.z+=.75*exp(-f*1.1)-.35;}{float low=1.-clamp(position.y/${HIGH.toFixed(1)},0.,1.),c=1.-pow(abs(position.x)/2.4,2.)*.35;transformed.z+=low*low*uFlap*1.1*c+low*.06*sin(uTime*.9+position.y*1.2+position.x*.7+uSeed)*c;
 // Pin a band around each cut so the loose silk can billow without carrying the rim.
 if(uGustBend!=0.){
   float push=uGustBend*low*(1.55-.55*low)*c;
   for(int i=0;i<6;i++)if(uHole[i].z>0.)push*=smoothstep(.95,2.4,abs(position.y-uHole[i].y));
   transformed.x+=.75*push;
   transformed.z-=.66*push;
 }
 float by=exp(-pow((position.x-uMe.x)/1.35,2.))*(1.-smoothstep(uMe.y+1.5,uMe.y+3.4,position.y))*uMe.w;transformed.z=mix(transformed.z,min(transformed.z,uMe.z-.55),by);}`;
export function makePages(scene) {
  const sets = [], rims = [0, 1, 2].map(i => M['rent-' + 'abc'[i]]?.solid[0] || torn(i)), rimMat = new T.MeshStandardMaterial({vertexColors: true, side: T.DoubleSide, roughness: 0.62, emissive: '#ffe2bd', emissiveIntensity: 0.16, envMapIntensity: 0.7});
  const make = () => {
    const root = new T.Group(), sway = new T.Group(), u = {uHole: {value: [0, 1, 2, 3, 4, 5].map(() => new T.Vector4())}, uGustBend: {value: 0}, uFlap: {value: 0}, uSeed: {value: 0}, uFold: {value: 0}, uMe: {value: new T.Vector4(0, 0, 0, 0)}, uTime: shared.uTime};
    const mat = solid({tag: 'silkpage', side: T.DoubleSide, patch: s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('void main()', 'uniform vec4 uHole[6];uniform float uGustBend,uFlap,uSeed,uFold;uniform vec4 uMe;\nvoid main()').replace('#include <project_vertex>', BEND + '\n#include <project_vertex>');
      s.fragmentShader = s.fragmentShader.replace('void main()', `uniform vec4 uHole[6];uniform float uFold;${EDGE}\nvoid main()`).replace('#include <color_fragment>', `float tear=9.;${CUT}\n#include <color_fragment>\n diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.86,.68),smoothstep(1.16,1.02,tear)*.85);if(uFold>0.){float f=abs(vP.y-uFold);diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.95,.34,.36),vec3(1.,.62,.36),smoothstep(1.16,1.02,tear)*.9+smoothstep(.05,.02,f)*.8);diffuseColor.rgb*=1.-.35*exp(-f*7.);}`).replace('#include <opaque_fragment>', 'outgoingLight+=diffuseColor.rgb*uSunCol*.10;\n#include <opaque_fragment>'); }});
    const dark = new T.MeshDepthMaterial({depthPacking: T.RGBADepthPacking, side: T.DoubleSide}); dark.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;uniform vec4 uHole[6];uniform float uGustBend,uFlap,uSeed,uFold,uTime;uniform vec4 uMe;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;' + BEND); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP;uniform vec4 uHole[6];${EDGE}`).replace('#include <clipping_planes_fragment>', `float tear=9.;${CUT}\n#include <clipping_planes_fragment>`); }; dark.customProgramCacheKey = () => 'silkpagedepth';
    for (const g of M.page.solid) { const m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.customDepthMaterial = dark; m.frustumCulled = false; sway.add(m); }
    const rim = [0, 1, 2, 3, 4, 5].map(() => { const m = new T.Mesh(rims[0], rimMat); m.castShadow = false; m.visible = false; sway.add(m); return m; }); root.add(sway); root.rotation.y = TURN; scene.add(root); return {root, sway, u, rim, of: null};
  };
  const at = new T.Vector3();
  return {sets, update(pages, x, dt) {
    const list = pages.filter(g => Math.abs(X(g.x) - x) < 27).sort((a, b) => Math.abs(X(a.x) - x) - Math.abs(X(b.x) - x)).slice(0, SHOWN);
    for (const s of sets) if (s.of && !list.includes(s.of)) s.of = null;
    for (const g of list) if (!sets.some(s => s.of === g)) { const s = sets.find(s => !s.of) || (sets.push(make()), sets.at(-1)); s.of = g; }
    for (const s of sets) {
      const g = s.of; s.root.visible = !!g; if (!g) continue; s.root.position.set(X(g.x), 0, 0); const lift = pageLift(g) + HIGH * g.up * g.up * (3 - 2 * g.up); s.sway.position.y = lift; s.u.uFlap.value += (g.flap - s.u.uFlap.value) * (1 - Math.exp(-dt * 9)); s.u.uSeed.value = g.seed;
      s.u.uGustBend.value = g.boss ? silkWind(boss, g) : 0;
      s.root.updateMatrixWorld(true); const me = s.root.worldToLocal(at.copy(shared.uPlayer.value)); s.u.uFold.value = g.fold ? Y(g.fold) + 0 : 0; s.u.uMe.value.set(me.x, me.y - lift, me.z, clamp01((2.1 - Math.abs(me.z)) / 0.7) * clamp01((2.4 - Math.abs(me.x)) / 0.8));
      for (let i = 0; i < 6; i++) { const h = g.holes[i], v = s.u.uHole.value[i], r = s.rim[i]; r.visible = !!h; if (!h) { v.set(0, 0, 0, 0); continue; } const y = Y(h.y), k = Math.max(0.01, h.open); v.set(0, y, k, h.kind * 100 + h.turn); const low = 1 - clamp01(y / HIGH), M4 = s.u.uMe.value, by = Math.exp(-(((0 - M4.x) / 1.35) ** 2)) * (1 - clamp01((y - M4.y - 1.5) / 1.9)) * M4.w, z = low * low * s.u.uFlap.value * 1.1; r.geometry = rims[h.kind]; r.position.set(0, y, z + (Math.min(z, M4.z - 0.55) - z) * by); r.scale.set(h.turn > 3.14 ? -k : k, k, k); }
    }
  }};
}
