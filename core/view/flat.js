// Gives a figure of the game (enemy or boss, view/models.js) the look of Sella "Comet Scarf": flat colours, two steps of light, thin warm line.
//   const f = flat(foe('dewcap'));   each picture, before drawing: f.lit(camera, renderer, position, light)
// The model file stays the kind the game loads: colour per point, _kj = (kind, joint). Kinds used: 0 plain, 13 glowing, 14 flashes when it is about to hit.
import * as T from 'three';
import {Look} from './ink.js';
import {SURFACES, shared, PHONE} from './mat.js';
// The fan over the travel gate, as Arnaud picked it (28 December 2026): each leaf glows warm at the lamp and cools to a pale blue green at its tip,
// rounded towards its frame, the middle leaf brightest. All leaves stand upright in the model file and are turned by their joints, so vP.y runs along the leaf.
const FAN = `
        if (vP.y > 3.4 && abs(vP.x) < .37 && vP.z < .3) {
          float along = clamp((vP.y - 3.42) / 1.3, 0., 1.), pane = smoothstep(.12, .24, diffuseColor.g), late = mix(.45, 1., uFanLate);
          float side = abs(vP.x) / mix(.05, .28, smoothstep(0., .75, along)), middle = smoothstep(.07, .085, vP.z);
          vec3 warm = mix(vec3(1.30, 1.14, 1.14), vec3(.84, .89, 1.05), smoothstep(.0, .85, along)) * (1. + .16 * middle);
          warm *= 1.08 - .27 * smoothstep(.45, 1.05, side) - .12 * smoothstep(.86, 1., along);
          warm *= mix(vec3(1.), mix(vec3(.92, .62, .40), vec3(.62, .50, .58), smoothstep(.0, .8, along)), uFanRed); // under the red moon amber at the lamp, dusky at the tips
          gl_FragColor.rgb *= mix(vec3(1.), mix(vec3(1.10, .94, 1.22), warm, pane), late);
        } else {
          // The green doors and brackets below it take the same deep teal.
          float leafy = smoothstep(.01, .06, diffuseColor.g - max(diffuseColor.r, diffuseColor.b));
          gl_FragColor.rgb *= mix(vec3(1.), vec3(.74, .72, .98), leafy * uFanLate);
        }
        `;
// Soft noise in cells of one metre. Phones look it up in a small cube (32 cells, then it repeats): worked out at each point it was 24 sines for the cracks of a boss that fills the picture.
const NOISE = PHONE ? 'uniform highp sampler3D uNoise; float cn(vec3 p) { vec3 i = floor(p), f = fract(p); return textureLod(uNoise, (i + f * f * (3. - 2. * f) + .5) / 32., 0.).r; }'
  : 'float cn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(ch(i), ch(i + vec3(1, 0, 0)), f.x), mix(ch(i + vec3(0, 1, 0)), ch(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(ch(i + vec3(0, 0, 1)), ch(i + vec3(1, 0, 1)), f.x), mix(ch(i + vec3(0, 1, 1)), ch(i + vec3(1, 1, 1)), f.x), f.y), f.z); }';
let cube = null; const clouds = () => { if (cube) return cube; const N = 32, a = new Uint16Array(N ** 3); for (let i = 0; i < a.length; i++) { const v = Math.sin(i % N * 127.1 + (i / N | 0) % N * 311.7 + (i / N / N | 0) * 74.7) * 43758.5; a[i] = T.DataUtils.toHalfFloat(v - Math.floor(v)); } cube = new T.Data3DTexture(a, N, N, N); Object.assign(cube, {format: T.RedFormat, type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, wrapR: T.RepeatWrapping, unpackAlignment: 1, needsUpdate: true}); return cube; };
export const LEVEL = {line: .36, near: .35, colour: '#32212b', tone: .44, rim: .9, soft: .19, fill: .14}; // Sella's own numbers
function lineNormals(g) { // one shared direction per place and joint: an unbroken line round hard edges
  if (g.attributes._sn) return; const p = g.attributes.position, n = g.attributes.normal, k = g.attributes._kj, at = new Map(), out = new Float32Array(p.count * 3), id = new Array(p.count);
  for (let i = 0; i < p.count; i++) { const key = id[i] = `${Math.round(p.getX(i) * 2e3)},${Math.round(p.getY(i) * 2e3)},${Math.round(p.getZ(i) * 2e3)},${k.getY(i)}`; const s = at.get(key) || [0, 0, 0]; if (!at.has(key)) at.set(key, s); s[0] += n.getX(i); s[1] += n.getY(i); s[2] += n.getZ(i); }
  for (let i = 0; i < p.count; i++) { if (k.getX(i) === 13 || SURFACES.bare.includes(k.getX(i))) { out.set([-n.getX(i), -n.getY(i), -n.getZ(i)], i * 3); continue; } /* lights have no line */ const s = at.get(id[i]), l = Math.hypot(...s); if (l > .05) for (let j = 0; j < 3; j++) out[i * 3 + j] = s[j] / l; else out.set([n.getX(i), n.getY(i), n.getZ(i)], i * 3); } g.setAttribute('_sn', new T.BufferAttribute(out, 3));
}
export const prepare = m => { for (const g of m.solid) lineNormals(g); }; // slow for the boss: done while the player is in the menu
export function flat(f, geometries = []) {
  const U = {uFlash: {value: f.flash}, uHot: f.hot, uFade: f.fade, uTough: f.tough, uHurt: f.hurt, uTime2: {value: 0}, uBehind: f.behind = {value: new T.Vector2(1, 0)}}; for (const g of geometries) lineNormals(g);
  U.uQuiet = f.quiet = {value: new T.Vector3(0, 99, 99)}; /* these joints (from y to z) step back into dull brass: x = how much */ U.uSeason = f.season = {value: new T.Vector3()}; U.uSleep = f.sleep = {value: new T.Vector2()}; // the sleeping house: x = how much of the snow is left on it, y = how many of its windows are lit
  Object.assign(U, SURFACES.drawn.uniforms?.(f)); if (PHONE) U.uNoise = {value: clouds()};
  const fan = f.model === 'gate-a'; if (fan) U.uFanLate = shared.uHush, U.uFanRed = shared.uBlood;
  // A program that may throw points away keeps a phone's chip from skipping what lies behind something else, so everything inside a boss was coloured too. So only what is just fading has such a program (warm.js prepares both).
  const looks = [], fades = on => { for (const m of looks) { if (on) m.defines.FADES = ''; else delete m.defines.FADES; m.needsUpdate = true; } }; let gone = f.fade.value;
  Object.defineProperty(f.fade, 'value', {get: () => gone, set(v) { if (v > 0 !== gone > 0) fades(v > 0); gone = v; }});
  for (const o of f.meshes) { lineNormals(o.geometry);
    const m = o.material = new T.MeshStandardMaterial({vertexColors: true, roughness: .86, metalness: 0, envMapIntensity: .8, side: T.DoubleSide, shadowSide: T.BackSide}); m.name = 'foe'; looks.push(m); m.userData.fades = true; if (gone > 0) m.defines.FADES = '';
    m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 _kj; flat varying float vK, vQ; uniform vec3 uQuiet; varying vec3 vP; uniform vec2 uBehind;').replace('#include <project_vertex>', '#include <project_vertex>\ngl_Position.z = gl_Position.z * uBehind.x + uBehind.y * gl_Position.w;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK = _kj.x; vQ = _kj.y > uQuiet.y && _kj.y < uQuiet.z ? uQuiet.x : 0.; vP = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        uniform vec3 uSeason; uniform vec2 uSleep;
        flat varying float vK, vQ; varying vec3 vP; uniform float uHot, uFade, uTough, uHurt, uTime2; uniform vec4 uFlash; float ch(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5); }
        ${NOISE}${SURFACES.glsl}${SURFACES.drawn.glsl || ''}${fan ? 'uniform float uFanLate, uFanRed;' : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        int ki = int(vK + .5);
        #ifdef FADES
          if (fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))) < uFade) discard;
        #endif
        if (uTough > .5) { if (ki == 13) diffuseColor.rgb = vec3(.42, .10, 1.); else if (ki == 14) diffuseColor.rgb = vec3(.16, .03, .42); else diffuseColor.rgb *= vec3(.62, .52, .86); }
        float crack = 0.; if (uHurt > 0.) { // thin glowing cracks with burnt edges, spreading as it takes hits
          float zone = smoothstep(.62 - uHurt * .5, .70 - uHurt * .5, cn(vP * .42 + 7.)), jag = cn(vP * 3.1) * .16, line = abs(cn(vP * vec3(1.15, .85, 1.15) + jag) - .5);
          crack = zone * (1. - smoothstep(.006, .022 + .012 * uHurt, line)); diffuseColor.rgb *= mix(vec3(1.), vec3(.26, .17, .19), zone * (1. - smoothstep(.02, .13, line)) * .85); }`)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
        if (ki == 13) { float lit = 1.; if (uSleep.x > 0.) lit = max(1. - uSleep.x, smoothstep(0., .06, uSleep.y * 1.06 - ch(floor(vP * vec3(.8, .55, .8)) + 3.))); gl_FragColor.rgb = mix(vec3(.055, .085, .13) + gl_FragColor.rgb * .10, mix(gl_FragColor.rgb, diffuseColor.rgb * 1.65, .9), lit); } if (ki == 14) gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.9, .10, .42) * (.8 + .2 * sin(uTime2 * 24.)), uHot);
        if (uSleep.x > 0.) { vec3 upV = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz); float n = cn(vP * 1.6) * .3 + cn(vP * 5.) * .1, drift = 1. - smoothstep(.0, .5, vP.y - 2.7 - n * 3.), cap = smoothstep(.04, .34, dot(normal, upV) + (n - .2) * 1.9 - .05); float s = max(cap, drift) * smoothstep(0., .25, uSleep.x - n * .8 * (1. - uSleep.x)); if (ki != 13 || cap > .5) gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(.80, .88, .97) * (.35 + .65 * clamp(dot(gl_FragColor.rgb, vec3(.6)) + .45, 0., 1.)), s); }
        ${SURFACES.drawn.shine || ''}${fan ? FAN : ''}if (crack > 0.) gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(2.1, .62, .12) * (.75 + .25 * sin(uTime2 * 3. + vP.y * 1.7)), crack); gl_FragColor.rgb = mix(gl_FragColor.rgb, uFlash.rgb, uFlash.a); if (vQ > 0.) gl_FragColor.rgb = mix(gl_FragColor.rgb, min(1., dot(gl_FragColor.rgb, vec3(.21, .72, .07))) * vec3(.60, .49, .31), vQ);
        if (uSeason.x != 0.) {
          // Signed season (negative on the departing skin), clock and heartbeat.
          float k = uSeason.y, h = vP.y, x = abs(vP.x);
          if (uSeason.x < 0.) {
            bool fire = uSeason.x < -1.5;
            float front = k * 20. - (fire ? 1.28 : 1.54);
            float d = front - h + .66*sin(1.33*vP.x + h*.42) + .22*sin(4.*h - vP.z*3.);
            // Burn the fan from its scalloped rim towards the temples.
            if (fire && h>11.8 && vP.z< -3.55)
              d = max(d, length(vP.xy-vec2(-1.2,13.41)) + 32.*(k-.54) - 6.);
            if (abs(d)<2.8) d += (cn(vP*2.7)-.5)*1.25;
            vec3 c = gl_FragColor.rgb;
            if (fire) {
              c = mix(c, vec3(.34,.075,.016)*(.38+dot(c,vec3(.67))), smoothstep(-1.85,-.16,d));
              c = mix(c, vec3(.018,.006,.013)+c*.18, smoothstep(-.15,.47,d));
              c += vec3(.61,.059,.002)*(1.-smoothstep(.0,.54,abs(d)));
              c += vec3(3.6,.89,.06)*(1.-smoothstep(.01,.159,abs(d)));
            } else {
              // Keep the glint on the wrists and shoulders while the panes turn.
              float edge = 1.-smoothstep(.01,.26,abs(d));
              c += vec3(.38,.57,.17)*edge*mix(.18,1.,smoothstep(2.,3.8,x));
            }
            gl_FragColor.rgb = c;
          } else if (uSeason.x < 1.5 && h < 1.8) {
            gl_FragColor.rgb += vec3(.18,.36,.016)*(1.-smoothstep(.02,.58,h))*(1.-smoothstep(.13,.31,k));
          } else if (uSeason.x > 1.5 && ki == 13 && vP.x>3. && h<5.) {
            gl_FragColor.rgb *= mix(vec3(.33,.095,.075),vec3(1.),smoothstep(.42,.68,k));
          } else if (uSeason.x > 1.5 && ki == 13 && x < 3. && h > 4. && h < 9.2)
            gl_FragColor.rgb *= uSeason.z;
        }`); };
    m.customProgramCacheKey = () => fan ? 'foeflat fan' : 'foeflat'; o.castShadow = o.receiveShadow = true; o.userData.ink = {tone: 1, back: .006, first: 'objectNormal = _sn;', behind: f.behind}; }
  const colour = fan ? '#12302f' : LEVEL.colour, look = new Look(f.root, {level: fan ? {...LEVEL, line: .2} : LEVEL}); look.U.uInk.value.set(colour); for (const [ink] of look.hulls) { ink.material.color.set(colour); ink.layers.set(1); }
  f.look = look; f.lit = (camera, renderer, at, light, height = 1.7) => { U.uTime2.value += .016; look.update(camera, renderer, height, at, light); }; return f;
}
