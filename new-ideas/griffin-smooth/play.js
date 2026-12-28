// The two scenes to look at. They run the REAL rules, Sella stands still and cannot die. Read only.
// into: the end of the turning of the hall, then the griffin gets on its first stack. 1 s = the change from mode 'turnHall' to 's-stack'.
// out: the last book is shot away, it falls, the shower of books, then the lamps go out until it stands behind the silk. 0.50 s = it lands (mode 's-last'), 1.90 s = the change to mode 'lampsOut', 6.40 s = the change to 'idle'.
const still = more => ({jump: 'boss2', step() { mobs = []; p.hp = K.maxHp; }, ...more}), place = d => { mobs = []; units.length = 0; p.x = boss.x - 170 * d; cam = p.x - VIEW.w / 2 + 120 * d; };
const lastBook = d => { place(d); startTower(); Object.assign(boss, {round: 2, hits: LEVEL.hits[1] - 1}); stackBooks(); Object.assign(boss, {books: 0, beats: 2, face: -d, jolt: 0.4}); boss.gone2.push({x: boss.x, y: GROUND_Y - 16, d, t: 0}); goTower('topple', 0.5); };
var SCENES = {
  into: still({seconds: 4, start() { place(1); boss.t = 1; }}),
  out: still({seconds: 8, start() { lastBook(1); }}),
  outleft: still({seconds: 8, start() { lastBook(-1); }}), // the same from the other side
};
