// How the children of the garden move and play. The bodies have the grown people's joints, so everything the people do still works; this adds play.
//   people.js (or small.js) needs one change: in moveBody()  posePerson(f, s, dt)  ->  (s.pose || posePerson)(f, s, dt)
//   then each picture: kid.update(dt, {mode: 'play', pose: playPose, run, time, seed, yaw})      s.run = METRES walked so far, s.yaw = where it looks (0 = +z)
//   modes: stand, walk, run, hop, spin, wave, crouch (looks at something on the ground), sit (on the ground), throw (a ball, s.t = 0..1), catch, clap, tag (stretches to catch another child)
// PACE: metres one full pair of steps covers, and the speeds (metres a second) at which walking and running look right.
import {ease} from './people.js';
const {PI, sin, cos, max, min, abs} = Math, TAU = PI * 2, soft = t => { t = min(1, max(0, t)); return t * t * (3 - 2 * t); };
export const PACE = {small: {walk: .52, run: .92, walks: .55, runs: 1.9}, teen: {walk: 1.02, run: 1.9, walks: 1.0, runs: 3.6}};
export const ageOf = f => (f.age ||= f.joints.find(j => j.name === 'hips').at[1] < .4 ? 'small' : 'teen');
export function playPose(f, s, dt) {
  const age = ageOf(f), little = age === 'small', H = (f.hipHigh ||= f.joints.find(j => j.name === 'hips').at[1]), n = (s.seed || 0) * 9, t = s.time, m = s.mode, br = sin(t * 2.1 + n) * .02, g = {}; let fast = 13, lift = 0, turn = 0, lean = 0;
  // at rest: weight goes from foot to foot, the head looks around
  const sway = sin(t * (little ? 1.25 : .8) + n), look = sin(t * .63 + n * 1.7) * sin(t * .37 + n), hang = little ? .34 : .16;
  g.hips = [0, 0, .035 * sway]; g.chest = [.02 + br, .05 * look, -.05 * sway]; g.head = [-.04, .34 * look, .05 * sway]; g.armL = [-.08 + br, 0, hang + .03 * sway]; g.armR = [-.04 - br, 0, -hang + .03 * sway]; g.foreL = [-.34, 0, 0]; g.foreR = [-.30, 0, 0];
  g.legL = [-.02, 0, .05 - .035 * sway]; g.legR = [.03, 0, -.05 - .035 * sway]; g.shinL = [.04, 0, 0]; g.shinR = [.04, 0, 0]; g.coatL = [.06, 0, .03]; g.coatR = [.06, 0, -.03];
  const sit = d => { g['@hips'] = [0, d - H, 0]; };
  if (m === 'walk' || m === 'run' || m === 'tag') {
    const run = m !== 'walk', a = s.run / PACE[age][run ? 'run' : 'walk'] * TAU, c = sin(a), d = cos(a), k = run ? (little ? .92 : 1.02) : (little ? .56 : .52), bounce = run ? .085 : .035;
    g.legL = [-c * k - (run ? .12 : 0), 0, .03]; g.legR = [c * k - (run ? .12 : 0), 0, -.03]; g.shinL = [max(0, d) * k * (run ? 1.55 : 1.2) + .08, 0, 0]; g.shinR = [max(0, -d) * k * (run ? 1.55 : 1.2) + .08, 0, 0];
    g['@hips'] = [0, H * (abs(c) * -bounce * (run ? .4 : 1) + (run ? abs(d) * .11 : .01)), 0]; g.hips = [run ? .08 : 0, c * .14, (little ? .07 : .03) * c]; g.chest = [run ? .16 : .04, -c * .24, -(little ? .06 : .02) * c]; g.head = [run ? -.14 : -.03, c * .10, (little ? .05 : .01) * c];
    if (little && run) { g.armL = [-.25 + c * .22, 0, .95 + .12 * d]; g.armR = [-.25 - c * .22, 0, -.95 + .12 * d]; g.foreL = [-.35, 0, 0]; g.foreR = [-.35, 0, 0]; } // arms out for balance
    else { g.armL = [c * k * (run ? .85 : .62), 0, hang]; g.armR = [-c * k * (run ? .85 : .62), 0, -hang]; g.foreL = g.foreR = [run ? -1.15 : -.38, 0, 0]; }
    if (m === 'tag') { g.armR = [-1.45 + .1 * d, 0, -.05]; g.foreR = [-.08, 0, 0]; g.chest[0] += .16; g.head[0] -= .14; }
    g.coatL = [run ? .45 : .16, 0, .05]; g.coatR = [run ? .45 : .16, 0, -.05]; fast = 30; }
  else if (m === 'hop') { const p = (t * (little ? 1.55 : 1.3) + n) % 1, up = p > .34 ? sin(PI * (p - .34) / .66) : 0, low = p < .34 ? sin(PI * p / .34) : 0; lift = up * (little ? .13 : .24); g['@hips'] = [0, -H * .17 * low, 0]; const b = low * .85 + up * .32; g.legL = [-b, 0, .07]; g.legR = [-b, 0, -.07]; g.shinL = g.shinR = [b * 1.75, 0, 0]; g.chest = [.24 * low, 0, 0]; g.head = [-.2 * low - .1 * up, 0, 0]; g.armL = [-.3 + .5 * low - 1.5 * up, 0, .4 + .5 * up]; g.armR = [-.3 + .5 * low - 1.5 * up, 0, -.4 - .5 * up]; g.foreL = g.foreR = [-.35, 0, 0]; fast = 26; }
  else if (m === 'spin') { const a = t * (little ? 3.6 : 4.4) + n; turn = a; g.armL = [-.05, 0, 1.42]; g.armR = [-.05, 0, -1.42]; g.foreL = g.foreR = [-.12, 0, 0]; g.chest = [-.08, 0, .05 * sin(a)]; g.head = [-.26, 0, .08]; const q = sin(a * 2); g.legL = [-.16 * max(0, q), 0, .07]; g.legR = [-.16 * max(0, -q), 0, -.07]; g.shinL = [.42 * max(0, q), 0, 0]; g.shinR = [.42 * max(0, -q), 0, 0]; g.coatL = [.15, 0, .3]; g.coatR = [.15, 0, -.3]; fast = 22; }
  else if (m === 'wave') { const w = sin(t * 9 + n); g.armR = [-.12, 0, -1.62 + .06 * w]; g.foreR = [0, 0, -1.12 + .42 * w]; g.chest = [0, 0, .06]; g.head = [-.08, 0, .10 + .02 * w]; if (little) { lift = max(0, sin(t * 6.5 + n)) * .035; } }
  else if (m === 'clap') { const w = abs(sin(t * 6 + n)); g.armL = [-1.02, -.28 - .18 * w + .3, .04]; g.armR = [-1.02, .28 + .18 * w - .3, -.04]; g.foreL = [-.55, 0, -.62 - .24 * w]; g.foreR = [-.55, 0, .62 + .24 * w]; g.head = [-.08, 0, .07 * sin(t * 3 + n)]; lift = little ? .03 * (1 - w) : 0; fast = 24; }
  else if (m === 'crouch') { const w = sin(t * 1.6 + n), poke = max(0, sin(t * 2.3 + n)); sit(H * (little ? .50 : .47)); g.hips = [.12, 0, 0]; g.legL = [-1.72, 0, .22]; g.legR = [-1.72, 0, -.22]; g.shinL = g.shinR = [2.22, 0, 0]; g.chest = [.42 + .03 * w, 0, 0]; g.head = [-.06, .16 * w, .07 * w]; g.armL = [-.95, 0, little ? .14 : .24]; g.foreL = [-.75, 0, -.15]; g.armR = [-.98 - .22 * poke, 0, little ? -.06 : -.17]; g.foreR = [-.18, 0, 0]; g.coatL = [-1, 0, .1]; g.coatR = [-1, 0, -.1]; fast = 10; }
  else if (m === 'sit') { const w = sin(t * 1.4 + n), pat = little ? max(0, sin(t * 5.2 + n)) * max(0, sin(t * .7 + n)) : 0; sit(H * (little ? .30 : .145)); g.hips = [-.06, 0, 0]; g.chest = [.12 + br, .05 * w, 0]; g.head = [little ? .06 + .1 * pat : -.05, .3 * look, .05 * w];
    if (little) { g.legL = [-1.46, 0, .30]; g.legR = [-1.46, 0, -.30]; g.shinL = [.10 + .06 * w, 0, 0]; g.shinR = [.10 - .06 * w, 0, 0]; g.armL = [-.62 - .35 * pat, 0, .16]; g.armR = [-.62 - .35 * pat, 0, -.16]; g.foreL = [-.42, 0, -.2]; g.foreR = [-.42, 0, .2]; }
    else { g.legL = [-2.05, 0, .10]; g.shinL = [1.72, 0, 0]; g.legR = [-1.52, 0, -.14]; g.shinR = [.12, 0, 0]; g.armL = [-1.0, 0, .02]; g.foreL = [-.62, 0, -.3]; g.armR = [.52, 0, -.34]; g.foreR = [-.08, 0, 0]; }
    g.coatL = [-1.2, 0, .1]; g.coatR = [-1.2, 0, -.1]; fast = 9; }
  else if (m === 'throw') { const p = s.t ?? 0, back = soft(p / .45) * (1 - soft((p - .45) / .14)), fwd = soft((p - .45) / .14) * (1 - soft((p - .72) / .28)); g.hips = [0, -.3 * back + .3 * fwd, 0]; g.chest = [-.12 * back + .24 * fwd, -.42 * back + .42 * fwd, 0]; g.head = [0, .42 * back - .4 * fwd, 0]; g.armR = [-.05 - 2.45 * back - 1.35 * fwd, 0, -.16 - .25 * back]; g.foreR = [-.3 - .85 * back + .2 * fwd, 0, 0]; g.armL = [-.1 - .95 * back + .3 * fwd, 0, .25]; g.legL = [-.42 * (back + fwd), 0, .05]; g.shinL = [.35 * back + .22 * fwd, 0, 0]; g.legR = [.3 * fwd, 0, -.05]; g.shinR = [.12 + .25 * fwd, 0, 0]; fast = 34; }
  else if (m === 'catch') { g.armL = [-1.22, 0, -.02]; g.armR = [-1.22, 0, .02]; g.foreL = [-.42, 0, -.2]; g.foreR = [-.42, 0, .2]; g.chest = [.10, 0, 0]; g.head = [-.12, 0, 0]; g.legL = [-.24, 0, .13]; g.legR = [-.16, 0, -.13]; g.shinL = g.shinR = [.38, 0, 0]; g['@hips'] = [0, -H * .035, 0]; fast = 18; }
  const J = f.J; if (J.held) J.held.scale.setScalar(.001); const want = (s.yaw ?? 0) + turn, d = Math.atan2(sin(want - f.yaw), cos(want - f.yaw)); f.yaw += turn ? d : d * (1 - Math.exp(-dt * 12)); f.root.rotation.y = f.yaw;
  ease(f, g, dt, fast); if (J.nock) J.nock.position.y = -.2; J.base.position.set(0, lift, 0); J.base.rotation.x = lean;
}
