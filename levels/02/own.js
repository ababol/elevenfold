// What the shared main.js and sound.js take from level 2.
export {seeBoss, hearBoss} from './boss-sounds.js';
// Lux in Tenebris in the fields, by day and at night, and the bulls' own song for Old Barley (both picked by Arnaud). files: the first one the browser can read is used
export const MUSIC = {
  explore: {files: [{file: 'music/fight.ogg', from: 0, loop: 64}, {file: 'music/fight.mp3', from: 0.15, loop: 64}], volume: 0.2},
  boss: {files: [{file: 'music/boss.ogg', from: 0, loop: 59.999188}, {file: 'music/boss.mp3', from: 0.15, loop: 59.999188}], volume: 0.2, fresh: true},
};
// The plain's own sounds, made with ElevenLabs. A sound that says `replaces` in its list is an own take of a shared one.
export const BANK = './sounds/plain/', AIR = {day: 'plain-day-loop', night: 'plain-night-loop'};
export const VOICES = {
  redmane: {warn: 'bull-warn', act: 'bull-charge', cut: true, hurt: 'bull-hurt', down: 'bull-death', step: 'bull-step', stride: 0.6},
  drumox: {warn: 'ox-warn', act: 'bull-charge', cut: true, hurt: 'bull-hurt', down: 'bull-death', step: 'bull-step', stride: 0.7},
  yearling: {warn: 'calf-warn', act: 'calf-leap', hurt: 'enemy-hurt', down: 'calf-down', step: 'calf-step', stride: 1.2},
};
// The mills, the canal and the reins. Called before the shared sounds: a rein that is nailed is neither a caught nor a blocked arrow (a = what the rules asked for since the last picture).
let last = {nails: 0, crashes: 0, held: new Map()};
export function hearFirst({now, o, a, at, loop}) {
  const play = state === 'play', near = (x, far) => Math.max(0, 1 - Math.abs(x - p.x) / far), nails = arrows.filter(o => o.mode === 'pin'), crashes = stats.crashes || 0, held = new Map(); let roller = 0; if (now.own.eye !== o.own.eye) a.caught = 0; // his eye rings by itself
  loop('mill-loop', play ? 0.4 * Math.max(0, ...(LEVEL.mills || []).map(x => near(x, 340))) : 0); loop('canal-loop', play ? 0.16 : 0);
  if (nails.length > last.nails) { at('rein-nail', nails.at(-1).x, 0.9); a.block = a.caught = 0; }
  else if (a.block) { const horned = mobs.find(m => MOBS[m.kind].horns && arrows.some(o => o.mode === 'loose' && Math.abs(o.x - m.x) < 60)); if (horned) { at('horn-block', horned.x, 0.8); a.block = 0; } }
  for (const m of mobs) {
    const was = last.held.get(m), taut = !!m.held?.taut, run = m.walked || 0;
    if (taut && was && !was.taut && m.held.ran) at('rein-tight', m.x, 0.9); if (was?.held && !m.held) at('rein-tear', m.x, 0.8);
    if (m.kind === 'drumox' && was && run - was.run > 0.001) roller = Math.max(roller, near(m.x, 520)); held.set(m, {held: !!m.held, taut, run});
  }
  if (crashes > last.crashes) at('bull-crash', (mobs.find(m => m.mode === 'stun') || p).x, 1); loop('ox-roller-loop', play ? roller * 0.6 : 0); last = {nails: nails.length, crashes, held};
}
