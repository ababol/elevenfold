// What the shared main.js and sound.js take from the Sleeping Hills.
export {seeBoss, hearBoss} from './boss-sounds.js';
// Two songs by ElevenLabs (2026-12-27), made for this level: not chosen by Arnaud yet. files: the first one the browser can read is used
export const MUSIC = {
  explore: {files: [{file: 'music/level-sky.ogg', from: 0, loop: 60}, {file: 'music/level-sky.mp3', from: 0.15, loop: 60}], volume: 0.2},
  boss: {files: [{file: 'music/boss-sky.ogg', from: 0, loop: 46.666667}, {file: 'music/boss-sky.mp3', from: 0.15, loop: 46.666667}], volume: 0.22, fresh: true},
};
// The sounds of the clouds, made with ElevenLabs (2026-12-27). Wherever she walks, she walks on cloud.
export const BANK = './sounds/hills/', AIR = {day: 'hills-day-loop', night: 'hills-night-loop'}, STEP = 'cloud-step';
export const VOICES = {
  lamb: {warn: 'ant-warn', act: 'ant-hop', down: 'ant-down'},
  ram: {warn: 'ram-warn', act: 'ram-charge', cut: true, down: 'cloud-pop'},
  finch: {warn: 'finch-call', act: 'finch-dive', down: 'cloud-pop'},
  kid: {warn: 'nymph-warn', act: 'nymph-pour', down: 'nymph-down'},
  brass: {warn: 'giant-warn', act: 'giant-slam', down: 'giant-down'},
};
// The hills, whoever a hill throws, the dew, and Zeus snoring under it all until the Eye wakes him.
const hills = new WeakMap(), thrown = new WeakMap();
export function hearFirst({at, loop}) {
  const play = state === 'play'; loop('dew-loop', play ? 0.1 : 0);
  loop('snore-loop', play && boss.mode === 'roam' ? 0.75 * Math.max(0, 1 - Math.abs(boss.x - p.x) / 900) ** 1.5 : 0);
  for (const s of swells) { const was = hills.get(s); hills.set(s, s.mode); if (was === s.mode) continue; if (s.mode === 'rise') at('hill-rise', s.x, 0.85); if (s.mode === 'sink' && was) at('hill-sink', s.x, s.fast ? 0.8 : 0.55, {rate: s.fast ? 1.35 : 1}); }
  for (const m of mobs) { const was = thrown.get(m) || {}, up = !!m.thrown, over = m.kind === 'brass' && m.bare > 0; thrown.set(m, {up, over}); if (up && !was.up) at('toss', m.x, 0.9); if (!up && was.up) at('poof', m.x, 1); if (over && !was.over) at('giant-down', m.x, 1); }
}
