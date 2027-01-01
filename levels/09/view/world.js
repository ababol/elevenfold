// The land of Aurora Works: the flat road on the rim of a giant brass wheel, its teeth in black ink that mirrors, terraces where the town and the camp stand, bare trees and a dark city of turning gears behind.
// Same shape as level 1's view/world.js: makeWorld() returns W with trees(), fell(), falls(), update() ... for view.js.
import {createLiquid} from '../water/canal-water.js';
import * as T from 'three';
import {X, S, rnd, lerp, clamp01, smooth} from './kit.js';
import {FINE, PHONE, shared, solid, fineGround} from './mat.js';
import {split} from './parts.js';
import {M, still, many, relod, mats, MAT} from './models.js';
import {loadGlb} from './glb.js';
import {LOOK} from './areas.js';
import {FILES, pair} from './art.js';

export const LAND = {from: -44 - 31 * Math.PI / 2 /* one piece of the rim more */, to: 317, water: -0.42, cast: 4.9}; // cast: how far out anglers throw (view/pastimes.js)
export const NATURE = ['rock-a', 'rock-b'];
export const SPOUTS = []; // no water falls into this canal
export const CANAL = {from: 2.05, to: 15.5, water: -0.32, bed: -1.7};
export const groundAt = () => 0;
const BACK = -11.6, TILE = 31 * Math.PI / 2, LAKE = -1.15; // how far back the terraces reach; how long one piece of Astra's rim is once it is rolled out straight; how low the ink lies behind the road
const TREES = ['breach', 'snag'];
export async function loadLand(onPart) {
  await loadGlb(FILES.land, '', onPart); pair(M);
  for (const k of TREES) split(k, 'trunk', k + '-top', k + '-stump');
}
/* ---------- terraces behind the road: where the town reaches, and at the camp ---------- */
const CAMP_END = [1080, 1400];
export const PIECES = (() => {
  const stops = [...new Set([-1180, -700, ...LINES, ...CAMP_END])].sort((a, b) => a - b), out = [];
  for (let i = 0; i < stops.length - 1; i++) { const a = stops[i], b = stops[i + 1], n = Math.max(1, Math.round((b - a) / 240)), camp = a >= CAMP_END[0] && b <= CAMP_END[1]; for (let k = 0; k < n; k++) out.push({a: lerp(a, b, k / n), b: lerp(a, b, (k + 1) / n), camp, line: LINES.findIndex(l => b <= l), flat: camp || b <= LINES[0] ? 1 : 0}); }
  return out;
})();

export function makeWorld(scene, sky) {
  const W = {}; scene.add(sky.mesh); mats();
  // Names the shared view asks for; the canal here is W.canal.
  W.lay = W.thick = W.graze = W.follow = () => {}; W.grass = {geometry: {}}; W.water = {material: {uniforms: Object.fromEntries(['fogColor', 'deep', 'shallow', 'glint'].map(k => [k, {value: new T.Color()}]))}, getRenderTarget: () => ({setSize() {}})}; W.farMats = []; W.far = new T.Group(); shared.uMoss.value.set(LOOK.overgrow);
  W.ground = new T.Group();
  const D = new T.Object3D(), row = (name, list, o = {}) => { // many of one model, each with its own place, turn and size [x, y, z] for size
    const g = new T.Group(); for (const p of ['solid', 'glass']) { const q = M[name][p][Math.min(o.lod || 0, M[name][p].length - 1)]; if (!q) continue; const m = new T.InstancedMesh(q, o[p] || MAT[p], Math.max(1, list.length)); list.forEach((e, i) => { D.position.set(e.x, e.y || 0, e.z || 0); D.rotation.set(0, e.turn || 0, 0); D.scale.set(...(e.size || [e.s || 1, e.s || 1, e.s || 1])); D.updateMatrix(); m.setMatrixAt(i, D.matrix); }); m.count = list.length; m.castShadow = p === 'solid' && o.shadow !== false; m.receiveShadow = true; m.computeBoundingSphere(); if (o.layer) m.layers.set(o.layer); g.add(m); } scene.add(g); return g; };

  /* ---------- the road, and the terraces behind it ---------- */
  const plate = new T.MeshStandardMaterial({roughness: 0.5, metalness: 0.1, envMapIntensity: 0.9}); plate.onBeforeCompile = s => { Object.assign(s.uniforms, shared);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW,vN1;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;vN1=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray;uniform sampler2DArray uDetail;uniform float uStage,uFrom,uSpread,uTownR;varying vec3 vW,vN1;float gR,gM;float ph(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
      vec3 dt(float l,vec2 p){return texture(uDetail,vec3(p,l)).rgb;}
      // One tile pattern for each level of the town: copper planks, slabs of dark iron, then stars of brass
      vec3 tiles(vec2 p,float s,out float r,out float m){float g=dt(2.,p*.5).b*2.;r=.5;m=0.;vec2 z=s<.5?vec2(.52,2.9):s<1.5?vec2(1.45,.72):vec2(1.1,1.1);vec2 q=p/z;float rw=s<.5?floor(q.x):floor(q.y);if(s<.5)q.y+=mod(rw,2.)*.5;else if(s<1.5)q.x+=mod(rw,2.)*.5;vec2 f=abs(fract(q)-.5),id=floor(q);float e=min((.5-f.x)*z.x,(.5-f.y)*z.y),k=ph(id);
        vec3 c=s<.5?mix(vec3(.115,.085,.055),vec3(.19,.135,.085),k)*dt(4.,s<.5?p.yx*.55+k*7.:p).b*2.:mix(vec3(.055,.10,.115),vec3(.10,.165,.18),k)*mix(1.,g,.8);
        if(s>1.5){vec2 a=(fract(p/1.1)-.5)*1.1;float st=min(max(abs(a.x)*2.2,abs(a.y)),max(abs(a.y)*2.2,abs(a.x)));float b=smoothstep(.36,.345,st)*(s>2.5?1.:.0),ln=smoothstep(.02,.008,abs(st-.36));c=mix(c,s>2.5?vec3(.10,.30,.30)*g:c,b);m=ln;c=mix(c,vec3(.80,.56,.27),ln);}
        float gap=smoothstep(.030,.012,e);m=max(m,gap*(s>.5?1.:0.));c=mix(c,s<.5?vec3(.03,.03,.035):vec3(.52,.36,.19),gap);r=mix(.46,.34,m);return c;}`)
      .replace('#include <color_fragment>', `if(vN1.y>.5){vec2 q=vW.xz;float s=abs(q.x)<uSpread?uStage:uFrom;if(q.x>uTownR+.1)s=0.;diffuseColor.rgb=tiles(q,s,gR,gM);float rim=min(q.y+11.6,-1.5-q.y);float edge=smoothstep(.17,.14,rim);gM=max(gM,edge);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.56,.27),edge);}
        else{float b=smoothstep(.03,.02,abs(abs(vW.y+.45)-.36));gM=b;gR=.45;diffuseColor.rgb=mix(vec3(.035,.055,.07),vec3(.62,.42,.22),b)*(vN1.y<-.5?.5:1.);}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gM*.8;'); };
  fineGround(plate);
  for (const q of PIECES) { const w = (q.b - q.a) * S, deep = -1.5 - BACK, m = new T.Mesh(new T.BoxGeometry(w, 0.9, deep), plate); m.position.set((q.a + q.b) / 2 * S, -0.47, (-1.5 + BACK) / 2); m.receiveShadow = true; scene.add(m); q.slab = m; }
  let first = true, snap = false; W.snap = v => { snap = v; }; W.deck = dt => { const wall = edge(1); for (const q of PIECES) { const want = q.camp || q.b <= wall ? 1 : 0; q.flat = first || snap ? want : q.flat + Math.max(-dt * 0.7, Math.min(dt * 0.7, want - q.flat)); const k = smooth(0, 1, q.flat); q.shown = k > 0.001; q.slab.position.y = -0.47 - (1 - k) * 2.2; } first = false; };
  // The road: Astra's rim of the wheel, rolled out straight, teeth and all
  const road3 = []; for (let x = LAND.from + TILE / 2; x < LAND.to + TILE / 2; x += TILE) { const g = still('rim', 1); g.position.set(x, 0, 0); scene.add(g); road3.push({g, x}); }

  /* ---------- the canal of black ink in front, and a dark still lake of it behind the road ---------- */
  const canal = W.canal = createLiquid(T, {preset: 'ink', x: (LAND.from + LAND.to) / 2, length: LAND.to - LAND.from, farZ: CANAL.from, nearZ: CANAL.to, y: CANAL.water, own: false, most: [960, 640]}); canal.mesh.renderOrder = 5; canal.mesh.layers.set(1); scene.add(canal.mesh);
  // A few broken gold crests follow the sun across the existing mirror.
  // Use the surface's own ripples, including those from falling objects.
  const ink = canal.mesh.material;
  ink.uniforms.uEvening = shared.uEvening;
  ink.uniforms.worksSun = sky.u.sunD;
  ink.uniforms.uWorksDay = shared.uWorksDay;
  ink.fragmentShader = 'uniform vec3 worksSun,uEvening;uniform float uWorksDay;\n' +
    ink.fragmentShader.replace('colour*=.69', `
      if(uWorksDay>0.){
        float across=eye.x*worksSun.z-eye.z*worksSun.x+.032*wave+.024*slope.x;
        float path=1.-smoothstep(.0,.062,abs(across));
        float fleck=smoothstep(.02,.46,wave+.22*slope.y);
        // Keep the rolled edge of the curtain in the gaps in the mirror.
        colour+=vec3(.001,.036,.023)*uWorksDay*(.4+.56*nearBank+.3*wave);
        colour+=vec3(.92,.56,.18)*uWorksDay*path*path*(.105+fleck*fleck);
      }
      // Plum in the troughs, with amber still mirrored on the crests.
      float trough=uEvening.z*(1.-smoothstep(.016,.14,colour.g));
      colour*=1.-vec3(.31,.0,.0)*trough;
      colour+=vec3(.0,.005,.024)*trough;
      colour.r*=1.-(.25*uEvening.x+.44*uEvening.y)*(1.-smoothstep(.024,.18,colour.r));
      // Leave the coloured shadows intact under long lamp reflections.
      colour*=1.+dot(uEvening,vec3(.28,.23,.47))*smoothstep(.028,.22,colour.r+colour.g);
      colour.g+=.003*uEvening.x;
      ${PHONE ? `colour*=1.-vec3(.07,.17,.35)*dot(uEvening,vec3(1.));` : ''}
      colour*=.69`);
  const lake = new T.Mesh(new T.PlaneGeometry(700, 150).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({color: '#0a1a24', roughness: 0.22, metalness: 0.55, envMapIntensity: 1.1})); lake.position.set((LAND.from + LAND.to) / 2, LAKE, -76.4); lake.renderOrder = 6; lake.receiveShadow = true; fineGround(lake.material); scene.add(lake);
  // Keep the near bank in the shadow of the rim, with the blue of the
  // open sky farther out. Use view depth on both phone and desktop.
  const ground = lake.material.onBeforeCompile;
  lake.material.onBeforeCompile = function (shader, renderer) {
    ground.call(this, shader, renderer);
    shader.uniforms.uWorksDay = shared.uWorksDay;
    shader.fragmentShader = 'uniform float uWorksDay;\n' + shader.fragmentShader.replace('#include <opaque_fragment>', `
      if(uWorksDay>0.){
        float openWater=smoothstep(40.,61.,vViewPosition.z);
        vec3 lakeBlue=outgoingLight*vec3(.15,.41,.19)+openWater*vec3(.014,.067,.129);
        outgoingLight=mix(outgoingLight,lakeBlue,uWorksDay);
      }
      #include <opaque_fragment>`);
  };
  let drop = 1; W.wet = (dt, x) => { canal.update(dt); W.deck(dt); if ((drop -= dt) < 0) { drop = 1.4 + Math.random() * 2.4; canal.ripple(x + (Math.random() - 0.5) * 24, 4.4 + Math.random() * 5, 0.14 + Math.random() * 0.2); } };

  /* ---------- the city of gears: great wheels that turn slowly in the ink, stacks between them, dark shapes far away ---------- */
  const marks = W.marks = [], far3 = (() => { const m = new T.MeshBasicMaterial({color: '#fff', vertexColors: false, fog: true}); return m; })();
  const mark = (name, x, y, z, o = {}) => {
    if (name === 'wheel' && x > 244 && z > -30) { o.dark = D2; z = -44; }
    const g = new T.Group(), q = still(name, 1, o.dark ? {solid: o.dark} : {});
    g.position.set(x, y, z); g.rotation.set(o.tilt || 0, o.turn || 0, 0);
    g.scale.setScalar(o.s || 1); g.add(q);
    const near = z > -30;
    if (near && o.spin) g.userData.live3 = true; // phones: drawn anew for every picture, or its teeth show twice (core/view/backdrop.js). The ones far away turn by less than a point meanwhile
    if (name === 'wheel' && (!o.dark || z > -30) && o.pier !== false) {
      const b = still('pier', near ? 0 : 1, o.dark ? {solid: o.dark} : {});
      for (const m of b.children) m.castShadow = false;
      g.add(b);
    }
    scene.add(g);
    for (const m of q.children) m.castShadow = false;
    // The highest gears wind down into the canal by day. Reserve the
    // bottom of the solar arc at the normal road camera height and depth.
    const tip = name === 'stack' ? 19.27 : name === 'cog' ? 1.05 : 6.62;
    const ceiling = 4.1 + (.114 - .018 * rnd(x, 81)) * (21.5 - z);
    const travel = near && x > 236 ? 0 : Math.max(0, y + g.scale.y * tip - ceiling);
    marks.push({g, q, x, y, travel, near, far: o.r || 80, spin: o.spin || 0, seed: rnd(x, z)});
    return g;
  };
  // Use the silhouette mesh's own normals for the light on the far
  // teeth. A vertex colour suffices at this distance.
  const shade = c => {
    const m = new T.MeshBasicMaterial({color: c});
    m.onBeforeCompile = shader => {
      shader.uniforms.uWorksDay = shared.uWorksDay;
      shader.uniforms.uSunset = shared.uSunset;
      if (FINE) shader.uniforms.uFine = shared.uFine;
      shader.vertexShader = 'uniform float uSunset;' + (FINE ? 'uniform float uFine;' : '') + 'varying vec3 skyline,farSteel;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        vec3 n=normalize(normalMatrix*normal);
        float h=(modelMatrix*vec4(position,1.)).y;
        float ridge=max(0.,n.y-.31*n.x);
        float high=smoothstep(-1.,18.,h);
        skyline=${FINE ? 'uFine' : '0.'}*(vec3(.16,.76,.53)*ridge+vec3(.07,.46,.31)*high-vec3(.28,.31,.16));
        float distanceToMill=-(modelViewMatrix*vec4(position,1.)).z;
        float air=smoothstep(59.,111.,distanceToMill);
        farSteel=mix(vec3(.007,.032,.074),vec3(.029,.086,.165),air);
        farSteel+=vec3(.019,.024,.034)*(ridge+.77*(1.-high));
        // Copper on the teeth that face the setting sun, plum in the shade.
        farSteel=mix(farSteel,mix(vec3(.026,.018,.062),vec3(.105,.044,.092),air)+vec3(.26,.085,.022)*max(0.,.8*n.y-.75*n.x),.9*uSunset);`);
      shader.fragmentShader = 'uniform float uWorksDay; varying vec3 skyline,farSteel;\n' + shader.fragmentShader.replace('#include <fog_fragment>', `
        #include <fog_fragment>
        gl_FragColor.rgb=mix(gl_FragColor.rgb*(1.+skyline),farSteel,uWorksDay);`);
    };
    return m;
  }, D1 = shade('#0c2c44'), D2 = shade('#123b55'); W.cityTones = [D1, D2];
  const behindCrane = x => x>243 || MACHINES.some(v=>Math.abs(X(v)-x)<19);
  for (let i = 0, x = -30; x < LAND.to; i++, x += 27 + rnd(i, 3) * 15) { const up = rnd(i, 2), s = 1.0 + rnd(i, 4) * 0.75; if (i % 3 === 2) mark('stack', x, -7 + up * 4 - 2, -24 - rnd(i, 1) * 10, {dark: behindCrane(x) ? D1 : null, s: 0.55 + rnd(i, 4) * 0.35, turn: rnd(i, 5) * 6.28}); else mark(i % 3 ? 'lift' : 'wheel', x, i % 3 ? LAKE + (up - 0.45) * 5 * s : LAKE + 4 * s, -17 - rnd(i, 1) * 12, {s, dark: behindCrane(x) ? D1 : null, turn: (rnd(i, 5) - 0.5) * 0.7, spin: (i % 2 ? 1 : -1) * (0.05 + 0.05 * rnd(i, 6)) / s}); }
  for (let i = 0, x = -70; x < LAND.to + 60; i++, x += 13 + rnd(i, 13) * 13) { const z = -48 - rnd(i, 11) * 34, dark = z < -64 ? D2 : D1; if (i % 2) mark('stack', x, -11 + rnd(i, 12) * 10, z, {s: 1 + rnd(i, 14) * 0.7, turn: rnd(i, 15) * 6.28, r: 120, dark}); else mark(i % 4 ? 'wheel' : 'lift', x, rnd(i, 12) * 13 - 3, z, {s: 1.4 + rnd(i, 14) * 1.4, r: 120, dark, spin: (rnd(i, 7) > 0.5 ? 1 : -1) * 0.03}); }

  // Two stretches of the shorter road with a look of their own (Arnaud, 2026-12-25): a train of gears that turn in the ink, and a field of chimneys. They stand behind the terraces, so the town can grow in front of them.
  { let x = 98; const at = [[2.3, 0.4], [3.4, 1.7], [1.7, 4.6], [2.9, 1.2], [2.0, 3.9], [3.2, 0.6]]; at.forEach(([r, y], i) => { if (i) { const [q, v] = at[i - 1]; x += Math.sqrt(Math.max(1, (r + q) ** 2 * 0.86 - (y - v) ** 2)); } mark('cog', x, LAKE + y + 0.6, -13.2 - i % 2 * 0.3, {dark:D1, s: r, r: 60, spin: (i % 2 ? 1 : -1) * 0.55 / r}); }); }
  [[213.5, 0.5, 0], [219, 0.72, -2.5], [225.5, 0.56, 1], [231.5, 0.8, -3.5]].forEach(([x, s, y], i) => mark('stack', x, LAKE + y, -15 - i % 2 * 3.5, {dark:D1, s, r: 70, turn: i * 1.7}));

  /* ---------- bare trees that grew through the brass and stand in the ink behind the road. Inside the town they stand behind its terrace ---------- */
  const kindOf = o => TREES[/teal|pink|gold/.test(o.kind) ? 1 : 0], road = {}; for (const k of TREES.flatMap(k => [k, k + '-stump'])) { road[k] = many(k, [], 0, {max: 90, shadow: true, wide: true}); scene.add(road[k]); }
  const sizeOf = i => 0.86 + rnd(i, 61) * 0.36, treeZ = (x, r) => (x > ARENA ? -8.5 : -4.1) - r * 3.4, treeY = r => -0.95;
  let grown = {}, stood = [0, 1e4]; W.treeZ = treeZ; W.trees = (list, hidden) => { grown = {}; list.forEach((o, i) => { const k = kindOf(o) + (o.cut ? '-stump' : ''), inn = inTown(o.x), r = rnd(i, 60); if (o.cut && inn) return; D.position.set(X(o.x), treeY(r), inn ? -14.2 - r * 3 : treeZ(o.x, r)); D.rotation.set(0, r * 6.28, 0); D.scale.setScalar(sizeOf(i)); D.updateMatrix(); (grown[k] ||= []).push([D.position.x, D.matrix.clone()]); }); W.stand(); };
  W.stand = (x = stood[0], r = stood[1]) => { stood = [x, r]; for (const k in road) { let n = 0; for (const [at, matrix] of grown[k] || []) if (Math.abs(at - x) < r) { for (const m of road[k].children) m.setMatrixAt(n, matrix); n++; } for (const m of road[k].children) { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; } } }; // only the trees in the picture
  // A cut tree tips over and sinks into the ink.
  const falling = []; W.fell = (o, i, side) => { const k = kindOf(o) + '-top', g = new T.Group(), m = still(k), r = rnd(i, 60), z = treeZ(o.x, r), s = sizeOf(i); m.rotation.y = r * 6.28; g.add(m); g.position.set(X(o.x), treeY(r) + M[k].pivot[1] * s, z); g.scale.setScalar(s); scene.add(g); falling.push({g, t: 0, side, y: g.position.y}); };
  W.falls = dt => { for (const f of [...falling]) { f.t += dt; const k = clamp01(f.t / 1.2); f.g.rotation.z = -f.side * (1.5 * k ** 3 + Math.max(0, f.t - 1.2) * 0.3); f.g.position.y = f.y + 0.4 * k ** 4 - Math.max(0, f.t - 1.0) ** 2 * 2.4; f.g.position.z -= Math.max(0, f.t - 0.6) * dt * 0.8; if (f.t > 3.6) { scene.remove(f.g); falling.splice(falling.indexOf(f), 1); } } };

  // The trees the bats hang in: one branch reaches over the road (BRANCHES in rules/level.js)
  const perches = BRANCHES.map((x, i) => { const g = still('snag', 0); g.position.set(X(x) + 0.6, -0.95, -3.4); g.rotation.y = 2.4 + rnd(i, 71) * 0.5; g.scale.set(0.95, 1, 0.95); scene.add(g); return {g, x: X(x)}; });

  /* ---------- the air: slow sparks and iron dust ---------- */
  { const N = 110, p = new Float32Array(N * 3); for (let i = 0; i < N; i++) p.set([rnd(i, 1) * 50, -1.5 + rnd(i, 2) * 11, -13 + rnd(i, 3) * 14], i * 3); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3));
    W.motes = new T.Points(g, new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, uniforms: {uTime: shared.uTime, uCam: shared.uCam, clearDay: sky.u.clearDay, high: {value: 720}}, vertexShader: 'uniform float uTime,uCam,high,clearDay;varying float a,h;void main(){vec3 p=position;float k=p.x*7.3;h=fract(k*.37);p.x=mod(p.x-uTime*.10+sin(uTime*.23+k)*.6-uCam+25.,50.)-25.+uCam;p.y=mod(p.y+1.5+uTime*.10,11.)-1.5;vec4 m=modelViewMatrix*vec4(p,1.);a=(.2+.8*pow(sin(uTime*.7+k*3.)*.5+.5,3.))*(1.-smoothstep(20.,25.,abs(p.x-uCam)));a*=1.-clearDay*smoothstep(3.,5.,p.y);gl_Position=projectionMatrix*m;gl_PointSize=.055*(.5+fract(k))*high/-m.z*1.9;}', fragmentShader: 'varying float a,h;void main(){vec2 p=abs(gl_PointCoord-.5)*2.;float d=length(p),s=max(0.,1.-d);float star=s*s+.6*max(0.,1.-p.x*7.)*(1.-p.y)+.6*max(0.,1.-p.y*7.)*(1.-p.x);gl_FragColor=vec4(mix(vec3(.35,1.0,.95),vec3(1.4,.80,.35),step(.6,h))*star,a*.75);}'})); W.motes.frustumCulled = false; W.motes.layers.set(1); W.motes.renderOrder = 20; scene.add(W.motes); }

  W.castle = new T.Group(); W.castle.userData = {haze: {value: new T.Color()}, hazeAmount: {value: 0}, first: {value: 0}, relod() {}}; // no floating castle: we are inside it
  // Lower the tallest machinery while the sun crosses the Works.
  let wound = 0;
  W.wind = amount => {
    if (wound === amount) return;
    wound = amount;
    for (const m of marks) if (m.travel) m.g.position.y = m.y - m.travel * amount;
  };
  W.sway = t => { D1.color.copy(scene.fog.color).multiplyScalar(0.5); D2.color.copy(scene.fog.color).multiplyScalar(0.74); for (const m of marks) if (m.spin && m.g.visible) m.q.rotation.z = m.seed * 6.28 + t * m.spin; };
  W.update = (x, hidden, near = 1, coarse = 0, behind = 0) => {
    for (const r of road3) { const d = Math.max(0, Math.abs(r.x - x) - TILE / 2); r.g.visible = d < 36 + behind * 60; relod(r.g, d > 14 || coarse ? 1 : 0); }
    for (const q of PIECES) { const d = Math.max(0, Math.abs((q.a + q.b) / 2 * S - x) - 6); q.slab.visible = d < 34 + behind * 60 && q.shown !== false; }
    for (const m of marks) { m.g.visible = Math.abs(m.x - x) < m.far; relod(m.q, m.near && !coarse && Math.abs(m.x - x) < 30 ? 0 : 1); }
    for (const p of perches) { p.g.visible = Math.abs(p.x - x) < 30 && !inTown(p.x / S); relod(p.g, coarse); }
  };
  return W;
}
