// The Ivory Hand. Time within a gesture runs forward. x follows the palm, in road pixels.
const GOLEM = {top: 245, half: 68, coreX: 0, stone: [], aim: 96};
const HAND = {home: 5360, seedY: 96, seed: 26};
const snips = [], spikes = [];
const ivoryEase = (a, b, t) => { const k = clamp((t-a)/(b-a),0,1); return k*k*(3-2*k); };
function calmBoss(x = HAND.home) {
  boss = {x, y: GROUND_Y, home: x, phase: 1, hits: 0, mode: 'roam', dir: -1, side: -1,
    t: 0, flash: 0, lift: 0, hover: 0, tide: 0, storm: 0, jam: false, bloom: 0, crumble: 0};
  gate = null; waves = []; rocks = []; flames = [];
}
function wakeBoss() {
  if (boss.mode !== 'roam' || nextRift()) return;
  boss.mode = 'walk';
}
function devBoss(phase) {
  calmBoss();
  Object.assign(boss, {phase, mode: ['walk','drink','rise'][phase-1], tide: +(phase===3)});
}
function footholds() { return []; }
const seedAt = () => ({x: boss.x, y: GROUND_Y - HAND.seedY});
function arrowMeetsBoss(a) {
  if (!boss.jam || a.age < .02 || boss.flash > .32) return false;
  const s = seedAt();
  if (Math.hypot(a.x - s.x, a.y - s.y) > HAND.seed) return false;
  if (!a.ghost && K.back) comeBack(a); else a.gone = true;
  hitCore();
  return true;
}
function hitCore() {
  const b = boss, s = seedAt();
  b.flash = .48;
  hit(.06, 3); sfx.caught();
  burst(s.x, s.y, ['#ffe19b','#ff9820','#fffbed'], 20, 145);
  if (++b.hits < LEVEL.hits[b.phase-1]) return;
  b.jam = false; b.home = b.x; b.t = 0;
  if (b.phase === 3) { b.mode = 'farewell'; return; }
  b.hits = 0; b.mode = ++b.phase === 2 ? 'drink' : 'rise';
}
