// A simpler picture on slower machines, a finer one where there is time to spare: the steps are view.quality's (view/view.js), 0 the finest. The rule is the game's own (build/02/main.js), quicker, because a visit is short.
// Judged by the middle pictures of a second, so one hitch changes nothing. A phone begins with the simplest picture, climbs after a few smooth seconds, and stays below a step that was too much.
export function createPace(quality, phone) {
  const SLOW = phone ? .0205 : .0235, GOOD = phone ? .0182 : .019; let list = [], sum = 0, skip = 1.5, good = 0, need = phone ? 2.5 : 8, raised = false, from = null, was = 0, rest = 0, weak = 0, again = 5;
  const P = {half: false, rest(t = .5) { skip = Math.max(skip, t); list = []; sum = 0; }, // after a cut or a change of place
    /** before each picture: seconds since the last one. true: the step has changed */
    follow(dt) {
      if (dt > .8) return P.rest(); if (skip > 0) { skip -= dt; return; } rest = Math.max(0, rest - dt); list.push(dt); sum += dt; if (sum < (phone ? .8 : 1.5)) return;
      const L = list.sort((a, b) => a - b), k = L.length >> 3, m = phone ? L.slice(k, -k || undefined).reduce((a, b) => a + b, 0) / (L.length - 2 * k) : L[L.length >> 1], span = sum, to = (n, half = false) => { quality.set(n, half); P.half = half; good = 0; P.rest(); return true; }; list = []; sum = 0;
      if (P.half) { good += span; if (good < again) return; again = Math.min(40, again * 2); return to(quality.most); } // 30 a second is the last resort, and is tried again
      if (m > SLOW) {
        good = 0; if (raised) { raised = false; need = phone ? 1e9 : Math.min(240, need * 2); }
        if (phone) { if (quality.level < quality.most) { need = 1e9; return to(Math.min(quality.most, quality.level + (m > .028 ? 2 : 1))); } weak = m > .027 ? weak + 1 : 0; if (weak > 3) { weak = 0; return to(quality.most, true); } return; }
        if (rest > 0) return; if (from === null) { from = quality.level; was = m; } if (quality.level < quality.most) return to(quality.level + 1); if (m > was * .85 && from < quality.most) { to(from); rest = 120; } from = null; return; // simpler did not help: the picture is not what is slow
      }
      weak = 0; from = null; good = m < GOOD ? good + span : 0; if (good >= need && quality.level > 0) { raised = true; if (phone) need = 5; return to(quality.level - 1); } if (good > 6) raised = false;
    }};
  return P;
}
