// What the shared main.js and sound.js take from level 8.
export {seeBoss, hearBoss, hearFirst} from './deep-sounds.js';
// Both picked by Arnaud, 24 December 2026. files: the first one the browser can read is used
export const MUSIC = {
  explore: {files: [{file: 'music/level-08.ogg', from: 0, loop: 66.932896}, {file: 'music/level-08.mp3', from: 0.15, loop: 66.932896}], volume: 0.2},
  boss: {files: [{file: 'music/boss-08.ogg', from: 0, loop: 38.097417}, {file: 'music/boss-08.mp3', from: 0.15, loop: 38.097417}], volume: 0.22, fresh: true},
};
// The nautilus's own sounds, made with ElevenLabs. The far rumble of the sea instead of birds, day and night.
export const BANK = './sounds/deep/', AIR = {day: 'sea-day-loop', night: 'sea-night-loop'};
