// node film.js BUILD OUTDIR SIZE wade [SECONDS] [RATE]      single pictures OUTDIR/wade/0000.jpg ..., 30 (or RATE) a second. Films start before the moment of the still picture, so that one sees her come in; "calm": nobody moves and the camera stands, to look for flicker.
const {start, SCENES, write, said} = require('./stage.js'), [, , DIR, OUT, size, name, sec = name==='walk'?'18':'6', rate = ['walk','rush','meet','real'].includes(name)?'60':'30'] = process.argv;
const TAKE = {
  walk: {x:3700,keys:[[0,'KeyD',8],[10,'KeyA',8]],wait:0},
  real: {id:'camp',x:580,keys:[[0.2,'KeyD',2.9],[4.1,'KeyA',2.6],[5.2,'KeyW',0],[6.4,'Space',0]],wait:0}, // at the game's own speed, nothing removed: what a player sees
  rush: {wait:0}, meet: {id:'day1',x:792,wait:0,keys:[[1.18,'ArrowRight',.16],[1.92,'ArrowRight',.24],[2.4,'ArrowRight',.22],[3,'Space',0]]},
  wade: {keys: [[0, 'KeyD', 2.6], [2.9, 'KeyW', 0], [3.1, 'KeyD', 1.2], [4.4, 'KeyA', 1.6]], wait: 0}, trail: {wait: 0}, town: {keys: [[0.4, 'KeyD', 3.5], [2.2, 'KeyW', 0]], wait: 0.5}, tents: {keys: [[0.3, 'KeyD', 2.5], [3.2, 'ArrowRight', 0.3], [4, 'KeyA', 1]], wait: 0.5},
  yard: {keys: [[0.4, 'KeyD', 3], [2, 'KeyW', 0]], wait: 0.5}, mown: {keys: [[0.4, 'KeyD', 3]], wait: 0.5}, herd: {keys: [[1, 'ArrowRight', 0.3], [2, 'ArrowRight', 0.3], [3, 'KeyA', 0.8]], wait: 0.8}, calm: {id: 'camp', x: 1240, wait: 1.5},
  boss1: {keys: [[1, 'KeyD', 1], [2.5, 'KeyW', 0], [2.7, 'ArrowRight', 0.3]]}, boss2: {keys: [[1, 'ArrowRight', 0.3], [2, 'KeyA', 1], [3.4, 'KeyW', 0]]}, boss3: {keys: [[1, 'ArrowRight', 0.3], [2, 'KeyA', 1], [3.4, 'KeyW', 0]]}};
(async () => { const {page, bad, close} = await start(DIR, size), sc = {...SCENES[name], ...TAKE[name], take:name}, n = Math.round(sec * rate); if (name === 'calm') sc.x = SCENES.wade.x; if (sc.wait) sc.keys = (sc.keys || []).map(([a, k, l]) => [a + sc.wait, k, l]);
  await page.evaluate(sc => play(sc), sc);
  // A slow tracking take for the long crossing. Only this film limits the pace.
  if(name==='walk') await page.evaluate(()=>{units.length=0; mobs.length=0; K.run=.305; TUNE.sprintAfter=20;});
  if(name==='meet') await page.evaluate(()=>{
    mobs.length=0;
    for(const [kind,x] of [['yearling',938],['yearling',1012],['redmane',1120]])
      spawnMob(kind,x,{raid:true,awake:true});
  });
  for (let i = 0; i < n; i++) write(`${OUT}/${name}/${String(i).padStart(4, '0')}.jpg`, await page.evaluate(r => {
    if (S.sc.take==='walk') mobs.length=0; // keep the return shot clear of the day-seven raid
    go(r);
    if (['walk','rush','meet'].includes(S.sc.take)) {
      const {x,y,z}=V.debug.hero.root.position;
      const [u,v,visible]=views.project(x,y+1,z);
      if (!visible || !(u>0 && u<1 && v>0 && v<1 && views.project(x+1,y+1,z)[0]>u && views.project(x,y+2,z)[1]<v))
        throw Error('Player projection off screen at '+S.t);
    }
    return document.getElementById('c').toDataURL('image/jpeg', .95); }, +rate));
  await page.evaluate(() => over()); said(bad); await close(); })().catch(e => { console.error('FAILED', e.message.slice(0, 2500)); process.exit(1); });
