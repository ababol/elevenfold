// What the shared main.js and sound.js take from level 1.
export {createGoal} from './goal/goal.js'; // the goal on the pause screen, only in level 1
export {seeBoss, hearBoss} from './boss-sounds.js';
// One song for exploring, one for night attacks, one for the boss. Quiet, behind the sounds of the game; the menu's music is louder (Arnaud). To swap a song, change its line. files: the first one the browser can read is used
export const MUSIC = {
  explore: {files: [{file: 'music/explore.ogg', from: 0, loop: 72.489792}, {file: 'music/explore.mp3', from: 0.15, loop: 72.489792}], volume: 0.2}, // Eden New Light (Arnaud, 2026-12-23)
  fight: {files: [{file: 'music/fight.ogg', from: 0, loop: 64}, {file: 'music/fight.mp3', from: 0.15, loop: 64}], volume: 0.22}, // Lux in Tenebris (Arnaud, 2026-12-23)
  boss: {files: [{file: 'music/boss.ogg', from: 0, loop: 41.140542}, {file: 'music/boss.mp3', from: 0.15, loop: 41.140542}], volume: 0.22, fresh: true}, // picked by Arnaud, 2026-12-24. fresh: it begins at its first note each time a fight begins
};
