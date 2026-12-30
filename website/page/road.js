// The road that is still being laid. Every scroll moves something: where the next stretch of the way is not loaded yet, the picture goes on moving with the scroll in front of it (the flight over the clouds, a stroll through the town), and when it is there the page travels to where the visitor is: a run for a short way, a cloud for a long one.
// One number is what all the rest of the page follows: place, in screens from the top. It is the page's own, or behind it while something is missing.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const RUN = 5.6; // screens that are run through. A longer way goes through a cloud
export function createRoad({still = false} = {}) {
  let last = null, late = false, speed = 0, stay = 0;
  const R = {place: 0, over: 0, waits: false, trip: null, cover: 0, go: 0, // cover: the cloud over the picture. go: 0 to 1, how far through it
    made: 0, // of this picture
    turn: 0, // the way made while waiting, in screens: it follows the scroll there and back, with a soft tail, and never stands still
    pull: 0, // the same, but only how far beyond the end of what is there (0: at its end)
    live: 0, // how much of that movement counts: 0 on the finished road
    get behind() { return R.waits || !!R.trip; },
    /** the page begins, or the film goes on after somebody has played */
    set(place) { R.place = place; R.trip = null; R.cover = 0; last = null; late = false; speed = 0; },
    /** s: the page's place. end: how far the road is laid. most: it may travel through the cloud (the level is there). there(): under the full cloud, is the picture behind it ready? */
    step(s, end, dt, most, there, raw = s, told = false, land = Infinity) { // land: from the flight one always lands here first, however far the page has been scrolled: the first line and the town come next
      // told: in the level. The story comes after the page at its own pace (createStory), so no run and no cloud here: nothing of it is leapt over
      // raw: the page's own place, for the speed of the finger
      const moved = last === null ? 0 : raw - last, want = Math.min(s, end, R.trip ? R.trip.land : land), waited = R.waits; last = raw; R.over = Math.max(0, s - end); R.waits = R.over > .02; if (R.waits && !waited && R.over > 3 && R.place > end) { R.pull = Math.min(9, R.over); R.place = end; } /* back into the stretch that was flown while loading: in the middle of the flight, as it was left */  stay = R.waits ? stay + dt : 0;
      const now = dt > 0 ? moved / dt : 0; if (Math.abs(now) > Math.abs(speed) || now * speed < 0) speed += (now - speed) * (1 - Math.exp(-dt * 14)); else speed = now + (speed - now) * Math.exp(-dt * 4.5);
      const way = want - R.place;
      if (told && !R.trip && !still) R.place = want; else if (!R.trip) { if (Math.abs(way) < (late ? R.pull > 3 && R.place < 2 ? .3 : .12 : 1.2) || !late && end === Infinity) R.place = want; else R.trip = {land, from: R.place, t: 0, k: 0, time: clamp(.75 + .3 * Math.abs(way), .9, 2.5), cloud: most && !still && Math.abs(way) > RUN, passed: false, out: 0}; }
      if (R.trip) {
        const q = R.trip; q.t += dt; if (!q.cloud && !still && most && Math.abs(want - R.place) > RUN + .4) { q.cloud = true; q.from = R.place; q.t = dt; } // meanwhile the road goes on further
        if (!q.cloud) { q.k = still ? 1 : smooth(0, q.time, q.t); R.place = q.from + (want - q.from) * q.k; if (q.t >= q.time || still) { R.trip = null; R.place = want; } }
        else if (!q.passed) { q.time = .8; const k = Math.min(1, q.t / q.time); R.cover = smooth(0, 1, k); R.go = k * .5; R.place = q.from + .4 * Math.sign(want - q.from) * k * k; if (k === 1) { q.passed = true; q.sign = Math.sign(want - q.from); R.place = Math.max(0, want - .8 * q.sign); } }
        else if (q.out === 0 && !there()) { R.go += dt * .12; R.place = Math.max(0, want - .8 * q.sign); }
        else { q.from2 ??= R.place; q.out = Math.min(1, q.out + dt / 1.15); R.cover = 1 - smooth(.04, .9, q.out); R.go += dt * .34; R.place = q.from2 + (want - q.from2) * (1 - (1 - q.out) ** 2.4); if (q.out === 1) { R.trip = null; R.cover = 0; } }
      }
      const on = R.waits && !R.trip ? smooth(0, .5, R.over) : 0; R.live += (on - R.live) * (1 - Math.exp(-dt * (on > R.live ? 4 : 3))); if (R.live < .001 && !on) { R.live = 0; if (!R.waits) R.turn = 0; }
      R.made = R.live ? (3.4 * Math.tanh(speed / 3.4) + (still ? 0 : .045)) * dt : 0; R.turn += R.made; if (!R.trip) R.pull += clamp(((R.waits ? Math.min(9, R.over) : 0) - R.pull) * (1 - Math.exp(-dt * 3.2)), -12 * dt, 3.5 * dt);
      late = R.waits || !!R.trip; return R.place;
    },
    /** seconds of waiting so far */ get stay() { return stay; },
  };
  return R;
}
/** The story's own pace. Whoever scrolls at a normal speed notices nothing: the story stands where the page stands. After a fast swipe it comes along behind at a speed at which it can be watched, slowest where there is a line to read or the portal closes. The scroll itself is never touched. A leap (End key, scroll bar) stays a leap. Backwards there is no limit.
 *  stops: [from, to, seconds it takes at least], in screens from the top */
export function createStory({still = false} = {}) {
  let last = null, leap = 0, clock = 0; const trail = [], S = {place: 0, stops: [], end: Infinity, leapt: true, // leapt: somebody came here with the End key or the scroll bar, not by scrolling
    set(s) { S.place = s; last = null; trail.length = 0; },
    step(s, dt, free, gap = dt, raw = s) { // gap: the true time since the last picture. free: nothing to hold back (a cloud over the picture, the road is still being laid)
      // how fast somebody scrolls, over a tenth of a second at least: after a picture that took long, the scroll of all that time arrives with one short gap and would look like a leap
      const first = last === null; clock += gap; trail.push([clock, raw]); while (trail.length > 2 && clock - trail[1][0] >= .1) trail.shift();
      const [t0, s0] = trail[0], fast = first || clock <= t0 ? 0 : (raw - s0) / Math.max(.1, clock - t0); if (first || fast > 30) { leap = .35; S.leapt = true; } else if (!leap && Math.abs(raw - trail[0][1]) > .05) S.leapt = false; if (!first && fast <= 30) leap = Math.max(0, leap - dt); last = s;
      const far = s - S.place; if (still || free || leap || far <= 0 || S.place >= S.end) { S.place = s; return s; }
      let v = 3.2 * (1 + clamp((far - 2.5) / 6, 0, .45)); for (const [a, b, sec] of S.stops) v += (Math.min(v, (b - a) / sec) - v) * smooth(a - .4, a, S.place) * (1 - smooth(b - .1, b + .15, S.place));
      return S.place += Math.min(far, v * dt);
    }};
  return S;
}
/** The small golden ring: what is still on its way, told only after a second */
export function createRing() {
  const e = document.createElement('div'), len = 2 * Math.PI * 14; e.id = 'laying'; e.setAttribute('role', 'status'); e.innerHTML = '<svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="14"/><circle class="is" cx="18" cy="18" r="14"/></svg><span></span>'; document.body.append(e);
  const is = e.querySelector('.is'), says = e.lastChild; let shown = 0, on = false; is.style.strokeDasharray = len;
  return {show(waits, seconds, part, dt) { shown = part < shown ? (on ? shown : part) : shown + (part - shown) * (1 - Math.exp(-dt * 4)); const now = waits && seconds > 1; if (now !== on) { on = now; e.classList.toggle('on', on); says.textContent = on ? 'The road is still being laid…' : says.textContent; } if (on) is.style.strokeDashoffset = len * (1 - clamp(shown, .03, 1)); if (!waits && !on) shown = part; }};
}
