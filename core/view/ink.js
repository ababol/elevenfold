/* Copied from 3d-variants/sella-mh/look/ink.js. Changed for the level: the clean light is worked out from the level's own sun, moon, lamps and sky
   (the first version used fixed colours, so she would have glowed at night), the bright edge takes the sun's colour, and light versions of a mesh
   (mesh.geometry changes with the distance) are followed by the outline.
   The game look for Sella: a layer over any realistic, skinned character so that she reads as clearly as the arcade arrows.
     const look = new Look(root);        // once she and everything she wears are loaded; look.add(mesh, opts) for anything that comes later
     look.level = LEVELS.outlined;       // or any {line, tone, rim}
     look.update(camera, renderer, height)   // each picture, before drawing; height = hers in metres
   Nothing is painted into her textures: at level 0 the materials draw exactly as before. */
import {FINE,shared,style,scalar} from './mat.js';
import {M} from './models.js';
import * as T from 'three';
export const INK = 0x14262b, ACCENT = 0xff5a3c; // same outline and orange as the arrows
export const LEVELS = {real: {line: 0, tone: 0, rim: 0}, outlined: {line: 1, tone: .45, rim: .7}, bold: {line: 1.35, tone: 1, rim: 1}}; // sella.js has the levels of this page
export const LINE = {metres: .009, pixels: 1.25}; // outline: never thinner than either
const HAIR_COPIES = 6, ONE_IN = 3; // the ink behind the hair: every third strand, six times
/* geometry.userData.strand = index numbers per ribbon */
const thin = g => { const n = g.userData.strand; if (!n) return g.index; const a = g.index.array, out = new Uint32Array(Math.ceil(a.length / n / ONE_IN) * n); let k = 0; for (let i = 0; i + n <= a.length; i += n * ONE_IN) { out.set(a.subarray(i, i + n), k); k += n; } return new T.BufferAttribute(out.subarray(0, k), 1); };
const ASIS = {value: new T.Vector2(1, 0)}; // behind: see behindBy in view.js
// A numeric figures setting was tuned for the old wrap, which props still use.
// Damp its gain for characters unless the level supplies a separate exposure.
const ambient = style.environment ?? .75, figures = style.figures ?? 1;
const propGain = figures.props ?? figures;
const actorGain = figures.actors ?? 1 + (propGain - 1) * Math.max(.25, .95 - ambient * 1.8);
// flat() also dresses the Eye, gate, chests and scenery in a material named 'foe'.
// Identify the moving cast once, before the geometry can switch detail levels.
const bodies = new Set([
  'elite', 'bull', 'calf', 'ox', 'barley', 'roller', 'giant', 'whisker', 'lantern-moon', 'living-ink',
  'hand', 'arm', 'tide-coat', 'iron-bloom', 'griffin-paper', 'claw-through', 'beak-through'
]);
function character(root) {
  if ('friend' in root.userData) return true; // newPerson, including Sella
  const mesh = root.getObjectByProperty('isSkinnedMesh', true);
  if (!mesh || mesh.material.name !== 'foe') return false;
  for (const name in M) {
    if (!bodies.has(name) && !/^(foe-|boss\b|rider-|hydra\b|kraken-|w5-(hunter|flower|pillar-arm|petal-arm)|dragon-|wyrm-|eclipse-)/.test(name)) continue;
    const model = M[name];
    if (model[mesh.name]?.includes(mesh.geometry)) return true;
    // The catfish bends its own copy of the mesh.
    if (name === 'whisker' && model.joints.length === mesh.skeleton.bones.length &&
        model.joints.every((j, i) => j.name === mesh.skeleton.bones[i].name)) return true;
  }
  return false;
}
// Pale things that stand in the evening among the lamps. They take the light of
// the place and shade away from it; only the Eye's own lens keeps shining.
const PALE = {eye: /^eye-/, catapult: /^cata-/};
function pale(root) {
  const mesh = root.getObjectByProperty('isSkinnedMesh', true);
  if (mesh) for (const kind in PALE) for (const name in M)
    if (PALE[kind].test(name) && M[name][mesh.name]?.includes(mesh.geometry)) return kind;
  return '';
}
const hush = {
  // The lens looks along x: the barrel behind it lies in the shade.
  eye: 'float towards=smoothstep(-.95,.95,vP.x);',
  catapult: 'float towards=.62;'
};
export class Look {
  constructor(root, {level = LEVELS.outlined} = {}) {
    this.character = FINE && character(root);
    this.pale = FINE && !this.character ? pale(root) : '';
    this.level = level; this.U = {uLine: {value: 0}, uPix: {value: 0}, uTone: {value: 0}, uRim: {value: 0}, uKey: {value: new T.Vector3(.4, .7, .5)}, uSunLum: {value: 3}, uRimC: {value: new T.Color(1, 1, 1)}, uFill: {value: 0}, uSoft: {value: .1}, uInk: {value: new T.Color(INK)}}; this.hulls = []; this.done = new Set();
    const list = []; root.traverse(o => { if (o.isMesh && o.visible && !o.userData.noInk && !o.material.transparent) list.push(o); }); for (const o of list) this.add(o, o.userData.ink);
  }
  /** o: tone = how much of the clean light it takes (0 to 1), back = metres the outline lies behind (hides lines inside a face), push and first = shader lines that move her points (what she wears), hull = false for no outline, copies = true for hair made of ribbons */
  add(mesh, {tone = 1, back = .004, hull = true, copies = false, push = '', first = '', eight = false, behind = ASIS} = {}) {
    if (!this.done.has(mesh.material)) { this.done.add(mesh.material); this.light(mesh.material, tone); } if (!hull) return;
    const U = {...this.U, uBack: {value: back}, uBehind: behind}, head = 'uniform float uLine, uPix, uBack; uniform vec2 uBehind;\n', width = 'float inkW = uLine * max(' + LINE.metres.toFixed(4) + ', uPix * ' + LINE.pixels.toFixed(2) + ' * -mvPosition.z);';
    let ink; if (copies) { /* ribbons have no inside: the same hair, moved a little to all sides, in ink behind the real one */
      const g = new T.InstancedBufferGeometry(); g.index = thin(mesh.geometry); for (const [n, a] of Object.entries(mesh.geometry.attributes)) g.setAttribute(n, a); g.instanceCount = HAIR_COPIES; ink = new T.Mesh(g, new T.MeshBasicMaterial({color: INK, side: T.DoubleSide, toneMapped: false})); ink.matrixAutoUpdate = mesh.matrixAutoUpdate; if (!mesh.matrixAutoUpdate) ink.matrix = mesh.matrix;
      const own = mesh.material.userData.shape; ink.material.onBeforeCompile = s => { own?.(s); Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + head).replace('#include <logdepthbuf_vertex>', `${width} { float a = float(gl_InstanceID) * ${(Math.PI * 2 / HAIR_COPIES).toFixed(5)}; mvPosition.xy += vec2(cos(a), sin(a)) * inkW * .75; mvPosition.z -= uBack; gl_Position = projectionMatrix * mvPosition; }\n#include <logdepthbuf_vertex>`); };
    } else {
      const mat = new T.MeshBasicMaterial({color: INK, side: T.BackSide, toneMapped: false}); if (eight) mat.defines = {EIGHT: ''}; mat.customProgramCacheKey = () => 'ink' + push + first; mat.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + head + (push ? 'attribute vec3 _ref; varying vec3 vRest;\n' : '') + (first ? 'attribute vec3 _sn;\n' : '')).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + first).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (push ? 'vRest = _ref;' + push : '')).replace('#include <logdepthbuf_vertex>', `{ ${width}
        #ifdef USE_SKINNING
          vec3 n = -normalize(transformedNormal);
        #else
          vec3 n = normalize(normalMatrix * normal);
        #endif
        mvPosition.xyz += n * inkW; mvPosition.xyz *= 1. + (uBack + inkW * 3.) / max(.1, -mvPosition.z); /* from far the line is thick for her size: it must stay behind her face */ gl_Position = projectionMatrix * mvPosition; gl_Position.z = gl_Position.z * uBehind.x + uBehind.y * gl_Position.w; }\n#include <logdepthbuf_vertex>`); };
      if (mesh.isSkinnedMesh) { ink = new T.SkinnedMesh(mesh.geometry, mat); ink.bindMode = mesh.bindMode; ink.bind(mesh.skeleton, mesh.bindMatrix); ink.bindMatrixInverse.copy(mesh.bindMatrixInverse); } else ink = new T.Mesh(mesh.geometry, mat); ink.position.copy(mesh.position); ink.quaternion.copy(mesh.quaternion); ink.scale.copy(mesh.scale);
    }
    ink.frustumCulled = !!ink.isSkinnedMesh && mesh.frustumCulled; ink.userData.noInk = ink.userData.hull = true; mesh.parent.add(ink); this.hulls.push([ink, mesh, copies]);
  }
  /** cleaner light: two soft steps of light and shade, and a bright edge on the side of the sun */
  light(mat, amount) {
    if (!mat.isMeshStandardMaterial) return; const before = mat.onBeforeCompile, key = mat.customProgramCacheKey?.bind(mat), U = this.U;
    // Some boss materials replace the cache key later (e.g. paper.js also draws lamps).
    if (this.character && mat.name === 'foe') mat.defines = {...mat.defines, INK_CHARACTER: 1};
    mat.customProgramCacheKey = () => (key ? key() : '') + (this.finish ? 'moon' : shared.uCanal && mat.userData.originalLight ? 'original' : this.character ? 'character' : 'look' + this.pale) + amount + (mat.name === 'face'); mat.onBeforeCompile = (s, r) => { before?.call(mat, s, r); Object.assign(s.uniforms, U); if (this.finish) return this.finish(s, mat, amount);
      const original = shared.uCanal && mat.userData.originalLight, actor = this.character, fine = FINE && !original && !actor;
      if (actor) {
        Object.assign(s.uniforms, {uFine:shared.uFine, uBlood:shared.uBlood, uPale:shared.uPale, uCool:shared.uCool, uEmber:shared.uEmber});
        s.fragmentShader='uniform float uFine,uBlood,uPale,uCool,uEmber;\n'+s.fragmentShader;
      }
      if(fine){
        s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if(uFine>0.){
          // Broad highlights only. The colour and the normals belong to the model.
          ${mat.name==='face'?'roughnessFactor=mix(roughnessFactor,.64,uFine);metalnessFactor*=1.-uFine;':`
          vec3 dye=diffuseColor.rgb;
          float hide=step(dye.b,dye.r*.53)*step(dye.g,dye.r*.78);
          float trim=max(metalnessFactor,hide*step(.4,dye.r)*step(.39,dye.g)*.62);
          metalnessFactor=mix(metalnessFactor,trim,uFine);
          roughnessFactor=mix(roughnessFactor,mix(mix(roughnessFactor,.56,hide),.32,trim),uFine);`}
        }`);
        Object.assign(s.uniforms,{uFine:shared.uFine,uBlood:shared.uBlood,uEmber:shared.uEmber,uCool:shared.uCool,uPale:shared.uPale,uLocal:shared.uLocal,uHush:shared.uHush,uCalm:shared.uCalm});
        s.fragmentShader='uniform float uFine,uBlood,uEmber,uCool,uPale,uHush,uCalm; uniform vec2 uLocal;\n'+s.fragmentShader;
      }
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTone, uRim, uSunLum, uFill, uSoft; uniform vec3 uKey, uRimC;').replace('#include <opaque_fragment>', `{ vec3 W = vec3(.2126, .7152, .0722), A = max(diffuseColor.rgb, vec3(.002)) * RECIPROCAL_PI; float t = uTone * ${amount.toFixed(2)};
      ${fine ? 't*=1.-.62*uFine;' : ''}// what falls on her, in two clear steps: shade, light, and a little highlight. Its colour stays that of the sun, the moon or the lamp
      vec3 D = reflectedLight.directDiffuse / A; float m = dot(D, W), x = m / uSunLum, q = uSunLum * (.70 * smoothstep(.24 - uSoft, .24 + uSoft, x) + .24 * smoothstep(.74 - uSoft, .74 + uSoft, x));
      vec3 sky3 = reflectedLight.indirectDiffuse / A, flat3 = A * (D / max(m, 1e-4) * q + mix(sky3, vec3(dot(sky3, W)), .25)); float g = dot(flat3, W); flat3 = max(vec3(0.), mix(vec3(g), flat3, 1.14)); outgoingLight = mix(outgoingLight, flat3 + totalSpecular * .3 + totalEmissiveRadiance, t);
      ${fine ? `vec3 source=outgoingLight;
      if(uFine<1.){
      ` : ''}outgoingLight += diffuseColor.rgb * uFill; // as the townspeople have it, so her face is never black
      vec3 V = normalize(vViewPosition); float edge = pow(max(0., 1. - abs(dot(normal, V))), 2.6) * smoothstep(-.15, .5, dot(normal, uKey)); outgoingLight += (vec3(${mat.name === 'face' ? '0.' : '.10'}) + diffuseColor.rgb) * uRimC * smoothstep(.40, .72, edge) * uRim * ${(.5 * amount).toFixed(3)}; outgoingLight = max(outgoingLight, 0.); /* at an edge a colour can come out below nothing, and the next line would turn that into a white dot */ float most = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)); outgoingLight *= min(1., (most < .86 ? most : .86 + .17 * (1. - exp(-(most - .86) / .17))) / max(most, 1e-3));${fine ? `
      }
      if(uFine>0.){
      vec3 base=outgoingLight;
      outgoingLight=source;
      float silk=${mat.name==='face'?'0.':'1.'};
      float sheen=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),3.);
      outgoingLight += diffuseColor.rgb * vec3(1.13,1.025,.92) * (uFill*${mat.name==='face'?'1.36':'1.92'}+${mat.name==='foe'?'.11':'.195'}+.11*silk*sheen)+uRimC*sheen*${mat.name==='foe'?'.125':'.095'}; // as the townspeople have it, so her face is never black
      ${mat.name==='face'?`
      // A warm diffuse wrap softens the cheek in a backlit pose.
      outgoingLight=outgoingLight*.86+diffuseColor.rgb*vec3(.385,.259,.175);`:''}
      outgoingLight+=vec3(.76,.19,.04)*uEmber*sheen; vec3 V = normalize(vViewPosition); float edge = pow(max(0., 1. - abs(dot(normal, V))), 2.6) * smoothstep(-.15, .5, dot(normal, uKey)); outgoingLight += (vec3(${mat.name === 'face' ? '0.' : '.10'}) + diffuseColor.rgb) * uRimC * smoothstep(.02, .94, edge) * uRim * ${(.5 * amount).toFixed(3)}; // Preserve dark dyed folds against sunlit walls. Give light cloth
      // and faces the stronger sky fill they had in the original light.
      float keyValue=dot(outgoingLight,W);
      // Keep folds legible against bright snow without darkening skin or metal highlights.
      ${mat.name==='face'?'':'outgoingLight*=1.-.35*uPale*(1.-smoothstep(.14,.86,keyValue));'}
      outgoingLight+=(outgoingLight*(uCool*.51+uLocal.x*.355))*(smoothstep(.035,.30,keyValue)-.29);
      outgoingLight=max(vec3(0.),mix(vec3(dot(outgoingLight,W)),outgoingLight,1.+.30*uLocal.x));
      ${mat.name==='foe'?`
      // Keep dark hides distinct from the copper trees behind them.
      if(uBlood>0.){
        float lit=smoothstep(.04,.25,keyValue);
        outgoingLight*=1.+uBlood*(.37*lit-.15);
        outgoingLight+=uBlood*sheen*vec3(.039,.016,.027);
      }`:''}
      float peak=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
      if(peak>1.1)outgoingLight*=(1.1+.35*(1.-exp(-(peak-1.1)/.35)))/peak;
      outgoingLight=mix(base,outgoingLight*${scalar(propGain)},uFine);
      }
      ${this.pale ? `float calm=${this.pale==='catapult' ? 'uCalm>0.?1.:uHush' : 'uHush'}; if(calm>0.){
        ${hush[this.pale]}
        vec3 place=reflectedLight.indirectDiffuse/A;
        vec3 tint=clamp(place/max(dot(place,W),.001),.6,1.5);
        float paint=smoothstep(.20,.50,dot(diffuseColor.rgb,W));
        float round=.5+.5*dot(normal,uKey);
        float level=mix(${this.pale==='eye' ? `.88,${scalar(.29*(style.hush ?? 1))}` : `uCalm>0.?.5:1.,uCalm>0.?mix(uCalm,${scalar(.60*(style.catapult ?? 1))},uHush):${scalar(.60*(style.catapult ?? 1))}`},paint)*(.60+.62*round)*mix(.80,1.16,towards);
        outgoingLight=mix(outgoingLight,outgoingLight*mix(vec3(1.),tint,.16+.2*uBlood)*level,calm);
        ${this.pale==='eye' ? `// Its gold falls softly on the shell just below the lens, never on the hood or the barrel.
        float off=max(0.,length(vP.yz-vec2(1.58,0.))-.52);
        outgoingLight+=uHush*diffuseColor.rgb*vec3(.17,.095,.03)*exp2(-40.*off*off)*smoothstep(.12,.62,vP.x)*(1.-smoothstep(1.10,1.50,vP.y));` : ''}
      }` : ''}` : actor ? `
      // Use the ordinary key, shadow steps, face fill and sun-facing rim above.
      // Only give the film curve a little room in the folds, without lifting the whites.
      if(uFine>0.){
        float lightness=dot(outgoingLight,W);
        float shade=1.-smoothstep(.045,.34,lightness);
        vec3 lit=outgoingLight*(1.+.14*shade)*mix(vec3(1.),vec3(1.19,1.08,1.115),uBlood);
        // Restore a little of the moon's colour in the red shade.
        lit=max(vec3(0.),mix(vec3(dot(lit,W)),lit,1.+.085*uBlood*shade));
        // Keep the key's modelling as the sky reflection fades at dusk.
        float dusk=uEmber*${scalar(Math.max(0,1-ambient/.55))};
        lit*=1.+dusk*vec3(.25,.36,.48);
        lit*=1.+uCool*vec3(.31,.38,.16)-uCool*.054*shade-.17*uPale;
        // Allow for the film shoulder on pale hair and hides.
        float moon=1.-smoothstep(0.,.6,uBlood);
        lit*=1.+moon*${mat.name==='foe'? '(-.12*smoothstep(.08,.30,lightness))' : '(.095*shade-.055*smoothstep(.34,.62,lightness))'};
        outgoingLight=mix(outgoingLight,lit*${scalar(actorGain)},uFine);
      }` : ''} /* never so bright that the glow of the level washes out her eyes */ }\n#include <opaque_fragment>`);
      // After sunset the lens is warm gold, lightest round the pupil.
      if (this.pale==='eye') s.fragmentShader=s.fragmentShader.replace('diffuseColor.rgb * 1.65',
        'diffuseColor.rgb * mix(vec3(1.65), mix(vec3(1.72,1.50,1.36),vec3(1.52,1.10,.62),smoothstep(.30,.56,length(vP.yz-vec2(1.58,0.)))), uHush)');
      if (original) {
        // The travel gate: its cream frame stays readable, a step below the lamps.
        s.uniforms.uHush=shared.uHush;
        s.fragmentShader='uniform float uHush;\n'+s.fragmentShader.replace('#include <opaque_fragment>',
          `outgoingLight*=1.-uHush*${scalar(style.frame ?? .22)}*smoothstep(.20,.50,dot(diffuseColor.rgb,vec3(.2126,.7152,.0722)));
          #include <opaque_fragment>`);
      }
      if (shared.uCanal) {
        Object.assign(s.uniforms, {uCanal:shared.uCanal,uFine:shared.uFine});
        s.fragmentShader = 'uniform bool uCanal;'+(original?'uniform float uFine;':'')+'\n'+s.fragmentShader.replace('#include <opaque_fragment>',
          `#include <opaque_fragment>
          if(uFine>0. && !uCanal) gl_FragColor.a=${original?'-1.':'.5'};`);
      }
    }; mat.needsUpdate = true;
  }
  /** how strong it is depends on her size on the screen: full from the game's distance, softer in a close-up */
  update(cam, renderer, height = 1.75, at = null, light = null) {
    const V = this._v ??= new T.Vector3(), S = this._s ??= new T.Vector2(), half = Math.tan(cam.fov * Math.PI / 360) / cam.zoom; S.set(0, renderer.domElement.clientHeight || 720); if (at) V.copy(at); else V.set(0, 0, 0); const d = Math.max(.1, V.sub(cam.position).length()), size = height / (2 * d * half), k = 1 - (1 - (this.level.near ?? .4)) * T.MathUtils.smoothstep(size, .7, 1.4), {line, tone, rim, fill = 0, soft = .1} = this.level;
    this.size = size; this.U.uLine.value = line * k; this.U.uPix.value = 2 * half / S.y; this.U.uTone.value = tone * (.5 + .5 * k); this.U.uRim.value = rim * k; this.U.uFill.value = fill + (light ? light.night * .13 : 0); this.U.uSoft.value = soft; if (light) { this.U.uKey.value.copy(light.light || light.dir).transformDirection(cam.matrixWorldInverse); const c = light.sun, l = light.strength; this.U.uSunLum.value = Math.max(.3, l * (.2126 * c.r + .7152 * c.g + .0722 * c.b)); this.U.uRimC.value.copy(c).multiplyScalar(.12 + l * .24); }
    for (const m of this.done) if (m.userData.far) m.userData.far.value = 2 * half / S.y * .9; /* thin hair ribbons stay about two pixels wide, so far-away hair keeps its colour */
    for (const [ink, mesh, copies] of this.hulls) { ink.visible = line > 0 && mesh.visible; if (!copies && ink.geometry !== mesh.geometry) ink.geometry = mesh.geometry; }
  }
}
