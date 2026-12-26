// The goal on the pause screen: one sentence, and the road to the castle with a wall for every garden.
//   const goal = createGoal(document.getElementById('menu'));   once, after createMenu(...)
//   goal.show({say, walls, of, boss});                          each time before menu.open('pause')
// say: the sentence (goalLine() of tips.js), walls: how many stand, of: how many there are (LINES.length),
// boss: 'asleep', 'awake' or 'beaten'
const WALL = 'M-12 12V-9h6v5h3v-5h6v5h3v-5h6V12z', CUTS = 'M-10.500 1H10.500M0-2.500V1M-5 1V10.500M5 1V10.500';
const GUARDIAN = 'M-14 12V-3H14V12M-14-3l3-6 3 6M8-3l3-6 3 6M-5.500 12V6.500a5.500 5.500 0 0 1 11 0V12M-5-3c-1.500-6.500 1.500-9.500 5-9.500S6.500-9.500 5-3';
const CASTLE = 'M-18 0H18L11 8 6 8.500 0 18-6 8.500-11 8zM-13 0v-8h7v8M6 0v-8h7v8M-6 0V-15h12V0M-13-8l3.500-6 3.500 6M6-8l3.500-6 3.500 6M-6-15 0-25l6 10';
const FLOOR = 61;
export function createGoal(menu) {
  const box = document.createElement('section'); box.className = 'goal'; box.setAttribute('aria-label', 'Your goal');
  menu.querySelector('.view[data-view=main]').prepend(box);
  return {
    box,
    show({say, walls, of, boss = 'asleep'}) {
      const gap = 66, wide = gap * (of + 1), at = i => 28 + i * gap, now = walls < of ? walls : boss === 'beaten' ? of + 1 : of; // now: the mark that comes next
      const mark = (i, d, extra = '') => `<g class="mark ${i < now ? 'done' : i === now ? 'next' : ''}" style="animation-delay:${(0.25 + i * 0.09).toFixed(2)}s" transform="translate(${at(i)} ${i > of ? 34 : 42})">${i === now ? `<circle class="ring" cy="${i > of ? -3 : 0}" r="${i > of ? 30 : 23}"/>` : ''}<path d="${d}"/>${extra}</g>`;
      const marks = Array.from({length: of}, (_, i) => mark(i, WALL, i < now ? `<path class="cut" d="${CUTS}"/>` : '')).join('') + mark(of, GUARDIAN) + mark(of + 1, CASTLE);
      const said = boss === 'asleep' && walls < of ? `${walls} of ${of} gardens` : '';
      box.innerHTML = `<p class="over" style="margin:0"><i></i>Your goal<i></i></p><h2></h2>
        <svg class="road" viewBox="0 0 ${wide + 56} 68" role="img" aria-label="${walls} of ${of} walls stand, then the guardian, then the castle"><line class="way" x1="${at(0)}" x2="${at(of + 1)}" y1="${FLOOR}" y2="${FLOOR}"/>${now > 0 ? `<line class="been" x1="${at(0)}" x2="${at(now)}" y1="${FLOOR}" y2="${FLOOR}"/>` : ''}${marks}</svg>
        <p class="count"${said ? '' : ' hidden'}>${said}</p>`;
      box.querySelector('h2').textContent = say;
    },
  };
}
