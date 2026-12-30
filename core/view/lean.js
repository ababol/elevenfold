// Phones and tablets: the same light for far less work. Nearly everything the graphics chip does in a picture is working out surfaces, not placing them (with one plain colour on everything, 94 % of the work for each point of the screen is gone; tests/gpu.js),
// and a phone that works that hard slows itself down after half a minute (Arnaud's recordings of 26 December 2026). mat.js loads this first; on a computer nothing here is used.
//   lean()                    changes the parts three.js builds its drawing programs from. Before the first material is made
//   softLight(renderer)(env)  after a new light was made (view/sky.js and the levels' own skies): lays the soft reflections out flat, in a corner of that picture that three.js leaves empty
import * as T from 'three';
// Safari's engine on a computer (mat.js calls this instead of lean): the same picture, with fewer looks at the sun's shadow, 16 for each point. A surface turned away from the sun gets no light from it, in the shade or not, so it doesn't ask. And the light that comes through a leaf uses what the leaf has already asked: sunShade.
export function once() {
  const C = T.ShaderChunk, change = (k, a, b) => { if (!C[k].includes(a)) throw Error(`three.js has changed: ${k}`); C[k] = C[k].replace(a, b); }; change('shadowmap_pars_fragment', '#if NUM_DIR_LIGHT_SHADOWS > 0', 'float sunShade = 1.0;\n#if NUM_DIR_LIGHT_SHADOWS > 0');
  const was = 'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ],'; change('lights_fragment_begin', was, `{
		#ifdef SUN_THROUGH
		bool sunny = true;
		#else
		bool sunny = dot( geometryNormal, directLight.direction ) > 0.0;
		#ifdef USE_CLEARCOAT
		sunny = sunny || dot( geometryClearcoatNormal, directLight.direction ) > 0.0;
		#endif
		#endif
		sunShade = ( directLight.visible && receiveShadow && sunny ) ? getShadow( directionalShadowMap[ i ],`); const end = 'vDirectionalShadowCoord[ i ] ) : 1.0;'; change('lights_fragment_begin', end, end + '\n\t\tdirectLight.color *= sunShade; }');
}
const TILE = 32, SOFT = [1, 0.8, 0.6, 0.4], full = T.ShaderChunk.cube_uv_reflection_fragment.replace('vec4 textureCubeUV(', 'vec4 fullCubeUV('); // SOFT: how rough the surface is that sees each of the four sheets
let on = false;
export function lean() {
  if (on) return; on = true; const C = T.ShaderChunk, change = (k, a, b) => { if (!C[k].includes(a)) throw Error(`three.js has changed: ${k}`); C[k] = C[k].replace(a, b); };
  // What a surface mirrors and what lights it from all sides came from 4 look-ups in a folded cube, each with its own search for the right face. Soft reflections now need one or two look-ups on a flat sheet; only shiny things still take the long way.
  C.cube_uv_reflection_fragment = full.replace(/#endif\s*$/, `
	vec3 softCubeUV( sampler2D envMap, vec3 d, float sheet ) {
		d /= abs( d.x ) + abs( d.y ) + abs( d.z ); vec2 o = d.y >= 0.0 ? d.xz : ( 1.0 - abs( d.zx ) ) * vec2( d.x >= 0.0 ? 1.0 : - 1.0, d.z >= 0.0 ? 1.0 : - 1.0 );
		float size = exp2( CUBEUV_MAX_MIP ); return textureLod( envMap, ( vec2( 1.5, 2.0 ) * size + vec2( sheet * ${TILE}.0 + 1.0, 1.0 ) + ( o * 0.5 + 0.5 ) * ${TILE - 2}.0 ) * vec2( CUBEUV_TEXEL_WIDTH, CUBEUV_TEXEL_HEIGHT ), 0.0 ).rgb;
	}
	vec4 textureCubeUV( sampler2D envMap, vec3 sampleDir, float roughness ) {
		if ( roughness < 0.4 ) return fullCubeUV( envMap, sampleDir, roughness );
		float at = ( 1.0 - min( roughness, 1.0 ) ) * 5.0, sheet = floor( at ), part = at - sheet; vec3 c = softCubeUV( envMap, sampleDir, sheet ); if ( part > 0.02 ) c = mix( c, softCubeUV( envMap, sampleDir, min( sheet + 1.0, 3.0 ) ), part ); return vec4( c, 1.0 );
	}
#endif`);
  // A lamp gives rough things only its light, not a highlight nobody sees.
  const k = 'lights_fragment_begin', call = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );', at = C[k].indexOf(call); if (at < 0) throw Error('three.js has changed: ' + k);
  C[k] = C[k].slice(0, at) + `{
		#ifdef STANDARD
			if ( material.roughness > 0.5 ) reflectedLight.directDiffuse += saturate( dot( geometryNormal, directLight.direction ) ) * directLight.color * BRDF_Lambert( material.diffuseColor ); else
		#endif
		${call} }` + C[k].slice(at + call.length);
  // The same goes for the sun on rough walls, wood, bark and leaves: only light, no highlight.
  change('lights_physical_pars_fragment', 'reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );', `if ( material.roughness < 0.6 ) reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );`);
  // A lamp that is out (all of them by day), or too far away to reach this point, is left at once.
  change('lights_pars_begin', 'vec3 lVector = pointLight.position - geometryPosition;', `vec3 lVector = pointLight.position - geometryPosition;
		if ( pointLight.color == vec3( 0.0 ) || pointLight.distance > 0.0 && dot( lVector, lVector ) >= pointLight.distance * pointLight.distance ) { light.direction = vec3( 0.0, 1.0, 0.0 ); light.color = vec3( 0.0 ); light.visible = false; return; }`);
  // The sun's shadow is looked up once; the light through a leaf (mat.js) uses it again: sunShade
  change('shadowmap_pars_fragment', '#if NUM_DIR_LIGHT_SHADOWS > 0', 'float sunShade = 1.0;\n#if NUM_DIR_LIGHT_SHADOWS > 0');
  const was = 'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;'; change(k, was, was.replace('directLight.color *= ', 'sunShade = ') + '\n\t\tdirectLight.color *= sunShade;');
}
export function softLight(renderer) {
  const sheet = new T.WebGLRenderTarget(TILE * SOFT.length, TILE, {type: T.HalfFloatType, depthBuffer: false, generateMipmaps: false}), eye = new T.Camera(), scene = new T.Scene(), quad = new T.Mesh(new T.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad); let ask = null, copy = null;
  const mat = (fragmentShader, defines = {}) => new T.ShaderMaterial({depthTest: false, depthWrite: false, blending: T.NoBlending, toneMapped: false, defines, uniforms: {from: {value: null}}, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader});
  return env => {
    const h = env.height, most = Math.log2(h / 4), to = renderer.getRenderTarget(), clear = renderer.autoClear; renderer.autoClear = false;
    ask ||= mat(`uniform sampler2D from;
${full}
      void main(){vec2 p=gl_FragCoord.xy-.5;float k=floor(p.x/${TILE}.);p.x-=k*${TILE}.;vec2 o=(p-.5)/${TILE - 2}.*2.-1.;vec3 d=vec3(o.x,1.-abs(o.x)-abs(o.y),o.y);if(d.y<0.)d.xz=(1.-abs(d.zx))*vec2(d.x>=0.?1.:-1.,d.z>=0.?1.:-1.);
      gl_FragColor=vec4(fullCubeUV(from,normalize(d),k<.5?1.:k<1.5?.8:k<2.5?.6:.4).rgb,1.);}`, {ENVMAP_TYPE_CUBE_UV: '', CUBEUV_MAX_MIP: most.toFixed(1), CUBEUV_TEXEL_WIDTH: 1 / env.width, CUBEUV_TEXEL_HEIGHT: 1 / h});
    copy ||= mat(`uniform sampler2D from;void main(){gl_FragColor=texelFetch(from,ivec2(gl_FragCoord.xy)-ivec2(${1.5 * h / 4},${2 * h / 4}),0);}`);
    const draw = (m, from, target) => { quad.material = m; m.uniforms.from.value = from.texture; renderer.setRenderTarget(target); renderer.render(scene, eye); };
    draw(ask, env, sheet); const v = env.viewport.clone(), s = env.scissor.clone(), t = env.scissorTest; env.viewport.set(1.5 * h / 4, 2 * h / 4, sheet.width, TILE); env.scissor.copy(env.viewport); env.scissorTest = true; draw(copy, sheet, env); env.viewport.copy(v); env.scissor.copy(s); env.scissorTest = t; renderer.setRenderTarget(to); renderer.autoClear = clear;
  };
}
