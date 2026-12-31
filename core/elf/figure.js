// The floating elf: glides to what a tip is about, points at it, and says one line above itself. elf.js joins it to the level.
// createFigure({T, f, M, scene}) -> {update(dt, tip), draw(pen, project, prices)}.  f = flat(figure) of guide-a.glb, M = motion.js, tip = an entry of tips.js or boss-hints.js
const S = .05, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), REACH = 6.2, SIDE = 2.1, ABOVE = 2.1, BIG = 1.25; // metres: how far ahead of Sella it glides, how far beside and above the thing it hangs
export function createFigure({T, f, M, scene}) {
  const C = M.clips, V3 = () => new T.Vector3(), base = V3(), pos = V3(), speed = V3(), goal = V3(), lastGoal = V3();
  const target = V3(), from = V3(), shine = M.makeLight(T), beam = {tip: V3(), body: V3(), to: V3(), k: 0, t: 0, clip: 'idle'};
  const mix = {rest: {}, clock: 0, point: 0, warn: 0, happy: 0, glide: 0, trail: 0, rise: 0, glance: 0, down: 0};
  for (const j of f.joints) mix.rest[j.name] = {at: [...j.at]};
  scene.add(f.root, shine.group); f.root.visible = false;
  let clip = 'gone', now = null, words = 0, dir = 1, across = 0, open = 0, joy = 0, age = 0, yaw = 0, spin = 0;
  let previous = 0, pace = 0, shift = 1, arm = 0, alarm = 0;
  const facing = x => -Math.PI / 2 + .71 * Math.tanh(x / 1.35);
  function place(tip, s, dt, fresh) {
    const at = tip.at(); if (at == null) return; // the monster has just gone
    const x = at * S, high = tip.high ?? 1.3, dx = x - s;
    // A new tip or a hoop swapping ends can move the mark across the whole screen.
    if (Math.hypot(x - target.x, high - target.y) > 2.5) {
      from.copy(beam.to); shift = f.root.visible ? 0 : 1;
    }
    target.set(x, high, high > 2 ? -1.4 : -1.2);
    shift = Math.min(1, shift + dt / .42);
    beam.to.lerpVectors(from, target, shift * shift * (3 - 2 * shift));
    if (fresh) { dir = !tip.boss && tip.side ? -tip.side : Math.sign(dx) || dir; across = 0; }
    if (tip.boss) {
      // Let a passing boss pull the gaze first. A brief crossing costs no journey.
      across = dx * dir < -2.6 ? across + dt : 0;
      if (across > .7) { dir = -dir; across = 0; }
      goal.set(s + dir * 1.85 + .26 * pace, 5.45, 1.8);
    } else {
      const by = x - dir * (tip.beside ?? SIDE);
      // When she runs away from the sign, start carrying it along before it leaves the picture.
      const lead = .65 * pace;
      goal.set(clamp(by, s - REACH + Math.max(0, lead), s + REACH + Math.min(0, lead)), Math.max(3.1, high + (tip.up ?? ABOVE)), .3);
    }
  }
  // Leave room to brake, even when the destination changes at full speed.
  function drift(d, v, limit, a, dt) {
    const brake = .8 * a, ease = 3.2;
    const want = Math.sign(d) * Math.min(limit, Math.sqrt(ease * ease + 2 * brake * Math.abs(d)) - ease);
    return v + dt * a * Math.tanh(9 * (want - v) / a);
  }
  function move(dt) {
    const steps = Math.max(1, Math.ceil(dt * 120)), h = dt / steps;
    for (let i = 1; i <= steps; i++) {
      const x = lastGoal.x + (goal.x - lastGoal.x) * i / steps;
      speed.x = drift(x - base.x, speed.x, 11, 12.2, h);
      speed.y = drift(goal.y - base.y, speed.y, 3.2, 4, h);
      speed.z = drift(goal.z - base.z, speed.z, 2, 4, h);
      base.addScaledVector(speed, h);
      const dx = beam.to.x - base.x, want = facing(dx);
      spin += h * (12 * clamp(4.5 * (want - yaw), -3.1, 3.1) - 14 * spin);
      yaw += h * spin;
      const down = Math.atan2(base.y - beam.to.y, Math.hypot(dx, 1));
      mix.down += (down - mix.down) * (1 - Math.exp(-7 * h));
      mix.glide += (speed.x / 10 - mix.glide) * (1 - Math.exp(-6 * h));
      mix.trail += (mix.glide - mix.trail) * (1 - Math.exp(-4 * h));
      mix.rise += (speed.y / 3.2 - mix.rise) * (1 - Math.exp(-3 * h));
    }
    lastGoal.copy(goal);
  }
  function hide() {
    clip = 'gone'; f.root.visible = false;
    beam.k = words = open = joy = 0; shine.update(beam);
  }
  function update(dt, tip) {
    const s = p.x * S, fresh = tip !== now, hidden = !f.root.visible;
    if (fresh) {
      if (now && (now.boss ? now.done() : now.over?.()) && !hidden) joy = C.happy.time;
      if (joy) words = 0; // let the new line arrive with the returning staff
      now = tip; age = 0;
    }
    // A portal breaks the road. Only move the resting place while unseen.
    if (hidden ? !tip : Math.abs(base.x - s) > 30) return hide();
    joy = Math.max(0, joy - dt);
    if (hidden) pace = 0;
    else if (dt > 0) pace += (clamp((s - previous) / dt, -9, 9) - pace) * (1 - Math.exp(-7 * dt));
    previous = s;
    if (tip) place(tip, s, dt, fresh || hidden);
    if (hidden) {
      base.set(s - dir * .4, tip.boss ? goal.y : 3.5, goal.z); speed.set(0, 0, 0);
      lastGoal.copy(goal); yaw = facing(beam.to.x - base.x); spin = age = 0;
      arm = alarm = mix.glance = mix.point = mix.warn = mix.happy = 0;
      mix.glide = mix.trail = mix.rise = mix.down = 0;
      f.root.visible = true;
    }
    const leaving = !tip && !joy;
    open = clamp(open + (leaving ? -dt / C.go.time : dt / C.come.time), 0, 1);
    if (!open && leaving) return hide();
    mix.clock += dt; age += dt;
    move(dt);
    clip = leaving ? 'go' : open < 1 ? 'come' : joy ? 'happy' : tip.warn ? 'warn' : age < 1.25 ? 'point' : 'point-loop';
    const t = leaving ? (1 - open) * C.go.time : open * C.come.time;
    const show = tip ? clamp((open - .38) / .3, 0, 1) : 0;
    mix.happy = Math.sin(Math.PI * joy / C.happy.time) ** 2;
    const offer = show * (1 - mix.happy), blend = 1 - Math.exp(-7 * dt);
    // Give the hand and the raised hem time to change direction between tips.
    const reach = 1 - Math.exp(-10 * dt);
    arm += ((tip?.warn ? 0 : offer) - arm) * reach;
    alarm += ((tip?.warn ? offer : 0) - alarm) * reach;
    mix.point += (arm - mix.point) * reach;
    mix.warn += (alarm - mix.warn) * reach;
    const glance = Math.max(0, Math.cos((age - 3.2) * 2 * Math.PI / C['point-loop'].time)) ** 4;
    mix.glance += (glance - mix.glance) * blend;
    words += ((joy > C.happy.time / 2 ? 0 : offer) - words) * (1 - Math.exp(-9 * dt));
    beam.k = (mix.point + mix.warn) * (1 - mix.happy);
    // The hover keeps time through every gesture. The words follow only the glide.
    const u = mix.clock, calm = 1 - .17 * (mix.point + mix.warn);
    pos.copy(base);
    pos.y += calm * (.138 * Math.sin(1.32 * u) + .026 * Math.sin(1.07 * u + .8)) + .34 * mix.happy;
    pos.x += calm * .098 * Math.sin(1.13 * u - 1);
    f.root.scale.setScalar(BIG); f.root.position.copy(pos); f.root.rotation.set(0, yaw, 0);
    M.pose(f.J, clip, t, mix); f.root.updateMatrixWorld(true);
    f.J.tip.getWorldPosition(beam.tip); f.J.body.getWorldPosition(beam.body);
    beam.clip = clip; beam.t = clip === 'point' ? u + .5 : u; // keep the beads moving through point-loop
    shine.update(beam);
  }
  const key = (g, x, y, s, high) => { g.beginPath(); g.roundRect(x, y - high * .78, s, high, high * .2); g.fillStyle = '#f6efdb'; g.fill(); };
  // A line wider than `most` (px of 640) stands on two rows, best broken after a full stop or a comma (Arnaud, 26 Dec: "some tips could be on 2 lines").
  const halves = (g, say, most = 175) => { if (g.measureText(say).width <= most) return [say]; const W = say.split(' '); let best = null; for (let i = 1; i < W.length; i++) { const two = [W.slice(0, i).join(' '), W.slice(i).join(' ')], cost = Math.max(...two.map(t => g.measureText(t).width)) - (/[.?!]$/.test(two[0]) ? 45 : /,$/.test(two[0]) ? 30 : 0); if (!best || cost < best.cost) best = {two, cost}; } return best ? best.two : [say]; };
  // Above it: the key or button, then what to do. pen: {g, W, HIGH} of view/hud.js. prices: where price signs stand, the words keep off them.
  let lift = null, last = null; // how far the words are pushed up by a price
  function draw({g, W, HIGH}, project, prices = []) {
    if (words < .02 || !now) { lift = null; return; } if (now !== last) { last = now; lift = null; } const a = project(base.x, base.y + 1.25, base.z), size = 13, gap = 5, step = 16; g.save(); g.globalAlpha = words; g.font = `800 ${size}px "Nunito Sans", system-ui, sans-serif`; g.textAlign = 'left'; g.lineJoin = 'round';
    const by = document.documentElement.dataset.controls || 'keys', lines = halves(g, now.say), signs = by === 'pad' ? now.padKeys || [] : by === 'keys' ? (now.keys || []).map(k => keyName(k)) : [], widths = signs.map(s => Math.max(17, g.measureText(s).width + 8)), all = widths.reduce((n, w) => n + w + 3, 0) + (signs.length ? gap : 0), wide = lines.map((l, i) => g.measureText(l).width + (i ? 0 : all)), w = Math.max(...wide), more = (lines.length - 1) * step;
    let x = clamp(a[0] - w / 2, 12, W - w - 12), y = clamp(a[1], 58 + more, HIGH - 60) - more; if (a[1] < 58 + more) { const b = project(base.x + 1, base.y + .1, base.z); x = clamp(b[0], 12, W - w - 12); y = Math.max(lines.length > 1 ? 56 : 46, b[1] - more / 2); } // no room above it: the words stand beside it
    let up = 0; for (const [l, t, r, b] of prices) if (x < r + 4 && x + w > l - 4 && y - 13 < b && y + more + 5 > t) up = Math.max(up, y + more + 7 - t); if (y - up < 46) up = Math.max(0, y - 46); lift = lift === null ? up : lift + (up - lift) * .2; g.globalAlpha = words * (1 - clamp((up - lift) / 8, 0, 1)); y = Math.max(Math.min(y, 46), y - lift); if (y < 60) x = Math.min(x, W - w - 100); // a price is there: the words stand above it; up there they keep off the hearts
    lines.forEach((line, n) => { let X = x + (w - wide[n]) / 2; const Y = y + n * step; if (!n) { signs.forEach((s, i) => { key(g, X, Y, widths[i], 17); g.fillStyle = '#14363a'; g.textAlign = 'center'; g.fillText(s, X + widths[i] / 2, Y); g.textAlign = 'left'; X += widths[i] + 3; }); if (signs.length) X += gap; }
      g.lineWidth = 3.6; g.strokeStyle = 'rgba(12,24,34,.9)'; g.strokeText(line, X, Y); g.fillStyle = '#fff8e0'; g.fillText(line, X, Y); }); g.restore();
  }
  return {update, draw, f, get pos() { return pos; }, get clip() { return clip; }};
}
