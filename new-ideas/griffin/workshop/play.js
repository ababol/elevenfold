// A clever player for the films, and the scenes. Every film is the REAL fight: the rules of levels/10/rules/second.js and third.js run, this player answers. Read only: the same file is used for every job.
// A scene of your own can be added in show/scenes.js (see runs/COMMON.md); clever(dt) plays there too.
const HAND = {last: -9, t: 0, i: 0, seen: '', wait: 0, slow: 0.22, god: true, tap: 0};
function clever(dt) {
  const b = boss, H = HAND; H.t += dt; if (H.god) p.hp = K.maxHp; if (b.mode !== H.seen) { H.seen = b.mode; H.wait = H.slow; } H.wait -= dt; if (H.wait > 0 || H.i++ % 4) return;
  let want = ''; const key = c => { if (!held.has(c)) { press(c); held.add(c); } }; if (p.ground) held.delete('KeyW');
  const go = (x, near = 7) => { if (Math.abs(x - p.x) > near) want = x > p.x ? 'KeyD' : 'KeyA'; }, fire = (...k) => { if (H.t - H.last < 0.32 || !p.arrows || p.aim) return; H.last = H.t; press(k[0]); if (k[1]) { held.add(k[0]); press(k[1]); held.delete(k[0]); } };
  const third = b.phase === 3, z = third ? thirdZones() : secondZones(), kind = third ? THIRD.kind : SECOND.kind, d = Math.sign(b.x - p.x) || 1, side = d > 0 ? 'ArrowRight' : 'ArrowLeft';
  const inz = z.find(q => Math.abs(p.x - q.x) < q.w + 10), lost = arrows.filter(a => a.mode === 'stuck' && Math.abs(a.x - p.x) < 300 && !z.some(q => Math.abs(a.x - q.x) < q.w)).sort((a, c) => Math.abs(a.x - p.x) - Math.abs(c.x - p.x))[0];
  const T2 = {H, go, key, fire, z, d, side, inz, lost};
  if (third) PLAY3[kind](T2); else PLAY2[kind](T2);
  for (const c of ['KeyA', 'KeyD']) if (c !== want) held.delete(c); if (want) { p.tapKey = ''; key(want); } // tapKey: two quick steps are no dodge
}
const collect = q => { if (p.arrows < 4 && q.lost) { q.go(q.lost.x); return true; } return false; };
const PLAY2 = {
  plane(q) {
    const b = boss; if (b.mode === 's-pass') { const far = (p.x - b.x) * b.face; if (far > 0 && far < 100 && p.ground) q.key('KeyW'); return; }
    if (b.mode === 's-stuck') { const at = target2(); if (p.y > at.y - 4 && Math.abs(p.x - at.x) < 60 && p.ground) q.key('KeyW'); q.go(at.x, 9); if (p.ground && p.y < GROUND_Y - 30 && Math.abs(p.x - at.x) < 14) q.fire('ArrowDown'); return; }
    if (q.inz && b.mode !== 's-passWarn') return q.go(p.x + (p.x >= q.inz.x ? 60 : -60)); if (b.mode !== 's-aim') collect(q);
  },
  page(q) {
    const b = boss; if (!q.z.length) return collect(q); q.go(b.page.hole, 14); if (b.mode === 's-race' && Math.abs(p.x - b.page.hole) < 22 && Math.abs(b.x - p.x) < 150 && b.shoved <= 0.1) q.fire(q.side);
  },
  puppet(q) { // one ribbon in a pause, so that the film shows the swing on two ribbons and on the last one (the rules allow two)
    const b = boss, H = q.H; if (H.pause !== b.swings) { H.pause = b.swings; H.had = b.hits; } if (q.inz) return q.go(b.mid + (p.x > b.mid ? 185 : -185)); const t = target2(), near = b.mid + (p.x > b.mid ? 172 : -172); // near: right beside the red zone, so that the whole swing stays in the picture
    if (t && b.mode === 's-hang') { if (b.hits > H.had || arrows.some(a => a.mode === 'fly')) return q.go(near, 14); const dx = t.x - p.x; if (Math.abs(dx) < 60) { if (Math.abs(dx) > 7) q.go(t.x); else q.fire('ArrowUp'); } else if (Math.abs(dx) > 150) q.fire('ArrowUp', dx > 0 ? 'ArrowRight' : 'ArrowLeft'); return; } if (!collect(q)) q.go(near, 14);
  },
  tower(q) {
    const b = boss; if (q.inz) return q.go(b.mode === 's-sit' ? q.inz.x + (p.x >= q.inz.x ? 50 : -50) : p.x + (p.x >= q.inz.x ? 60 : -60)); if (p.arrows < 2 && collect(q)) return;
    if (target2() && b.mode !== 's-hop') { if (Math.abs(b.x - p.x) < 70) q.go(p.x - q.d * 40); else q.fire(q.side); } else collect(q);
  },
};
const PLAY3 = {
  lamps(q) { // stand under a lamp, step out of the red, shoot that lamp
    const b = boss, t = target3(), left = b.lamps.filter(l => !l.out).sort((x, y) => Math.abs(x.x - p.x) - Math.abs(y.x - p.x))[0]; if (!left) return;
    if (b.mode === 't-warn' && b.t < 0.55 || b.mode === 't-leap') return q.go(b.aim + (p.x >= b.aim ? 1 : -1) * 125); if (t) { const dx = t.x - p.x, s = Math.sign(dx) || 1; if (Math.abs(dx) < 28) q.fire('ArrowUp'); else if (Math.abs(Math.abs(dx) - 124) > 12) q.go(t.x - s * 124); else q.fire('ArrowUp', s > 0 ? 'ArrowRight' : 'ArrowLeft'); return; }
    if (p.arrows < 3 && collect(q)) return; q.go(left.x, 12);
  },
  thread(q) {
    const b = boss; if (b.mode === 't-warn' && b.t < 0.55 || b.mode === 't-leap') return q.go(b.aim + (p.x >= b.aim ? 1 : -1) * 80); const t = target3();
    if (t && b.mode === 't-land') { const s = Math.sign(t.x - p.x) || 1, far = Math.abs(t.x - p.x); if (far < 26) q.go(p.x + (p.x >= t.x ? 50 : -50)); else if (far > 150) q.go(t.x); else q.fire(s > 0 ? 'ArrowRight' : 'ArrowLeft'); return; } collect(q);
  },
};
const fight = (part, kind, seconds, more = {}) => ({seconds, jump: 'boss' + part, start() { (part === 2 ? SECOND : THIRD).kind = kind; units.length = 0; mobs = []; p.x = boss.x - 250; cam = p.x - VIEW.w / 2; boss.t = 0.05; Object.assign(HAND, {last: -9, t: 0, i: 0, seen: '', wait: 0}); more.start?.(); }, step(u, dt) { mobs = []; clever(dt); }, until: () => boss.phase !== part || boss.mode === 'fallen' && boss.t < 0, ...more.scene});
var SCENES = {plane: fight(2, 'plane', 32), page: fight(2, 'page', 32), puppet: fight(2, 'puppet', 32), tower: fight(2, 'tower', 34), lamps: fight(3, 'lamps', 32), thread: fight(3, 'thread', 32)}; // the whole part, from its beginning to its last hit
