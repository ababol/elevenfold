reset();
devJump('birds');
mobs=[]; units=[]; p.x=2050;
const dt=1/60;
function testFlight(vx,vy,enabled) {
  arrows=[]; shots=[];
  for(const g of magnets) g.shut=!enabled;
  const a={mode:'fly',x:2140-Math.sign(vx)*60,y:260,vx,vy,a:0,age:0,struck:new Set()};
  arrows.push(a);
  for(let i=0;i<28;i++) stepArrows(dt);
  assert.equal(!!a.storm,enabled);
  return [a.x,a.y,a.vx,a.vy,a.age,a.mode,a.gone];
}
for(const vx of [520,-650]) for(const vy of [-60,0,45])
  assert.deepEqual(testFlight(vx,vy,true),testFlight(vx,vy,false));
arrows=[];
for(const k of ['anvil','saw','bat','rat','cog']) spawnMob(k,2280+12*mobs.length,{awake:true});
spawnMob('rat',2500);
const targets9=mobs.slice();
const testShot={x:2250,y:290,vx:520,vy:0,mode:'fly',age:.25,storm:true,pierce:0,struck:new Set()};
arrows.push(testShot);stepArrows(dt);
assert(testShot.gone);
assert(targets9.slice(0,5).every(m=>m.storm));
assert(!targets9[5].storm);
function advanceIron(frames){
  for(let i=0;i<frames;i++) {
    stepMagnets(dt);
    for(const m of [...mobs]) if(m.storm) stepMob(m,dt);
  }
}
advanceIron(55);
assert.equal(targets9[0].hp,3);
assert.equal(targets9[1].hp,4);
assert(targets9.slice(0,5).every(m=>!m.dead));
const victim=targets9[1], place=storms[victim.storm-1].cx;
assert(Math.abs(victim.x-place)>1); // the whole clamp jolts
advanceIron(117);
assert(Math.abs(victim.x-place)<.01);assert(victim.storm);
assert(targets9.slice(0,5).every(m=>m.release==null));
advanceIron(3);
assert(victim.release>0);
advanceIron(36);
assert(!victim.storm);
assert.equal(victim.mode,'rest');
assert.equal(victim.y,GROUND_Y);
mobs=[];
for(const k of ['saw','bat','cog','rat','bat','rat','cog']) spawnMob(k,2280+12*mobs.length,{awake:true});
const ball=mobs.slice();
discharge({x:2280,y:290});
advanceIron(60);
assert(ball.every(m=>m.storm && Number.isFinite(m.rollIron)));
assert(new Set(ball.slice(1).map(m=>m.angle)).size===6);
const clampEvent=storms[ball[0].storm-1];
function checkContact(group) {
  const centre=group.find(m=>m.center);
  for(const m of group) {
    if(m===centre) continue;
    const dx=Math.abs(m.x-centre.x), dy=Math.abs(middle(m)-middle(centre));
    assert(dx<MOBS[centre.kind].hw+MOBS[m.kind].hw);
    assert(dy<(MOBS[centre.kind].h+MOBS[m.kind].h)/2);
  }
}
checkContact(ball);
ball[3].bag=3;
const previousGold=coins.length;
const follow={x:2270,y:290,vx:520,vy:0,mode:'fly',age:.25,power:4,pierce:0,struck:new Set()};
arrows=[follow];stepArrows(dt);
assert(follow.gone && ball.every(m=>m.bursting));
advanceIron(18);
assert(ball.every(m=>m.dead));
assert.equal(coins.length-previousGold,clampEvent.gold);
assert(clampEvent.gold>=3 && clampEvent.broke>CLASH);
for(const count of [2,3]){
  mobs=[];
  for(const kind of ['anvil','rat','bat'].slice(0,count)) spawnMob(kind,2280+30*mobs.length,{awake:true});
  discharge({x:2280,y:290});
  advanceIron(54);
  for(let f=0;f<119;f++) { checkContact(mobs); advanceIron(1); }
}
console.log('Pass: contact during sway for pairs and trios, seven-body slam, shared hit and coin payout.');
for(const phase of [1,2,3]){
  devJump('boss1'); devBoss(phase);mobs=[];units=[];
  boss.x=phase===3?5354:5464;boss.magnet=magnets.find(g=>g.x===5310);boss.hover=96;
  openUp();p.x=5220;
  const a={x:5240,y:234,vx:520,vy:0,a:0,mode:'fly',age:0,struck:new Set()};
  arrows=[a];
  for(let i=0;i<35;i++) stepArrows(dt);
  assert(boss.jam===a);assert(LEVEL.keeps(a));
  unjam();assert.equal(a.mode,'home');
}
console.log('Pass: unchanged flight in both directions, five iron kinds, radius, shield, damage, release, three boss covers and arrow return.');
devJump('night4');
units=[];mobs=[];arrows=[];shots=[];
spawnMob('anvil',1910,{awake:true});
spawnMob('bat',1930,{awake:true});
const ally={x:1740,y:182,vx:460,vy:254,g:430,ally:true,dmg:1};
shots.push(ally);
for(let f=0;f<26;f++) stepArrows(dt);
assert(ally.gone && mobs.every(m=>m.storm));
assert.equal(mobs[0].hp,4);
console.log('Pass: wall arrow through the gate discharges on contact.');
