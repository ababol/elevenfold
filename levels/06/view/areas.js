// Cormorant Night: its light, and how it changes along the road. The garden's areas, which the shared materials ask for by name, exist here and are zero.
const smooth = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
export const PALE = true; // even by day the moon is out
export const RED_ACROSS = 0.726; // above the gap in the willows
export const AREA_GLSL = ['arF', 'arN', 'arW', 'arS', 'arA', 'arG', 'arL', 'arP'].map(n => `float ${n}(float x){return 0.;}`).join('') + '\n';
// Colours of an hour: top, middle, horizon, cloud, sun, its strength, light from above, from below, both, mist, exposure. It is always evening here: "day" is the long violet hour before the lanterns matter, night is Astra's picture.
export const LOOK = {
  hours: {
    day: ['#3f62c4', '#8b98e2', '#ffcdb0', '#ffd6cc', '#ffe0bc', 4.8, '#b9ccff', '#87788f', 1.25, '#8f9bd6', 1.08],
    dusk: ['#25257e', '#6156b4', '#ff9a84', '#dd8aa0', '#ffb48c', 3.5, '#9fa8f0', '#7d5e80', 1.1, '#6d69b4', 1.1],
    night: ['#110d44', '#28308a', '#6d90e2', '#544b98', '#a2d2ff', 3.1, '#8cb2ff', '#8f6590', 1.05, '#41589e', 1.18]},
  deep: ['#365aae', '#7a8cd2', '#ecbcac', '#e8c2be', '#ffd6b0', 4.3, '#a8c0f4', '#7a7086', 1.2, '#7888c6', 1.08], nest: ['#3b5cc0', '#8790dc', '#ffc4a6', '#ffcdc2', '#ffdab4', 4.7, '#b4c6fc', '#877488', 1.25, '#8894d2', 1.08],
  stone: ['#6f7596', '#9a9cb8', '#2c3050'], earth: ['#565a78', '#787a96'], moss: '#4f7470', overgrow: '#48706c', mist: '#8f8cd0'};
// deep: between the bamboo (WOODS in the rules). nest: the deep basin of the Long Whisker.
export const KEYS = ['deep', 'nest'], HOURS = LOOK.hours, MOODS = {deep: LOOK.deep, nest: LOOK.nest}, MIST = {deep: [20, 96], nest: [26, 130]}, OPEN = [24, 118]; // where the haze begins and closes
export const weigh = (k, x) => k === 'nest' ? smooth(236, 246, x) : k === 'deep' ? Math.max(0, ...[...WOODS, ...GROVES].map(([a, b]) => smooth(a * 0.05 - 5, a * 0.05 + 5, x) * (1 - smooth(b * 0.05 - 5, b * 0.05 + 5, x)))) : 0;
export const MODELS = [], glows = () => {};
export const plantAreas = () => ({halls: [], tear() {}, update() {}});
