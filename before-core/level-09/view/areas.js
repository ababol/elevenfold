// Aurora Works: the colours of its sky at each hour. (In level 1 this file holds the garden's areas; shared code still asks for their names, so they exist here and are zero.)
const smooth = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
export const AREA_GLSL = ['arF', 'arN', 'arW', 'arG', 'arL', 'arP'].map(n => `float ${n}(float x){return 0.;}`).join('') + '\n';
// Colours of an hour: top, middle, horizon, northern lights, light (moon or lamp), its strength, light from above, from below, both, haze, exposure.
// It is always night on the wheel. By day green northern lights stand over it and warm light falls on the brass; at dusk they turn violet; at night they burn low and red-gold lamps take over.
export const LOOK = {
  hours: {
    day: ['#030f26', '#0a2b4a', '#1f5675', '#1fd08a', '#ffe2ba', 4.1, '#b4dcff', '#b08c74', 1.5, '#17405c', 1.16],
    dusk: ['#120c30', '#2f2a5c', '#7a5f8e', '#8a6cff', '#ffcfa6', 3.0, '#bcb4f4', '#8a5f6c', 1.35, '#3a3a66', 1.14],
    night: ['#040c22', '#0c2440', '#2c4a6e', '#2b9fb4', '#cfe2ff', 2.3, '#8fb4f0', '#7a5a58', 1.35, '#16304a', 1.24]},
  far: ['#030e22', '#0b2f4a', '#246a78', '#3cf09a', '#ffdcac', 4.1, '#b6e2f4', '#b48a66', 1.5, '#194858', 1.16], // the land of the hand: the lights are strongest here
  tide: ['#07041c', '#1d1440', '#4a3570', '#7a4cff', '#e8d4ff', 3.4, '#b8b0f0', '#7a5a70', 1.35, '#2a2350', 1.14], // the hand has drunk the canal: the lights turn violet
  bloom: ['#01060f', '#04142a', '#0c3348', '#22e08e', '#c8f4e0', 3.3, '#8fdcd8', '#6f6a5a', 1.35, '#0d2c40', 1.2], // it has pulled the lights down: the sky is nearly empty
  dawn: ['#1c4a78', '#6a9ec0', '#ffc890', '#ffe2a8', '#ffeccc', 4.3, '#cfe6ff', '#c49a78', 1.5, '#8f98a0', 1.02], // after the hand: morning
  overgrow: '#2f6f62', flower: '#e8f0ff'};
export const KEYS = ['far', 'tide', 'bloom', 'dawn'], MOODS = {far: LOOK.far, tide: LOOK.tide, bloom: LOOK.bloom, dawn: LOOK.dawn}, MIST = {far: [26, 120], tide: [24, 105], bloom: [26, 115], dawn: [34, 170]}, OPEN = [26, 120]; // where the haze begins and closes
export const morning = {k: 0}, storm = {tide: 0, bloom: 0, eye: 0}; // storm: view/storm.js
export const weigh = (k, x) => k === 'dawn' ? morning.k : k in storm ? storm[k] * (1 - morning.k) : smooth(238, 252, x) * (1 - morning.k);
