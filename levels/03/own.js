// What the shared main.js and sound.js take from level 3.
import {SPOUTS} from './view/world.js';
import {wind} from './wind.js';
export {seeBoss, hearBoss} from './boss-sounds.js';
// Breathing Wood by day, Lux in Tenebris at night, the Gate Rook's own song (all picked by Arnaud). files: the first one the browser can read is used
export const MUSIC = {
  explore: {files: [{file: 'music/level-03.ogg', from: 0, loop: 42.622708}, {file: 'music/level-03.mp3', from: 0.15, loop: 42.622708}], volume: 0.2},
  fight: {files: [{file: 'music/fight.ogg', from: 0, loop: 64}, {file: 'music/fight.mp3', from: 0.15, loop: 64}], volume: 0.22},
  boss: {files: [{file: 'music/boss-03.ogg', from: 0, loop: 38.4}, {file: 'music/boss-03.mp3', from: 0.15, loop: 38.4}], volume: 0.22, fresh: true},
};
// The wood's own sounds, made with ElevenLabs. A sound that says `replaces` in its list is an own take of a shared one.
export const BANK = './sounds/wood/', AIR = {day: 'wood-day-loop', night: 'wood-night-loop'};
const bird = (warn, act, down) => ({warn, act, down, hurt: 'bird-hurt', step: 'bird-step'});
export const VOICES = {chick: bird('chick-warn', 'chick-leap', 'chick-down'), needle: bird('needle-warn', 'needle-jab', 'needle-down'), kite: bird('kite-cry', 'kite-dive', 'kite-down'), hen: bird('hen-warn', 'hen-slam', 'hen-down'), hammer: bird('hammer-warn', 'hammer-hit', 'hammer-down')};
// The canal, the grates and two of the birds. Called before the shared sounds: an arrow stopped by a beak or a bronze wing has its own sound (a = what the rules asked for since the last picture).
const before = new WeakMap(), near = (x, reach) => Math.max(0, 1 - Math.abs(x - p.x) / reach);
export function hearFirst({a, at, loop}) {
  const play = state === 'play'; loop('canal-loop', play ? 0.16 : 0); loop('spout-loop', play ? 0.4 * Math.max(0, ...SPOUTS.map(x => near(x, 260))) ** 1.5 : 0);
  if (a.block) { const beak = mobs.find(m => m.kind === 'needle' && arrows.some(e => e.mode === 'loose' && Math.abs(e.x - m.x) < 45)); if (beak) at('needle-clang', beak.x, 0.8); else if (awake() && Math.abs(boss.x - p.x) < 260) at('arrow-ground', p.x, 0.8); if (beak || awake() && Math.abs(boss.x - p.x) < 260) a.block = 0; }
  for (const m of mobs) { const was = before.get(m), now = {floats: !!m.floats, bare: m.kind === 'hen' && m.open > 0}; before.set(m, now); if (!was) continue; if (m.kind === 'chick' && now.floats && !was.floats) at('chick-float', m.x, 0.6); if (now.bare && !was.bare) at('hen-roof', m.x, 0.8); }
  for (const g of drafts) {
    const was = before.get(g)?.mode, close = g.boss ? 1 : near(g.x, 400); before.set(g, {mode: g.mode}); if (!was || was === g.mode) continue;
    if (g.mode === 'tell') at('grate-open', g.x, 0.5 * close); if (g.mode === 'still') at('grate-shut', g.x, 0.5 * close);
    if (g.mode === 'blow') { at('grate-blow', g.x, 0.8 * close); wind(g.x, g.t, (g.boss ? 1 : 0.7) * 0.8); } // the recorded burst fades after a second, the soft wind goes on under it
  }
}
