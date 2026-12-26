// The new areas of the garden, all in one place: where they are, their light, what grows there and their weather.
// flood = flooded glasshouses, night = night garden, winter = frozen winter garden. Metres along the road.
import * as T from 'three';
const rnd = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); }, smooth = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); }; // own copies: kit.js reads the materials, which read this file
export const AREAS = {flood: [9000, 9001, 1], night: [9000, 9001, 1], winter: [9000, 9001, 1]}, KEYS = [...Object.keys(AREAS), 'forest', 'plain'];
// Forest and plain: where they are stands in the rules (WOODS, PLAINS), because trees that can be cut follow them too.
const LANDS = {forest: [[9000, 9001, 1]], plain: [[-900, 900, 1]] /* LEVEL: one land from end to end */};
// The road runs through these: a palm house, a cave under a hill, a glass gallery. Light and season change inside them. Name, middle, half width, height of the hill behind it that hides the next area.
export const PASSAGES = [];
export const inPassage = (x, z = -3, more = 0.6) => z < 0 && z > -10 && PASSAGES.some(([, c, w]) => Math.abs(x - c) < w + more);
// First a rock step the passage leans on, then a soft green slope that rises behind it.
export const hill = (x, z) => PASSAGES.reduce((h, [, c, w, high]) => { if (!high || z > -7) return h; const d = Math.abs(x - c + Math.sin(z * 0.13 + c) * 2.2), back = smooth(-9, -36, z); return h + (high * 0.3 * smooth(-8.4, -11.5, z) * (1 - smooth(w - 2, w + 5, d)) + high * 0.85 * back * (1 - smooth(w - 4, w + 20, d))) * (0.9 + 0.1 * Math.sin(x * 0.43 + z * 0.17)); }, 0);
export const weigh = (k, x) => LANDS[k] ? Math.max(0, ...LANDS[k].map(r => part(r, x))) : part(AREAS[k], x);
const part = ([a, b, s], x) => {return smooth(a - s, a + s, x) * (1 - smooth(b - s, b + s, x)); };
const g = ([a, b, s], n) => `float ${n}(float x){return smoothstep(${(a - s).toFixed(1)},${(a + s).toFixed(1)},x)*(1.-smoothstep(${(b - s).toFixed(1)},${(b + s).toFixed(1)},x));}`;
export const AREA_GLSL = g(AREAS.flood, 'arF') + g(AREAS.night, 'arN') + g(AREAS.winter, 'arW') + LANDS.forest.map((r, i) => g(r, 'arG' + i)).join('') + LANDS.plain.map((r, i) => g(r, 'arL' + i)).join('') + `float arG(float x){return ${LANDS.forest.map((r, i) => `arG${i}(x)`).join('+')};}float arL(float x){return ${(LANDS.plain.map((r, i) => `arL${i}(x)`).join('+') || '0.')};}` + `float arP(float x){return ${!PASSAGES.length ? '0.' : PASSAGES.map(([, c, w]) => `step(abs(x-${c.toFixed(1)}),${(w + 0.2).toFixed(1)})`).join('+')};}` + '\n';
// Same order as HOURS in sky.js: top, middle, horizon, cloud, sun, its strength, light from above, from below, both, mist, exposure
export const MOODS = {
  flood: ['#3a7f9e', '#7fc6cf', '#f3f4cf', '#fbf7e2', '#ffe9b0', 4.7, '#cfeee6', '#8fae86', 1.0, '#bfded0', 1.02],
  night: ['#0d1a44', '#1f3f78', '#4f7f9c', '#35528a', '#a9c4ff', 1.75, '#6c93d6', '#2c5560', 0.95, '#24506a', 1.22],
  forest: ['#3f86b4', '#86bccb', '#dfeed0', '#f4f6e4', '#ffe7b0', 3.7, '#c4e0c0', '#6d8a58', 0.95, '#a9cdb0', 1.0],
  plain: ['#0f62b8', '#2f94da', '#8ccbec', '#f3f6f4', '#ffe3ae', 5.2, '#b2d2f6', '#c69c62', 1.0, '#5f9fd2', 1.03],
  winter: ['#7f9fc0', '#b4cbdc', '#e9eef2', '#f4f7fa', '#fff0de', 2.7, '#dce9fa', '#b9c6d6', 1.0, '#d5e1ea', 0.98]};
export const MIST = {flood: [42, 290], night: [20, 170], forest: [22, 115], plain: [66, 400], winter: [20, 210]}; // where the haze begins and closes
export const MODELS = [];
// Old landmarks that make room (by their place in metres)
export const clears = (name, x) => PASSAGES.some(([, c, w]) => Math.abs(x - c) < w + 5) || weigh('flood', x) > 0.3 && /ruin|statue|cliff|rock/.test(name) || weigh('night', x) > 0.3 && /ruin|tree-landmark/.test(name) || weigh('winter', x) > 0.3 && /ruin-dome|tree-landmark/.test(name) || weigh('plain', x) > 0.4 && /cliff|column|rock|tree-landmark/.test(name) || Math.abs(x - 346) < 1 || Math.abs(x - 352) < 1;
// name, x, z, turn, size, height
const PLACES = [];
// Light that falls on the road from glowing plants, for the few lamps of the game: x, y, z, colour, strength, reach
export const GLOWS = [];

export function plantAreas(scene, {still, relod, have, groundAt, water, mats, shared}) {
  const all = [], live = []; const add = (m, x, reach) => { scene.add(m); all.push({m, x, reach}); return m; };
  for (const [name, x, z, turn, s] of PLACES) { if (!have(name)) continue; const m = still(name, 1, mats()), wet = name.startsWith('flood') || z > 3; m.position.set(x, wet ? (weigh('flood', x) > 0.5 || z > 3 ? water : groundAt(x, z) + 0.2) : groundAt(x, z) - 0.04, z); m.rotation.y = turn; m.scale.setScalar(s); add(m, x, 60); m.userData.fine = true; }
  // The angry boss walks to the town: it tears down what stands in its way, and that stays down until a new game.
  const halls = []; for (const [name, c, w] of PASSAGES) { if (!have(name)) continue; const own = mats(true), m = still(name, 0, own); m.position.set(c, 0, 0); add(m, c, 60); halls.push({m, c, w, own, gone: 0}); }
  const tear = (bossAt, dt) => { for (const h of halls) { if (bossAt === null) h.gone = 0; else if (Math.abs(bossAt - h.c) < h.w + 9 || h.gone) h.gone = Math.min(1, h.gone + dt * 0.7); for (const k of ['solid', 'leaf']) h.own[k].uniforms2.uFade.value = h.gone; if (h.gone >= 1) h.m.visible = false; for (const q of h.m.children) if (q.name === 'glass') q.visible = h.gone < 0.1; else q.castShadow = h.gone < 0.5; } };
  /* mist that lies between the plants */
  const mist = (from, to, z, high, color, a, speed) => { const m = new T.Mesh(new T.PlaneGeometry(to - from, high), new T.ShaderMaterial({transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: {uTime: shared.uTime, c: {value: new T.Color(color)}, a: {value: a}, v: {value: speed}, fade: {value: 1}}, vertexShader: 'varying vec2 u;varying vec3 w;void main(){u=uv;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}', fragmentShader: `uniform float uTime,a,v,fade;uniform vec3 c;varying vec2 u;varying vec3 w;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){vec2 p=vec2(w.x*.16-uTime*v,w.y*.5+w.z);float k=n(p)*.6+n(p*2.3+4.)*.4;float e=smoothstep(0.,.08,u.x)*smoothstep(1.,.92,u.x);gl_FragColor=vec4(c,a*fade*e*smoothstep(.25,.85,k+.25)*pow(max(0.,1.-u.y),1.5)*smoothstep(0.,.35,u.y)*2.);}`})); m.position.set((from + to) / 2, high / 2 - (color === '#e9f6d8' ? 0.9 : 0.5), z); m.renderOrder = 3; m.layers.set(1); add(m, (from + to) / 2, (to - from) / 2 + 30); live.push(m.material.uniforms.fade); return m; };
  mist(286, 328, -4.4, 2.2, '#5fb4c8', 0.30, 0.05); mist(288, 328, -10.8, 4, '#3d8fb0', 0.42, 0.035); mist(291, 325, -17, 7, '#2f6f9a', 0.5, 0.02);
  mist(341, 412, -5.2, 1.5, '#f2f8ff', 0.4, 0.35); mist(345, 412, -10.5, 3.4, '#e4eef8', 0.45, 0.25); mist(167, 196, -9, 2.4, '#e9f6d8', 0.2, 0.03);
  /* sun through the broken roof */
  const beam = new T.ShaderMaterial({transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: {uTime: shared.uTime, a: {value: 1}}, vertexShader: 'varying vec2 u;varying float k;void main(){u=uv;k=modelMatrix[3].x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float uTime,a;varying vec2 u;varying float k;void main(){float e=smoothstep(0.,.35,u.x)*smoothstep(1.,.65,u.x);gl_FragColor=vec4(vec3(1.,.93,.66)*e*smoothstep(0.,.25,u.y)*smoothstep(1.,.7,u.y)*(.8+.2*sin(uTime*.35+k))*.17*a,1.);}'}), beams = [];
  for (const [x, z, w, h] of [[159.5, -4.4, 1.2, 9], [162.4, -5, 1.7, 9.5], [174.5, -13.4, 1.6, 9.5], [178, -14, 2.4, 10], [182, -13, 1.5, 9], [190.5, -8, 1.7, 8.4]]) { const m = new T.Mesh(new T.PlaneGeometry(w, h), beam); m.position.set(x, h * 0.42 - 0.6, z); m.rotation.z = -0.5; m.renderOrder = 4; m.layers.set(1); beams.push(add(m, x, 40)); }
  /* fireflies that live in the night garden */
  const cloud = (n, put, vertex, fragment, x, reach, blend) => { const q = new Float32Array(n * 3); for (let i = 0; i < n; i++) q.set(put(i), i * 3); const b = new T.BufferGeometry(); b.setAttribute('position', new T.BufferAttribute(q, 3)); const m = new T.Points(b, new T.ShaderMaterial({transparent: true, depthWrite: false, blending: blend, uniforms: {uTime: shared.uTime, uCam: shared.uCam, high: {value: 720}, amount: {value: 0}}, vertexShader: 'uniform float uTime,uCam,high,amount;varying float a;' + vertex, fragmentShader: 'varying float a;' + fragment})); m.frustumCulled = false; m.layers.set(1); return add(m, x, reach); };
  const flies = cloud(110, i => [277 + rnd(i, 1) * 50, 0.5 + rnd(i, 2) ** 1.4 * 5, -13 + rnd(i, 3) * 15.5], 'void main(){vec3 p=position;float k=p.x*7.3+p.z;p.x+=sin(uTime*.31+k)*.7;p.y+=sin(uTime*.47+k*2.)*.35;p.z+=cos(uTime*.27+k)*.5;vec4 m=modelViewMatrix*vec4(p,1.);a=smoothstep(.0,.9,sin(uTime*1.1+k*3.)*.5+.55);gl_Position=projectionMatrix*m;gl_PointSize=.17*high/-m.z*1.6;}', 'void main(){float d=length(gl_PointCoord-.5)*2.;float core=smoothstep(.34,.12,d),glow=pow(max(0.,1.-d),2.4);gl_FragColor=vec4((vec3(1.6,1.9,.9)*core+vec3(.55,1.,.55)*glow*.55)*a,1.);}', 308, 60, T.AdditiveBlending);
  /* snow that blows across, nearer flakes bigger; it travels with the camera and thins out at the edge of the area */
  const snow = cloud(900, i => [rnd(i, 1) * 60, rnd(i, 2) * 13, -17 + rnd(i, 3) * 26], `${AREA_GLSL}void main(){vec3 p=position;float k=fract(p.x*7.31+p.z*3.7),v=.6+k*.8;p.x=mod(p.x-uTime*(1.5+k*1.6)+sin(uTime*.7+k*40.)*.5-uCam+30.,60.)-30.+uCam;p.y=mod(p.y-uTime*v,13.);p.z+=sin(uTime*.6+k*30.)*.5;vec4 m=modelViewMatrix*vec4(p,1.);a=arW(p.x)*smoothstep(0.,.6,p.y)*(.55+.45*k);gl_Position=a<.02?vec4(9.):projectionMatrix*m;gl_PointSize=(.045+.075*k*k)*high/-m.z*1.6;}`, 'void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.,1.02,1.06),smoothstep(1.,.35,d)*a*.95);}', 372, 70, T.NormalBlending);
  return {tear, halls, update(x, high, coarse, sunny) { for (const o of all) { const d = Math.abs(o.x - x); o.m.visible = d < o.reach; if (o.m.visible && o.m.userData.fine) relod(o.m, Math.min(2, (d < 26 && o.m.position.z > -15.5 ? 0 : 1) + coarse)); } for (const m of [flies, snow]) m.material.uniforms.high.value = high; beam.uniforms.a.value = sunny; for (const f of live) f.value = 0.3 + 0.7 * sunny; }, snow, all};
}
export const glows = (x, add) => { const w = weigh('night', x); if (w > 0.05) for (const [gx, y, z, c, a, r] of GLOWS) add(gx, y, z, c, a * w, r); };
