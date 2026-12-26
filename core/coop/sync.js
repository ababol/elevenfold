// Keeps the worlds of two computers the same while only keys travel. Knows nothing of WebRTC: play.js hands it a way to send, and what came in. tests/coop.js runs two of these against each other.
// Your own keys count at once. The friend's arrive a little later: until then their keys are taken as unchanged. When one turns out to have changed, the world goes back to that moment and is played again, all within one picture.
const createSync = ({me, send, drift = () => {}}) => {
  const LATER = 2, EVERY = 6, MOST = 54, CHECK = 120; // ticks: own keys count this much later, so that fewer moments are played twice; how often the world is saved; how far ahead of the friend's last word it goes; how often both worlds are compared
  let tick = 0, age = 0, got = -1, said = -1, acked = -1, owed = 0, back = Infinity, saves = [], keys = [new Map(), new Map()], known = [], late = [], marks = new Map(), theirs = null, ahead = 0, heard = null, trip_ = 0, echo = null, again = 0, waits = 0;
  const you = 1 - me, clock = () => performance.now();
  function begin(at = 0, epoch = age) { tick = at; age = epoch; got = said = acked = at - 1; got = at + LATER - 1; owed = 0; back = Infinity; saves = []; keys = [new Map(), new Map()]; known = []; late = []; marks = new Map(); theirs = null; ahead = 0; heard = null; two.show(); }
  /** a key of the one who sits here */
  function input(e) { const t = Math.max(tick + LATER, said + 1), l = keys[me].get(t); if (l) l.push(e); else keys[me].set(t, [e]); }
  function one(first, old) {
    if (tick % EVERY === 0 && !saves.some(s => s.tick === tick)) { two.stow(); saves.push({tick, w: world.save()}); if (tick % CHECK === 0) { marks.set(tick, world.mark()); marks.delete(tick - 8 * CHECK); } }
    const told = two.tick(STEP, [keys[0].get(tick), keys[1].get(tick)]);
    for (const e of told) {
      if (e.late) late.push({tick, run: e.run});
      else { const i = first ? -1 : old.findIndex(o => o.k === e.k && Math.abs(o.tick - tick) < 16 && Math.abs(o.x - e.x) < 70); if (i < 0) e.run(); else old.splice(i, 1); }
      known.push({k: e.k, x: e.x, tick});
    }
    tick++;
  }
  /** back to the start of a tick, then forward again with the keys as we know them now */
  function replay(from) {
    const to = tick, s = saves.filter(s => s.tick <= from).at(-1); if (!s) return; world.back(s.w); two.show(); tick = s.tick; saves = saves.filter(o => o.tick <= s.tick); const old = known.filter(k => k.tick >= tick); known = known.filter(k => k.tick < tick); late = late.filter(k => k.tick < tick);
    again += to - tick; while (tick < to) one(false, old);
  }
  function receive(m) {
    if (m.e !== age) return; const t = clock(); if (m.u < got) return; const had = got; got = m.u; acked = Math.max(acked, m.a); echo = [m.s, t]; if (m.c) { const r = t - m.c; trip_ = trip_ ? trip_ + (r - trip_) * 0.1 : r; }
    for (const [k, l] of m.k) if (k > had) { keys[you].set(k, l); if (k < tick) back = Math.min(back, k); } heard = {t: m.t, at: t, wait: !!m.w}; if (m.m) theirs = m.m;
  }
  function talk() { said = Math.max(said, tick + LATER - 1); const k = []; for (const [t, l] of keys[me]) if (t > acked) k.push([t, l]); const m = {e: age, t: tick, u: said, a: got, k, s: clock()}; if (echo) m.c = echo[0] + (clock() - echo[1]); const sure = [...marks.keys()].filter(t => t <= got && t <= tick).at(-1); if (sure !== undefined) m.m = [sure, marks.get(sure)]; send(m); }
  /** plays what is due. dt: seconds since the last call. Returns how many new ticks there were */
  function frame(dt, stop = false) {
    if (back < tick) replay(back); back = Infinity;
    for (const l of late.filter(l => l.tick <= got)) l.run(); late = late.filter(l => l.tick > got);
    if (theirs && theirs[0] <= got && marks.has(theirs[0])) { const [t, h] = theirs; theirs = null; if (marks.get(t) !== h) drift(t); }
    const keep = saves.filter(s => s.tick <= got + 1).at(-1)?.tick ?? 0; saves = saves.filter(s => s.tick >= keep); known = known.filter(k => k.tick > got - 24); for (const [i, until] of [[you, keep], [me, Math.min(keep, acked)]]) for (const t of keys[i].keys()) if (t < until) keys[i].delete(t);
    if (stop) { owed = ahead = 0; heard = null; return 0; }
    if (heard) { const there = heard.t + (clock() - heard.at + trip_ / 2) / 1000 / STEP; ahead += (tick - there - ahead) * 0.08; } const pace = 1 - clamp(ahead / 90, -0.35, 0.35); owed = Math.min(owed + dt * pace, 0.25);
    let n = 0; while (owed >= STEP) { if (tick - got > MOST) { owed = 0; waits++; break; } owed -= STEP; one(true); n++; }
    return n;
  }
  /** the world at the last moment that is certain, to send to the friend. Play goes on from there, on both sides */
  function whole() { const s = saves.filter(s => s.tick <= got + 1).at(-1); if (s) { world.back(s.w); two.show(); tick = s.tick; } two.stow(); return {at: tick, world: world.pack()}; }
  return {begin, input, receive, talk, frame, whole, get tick() { return tick; }, get age() { return age; }, get saves() { return saves; }, get got() { return got; }, get facts() { return {tick, got, ahead, trip: trip_, again, waits, saves: saves.length, known: known.length}; }};
};
