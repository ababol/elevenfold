// What the shared main.js and sound.js take from level 9.
export {seeBoss, hearBoss} from './boss-sounds.js';
// Aurora Works, take C, on the road; Lux in Tenebris at night; The Pruning Hand, take F, for the boss (all picked by Arnaud). files: the first one the browser can read is used
export const MUSIC = {
  explore: {files: [{file: 'music/level-09.ogg', from: 0, loop: 55.365979}, {file: 'music/level-09.mp3', from: 0.15, loop: 55.365979}], volume: 0.2},
  boss: {files: [{file: 'music/boss-09.ogg', from: 0, loop: 38.400813}, {file: 'music/boss-09.mp3', from: 0.15, loop: 38.400813}], volume: 0.22, fresh: true},
  fight: {files: [{file: 'music/fight.ogg', from: 0, loop: 64}, {file: 'music/fight.mp3', from: 0.15, loop: 64}], volume: 0.22},
};
// The level's own sounds, made with ElevenLabs.
export const BANK = './sounds/aurora/', AIR = {day: 'aurora-day-loop', night: 'aurora-day-loop'};
export const VOICES = {
  cog: {warn: 'rat-warn', act: 'rat-bite', hurt: 'foe-hurt', down: 'rat-down', step: 'foe-step', stride: 0.6},
  rat: {warn: 'rat-warn', act: 'rat-bite', hurt: 'foe-hurt', down: 'rat-down', step: 'foe-step', stride: 0.6},
  bat: {warn: 'bat-wake', act: 'midge-dive', hurt: 'foe-hurt', down: 'midge-down'},
  saw: {warn: 'saw-warn', act: 'mantis-slam', hurt: 'foe-hurt', down: 'beetle-down', step: 'foe-step', stride: 0.6},
  anvil: {warn: 'beetle-warn', act: 'beetle-toss', hurt: 'foe-hurt', down: 'beetle-down', step: 'foe-step', stride: 0.6},
};
// Switching clack, low motor hum, then the load meeting the drum.
export function hearFirst({a,at,loop}) {
  let hum = 0;
  for (const g of magnets) if (g.part === 'lift' && state === 'play')
    hum = Math.max(hum, 1-Math.abs(g.x-p.x)/480);
  loop('comet-breath-loop',hum*.68,{rate:.48,fade:.16});
  if (a.magnet) at('magnet-catch', p.x, .85, {rate:.78});
  if (a.jam) at('gear-jam',p.x,.9);
  if (a.jam || a.magnet) a.block = 0;
  else if (a.block) {
    const m = mobs.find(m => ['saw','anvil'].includes(m.kind) && arrows.some(e => e.mode==='loose' && Math.abs(e.x-m.x)<45));
    if (m) { at('mantis-dial',m.x,.8); a.block = 0; }
  }
}
