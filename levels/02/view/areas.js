// The light of level 2. The plain is one land from end to end, so there are none of level 1's gardens here; this file says so in the words the shared view and materials ask for.
export const RED_ACROSS = 0.742, RED_HIGH = 0.117; // in the pane to the left of the mill
export const KEYS = ['plain'], weigh = () => 1;
export const AREA_GLSL = ['arF', 'arN', 'arW', 'arS', 'arA', 'arG', 'arP'].map(n => `float ${n}(float x){return 0.;}`).join('') + 'float arL(float x){return 1.;}';
// Same order as HOURS in sky.js: top, middle, horizon, cloud, sun, its strength, light from above, from below, both, mist, exposure. Bright blue over yellow wheat.
export const MOODS = {plain: ['#0f62b8', '#2f94da', '#8ccbec', '#f3f6f4', '#ffe3ae', 5.2, '#b2d2f6', '#c69c62', 1.0, '#5f9fd2', 1.03]};
export const HOURS = {dusk: ['#2a5aa6', '#6fa9d2', '#ffd080', '#ffdba0', '#ffa83e', 4.8, '#a4b2ea', '#c98f50', 0.9, '#a9b4c4', 1.0]}; // a golden evening
export const MIST = {plain: [66, 400]}; // where the haze begins and closes
export const MODELS = [], glows = () => {};
export const plantAreas = () => ({halls: [], tear() {}, update() {}});
