// The floating elf: flies to what a tip is about, points at it, and says one line above itself. elf.js joins it to the level.
// createFigure({T, f, M, scene}) -> {update(dt, tip), draw(pen, project, prices)}.  f = flat(figure) of guide-a.glb, M = motion.js, tip = an entry of tips.js or boss-hints.js
const S = .05, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), REACH = 6.2, SIDE = 2.1, ABOVE = 2.1, BIG = 1.25; // metres: how far ahead of Sella it flies, how far beside and above the thing it hangs
export function createFigure({T, f, M, scene}) {
  const V3 = (...a) => new T.Vector3(...a), rest = {}, shine = M.makeLight(T), tipAt = V3(), bodyAt = V3(), to = V3(), pos = V3(), goal = V3(), from = V3(), q = V3(); for (const j of f.joints) rest[j.name] = {at: [...j.at]}; scene.add(f.root, shine.group);
  let clip = 'gone', t = 0, now = null, yaw = -.87, lean = 0, way = null, k = 0, total = 0, words = 0, dir = 1, turned = true; f.root.visible = false;
  const start = c => { if (clip !== c) { clip = c; t = 0; } }, C = M.clips, near = new Set();
  function place(tip) { // where it should hang for this tip
    if (tip.at() == null) return true; // its thing has just gone (a dead monster): stay
    const x = tip.at() * S, s = p.x * S, high = tip.high ?? 1.3; to.set(x, high, tip.high > 2 ? -1.4 : -1.2); const d = tip.side ? -tip.side : Math.abs(x - s) > 1.2 ? Math.sign(x - s) : dir; dir = d;
    const by = tip.beside ?? SIDE, ahead = clamp(x - d * by, s - REACH, s + REACH); goal.set(ahead, Math.max(3.1, high + (tip.up ?? ABOVE)), tip.boss ? 1.8 : .3); return Math.abs(x - d * by - s) <= REACH;
  }
  function update(dt, tip) {
    t += dt; total += dt; const idle0 = clip === 'idle';
    if (tip !== now) { if (now && (now.boss ? now.done() : now.over?.()) && f.root.visible) start('happy'); now = tip; }
    if (clip === 'happy') { if (t >= C.happy.time || t > .45 && Math.abs(pos.x - p.x * S) > 3.2) start('idle'); } // you run on: it follows at once
    else if (clip === 'come') { if (t >= C.come.time) start('idle'); }
    else if (!tip) { if (clip !== 'gone') { if (clip !== 'go') start('go'); else if (t >= C.go.time) { start('gone'); f.root.visible = false; } } }
    else {
      const here = place(tip);
      if (Math.abs(pos.x - p.x * S) > 30) clip = 'gone'; // she went through a portal: it comes out of her lamp again instead of flying after her
      if (clip === 'gone' || clip === 'go') { pos.set(p.x * S - dir * .4, 3.5, .3); f.root.visible = true; start('come'); way = null; }
      else {
        const far = pos.distanceTo(goal);
        if (!way && far > (here ? .35 : 1.6)) { way = {from: pos.clone(), time: 0, all: M.flight.time(far) * (Math.abs(pos.x - p.x * S) > 5 ? .7 : 1), d: far}; start('fly'); }
        if (way) { way.time += dt; way.d = way.from.distanceTo(goal); const u = Math.min(1, way.time / way.all), w = M.flight.at(way.d, u); pos.lerpVectors(way.from, goal, clamp(w.k, 0, 1)); pos.y += w.up; lean = w.lean || 0; way.run = Math.sin(Math.PI * u); if (u >= 1) { way = null; lean = 0; start('idle'); } }
        else if (here) pos.lerp(goal, 1 - Math.exp(-dt * 3)); if (!way) { if (clip === 'idle' && turned) start(tip.warn ? 'warn' : 'point'); if (clip === 'point' && t >= C.point.time) start('point-loop'); }
      }
    }
    if (!f.root.visible) { k = 0; words = 0; shine.update({clip: 'idle', t: total, k: 0, tip: tipAt, to, body: bodyAt}); return; }
    const pointing = clip === 'point' || clip === 'point-loop'; k += ((pointing || clip === 'warn' ? 1 : 0) - k) * (1 - Math.exp(-dt * 7)); words += ((tip && clip !== 'happy' && clip !== 'come' && clip !== 'go' ? 1 : 0) - words) * (1 - Math.exp(-dt * 9));
    const right = dir > 0, base = right ? -.87 : -Math.PI + .87, run = way?.run || 0, want = base + (right ? .45 : -.45) * run; yaw += (want - yaw) * (1 - Math.exp(-dt * 8)); turned = Math.abs(want - yaw) < .1; // it always turns past the player, never shows its back
    f.root.scale.setScalar(BIG); f.root.position.copy(pos); f.root.rotation.set(0, yaw, lean); for (const j of f.joints) { const b = f.J[j.name]; b.position.set(...j.at); b.rotation.set(0, 0, 0); b.scale.setScalar(1); }
    const here = Math.abs(to.x - pos.x) < REACH + 1, down = here ? Math.atan2(pos.y - to.y, Math.max(.3, Math.abs(to.x - pos.x))) : .1, c = C[clip] || C.idle, time = c.loop ? t % c.time : Math.min(t, c.time);
    M.pose(f.J, C[clip] ? clip : 'idle', time, {rest, seed: 1, down, speed: Math.max(.2, run)}); f.root.updateMatrixWorld(true); f.J.tip.getWorldPosition(tipAt); f.J.body.getWorldPosition(bodyAt); if (!here) { q.set(tipAt.x + dir * 3, tipAt.y - .3, tipAt.z); } shine.update({clip, t: total, k, tip: tipAt, to: here ? to : q, body: bodyAt});
  }
  const key = (g, x, y, s, high) => { g.beginPath(); g.roundRect(x, y - high * .78, s, high, high * .2); g.fillStyle = '#f6efdb'; g.fill(); };
  // A line wider than `most` (px of 640) stands on two rows, best broken after a full stop or a comma (Arnaud, 26 Dec: "some tips could be on 2 lines").
  const halves = (g, say, most = 175) => { if (g.measureText(say).width <= most) return [say]; const W = say.split(' '); let best = null; for (let i = 1; i < W.length; i++) { const two = [W.slice(0, i).join(' '), W.slice(i).join(' ')], cost = Math.max(...two.map(t => g.measureText(t).width)) - (/[.?!]$/.test(two[0]) ? 45 : /,$/.test(two[0]) ? 30 : 0); if (!best || cost < best.cost) best = {two, cost}; } return best ? best.two : [say]; };
  // Above it: the key or button, then what to do. pen: {g, W, HIGH} of view/hud.js. prices: where price signs stand, the words keep off them.
  let lift = null, last = null; // how far the words are pushed up by a price
  function draw({g, W, HIGH}, project, prices = []) {
    if (words < .02 || !now) { lift = null; return; } if (now !== last) { last = now; lift = null; } const a = project(pos.x, pos.y + 1.25, pos.z), size = 13, gap = 5, step = 16; g.save(); g.globalAlpha = words; g.font = `800 ${size}px "Nunito Sans", system-ui, sans-serif`; g.textAlign = 'left'; g.lineJoin = 'round';
    const by = document.documentElement.dataset.controls || 'keys', lines = halves(g, now.say), signs = by === 'pad' ? now.padKeys || [] : by === 'keys' ? (now.keys || []).map(keyName) : [], widths = signs.map(s => Math.max(17, g.measureText(s).width + 8)), all = widths.reduce((n, w) => n + w + 3, 0) + (signs.length ? gap : 0), wide = lines.map((l, i) => g.measureText(l).width + (i ? 0 : all)), w = Math.max(...wide), more = (lines.length - 1) * step;
    let x = clamp(a[0] - w / 2, 12, W - w - 12), y = clamp(a[1], 58 + more, HIGH - 60) - more; if (a[1] < 58 + more) { const b = project(pos.x + 1, pos.y + .1, pos.z); x = clamp(b[0], 12, W - w - 12); y = Math.max(lines.length > 1 ? 56 : 46, b[1] - more / 2); } // no room above it: the words stand beside it
    let up = 0; for (const [l, t, r, b] of prices) if (x < r + 4 && x + w > l - 4 && y - 13 < b && y + more + 5 > t) up = Math.max(up, y + more + 7 - t); if (y - up < 46) up = Math.max(0, y - 46); lift = lift === null ? up : lift + (up - lift) * .2; g.globalAlpha = words * (1 - clamp((up - lift) / 8, 0, 1)); y = Math.max(Math.min(y, 46), y - lift); if (y < 60) x = Math.min(x, W - w - 100); // a price is there: the words stand above it; up there they keep off the hearts
    lines.forEach((line, n) => { let X = x + (w - wide[n]) / 2; const Y = y + n * step; if (!n) { signs.forEach((s, i) => { key(g, X, Y, widths[i], 17); g.fillStyle = '#14363a'; g.textAlign = 'center'; g.fillText(s, X + widths[i] / 2, Y); g.textAlign = 'left'; X += widths[i] + 3; }); if (signs.length) X += gap; }
      g.lineWidth = 3.6; g.strokeStyle = 'rgba(12,24,34,.9)'; g.strokeText(line, X, Y); g.fillStyle = '#fff8e0'; g.fillText(line, X, Y); }); g.restore();
  }
  return {update, draw, f, get pos() { return pos; }, get clip() { return clip; }};
}
