// Player two, when two play (coop/): the aviator, made by Astra, chosen by Arnaud on 2026-12-26 ("Second player should be male"). He stands on Sella's joints, so her moves and the gear fit him (view/gear.js).
// He is fetched when "Play as two" is opened, or at the latest when the game for two begins.
const BEHIND = -0.32, NEAR = 120; // metres he stands further back; pixels: a longer jump than that is a portal, and nothing to smooth

/** from: what view.js lends: make() him, once his file is here, wardrobe() that dresses one of them, show() that draws p, first: the first Sella, dressFirst */
export function createSecond(from) {
  const {scene, clamp01} = from, worn = ['', ''], slip = [{}, {}]; let hero = null, guard, shield, dress, coming = false;
  async function ready() {
    if (coming) return; coming = true; let h; try { h = await from.make(); } catch (e) { console.warn('Player two is not here yet', e); setTimeout(() => { coming = false; }, 2000); return; } // both() asks again
    h.root.visible = false; scene.add(h.root); guard = from.guard.clone(); shield = from.shield.clone(); guard.visible = shield.visible = false; scene.add(guard, shield); dress = from.wardrobe(h, next => { hero = next; }, 'aviator'); hero = h;
  }
  // The friend's keys arrive a little late, and then they stand somewhere else at once. The eye should not see that: what they jumped is taken back and runs out softly.
  function smooth(i, dt) {
    const s = slip[i], q = p; if (s.x !== undefined) for (const k of ['x', 'y']) { const jump = q[k] - s[k] - q['v' + k] * dt, far = Math.abs(jump); s['o' + k] = far > NEAR ? 0 : ((s['o' + k] || 0) - (far > 3 ? jump : 0)) * Math.exp(-dt * 9); if (Math.abs(s['o' + k]) > NEAR) s['o' + k] = 0; }
    s.x = q.x; s.y = q.y; if (s.ox || s.oy) p = {...q, x: q.x + s.ox, y: q.y + s.oy}; // two.show() puts the real one back
  }
  const wear = (i, look) => { const key = look.join(); if (worn[i] !== key) { worn[i] = key; (i ? dress : from.dressFirst)(look); } };
  return {
    ready,
    get on() { return two.on; }, get hero() { return hero; }, /** who is to be lit and filmed: him, if he is there to be seen */ get lone() { return !two.on && p.who && hero; }, /** 0 to 1: on one screen, how much further away the eye has to be */ get apart() { return two.on && two.duo.leash ? clamp01((Math.abs(two.kits[0].p.x - two.kits[1].p.x) - 300) / 240) : 0; },
    /** one plays: Sella, or the aviator when it is player two who goes on without the friend (two.part leaves p.who) */
    alone(dt) {
      worn[0] = ''; slip[0] = {}; slip[1] = {}; const he = !!(p.who && hero), h = he ? hero : from.first; if (hero && !he) { worn[1] = ''; hero.root.visible = guard.visible = shield.visible = false; }
      if (!he) return from.show(h, from.guard, from.shield, dt); from.first.root.visible = from.guard.visible = from.shield.visible = false; wear(1, SLOTS.map(s => run.gear[s] ?? -1)); return from.show(hero, guard, shield, dt);
    },
    both(dt) {
      if (!hero) ready(); const me = two.local, eye = cam; let z = 0;
      for (const i of [1 - me, me]) {
        if (i && !hero) continue; wear(i, two.kits[i].look);
        two.show(i); if (i !== me && !two.duo.leash) smooth(i, dt); const at = i ? from.show(hero, guard, shield, dt, BEHIND) : from.show(from.first, from.guard, from.shield, dt); if (i === me) z = at;
      }
      two.show(); cam = eye; return z;
    },
    /** in the film at the end: a step behind the first, or beside her where the film sets h.side */
    beside(h, dt) { const to = h.side || 0, k = h.aside = (h.aside ?? to) + (to - (h.aside ?? to)) * (1 - Math.exp(-dt * 4)), back = 0.85 * (1 - Math.abs(k)), s = Math.sin(h.yaw), c = Math.cos(h.yaw); h.root.position.x -= s * back + c * k; h.root.position.z -= c * back - s * k; },
  };
}
