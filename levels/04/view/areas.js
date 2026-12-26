// The light of level 4: how the day looks over the lake, and how it changes along the road. (In level 1 this file holds the garden's areas; the shared materials still ask for their names, so they exist here and are zero.)
const smooth = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
export const AREA_GLSL = ['arF', 'arN', 'arW', 'arS', 'arA', 'arG', 'arL', 'arP'].map(n => `float ${n}(float x){return 0.;}`).join('') + '\n';
// Same order as HOURS in core/view/sky.js: top, middle, horizon, cloud, sun, its strength, light from above, from below, both, haze, exposure
export const HOURS = {
  day: ['#2468b4', '#74acc8', '#ffd27a', '#e2c3a6', '#ffcb8c', 4.6, '#aecbf2', '#8a8290', 1.18, '#7199c4', 1.08],
  dusk: ['#1b3a78', '#4f659c', '#ffa04c', '#b07f8e', '#ff9c55', 3.5, '#8fa8e6', '#6d5f86', 1.08, '#5f69a2', 1.04],
  night: ['#0a1440', '#20386f', '#4b5f9c', '#364783', '#a6c0ff', 1.5, '#6684cc', '#33406a', 1.1, '#2a3b72', 1.2]};
// deep: the thick woods (WOODS in the rules). rails: the pond of the Master of Tongs.
export const MOODS = {
  deep: ['#215ea6', '#669fba', '#f8c878', '#d2b9a8', '#ffc688', 4.4, '#a4c4ec', '#7f7c90', 1.2, '#638db8', 1.1],
  rails: ['#1f4f9a', '#6488b2', '#ffb75c', '#cf9f90', '#ffb46a', 4.3, '#9cb8ee', '#7d7088', 1.16, '#6280b8', 1.07]};
export const KEYS = ['deep', 'rails'], MIST = {deep: [30, 125], rails: [38, 170]}, OPEN = [34, 150]; // where the haze begins and closes; OPEN: everywhere else
export const weigh = (k, x) => k === 'rails' ? smooth(240, 256, x) : k === 'deep' ? Math.max(0, ...WOODS.map(([a, b]) => smooth(a * 0.05 - 5, a * 0.05 + 5, x) * (1 - smooth(b * 0.05 - 5, b * 0.05 + 5, x)))) : 0;
export const MODELS = [], glows = () => {};
export const plantAreas = () => ({halls: [], tear() {}, update() {}});
