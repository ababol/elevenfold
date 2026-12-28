// Inputs are ordinary taps. The short approach to each shot stops on a position,
// so the film plays the same at different simulation rates.
function runTo(x) {
  held.delete('KeyA'); held.delete('KeyD');
  if (Math.abs(p.x-x)>6) held.add(p.x<x?'KeyD':'KeyA');
}
function iron(kind,x,extra={}) {
  spawnMob(kind,x,{awake:true,sly:true,t:.14,wait:.35,sway:1,...extra});
}
function cue(u,dt,t) { return u+1e-6>=t && u-dt+1e-6<t; }
function highShot() { press('ArrowUp'); press('ArrowRight'); }
function leap(u,dt,t) {
  if(cue(u,dt,t)) {held.add('KeyW');press('KeyW');}
  if(cue(u,dt,t+.55)) held.delete('KeyW');
}
function startCrane(x) {
  mobs=[]; p.x=x; p.face=1; cam=x+46-VIEW.w/2;
  for(const r of rifts) r.sense=40;
}
var SCENES = {
 road:{seconds:10.4,jump:'ring',
   start(){
     startCrane(2470); rifts[0].open=false;
     iron('anvil',2690); iron('rat',2786);
   },
   step(u,dt){
     p.hp=K.maxHp;
     runTo(u<1.38?2530:u<3?2568:u<4?2605:u<4.8?2610:u<7.05?2530:u<9.5?2594:2620);
     if(cue(u,dt,.73)||cue(u,dt,6.48)||cue(u,dt,2.1)||cue(u,dt,2.7)||cue(u,dt,8.35)) highShot();
     if(cue(u,dt,3.8)) {
       iron('rat',2890); iron('anvil',2810); iron('saw',2920,{mode:'walk',t:2.5});
     }
     if(cue(u,dt,4.95)) press('Space');
     leap(u,dt,7.53);
     if(cue(u,dt,7.78)) press('ArrowRight');
   }},
 town:{seconds:10.4,jump:'night4',
   start(){
     startCrane(1712); clock.part='night';clock.light=2;clock.t=0;
     units=units.filter(u=>u.kind==='kip').slice(0,2);
     stand=null; posts();
     for(const u of units) if(u.tower) {
       u.x=u.tower.x; u.lift=deckOf(u.tower); u.y=GROUND_Y-u.lift; u.wait=.65;
     }
     magnets.find(g=>g.x===1880).cool=.46;
     iron('anvil',2790,{wave:true});
     iron('anvil',1888,{wave:true});iron('rat',2010,{wave:true});iron('anvil',1958,{wave:true});
   },
   step(u,dt){
     p.hp=K.maxHp;
     runTo(u<2?1730:u<4?1790:u<7.2?1751:u<9?1805:1845);
     if(cue(u,dt,2.5)||cue(u,dt,6.48)||cue(u,dt,8.32)) highShot();
     if(cue(u,dt,4)) iron('anvil',2050,{wave:true});
     if(cue(u,dt,4.6)) iron('rat',2215,{wave:true});
     leap(u,dt,7.35);
     if(cue(u,dt,7.64)) press('ArrowRight');
   }},
 boss:{seconds:9.2,jump:'boss1',
   start(){
     devBoss(1); startCrane(5160); units=[];
     for(const g of magnets) if(!g.boss && g.x>LINES[LAST]) g.away=1;
     Object.assign(boss,{x:5300,mode:'swatWarn',t:1,turn:3});
   },
   step(u,dt){
     p.hp=K.maxHp;
     runTo(u<.84?5180:u<2?5100:u<5.5?5147:u<7.4?5200:5245);
     if(cue(u,dt,1.04)) press('Space');
     if(cue(u,dt,3.64)) highShot();
     leap(u,dt,5.48);
     if(cue(u,dt,5.59)) press('ArrowRight');
     if(cue(u,dt,7.99)) highShot();
   }}
};
