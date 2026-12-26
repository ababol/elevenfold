// The Library of Silk: its hours, and how light and haze change along the road. There are none of level 1's gardens here; this file says so in the words the shared view and materials ask for.
const smooth = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
export const AREA_GLSL = ['arF', 'arN', 'arW', 'arS', 'arA', 'arG', 'arL', 'arP'].map(n => `float ${n}(float x){return 0.;}`).join('') + '\n';
// Colours of an hour: top, middle, horizon, cloud, sun, its strength, light from above, from below, both, haze, exposure
export const HOURS = {
  day: ['#4a4fa0', '#7672bd', '#a99ad6', '#c9c0ea', '#e6e6ff', 4.3, '#aec4ff', '#c07f97', 1.36, '#574c9c', 1.12],
  dusk: ['#3a2f72', '#80558f', '#d08c86', '#d7a6a6', '#ffc592', 2.7, '#a493e2', '#a4586f', 0.98, '#573b76', 1.08],
  night: ['#14123c', '#2f2a68', '#574c95', '#3f3a78', '#a9b8ff', 1.5, '#7486ee', '#7a4468', 0.95, '#2a2160', 1.2]};
// deep: between the tall stacks. nest: the wide binding hall where the griffin lives.
export const MOODS = {
  deep: ['#3a3f8c', '#645faa', '#9384c4', '#b9aee0', '#cfd6ff', 3.7, '#9cb6ff', '#b36f88', 1.24, '#4a4190', 1.12],
  nest: ['#4a4a9a', '#7d74c0', '#b0a0dc', '#cfc4ee', '#e6e4ff', 3.9, '#a9c0ff', '#c08098', 1.12, '#574a9c', 1.05]};
export const LOOK = {overgrow: '#3b2a58', mist: '#7f78c4', shaft: '#9db6ff'};
export const KEYS = ['deep', 'nest'], MIST = {deep: [24, 88], nest: [27, 84]}, OPEN = [26, 92]; // where the haze begins and closes; OPEN: everywhere else in the hall
const STACKS = [[128, 236]];
export const weigh = (k, x) => k === 'nest' ? smooth(236, 247, x) : k === 'deep' ? Math.max(0, ...STACKS.map(([a, b]) => smooth(a - 5, a + 5, x) * (1 - smooth(b - 5, b + 5, x)))) : 0;
export const MODELS = [], glows = () => {}, plantAreas = () => ({halls: [], tear() {}, update() {}});
