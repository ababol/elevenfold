// What the shared main.js and sound.js take from level 10.
export {seeBoss, hearBoss} from './boss-sounds.js';
// Music F of the level's pick page for the hall, the fights and the griffin (picked by Arnaud, 2026-12-24). files: the first one the browser can read is used
export const MUSIC = {
  explore: {files: [{file: 'music/level-10.ogg', from: 0, loop: 37.321313}, {file: 'music/level-10.mp3', from: 0.15, loop: 37.321313}], volume: 0.2},
  fight: {files: [{file: 'music/fight.ogg', from: 0, loop: 64}, {file: 'music/fight.mp3', from: 0.15, loop: 64}], volume: 0.22},
  boss: {files: [{file: 'music/boss-10.ogg', from: 0, loop: 51.216854}, {file: 'music/boss-10.mp3', from: 0.15, loop: 51.216854}], volume: 0.22, fresh: true},
};
// The hall's own sounds, made with ElevenLabs. A sound that says `replaces` in its list is an own take of a shared one.
export const BANK = './sounds/silk/', AIR = {day: 'hall-day-loop', night: 'hall-night-loop'};
const foe = (warn, act, down) => ({warn, act, down, hurt: 'foe-hurt', step: 'foe-step'});
export const VOICES = {louse: foe('louse-warn', 'louse-leap', 'louse-down'), knight: foe('knight-warn', 'knight-hit', 'knight-down'), owl: foe('owl-cry', 'owl-dive', 'owl-down'), moth: foe('moth-warn', 'moth-sting', 'moth-down'), press: foe('press-warn', 'press-slam', 'press-down')};
// The silk, the ink and the presses. Called before the shared sounds (a = what the rules asked for since the last picture).
const open = new WeakMap();
export function hearFirst({now, o, a, at, loop}) {
  const mine = now.own, was = o.own; loop('ink-loop', state === 'play' ? 0.14 : 0);
  if (a.rip) at(mine.cranes < was.cranes ? 'crane-down' : 'silk-rip', p.x, 0.8); if (a.page && !now.boss.awake) at('page-turn', p.x, 0.6); if (a.quill) at('quill-shot', shots.filter(s => !s.ally).at(-1)?.x, 0.7);
  if (mine.sewing && !was.sewing) at('moth-sew', mobs.find(m => m.mode === 'sew')?.x, 0.6); if (mine.cranes > was.cranes) o.foeShots = now.foeShots; // paper cranes make no sound of a dart
  if (a.block) { const press = mobs.find(m => m.kind === 'press' && arrows.some(e => e.mode === 'loose' && Math.abs(e.x - m.x) < 45)); if (press || now.boss.awake && Math.abs(boss.x - p.x) < 260) { press ? at('press-clang', press.x, 0.8) : at('wing-stick', p.x, 0.55); a.block = 0; } }
  for (const m of mobs) if (m.kind === 'press') { const now_ = m.gap > 0, before = open.get(m); open.set(m, now_); if (before !== undefined && before !== now_) at('press-screw', m.x, 0.5); }
}
