// The Breathing Wood: its two looks, and how light and mist change along the road. The shared materials ask for the lands of level 1 by name: here they are zero.
const smooth = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
export const AREA_GLSL = ['arF', 'arN', 'arW', 'arS', 'arA', 'arG', 'arL', 'arP'].map(n => `float ${n}(float x){return 0.;}`).join('') + '\n';
// Colours of an hour: top, middle, horizon, cloud, sun, its strength, light from above, from below, both, mist, exposure
const LOOKS = {
  copper: {
    hours: {
      day: ['#6a6f9e', '#d3a39c', '#ffdcb0', '#ffe6cc', '#ffc48a', 4.6, '#dcc0d0', '#7d5f5e', 0.95, '#dfb09c', 1.04],
      dusk: ['#3d3266', '#a4566a', '#ff8f55', '#ffb08a', '#ff8648', 3.5, '#b493c4', '#6d4a52', 0.85, '#b56c66', 1.02],
      night: ['#0d1138', '#252f62', '#4c5a92', '#3f4a80', '#aebcff', 1.35, '#6a7cc8', '#372f4c', 0.95, '#2b3566', 1.18]},
    deep: ['#5b5f93', '#b98792', '#f7c49c', '#f5d3bb', '#ffb377', 3.9, '#c3a5c6', '#6a5058', 0.92, '#bd8f90', 1.04], nest: ['#7f86b4', '#e6bdae', '#fff0cf', '#fff3de', '#ffdcae', 5, '#ead2d6', '#8d6f68', 1, '#ecc9b0', 1.02],
    moss: ['#3c6464', '#5f8a7a', '#a3905f', '#4a4c68'], earth: ['#6a4c4a', '#94705c'], stone: ['#9c8c88', '#c9b5a4', '#4d4350'], fern: '#d8743f', fern2: '#8f3f4a', stem: '#6d3a35', leaf: ['#b5583a', '#c58a4c', '#a04f5e'], bark: '#b08c88', overgrow: '#3f6560', flower: '#9fb6ff', mist: '#e0ab98', shaft: '#ffcf96'},
  silver: {
    hours: {
      day: ['#5d8db4', '#8dbad4', '#d3e6ea', '#e6f1f4', '#fff0dc', 4.6, '#b2d2f4', '#8295a1', 1.1, '#7fa9c2', 1.02],
      dusk: ['#34466f', '#7d8fb2', '#e2c2b2', '#cfc0cc', '#ffcfa6', 2.8, '#a3b7da', '#56657a', 1.0, '#8fa3bf', 1.06],
      night: ['#0a1430', '#1b335a', '#48698a', '#3a567c', '#b2d0ff', 1.45, '#6288c0', '#2c4254', 1.0, '#29445f', 1.2]},
    deep: ['#4d7a9e', '#7aa6c0', '#bdd6de', '#d2e2e8', '#f4ecdf', 4.0, '#a2c4e6', '#74889a', 1.08, '#6a94ae', 1.05], nest: ['#6d9dbe', '#a2c8da', '#e0ecec', '#eef5f6', '#fff2dc', 4.8, '#c0d8f0', '#94a5ae', 1.1, '#8fb6ca', 1.0],
    moss: ['#4c6472', '#6a8a92', '#9fb8b4', '#40566c'], earth: ['#4c5661', '#74818a'], stone: ['#78828e', '#a9b3bb', '#343d4b'], fern: '#74b3b0', fern2: '#35707c', stem: '#2f4c5e', leaf: ['#3b6178', '#7d9ea6', '#2c4666'], bark: '#8f979f', overgrow: '#4a737c', flower: '#f2f7ff', mist: '#a9c6d6', shaft: '#ffe9c8'}};
export const LOOK = LOOKS[new URLSearchParams(location.search).get('look')] || LOOKS.silver;
// deep: the thick parts of the wood (WOODS in the rules). nest: the bright clearing where the Gate Rook lives.
export const KEYS = ['deep', 'nest'], MOODS = {deep: LOOK.deep, nest: LOOK.nest}, MIST = {deep: [15, 84], nest: [26, 130]}, OPEN = [22, 108]; // where the haze begins and closes
export const weigh = (k, x) => k === 'nest' ? smooth(233, 246, x) : k === 'deep' ? Math.max(0, ...WOODS.map(([a, b]) => smooth(a * 0.05 - 5, a * 0.05 + 5, x) * (1 - smooth(b * 0.05 - 5, b * 0.05 + 5, x)))) : 0;
export const HOURS = LOOK.hours, MODELS = [], glows = () => {}, plantAreas = () => ({halls: [], tear() {}, update() {}});
