// What the shared main.js and sound.js take from level 4.
import {SPOUTS} from './view/world.js';
export {seeBoss, hearBoss} from './boss-sounds.js';
// Both picked by Arnaud, 24 December 2026. files: the first one the browser can read is used
export const MUSIC = {
  explore: {files: [{file: 'music/level-04.ogg', from: 0, loop: 57.619354}, {file: 'music/level-04.mp3', from: 0.15, loop: 57.619354}], volume: 0.2},
  boss: {files: [{file: 'music/boss-04.ogg', from: 0, loop: 36.926271}, {file: 'music/boss-04.mp3', from: 0.15, loop: 36.926271}], volume: 0.22, fresh: true},
};
// The mill's own sounds, made with ElevenLabs. A sound that says `replaces` in its list is an own take of a shared one.
export const BANK = './sounds/mill/', AIR = {day: 'mill-day-loop', night: 'wood-night-loop'}, STEP = 'step-wood'; // the whole road floats: planks everywhere
export const VOICES = {
  pup: {warn: 'pup-warn', act: 'chick-leap', hurt: 'bird-hurt', down: 'small-down', step: 'bird-step'},
  hound: {warn: 'hound-warn', act: 'hound-charge', hurt: 'bird-hurt', down: 'small-down', step: 'bird-step'},
  jaw: {warn: 'jaw-warn', act: 'jaw-snap', hurt: 'bird-hurt', down: 'small-down', step: 'bird-step'},
  stump: {warn: 'stump-warn', act: 'stump-hit', hurt: 'bird-hurt', down: 'big-down', step: 'bird-step'},
  moth: {warn: 'moth-cry', act: 'ember-fall', hurt: 'bird-hurt', down: 'small-down'},
};
// The lake, the cable and the mill wheels, and the arrows that become steps.
const near = (x, far) => Math.max(0, 1 - Math.abs(x - p.x) / far), nailed = () => arrows.filter(a => a.mode === 'planted' && a.log).length; let steps = 0;
export function hearFirst({now, o, at, loop}) {
  const play = state === 'play'; loop('canal-loop', play ? 0.2 : 0); loop('cable-loop', play ? 0.22 * Math.max(0, ...logs.filter(l => l.front).map(l => near(l.x, 300))) : 0); loop('spout-loop', play ? 0.4 * Math.max(0, ...SPOUTS.map(x => near(x, 260))) ** 1.5 : 0);
  const n = nailed(); if (n > steps) { at('log-stick', p.x, 0.9); o.stuck = now.stuck; } /* not the sound of an arrow in the ground */ else if (n < steps && now.arrows > o.arrows) at('log-pull', p.x, 0.8); steps = n;
}
