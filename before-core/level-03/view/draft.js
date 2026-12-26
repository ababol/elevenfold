// What a gust from a grate looks like (rules/updraft.js): the shutters open, white feathers rise, thin lines of wind turn upwards. Made for level 3, usable in any level.
//   const D = makeDrafts(scene, {grate: () => ({root, open(k)}), feather: geometry, tint, uTime});   D.update(drafts, x of the camera in metres, dt, night)
import * as T from 'three';
import {X, S, rnd, clamp01} from './kit.js';
const HIGH = 9.6, FEATHERS = 26, SHOWN = 4; // metres the wind reaches; feathers in one gust; gusts drawn at once
const WIND = {transparent: true, depthWrite: false, side: T.DoubleSide, fog: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor};
// Ribbons that wind around the column. uv.x: along, uv.y: across. seed: each its own height, speed and brightness.
function ribbons() {
  const p = [], uv = [], id = [], ix = []; let n = 0;
  for (let i = 0; i < 15; i++) { const long = i < 6, r = 0.28 + rnd(i, 1) * 0.72, a0 = rnd(i, 2) * 6.28, y0 = long ? 0 : rnd(i, 3) * HIGH * 0.55, len = long ? HIGH : 1.6 + rnd(i, 4) * 3.4, wide = long ? 0.05 : 0.028, N = 34;
    for (let j = 0; j <= N; j++) { const t = j / N, y = y0 + t * len, a = a0 + y * 0.62, k = r * (1.12 - 0.5 * Math.sin(clamp01(y / HIGH) * Math.PI)); for (const s of [-1, 1]) { p.push(Math.cos(a) * k + s * wide, y + 0.12, Math.sin(a) * k); uv.push(t, s); id.push(rnd(i, 5)); } if (j) ix.push(n - 2, n - 1, n, n, n - 1, n + 1); n += 2; } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('id', new T.Float32BufferAttribute(id, 1)); g.setIndex(ix); return g;
}
export function makeDrafts(scene, o) {
  const lines = ribbons(), column = new T.CylinderGeometry(1.25, 0.95, HIGH, 20, 1, true); column.translate(0, HIGH / 2, 0); const tint = new T.Color(o.tint || '#dffcff'), sets = [], D = new T.Object3D();
  const make = () => {
    const root = new T.Group(), u = {uTime: o.uTime, wind: {value: 0}, tint: {value: tint}}, lineMat = new T.ShaderMaterial({...WIND, uniforms: u, vertexShader: 'attribute float id;varying vec2 v;varying float k;void main(){v=uv;k=id;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform float uTime,wind;uniform vec3 tint;varying vec2 v;varying float k;void main(){float run=fract(v.x*.9-uTime*(.55+k*.5)-k*7.);float a=smoothstep(0.,.35,run)*smoothstep(1.,.55,run)*sin(3.14*clamp(v.x,0.,1.))*(1.-abs(v.y));gl_FragColor=vec4(tint*1.25,a*wind*(.35+.5*k));}'});
    const glowMat = new T.ShaderMaterial({...WIND, uniforms: u, vertexShader: 'varying vec2 v;varying float e;void main(){v=uv;vec4 m=modelViewMatrix*vec4(position,1.);e=abs(dot(normalize(normalMatrix*normal),normalize(m.xyz)));gl_Position=projectionMatrix*m;}', fragmentShader: 'uniform float uTime,wind;uniform vec3 tint;varying vec2 v;varying float e;void main(){float s=.8+.2*sin(v.y*16.-uTime*7.);gl_FragColor=vec4(tint*s,pow(max(0.,1.-v.y),1.5)*smoothstep(.05,.85,e)*wind*.26);}'});
    const a = new T.Mesh(lines, lineMat), b = new T.Mesh(column, glowMat), f = new T.InstancedMesh(o.feather, o.featherMat || new T.MeshStandardMaterial({color: '#ffffff', emissive: '#bfeaff', emissiveIntensity: 0.55, side: T.DoubleSide, roughness: 0.8}), FEATHERS), grate = o.grate(); for (const m of [a, b, f]) m.frustumCulled = false; f.castShadow = false; root.add(a, b, f, grate.root); scene.add(root);
    return {root, u, f, a, b, grate, of: null, fly: Array.from({length: FEATHERS}, (_, i) => ({y: -1, a: rnd(i, 11) * 6.28, r: 0.25 + rnd(i, 12) * 0.75, v: 0.7 + rnd(i, 13) * 0.6, spin: rnd(i, 14) * 6.28, s: 0.8 + rnd(i, 15) * 0.5, w: rnd(i, 16)}))};
  };
  return {sets, update(drafts, x, dt, night = 0) {
    const near = drafts.filter(g => Math.abs(X(g.x) - x) < 27).sort((a, b) => Math.abs(X(a.x) - x) - Math.abs(X(b.x) - x)).slice(0, SHOWN + 2); // the same set stays with the same grate, or its feathers would jump
    for (const s of sets) if (s.of && !near.includes(s.of)) s.of = null;
    for (const g of near) if (!sets.some(s => s.of === g)) { const s = sets.find(s => !s.of) || (sets.push(make()), sets.at(-1)); s.of = g; for (const q of s.fly) q.y = -1; }
    for (const s of sets) {
      const g = s.of; s.root.visible = !!g; if (!g) continue; s.root.position.x = X(g.x); s.u.wind.value = g.wind; s.a.visible = s.b.visible = g.wind > 0.01; s.grate.open(g.shut ? 0 : g.open, g.shut, night, g.wind);
      const blows = g.mode === 'blow', tells = g.mode === 'tell'; s.fly.forEach((q, i) => {
        if (q.y < 0) { if (blows ? Math.random() < dt * 5 : tells && i < 7 && Math.random() < dt * 3) { q.y = 0.15; q.a = Math.random() * 6.28; } }
        else if (blows || tells) { q.y += dt * q.v * (blows ? 6.2 : 1.7) * (0.35 + 0.65 * clamp01((HIGH - q.y) / 3)); q.a += dt * 2.3; if (q.y > HIGH - 0.6) q.y = HIGH - 0.6 - Math.random() * 0.5; }
        else { q.y -= dt * (0.9 + q.w * 0.5); q.a += dt * 0.5 * Math.sin(q.spin + q.y); if (q.y < 0.06) q.y = -1; } // the wind is gone: they sink, swinging from side to side
        const r = q.r * (0.75 + q.y * 0.05), swing = blows ? 0 : Math.sin(q.y * 2.6 + q.spin) * 0.35; D.position.set(Math.cos(q.a) * r + swing, Math.max(0, q.y), Math.sin(q.a) * r * 0.8); D.rotation.set(Math.sin(q.a + q.spin) * 0.7, q.spin + q.a, Math.sin(q.spin * 3 + q.y * (blows ? 0.8 : 1.8)) * 1.25); D.scale.setScalar(q.y < 0 ? 0 : q.s * Math.min(1, q.y * 2 + 0.2)); D.updateMatrix(); s.f.setMatrixAt(i, D.matrix);
      }); s.f.instanceMatrix.needsUpdate = true;
    }
  }};
}
// A curled feather, one metre long, standing on its quill: used until a level brings its own.
export function plainFeather() { const p = [], ix = []; for (let j = 0; j <= 8; j++) { const t = j / 8, w = Math.sin(Math.PI * Math.min(1, t * 0.95 + 0.05)) ** 0.7 * 0.17, bend = t * t * 0.28; p.push(bend - w, t + w * 0.5, -0.04 * Math.sin(t * 3), bend, t, 0, bend + w, t + w * 0.5, -0.04 * Math.sin(t * 3)); if (j) { const a = j * 3; for (const k of [0, 1]) ix.push(a - 3 + k, a - 2 + k, a + k, a + k, a - 2 + k, a + 1 + k); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; }
