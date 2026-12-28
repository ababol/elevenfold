// Short playable score. The film calls setLodePart for the pickup at each
// cut. Attacks and the exposed target share the same clock as the rig.
const GOLEM = {top: 212, half: 102, coreX: 0, stone: [], aim: 80};
const spikes = [], snips = []; // older level sound cues
const LODE = [
  {warn: 2.46, strike: 3.86, open: 5.08, end: 8.44, height: 80, half: 42},
  {warn: 5.16, strike: 6.96, open: 8.12, end: 11.25, height: 128, half: 43},
  {warn: 5.02, strike: 6.64, open: 7.94, end: 12.5, height: 108, half: 99}
];
function calmBoss(x = BOSS_HOME) {
  boss = {x, y: GROUND_Y, home: x, u: 0, phase: 1, hits: 0, mode: 'roam', face: -1,
    dir: -1, t: 0, flash: 0, open: 0, lift: 0, tide: 0, storm: 0, crumble: 0};
  waves = []; rocks = []; flames = []; gate = null;
}
function setLodePart(phase, x) {
  calmBoss(x);
  boss.home = boss.x = x;
  boss.phase = phase;
  boss.mode = 'idle';
  boss.target = x - 200;
  boss.tide = +(phase === 3);
}
function devBoss(phase) { setLodePart(phase, 5400); }
function wakeBoss() { if (boss.mode === 'roam' && !nextRift()) setLodePart(1, boss.x); }
function footholds() { return []; }
function dangers() {
  const b = boss, a = LODE[b.phase-1];
  if (b.u < a.warn || b.u > a.strike + .1 || b.mode === 'spent') return [];
  return [{a:b.target-a.half, b:b.target+a.half, k:clamp((b.u-a.warn)/(a.strike-a.warn),0,1)}];
}
LEVEL.frame = () => boss.mode !== 'roam' && Math.abs(boss.x-p.x)<440
  ? boss.x+(p.x-boss.x)*(boss.phase===3 ? .23 : .45)
  : undefined;
function seedAt() { return {x:boss.x, y:GROUND_Y - LODE[boss.phase-1].height}; }
function arrowMeetsBoss(a) {
  const b = boss, s = seedAt();
  if (b.open < .9 || b.flash > .3 || b.mode === 'spent' || Math.hypot(a.x-s.x,a.y-s.y)>27) return false;
  if (a.ghost) a.gone = true;
  else comeBack(a);
  hitCore();
  return true;
}
function hitCore() {
  const b = boss, s = seedAt();
  b.hits++;
  b.flash = .55;
  hit(.065,4);
  burst(s.x,s.y,['#ffac29','#fff3bf','#ffc05c'],19,155);
  if (b.hits < LEVEL.hits[b.phase-1]) return;
  if (b.phase < 3) setLodePart(b.phase+1,b.x);
  else { b.mode = 'spent'; b.fallAt = b.u; }
}
function stepBoss(dt) {
  const b = boss, a = LODE[b.phase-1], prev = b.u;
  if (b.mode === 'roam' || b.paused) return;
  b.u += dt;
  b.flash = Math.max(0,b.flash-dt);
  if (b.mode === 'spent') return;
  if (b.phase === 1) {
    const stride = clamp((b.u-.22)/.54,0,4);
    b.x = b.home - 27*stride;
    b.target = b.x - 130;
    if (Math.floor(stride)>Math.floor((prev-.22)/.54) && stride) shake = 2;
  }
  if (b.phase === 2) {
    if (prev<2.14 && b.u>=2.14) shake=5;
    b.tide = clamp((b.u-.4)/1.8,0,1);
    if (prev<a.warn && b.u>=a.warn) b.target = p.x;
  }
  if (b.phase === 3) {
    b.storm = clamp((b.u-.6)/2,0,1);
    b.tide = 1-b.storm;
    if (b.u<1.6 || (b.u>4.5 && b.u<a.warn)) b.x = toward(b.x,p.x,65*dt);
    b.target = b.x;
  }
  if (prev<a.strike && b.u>=a.strike) {
    shake = 6;
    burst(b.target,GROUND_Y-5,['#f5ddb1','#bfdedd','#efbc7c'],15,138);
    each(() => {
      if (Math.abs(p.x-b.target)<a.half && p.dodge<=0 && p.y>GROUND_Y-(b.phase===3?210:78)) hurtPlayer(b.target);
    });
  }
  // Stand-in for the pulse from the new magnet. Close and repeat the
  // attack if the player did not finish the phase during this opening.
  b.open = clamp((b.u-a.open)/.44,0,1)*clamp((a.end+.24-b.u)/.24,0,1);
  if (b.u > a.end+.45) {
    b.u = [2.4,2.7,4.55][b.phase-1];
    if (b.phase===1) b.home=b.x+108;
  }
  b.mode = b.open ? 'open' : 'idle';
}
sleepUntilEye();
