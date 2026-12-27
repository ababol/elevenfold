// Night Meridian: the colours of its sky at each hour, and the places and moments that change them. There are none of level 1's gardens here; this file says so in the words the shared view and materials ask for.
const smooth = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
export const RED_HIGH = 0.121; // leave a little sky above the bright rim
export const PALE = true; // even by day the moon is out
export const AREA_GLSL = ['arF', 'arN', 'arW', 'arS', 'arA', 'arG', 'arL', 'arP'].map(n => `float ${n}(float x){return 0.;}`).join('') + '\n';
export const MODELS = [], glows = () => {}, plantAreas = () => ({halls: [], tear() {}, update() {}});
// Colours of an hour: top, middle, horizon, cloud, moon, its strength, light from above, from below, both, haze, exposure.
// It is always night up here. By day the crescent moon lights everything in clear blue; at dusk the sky turns violet; at night the moon is full and amber, the hour of the monsters.
export const LOOK = {
  hours: {
    day: ['#0b1650', '#1f4597', '#6b93dc', '#4d74c4', '#d2eaff', 3.7, '#a3c0ff', '#8a5f9c', 1.35, '#4568b4', 1.12],
    dusk: ['#140f48', '#43308a', '#a56fb4', '#6f55a8', '#ffc9a8', 2.9, '#b0a0f0', '#8a4f78', 1.25, '#6a4f9c', 1.12],
    night: ['#080c34', '#1c2c74', '#4c5aa6', '#38428a', '#ffd9a0', 2.1, '#8a9cf0', '#6a4a86', 1.25, '#2c3a80', 1.2]},
  far: ['#0e1250', '#2c3f98', '#7a86d8', '#5a64bc', '#d8e4ff', 3.6, '#aebcff', '#90609c', 1.35, '#4f5cb0', 1.12], // the land of the dragon, a little more violet
  dawn: ['#3f6fc0', '#8fb4e6', '#ffd2a4', '#ffd9c4', '#fff0d2', 4.2, '#cfe0ff', '#c08f88', 1.45, '#c3b4d0', 1.02], // after the dragon: morning
  heaven: ['#46489c', '#b878b4', '#ffb78c', '#f3a4ae', '#ffd9b0', 3.3, '#e2c6f6', '#d98a86', 1.3, '#c98fae', 1.02], // paradise, the party above everything: the sky of the first morning, peach and rose
  noon: ['#0a7fa6', '#3fb4bd', '#ffd07a', '#f7a24c', '#fff0c4', 4.4, '#c9f1ff', '#e2743c', 1.5, '#e9a65a', 0.98], // the other side of the world: burning noon
  eclipse: ['#030714', '#08142a', '#183257', '#0e1f3b', '#ffd9a8', 3.6, '#cfdcff', '#8a5a78', 1.45, '#142444', 1.14], // the last form of the dragon: it has swallowed the sun. A dark, plain blue, so that its burning seams and Sella stand out
  overgrow: '#2c6f86', flower: '#e8f0ff'};
// far: the last bridge. dawn: the boss is beaten (0 to 1, set by level.js).
export const KEYS = ['base', 'far', 'dawn', 'noon', 'eclipse', 'heaven'], MOODS = {far: LOOK.far, noon: LOOK.noon, eclipse: LOOK.eclipse, dawn: LOOK.dawn, heaven: LOOK.heaven}, MIST = {base: [30, 160], far: [30, 170], dawn: [40, 220], noon: [36, 210], eclipse: [60, 260], heaven: [34, 150]}; // where the haze begins and closes. base: the whole bridge
export const morning = {k: 0, heaven: 0, noon: 0, eclipse: 0, duel: 0}; // duel: 1 while the dragon is awake or the last gate stands. noon: 1 on the other side of the world. // heaven: 1 while the party is open, view/paradise.js
export const weigh = (k, x) => k === 'base' ? 1 : k === 'heaven' ? morning.heaven : k === 'eclipse' ? morning.eclipse * (1 - morning.heaven) : k === 'noon' ? morning.noon * (1 - morning.heaven) : k === 'dawn' ? morning.k * (1 - morning.heaven) : smooth(236, 250, x) * (1 - morning.k) * (1 - morning.heaven);
