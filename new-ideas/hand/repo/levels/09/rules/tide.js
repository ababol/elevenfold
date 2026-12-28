// Each part has one playable attack for the selection films. The magnetic
// catch is timed here until a magnet variant is chosen.
const TIDE = {fall: 4.65, low: 96, hover: 120};
const ivoryAttacks = [
  {lock:2.22, strike:3.65, width:78, high:118, open:5.82, release:9.06},
  {lock:4.08, strike:5.55, width:149, high:51, open:7.85, release:10.81},
  {lock:4.58, strike:6.05, width:39, high:89, open:8.45, release:12.15}
];
function dangers() {
  const b = boss, q = ivoryAttacks[b.phase-1];
  if (b.mode==='farewell' || b.t < q.lock || b.t > q.strike+.12) return [];
  return [{a:b.target-q.width, b:b.target+q.width, k:ivoryEase(q.lock,q.strike,b.t)}];
}
function stepBoss(dt) {
  const b = boss;
  b.flash = Math.max(0,b.flash-dt);
  if (b.mode==='roam') return;
  const was = b.t, t = b.t += dt;
  if (b.mode==='farewell') return;
  const q = ivoryAttacks[b.phase-1], ease = (a,c) => ivoryEase(a,c,t);
  if (was < q.lock && t >= q.lock) b.target = clamp(p.x, FIGHT.from+40, FIGHT.to-130);
  if (b.phase===1) {
    b.x = b.home-155*ease(0,2.1);
    if (t >= q.lock) b.x += (b.target-b.x)*ease(q.lock,3.19) + 171*ease(4.16,4.84);
  } else if (b.phase===2) {
    b.tide = ease(1.05,3.18);
    b.x = b.home+48*ease(.1,2.85);
    if (t >= q.lock) b.x += (b.target+9-b.x)*ease(5.04,5.82) + 164*ease(6.03,6.88);
  } else {
    b.tide = 1-ease(.2,2.85); b.storm = ease(.2,2.85);
    b.x = b.home;
    if (t >= q.lock) b.x += (b.target-38-b.x)*ease(4.69,5.69)+207*ease(6.47,7.49);
  }
  if (was < q.strike && t >= q.strike) {
    if (!calm) shake = b.phase===1 ? 7 : 4;
    sfx.wall();
    burst(b.target, GROUND_Y-5, ['#ffda80','#fff4c0','#bd8550'], 22, 185);
    each(() => { if (Math.abs(p.x-b.target)<q.width && p.y>GROUND_Y-q.high && !p.dodge) hurtPlayer(b.x); });
  }
  const shut = q.release;
  b.bloom = ease(q.open-.32,q.open)*(1-ease(shut,shut+.19));
  b.jam = t >= q.open && t < shut;
  if (b.jam) b.mode = 'jam';
  else if (t >= shut) b.mode = 'guard';
}
