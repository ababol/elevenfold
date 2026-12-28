// Run from hoist with node src/play.cjs check.
{
  for(const fps of [30,60,120]) for(const [name,scene] of Object.entries(SCENES)) {
    reset(); state='play'; held.clear();
    devJump(scene.jump); scene.start();
    const fight=name==='boss', g=magnets.find(g=>g.x===(fight?5310:2660));
    let count=0, up=0, open=false, last=g.part, hit=false, down=false;
    for(let i=0;i<scene.seconds*fps;i++) {
      scene.step(i/fps,1/fps);
      if (p.aim) check.equal(p.aim.y,0);
      step(1/fps);
      check(!p.hurt && p.hp===K.maxHp,name+' hit at '+i/fps);
      if(last!==g.part && g.part==='lift') {
        count++;
        check.equal(p.arrows,K.quiver);
        check.equal(p.face,name==='both'?-1:1);
      }
      last=g.part;
      if(g.part==='rest') down=true;
      if(g.part==='lift' && !fight && g.t>MAG.snap) {
        up=Math.max(up,mobs.filter(m=>m.hoist?.k===1).length);
        if(mobs.some(m=>m.flash && m.hoist)) hit=true;
      }
      if(bareNow()) open=true;
    }
    check.equal(count,1);
    check(down);
    if(fight) {check(open); check.equal(boss.phase,2);}
    else {check.equal(up,3); check(hit); check(readyCrane(g));}
    console.log(name,fps,'OK');
  }
  // Collision, all five monster kinds and the wall archer's automatic shot.
  devJump('ring');
  const g = magnets.find(o => o.x===2660);
  marks(g.x-130);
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
  mobs=[];
  iron('cog',g.x);
  iron('rat',g.x+40);
  bend({x:g.x-160,y:GROUND_Y-80,kind:'kip'},g);
  const orbit=arrows.at(-1), quiver=p.arrows;
  for(let i=0;i<120 && !orbit.gone;i++) {
    orbit.age+=1/120;
    LEVEL.arrow(orbit,1/120);
  }
  check.equal(g.part,'lift');
  check.equal(p.arrows,quiver);
  console.log('Empty crane, mixed load, stun, cooldown and wall archer OK');
  for(const phase of [1,2,3]) for(const eye of [0,1,2]) {
    devJump('boss1'); devBoss(phase); marks(5180);
    const g=magnets.find(g=>g.x===5310);
    const [x,y]=eyesOf(g)[eye];
    const shot=()=>({mode:'fly',x:x-21,y,vx:520,vy:0,age:.14});
    check(!LEVEL.fly(shot(),.02));
    boss.x=g.x;
    if(phase===2) {
      turnTo('throw'); throwFinger(); stepFingers(.16);
    } else turnTo('stuck');
    check(LEVEL.pull(g));
    check(LEVEL.fly(shot(),.02));
    for(let i=0;i<80;i++) {stepMagnets(1/120); stepBoss(1/120);}
    check.equal(boss.jam,g); check(bareNow());
    for(const f of boss.fingers) {
      check.equal(f.mode,'caught');
      check.equal(f.x,g.x+(f.n-2)*17);
      check.equal(f.y,craneY(g)+22);
    }
    for(let i=0;i<510;i++) {stepMagnets(1/120); stepBoss(1/120);}
    check(!boss.jam);
    check.equal(g.part,'rest');
  }
  console.log('All three eyes in each phase, fingertip spacing, timeout and release OK');
}
