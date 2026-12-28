// node src/play.cjs test  — use the live rules and the game's own arrow tick.
function expect(yes, what) { if (!yes) throw Error(what); }
for (const hz of [30,60,120]) {
  const dt=1/hz;
  function tick() { stepMagnets(dt); stepArrows(dt); }
  function waitFor(done, message) {
    for(let i=0;i<4*hz && !done();i++) tick();
    expect(done(), message);
  }
  function checkVolley(n) {
    waitFor(()=>arrows.length===n && arrows.every(a=>a.mode==='orbit'),'missed volley');
    const chord=2*MAG.radius*Math.sin(Math.PI/n);
    for (let i=0;i<n;i++) {
      const a=arrows[i], b=arrows[(i+1)%n];
      expect(Math.abs(Math.hypot(a.x-b.x,a.y-b.y)-chord)<1e-6,'rim spacing');
    }
    waitFor(()=>arrows.some(a=>a.mode==='slung'),'no release');
    expect(arrows.every(a=>a.mode==='slung'),'staggered launch');
    const lanes=arrows.map(a=>a.bent.lane).sort((a,b)=>a-b);
    expect(lanes.every((v,i)=>!i || v-lanes[i-1]>=15),'merged shafts');
  }
  for(const d of [1,-1]) {
    devJump('ring'); mobs=[]; units=[];
    const ring=magnets[3];
    p.x=ring.x-d*90;
    const quiver=p.arrows;
    shoot({x:d,y:0});
    waitFor(()=>arrows[0].mode==='slung','no direct boost');
    expect(arrows[0].vx*d===TUNE.arrowSpeed*K.speed*2 && !ring.lap,'empty pass');
    waitFor(()=>!arrows.length,'return on miss');
    expect(p.arrows===quiver,'miss lost arrow');
    for (const x of [115,175]) spawnMob('anvil',ring.x+x*d,{awake:true});
    p.cooldown=0;shoot({x:d,y:0});
    waitFor(()=>ring.lap>0,'failed to catch');
    p.cooldown=0;shoot({x:d,y:0});
    checkVolley(2);
    waitFor(()=>!arrows.length,'return after piercing');
    expect(mobs.every(m=>m.hp===1) && p.arrows===quiver,'damage or arrow count');
    for(let i=0;i<3;i++) {
      p.cooldown=0;shoot({x:d,y:0}); tick();
    }
    checkVolley(3);
    waitFor(()=>!arrows.length,'return after triple');
    expect(p.arrows===quiver,'triple lost arrow');
    mobs=[];spawnMob('bat',ring.x+125*d,{awake:true});
    p.cooldown=0;shoot({x:d,y:0});
    waitFor(()=>!arrows.length,'air shot');
    expect(!mobs.length && p.arrows===quiver,'missed bat');
  }
  devJump('night4'); mobs=[]; shots=[]; arrows=[];
  const gateRing=magnets.find(m=>m.x===edge(1)+SLING_OFFSET);
  const archer=units.find(u=>u.kind==='kip'), before=p.arrows;
  spawnMob('anvil',gateRing.x+95,{awake:true});
  shots.push({x:edge(1),y:GROUND_Y-108,vx:420,vy:0,ally:true,by:archer,dmg:2});
  waitFor(()=>arrows.some(a=>a.ally && a.mode==='orbit'),'archer missed gate');
  waitFor(()=>!arrows.length,'archer return');
  expect(mobs[0].hp===1 && p.arrows===before,'archer damage or owner');
  p.x=gateRing.x-84;
  shoot({x:1,y:0});waitFor(()=>gateRing.lap>0,'failed to catch at wall');
  mobs=[];
  waitFor(()=>!arrows.length,'target vanished');
  expect(p.arrows===before,'quiver after lost target');
  for(const phase of [1,2,3]) {
    devJump('boss1'); devBoss(phase); units=[]; mobs=[];
    const g=magnets.find(m=>m.x===PALMS[1]);
    p.x=g.x-100; boss.x=g.x+(phase===3?44:MAG.reach+HAND.wrist);
    boss.magnet=g;openUp();
    const quiver=p.arrows;
    shoot({x:1,y:0});
    waitFor(()=>arrows[0]?.mode==='slung','no cover shot');
    const to=arrows[0].bent.to;
    if (phase<3) expect(to.x===seedAt().x && to.y===seedAt().y,'missed petals');
    waitFor(()=>!arrows.length,'cover shot return');
    expect(boss.jam && p.arrows===quiver,'cover '+phase);
    p.cooldown=0;shoot({x:1,y:0});
    waitFor(()=>!arrows.length,'heart');
    expect(boss.hits===1 && p.arrows===quiver,'heart '+phase);
  }
  console.log(hz+' Hz: both directions, misses, pairs and trios, piercing damage, bat, wall archer, lost target, all three covers and hearts passed');
}
