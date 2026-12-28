// Inputs only after the opening marks.
function runTo(x) {
  held.delete('KeyA'); held.delete('KeyD');
  if (Math.abs(p.x-x)>6) held.add(p.x<x?'KeyD':'KeyA');
}
function iron(kind,x) {
  spawnMob(kind,x,{awake:true,sly:true,home:x<2660,t:.14,wait:.35,sway:1});
}
function cue(u,dt,t) { return u+1e-6>=t && u-dt+1e-6<t; }
function leap(u,dt,t) {
  if(cue(u,dt,t)) {held.add('KeyW');press('KeyW');}
  if(cue(u,dt,t+.55)) held.delete('KeyW');
}
function marks(x,face=1) {
  units=[]; mobs=[]; beasts=[]; boss.call=99;
  p.x=x; p.face=face; cam=x+46*face-VIEW.w/2;
  for(const r of rifts) r.sense=40;
  rifts[0].open=false;
}
var SCENES = {
 road:{seconds:9.4,jump:'ring',near:.65,
   start(){
     marks(2440);
     iron('anvil',2816); iron('rat',2850); iron('cog',3034);
   },
   step(u,dt){
     p.hp=K.maxHp;
     runTo(u<2.82?2490:u<4.8?2545:u<6.45?2520:u<8.15?2610:2780);
     if(cue(u,dt,2.18)||cue(u,dt,3.60)||cue(u,dt,4.61)||cue(u,dt,5.86)||cue(u,dt,6.25)) press('ArrowRight');
     leap(u,dt,3.27); leap(u,dt,4.28);
   }},
 both:{seconds:7.6,jump:'ring',
   start(){
     marks(2870,-1);
     iron('cog',2585); iron('rat',2515); iron('anvil',2548);
   },
   step(u,dt){
     p.hp=K.maxHp;
     runTo(u<2?2820:u<4?2770:2730);
     if(cue(u,dt,1.36)||cue(u,dt,2.78)||cue(u,dt,3.79)) press('ArrowLeft');
     leap(u,dt,2.45); leap(u,dt,3.46);
   }},
 boss:{seconds:8.2,jump:'boss1',
   start(){
     devBoss(1); marks(5270);
     boss.x=5510;
     for(const g of magnets) if(!g.boss && g.x>LINES[LAST]) g.away=1;
   },
   step(u,dt){
     p.hp=K.maxHp;
     if(boss.mode==='raise' && boss.t>.84 && p.x>5260) {held.add('KeyA');press('Space');}
     runTo(u<2.1?5310:u<4.2?5098:u<6.2?5174:5260);
     if(cue(u,dt,3.78)||cue(u,dt,5.12)||cue(u,dt,6.12)) press('ArrowRight');
   }}
};
