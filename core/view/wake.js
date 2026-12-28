// How a sleeping boss answers the beam of the Eye (rules/orb.js). A pure function of the rules' own numbers, so that two players, a saved game and a restart show the same picture.
// wakeOf(boss) gives  asleep: 1 while it sleeps, 0 once it is awake (mode 'roam' is asleep)   lit: 0 to 1, how long the beam has held on to it   knocks: how many have hit it (4 = the last, it wakes)
//   since: seconds since the last knock (99 before the first)   jolt: the shock of the last knock, 1 and gone after about half a second, stronger with each one   up: seconds since it woke, -1 while it sleeps
export function wakeOf(b) {
  const asleep = b.mode === 'roam', lit = asleep ? b.lit || 0 : 1, up = asleep ? -1 : b.woke ?? 99, K = EYE.knocks; let knocks = 0; while (knocks < K.length && lit >= K[knocks]) knocks++;
  const since = !asleep ? up : knocks ? (lit - K[knocks - 1]) * EYE.wake : 99;
  return {asleep: +asleep, lit, knocks, since, up, jolt: since > 1.4 ? 0 : Math.min(1, since / 0.05) * Math.exp(-since * 5.5) * (0.4 + 0.15 * knocks)};
}
