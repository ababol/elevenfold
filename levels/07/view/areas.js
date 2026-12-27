// Canyon of Twins: its colours, and how light and haze change along the road. (The shared code asks for level 1's gardens by name: they exist here and are zero.)
const smooth = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
export const RED_ACROSS = 0.465; // in the cleft between the rocks
export const AREA_GLSL = ['arF', 'arN', 'arW', 'arS', 'arA', 'arG', 'arL', 'arP'].map(n => `float ${n}(float x){return 0.;}`).join('') + '\n';
// Colours of an hour: top, middle, horizon, cloud, sun, its strength, light from above, from below, both, haze, exposure
export const LOOK = {
  hours: {
    day: ['#1f5fae', '#4fa3d4', '#a9d3dc', '#ffeccf', '#ffd59a', 5.0, '#b6d2f8', '#a5807c', 1.05, '#8fb9d2', 1.0],
    dusk: ['#3a3576', '#b0607a', '#ff9a58', '#ffb48a', '#ff9450', 3.8, '#a99ad8', '#80545c', 0.95, '#b97a80', 1.03],
    night: ['#0b1238', '#1d2f66', '#4a5a94', '#36477c', '#b0c4ff', 1.45, '#6480c8', '#3a2f4e', 1.0, '#2a3668', 1.2]},
  deep: ['#2a63a6', '#5a9fc8', '#c2c8c0', '#ffe2bf', '#ffc588', 4.5, '#aebfec', '#94686c', 1.05, '#9aa6bd', 1.02], nest: ['#1f5aa8', '#58abd8', '#d6d8c4', '#fff0d6', '#ffdca4', 5.3, '#c0d8fa', '#b08a80', 1.08, '#9cc2d6', 0.99],
  sand: ['#a8614a', '#c98a5e', '#8c5a72', '#9a7288'], earth: ['#7c4238', '#9c6048'], stone: ['#b9795a', '#d8a878', '#5a3038', '#8a5f78'], curb: '#5e3a40', overgrow: '#b07a4e', shaft: '#ffdf9c'};
// deep: where the canyon is narrow (NARROWS in the rules). nest: the wide bend where the Fossil Eater lives.
export const KEYS = ['deep', 'nest'], MOODS = {deep: LOOK.deep, nest: LOOK.nest}, MIST = {deep: [26, 150], nest: [34, 210]}, OPEN = [30, 180]; // where the haze begins and closes
export const weigh = (k, x) => k === 'nest' ? smooth(249, 261, x) : k === 'deep' ? Math.max(0, ...NARROWS.map(([a, b]) => smooth(a * 0.05 - 5, a * 0.05 + 5, x) * (1 - smooth(b * 0.05 - 5, b * 0.05 + 5, x)))) : 0;
export const HOURS = LOOK.hours, MODELS = [], glows = () => {}, plantAreas = () => ({halls: [], tear() {}, update() {}});
