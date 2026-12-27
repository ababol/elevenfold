// The Last Hunt: its colours, and how light and haze change along the ride. The shared materials also ask for the areas of level 1; they are zero here.
const smooth = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
export const SUN_GAP = 0.62; // the opening above the shop
export const RED_ACROSS = SUN_GAP, RED_HIGH = 0.069, RED_RADIUS = 0.033; // leave a rim of sky inside the arch
export const AREA_GLSL = ['arF', 'arN', 'arW', 'arS', 'arA', 'arG', 'arP', 'arL'].map(n => `float ${n}(float x){return 0.;}`).join('') + '\n';
// Colours of an hour: top, middle, horizon, cloud, sun, its strength, light from above, from below, both, mist, exposure
export const LOOK = {
  hours: {
    day: ['#12438a', '#2777be', '#ffb035', '#fff2bc', '#ffdf9a', 5.4, '#bce6f6', '#b87963', 1.04, '#ab867c', 1.0],
    dusk: ['#2a2158', '#8a3a62', '#ff7a2e', '#ffb27a', '#ff9348', 4.0, '#c7a0cc', '#8d5548', 0.95, '#9a5c5e', 1.04],
    night: ['#0a0f2e', '#1f2a5c', '#5a4a80', '#3a4276', '#b6c6ff', 1.6, '#7488d0', '#4a3550', 1.05, '#33315c', 1.22]},
  deep: ['#143f84', '#2b70b4', '#f7a53c', '#ffe9b4', '#ffd892', 5.0, '#b0d8ee', '#a86d5e', 1.0, '#9a7674', 1.0], glade: ['#1a4c96', '#3a86c8', '#ffbb4c', '#fff4cc', '#ffe2a4', 5.2, '#c4e8f6', '#c08468', 1.06, '#b4907e', 1.0],
  camp: ['#1f62b4', '#5aa6de', '#ffd27a', '#fff6d8', '#ffe8b4', 5.7, '#cdeefa', '#c8906c', 1.08, '#c4a088', 1.0], // the open lawn with the tents of the royal hunt
  court: ['#34388e', '#9a62a8', '#ff8f6a', '#ffd2c0', '#ffb98a', 4.9, '#dcc4ec', '#a4626e', 1.03, '#a87c90', 1.02], // the fountain court, under a rose sky
  moss: ['#a08a48', '#c2a45c', '#dcb868', '#8a7048'], earth: ['#b98a52', '#e0b47a'], stone: ['#a39488', '#cbb9a6', '#4e3f3e'], leaf: ['#b8501c', '#e08a2c'], overgrow: '#5a4a30', mist: '#c8906c', shaft: '#ffca62'};
// deep: between the thick hedges (WOODS in the rules). glade: the wide lawn at the end, where the White Archer hunts.
export const PLACES = {camp: [95.9, 124.5], court: [153.1, 181.7]}; // metres: here the high hedge beside the ride is gone and the garden behind it lies open
export const KEYS = ['deep', 'camp', 'court', 'glade'], MOODS = {deep: LOOK.deep, camp: LOOK.camp, court: LOOK.court, glade: LOOK.glade}, MIST = {deep: [24, 120], camp: [30, 140], court: [26, 125], glade: [28, 135]}, OPEN = [26, 128]; // where the haze begins and closes; OPEN: between these places
export const HOURS = LOOK.hours, MODELS = [], glows = () => {}, plantAreas = () => ({halls: [], tear() {}, update() {}});
export const weigh = (k, x) => k === 'glade' ? smooth(ARENA * 0.05 - 1, ARENA * 0.05 + 8, x) : k === 'deep' ? Math.max(0, ...WOODS.map(([a, b]) => smooth(a * 0.05 - 5, a * 0.05 + 5, x) * (1 - smooth(b * 0.05 - 5, b * 0.05 + 5, x)))) : PLACES[k] ? smooth(PLACES[k][0] - 5, PLACES[k][0] + 5, x) * (1 - smooth(PLACES[k][1] - 5, PLACES[k][1] + 5, x)) : 0;
