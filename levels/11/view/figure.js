// The figures of The Last Hunt: the shared ones (view/models.js, view/flat.js) with three things more that Astra's movements ask for.
//   A part that a movement hides (visible = false) shrinks to a point, with everything on it. Parts can grow into other shapes (morph targets). shines: how much the golden mask glows, 0 to 1.
import * as T from 'three';
import {figure, M} from './models.js';
import {flat} from './flat.js';
function hides(skeleton) {
  const up = skeleton.update.bind(skeleton), gone = b => { for (; b && b.isBone; b = b.parent) if (!b.visible) return true; return false; };
  skeleton.update = () => { up(); skeleton.bones.forEach((b, i) => { if (gone(b)) skeleton.boneMatrices.fill(0, i * 16, i * 16 + 12); }); };
}
function shines(f, m) {
  const was = m.onBeforeCompile, line = '#include <opaque_fragment>'; m.customProgramCacheKey = () => 'huntfoe';
  m.onBeforeCompile = (s, r) => { was.call(m, s, r); s.uniforms.uShines = f.shines; s.uniforms.uBrow = f.brow; s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float uShines, uBrow;\nvoid main() {').replace(line, `${line}\n if (int(vK + .5) == 12) gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(2.3, 1.45, .42) * (.88 + .12 * sin(uTime2 * 11.)), uShines * .8);`)
    // The mask and its inlaid lines are separate materials. Only the mask's
    // inlays are above six metres in bind space (the others trim the feet).
    .replace('#include <tonemapping_fragment>', `
      if (uBrow != 0. && vP.y > 6.) {
        if (ki == 13) gl_FragColor.rgb = uBrow < 0.
          ? mix(gl_FragColor.rgb, vec3(.018,.006,.009), -uBrow)
          : gl_FragColor.rgb + vec3(5.,3.8,1.9) * uBrow;
        if (ki == 12) gl_FragColor.rgb *= 1. + .58 * uBrow;
      }
      #include <tonemapping_fragment>`); };
}
export function drawn(name) {
  const src = M[name], f = figure(name), w = f.mesh.morphTargetInfluences; hides(f.mesh.skeleton);
  if (w) for (const n of src.shaped || []) { const o = new T.Object3D(); o.userData.noInk = true; Object.assign(o, {isMesh: true, visible: false, morphTargetInfluences: w, morphTargetDictionary: f.mesh.morphTargetDictionary}); f.J[n].add(o); } // a stand-in for the part, so that a movement finds its shapes where the file has them
  flat(f, src.solid); f.shines = {value: 0}; f.brow = {value: 0}; for (const m of f.meshes) shines(f, m.material); if (w) for (const [ink] of f.look.hulls) ink.morphTargetInfluences = w; return f;
}
