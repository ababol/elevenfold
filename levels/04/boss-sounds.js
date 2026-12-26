// The sounds of the Master of Tongs. core/sound.js calls seeBoss for every picture and gives this file what was there now and one picture before (now.own and o.own are what seeBoss returned).
// Each attack has its own wind-up and its own blow, and both grow with the part of the fight. A wind-up that is cut short falls silent.
// Parts two and three (rules/phases.js): [sound, whether it is a wind-up, how loud]
const PART = {
  rise: ['saw-rise'], cutWarn: ['saw-under', true], cut: ['saw-cut'], rollWarn: ['saw-spin', true], roll: ['saw-roll', false, 1.1], stuck: ['saw-stuck'],
  hoist: ['hoist-rise'], punchWarn: ['claw-high', true], punch: ['claw-punch'], sweepWarn: ['claw-wide', true], sweep: ['claw-sweep'], swingWarn: ['log-haul', true], swing: ['log-swing'], breath: ['boss-gasp', false, 1.2],
};
let cue = null; // the wind-up that is heard now
export const seeBoss = () => ({t: boss.t, call: boss.call, open: !!boss.open, grabbed: boss.grabbed > 0, splash: !!boss.splash, falling: [...rocks]});
export function hearBoss({now, o, at, loop}) {
  const b = now.boss, c = o.boss, mine = now.own, was = o.own, bx = boss.x, ph = b.phase, turned = b.mode !== c.mode, play = state === 'play', fallen = b.mode === 'fallen', near = (x, far) => Math.max(0, 1 - Math.abs(x - p.x) / far);
  const big = (n, g = 1) => at(n, p.x + Math.max(-260, Math.min(260, bx - p.x)), Math.abs(bx - p.x) < 900 ? g : 0), warn = n => { cue?.stop(0.1); cue = big(n); };
  if (b.awake && !c.awake && !fallen) { big('crane-wake', 0.6); big('crane-roar-1', 1.35); }
  if (turned) {
    if (c.mode === 'lift' && b.mode !== 'drop' || /Warn$/.test(c.mode) && b.mode !== 'idle') { cue?.stop(0.1); cue = null; }
    if (ph > c.phase) big('crane-roar-' + ph, 1.35); if (b.mode === 'stagger') big('crane-stun'); if (fallen) big('crane-fall');
    if (b.mode === 'lift') big('crane-lift', 0.9); if (b.mode === 'grabWarn') warn('crane-reach-' + ph); if (b.mode === 'coalWarn') warn('crane-inhale-' + Math.max(2, ph));
    if (ph > 1 && PART[b.mode]) { const [n, wind, g = 1.35] = PART[b.mode]; wind ? warn(n) : big(n, g); }
  }
  if (mine.splash && !was.splash) big('raft-splash', 1.35);
  loop('saw-loop', play && boss.saw && boss.sawOn && !/stuck|fallen/.test(b.mode) ? (b.mode === 'cutWarn' ? 0.35 : b.mode === 'roll' ? 0.9 : 0.6) * near(boss.saw.x, 700) : 0); loop('crane-loop', play && !fallen ? 0.4 * near(bx, 800) : 0);
  if (b.mode === 'lift' && mine.t < 0.72 && !(c.mode === 'lift' && was.t < 0.72)) warn('crane-haul-' + ph);
  if (mine.call < 0.8 && was.call >= 0.8 && b.awake && !fallen && mobs.filter(m => Math.abs(m.x - bx) < 900).length < TUNE.boss.guards[ph - 1]) big('crane-whistle');
  if (mine.open && !was.open && !fallen) big('crane-open', 0.8); if (!mine.open && was.open) big('crane-shut', 0.7);
  if (b.slammed && !c.slammed) big('crane-slam-' + ph, 1.35); if (mine.grabbed && !was.grabbed && b.mode !== 'punch') big('crane-bite-' + ph, 1.35);
  if (now.rocks > o.rocks) big('crane-blast-' + Math.max(2, ph), 1.35); for (const r of was.falling) if (!rocks.includes(r)) at('feather-land', r.goal ?? p.x, 0.7);
  if (b.hits > c.hits || ph > c.phase || fallen && c.mode !== 'fallen') big('crane-hit');
}
