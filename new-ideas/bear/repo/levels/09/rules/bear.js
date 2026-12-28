// The demo drives the same clock for warnings and motion. The future magnet
// supplies the catch time. Arrows always fly under ordinary game physics.
const northBeats = [
  null,
  {wind:2.55, land:3.85, catch:4.65, reach:160, width:78},
  {wind:4.25, land:5.72, catch:6.62, reach:184, width:76},
  {wind:4.70, land:6.19, catch:6.93, reach:148, width:104}
];
const northHeart = b => ({x:b.x-75,y:GROUND_Y-131});
const northDemo = b => b.bear != null;
over('stepBoss', old => dt => {
  const b=boss;
  if (!northDemo(b)) return old(dt);
  const a=northBeats[b.act], t=b.bear;
  if (t>=a.land && !b.struck) {
    b.struck=true;
    const x=(b.landing??b.x)-a.reach;
    if (Math.abs(p.x-x)<a.width && p.y>GROUND_Y-46) hurtPlayer(x);
    shake=8;
    burst(x,GROUND_Y-3,['#efe2ad','#b5ffff'],16,140);
  }
  b.exposed=t>a.catch+1.15 && t<a.catch+5 && b.hits<LEVEL.hits[b.act-1];
});
over('dangers', old => () => {
  const b=boss;
  if (!northDemo(b)) return old();
  const a=northBeats[b.act], t=b.bear, x=(b.landing??b.x)-a.reach;
  return t<a.wind || t>a.land+.08 ? [] : [{a:x-a.width,b:x+a.width,k:clamp((t-a.wind)/(a.land-a.wind),0,1)}];
});
over('arrowMeetsBoss', old => a => {
  const b=boss;
  if (!northDemo(b)) return old(a);
  const h=northHeart(b);
  if (!b.exposed || a.ally || Math.hypot(a.x-h.x,a.y-h.y)>27) return false;
  a.gone=true;
  if (b.bear-b.recoil<.28) return true;
  b.recoil=b.bear;
  b.hits++;
  burst(h.x,h.y,['#fff7cd','#ff9f3c'],15,108);
  if (b.hits===LEVEL.hits[b.act-1]) b.down=b.bear;
  shake=3;
  return true;
});
