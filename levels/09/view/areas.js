// Aurora Works: the colours of its sky at each hour, and the materials only it has. There are none of level 1's gardens here; this file says so in the words the shared view and materials ask for.
const smooth = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
export const PALE = true; // even by day the moon is out
export const AREA_GLSL = ['arF', 'arN', 'arW', 'arS', 'arA', 'arG', 'arL', 'arP'].map(n => `float ${n}(float x){return 0.;}`).join('') + '\n';
// Colours of an hour: top, middle, horizon, northern lights, light (moon or lamp), its strength, light from above, from below, both, haze, exposure.
// It is always night on the wheel. By day green northern lights stand over it and warm light falls on the brass; at dusk they turn violet; at night they burn low and red-gold lamps take over.
export const LOOK = {
  hours: {
    day: ['#030f26', '#0a2b4a', '#1f5675', '#1fd08a', '#ffe2ba', 4.1, '#b4dcff', '#b08c74', 1.5, '#17405c', 1.16],
    dusk: ['#120c30', '#2f2a5c', '#7a5f8e', '#8a6cff', '#ffcfa6', 3.0, '#bcb4f4', '#8a5f6c', 1.35, '#3a3a66', 1.14],
    night: ['#040c22', '#0c2440', '#2c4a6e', '#2b9fb4', '#cfe2ff', 2.3, '#8fb4f0', '#7a5a58', 1.35, '#16304a', 1.24]},
  far: ['#030e22', '#0b2f4a', '#246a78', '#3cf09a', '#ffdcac', 4.1, '#b6e2f4', '#b48a66', 1.5, '#194858', 1.16], // the land of the hand: the lights are strongest here
  tide: ['#07041c', '#1d1440', '#4a3570', '#7a4cff', '#e8d4ff', 3.4, '#b8b0f0', '#7a5a70', 1.35, '#2a2350', 1.14], // the hand has drunk the canal: the lights turn violet
  bloom: ['#01060f', '#04142a', '#0c3348', '#22e08e', '#c8f4e0', 3.3, '#8fdcd8', '#6f6a5a', 1.35, '#0d2c40', 1.2], // it has pulled the lights down: the sky is nearly empty
  dawn: ['#1c4a78', '#6a9ec0', '#ffc890', '#ffe2a8', '#ffeccc', 4.3, '#cfe6ff', '#c49a78', 1.5, '#8f98a0', 1.02], // after the hand: morning
  overgrow: '#2f6f62', flower: '#e8f0ff'};
export const KEYS = ['far', 'tide', 'bloom', 'dawn'], MOODS = {far: LOOK.far, tide: LOOK.tide, bloom: LOOK.bloom, dawn: LOOK.dawn}, MIST = {far: [26, 120], tide: [24, 105], bloom: [26, 115], dawn: [34, 170]}, OPEN = [26, 120]; // where the haze begins and closes
export const morning = {k: 0}, storm = {tide: 0, bloom: 0, eye: 0}; // storm: what the fight does to the sky, set by view/level.js
export const weigh = (k, x) => k === 'dawn' ? morning.k : k in storm ? storm[k] * (1 - morning.k) : smooth(238, 252, x) * (1 - morning.k);
export const MODELS = [], glows = () => {};
export const plantAreas = () => ({halls: [], tear() {}, update() {}});

/* ---------- materials ---------- */
// The worn metals (alloy, deck): what they mirror is worked out from the direction alone: the green curtain, two tall windows and a warm floor. After Astra's foundry (mixa-shared/shared.js), without a picture to look up.
export const WORKS = `float wst(float u,float w){return 1.-smoothstep(w*.45,w,abs(u));}
vec3 works(vec3 n){float h=n.y,a=atan(n.x,n.z);return vec3(.10,.62,.40)*wst(h-.54-.19*sin(4.*a),.24)+vec3(2.0,1.78,1.26)*wst(a+.45-.52*h,.24)*wst(h-.1,.85)+vec3(1.1,1.0,.84)*wst(a-.95+.5*h,.26)*wst(h,.74)+vec3(1.3,1.5,1.6)*wst(abs(a)-1.61,.22)*wst(h-.13,.66)+vec3(.62,.46,.32)*wst(h+.54,.2);}`;
// Light climbs the fibres of the seed in the hand (after Astra's shots.js). p: from the middle of the seed
const RESIN = `vec3 resin(vec3 p, float facing) { float y = p.y / 1.89, x = p.x - .246 * y * y, a = atan(x, p.z * 1.5), t = a + .057 * sin(5. * y) + .02 * sin(7. * a + 9. * y), v = abs(sin(t * 6. + 1.1 * y)), vein = 1. - smoothstep(.032, .21, v), bud = abs(x + .08 * y) + .73 * y * y;
  vec3 c = mix(vec3(.30, .05, .004), vec3(1.54, .32, .012), pow(max(facing, 0.), 1.4)) * (.77 + .23 * v); c += exp(-6. * x * x - 3. * y * y) * vec3(1.6, .62, .02); c += vec3(1.7, .95, .08) * (1. - smoothstep(.132, .268, bud)); return c + vein * vec3(1.3, .52, .06); }`;
// Their numbers go on from the shared ones (KINDS in view/mat.js): 23 alloy, 24 deck, 25 resin, 26 tide.
export const SURFACES = {
  kinds: [['alloy', 1, 0.8, 0.8, 0.32, 0.16, 0.0, 0, 0], ['deck', 1, 0.42, 0.5, 0.44, 0.35, 0.0, 0, 0], ['resin', 0, 0.3, 0.0, 0.3, 0.1, 0.0, 1.6, 1.8], ['tide', 0, 0.1, 0.6, 0.12, 0.05, 0.0, 0, 0]],
  glsl: WORKS, bare: [25],
  still: { // green verdigris in the hollows, and the mirrored lights
    colour: 'if(ki==23||ki==24){float pt=smoothstep(.50,.80,cn(vP*1.15)*.75+cn(vP*4.3)*.25+(1.-gLight)*.35);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.028,.115,.085),pt*(ki==24?.42:.50));}',
    shine: 'if(ki==23||ki==24){vec3 rw=(vec4(reflect(-normalize(vViewPosition),normal),0.)*viewMatrix).xyz;outgoingLight+=works(rw)*(diffuseColor.rgb*.85+.03)*(ki==24?.30:.72)*(1.-.45*uNight);}'},
  drawn: {glsl: '\nuniform float uSeed;\n' + RESIN, uniforms: f => ({uSeed: f.seed = {value: 1}}),
    shine: 'if (ki == 23) { vec3 rw = (vec4(reflect(-normalize(vViewPosition), normal), 0.) * viewMatrix).xyz; gl_FragColor.rgb += works(rw) * (diffuseColor.rgb * .9 + .02) * .55; } if (ki == 26) { vec3 ii = normalize(normal + .09 * sin(vP.yzx * 4. + uTime2 * vec3(1.7, 2.3, 1.9))), rw = (vec4(reflect(-normalize(vViewPosition), ii), 0.) * viewMatrix).xyz; float fr = pow(1. - clamp(dot(normalize(vViewPosition), ii), 0., 1.), 2.6); gl_FragColor.rgb = vec3(.010, .011, .020) + works(rw) * .11 + vec3(.34, .26, .95) * fr * .42 + vec3(1.5, .05, .09) * smoothstep(.16, .5, diffuseColor.r); } if (ki == 25) gl_FragColor.rgb = resin(vP - vec3(-.46, 2.39, 1.55), dot(normalize(vViewPosition), normal)) * uSeed;\n        '}};
