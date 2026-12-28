// The movements of the Wintering House that the rules need to know: where its two fists and its deck are, because arrows that stick in them, and Sella on top, go along.
// Everything that is only for the eye (head, jaw, legs, lean, arms, hair, lids) is in view/boss.js, which gets the same `m`. Numbers in rules px: 20 px are a metre, up is plus.
const FIST_X = 112, NO_FIST = {x: 0, up: 0};
// m: {kind: 'slam' | 'crown' | 'wall' | 'rock' | 'fire' | 'call' | 'roar' | '', k: 0 to 1 through the wind-up, since: seconds after the blow or the last throw (99: long ago), n: throws done, arm: does it still have its right arm, to: -1 or 1, the side Sella is on, shrug: 0 to 1 just before it throws her off its deck}
// out: {L: {x, up}, R: {x, up}, dip}: how far each fist is from its place at rest, and how far the deck has gone down. The rules move there quickly, but never in a jump.
function bossEase(t, a, b) {
  const u = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return u * u * (3 - 2 * u);
}
// Accelerate into the last part of the swing. Only the last few frames get the higher speed limit.
function bossRamp(k, start) {
  const u = Math.max(0, (k - start) / (1 - start));
  return (u < 0.08 ? u * u / 0.16 : u - 0.04) / 0.96;
}
function bossShake(t) {
  return Math.sin(Math.PI * t * (3.5 + 1.5 * t)) * bossEase(t, 0, 0.18) * (0.82 + 0.18 * t);
}
function bossShape(m, out) {
  const {kind, k, since: t, n, shrug} = m, wind = t > 90, l = out.L, r = out.R;
  let dip = 0;
  l.x = l.up = r.x = r.up = 0;
  if (kind === 'change') {
    // Keep the hands low until the wrists have changed. The new weight
    // pulls them apart, then the whole house takes one long breath.
    const fire = globe.to === 3;
    const brace = bossEase(k, 0, .14) - bossEase(k, .14, .33);
    const open = bossEase(k, .17, .45) - bossEase(k, .74, .956);
    const lift = bossEase(k, .45, .74) - bossEase(k, .74, .954);
    const strain = bossEase(k, .29, .47) - bossEase(k, .47, .66);
    const wrist = bossEase(k, .11, .33) - bossEase(k, .33, .54);
    l.x = 9 * brace - 35 * open - 21 * lift - 21 * wrist;
    r.x = -9 * brace + 32 * open + (fire ? 42 : 22) * lift;
    l.up = -17 * brace + (fire ? 17 : 4) * open + (fire ? 34 : 61) * lift + (fire ? 47 : 14) * wrist;
    r.up = -12 * brace + (fire ? 24 : 5) * open + (fire ? 44 : 55) * lift;
    dip = 16 * brace + (fire ? 19 : 6) * strain - 12 * lift;
  } else if (kind === 'slam') {
    const fall = bossRamp(k, 0.853), land = Math.min(1, t / 0.058), rest = 1 - bossEase(t, 0.29, 0.86);
    r.x = wind ? 82 * bossEase(k, 0, 0.32) - 8 * bossEase(k, 0.38, 0.7) - 10 * fall : (64 - 54 * land) * rest;
    r.up = wind ? 224 * bossEase(k, 0, 0.49) - 106 * fall : (118 - 146 * land) * rest;
    l.x = -r.x; l.up = r.up;
    dip = wind ? 6 * bossEase(k, 0, 0.12) - 20 * bossEase(k, 0.12, 0.48) + 23 * bossEase(k, 0.87, 1)
      : 9 + 13 * bossEase(t, 0, 0.08) - 25 * bossEase(t, 0.16, 0.57) + 3 * bossEase(t, 0.57, 0.9);
  } else if (kind === 'wall') {
    // Fold across the windows, pause, then drive straight out at the wall.
    const drive = bossRamp(k, 0.835), rest = 1 - bossEase(t, 0.2, 0.86);
    l.x = wind ? 126 * bossEase(k, 0, 0.41) - 116 * drive : (10 - 138 * Math.min(1, t / 0.058)) * rest;
    l.up = wind ? 86 * bossEase(k, 0.03, 0.36) + 14 * bossEase(k, 0.36, 0.69) - 32 * drive
      : (68 - 39 * bossEase(t, 0, 0.12)) * (1 - bossEase(t, 0.32, 0.79));
    dip = wind ? -10 * bossEase(k, 0, 0.53) + 24 * bossEase(k, 0.83, 1) : 14 * (1 - bossEase(t, 0.13, 0.68));
  } else if (kind === 'rock') {
    // Dig wide, then curl over the shoulder. Each short loop ends at the same release point.
    const brace = wind ? bossEase(k, 0, 0.24) : n < 3 ? 1 : 1 - bossEase(t, 0.2, 0.75);
    r.x = 26 * brace; r.up = -28 * brace;
    if (wind) {
      const scoop = bossEase(k, 0.18, 0.76), cast = bossEase(k, 0.755, 1);
      l.x = -89 * bossEase(k, 0, 0.24) + 24 * scoop + 77 * cast;
      l.up = -28 * bossEase(k, 0, 0.13) + 246 * scoop - 68 * cast;
      const arc = bossEase(k, 0.85, 0.89) - bossEase(k, 0.89, 1);
      l.x -= 2 * arc; l.up += 10 * arc + 5 * bossEase(k, 0.85, 1);
      dip = 20 * brace - 32 * scoop + 12 * cast;
    } else if (n < 3) {
      // Lead with the elbow. Sweep out before dropping, and lift before
      // crossing back so the fist never takes a shortcut through the dome.
      const follow = bossEase(t, 0, 0.08), load = bossEase(t, 0.08, 0.191), cast = bossEase(t, 0.191, 0.35);
      l.x = 12 + m.to * 91 * (follow - load) - 52 * (load - cast);
      l.up = 155 - 83 * bossEase(t, 0.028, 0.08) + 136 * bossEase(t, 0.08, 0.178) - 53 * cast;
      dip = 9 * follow - 11 * bossEase(t, 0.1, 0.215) + 2 * bossEase(t, 0.215, 0.35);
    } else {
      l.x = (12 + m.to * 98 * bossEase(t, 0, 0.115)) * (1 - bossEase(t, 0.16, 0.67));
      l.up = 155 - 168 * bossEase(t, 0.04, 0.22) + 13 * bossEase(t, 0.32, 0.7);
      dip = 5 * bossEase(t, 0, 0.12) - 5 * bossEase(t, 0.14, 0.65);
    }
  } else if (kind === 'crown') {
    if (wind) {
      // Gather low, circle the eaves, then hang over the two landing spots.
      const duck = bossEase(k, 0, .2), lift = bossEase(k, .16, .78);
      const wide = bossEase(k, .04, .42), hook = bossEase(k, .49, .78);
      const hit = bossRamp(k, .885);
      r.x = 112 * wide - 102 * hook - 4 * hit;
      r.up = -15 * duck + 317 * lift - 94 * hit;
      dip = 19 * duck - 39 * bossEase(k, .22, .72) + 20 * hit;
    } else {
      // Keep the hands planted on the moving roof until the thorns are up.
      const press = 1 - bossEase(t, .87, 1.06);
      const strain = Math.sin(t * 52) * (bossEase(t, .06, .13) - bossEase(t, .38, .46));
      // Stay low as the hands slip off. The last central tips are still up
      // for three more steps and a jumping rider needs the landing room.
      dip = 21 * bossEase(t, 0, .10) - 12 * bossEase(t, .10, .22)
        + 7 * bossEase(t, .22, .45) + 2.5 * strain - 16 * bossEase(t, 1.02, 1.2);
      r.x = 6 * press + 86 * (bossEase(t, .87, 1.03) - bossEase(t, 1.03, 1.2));
      // The curled wrist lands on the side of the bud. Slide clear
      // before dropping at nearly full speed, easing at both ends.
      const u = Math.max(0, Math.min(1, (t - .925) / .275));
      const fall = u < .12 ? u * u / .24 : u > .88 ? .88 - (1 - u) ** 2 / .24 : u - .06;
      r.up = (208 - dip) * (1 - fall / .88);
    }
    l.x = -r.x; l.up = r.up;
  } else if (kind === 'fire') {
    const brace = wind ? bossEase(k, 0, 0.26) : n < 5 ? 1 : 1 - bossEase(t, 0.14, 0.76);
    // Let the bracing hand take each recoil too.
    const recoil = wind ? 0 : bossEase(t, 0, 0.065) - bossEase(t, 0.065, 0.16);
    const thrust = wind ? bossEase(k, 0.76, 1) : brace - recoil;
    l.x = 65 * brace - 40 * thrust; l.up = 32 * brace - 50 * thrust;
    dip = wind ? 22 * bossEase(k, 0, 0.37) - 34 * bossEase(k, 0.77, 1)
      : -12 * brace + 13 * (bossEase(t, 0, 0.08) - bossEase(t, 0.08, 0.16));
  } else if (kind === 'call') {
    const spread = wind ? bossEase(k, 0, 0.35) : 1 - bossEase(t, 0.14, 0.83);
    r.x = 126 * spread; r.up = 33 * spread + 23 * (wind ? bossEase(k, 0.64, 1) : 1 - bossEase(t, 0, 0.41));
    l.x = -r.x; l.up = r.up; dip = -12 * spread;
  } else if (kind === 'roar') {
    // A roar goes straight to idle without a strike clock.
    const beat = bossEase(k, 0, 0.22) - bossEase(k, 0.28, 0.67);
    const open = bossEase(k, 0.28, 0.67) - bossEase(k, 0.67, 1);
    r.x = -59 * beat + 130 * open; r.up = 34 * beat + 118 * open;
    l.x = -r.x; l.up = r.up; dip = 22 * beat - 14 * open;
  } else if (shrug) {
    const lift = bossEase(shrug, 0, 0.29) - bossEase(shrug, 0.53, 1);
    const sway = bossShake(shrug), hike = (49 - 33 * shrug) * sway;
    l.x = -20 * lift - 14 * sway; r.x = 20 * lift - 14 * sway;
    l.up = 43 * lift + hike; r.up = 43 * lift - hike;
    dip = -8 * sway;
  }
  if (!m.arm) r.x = r.up = 0;
  out.dip = dip;
  return out;
}
