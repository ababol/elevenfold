// Run from the proposal folder with node src/play.cjs check.
{
  devJump('ring');
  const g = magnets.find(o => o.x===2660);
  startCrane(g.x-130);
  const shot = (at=g) => ({mode:'fly',x:at.x-24,y:craneY(at),vx:520,vy:0,age:.14});
  function passes(a) {
    const before = JSON.stringify(a), n = p.arrows;
    check.equal(LEVEL.fly(a,.025),false);
    check.equal(JSON.stringify(a),before);
    check.equal(p.arrows,n);
  }
  passes(shot());
  for (const [i,k] of ['cog','rat','bat','saw','anvil'].entries()) iron(k,g.x-92+46*i);
  passes({...shot(),y:GROUND_Y-70});
  passes({...shot(),ghost:true});
  const n = --p.arrows, a=shot();
  check.equal(LEVEL.fly(a,.025),true);
  check.equal(p.arrows,n+1);
  check(a.gone);
  passes(shot());
  const tick = () => {stepMagnets(1/60); for(const m of [...mobs]) stepMob(m,1/60);};
  const landed = new Set();
  for(let i=0;i<150;i++) {
    tick();
    for (const m of mobs) {
      const h=m.hoist;
      if(g.t<h.at) continue;
      landed.add(h.at);
      check.equal(h.k,1);
      check(Math.abs(m.x-g.x-h.dx)<1e-5);
      check(Math.abs(m.y-h.dy-(GROUND_Y-20*craneHeight(g)+20.8))<1e-5);
    }
  }
  check.equal(landed.size,3);
  check(mobs.every(m => m.hoist && m.y<GROUND_Y-25 && !shielded(m,520,0)));
  for(let i=0;i<48;i++) tick();
  check.equal(g.part,'rest');
  passes(shot());
  check.equal(mobs.length,2);
  check(mobs.every(m => m.hp===2 && m.ground && m.mode==='stun' && !m.hoist));
  for (let i=0;i<120;i++) tick();
  check.equal(g.part,'ready');
  for(const phase of [1,2,3]) {
    devBoss(phase);
    mobs=[];
    const b=magnets.find(o => o.x===5310);
    b.part='ready';
    boss.x=b.x; boss.magnet=b;
    passes(shot(b));
    openUp();
    const v=--p.arrows;
    check(LEVEL.fly(shot(b),.025));
    check.equal(p.arrows,v+1);
    for(let i=0;i<45;i++){tick();stepBoss(1/60);}
    check.equal(boss.jam,b);
    passes(shot(b));
    check(arrowMeetsBoss({...shot(b),...seedAt()}));
    check.equal(boss.hits,1);
    for(let i=0;i<238;i++){tick();stepBoss(1/60);}
    check.equal(boss.jam,null);
  }
  console.log('Passed: untouched flight, one refund, all five loads, three staggered contacts, drop, stun, cooldown and all three boss openings.');
}
