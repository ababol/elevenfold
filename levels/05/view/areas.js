// Pearl Lowlands: its light, hour by hour, and how it changes along the road. Level 1's gardens are not here; the shared view and materials still ask for their names, so they are zero.
const smooth = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
export const RED_ACROSS = 0.613; // between the headland and the tower
export const AREA_GLSL = ['arF', 'arN', 'arW', 'arS', 'arA', 'arG', 'arL', 'arP'].map(n => `float ${n}(float x){return 0.;}`).join('') + '\n';
// It is always a night with a big moon: "day" is low tide, "night" is high tide.
// Colours of an hour: top, middle, horizon, cloud, moon, its strength, light from above, from below, both, mist, exposure
export const HOURS = {
  day: ['#0b1a4a', '#14508a', '#2c93a4', '#5a78a8', '#c8ecff', 3.5, '#9db8ff', '#5fa9b4', 1.32, '#176080', 1.14],
  dusk: ['#120f45', '#2a4488', '#7f7fb8', '#7a74a8', '#f4e0ea', 3.0, '#b0a4f0', '#6a86a8', 1.28, '#35528a', 1.14],
  night: ['#060b30', '#0d2f66', '#157a92', '#38507e', '#bfe2ff', 2.9, '#8a9ef0', '#3f8fa0', 1.22, '#0f4668', 1.16]};
// deep: the forests of coral trees (WOODS in the rules). nest: the reef where the Net Kraken lives.
export const MOODS = {
  deep: ['#071640', '#0c4a6c', '#1d9a94', '#467a94', '#b8ffee', 2.9, '#86b8ee', '#4fae9c', 1.3, '#0f5c6a', 1.14],
  nest: ['#0a1140', '#1c3f78', '#2d9a8c', '#5a6a9c', '#d2f2ff', 3.3, '#a0b0ff', '#5ab09c', 1.3, '#15536c', 1.16]};
export const KEYS = ['deep', 'nest'], MIST = {deep: [26, 150], nest: [34, 190]}, OPEN = [34, 190]; // where the haze begins and closes
export const weigh = (k, x) => k === 'nest' ? smooth(244, 257, x) : k === 'deep' ? Math.max(0, ...WOODS.map(([a, b]) => smooth(a * 0.05 - 5, a * 0.05 + 5, x) * (1 - smooth(b * 0.05 - 5, b * 0.05 + 5, x)))) : 0;
export const LOOK = {sand: ['#a08e84', '#c9b2a0', '#7a7690'], overgrow: '#1f7a72', motes: '#9fffe8'};
// The moon in the sky: a great disc with seas on it, in place of the shared small one (view/sky.js).
export const DISC = 'if(red<1.){vec3 a=normalize(cross(vec3(0.,1.,0.),sunD)),b=cross(sunD,a);vec2 m=vec2(dot(q,a),dot(q,b))/.062;float disc=smoothstep(1.,.965,length(m))*step(0.,dot(q,sunD));float sea=smoothstep(.42,.62,fb(m*1.7+3.));c=mix(c,mix(vec3(.86,.98,1.),vec3(3.2,1.9,.78),warm)*mix(1.55,1.12,sea)*(1.-.22*dot(m,m)),disc*(1.-red));c+=sunC*(pow(s,90.)*.22+pow(s,14.)*.10)*(1.-disc);}';
export const MODELS = [], glows = () => {}, plantAreas = () => ({halls: [], tear() {}, update() {}});
