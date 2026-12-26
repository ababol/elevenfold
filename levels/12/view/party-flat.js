// The drawn look (core/view/flat.js) for the things of the party: lamps a, b and c blink in turn, the tiles of the dance floor light up on the beat, and some parts always shine. Their kinds are 40 to 49, see glb.js.
//   const f = flat(figure(n), solids);   f.lamp.value = strength of lamps a, b, c;   f.beat.value = beats since the song began
import * as T from 'three';
import {flat as plain} from './flat.js';
export function flat(f, geometries) {
  plain(f, geometries); const U = {uLamp: f.lamp = {value: new T.Vector3(1, 1, 1)}, uBeat: f.beat = {value: 0}}, AT = 'if (crack > 0.)';
  for (const o of f.meshes) { const m = o.material, before = m.onBeforeCompile;
    m.onBeforeCompile = (s, r) => { before.call(m, s, r); Object.assign(s.uniforms, U); if (!s.fragmentShader.includes(AT)) throw Error('party-flat.js: core/view/flat.js has changed');
      s.fragmentShader = 'uniform vec3 uLamp; uniform float uBeat;\n' + s.fragmentShader.replace(AT, `if (ki >= 40) { float on = ki == 40 ? uLamp.x : ki == 41 ? uLamp.y : ki == 42 ? uLamp.z : ki > 43 ? step(.5, fract(float(ki - 44) * .618 + floor(uBeat) * .3334)) * (.35 + .65 * exp(-fract(uBeat) * 2.2)) : .8; if (ki > 43) on *= .75; gl_FragColor.rgb = mix(gl_FragColor.rgb * .8, diffuseColor.rgb * 1.7 + .12, on); }
        ${AT}`); };
    m.customProgramCacheKey = () => 'partyflat'; }
  return f;
}
