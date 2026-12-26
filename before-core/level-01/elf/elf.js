// Joins the floating elf to a level: when it speaks, its light and line, its words. The rules decide what it says: nextTip() in level 1 (tips.js), bossHint() everywhere else (boss-hints.js).
//   const elf = createElf({T, scene, figure, flat, prepare, M, load});   elf.update(dt) and elf.lit(camera, renderer, hour) in every picture, elf.draw(pen, project, prices) after drawHud
import * as motion from './motion.js';
import {createFigure} from './figure.js';
const FILE = 'guide-a';
export async function createElf({T, scene, figure, flat, prepare, M, load}) {
  await load([FILE]); prepare(M[FILE]); const f = flat(figure(FILE)); motion.dress(f, T); const it = createFigure({T, f, M: motion, scene}); let says = null;
  return {
    // quiet: something else has the screen (the opening shot, a film)
    update(dt, quiet) {
      if (state === 'paused') return; says = quiet || window.dayTitle || state !== 'play' || trip || guide ? null : (typeof nextTip === 'function' ? nextTip : bossHint)(); it.update(dt, says); window.elfSpeaks = !!says;
    },
    lit(camera, renderer, hour) { if (f.root.visible) f.lit(camera, renderer, f.root.position, hour, 1.4); },
    draw(pen, project, prices) { if (state === 'play' && !trip && !guide) it.draw(pen, project, prices); },
    get tip() { return says; }, figure: it, // for tests
  };
}
