// What the shared main.js and sound.js take from level 5.
export {seeBoss, hearBoss} from './boss-sounds.js';
// Song B, picked by Arnaud for Pearl Lowlands (2026-12-24). The Kraken's song: K, picked by Arnaud and made faster and livelier as asked (version L). files: the first one the browser can read is used
export const MUSIC = {
  explore: {files: [{file: 'music/level-05.ogg', from: 0, loop: 53.333271}, {file: 'music/level-05.mp3', from: 0.15, loop: 53.333271}], volume: 0.2},
  boss: {files: [{file: 'music/boss-05.ogg', from: 0, loop: 48}, {file: 'music/boss-05.mp3', from: 0.15, loop: 48}], volume: 0.22, fresh: true},
};
// The coast's own sounds, made with ElevenLabs. night-falls, seed-burst and enemy-wings-loop are its own takes of shared ones: the horn of the tide, a pearl that bursts, the kites' wings.
export const BANK = './sounds/tide/', AIR = {day: 'sea-low-loop', night: 'sea-high-loop'};
export const VOICES = {
  crab: {warn: 'crab-snap', act: 'crab-snap', down: 'foam-pop'},
  hound: {warn: 'hound-growl', act: 'hound-lunge', down: 'foam-pop'},
  kite: {warn: 'kite-call', act: 'kite-dive', down: 'foam-pop'},
  spitter: {warn: 'hound-growl', act: 'spit', down: 'foam-pop'},
  turtle: {warn: 'bell', act: 'enemy-slam', down: 'enemy-death-big'},
};
// The canal, the waves, the net and the crabs' jars. a = what the rules asked for since the last picture.
let wave = null, wet = false, part = 'day';
export function hearFirst({a, at, loop}) {
  loop('canal-loop', state === 'play' ? 0.1 : 0); const w = sea.surge, near = w ? Math.max(0, 1 - Math.abs(w.x - p.x) / 700) : 0;
  if (a.surge) wave = at('surge', p.x, 0.08); wave?.gain(near ** 1.3 * 0.9); if (!w) wave = null; // it grows as the wave comes near
  if (p.wet && !wet) at('splash', p.x, 0.5); wet = !!p.wet; if (a.net) at('net-haul', quay.end, 0.9); if (a.jar) at('jar-break', p.x, 0.8);
  if (part !== clock.part && clock.part === 'day') at('tide-out', p.x, 0.8); part = clock.part;
  if (a.block && awake()) { at('arrow-blocked', p.x, 0.55); a.block = 0; } // its arms are flesh, not armour
}
