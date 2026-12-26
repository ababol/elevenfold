// Cast time drives the anticipation. Only a completed cast earns a follow-through.
import {smooth, lerp} from './kit.js';
const modes = {slam: 'slamWarn', sweep: 'sweepWarn', ink: 'inkWarn', plant: 'plant', roar: 'roar', spit: 'climb'};
const {sin, max, exp} = Math;
const pulse = (t, peak, end) => smooth(0, peak, t) * (1 - smooth(peak, end, t));
export function motion() {
  return {last: '', progress: 0, release: '', age: 2, time: -Infinity,
    slam: 0, drop: 0, sweep: 0, cut: 0, follow: 0, breath: 0, fill: 0, snap: 0,
    recoil: 0, reach: 0, roar: 0, spit: 0, kick: 0, fan: 0, fire: 0, arc: 0, whip: 0, spread: 0, tremble: 0, wave: 0};
}
export function animate(m, b, now, dt) {
  const c = b.cast, d = b.did, mode = b.mode, gap = now - m.time;
  const fresh = gap < 0 || gap > 0.16, fade = fresh ? 0 : exp(-dt * 13);
  m.time = now;
  // tellBoss samples before stepBoss. Catch the actual frame of release too.
  const what = c && modes[c.what] === mode && (c.what !== 'spit' || b.spat <= 1) ? c.what : '';
  if (fresh) { m.last = m.release = ''; m.age = 2; }
  if (what !== m.last) {
    const prev = m.last, done = prev === 'plant' || prev === 'spit' ? 'climb' : 'idle';
    m.release = mode === done && m.progress >= 0.88 ? prev : '';
    m.age = d?.what === prev && d.t < 0.15 ? d.t : 0;
    m.last = what;
  } else m.age += max(0, gap);
  const u = m.progress = what ? c.k : 0, r = m.release, t = m.age;
  const load = smooth(0, 0.265, u) * (0.86 + 0.14 * smooth(0.25, 0.78, u));
  // The first blow spends the full lift. Each subsequent arm gets a short rebound.
  if (what === 'slam' || r === 'slam' && t < 0.7 && mode === 'idle') {
    let hit = -1, age = 0;
    for (let i = 0; i < b.slams.length; i++) {
      const s = b.slams[i];
      if (s.t <= 0) { hit = i; age = -s.t; }
    }
    if (hit < 0) { m.slam = b.slams.length ? load : 0; m.drop = 0; }
    else {
      const more = hit + 1 < b.slams.length;
      // A parry jumps s.t straight to -slamLie. slammed still counts from impact.
      if (age >= TUNE.boss.slamLie && b.slammed > 0) age = 0.3 - b.slammed;
      m.slam = (hit || b.phase > b.slams.length ? 0.56 : 1) * (1 - smooth(0, 0.115, age)) +
        (more ? 0.56 * smooth(0.12, 0.28, age) : 0.14 * pulse(age - 0.16, 0.18, 0.49));
      m.drop = pulse(age, 0.115, more ? 0.28 : 0.36);
    }
  } else { m.slam *= fade; m.drop *= fade; }
  m.fan = fresh ? m.slam : lerp(m.fan, m.slam, 1 - exp(-dt * 22));

  const sweep = r === 'sweep' && mode === 'idle';
  m.sweep = what === 'sweep' ? load : sweep ? 1 - smooth(0, 0.14, t) : m.sweep * fade;
  m.arc = sweep ? 1 - smooth(0.19, 0.65, t) : what === 'sweep' ? load : m.arc * fade;
  if (sweep || what === 'sweep') {
    m.whip = smooth(-0.065, 0.055, sweep ? t : (u - 1) * TUNE.boss.sweepWarn);
    m.wave = sweep ? Math.min(0.23, t) * TUNE.boss.waveSpeed : 0;
  }
  m.cut = m.arc * m.whip;
  m.follow = sweep ? pulse(t - 0.025, 0.15, 0.59) - 0.13 * pulse(t - 0.42, 0.18, 0.41) : m.follow * fade;

  const ink = r === 'ink' && mode === 'idle', spit = r === 'spit' && mode === 'climb';
  const big = what === 'ink', small = what === 'spit';
  m.breath = big ? load : ink ? 1 - smooth(0, 0.105, t) : m.breath * fade;
  m.fill = big ? smooth(0.26, 0.76, u) : ink ? m.breath : m.fill * fade;
  // The lens must meet the first drop before the mantle finishes flattening.
  m.fire = big ? smooth(0.936, 0.996, u) : ink ? 1 - smooth(0.015, 0.14, t) : m.fire * fade;
  m.spread = ink ? pulse(t - 0.025, 0.115, 0.43) : m.spread * fade;
  m.snap = ink ? pulse(t, 0.105, 0.33) : m.snap * fade;
  m.recoil = ink ? pulse(t - 0.13, 0.19, 0.53) : m.recoil * fade;
  m.spit = small ? load : spit ? 1 - smooth(0, 0.1, t) : m.spit * fade;
  m.kick = spit ? pulse(t, 0.11, 0.39) : m.kick * fade;
  m.reach = what === 'plant' ? smooth(0, 0.38, u) : r === 'plant' && mode === 'climb' ? 1 - smooth(0, 0.57, t) : m.reach * fade;
  m.roar = what === 'roar' ? smooth(0, 0.3, u) * (1 - smooth(0.72, 1, u)) : m.roar * fade;
  m.tremble = (big || small ? smooth(0.72, 0.84, u) * (1 - smooth(0.95, 1, u)) : 0) * sin(now * 48);
}
