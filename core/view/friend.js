// The other Sella, when two play (coop/). The first player is the one everybody knows; the second has dark hair, and blue where the first is coral. She is made with the first game for two.
const BEHIND = -0.32, NEAR = 120; // metres she stands further back; pixels: a longer jump than that is a portal, and nothing to smooth

/** from: what view.js lends: make() a new Sella, wardrobe() that dresses one, show() that draws p, first: the first Sella, dressFirst */
export function createSecond(from) {
  const {scene, clamp01} = from, worn = ['', ''], slip = [{}, {}]; let hero = null, guard, shield, dress;
  function ready() { hero = from.make(); if (!hero) return; scene.add(hero.root); guard = from.guard.clone(); shield = from.shield.clone(); scene.add(guard, shield); dress = from.wardrobe(hero, h => { hero = h; }); }
  // The friend's keys arrive a little late, and then she stands somewhere else at once. The eye should not see that: what she jumped is taken back and runs out softly.
  function smooth(i, dt) {
    const s = slip[i], q = p; if (s.x !== undefined) for (const k of ['x', 'y']) { const jump = q[k] - s[k] - q['v' + k] * dt, far = Math.abs(jump); s['o' + k] = far > NEAR ? 0 : ((s['o' + k] || 0) - (far > 3 ? jump : 0)) * Math.exp(-dt * 9); if (Math.abs(s['o' + k]) > NEAR) s['o' + k] = 0; }
    s.x = q.x; s.y = q.y; if (s.ox || s.oy) p = {...q, x: q.x + s.ox, y: q.y + s.oy}; // two.show() puts the real one back
  }
  return {
    get on() { return two.on; }, get hero() { return hero; }, /** 0 to 1: on one screen, how much further away the eye has to be */ get apart() { return two.on && two.duo.leash ? clamp01((Math.abs(two.kits[0].p.x - two.kits[1].p.x) - 300) / 240) : 0; },
    off() { if (hero?.root.visible) hero.root.visible = guard.visible = shield.visible = false; worn[0] = worn[1] = ''; slip[0] = {}; slip[1] = {}; },
    both(dt) {
      if (!hero) ready(); const me = two.local, eye = cam; let z = 0;
      for (const i of [1 - me, me]) {
        if (i && !hero) continue; const look = two.kits[i].look, key = look.join(); if (worn[i] !== key) { worn[i] = key; (i ? dress : from.dressFirst)(look); }
        two.show(i); if (i !== me && !two.duo.leash) smooth(i, dt); const at = i ? from.show(hero, guard, shield, dt, BEHIND) : from.show(from.first, from.guard, from.shield, dt); if (i === me) z = at;
      }
      two.show(); cam = eye; return z;
    },
    /** in the film at the end: a step behind the first, or beside her where the film sets h.side */
    beside(h, dt) { const to = h.side || 0, k = h.aside = (h.aside ?? to) + (to - (h.aside ?? to)) * (1 - Math.exp(-dt * 4)), back = 0.85 * (1 - Math.abs(k)), s = Math.sin(h.yaw), c = Math.cos(h.yaw); h.root.position.x -= s * back + c * k; h.root.position.z -= c * back - s * k; },
  };
}
