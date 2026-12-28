// The far sky of the Sleeping Hills: Mount Olympus, two temple islands and white clouds, painted, on flat layers behind the hills.
// The pictures are painted for the screen as it is. So the shader works out which light the camera needs to show exactly that colour (unfilm).
import * as T from 'three';
import {PHONE, FINE} from './mat.js';
import {rnd} from './kit.js';

export const MILLS = [170, 184, 199, 213, 228].map(x => ({x, y: 1 + rnd(x) * 1.5, z: -11 - rnd(x, 2) * 4, s: 1.22 + rnd(x, 3) * .44})); // the windmills behind the road

const FILES = ['day', 'night', 'hills'].map(n => `hills/painted-${n}${PHONE ? '-far' : ''}.webp`), sheets = [];
export async function loadPainted() {
  if (sheets.length) return;
  sheets.push(...await Promise.all(FILES.map(async f => {
    const r = await fetch(f); if (!r.ok) throw Error(`${f}: ${r.status}`);
    const t = new T.Texture(await createImageBitmap(await r.blob(), {premultiplyAlpha: 'none', colorSpaceConversion: 'none'}));
    t.flipY = false; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = PHONE ? 1 : 4; t.needsUpdate = true; return t; // the colours stay as they are painted
  })));
}
// Where each picture lies on the sheet by day, 2048 x 1536 points; the first three are at the same place on the sheet by night, 2048 x 1024.
const SHEET = {mountain: [8, 8, 1584, 924], round: [1608, 8, 432, 385], square: [1608, 417, 432, 385],
  clouds: [[8, 948, 667, 213], [691, 948, 671, 206], [1378, 948, 529, 225], [8, 1189, 609, 200], [633, 1189, 607, 141], [1256, 1189, 611, 136], [8, 1405, 360, 130], [384, 1405, 539, 71]]};
// Everything is placed as in the picture Arnaud picked, the town by day: x and y of the middle in parts of its width and height, and its width. That camera:
const EYE = [5.3, 4.6, 21.5], PITCH = -.0627, LENS = [1.50596, 3.27085], WIDE = LENS[1] / LENS[0];
// How far a layer is and how much of the camera's way it goes along. On a phone the second follows from the first (FOLLOWS in core/view/backdrop.js).
const FAR = {back: [478, .9], mountain: [440, .9], middle: [338, .9], near: [292, 0], front: [262, 0]};
for (const k in FAR) FAR[k][1] = .9 * T.MathUtils.smoothstep(FAR[k][0], 200, 330);
// The sheet of the cloud hills, 2048 x 1024 points: 0 rises to the right, 1 a wide hill, 2 rises to the left, 3 a low range; then two far cliffs with falls.
const HILL = [[8, 8, 1008, 220], [1032, 8, 1008, 186], [8, 244, 1008, 200], [1032, 244, 1008, 169]], CLIFF = [[8, 460, 657, 556], [1032, 460, 710, 556]];
FAR.cliffs = [400, .9];
// The land of clouds from the horizon to the road. layer, hill, x of its middle, y of its crest, width, turned round, how much air lies over it
const HILLS = [
  ['back', 3, .10, .405, .52, 1, .52], ['back', 1, .50, .41, .54, 1, .52], ['back', 3, .90, .40, .52, -1, .52], ['back', 1, 1.27, .40, .5, -1, .52], ['back', 3, 1.65, .41, .54, 1, .52], ['back', 1, 2.02, .40, .5, 1, .52],
  ['middle', 0, .175, .345, .44, 1, .20], ['middle', 2, .945, .355, .46, 1, .20], ['middle', 1, .555, .465, .46, -1, .26], ['middle', 1, 1.30, .37, .5, 1, .22], ['middle', 0, 1.68, .36, .46, 1, .20], ['middle', 2, 2.03, .37, .44, 1, .20],
  ['near', 3, .03, .485, .52, 1, .14], ['near', 0, .36, .50, .46, 1, .14], ['near', 1, .72, .495, .5, -1, .14], ['near', 2, 1.10, .49, .5, 1, .14], ['near', 3, 1.45, .495, .54, -1, .14], ['near', 0, 1.79, .485, .46, 1, .14], ['near', 1, 2.10, .50, .48, 1, .14],
  ['front', 1, .16, .575, .6, 1, .1], ['front', 3, .60, .59, .62, 1, .1], ['front', 2, 1.02, .57, .58, 1, .1], ['front', 0, 1.42, .575, .6, 1, .1], ['front', 1, 1.80, .58, .6, -1, .1], ['front', 3, 2.18, .59, .6, -1, .1]];
const CLIFFS = [[0, .285, .365, .17, 1], [1, .80, .405, .17, -1], [1, 1.22, .38, .17, 1], [0, 1.60, .40, .17, -1], [1, 1.98, .385, .17, 1]];
// layer, picture (a cloud: its number), x, y, width, turned round (-1). Clouds come again after ROUND widths of the picture.
const ROUND = 2.3, CLOUDS = [
  ['back', 6, .142, .325, .052, 1], ['back', 5, .266, .345, .135, 1], ['back', 7, .455, .235, .085, 1], ['back', 7, .735, .335, .065, -1], ['back', 4, .665, .385, .095, 1], ['back', 6, .925, .365, .05, -1], ['back', 7, .37, .40, .10, -1],
  ['back', 4, 1.12, .33, .11, 1], ['back', 6, 1.25, .28, .055, -1], ['back', 5, 1.38, .36, .13, 1], ['back', 7, 1.53, .25, .09, 1], ['back', 4, 1.69, .345, .115, -1], ['back', 6, 1.86, .30, .055, 1], ['back', 5, 2.05, .355, .13, -1], ['back', 7, 2.2, .27, .08, 1],
  ['middle', 0, .03, .30, .125, 1], ['middle', 0, .99, .31, .15, -1], ['middle', 2, 1.12, .29, .10, 1], ['middle', 4, 1.56, .27, .12, 1], ['middle', 3, 2.0, .28, .11, 1]];

const FILM = FINE ? `
  // core/view/screen.js, evening(), the other way round: its film curve, the lift of the middle tones and the shaded corners
  vec3 unfilm(vec3 c){
    float l=dot(c,vec3(.2126,.7152,.0722));
    c/=1.03*(.93+.16*smoothstep(.04,.44,l/1.06));
    float p=max(.0001,max(c.r,max(c.g,c.b))),q=min(p,.93);
    c*=q/p;
    if(q>.55){float k=(q-.55)/.45;c*=(.55+.57*k/(1.-k))/q;}
    vec3 b=c-.007;
    return .5*(b+sqrt(b*b+.248*c));
  }` : `
  // neutral() in core/view/screen.js, the other way round
  vec3 unfilm(vec3 c){
    float p=max(.0001,max(c.r,max(c.g,c.b))),q=min(p,.93);
    c*=q/p;
    if(q>.76)c*=(.0576/(1.-q)-.24+.76)/q;
    return c+min(vec3(.04),.8*sqrt(c)*.2);
  }`;

// The painted clouds take the colour of the hour from how bright they are painted. air: how much of the sky lies over them.
const HOUR = `
  uniform float night,red,dusk;
  vec3 linear(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}
  vec3 airNow(){return mix(mix(vec3(.60,.79,.99),vec3(.95,.76,.80),dusk),mix(vec3(.115,.205,.47),vec3(.45,.085,.15),red),night);}
  vec3 cloudNow(vec3 c,float air){
    c.b=max(c.b,c.r*1.02); // white, never cream
    float bright=dot(c,vec3(.3,.59,.11));
    c=mix(c,c*mix(vec3(.90,.70,.84),vec3(1.05,.86,.80),smoothstep(.55,.95,bright)),dusk);
    float l=smoothstep(.62,1.,bright);l*=l;
    c=mix(c,mix(mix(vec3(.25,.35,.62),vec3(.55,.65,.92),l),mix(vec3(.32,.115,.19),vec3(.62,.32,.36),l),red),night);
    return mix(c,airNow(),air);
  }
  ${FILM}
  // The light that shows this colour on the screen at this hour
  vec3 shown(vec3 c){
    c=unfilm(linear(clamp(c,0.,.985)))/mix(1.,mix(1.2,1.114,red),night);
    ${FINE ? `// the stronger colours of areas.js (FINE.glsl.grade), the other way round
    float day=(1.-dusk)*(1.-night),g=dot(c,vec3(.2126,.7152,.0722));
    c/=mix(vec3(1.),mix(vec3(1.,.99,1.05),vec3(.97,1.,1.09),smoothstep(.45,.85,g)),day);
    g=dot(c,vec3(.2126,.7152,.0722));
    c=max(mix(vec3(g),c,1./(1.24-.12*red*night)),0.);` : ''}
    return c;
  }`;

// Hills of painted cloud close behind the road: at the feet of the mills and round the springs. put(): middle of the crest, depth, width, which hill, turned round
export function hills(scene, W, most) {
  const mat = W.hillPaint ??= new T.ShaderMaterial({name: 'Painted hills', transparent: true, side: T.DoubleSide, uniforms: {...W.cloud.uniforms, hillsheet: {value: sheets[2]}},
    vertexShader: `
    varying vec2 v;
    varying vec3 world;
    varying float low;
    void main(){low=1.-uv.y;v=instanceColor.xy+uv*vec2(sign(instanceColor.z)*${(1008 / 2048).toFixed(5)},-abs(instanceColor.z));world=(instanceMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
    fragmentShader: `
    uniform sampler2D hillsheet;
    varying vec2 v;
    varying vec3 world;
    varying float low;
    ${HOUR}
    void main(){
      vec4 c=texture2D(hillsheet,v);
      if(c.a<.05)discard;
      gl_FragColor=vec4(shown(cloudNow(c.rgb,.10*smoothstep(30.,55.,length(world-cameraPosition))+.52*smoothstep(.38,.95,low))),c.a);
    }`});
  const mesh = new T.InstancedMesh(new T.PlaneGeometry(1, 1), mat, most), m = new T.Matrix4(), c = new T.Color();
  mesh.setColorAt(0, c); mesh.count = 0; mesh.frustumCulled = false; mesh.renderOrder = 4; mesh.layers.set(1); /* not in the river */ scene.add(mesh);
  return {mesh, put(x, crest, z, wide, n, turn = 1) {
    const [sx, sy, sw, sh] = HILL[n], h = wide * sh / sw;
    mesh.setMatrixAt(mesh.count, m.makeScale(wide, h, 1).setPosition(x, crest - h / 2, z));
    mesh.setColorAt(mesh.count++, c.setRGB((sx + (turn > 0 ? 0 : sw)) / 2048, (sy + sh) / 1024, turn * sh / 1024));
  }, done() { mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true; mesh.visible = mesh.count > 0; }};
}

export function olympus(scene, W) {
  // A picture is four corners. at: x and y from the camera's place in the picked view, how far, how much it goes along. kind: 0 the mountain, 1 an island, 2 a cloud; how quickly it drifts; after how many metres it comes again
  const list = [], put = (layer, [sx, sy, sw, sh], x, y, wide, turn, kind, drift, air = 0, tall = 1536) => {
    const [d, follow] = FAR[layer], w = 2 * wide * d / LENS[0], h = w * sh / sw * (kind === 2 ? .92 : 1); if (kind > 2) y += h * LENS[1] / d / 4; // the crest is given
    list.push({x: (2 * x - 1) * d / LENS[0], y: (1 - 2 * y) * d / LENS[1] + PITCH * d, d, follow, w, h, turn, kind, drift, air, round: kind >= 2 ? 2 * ROUND * d / LENS[0] : 0, box: [sx / 2048, sy / tall, sw / 2048, sh / tall]});
  };
  for (const [layer, n, x, y, w, turn] of CLOUDS) put(layer, SHEET.clouds[n], x, y, w * (layer === 'middle' ? 1.14 : 1), turn, 2, {back: .16, middle: .3, near: .42, front: .5}[layer]);
  for (const [layer, n, x, y, w, turn, air] of HILLS) put(layer, HILL[n], x, y, w, turn, 3, 0, air, 1024);
  for (const [n, x, y, w, turn] of CLIFFS) put('cliffs', CLIFF[n], x, y, w, turn, 4, 0, .5, 1024);
  put('mountain', SHEET.mountain, .5816, .281, .3225, 1, 0, 0);
  put('mountain', SHEET.round, .2265, .284, .083, 1, 1, 0); put('mountain', SHEET.square, .8005, .283, .083, 1, 1, 0);
  list.sort((a, b) => b.d - a.d || a.kind - b.kind);
  const n = list.length, at = new Float32Array(n * 16), size = new Float32Array(n * 16), kind = new Float32Array(n * 16), uv = new Float32Array(n * 8), index = [];
  list.forEach((o, i) => { for (let k = 0; k < 4; k++) { const a = k & 1, b = k >> 1, j = i * 4 + k; at.set([o.x, o.y, o.d, o.follow], j * 4); size.set([(a - .5) * o.w, (.5 - b) * o.h, a, b], j * 4); kind.set([o.kind, o.drift, o.round, o.air], j * 4); uv.set([o.box[0] + (o.turn > 0 ? a : 1 - a) * o.box[2], o.box[1] + b * o.box[3]], j * 2); } index.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4 + 1, i * 4 + 2, i * 4 + 3); });
  const g = new T.BufferGeometry(); g.setIndex(index); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 12), 3)); g.setAttribute('at', new T.BufferAttribute(at, 4)); g.setAttribute('size', new T.BufferAttribute(size, 4)); g.setAttribute('kind', new T.BufferAttribute(kind, 4)); g.setAttribute('uv', new T.BufferAttribute(uv, 2));
  g.boundingSphere = new T.Sphere(new T.Vector3(0, 0, -400), 100);
  const paint = new T.ShaderMaterial({name: 'Painted Olympus', transparent: true, depthWrite: PHONE, side: T.DoubleSide, uniforms: {...W.cloud.uniforms, byDay: {value: sheets[0]}, byNight: {value: sheets[1]}, hillsheet: {value: sheets[2]}},
    vertexShader: `
    attribute vec4 at,size,kind;
    uniform float t;
    varying vec2 v,own;
    varying vec4 k;
    void main(){
      v=uv;own=size.zw;k=kind;
      vec3 way=cameraPosition-vec3(${EYE.map(n => n.toFixed(3)).join()});
      vec3 q=vec3(at.x-way.x*(1.-at.w)+kind.y*t,at.y-way.y*(1.-at.w),-at.z-way.z*(1.-at.w));
      if(kind.z>0.)q.x=mod(q.x+.5*kind.z,kind.z)-.5*kind.z;
      if(abs(kind.x-1.)<.5)q.y+=.55*sin(.31*t+at.x);
      if(k.x>2.5){ // at the end of the road the land sinks and pales, so that Zeus stays clear
        float end=smoothstep(226.,246.,cameraPosition.x);
        q.y-=.035*at.z*end;k.w+=.3*end;
      }
      gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+q+vec3(size.xy,0.),1.);
    }`,
    fragmentShader: `
    uniform sampler2D byDay,byNight,hillsheet,noiseMap;
    uniform float t;
    varying vec2 v,own;
    varying vec4 k;
    ${HOUR}
    // The painted falls keep running: light streaks sink along each of them.
    float falls(vec2 p){
      float a=0.;
      if(k.x<.5){
        a=step(abs(p.x-.0965),.0165)+step(abs(p.x-.3615),.0165)+step(abs(p.x-.6605),.018)+step(abs(p.x-.9085),.0125);
        a*=smoothstep(.515,.56,p.y);
      }else if(k.x<1.5)a=step(abs(p.x-(v.y<.27?.792:.777)),.024)*smoothstep(.44,.5,p.y);
      return a;
    }
    void main(){
      vec4 day=k.x>2.5?texture2D(hillsheet,v):texture2D(byDay,v);
      if(day.a<${PHONE ? '.06' : '.008'})discard;
      bool cloud=k.x>1.5;
      vec3 c=day.rgb;
      if(cloud)c=cloudNow(c,k.x>2.5&&k.x<3.5?min(.85,k.w+.42*smoothstep(.42,.95,own.y)):k.w); // blue haze in the valleys between the hills
      else{
        float bright=dot(c,vec3(.3,.59,.11));
        // Distance: the air of the day lies over the mountain, less over what is near
        c=mix(c,mix(vec3(.63,.815,1.),vec3(.86,.80,.97),dusk),(.38+.34*smoothstep(.40,.84,own.y))*(1.-.62*smoothstep(.76,.93,bright)));
        c=mix(c,c*mix(vec3(.90,.70,.84),vec3(1.05,.86,.80),smoothstep(.55,.95,bright)),dusk);
        if(night>0.){
          vec3 n=texture2D(byNight,vec2(v.x,v.y*1.5)).rgb;
          float warm=smoothstep(.02,.30,n.r-n.b),l=dot(n,vec3(.3,.59,.11));
          vec3 dark=mix(mix(n*1.12,vec3(.17,.27,.54),.26+.22*smoothstep(.45,.85,own.y)),n*1.06,warm);
          vec3 blood=mix(mix(vec3(.20,.065,.125),vec3(.70,.40,.44),l*1.15),n,warm*.85);
          c=mix(c,mix(dark,blood,red),night);
        }
      }
      if(!cloud){
        float f=falls(own);
        if(f>0.){
          float s=texture2D(noiseMap,vec2(own.x*2.6+k.x*.3,own.y*.22-t*.017)).r*.6+texture2D(noiseMap,vec2(own.x*5.1,own.y*.5-t*.034)).g*.4;
          c+=f*(smoothstep(.2,.8,s)-.5)*mix(.065,.08,night);
        }
      }
      gl_FragColor=vec4(shown(c),day.a);
    }`});
  const mesh = new T.Mesh(g, paint); mesh.name = 'Painted Olympus'; mesh.frustumCulled = false; mesh.renderOrder = -6; mesh.layers.set(1); W.far.add(mesh); scene.add(W.far);
}
