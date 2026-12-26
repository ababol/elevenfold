// The last part of the boss fight (Arnaud's pick, 24 Dec 2026): one giant bubble grows round the arena and carries it up out of the trench. The nautilus has lost its shell (models and moves by Astra: deep/boss-3.glb, deep/torn-island.glb, isle-moves.js).
// The two sets share a moving shoreline during 'rise' (rules/nautilus.js). unstage() returns the borrowed trench after each draw.
import * as T from 'three';
import {X, rnd} from './kit.js';
import {M, figure} from './models.js';
import {loadGlb} from './glb.js';
import {flat, prepare} from './flat.js';
import {groundAt, CANAL} from './world.js';
import {ascent} from './change.js';
import {MOVES, REST} from './isle-moves.js';
const {PI, sin, cos, min, max, abs, exp} = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), soft = t => { t = clamp(t); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
export const loadIsle = async () => { await loadGlb({'boss-3': {url: 'deep/boss-3.glb', kinds: {'polished shell': 'shell', 'violet shell': 'shell', pearl: 'shell'}}, 'torn-island': {url: 'deep/torn-island.glb', joints: false}}); for (const n of ['boss-3', 'torn-island']) prepare(M[n]); };
const OVER = {transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor}, ADD = {...OVER, blendDst: T.OneFactor};
const NOISE = 'float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}';
// The red zone: where the coming blow lands (boss.zone). It fills from the middle to the edges until the blow.
export function redZone(scene) {
  const m = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), new T.ShaderMaterial({...OVER, uniforms: {k: {value: 0}, a: {value: 0}, w: {value: 1}, pale: {value: 0}}, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 u;uniform float k,a,w,pale;void main(){vec2 d=min(u,1.-u)*vec2(w,3.);float e=1.-smoothstep(.10,.2,min(d.x,d.y)),f=1.-smoothstep(k-.02,k+.02,abs(u.x-.5)*2.);gl_FragColor=vec4(mix(vec3(1.7,.10,.06),vec3(1.05,0.,.02),pale),a*max(e*.95,mix(.28,.5,pale)+.34*f));}'})), u = m.material.uniforms; m.renderOrder = 4; m.frustumCulled = false; m.visible = false; scene.add(m);
  return (z, dt, pale) => { u.a.value = clamp(u.a.value + (z ? 7 : -4.5) * dt); m.visible = u.a.value > 0.01; if (z) { u.k.value = z.k; u.w.value = (z.b - z.a) * 0.05; m.position.set(X((z.a + z.b) / 2), 0.32, 0.5); m.scale.set(u.w.value, 1, 3); } u.pale.value = pale ? 1 : 0; };
}
const read = (m, at, loop) => { const f = (loop ? at % m.len : clamp(at, 0, m.len)) * 30, i = min(m.n - 1, Math.floor(f)), j = loop ? (i + 1) % m.n : min(m.n - 1, i + 1), k = f - Math.floor(f), o = {}; for (const w of ['turn', 'move', 'size']) for (const q in m[w]) { const v = m[w][q]; o[w + ' ' + q] = [0, 1, 2].map(x => mix(v[i * 3 + x], v[j * 3 + x], k) / 1000); } return o; };
export function makeIsle(D) {
  const {scene, W, camera, shared} = D, uTime = shared.uTime, root = new T.Group(); scene.add(root); let n = 0;
  const patch = (half, far) => { const xs = [], zs = [], p = [], q = []; for (let i = 0; i <= 64; i++) xs.push(-half + half * 2 * i / 64); for (let z = far; z <= 2.31; z += 0.5) zs.push(z); for (let i = 0; i < 8; i++) zs.push(2.3 + i * 0.22); for (const z of zs) for (const x of xs) { const e = half - Math.abs(x) - 0.5 * sin(z * 2.1 + x), b = z - far - 0.5 * sin(x * 1.3); p.push(cx + x, min(z < 2 ? min(groundAt(cx + x, z), 0.25) : groundAt(cx + x, z), 0.3) - (e < 0.6 ? (0.6 - e) * 0.9 : 0) - (b < 0.8 ? (0.8 - b) * 0.8 : 0), z); }
    const w = xs.length; for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i; q.push(a, a + w, a + 1, a + w, a + w + 1, a + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(q); g.computeVertexNormals(); const m = new T.Mesh(g, W.ground.material); m.receiveShadow = true; m.frustumCulled = false; m.renderOrder = 2; m.layers.set(1); return m; };
  const back = new T.Mesh(new T.PlaneGeometry(420, 240), new T.ShaderMaterial({...OVER, fog: false, uniforms: {uTime, deep: {value: 0}}, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float uTime,deep;varying vec2 u;${NOISE}void main(){vec2 p=(u-.5)*vec2(420.,240.);float y=clamp((p.y+34.)/84.,0.,1.);vec3 c=mix(vec3(.010,.022,.11),vec3(.02,.14,.42),smoothstep(0.,.45,y));c=mix(c,vec3(.10,.55,.85),smoothstep(.42,.86,y));c=mix(c,vec3(.55,1.05,1.1),smoothstep(.80,1.05,y));
      vec2 q=p-vec2(18.,74.);float a=atan(q.x,-q.y);float ray=pow(vn(vec2(a*9.,uTime*.12)),2.)*.8+pow(vn(vec2(a*23.+3.,uTime*.2)),3.)*.7;c+=vec3(.16,.50,.62)*ray*smoothstep(.12,.95,y)*exp(-length(q)*.012);
      vec2 s=vec2(p.x*.9,p.y*.05+uTime*1.1);float line=smoothstep(.985,1.,h(vec2(floor(s.x),floor(s.y))))*smoothstep(.5,.1,abs(fract(s.x)-.5))*(1.-abs(fract(s.y)*2.-1.));c+=vec3(.25,.55,.7)*line*.55;gl_FragColor=vec4(mix(c,c*.35,deep),1.-deep);}`})); back.renderOrder = -5; back.layers.set(0);
  const rush = []; // the walls of the trench fall away on both sides
  const film = (() => { const m = new T.Mesh(new T.SphereGeometry(1, 96, 64), new T.ShaderMaterial({...OVER, uniforms: {uTime}, vertexShader: 'uniform float uTime;varying vec3 n,v,o;void main(){o=position;vec3 p=position*(1.+.012*sin(uTime*1.3+position.y*5.)+.009*sin(uTime*1.9+position.x*7.));n=normalMatrix*normal;vec4 q=modelViewMatrix*vec4(p,1.);v=-q.xyz;gl_Position=projectionMatrix*q;}',
    fragmentShader: `uniform float uTime;varying vec3 n,v,o;${NOISE}void main(){vec3 N=normalize(n);float f=clamp(abs(dot(N,normalize(v))),0.,1.);float rim=pow(1.-f,2.6),w=vn(o.xy*3.+uTime*.12)*2.4;vec3 hue=.6+.5*cos(vec3(0.,2.1,4.2)+f*9.+o.y*3.+w+uTime*.3);float band=smoothstep(.72,.2,f)*(.4+.6*vn(o.xy*vec2(2.,5.)+uTime*.1));vec2 p=o.xy;float a=atan(p.y,p.x),r=length(p);float hot=smoothstep(.035,.0,abs(r-.90))*smoothstep(.42,.15,abs(a-2.25))+.7*smoothstep(.02,.0,abs(r-.84))*smoothstep(.16,.05,abs(a-1.75))+.6*smoothstep(.02,.0,abs(r-.92))*smoothstep(.35,.1,abs(a+.75));gl_FragColor=vec4(hue*1.25*band+vec3(.5,1.15,1.6)*rim+hot*2.4,clamp(rim*.95+band*.20+hot,0.,1.)*smoothstep(0.,.25,rim+band*.6+hot));}`})); m.renderOrder = 9; m.frustumCulled = false; return m; })();
  const fall = new T.Mesh(new T.PlaneGeometry(39, 7, 80, 12), new T.ShaderMaterial({...OVER, uniforms: {uTime}, side: T.DoubleSide, vertexShader: 'varying vec2 u;uniform float uTime;void main(){u=uv;vec3 p=position;float d=1.-uv.y;p.z+=1.1*sqrt(d)+.12*sin(p.x*3.+uTime*2.)*d;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}', fragmentShader: `uniform float uTime;varying vec2 u;${NOISE}void main(){float d=1.-u.y,a=vn(vec2(u.x*70.,d*3.-uTime*2.2)),b=vn(vec2(u.x*170.,d*8.-uTime*3.5)),gap=vn(vec2(u.x*16.,2.));float k=smoothstep(.40,.72,a*.6+b*.25+gap*.35-d*.35);gl_FragColor=vec4(mix(vec3(.10,.30,.75),vec3(.75,1.05,1.25),b*a*1.5),k*(1.-d)*.6);}`})); fall.renderOrder = 5;
  const glow = D.halo('#ffb04a', 5); glow.renderOrder = 8;
  const V = new T.Vector3(), pose = {}, life = {name: '', t: 0, yaw: -0.5}; let rising, bare = null, land3 = null; const put = [];
  const cx = X(isle.x), near = 5.4;
  function build() {
    root.clear(); rush.length = 0; bare = flat(figure('boss-3')); land3 = flat(figure('torn-island')); land3.root.position.set(cx, -0.12, 0); const sand = patch(19.6, -6.8); root.add(back, glow, sand, film, fall, land3.root, bare.root);
    for (let i = 0; i < 16; i++) { const f = flat(figure(i % 2 ? 'reef-a' : 'reef-b')), e = i % 2 ? 1 : -1; f.root.position.set(cx + e * (34 + rnd(i, 3) * 24), -40 + i * 7, -24 - rnd(i, 4) * 26); f.root.rotation.set(0, rnd(i, 5) * 6, e * (0.5 + rnd(i, 6) * 0.5)); f.root.scale.setScalar(1.1 + rnd(i, 7)); f.fade.value = 0; root.add(f.root); rush.push(f); }
    rising = ascent(D,{root,bare,life,film,fall,back,rush,land3,glow,sand});
    root.position.x = 0; root.visible = false; n = 1;
  }
  // The bare creature: which of Astra's moves plays follows from the rules; only its turn towards the archer is worked out here.
  function poseBare(b, now, dt) {
    if (b.mode === 'rise' || !isle.on && !(b.phase === 3 && b.mode === 'fallen')) return;
    if (life.boss !== b) { life.boss = b; life.cam = null; life.yaw = b.face * .5; life.name = ''; }
    const o = life, d = min(dt, 0.1); if (b.mode !== o.name) { o.was = o.name; o.name = b.mode; o.t = 0; } else o.t += d; const tail = MOVES.slam.len - TUNE.boss.slamWarn;
    const m = o.name === 'slamWarn' ? read(MOVES.slam, TUNE.boss.slamWarn - b.t) : o.name === 'stuck' ? o.t < tail ? read(MOVES.slam, TUNE.boss.slamWarn + o.t) : read(MOVES.stuck, o.t - tail) : o.name === 'free' ? read(MOVES.free, o.t) : o.name === 'fallen' ? read(MOVES.fall, o.t) : read(MOVES.idle, now, true);
    const k = o.was === 'rise' && !o.t || o.name === 'stuck' || o.name === 'slamWarn' && o.t > 0.3 ? 1 : 1 - exp(-d * 16);
    for (const q in bare.J) { const j = bare.J[q], arm = /^wallarm\d$/.test(q), r = REST[q]; if (!r && !arm) continue; const p = pose[q] ||= {turn: [0, 0, 0], move: [0, 0, 0], size: arm ? [0.001, 0.001, 0.001] : [1, 1, 1]};
      for (const w of ['turn', 'move', 'size']) { const to = m[w + ' ' + q] || (w === 'size' ? arm ? [0.001, 0.001, 0.001] : [1, 1, 1] : [0, 0, 0]); for (let i = 0; i < 3; i++) p[w][i] += (to[i] - p[w][i]) * k; }
      j.rotation.set(...p.turn); if (r) j.position.set(r[0] + p.move[0], r[1] + p.move[1], r[2] + p.move[2]); j.scale.set(...p.size.map(v => max(v, 0.001))); }
    const want = (b.face || -1) * (/slamWarn|stuck|free|fallen/.test(o.name) ? 0.95 : 0.5); o.yaw += (want - o.yaw) * (1 - exp(-d * 6)); const s = o.yaw > 0 ? -1 : 1; bare.root.rotation.y = o.yaw; bare.root.scale.set(s, 1, 1); // mirrored, so that the arm that falls is always the one on our side
  }
  // Called just before the picture is taken. land: what belongs to the trench.
  function stage(dt, land, actors, b, now) {
    white = b.mode === 'fallen' ? .72 * (isle.on ? soft((.35-b.crumble)/.35) : 1-soft(isle.t/.45)) : 0;
    if (b.mode === 'rise') return rising.stage(b,now);
    const on = isle.on;
    const lies = n && !on && b.mode === 'fallen' && b.phase === 3; if (!n || !on && !lies) { root.visible = false; return; } root.visible = true; const inside = o => { for (const c of root.children) if (c !== o) c.visible = on; };
    const hide = o => { if (o.visible) { o.visible = false; put.push(() => { o.visible = true; }); } };
    if (lies) { inside(bare.root); bare.root.visible = true; if (D.golem) { hide(D.golem.root); hide(D.golem.glow); } bare.root.position.set(X(b.x), 0, -1.2); D.behindRoad(bare.behind.value); bare.root.updateMatrixWorld(true); bare.lit(camera, D.renderer, V.copy(bare.root.position).setY(3), D.hour(), 3); return; } // set down again in the trench
    inside(film); film.visible = true; film.position.set(cx,4.6,-3); film.scale.set(23.4,15.2,21);
    const keep = (v, ...to) => { const was = v.clone(); v.set(...to); put.push(() => v.copy(was)); }, m = W.canal.mesh, u = W.canal.uniforms, far = CANAL.from - 0.35, half = 19.4;
    for (const o of land) if (o !== m && o !== D.sun && o !== D.sky && o !== D.sun.target) hide(o); if (D.golem) { hide(D.golem.root); hide(D.golem.glow); } for (const a of actors) if (a.root && abs(a.root.position.x - cx) > 19) hide(a.root);
    keep(m.position, cx, CANAL.water, (near + far) / 2); keep(m.scale, half * 2 / 420, 1, (near - far) / 12.95); keep(u.bounds.value, far, near, cx - half, cx + half); { const f = scene.fog, a = f.near, c = f.far; f.near = 60; f.far = 400; put.push(() => { f.near = a; f.far = c; }); }
    // the camera sees the whole of the arena; in a narrow window it follows the two of them
    const tan = Math.tan(17 * PI / 180), dist = clamp(18.5 / tan / camera.aspect, 34, 41), sees = tan * camera.aspect * dist, room = max(0, 20 - sees), mid = (X(p.x) + X(b.x)) / 2; life.cam = mix(life.cam ?? mid, mid, 1 - exp(-dt * 3)); const at = cx - 0.5 + clamp(life.cam - cx, -room, room), sh = D.still ? 0 : shake * 0.02;
    camera.fov = 34; camera.position.set(at + sh * (Math.random() - 0.5), 9.6 + sh * (Math.random() - 0.5), dist); camera.lookAt(at, 5.6, 0); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    back.position.set(camera.position.x, camera.position.y, -95); fall.position.set(cx, -3.75, near - 0.05);
    for (const f of rush) { f.y0 ??= f.root.position.y; const drop = 7 * (D.still ? 0 : now); f.root.position.y = ((f.y0 - drop) % 112 + 112 + 45) % 112 - 45; }
    [[cx - 9, 15, 9, '#7fd8ff', 60], [X(b.x), 7, 3, '#ff9a3c', 70], [cx + 13, 3, 8, '#ff7ad0', 36]].forEach(([x, y, z, c, i], k) => { const l = D.lights[k]; if (!l) return; l.position.set(x, y, z); l.color.set(c); l.intensity = i; l.distance = 60; const was = l.decay; l.decay = 1.2; put.push(() => { l.decay = was; }); l.visible = true; });
    bare.root.visible = true; bare.root.position.set(X(b.x), 0, 0); D.behindRoad(bare.behind.value); bare.flash.w = b.flash > 0.12 ? 0.45 : 0; bare.root.updateMatrixWorld(true);
    bare.J.hole.getWorldPosition(V); api.hole = [V.x, V.y, V.z]; glow.position.copy(V); glow.position.z += 1; glow.scale.setScalar(4.4 + 0.5 * sin(now * 6)); glow.visible = b.mode !== 'fallen' && (b.shut <= 0 || b.again > 0);
    bare.lit(camera, D.renderer, V.clone(), D.hour(), 3); land3.lit(camera, D.renderer, land3.root.position, D.hour(), 1); for (const f of rush) f.lit(camera, D.renderer, f.root.position, D.hour(), 5);
  }
  function unstage() { rising?.undo(); for (const f of put) f(); put.length = 0; }
  let white = 0; const api = {build, poseBare, stage, unstage, get ready() { return !!n; }, get white() { return white; }, get bare() { return bare; }, root}; return api;
}
