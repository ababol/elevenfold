// A phone held sideways: Safari's bars take a quarter of the height, and the picture (#stage, 100lvh) goes on behind the lower edge of what one sees. So the picture is moved up by a part of what is hidden, and where all of it has to be seen it is drawn from farther away.
// Nothing gets a new size when the bars come and go: only these numbers glide.
const coarse = matchMedia('(pointer: coarse)').matches, stage = document.querySelector('#stage');
// The last pictures: what one wants to see (the giant's head, Sella and Anselm) stands this far right of the middle, in heights of the window. If the buttons reach that far, the picture moves to the right: window.LOWX, in halves of the width.
const ROOM = .15;
export const low = {hidden: 0, h: 0, x: 0, part: .5, /** how much farther away all of it fits into what one sees */ get zoom() { return low.h ? low.h / Math.max(1, low.h - low.hidden) : 1; },
  /** what is really hidden, in points */ get now() { return coarse && innerWidth > innerHeight && innerHeight < 520 ? Math.max(0, stage.clientHeight - innerHeight) : 0; },
  /** width to height of the whole picture; upright and on computers of the window, as ever */ get aspect() { return low.now || low.hidden ? innerWidth / stage.clientHeight : innerWidth / innerHeight; },
  /** before each picture. part: which part of what is hidden the picture moves up by. window.LOW: the same for the lens, in halves of the picture (view/view.js, opening.js) */
  tick(dt, part, jump, words) { const k = jump || !low.h ? 1 : 1 - Math.exp(-dt * 9); low.h = stage.clientHeight; low.hidden += (low.now - low.hidden) * k; if (low.hidden < .3) low.hidden = low.now ? low.hidden : 0; low.part += (part - low.part) * (jump ? 1 : 1 - Math.exp(-dt * 5)); window.LOW = low.h ? 2 * low.part * low.hidden / low.h : 0;
    let to = 0; if (words && coarse && innerWidth > innerHeight && innerHeight < 520) { const b = words.getBoundingClientRect(), right = b.right && Math.max(b.right, words.parentNode.firstElementChild.getBoundingClientRect().left + 404); /* an iPhone has one button only: the headline above still needs the room of three */ if (right > 0) to = Math.min(.3, Math.max(0, (right + 14 - innerWidth / 2 - ROOM * innerHeight) / innerWidth * 2)); } low.x += (to - low.x) * (1 - Math.exp(-dt * 3)); if (low.x < .001) low.x = 0; window.LOWX = low.x; }};
low.tick(0, .35, true);
