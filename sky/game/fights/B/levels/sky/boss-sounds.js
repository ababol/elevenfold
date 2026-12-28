// The sleeve rustles before release. The planted thunder ticks faster just before it breaks.
const frames = [{}, {}], charged = a => a.charge && a.mode === 'fly', rising = q => q.lift > 0 && q.lift < 1;
let next = 0;
export function seeBoss() {
  const age = boss.mode === 'live' ? boss.long - boss.t : 0, hurry = Math.max(0, age - 5);
  const frame = frames[next]; next = 1 - next;
  frame.age = age;
  frame.tick = Math.floor(1.7 * age + hurry * hurry * 1.8);
  frame.arc = liveArc(boss);
  frame.arrow = arrows.some(charged);
  frame.tug = bolts.some(rising);
  return frame;
}
export function hearBoss({now, o, at, loop}) {
  const b = now.boss, prev = o.boss, q = now.own, old = o.own;
  const play = (name, gain = 1, rate = 1, x = boss.x) => at(name, p.x + Math.max(-240, Math.min(240, x - p.x)), gain, {rate});
  if (b.mode !== prev.mode) {
    if (b.mode === 'roar') play(prev.mode === 'roam' ? 'z-wake' : 'z-rise', 1.1);
    if (b.mode === 'cast') play('z-charge', .88);
    if (b.mode === 'live') play('z-bolt', 1, .84, boss.spot);
    if (b.mode === 'fallen') play('z-fall', 1.15);
    if (b.mode === 'pop') play('z-dazed');
  }
  if (q.tug && !old.tug) play('z-flick', .78, 1.1);
  if (q.arc && !old.arc || q.arrow && !old.arrow) play('z-crackle', .86);
  if (q.tick > old.tick && b.phase === 1) play('z-crackle', .21, 1 + .21 * Math.max(0, q.age - 5), boss.spot);
  if (now.waves > o.waves) play('z-clap', .88, .91, boss.spot);
  if (b.hits > prev.hits || b.phase > prev.phase || b.mode === 'fallen' && prev.mode !== 'fallen') {
    play('z-tree', .98, 1.18); play('z-hurt', .85);
  }
  loop('z-roll-loop', q.age && state === 'play' ? .31 + .12 * Math.max(0, q.age - 5) : 0);
}
