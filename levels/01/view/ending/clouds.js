// The sky above the clouds: painted cumulus on flat layers that face the camera, a painted sea of clouds under them, and a sky for each hour
// (Arnaud, 2026-12-29: "Put the new skies in" and "B, Sea of clouds"). For the flight to the castle (film.js) and for the opening (createCloudSea).
// The clouds are painted white, by day. TONES gives them the colours of the evening and of the night, by how bright they are painted.
import {PHONE, painting, shared} from '../mat.js';

// Where each cloud lies in tex/clouds.webp, in points: three towers, three banks, three low carpets; then the wooded land for the opening: a far range, a near one, two hills.
const SHEET = [[17, 148, 655, 537], [701, 113, 647, 575], [1383, 154, 647, 521], [17, 789, 657, 300], [705, 813, 635, 275], [1375, 781, 660, 307], [19, 1239, 645, 185], [704, 1238, 641, 188], [1384, 1240, 647, 181],
  [2052, 1201, 1014, 66], [2052, 1302, 1015, 92], [2052, 1413, 537, 109], [2618, 1413, 441, 109]];
// Beside them the sea of clouds seen from above, 960 points wide, with a border of 32 points that repeats its other side.
const SIZE = [3072, 1536], N = SHEET.length;
let coming;
export function loadClouds(T) {
  const ready = t => { if (!t) return null; t.colorSpace = T.NoColorSpace; t.flipY = false; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = PHONE ? 2 : 8; t.needsUpdate = true; return t; };
  // A phone keeps it at half the size: a quarter of the memory
  const half = async () => { const b = await (await fetch('tex/clouds.webp')).blob(); return new T.Texture(await createImageBitmap(b, {resizeWidth: SIZE[0] / 2, resizeHeight: SIZE[1] / 2, resizeQuality: 'high', premultiplyAlpha: 'none'})); };
  return coming ||= (PHONE ? half().catch(() => painting('tex/clouds.webp')) : painting('tex/clouds.webp')).then(ready);
}

export const NOISE = `float hash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float noise2d(vec2 p){
  vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),
             mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
}
float field(vec2 p){
  mat2 r=mat2(1.61,1.21,-1.21,1.61);
  return .55*noise2d(p)+.28*noise2d(r*p)+.17*noise2d(r*r*p);
}
`;
const glsl = h => { const n = parseInt(h.slice(1), 16); return `vec3(${[n >> 16, n >> 8 & 255, n & 255].map(v => (v / 255).toFixed(4)).join()})`; };
const ramp = (name, stops) => `vec3 ${name}(float x){vec3 c=${glsl(stops[0][1])};${stops.slice(1).map(([at, h], i) => `c=mix(c,${glsl(h)},smoothstep(${stops[i][0].toFixed(3)},${at.toFixed(3)},x));`).join('')}return c;}\n`;
// All colours are the ones the screen shall show. shown() works out the light that the game's film curve (neutral() in core/view/screen.js) turns into them.
export const HOURS = `
uniform vec3 hours; // how much day, evening and night
uniform float red;  // a red moon shines
vec3 linear(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}
vec3 shown(vec3 c){
  c=mix(c,vec3(c.b*.78,c.g*.42,c.g*.5+c.b*.08),red*hours.z);
  c=linear(clamp(c,0.,.962));
  float p=max(.0001,max(c.r,max(c.g,c.b)));
  if(p>.76)c*=(.0576/(1.-p)-.24+.76)/p;
  float low=max(0.,min(c.r,min(c.g,c.b)));
  return c+(low<.04 ? .4*sqrt(low)-low : .04);
}
${ramp('cloudEve', [[.60, '#3a3b6e'], [.68, '#544a74'], [.75, '#7a5474'], [.85, '#b4617a'], [.94, '#f18670'], [1, '#ffb47c']])}
${ramp('cloudNight', [[.60, '#001c50'], [.68, '#04286a'], [.75, '#0d3a80'], [.85, '#2656a2'], [.94, '#5f8fd2'], [1, '#bad6f6']])}
${ramp('skyDay', [[0, '#93d2fd'], [.023, '#6ec7fd'], [.043, '#52b8fd'], [.084, '#30a2fb'], [.144, '#1087ee'], [.205, '#0371da'], [.6, '#0560c0']])}
${ramp('skyEve', [[0, '#fd9850'], [.023, '#fb7654'], [.043, '#e85d62'], [.064, '#c84f72'], [.104, '#85387a'], [.165, '#5c327b'], [.205, '#3c2c77'], [.6, '#221c5c']])}
${ramp('skyNight', [[0, '#013b92'], [.023, '#002c7b'], [.064, '#002163'], [.104, '#001752'], [.205, '#001347'], [.6, '#000c36']])}
vec3 sky(float h){return hours.x*skyDay(h)+hours.y*skyEve(h)+hours.z*skyNight(h);}
// c: the painted colour. up: 0 at the foot of a cloud, 1 at its crest
vec3 cloud(vec3 c,float up){
  float l=dot(c,vec3(.3,.59,.11));
  float foot=(1.-up)*(1.-up);
  vec3 day=c*mix(vec3(1.),vec3(.70,.83,.97),foot);
  return hours.x*day+hours.y*cloudEve(l-.17*foot)+hours.z*cloudNight(l-.19*foot);
}
vec3 deep(){return hours.x*${glsl('#0c7bd8')}+hours.y*${glsl('#3a3b6e')}+hours.z*${glsl('#001d52')};}
vec3 haze(){return hours.x*${glsl('#86cdfd')}+hours.y*${glsl('#f98253')}+hours.z*${glsl('#02317e')};}
`;
// The painted sea of clouds, seen from anywhere above it. at: metres on the sea, far: metres from the eye
export const SEA = `
uniform sampler2D clouds;
vec3 seaTile(vec2 p){ // repeats without a line at the edge
  const vec2 k=vec2(960.)/vec2(3072.,1536.);
  return textureGrad(clouds,(vec2(2080.,32.)+fract(p)*960.)/vec2(3072.,1536.),dFdx(p)*k,dFdy(p)*k).rgb;
}
vec3 seaAt(vec2 at,float far,float slope){
  vec2 p=at/300.;
  vec3 a=seaTile(p),b=seaTile(mat2(.8,.6,-.6,.8)*p*.43+.37);
  vec3 c=mix(a,b,.35*smoothstep(90.,420.,far));
  float open=1.-smoothstep(.30,.72,c.r);
  vec3 q=mix(cloud(c,.62),deep(),open);
  return mix(q,haze(),smoothstep(120.,1100.,far)*.86);
}
`;
export const uniformsFor = T => ({hours: {value: new T.Vector3(1, 0, 0)}, red: {value: 0}, clouds: {value: null}});
export const setHour = (u, light, red = 0) => { const dusk = Math.min(1, Math.max(0, light)), night = Math.min(1, Math.max(0, light - 1)); u.hours.value.set(1 - dusk, dusk - night, night); u.red.value = red; };

// What a set of clouds says about its colours: a painted cloud seen in a direction, the air far away there, and how much of all of it there is
// Over the port the day has a golden sky
export const GOLDEN = `${ramp('golden', [[.60, '#a9685c'], [.70, '#cf8566'], [.80, '#eeab7c'], [.92, '#ffd5a4'], [1, '#fff0d2']])}vec3 tone(vec3 c,float up,vec3 way){float foot=(1.-up)*(1.-up);return mix(cloud(c,up),golden(dot(c,vec3(.3,.59,.11))-.12*foot),hours.x);} vec3 airAt(vec3 way){return mix(haze(),vec3(.93,.60,.42),hours.x);} float there(float far){return 1.;}`;
const PLAIN = 'vec3 tone(vec3 c,float up,vec3 way){return cloud(c,up);} vec3 airAt(vec3 way){return haze();} float there(float far){return 1.;}';
// over: clouds farther away than this many metres count as this far, so that they lie over the land and no hill cuts a hard line into them; until: but not those farther away than this
// list: [x, y of the foot, z, width, picture 0 to 8, turned round 1 or -1]. All of them are one drawing order, sorted from far to near for each picture.
export function createLayers(T, list, uniforms, {near = [7, 22], far = [70, 760], thick = .8, tones = PLAIN, over = 0, until = 1e5} = {}) {
  const n = list.length, g = new T.InstancedBufferGeometry(), at = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4), how = new T.InstancedBufferAttribute(new Float32Array(n * 2), 2);
  g.setAttribute('position', new T.BufferAttribute(new Float32Array([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('at', at); g.setAttribute('how', how); g.instanceCount = n; at.setUsage(T.DynamicDrawUsage); how.setUsage(T.DynamicDrawUsage);
  const mesh = new T.Mesh(g, new T.ShaderMaterial({uniforms, transparent: true, depthWrite: false, side: T.DoubleSide, forceSinglePass: true,
    vertexShader: `attribute vec4 at;attribute vec2 how;varying vec2 uvC,st;varying float dist;varying vec3 way;flat varying float land;
      const vec4 SHEET[${N}]=vec4[${N}](${SHEET.map(r => `vec4(${r.map(v => v.toFixed(1)).join()})`).join()});
      void main(){
        vec4 s=SHEET[int(how.x+.5)];
        vec3 foot=(modelMatrix*vec4(at.xyz,1.)).xyz,look=normalize(foot-cameraPosition);
        // Upright for a level eye, tipped back for one that looks down
        vec3 side=normalize(cross(look,vec3(0.,1.,0.))),up=normalize(cross(side,look));
        vec3 p=foot+side*position.x*at.w+up*(position.y-.12)*at.w*s.w/s.z;
        st=vec2(position.x*2.,position.y);dist=distance(foot,cameraPosition);way=p-cameraPosition;land=step(8.5,how.x);
        uvC=(s.xy+vec2(position.x*how.y+.5,1.-position.y)*s.zw)/vec2(3072.,1536.);
        vec4 seen=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*seen;${over ? `
        vec4 near=projectionMatrix*vec4(0.,0.,dist<${until.toFixed(1)}?max(seen.z,-${over.toFixed(1)}):seen.z,1.);gl_Position.z=near.z/near.w*gl_Position.w;` : ''}
      }`,
    fragmentShader: `uniform sampler2D clouds;varying vec2 uvC,st;varying float dist;varying vec3 way;flat varying float land;${HOURS}${tones}
      void main(){
        vec4 t=texture2D(clouds,uvC);
        float a=t.a*mix(smoothstep(.0,.2,st.y),1.,land)*smoothstep(${near.map(v => v.toFixed(1)).join()},dist)*there(dist);
        if(a<.004)discard;
        vec3 air=airAt(way),c=mix(land>.5 ? t.rgb*vec3(.74,.80,.86) : tone(t.rgb,smoothstep(.04,.62,st.y),way),air,smoothstep(${far.map(v => v.toFixed(1)).join()},dist)*${thick.toFixed(2)}*(1.-.35*st.y));
        gl_FragColor=vec4(shown(c),a);
      }`}));
  mesh.frustumCulled = false; mesh.renderOrder = 20;
  const V = new T.Vector3(), order = list.map((_, i) => i), dist = new Float32Array(n);
  mesh.sort = camera => {
    V.copy(camera.position); mesh.parent?.worldToLocal(V); for (let i = 0; i < n; i++) { const c = list[i]; dist[i] = (c[0] - V.x) ** 2 + (c[1] - V.y) ** 2 + (c[2] - V.z) ** 2; }
    order.sort((a, b) => dist[b] - dist[a]); order.forEach((i, k) => { const c = list[i]; at.setXYZW(k, c[0], c[1], c[2], c[3]); how.setXY(k, c[4], c[5]); }); at.needsUpdate = how.needsUpdate = true;
  };
  return mesh;
}

/* ---------- the opening: the castle over a sea of clouds, a warm evening on the left, violet on the right, snowy mountains far away and wooded hills in the gaps ---------- */
const FLOOR = 34; // metres over the ground: higher than everything that is built there, and than the hills
const EVENING = `
uniform float shows,dawn; // dawn: 0 in the moonlight, 1 when the sun has coloured everything
vec3 moonlit(vec3 c){float l=dot(c,vec3(.3,.59,.11));return mix(mix(vec3(.0,.09,.27),vec3(.27,.49,.86),smoothstep(.36,1.,l)),c,dawn);}
#define shown(c) shown(moonlit(c))
float there(float far){return shows*smoothstep(1295.,1130.,far);}
float warmAt(vec3 way){return smoothstep(.22,-.34,way.x/max(.001,-way.z));}
${ramp('warmCloud', [[.61, '#7d6495'], [.65, '#956a95'], [.70, '#b0759a'], [.77, '#d08495'], [.84, '#ee9087'], [.93, '#fda980'], [1, '#fdd097']])}
${ramp('coolCloud', [[.61, '#67649f'], [.65, '#746ea9'], [.70, '#857db4'], [.77, '#9b88ba'], [.84, '#b192ba'], [.93, '#d8a3b8'], [1, '#fcc3b3']])}
vec3 tone(vec3 c,float up,vec3 way){float l=dot(c,vec3(.3,.59,.11))-.10*(1.-up)*(1.-up);return mix(coolCloud(l),warmCloud(l),warmAt(way));}
vec3 airAt(vec3 way){return mix(vec3(.74,.60,.76),vec3(.98,.68,.58),warmAt(way));}
${ramp('left', [[0, '#fda786'], [.02, '#feaf84'], [.062, '#feb090'], [.122, '#fda795'], [.18, '#ed9d9e'], [.233, '#cc90ac'], [.6, '#8d72a8']])}
${ramp('middle', [[0, '#f9b4a8'], [.02, '#f4b0ae'], [.062, '#d0a8c8'], [.122, '#a08ec9'], [.18, '#8c80c3'], [.233, '#7a72b8'], [.6, '#4d4c98']])}
${ramp('right', [[0, '#cfa0b8'], [.02, '#c29dbb'], [.062, '#9f91ca'], [.122, '#7677c2'], [.18, '#6567b7'], [.233, '#5e60b2'], [.6, '#3f4290']])}
`;
/** createCloudSea(T, scene): await .prepare(renderer, camera) while the game loads; .update(camera, seconds) in every picture of the opening while the camera is up there; .off() afterwards. .amount: how much of it shows, 0 to 1 */
export function createCloudSea(T, scene) {
  const u = {...uniformsFor(T), shows: {value: 0}, dawn: {value: 1}, eye: {value: new T.Vector3()}, inverse: {value: new T.Matrix4()}, clock: {value: 0}}, root = new T.Group(); root.visible = false; setHour(u, 1);
  // The sky, drawn before everything that stands in it
  const quad = new T.BufferGeometry(); quad.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const sky = new T.Mesh(quad, new T.ShaderMaterial({uniforms: u, depthTest: false, depthWrite: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor,
    vertexShader: 'uniform mat4 inverse;varying vec3 ray;void main(){vec4 p=inverse*vec4(position.xy,1.,1.);ray=p.xyz/p.w;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec3 ray;uniform vec3 eye;uniform float clock;${NOISE}${HOURS}${SEA}${EVENING}
      void main(){
        vec3 d=normalize(ray-eye);
        float x=d.x/max(.001,-d.z)+.0,h=max(0.,d.y),k=clamp((x+.32)/.78,0.,1.);
        vec3 c=k<.47 ? mix(left(h),middle(h),smoothstep(0.,.47,k)) : mix(middle(h),right(h),smoothstep(.47,1.,k));
        vec2 p=d.xz/(h+.16)+vec2(clock*.004,0.),q=mat2(.96,-.28,.28,.96)*p;
        float w=field(q*vec2(.8,3.4)+field(q*1.7)*.8),fine=field(q*vec2(2.6,12.)+w*2.),wisp=smoothstep(.50,.80,w+.22*(fine-.5))*smoothstep(.05,.14,h)*(.5+.5*fine);
        c=mix(c,mix(vec3(.86,.62,.80),vec3(1.,.76,.70),1.-k),wisp*.75);
        vec2 a=vec2(atan(d.x,-d.z),asin(clamp(d.y,-1.,1.)))*vec2(34.,38.),i=floor(a);
        float r=hash(i+7.),big=hash(i+31.);vec2 o=fract(a)-.1-.8*vec2(hash(i+3.),hash(i+13.));
        c+=vec3(.9,.88,1.)*step(.62,r)*smoothstep(.026+.03*big*big,.0,length(o))*(.4+.6*big)*smoothstep(.02,.10,h)*(1.-wisp)*(.35+.65*k);
        // The snowy mountains on the horizon, a range as wide as the picture
        vec2 m=vec2(fract(x*.86+.46),(d.y+.010)/.040);
        if(m.y>0.&&m.y<1.){vec4 far=textureLod(clouds,vec2((2049.+m.x*1022.)/3072.,(1137.-m.y*61.)/1536.),0.);c=mix(c,mix(far.rgb,airAt(d),.22),far.a*step(0.,d.y+.012));}
        if(d.y<0.){float far=max(4.,eye.y-${FLOOR}.)/-d.y;c=mix(c,mix(tone(seaTile((eye.xz+d.xz*far)/700.),.6,d),airAt(d),.45),smoothstep(0.,.010,-d.y));}
        gl_FragColor=vec4(shown(c),shows);
      }`}));
  sky.frustumCulled = false; sky.renderOrder = -15;
  // The sea itself hides the ground
  const floor = new T.Mesh(new T.CircleGeometry(1150, 48).rotateX(-Math.PI / 2), new T.ShaderMaterial({uniforms: u, transparent: true, depthWrite: false, vertexShader: 'varying vec3 at;void main(){at=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);}',
    fragmentShader: `varying vec3 at;${HOURS}${SEA}${EVENING}
      void main(){
        vec3 way=at-cameraPosition;float far=length(way);vec2 p=at.xz/260.;
        vec3 a=seaTile(p),b=seaTile(mat2(.8,.6,-.6,.8)*p*.43+.37),c=mix(a,b,.35*smoothstep(150.,600.,far));
        vec3 q=mix(tone(c,.55,way),mix(vec3(.15,.32,.33),vec3(.30,.36,.47),smoothstep(150.,600.,far)),1.-smoothstep(.26,.66,c.r));
        gl_FragColor=vec4(shown(mix(q,airAt(way),smoothstep(300.,1120.,far))),shows*smoothstep(0.,13.,cameraPosition.y-${FLOOR}.)); // softly, as the eye comes out of it
      }`}));
  floor.frustumCulled = false; floor.renderOrder = 1; floor.position.y = FLOOR;
  const list = []; let seed = 71; const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647, put = (x, y, z, w, kind, side = rand() < .5 ? 1 : -1) => list.push([x, y, z, w, kind, side]);
  // Wooded hills in the gaps, to the right of the castle
put(306, FLOOR - 9, -452, 330, 10, 1); put(214, FLOOR - 7, -620, 420, 9, 1); put(276, FLOOR - 12, -318, 124, 11, 1); put(330, FLOOR - 10, -290, 92, 12, -1);
  const free = (x, z, w) => Math.abs(x - 292) > 66 + w * .3 || z > -245 || z < -560; // the gap stays open
  const heap = (x, z, w, kind, crest) => put(x, FLOOR + crest - .85 * w * [.83, .45, .29][Math.floor(kind / 3)], z, w, kind); // crest: metres over the sea. In front of the castle they stay under it
  for (let i = 0, n = PHONE ? 60 : 120; i < n; i++) {
    const far = i / n, z = -170 - 1500 * far ** 1.3 - rand() * 30, x = 205 + (rand() - .5) * (330 - z * .95), w = 70 + rand() * 46 - z * .10, k = rand();
    if (free(x, z, w)) heap(x, z, w, (z < -820 && k > .7 ? 0 : k > .42 ? 3 : 6) + Math.floor(rand() * 2.99), z < -820 ? 14 + rand() * 24 : 7 + rand() * 9);
  }
  heap(150, -262, 120, 3, 17); heap(108, -300, 116, 5, 20); heap(212, -236, 84, 6, 6); heap(372, -318, 118, 4, 15); heap(410, -400, 120, 5, 20); heap(258, -262, 78, 8, 4); heap(336, -256, 96, 7, 6);
  heap(318, -372, 130, 6, 11); heap(246, -402, 120, 7, 12); heap(372, -470, 150, 8, 17); heap(262, -520, 170, 4, 19); heap(330, -560, 180, 6, 18); heap(210, -470, 140, 3, 17);
  for (let i = 0; i < 16; i++) heap(-560 + i * 100 + rand() * 40, -1400 - rand() * 330, 300 + rand() * 90, 3 + i % 3, 44 + rand() * 20); // the last rows, up to the horizon
  const heaps = createLayers(T, list, u, {near: [14, 46], far: [420, 1300], thick: .7, tones: EVENING, over: 60, until: 560});
  root.add(sky, floor, heaps); scene.add(root); const coming = loadClouds(T).then(t => { u.clouds.value = t; it.ready = !!t; });
  const it = {root, ready: false, amount: 0,
    /** dawn: 0 moonlight, 1 sunrise. They are there before the eye is among them: they fill the gap between the land and the far mountains, which only a high eye sees */
    update(camera, seconds, dawn = 1) {
      const y = camera.position.y, k = Math.min(1, Math.max(0, (y - FLOOR + 15) / 19)); it.amount = u.shows.value = it.ready ? k * k * (3 - 2 * k) : 0; u.dawn.value = shared.sunrise = dawn; shared.airborne = it.amount; root.visible = it.amount > 0; if (!root.visible) return;
      camera.updateMatrixWorld(); u.eye.value.setFromMatrixPosition(camera.matrixWorld); u.inverse.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse); u.clock.value = seconds; heaps.sort(camera);
    },
    /** behind the loading bar: the picture goes to the graphics card and every program is drawn once, or the film stands still when the camera comes up */
    async prepare(renderer, camera) {
      await coming; if (!it.ready) return; renderer.initTexture(u.clouds.value);
      const small = new T.WebGLRenderTarget(4, 4, {type: T.HalfFloatType}), draw = work => { const to = renderer.getRenderTarget(), seen = root.visible; renderer.setRenderTarget(small); root.visible = true; try { return work(); } finally { root.visible = seen; renderer.setRenderTarget(to); } };
      await draw(() => renderer.extensions.has('KHR_parallel_shader_compile') ? renderer.compileAsync(root, camera) : renderer.compile(root, camera)); draw(() => renderer.render(root, camera)); small.dispose();
    },
    off() { root.visible = false; it.amount = shared.airborne = 0; },
  };
  return it;
}
