// Gives a figure of the game (enemy or boss, view/models.js) the look of Sella "Comet Scarf": flat colours, two steps of light, thin warm line.
//   const f = flat(foe('dewcap'));   each picture, before drawing: f.lit(camera, renderer, position, light)
// The model file stays the kind the game loads: colour per point, _kj = (kind, joint). Kinds used: 0 plain, 13 glowing, 14 flashes when it is about to hit.
import * as T from 'three';
import {Look} from './ink.js';
import {WORKS} from './mat.js';
export const LEVEL = {line: .36, near: .35, colour: '#32212b', tone: .44, rim: .9, soft: .19, fill: .14}; // Sella's own numbers
function lineNormals(g) { // one shared direction per place and joint: an unbroken line round hard edges
  if (g.attributes._sn) return; const p = g.attributes.position, n = g.attributes.normal, k = g.attributes._kj, at = new Map(), out = new Float32Array(p.count * 3), id = new Array(p.count);
  for (let i = 0; i < p.count; i++) { const key = id[i] = `${Math.round(p.getX(i) * 2e3)},${Math.round(p.getY(i) * 2e3)},${Math.round(p.getZ(i) * 2e3)},${k.getY(i)}`; const s = at.get(key) || [0, 0, 0]; if (!at.has(key)) at.set(key, s); s[0] += n.getX(i); s[1] += n.getY(i); s[2] += n.getZ(i); }
  for (let i = 0; i < p.count; i++) { if (k.getX(i) === 13 || k.getX(i) === 25) { out.set([-n.getX(i), -n.getY(i), -n.getZ(i)], i * 3); continue; } /* lights have no line */ const s = at.get(id[i]), l = Math.hypot(...s); if (l > .05) for (let j = 0; j < 3; j++) out[i * 3 + j] = s[j] / l; else out.set([n.getX(i), n.getY(i), n.getZ(i)], i * 3); } g.setAttribute('_sn', new T.BufferAttribute(out, 3));
}
export const prepare = m => { for (const g of m.solid) lineNormals(g); }; // slow for the boss: done while the player is in the menu
export function flat(f, geometries = []) {
  const U = {uQuiet: f.quiet = {value: new T.Vector3(0, 99, 99)} /* these joints (from y to z) step back into dull brass: x = how much */, uFlash: {value: f.flash}, uHot: f.hot, uFade: f.fade, uTough: f.tough, uHurt: f.hurt, uTime2: {value: 0}, uSeed: f.seed = {value: 1}, uBehind: f.behind = {value: new T.Vector2(1, 0)}}; for (const g of geometries) lineNormals(g);
  for (const o of f.meshes) { lineNormals(o.geometry);
    const m = o.material = new T.MeshStandardMaterial({vertexColors: true, roughness: .86, metalness: 0, envMapIntensity: .8, side: T.DoubleSide, shadowSide: T.BackSide}); m.name = 'foe';
    m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 _kj; flat varying float vK, vQ; uniform vec3 uQuiet; varying vec3 vP; uniform vec2 uBehind;').replace('#include <project_vertex>', '#include <project_vertex>\ngl_Position.z = gl_Position.z * uBehind.x + uBehind.y * gl_Position.w;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK = _kj.x; vQ = _kj.y > uQuiet.y && _kj.y < uQuiet.z ? uQuiet.x : 0.; vP = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        flat varying float vK, vQ; varying vec3 vP; uniform float uHot, uFade, uTough, uHurt, uTime2, uSeed; uniform vec4 uFlash; float ch(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5); }
        float cn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(ch(i), ch(i + vec3(1, 0, 0)), f.x), mix(ch(i + vec3(0, 1, 0)), ch(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(ch(i + vec3(0, 0, 1)), ch(i + vec3(1, 0, 1)), f.x), mix(ch(i + vec3(0, 1, 1)), ch(i + vec3(1, 1, 1)), f.x), f.y), f.z); }${WORKS}
        // Light climbs the fibres of the seed (after Astra's shots.js). p: from the middle of the seed
        vec3 resin(vec3 p, float facing) { float y = p.y / 1.89, x = p.x - .246 * y * y, a = atan(x, p.z * 1.5), t = a + .057 * sin(5. * y) + .02 * sin(7. * a + 9. * y), v = abs(sin(t * 6. + 1.1 * y)), vein = 1. - smoothstep(.032, .21, v), bud = abs(x + .08 * y) + .73 * y * y;
          vec3 c = mix(vec3(.30, .05, .004), vec3(1.54, .32, .012), pow(max(facing, 0.), 1.4)) * (.77 + .23 * v); c += exp(-6. * x * x - 3. * y * y) * vec3(1.6, .62, .02); c += vec3(1.7, .95, .08) * (1. - smoothstep(.132, .268, bud)); return c + vein * vec3(1.3, .52, .06); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        int ki = int(vK + .5); if (uFade > 0.) { float n = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))); if (n < uFade) discard; }
        if (uTough > .5) { if (ki == 13) diffuseColor.rgb = vec3(.42, .10, 1.); else if (ki == 14) diffuseColor.rgb = vec3(.16, .03, .42); else diffuseColor.rgb *= vec3(.62, .52, .86); }
        float crack = 0.; if (uHurt > 0.) { // thin glowing cracks with burnt edges, spreading as it takes hits
          float zone = smoothstep(.62 - uHurt * .5, .70 - uHurt * .5, cn(vP * .42 + 7.)), jag = cn(vP * 3.1) * .16, line = abs(cn(vP * vec3(1.15, .85, 1.15) + jag) - .5);
          crack = zone * (1. - smoothstep(.006, .022 + .012 * uHurt, line)); diffuseColor.rgb *= mix(vec3(1.), vec3(.26, .17, .19), zone * (1. - smoothstep(.02, .13, line)) * .85); }`)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
        if (ki == 13) gl_FragColor.rgb = mix(gl_FragColor.rgb, diffuseColor.rgb * 1.65, .9); if (ki == 14) gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.9, .10, .42) * (.8 + .2 * sin(uTime2 * 24.)), uHot);
        if (ki == 23) { vec3 rw = (vec4(reflect(-normalize(vViewPosition), normal), 0.) * viewMatrix).xyz; gl_FragColor.rgb += works(rw) * (diffuseColor.rgb * .9 + .02) * .55; } if (ki == 26) { vec3 ii = normalize(normal + .09 * sin(vP.yzx * 4. + uTime2 * vec3(1.7, 2.3, 1.9))), rw = (vec4(reflect(-normalize(vViewPosition), ii), 0.) * viewMatrix).xyz; float fr = pow(1. - clamp(dot(normalize(vViewPosition), ii), 0., 1.), 2.6); gl_FragColor.rgb = vec3(.010, .011, .020) + works(rw) * .11 + vec3(.34, .26, .95) * fr * .42 + vec3(1.5, .05, .09) * smoothstep(.16, .5, diffuseColor.r); } if (ki == 25) gl_FragColor.rgb = resin(vP - vec3(-.46, 2.39, 1.55), dot(normalize(vViewPosition), normal)) * uSeed;
        if (crack > 0.) gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(2.1, .62, .12) * (.75 + .25 * sin(uTime2 * 3. + vP.y * 1.7)), crack); gl_FragColor.rgb = mix(gl_FragColor.rgb, uFlash.rgb, uFlash.a); if (vQ > 0.) gl_FragColor.rgb = mix(gl_FragColor.rgb, min(1., dot(gl_FragColor.rgb, vec3(.21, .72, .07))) * vec3(.60, .49, .31), vQ);`); };
    m.customProgramCacheKey = () => 'foeflat'; o.castShadow = o.receiveShadow = true; o.userData.ink = {tone: 1, back: .006, first: 'objectNormal = _sn;', behind: f.behind}; }
  const look = new Look(f.root, {level: LEVEL}); look.U.uInk.value.set(LEVEL.colour); for (const [ink] of look.hulls) { ink.material.color.set(LEVEL.colour); ink.layers.set(1); }
  f.look = look; f.lit = (camera, renderer, at, light, height = 1.7) => { U.uTime2.value += .016; look.update(camera, renderer, height, at, light); }; return f;
}
