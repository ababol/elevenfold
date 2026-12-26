// The drawn look of the shared monsters (flat.js) with two surfaces more: lit paper (kind lamp; f.paper = how bright) and brushed ink (kind shell).
import {flat as plain} from './flat.js';
export function flat(f, geometries) {
  plain(f, geometries); f.paper = {value: 1.15};
  for (const {material: m} of f.meshes) { const before = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { before.call(m, s, r); s.uniforms.uLit = f.paper; s.fragmentShader = 'uniform float uLit;\n' + s.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\nif (ki == 11) gl_FragColor.rgb += mix(diffuseColor.rgb, vec3(1., .78, .42) * dot(diffuseColor.rgb, vec3(.5, .4, .1)), .35) * uLit; if (ki == 19) gl_FragColor.rgb *= .16;'); }; m.customProgramCacheKey = () => 'foeflatpaper'; }
  return f;
}
