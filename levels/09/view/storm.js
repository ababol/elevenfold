// What the magnets do to the place in the last two parts of the fight. tide: the canal runs dry and the wheels under the road show. bloom: the northern lights are pulled down into field lines around the hand, and loose iron floats.
// Nothing of it exists until it is needed; at tide = bloom = 0 it costs nothing.
import * as T from 'three';
import {storm} from './areas.js';
import {still, M} from './models.js';
import {rnd, lerp, clamp01, smooth} from './kit.js';
import {shared} from './mat.js';
export {storm};
const ADD = {transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, fog: false};
// A flat band along a path that always turns its broad side to the camera.
function band(paths, wide) {
  const at = [], next = [], side = [], id = [], index = []; for (const [n, P] of paths.entries()) for (let i = 0; i < P.length; i++) { const q = P[Math.min(i + 1, P.length - 1)], o = i + 1 < P.length ? P[i] : P[i - 1]; for (const s of [-1, 1]) { at.push(P[i].x, P[i].y, P[i].z); next.push(q.x - o.x, q.y - o.y, q.z - o.z); side.push(s, i / (P.length - 1)); id.push(n, wide(n)); } if (i) { const k = at.length / 3 - 4; index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(at, 3)); g.setAttribute('along', new T.Float32BufferAttribute(next, 3)); g.setAttribute('side', new T.Float32BufferAttribute(side, 2)); g.setAttribute('id', new T.Float32BufferAttribute(id, 2)); g.setIndex(index); return g;
}
function fieldLines() { // the field of a magnet stood on end: every line leaves the top and comes home below; the outer ones run up into the sky
  const paths = []; for (const [R, n] of [[5.2, 3], [8, 4], [11.5, 5]]) for (let k = 0; k < n; k++) { const turn = (k + rnd(k, R) * 0.6) / n * Math.PI * 2, P = []; for (let i = 0; i <= 44; i++) { const a = lerp(0.2, Math.PI - 0.2, i / 44), r = R * Math.sin(a) ** 2 + 0.5; P.push(new T.Vector3(r * Math.sin(a) * Math.cos(turn), r * Math.cos(a) * 1.25, r * Math.sin(a) * Math.sin(turn) * 0.75)); } paths.push(P); }
  const down = paths.length; for (let k = 0; k < 9; k++) { const P = [], x = (k - 4) * 9 + rnd(k, 3) * 5, z = -20 - rnd(k, 4) * 22; for (let i = 0; i <= 44; i++) { const u = i / 44, e = u ** 1.7; P.push(new T.Vector3(lerp(x, 0, e) + Math.sin(u * 5 + k) * 2.2 * (1 - e), lerp(30 + rnd(k, 5) * 8, 5.2, 1 - (1 - u) ** 1.6), lerp(z, 0, e))); } paths.push(P); }
  return {geo: band(paths, n => n < down ? 0.10 + rnd(n, 9) * 0.10 : 1.1 + rnd(n, 9) * 1.3), down};
}
export function makeStorm(scene, W, sky) {
  const G = new T.Group(); G.visible = false; scene.add(G); let lines = null, bits = null, bed = null, waterY = W.canal.mesh.position.y;
  function build() {
    const f = fieldLines(), m = new T.ShaderMaterial({...ADD, side: T.DoubleSide, uniforms: {uTime: shared.uTime, k: {value: 0}, down: {value: f.down}}, vertexShader: `attribute vec3 along;attribute vec2 side,id;varying vec2 u;varying float n,far,front;uniform float down;void main(){u=side;front=smoothstep(-1.5,2.,position.z);n=id.x;far=step(down-.5,n);vec4 p=modelViewMatrix*vec4(position,1.);vec3 a=normalize((modelViewMatrix*vec4(along,0.)).xyz),s=normalize(cross(a,normalize(p.xyz)));float w=id.y*mix(1.,mix(1.,.12,side.y*side.y),far);p.xyz+=s*side.x*w;gl_Position=projectionMatrix*p;}`,
      fragmentShader: `varying vec2 u;varying float n,far,front;uniform float uTime,k;void main(){float e=1.-u.x*u.x,go=fract(u.y*2.-uTime*(.55+.1*sin(n*3.))+n*.37),spark=pow(go,9.);float shown=smoothstep(u.y-.12,u.y+.02,k*1.15);vec3 g=mix(vec3(.10,.95,.52),vec3(.12,.62,1.),fract(n*.41)),c=mix(g*(.20+1.3*spark)*pow(e,1.5),g*.42*pow(e,.8)*(.55+.45*sin(u.x*9.+n*4.+uTime*.8)*sin(u.x*23.-uTime))*smoothstep(0.,.25,u.y),far);gl_FragColor=vec4(c*(1.-.72*front*(1.-far))*shown*smoothstep(0.,.03,u.y)*smoothstep(1.,.97,u.y),1.);}`}); 
    lines = new T.Mesh(f.geo, m); lines.frustumCulled = false; lines.renderOrder = 12; G.add(lines);
    bits = new T.Group(); G.add(bits); const kinds = ['cog', 'cog', 'spindle', 'cog', 'foe-saw'].filter(n => M[n]); // loose iron
    for (let i = 0; i < 22; i++) { const n = kinds[i % kinds.length], q = still(n, 1), box = M[n].solid[0].boundingBox, big = box.getSize(new T.Vector3()).length(), g = new T.Group(); q.position.copy(box.getCenter(new T.Vector3())).negate(); g.add(q); const want = 0.7 + rnd(i, 21) * 1.5; g.scale.setScalar(want / big); g.userData = {r: 6.5 + rnd(i, 22) * 9, a: rnd(i, 23) * 6.28, y: 1.2 + rnd(i, 24) * 8, v: 0.10 + rnd(i, 25) * 0.16, s: rnd(i, 26) * 6}; bits.add(g); }
  }
  // at: where its heart is [x, y, z]
  return {group: G, get lines() { return lines; }, bed(o) { if (!lines) build(); bed = o; o.visible = false; scene.add(o); }, update(dt, now, at) {
    const {tide, bloom} = storm, on = tide > 0.001 || bloom > 0.001; W.canal.mesh.visible = tide < 0.985; W.canal.mesh.position.y = waterY - 3.4 * tide ** 1.4; if (bed) { bed.visible = tide > 0.02; bed.userData.turn?.(now); } G.visible = bloom > 0.001; sky.u.pull.value.set(Math.atan2(at[0] - storm.eye, 26), smooth(0.05, 0.9, bloom)); if (!on || !G.visible) return; if (!lines) build();
    G.position.set(...at); lines.material.uniforms.k.value = bloom; for (const g of bits.children) { const u = g.userData, a = u.a + now * u.v, up = smooth(u.s / 9, u.s / 9 + 0.35, bloom); g.visible = up > 0.01; g.position.set(Math.cos(a) * u.r, lerp(-at[1] - 1.5, u.y - at[1] + Math.sin(now * 0.7 + u.s) * 0.35, up), Math.sin(a) * u.r * 0.55 - 4.6); g.rotation.set(now * 0.3 + u.s, now * 0.4, u.a); }
  }};
}
