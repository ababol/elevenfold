// Inputs relative to the hand, so a hit pause cannot eat the next arrow.
function take(phase,seconds,x,home,play) {
  let prev, time;
  return {jump:'boss2',seconds,
    start() {
      units=[]; mobs=[]; beasts=[]; devBoss(phase);
      let seed=127;
      Math.random=()=>boss.mode==='float'?.115:boss.mode==='play' && boss.t>3.1?.8:((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      p.x=x; p.face=1; boss.call=99; boss.x=boss.was=home;
      cam=x+55-VIEW.w/2;
      if(phase===3) {boss.tide=1; boss.big=boss.storm=0; boss.hover=HAND.seedY; boss.bloom=1; turnTo('rise');}
      if(phase===2) {boss.tide=0; boss.hover=HAND.seedY; boss.bloom=1; turnTo('drink');}
      prev=''; time=-1;
    },
    step() {
      p.hp=K.maxHp;
      const b=boss,t=b.t;
      if(b.mode!==prev || t<time) time=-1;
      held.delete('KeyA'); held.delete('KeyD');
      const once=s=>t>=s && time<s;
      const run=d=>held.add(d>0?'KeyD':'KeyA');
      const shot=s=>{if(once(s)) press('ArrowRight');};
      play(b,t,run,once,shot);
      prev=b.mode; time=t;
    }};
}
var SCENES={
  one:take(1,13,5050,5290,(b,t,run,once,shot)=>{
    if(b.mode==='raise' && t>(b.quick?.48:.83)) run(b.quick?-1:1);
    if(b.mode==='slam') run(b.quick?-1:1);
    if(b.mode==='stuck' && b.turn===1 && t>1.3 && t<2.04) run(1);
    if(b.mode==='stuck' && b.turn===2) {if(t<.35) run(-1); shot(.56);}
    if(b.mode==='held') {shot(.94);shot(1.68);}
  }),
  two:take(2,12.25,5145,5310,(b,t,run,once,shot)=>{
    if(b.mode==='drink') {
      if(t>.31 && t<.69) run(-1);
      if(t>2.44 && t<2.82) run(1);
    }
    if(b.mode==='throw') {
      if(t>.18 && t<1.38) run(1);
      if(t>=1.38) run(-1);
      if(once(.45)||once(1.62)) press('Space');
    }
    if(b.mode==='bare') shot(.59);
    if(b.mode==='held') {shot(1.02);shot(2);}
  }),
  three:take(3,13.6,5191,5310,(b,t,run,once,shot)=>{
    if(b.mode==='play') {
      // If the left key goes first, cut inside it. Otherwise pass outside.
      if(b.run[0].includes(0)) { if(t>.45 && t<1.26) run(-1); }
      else if(t<1.13) run(-1);
      else if(t>b.run.length*TUNE.boss.beat+.45 && p.x<keyX(0)-5) run(1);
    }
    if(b.mode==='chord' && t>.15 && p.x<keyX(b.hole)-5) run(1);
    if(b.mode==='stuck' && once(.798)) press('ArrowUp');
    if(b.mode==='held') {if(t>.09 && p.x>b.at-158) run(-1); shot(1.14);shot(2.12);}
  }),
  end:take(3,8.35,5310,5310,(b,t,run,once,shot)=>{
    if(b.mode==='stuck' && once(.798)) press('ArrowUp');
    if(b.mode==='held') {if(t>.09 && p.x>b.at-119) run(-1); shot(1.28);}
  })
};
const endingStart=SCENES.end.start;
SCENES.end.start=()=>{
  endingStart();
  Object.assign(boss,{tide:0,big:1,storm:1,bloom:0,hits:2,hover:HAND.floatY,hole:2,at:5310});
  turnTo('chord'); boss.t=TUNE.boss.chord-.45;
  for(let n=0;n<5;n++) if(n!==boss.hole) {press1(n,.45); keys.at(-1).last=true;}
};

// Start each chord just before impact, with Sella already on the safe key.
for(let hole=0;hole<5;hole++) SCENES['hole'+hole]={
  jump:'boss3',seconds:2,
  start(){
    units=[]; mobs=[]; beasts=[]; devBoss(3);
    Object.assign(boss,{x:5310,at:5310,call:99,hole});
    p.x=keyX(hole); p.face=hole>2?-1:1;
    cam=5310-VIEW.w/2;
    turnTo('chord'); boss.t=TUNE.boss.chord-.6;
    for(let n=0;n<5;n++) if(n!==hole) {press1(n,.6);keys.at(-1).last=true;}
  },
  step(){p.hp=K.maxHp;}
};
