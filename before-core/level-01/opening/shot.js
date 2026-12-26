// The camera of the opening shot, made by Astra: one straight pull back from the castle to its sleeping guardian, then along the road to Sella.
const landing = 2.6;
const departure = 4.5;
const arrival = 9.7;
export const time = 10.5;

function ease(t, start, end) {
  const u = Math.max(0, Math.min(1, (t - start) / (end - start)));
  return u * u * (3 - 2 * u);
}

function roadProgress(t) {
  if (t <= departure) return 0;
  if (t >= arrival) return 1;

  // Integrate a smooth speed ramp at each end, cruising in between.
  const ramp = 0.8;
  const elapsed = t - departure;
  const remaining = arrival - t;
  const near = Math.min(elapsed, remaining);
  const u = near / ramp;
  const distance = near < ramp
    ? ramp * u * u * u * (1 - 0.5 * u)
    : near - ramp / 2;
  const fraction = distance / (arrival - departure - ramp);
  return elapsed <= remaining ? fraction : 1 - fraction;
}

function mix(a, b, u) {
  return u === 1 ? b : a + (b - a) * u;
}

export function camera(t, P) {
  const boss = P.boss[0];
  const home = P.sella[0] + 5;
  const castle = P.castle ?? {at: [194, 97, -797], haze: 0.05};

  // Bring the slow drift up to speed just after the pullback.
  const elapsed = Math.max(0, t - landing);
  const drift = 0.2 + elapsed * ease(elapsed, 0, 0.2);
  const gx = boss - 5.2 - drift * 0.35;
  const gy = 5.35 - drift * 0.1;
  const gz = 41.7 + drift * 0.45;
  const target = boss - 3.1 - drift * 0.32;
  const lens = 29.8 + drift * 0.18;

  if (t < landing) {
    const [cx, cy, cz] = castle.at;
    // Move the eye and its target together so the view never turns.
    const u = Math.max(0, t) / landing;
    const remaining = (1 - u) ** 3 * (1 + 1.4 * u);
    const x = mix(gx, cx - 29, remaining);
    const y = mix(gy, cy + 12, remaining);
    const z = mix(gz, cz + 322, remaining);
    return {
      from: [x, y, z],
      at: [x + (target - gx), y + (8.1 - gy), z - gz],
      fov: lens * (1 - 0.46 * remaining / (1 + 0.45 * remaining)),
      base: boss, haze: 0.05, white: 0,
    };
  }

  // Carry the drift into the road without restarting the camera.
  const road = roadProgress(t);
  const far = 1 - road;
  const x = (boss - 0.8) * far + home * road;
  const wide = 4 * road * far;
  const release = ease(t, 4.59, 5.75);
  return {
    from: [
      x + 3.2 * far + (gx - boss - 2.4) * (1 - release),
      mix(gy, 4.6 + 3 * far + 2.7 * wide, release),
      mix(gz, 21.5 + 4 * far + 7 * wide, release),
    ],
    at: [
      x + (target - boss + 0.8) * (1 - release),
      mix(8.1, 3.25 + 3.15 * far + 1.4 * wide, release),
      0,
    ],
    fov: mix(lens, 34 + 6 * wide, release),
    base: x + 0.8 * (1 - release),
    haze: mix(0.05, castle.haze, release),
    white: 0,
  };
}
