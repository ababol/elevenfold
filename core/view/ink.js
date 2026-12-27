/* Copied from 3d-variants/sella-mh/look/ink.js. Changed for the level: the clean light is worked out from the level's own sun, moon, lamps and sky
   (the first version used fixed colours, so she would have glowed at night), the bright edge takes the sun's colour, and light versions of a mesh
   (mesh.geometry changes with the distance) are followed by the outline.
   The game look for Sella: a layer over any realistic, skinned character so that she reads as clearly as the arcade arrows.
     const look = new Look(root);        // once she and everything she wears are loaded; look.add(mesh, opts) for anything that comes later
     look.level = LEVELS.outlined;       // or any {line, tone, rim}
     look.update(camera, renderer, height)   // each picture, before drawing; height = hers in metres
   Nothing is painted into her textures: at level 0 the materials draw exactly as before. */
import {FINE,shared} from './mat.js';
import * as T from 'three';
export const INK = 0x14262b, ACCENT = 0xff5a3c; // same outline and orange as the arrows
export const LEVELS = {real: {line: 0, tone: 0, rim: 0}, outlined: {line: 1, tone: .45, rim: .7}, bold: {line: 1.35, tone: 1, rim: 1}}; // sella.js has the levels of this page
export const LINE = {metres: .009, pixels: 1.25}; // outline: never thinner than either
const HAIR_COPIES = 6, ONE_IN = 3; // the ink behind the hair: every third strand, six times
/* geometry.userData.strand = index numbers per ribbon */
const thin = g => { const n = g.userData.strand; if (!n) return g.index; const a = g.index.array, out = new Uint32Array(Math.ceil(a.length / n / ONE_IN) * n); let k = 0; for (let i = 0; i + n <= a.length; i += n * ONE_IN) { out.set(a.subarray(i, i + n), k); k += n; } return new T.BufferAttribute(out.subarray(0, k), 1); };
const ASIS = {value: new T.Vector2(1, 0)}; // behind: see behindBy in view.js
export class Look {
  constructor(root, {level = LEVELS.outlined} = {}) {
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
    mat.customProgramCacheKey = () => (key ? key() : '') + (this.finish ? 'moon' : 'look') + amount + (mat.name === 'face'); mat.onBeforeCompile = (s, r) => { before?.call(mat, s, r); Object.assign(s.uniforms, U); if (this.finish) return this.finish(s, mat, amount);
      if(FINE){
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
        Object.assign(s.uniforms,{uFine:shared.uFine,uBlood:shared.uBlood,uEmber:shared.uEmber,uGarden:shared.uGarden,uFrost:shared.uFrost,uLocal:shared.uLocal});
        s.fragmentShader='uniform float uFine,uBlood,uEmber,uGarden,uFrost; uniform vec2 uLocal;\n'+s.fragmentShader;
      }
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTone, uRim, uSunLum, uFill, uSoft; uniform vec3 uKey, uRimC;').replace('#include <opaque_fragment>', `{ vec3 W = vec3(.2126, .7152, .0722), A = max(diffuseColor.rgb, vec3(.002)) * RECIPROCAL_PI; float t = uTone * ${amount.toFixed(2)};
      ${FINE ? 't*=1.-.62*uFine;' : ''}// what falls on her, in two clear steps: shade, light, and a little highlight. Its colour stays that of the sun, the moon or the lamp
      vec3 D = reflectedLight.directDiffuse / A; float m = dot(D, W), x = m / uSunLum, q = uSunLum * (.70 * smoothstep(.24 - uSoft, .24 + uSoft, x) + .24 * smoothstep(.74 - uSoft, .74 + uSoft, x));
      vec3 sky3 = reflectedLight.indirectDiffuse / A, flat3 = A * (D / max(m, 1e-4) * q + mix(sky3, vec3(dot(sky3, W)), .25)); float g = dot(flat3, W); flat3 = max(vec3(0.), mix(vec3(g), flat3, 1.14)); outgoingLight = mix(outgoingLight, flat3 + totalSpecular * .3 + totalEmissiveRadiance, t);
      ${FINE ? `vec3 source=outgoingLight;
      if(uFine<1.){
      ` : ''}outgoingLight += diffuseColor.rgb * uFill; // as the townspeople have it, so her face is never black
      vec3 V = normalize(vViewPosition); float edge = pow(max(0., 1. - abs(dot(normal, V))), 2.6) * smoothstep(-.15, .5, dot(normal, uKey)); outgoingLight += (vec3(${mat.name === 'face' ? '0.' : '.10'}) + diffuseColor.rgb) * uRimC * smoothstep(.40, .72, edge) * uRim * ${(.5 * amount).toFixed(3)}; outgoingLight = max(outgoingLight, 0.); /* at an edge a colour can come out below nothing, and the next line would turn that into a white dot */ float most = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)); outgoingLight *= min(1., (most < .86 ? most : .86 + .17 * (1. - exp(-(most - .86) / .17))) / max(most, 1e-3));${FINE ? `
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
      // and faces the stronger sky fill they had in the original garden.
      float keyValue=dot(outgoingLight,W);
      // Keep folds legible against bright snow without darkening skin or metal highlights.
      ${mat.name==='face'?'':'outgoingLight*=1.-.35*uFrost*(1.-smoothstep(.14,.86,keyValue));'}
      outgoingLight+=(outgoingLight*(uGarden*.51+uLocal.x*.355))*(smoothstep(.035,.30,keyValue)-.29);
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
      outgoingLight=mix(base,outgoingLight,uFine);
      }` : ''} /* never so bright that the glow of the level washes out her eyes */ }\n#include <opaque_fragment>`); }; mat.needsUpdate = true;
  }
  /** how strong it is depends on her size on the screen: full from the game's distance, softer in a close-up */
  update(cam, renderer, height = 1.75, at = null, light = null) {
    const V = this._v ??= new T.Vector3(), S = this._s ??= new T.Vector2(), half = Math.tan(cam.fov * Math.PI / 360) / cam.zoom; S.set(0, renderer.domElement.clientHeight || 720); if (at) V.copy(at); else V.set(0, 0, 0); const d = Math.max(.1, V.sub(cam.position).length()), size = height / (2 * d * half), k = 1 - (1 - (this.level.near ?? .4)) * T.MathUtils.smoothstep(size, .7, 1.4), {line, tone, rim, fill = 0, soft = .1} = this.level;
    this.size = size; this.U.uLine.value = line * k; this.U.uPix.value = 2 * half / S.y; this.U.uTone.value = tone * (.5 + .5 * k); this.U.uRim.value = rim * k; this.U.uFill.value = fill + (light ? light.night * .13 : 0); this.U.uSoft.value = soft; if (light) { this.U.uKey.value.copy(light.light || light.dir).transformDirection(cam.matrixWorldInverse); const c = light.sun, l = light.strength; this.U.uSunLum.value = Math.max(.3, l * (.2126 * c.r + .7152 * c.g + .0722 * c.b)); this.U.uRimC.value.copy(c).multiplyScalar(.12 + l * .24); }
    for (const m of this.done) if (m.userData.far) m.userData.far.value = 2 * half / S.y * .9; /* thin hair ribbons stay about two pixels wide, so far-away hair keeps its colour */
    for (const [ink, mesh, copies] of this.hulls) { ink.visible = line > 0 && mesh.visible; if (!copies && ink.geometry !== mesh.geometry) ink.geometry = mesh.geometry; }
  }
}
