function waveAt(x, kinds) {
  // These rats carry stolen coins in the ordinary loot bag.
  for (const [k,d,t=.14] of kinds) spawnMob(k,x+d,{
    awake:true,wave:clock.part==='night',sly:true,tricked:true,t,wait:0,bag:k==='rat' ? 3 : 0
  });
}
function perform(u,dt,keys,from,to,jumps) {
  p.hp=K.maxHp;
  for (const [t,key] of keys) if (u>=t-1e-7 && u-dt<t-1e-7) press(key);
  for (const [key,time] of [['KeyD',from],['KeyA',to],['KeyW',jumps]]) {
    if (time?.some(([a,b])=>u>=a && u<b)) held.add(key); else held.delete(key);
  }
}
var SCENES = {
 road:{seconds:10.45,jump:'birds',
   start(){
     mobs=[];units=[];p.x=3132;p.face=1;cam=3260-VIEW.w/2;LEVEL.frame=()=>p.x+95;rifts[0].open=false;run.gear.weapon=5;equipChanged();
     waveAt(3462,[['anvil',0],['rat',152],['bat',-138,1.65]]);
   },
   step(u,dt){
     if (u>=4.92-1e-7 && u-dt<4.92-1e-7) {
       waveAt(3932,[['saw',0],['bat',-251,2.4],['bat',-195,2.4],['bat',-16,.46],
                    ['rat',88],['cog',132],['rat',166]]);
     }
     perform(u,dt,[[1,'ArrowRight'],[3.36,'ArrowRight'],[5.08,'Space'],[6.28,'ArrowRight'],[8.68,'ArrowRight']],
       [[0,.5],[3.68,4.88],[5,5.77],[8.49,8.71],[9.42,10.36]]);
     // Hold the final draw long enough to see the loaded bow before release.
     if (u>=8.68-1e-7 && u-dt<8.68-1e-7 && p.aim) p.aim.wait=.285;
   }},
 town:{seconds:10.5,jump:'night4',
   start(){
     mobs=[];units=units.filter(u=>u.kind==='kip').slice(0,4); posts();
     Object.assign(clock,{part:'night',light:2,queue:[],t:0});
     p.x=1702;p.face=1;cam=1770-VIEW.w/2;LEVEL.frame=()=>p.x+85;
     // The archers already have full purses, so the volley drops its loot.
     units.forEach((v,i)=>{ v.wait=i ? 8.35 : 1; v.coins=TUNE.carry.other; });
     run.gear.weapon=5; equipChanged();
     waveAt(2040,[['anvil',0],['rat',166],['bat',128],['cog',202]]);
   },
   step(u,dt){
     clock.out=0; if (u<8.35 && u>1.82) for (const v of units) v.wait=8.35-u;
     if (u>=4.15-1e-7 && u-dt<4.15-1e-7)
       waveAt(2105,[['anvil',0],['bat',-213,2.8],['bat',106],['rat',209],['cog',242],['rat',270]]);
     perform(u,dt,[[3.85,'ArrowRight'],[4.84,'KeyW'],[6.21,'ArrowRight']],
       [[.45,.86],[2.78,3.01],[4.88,5.26],[7.5,7.77],[9,9.7]],[[5.57,6.03]],[[4.84,5.36]]);
   }},
 boss:{seconds:8.6,jump:'boss1',
   start(){
     devBoss(1);mobs=[];units=[];p.x=5140;p.face=1;cam=5282-VIEW.w/2;
     Object.assign(boss,{x:5464,turn:3,mode:'come',t:1.6,call:14});
   },
   step(u,dt){
     perform(u,dt,[[1.04,'KeyW'],[3.83,'KeyW'],[3.96,'ArrowRight'],[5.14,'KeyW'],[5.32,'ArrowRight'],[6.88,'KeyW'],[7.05,'ArrowRight']],
       [[0,.66],[3.32,3.8],[4.77,5.04],[6.02,6.65]],[[1.1,1.52]],[[1,1.62],[3.82,4.38],[5.1,5.68],[6.8,7.44]]);
   }}
};
