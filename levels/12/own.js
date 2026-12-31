// What the shared main.js and sound.js take from level 12.
export {seeBoss, hearFirst, hearBoss} from './orbit-sounds.js';
// One song for exploring (C, picked by Arnaud, 2026-12-24), "I had a dream" for the dragon (their own melody with a sung voice, picked by Arnaud, 2026-12-31), Lux in Tenebris for night attacks. fresh: it begins at its first note each time a fight begins. files: the first one the browser can read is used. The songs of the party: view/party.js
// The voice that is missing from the band's song hums its tune, alone for a moment, when the dragon falls and its song has faded (Nerys, rules/nerys.js). Silent in the fight: the song has a voice of its own now, in another key. Made by /nerys-reveal/source/hum.py in the project's files.
const HUM = {files: [{file: 'music/hum-12.ogg', from: 0, loop: 47.990167}, {file: 'music/hum-12.mp3', from: 0.15, loop: 47.990167}], volume: () => !awake() && LEVEL.tells?.() && mate.age > 1 && mate.age < 4.4 ? 0.34 : 0};
export const MUSIC = {
  explore: {files: [{file: 'music/explore-12.ogg', from: 0, loop: 44.994208}, {file: 'music/explore-12.mp3', from: 0.15, loop: 44.994208}], volume: 0.2},
  boss: {files: [{file: 'music/dream-12.ogg', from: 0.15, loop: 63.157896}, {file: 'music/dream-12.mp3', from: 0.15, loop: 63.157896}], volume: 0.22, fresh: true, with: HUM},
  fight: {files: [{file: 'music/fight.ogg', from: 0, loop: 64}, {file: 'music/fight.mp3', from: 0.15, loop: 64}], volume: 0.22},
};
// This floor's own sounds, made with ElevenLabs. Steps, wings and an arrow on the dragon's scales have the names the shared sound.js asks for.
export const BANK = './sounds/orbit/', AIR = {day: 'night-day-loop', night: 'night-night-loop'};
const foe = (warn, act, down) => ({warn, act, down, hurt: 'foe-hurt', step: 'foe-step'}), rat = foe('rat-warn', 'rat-bite', 'rat-down');
export const VOICES = {pup: rat, rat, midge: foe('sail-warn', 'midge-dive', 'midge-down'), sail: foe('sail-warn', 'enemy-lob', 'midge-down'), mantis: foe('mantis-warn', 'mantis-slam', 'beetle-down'), beetle: foe('beetle-warn', 'beetle-toss', 'beetle-down')};
