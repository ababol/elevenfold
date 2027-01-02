// Ribbons of light that fly from one point: fireworks over the roofs and splashes on the water, both worked out on the graphics card from one number, their age.
//   const F = makeSparks(scene);  F.burst({x, y, z, size, colour: [r, g, b], life, seed});  F.splash(x, z, size);  each picture: F.update(dt, canvas width / height)
import * as T from 'three';
const RAYS = 92, STEPS = 9, random = s => { let a = s * 7919 + 13; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; };
function shape(up) { // up: a splash goes up from the water in a crown; otherwise a ball
  const r = random(up ? 3 : 5), dir = [], tail = [], ix = []; let n = 0;
  for (let i = 0; i < RAYS; i++) { const a = r() * 6.283, z = up ? 0.35 + r() * 0.65 : r() * 2 - 1, k = up ? 0.12 + (1 - z) * 0.75 + r() * 0.12 : Math.sqrt(1 - z * z), v = up ? 0.35 + r() * 0.65 : 0.72 + r() * 0.28, wide = 0.5 + r() * 0.8, late = r();
    for (let j = 0; j <= STEPS; j++) { for (const s of [-1, 1]) { dir.push(Math.cos(a) * k * v, z * v, Math.sin(a) * k * v); tail.push(j / STEPS, s, wide, late); } if (j) ix.push(n - 2, n - 1, n, n, n - 1, n + 1); n += 2; } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(dir, 3)); g.setAttribute('tail', new T.Float32BufferAttribute(tail, 4)); g.setIndex(ix); return g;
}
const LIGHT = {transparent: true, depthWrite: false, side: T.DoubleSide, fog: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor};
// k: age 0..1. drag: how soon it slows down, fall: how far it sinks, lag: how long the tail is, thick: metres
const vertexShader = `attribute vec4 tail;uniform float k,size,drag,fall,lag,thick,aspect;varying float a,e;
vec3 at(float t){return position*size*(1.-exp(-drag*t))/(1.-exp(-drag))+vec3(0.,-fall*size*t*t,0.);}
void main(){float t=max(0.,k-lag*(1.-tail.x)*(.4+.6*k)),u=max(0.,t-.02);vec4 p=projectionMatrix*modelViewMatrix*vec4(at(t),1.),q=projectionMatrix*modelViewMatrix*vec4(at(u+.0001*step(t,.0001)),1.);
 vec2 d=(p.xy/p.w-q.xy/q.w)*vec2(aspect,1.);d=length(d)>1e-5?normalize(d):vec2(0.,1.);p.xy+=vec2(-d.y/aspect,d.x)*tail.y*thick*tail.z*projectionMatrix[1][1]*sin(3.1416*min(1.,.12+tail.x*.88))*step(.001,t);
 a=tail.x*tail.x*smoothstep(1.,.62-.2*tail.w,k);e=tail.y;p.z=min(p.z,p.w*.99999);gl_Position=p;}`;
const fragmentShader = 'uniform vec3 c;varying float a,e;void main(){gl_FragColor=vec4(c*(.5+1.1*pow(max(0.,1.-abs(e)),2.)),a);}';
export function makeSparks(scene, {fireworks = 5, splashes = 8} = {}) {
  const ball = shape(false), crown = shape(true), pool = (g, n, o) => Array.from({length: n}, () => { const m = new T.Mesh(g, new T.ShaderMaterial({...LIGHT, vertexShader, fragmentShader, uniforms: {k: {value: 0}, size: {value: 1}, aspect: {value: 1.6}, c: {value: new T.Vector3(1, 1, 1)}, ...Object.fromEntries(Object.entries(o).map(([k, v]) => [k, {value: v}]))}})); m.frustumCulled = false; m.visible = false; m.renderOrder = 11; m.userData.span3 = [0, 0]; /* phones: only in the picture itself, never in the stored far land (core/view/backdrop.js), which showed every burst twice. That picture ends before the bursts, so they lie at its far end (vertexShader) */ m.life = 1; m.age = 0; m.wait = 0; scene.add(m); return m; });
  const sky = pool(ball, fireworks, {drag: 3.2, fall: 0.42, lag: 0.42, thick: 0.13}), wet = pool(crown, splashes, {drag: 0.35, fall: 1.25, lag: 0.2, thick: 0.035}), rings = [];
  const start = (list, o) => { const m = list.find(m => !m.visible && !m.wait) || list.reduce((a, b) => a.age / a.life > b.age / b.life ? a : b); m.position.set(o.x, o.y, o.z); m.material.uniforms.size.value = o.size; m.material.uniforms.c.value.set(...o.colour); m.life = o.life; m.age = -(o.wait || 0); m.visible = false; m.wait = 1; return m; };
  const COLOURS = [[4.6, 2.0, 0.6], [4.4, 0.6, 0.45], [0.8, 2.2, 4.4], [3, 1, 3.9], [3.8, 3.1, 1.9]];
  return {
    burst(o) { start(sky, {size: 7, life: 2.6, colour: COLOURS[Math.floor(Math.random() * 5)], ...o}); },
    // A show over the roofs behind x: n of them, one after the other
    show(x, n) { for (let i = 0; i < Math.min(n, fireworks); i++) this.burst({x: x + (Math.random() - 0.5) * 34, y: 15 + Math.random() * 7, z: -44 - Math.random() * 14, size: 8 + Math.random() * 5, wait: i * 0.55 + Math.random() * 0.3}); },
    splash(x, z, size = 1, y = -0.88) { start(wet, {x, y, z, size: 1.25 * size, life: 0.75 + 0.12 * size, colour: [0.95, 1.55, 2.1]}); },
    update(dt, aspect) { for (const m of [...sky, ...wet]) { if (!m.wait && !m.visible) continue; m.age += dt; const k = m.age / m.life; if (k >= 0 && !m.visible && k < 1 && sky.includes(m)) window.boom?.(m.position.x); m.visible = k >= 0 && k < 1; if (k >= 1) m.wait = 0; const u = m.material.uniforms; u.k.value = Math.max(0, k); u.aspect.value = aspect; } },
    get glows() { return sky.filter(m => m.visible).map(m => ({x: m.position.x, k: m.age / m.life, c: m.material.uniforms.c.value})); },
  };
}
