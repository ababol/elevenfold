// The landing pages have no level: nothing of its own here.
export const AREA_GLSL = ['arF', 'arN', 'arW', 'arS', 'arA', 'arG', 'arL', 'arP'].map(n => `float ${n}(float x){return 0.;}`).join('') + '\n';
