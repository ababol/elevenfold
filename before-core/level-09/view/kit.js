// Building blocks: every model is made of simple shapes with a colour per corner, merged into one mesh.
import * as T from 'three';
export const S = 0.05;                       // one pixel of the rules is 5 cm here
// The bridge outside the town rises and dips. The rules know a level road; bend.at(x) says how much higher the bridge is there, in metres (view/orbit-land.js). Near the road everything follows it, high up nothing does.
export const bend = {at: () => 0};
export const X = x => x * S, Y = (y, x) => (312 - y) * S + (x === undefined ? 0 : bend.at(x) * Math.max(0, 1 - Math.max(0, 312 - y) * S / 4.5));
export const rnd = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
export const lerp = (a, b, t) => a + (b - a) * t, clamp01 = v => Math.max(0, Math.min(1, v)), smooth = (a, b, v) => { v = clamp01((v - a) / (b - a)); return v * v * (3 - 2 * v); };

/* ---------- shapes, made once ---------- */
const made = {}, once = (k, f) => made[k] ||= f();
export const box = () => once('box', () => new T.BoxGeometry(1, 1, 1));
export const cyl = (top = 1, seg = 10, open = false) => once(`c${top}/${seg}/${open}`, () => new T.CylinderGeometry(top, 1, 1, seg, 1, open)); // radius 1, height 1
export const cone = (seg = 10) => once('k' + seg, () => new T.ConeGeometry(1, 1, seg, 1));
export const ball = (w = 14, h = 10) => once(`b${w}/${h}`, () => new T.SphereGeometry(1, w, h));
export const ico = (d = 1) => once('i' + d, () => new T.IcosahedronGeometry(1, d));
export const ring = (tube = 0.2, seg = 20, arc = 6.2832, sides = 6) => once(`t${tube}/${seg}/${arc}/${sides}`, () => new T.TorusGeometry(1, tube, sides, seg, arc));
export const turned = (key, pts, seg = 14, from = 0, len = 6.2832) => once(`l${key}/${seg}/${from}/${len}`, () => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), seg, from, len));
// A box with cut corners, so its edges catch the light.
export const cut = (w, h, d, c = 0.05) => once(`x${[w, h, d, c].map(v => v.toFixed(3))}`, () => {
  c = Math.min(c, w * 0.4, h * 0.4, d * 0.4); const s = new T.Shape(), a = w / 2 - c, b = h / 2 - c; s.moveTo(-a, -b); s.lineTo(a, -b); s.lineTo(a, b); s.lineTo(-a, b); s.closePath();
  const g = new T.ExtrudeGeometry(s, {depth: d - 2 * c, bevelEnabled: true, bevelThickness: c, bevelSize: c, bevelSegments: 1, steps: 1}); g.translate(0, 0, -(d / 2 - c)); return g;
});
// A triangle block: a gable, w wide, h high, d deep, standing on y = 0.
export const gable = (w, h, d) => once(`g${[w, h, d].map(v => v.toFixed(3))}`, () => { const s = new T.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath(); const g = new T.ExtrudeGeometry(s, {depth: d, bevelEnabled: false}); g.translate(0, 0, -d / 2); return g; });
// A flat plate with an outline of your own, for blades, wings and spikes.
export const plate = (key, pts, d = 0.04, bevel = 0.015) => once('p' + key, () => { const s = new T.Shape(); pts.forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); s.closePath(); const g = new T.ExtrudeGeometry(s, {depth: d, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1}); g.translate(0, 0, -d / 2); return g; });
// An arched opening, w wide and h high, standing on y = 0.
export const arch = (w, h, d = 0.06) => once(`a${[w, h, d].map(v => v.toFixed(3))}`, () => { const s = new T.Shape(), r = w / 2; s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h - r * 1.25); s.quadraticCurveTo(r * 0.95, h - r * 0.35, 0, h); s.quadraticCurveTo(-r * 0.95, h - r * 0.35, -r, h - r * 1.25); s.closePath(); const g = new T.ExtrudeGeometry(s, {depth: d, bevelEnabled: false, curveSegments: 5}); g.translate(0, 0, -d / 2); return g; });

/* ---------- collecting shapes into one mesh ---------- */
const C = new T.Color(), V = new T.Vector3(), N = new T.Vector3(), M = new T.Matrix4(), Q = new T.Quaternion(), R = new T.Euler(), P = new T.Vector3(), Z = new T.Vector3(), NM = new T.Matrix3(), FA = new T.Vector3(), FB = new T.Vector3(), FN = new T.Vector3();
export class Build {
  constructor(joints) { this.pos = []; this.nor = []; this.col = []; this.glow = []; this.bones = []; this.joints = joints; this.at = [new T.Matrix4()]; this.n = 0; }
  push(x = 0, y = 0, z = 0, ry = 0, s = 1, rx = 0, rz = 0) { this.at.push(this.at.at(-1).clone().multiply(M.compose(P.set(x, y, z), Q.setFromEuler(R.set(rx, ry, rz)), typeof s === 'number' ? Z.setScalar(s) : Z.set(...s)))); return this; }
  pop() { this.at.pop(); return this; }
  // o: rx ry rz turn, s scale, j joint, g glow (below 0: only at night), lo how dark the foot is, vary colour noise
  add(geo, color, x = 0, y = 0, z = 0, s = 1, o = {}) {
    M.compose(P.set(x, y, z), Q.setFromEuler(R.set(o.rx || 0, o.ry || 0, o.rz || 0, o.order || 'XYZ')), typeof s === 'number' ? Z.setScalar(s) : Z.set(...s)).premultiply(this.at.at(-1));
    const joint = o.j ? this.joints.find(j => j.name === o.j) : null, ji = joint ? this.joints.indexOf(joint) : 0, off = this.joints ? (joint || this.joints[0]).world : [0, 0, 0];
    NM.getNormalMatrix(M); C.set(color); const v = o.vary ? 1 + (rnd(this.n++, 3) - 0.5) * o.vary : 1, flip = M.determinant() < 0;
    const p = geo.attributes.position, n = geo.attributes.normal, ix = geo.index, count = ix ? ix.count : p.count; geo.boundingBox || geo.computeBoundingBox(); const y0 = geo.boundingBox.min.y, dy = geo.boundingBox.max.y - y0 || 1, lo = o.lo ?? 0.86;
    for (let k = 0; k < count; k++) {
      const q = flip ? k - k % 3 + [0, 2, 1][k % 3] : k, i = ix ? ix.getX(q) : q; const t = lo + (1 - lo) * (p.getY(i) - y0) / dy;
      V.fromBufferAttribute(p, i).applyMatrix4(M); N.fromBufferAttribute(n, i).applyMatrix3(NM).normalize();
      if (this.flat && k % 3 === 0) this.face(p, ix, k, flip); if (this.flat) N.copy(FN);
      this.pos.push(V.x + off[0], V.y + off[1], V.z + off[2]); this.nor.push(N.x, N.y, N.z); this.col.push(C.r * v * t, C.g * v * t, C.b * v * t); this.glow.push(o.g || 0); if (this.joints) this.bones.push(ji);
    }
    return this;
  }
  face(p, ix, k, flip) { const at = (i, v) => v.fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(M); at(k, FA); at(k + (flip ? 2 : 1), FB); at(k + (flip ? 1 : 2), FN); FB.sub(FA); FN.sub(FA); FN.copy(FA.crossVectors(FB, FN)).normalize(); } // for hard, faceted shapes
  done() {
    const g = new T.BufferGeometry(), f = (a, n) => new T.Float32BufferAttribute(a, n);
    g.setAttribute('position', f(this.pos, 3)); g.setAttribute('normal', f(this.nor, 3)); g.setAttribute('color', f(this.col, 3)); g.setAttribute('glow', f(this.glow, 1));
    if (this.joints) { const n = this.bones.length, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); this.bones.forEach((b, i) => { si[i * 4] = b; sw[i * 4] = 1; }); g.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4)); }
    g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}

/* ---------- one look for everything: soft cel shading, a light rim, glowing parts ---------- */
import {shared} from './mat.js';
export {shared};
export function toon(o = {}, patch) {
  const {rim = 0.22, ink = 1, tag = '', ...rest} = o, m = new T.MeshStandardMaterial({vertexColors: true, roughness: 0.72, envMapIntensity: 0.8, ...rest});
  m.uniforms2 = {uFlash: {value: new T.Vector4(1, 1, 1, 0)}, uHot: {value: 0}}; // parts with glow 2 are the ones about to hit: uHot turns them pink
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, shared, m.uniforms2);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow; varying float vGlow; uniform float uTime, uWind;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow; uniform float uNight; uniform vec4 uFlash; uniform float uHot;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= .84;')
      .replace('#include <opaque_fragment>', `if (vGlow > 1.5) outgoingLight = mix(outgoingLight, vec3(1.7, .09, .42), uHot); else outgoingLight = mix(outgoingLight, diffuseColor.rgb * (.95 + .65 * abs(vGlow)), vGlow >= 0. ? clamp(vGlow, 0., 1.) : uNight * .92 * min(1., -vGlow));
        outgoingLight = mix(outgoingLight, uFlash.rgb, uFlash.a);
        #include <opaque_fragment>`);
    patch?.(s);
  };
  m.customProgramCacheKey = () => 'toon' + rim + ink + tag;
  return m;
}
export const mesh = (geo, mat, shadow = true) => { const m = new T.Mesh(geo, mat); m.castShadow = shadow; m.receiveShadow = true; return m; };

/* ---------- jointed figures: one mesh, moved by its joints ---------- */
// joints: [name, parent, x, y, z], places relative to the parent.
export function skeleton(list) {
  const out = []; for (const [name, parent, x, y, z] of list) { const p = out.find(j => j.name === parent), w = p ? p.world : [0, 0, 0]; out.push({name, parent, at: [x, y, z], world: [w[0] + x, w[1] + y, w[2] + z]}); } return out;
}
export function figure(joints, geo, o = {}) {
  const mat = toon({side: T.DoubleSide, tag: 'fig', ...o}), m = new T.SkinnedMesh(geo, mat), J = {}, bones = joints.map(j => { const b = new T.Bone(); b.position.set(...j.at); J[j.name] = b; return b; });
  joints.forEach((j, i) => { if (j.parent) J[j.parent].add(bones[i]); else m.add(bones[i]); });
  m.updateMatrixWorld(true); m.bind(new T.Skeleton(bones)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
  const root = new T.Group(); root.add(m); return {root, mesh: m, J, joints, flash: mat.uniforms2.uFlash.value, hot: mat.uniforms2.uHot, rest() { for (const j of joints) { const b = J[j.name]; b.position.set(...j.at); b.rotation.set(0, 0, 0); b.scale.setScalar(1); } }};
}
