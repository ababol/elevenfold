// How far you are, on the pause screen of every floor (Arnaud, 2026-12-28: "i should still see the level progress no?"): one sentence that says what to do now, and the road with a mark for every wall, the boss and the way on.
//   const goal = createGoal(document.getElementById('menu'));   once, after createMenu(...)
//   goal.show({say, walls, of, boss, where, day, ground});      each time before menu.open('pause')
// say: the sentence (goalLine() of level 1's tips.js, goalText() of rules/game.js on the others), walls: how many stand, of: how many there are (LINES.length); empty: only the road,
// boss: 'asleep', 'awake' or 'beaten', where: the floor's name, ground: true on the ground floor, which has a guardian of stone and the castle at the end of its road
const WALL = 'M-12 12V-9h6v5h3v-5h6v5h3v-5h6V12z', CUTS = 'M-10.500 1H10.500M0-2.500V1M-5 1V10.500M5 1V10.500';
const GUARDIAN = 'M-14 12V-3H14V12M-14-3l3-6 3 6M8-3l3-6 3 6M-5.500 12V6.500a5.500 5.500 0 0 1 11 0V12M-5-3c-1.500-6.500 1.500-9.500 5-9.500S6.500-9.500 5-3';
const CASTLE = 'M-18 0H18L11 8 6 8.500 0 18-6 8.500-11 8zM-13 0v-8h7v8M6 0v-8h7v8M-6 0V-15h12V0M-13-8l3.500-6 3.500 6M6-8l3.500-6 3.500 6M-6-15 0-25l6 10';
const CROWN = 'M-15 12H15M-15 6-18-9-8.500-2 0-14 8.500-2 18-9 15 6z', DOOR = 'M-13 12V-4a13 13 0 0 1 26 0V12zM-7 12V7h4.500V2.500H2V-2H7V12'; // the other floors: the boss, and the way up to the next one
const FLOOR = 61;
export function createGoal(menu) {
  const box = document.createElement('section'); box.className = 'goal'; box.setAttribute('aria-label', 'Your goal');
  menu.querySelector('.view[data-view=main]').prepend(box);
  return {
    box,
    show({say, walls, of, boss = 'asleep', where = '', day = 1, ground = false}) {
      const gap = 66, wide = gap * (of + 1), at = i => 28 + i * gap, now = walls < of ? walls : boss === 'beaten' ? of + 1 : of; // now: the mark that comes next
      const mark = (i, d, extra = '') => `<g class="mark ${i < now ? 'done' : i === now ? 'next' : ''}" style="animation-delay:${(0.25 + i * 0.09).toFixed(2)}s" transform="translate(${at(i)} ${ground && i > of ? 34 : 42})">${i === now ? `<circle class="ring" cy="${ground && i > of ? -3 : 0}" r="${ground && i > of ? 30 : 23}"/>` : ''}<path d="${d}"/>${extra}</g>`;
      const marks = Array.from({length: of}, (_, i) => mark(i, WALL, i < now ? `<path class="cut" d="${CUTS}"/>` : '')).join('') + mark(of, ground ? GUARDIAN : CROWN) + mark(of + 1, ground ? CASTLE : DOOR);
      const said = [where, `day ${day}`, `${walls} of ${of} walls`, boss === 'beaten' ? 'boss beaten' : ''].filter(Boolean).join(', ');
      box.innerHTML = `${say ? '<p class="over" style="margin:0"><i></i>Your goal<i></i></p><h2></h2>' : ''}
        <svg class="road" viewBox="0 0 ${wide + 56} 68" role="img" aria-label="${walls} of ${of} walls stand, then the ${ground ? 'guardian, then the castle' : 'boss, then the way to the next floor'}"><line class="way" x1="${at(0)}" x2="${at(of + 1)}" y1="${FLOOR}" y2="${FLOOR}"/>${now > 0 ? `<line class="been" x1="${at(0)}" x2="${at(now)}" y1="${FLOOR}" y2="${FLOOR}"/>` : ''}${marks}</svg>
        <p class="count"></p>`;
      if (say) box.querySelector('h2').textContent = say; box.querySelector('.count').textContent = said;
    },
  };
}
