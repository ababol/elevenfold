// The tape: which moment of the recorded game belongs to which place of the page, and how the real rules get there, forwards and backwards.
const EVERY = 60; // rule steps between two memories of the world (half a second)
export function createPlayer(tape, {jumped}) {
  const list = tape.order.map(id => ({id, ...tape.chapters[id]})); let at0 = 0; for (const c of list) { c.from = at0; at0 += c.steps; c.memory = []; }
  const total = at0; let c = null, step = 0, k = 0, mine = null, over = null, owed = 0;
  const chapterAt = s => list.find(q => s < q.from + q.steps) || list.at(-1);
  const keysFrom = s => { let i = 0; while (i < c.keys.length && c.keys[i][0] < s) i++; return i; };
  function remember() { const i = step / EVERY; if (Number.isInteger(i) && !c.memory[i]) c.memory[i] = TAPE.save(); }
  function restore(to) { // the closest thing we know before `to`: a memory, or a packed picture of the world
    const i = Math.floor(to / EVERY); let m = i; while (m >= 0 && !c.memory[m]) m--; const p = c.at.findLast(q => q[0] <= to);
    if (m >= 0 && m * EVERY >= p[0]) { TAPE.back(c.memory[m]); step = m * EVERY; } else { TAPE.unpack(p[1]); step = p[0]; }
    k = keysFrom(step);
  }
  function forward(to) { while (step < to) { remember(); while (k < c.keys.length && c.keys[k][0] === step) TAPE.act(c.keys[k++][1]); TAPE.tick(); step++; } }
  return {
    /** under a cloud: the next step on a long way to a moment, small enough for one picture: first the packed world before it, then half a second at a time */
    nearly(to) { to = Math.max(0, Math.min(total - 1, Math.round(to))); const q = chapterAt(to), want = to - q.from, at = c === q ? step : -1, s = q.at.findLast(k => k[0] <= want)[0]; return at >= 0 && at <= want && at >= s ? Math.min(to, q.from + at + 72) : q.from + s; },
    total, list, get chapter() { return c; }, get step() { return c ? c.from + step : 0; },
    /** goes to a moment, counted in steps from the start of the tape. most: how many steps this picture may take. Answers where it is now */
    seek(to, most = 72) {
      to = Math.max(0, Math.min(total - 1, Math.round(to))); const q = chapterAt(to), want = to - q.from;
      if (mine) { TAPE.back(mine.world); ({c, step, k} = mine); mine = null; jumped('back'); }
      if (over) { if (over.end && to >= total - 3 || !over.end && Math.abs(to - c.from - over.step) < 3) return c.from + over.step; jumped('far'); TAPE.back(over.world); step = over.step; over = null; jumped('there'); }
      if (q !== c) { if (c) jumped('chapter'); c = q; restore(want); if (want - step > 330) step = step; forward(want); jumped('there'); }
      else if (want < step) { const far = step - want > 400; if (far) jumped('far'); restore(want); forward(want); if (far) jumped('there'); }
      else if (want - step > 420) { const p = c.at.findLast(q => q[0] <= want); if (p[0] > step) { jumped('far'); restore(want); forward(want); jumped('there'); } else forward(Math.min(want, step + most)); }
      else forward(Math.min(want, step + most));
      return c.from + step;
    },
    /** the end of the tape: the game simply goes on, nobody touches a key */
    goOn(dt) { if (!over) { over = {world: TAPE.save(), step, end: c.from + step >= total - 3}; owed = 0; held.clear(); } owed = Math.min(owed + dt, .1); while (owed >= STEP) { TAPE.tick(); owed -= STEP; } },
    /** the visitor plays on from here */
    take() { mine = {world: TAPE.save(), c, step, k}; this.before = {x: p.x, y: p.y, day: clock.day, after: !!over}; held.clear(); }, get taken() { return !!mine; },
  };
}
