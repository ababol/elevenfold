// Bubble Trench: its look, and how light and distance change along the road. (In level 1 this file holds the garden's areas; shared code still asks for their names, so they exist here and are zero.)
const smooth = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
export const AREA_GLSL = ['arF', 'arN', 'arW', 'arG', 'arL', 'arP'].map(n => `float ${n}(float x){return 0.;}`).join('') + '\n';
// Colours of an hour: top, middle, horizon, cloud, sun, its strength, light from above, from below, both, distance, exposure
export const LOOK = {
  hours: {
    day: ['#0c1a66', '#1f4ab4', '#2f74d2', '#2a5fc4', '#d3eeff', 4.9, '#b7b4ff', '#c98ac4', 1.2, '#2a5cc4', 1.17],
    dusk: ['#120f4e', '#3a2f94', '#7a52b4', '#4a3a9c', '#ffc9a0', 3.1, '#a99af0', '#b0749c', 1.08, '#3a3da8', 1.16],
    night: ['#060a2c', '#10235c', '#1d4484', '#173468', '#9cc8ff', 1.6, '#6f86dc', '#4c4684', 1.02, '#142a68', 1.22]},
  deep: ['#0a1352', '#183b96', '#2560b4', '#1f4ca8', '#bfe4ff', 4.1, '#a49fee', '#a775b0', 1.16, '#2049a8', 1.16], nest: ['#0e2074', '#2456c4', '#3c86e0', '#326fd4', '#e0f3ff', 5.1, '#c2bfff', '#d294c6', 1.18, '#2f66d0', 1.12],
  sand: ['#d8c4cf', '#f8e8de', '#b09cc0', '#7f7cb4'], wet: '#7d6a92', stone: ['#8d8198', '#bdaebb', '#3b3458'], rock: '#3a3f6a', grown: '#6a5aa8', mist: '#4a86e0', shaft: '#5aa6ff'};
// A place of its own behind every wall (Arnaud, 25 December 2026: shorter, "while keeping diversity"): from, to in metres, and the colour its light gives the ground and all that stands there.
export const PLACES = {kelp: [68, 124, '.80,1.12,.98'], shells: [127, 146, '1.10,.93,1.16'], ships: [149, 187, '1.18,1.0,.84'], coral: [191, 234, '1.20,.94,1.0'], nest: [243, 340, '.92,.92,1.12']};
export const KEYS = Object.keys(PLACES), OPEN = [26, 88], MIST = {kelp: [20, 74], shells: [26, 88], ships: [22, 84], coral: [28, 96], nest: [28, 96]}; // MIST, OPEN: where the blue begins and closes
export const MOODS = { // the same list as an hour
  kelp: ['#07283f', '#11616e', '#2a9a90', '#1a7a7c', '#d6ffe8', 4.3, '#9cd2d0', '#8fa0b4', 1.18, '#156a78', 1.17],
  shells: ['#1c1262', '#4a35b0', '#7a5ad2', '#5a42bc', '#eadcff', 4.7, '#c0b0ff', '#cf92c8', 1.2, '#4634ac', 1.17],
  ships: ['#1a1248', '#54308a', '#b0688c', '#7c4a90', '#ffd9b0', 4.6, '#c9a8e0', '#cc8f98', 1.16, '#5c3a8c', 1.16],
  coral: ['#0a3f80', '#1c80b4', '#58bcd0', '#3c9cc4', '#fff0e0', 5.1, '#c0dcff', '#e0a8b8', 1.2, '#2380b0', 1.15],
  nest: LOOK.nest};
const span = (a, b, _, x) => smooth(a - 3, a + 3, x) * (1 - smooth(b - 3, b + 3, x)); // each fades into the next over 6 m
export const weigh = (k, x) => PLACES[k] ? span(...PLACES[k], x) : k === 'deep' ? Math.max(0, ...WOODS.map(([a, b]) => smooth(a * 0.05 - 5, a * 0.05 + 5, x) * (1 - smooth(b * 0.05 - 5, b * 0.05 + 5, x)))) : 0; // deep: more pinnacles, along the woods
