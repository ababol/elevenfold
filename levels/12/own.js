// What the shared main.js and sound.js take from level 12.
export {seeBoss, hearFirst, hearBoss} from './orbit-sounds.js';
// One song for exploring and one for the dragon (C and E, picked by Arnaud, 2026-12-24), Lux in Tenebris for night attacks. files: the first one the browser can read is used. The songs of the party: view/party.js
// The voice that is missing from the band's song hums its tune inside the dragon, louder with every form, and alone for a moment when it falls (Nerys, rules/nerys.js). Made by /nerys-reveal/source/hum.py in the project's files: her own notes in the key and at the pace of the boss song.
const HUM = {files: [{file: 'music/hum-12.ogg', from: 0, loop: 47.990167}, {file: 'music/hum-12.mp3', from: 0.15, loop: 47.990167}], volume: () => awake() ? [0.12, 0.2, 0.28][boss.phase - 1] : LEVEL.tells?.() && mate.age < 4.4 ? 0.34 : 0};
export const MUSIC = {
  explore: {files: [{file: 'music/explore-12.ogg', from: 0, loop: 44.994208}, {file: 'music/explore-12.mp3', from: 0.15, loop: 44.994208}], volume: 0.2},
  boss: {files: [{file: 'music/boss-12.ogg', from: 0, loop: 47.990167}, {file: 'music/boss-12.mp3', from: 0.15, loop: 47.990167}], volume: 0.22, with: HUM},
  fight: {files: [{file: 'music/fight.ogg', from: 0, loop: 64}, {file: 'music/fight.mp3', from: 0.15, loop: 64}], volume: 0.22},
};
// This floor's own sounds, made with ElevenLabs. Steps, wings and an arrow on the dragon's scales have the names the shared sound.js asks for.
export const BANK = './sounds/orbit/', AIR = {day: 'night-day-loop', night: 'night-night-loop'};
const foe = (warn, act, down) => ({warn, act, down, hurt: 'foe-hurt', step: 'foe-step'}), rat = foe('rat-warn', 'rat-bite', 'rat-down');
export const VOICES = {pup: rat, rat, midge: foe('sail-warn', 'midge-dive', 'midge-down'), sail: foe('sail-warn', 'enemy-lob', 'midge-down'), mantis: foe('mantis-warn', 'mantis-slam', 'beetle-down'), beetle: foe('beetle-warn', 'beetle-toss', 'beetle-down')};
