// Played with the regular movement and bow controls. Start on the normal fight framing.
function take(phase,seconds,x,home,run,jump,shots,dash=[]) {
  return {jump:'boss2',seconds,
    start() {
      magnets=[]; units=[]; mobs=[]; beasts=[]; devBoss(phase);
      cam=(x+home)/2-20-VIEW.w/2; p.x=x; p.face=1; boss.x=boss.home=home;
      if (phase===3) boss.hits=1;
    },
    step(u,dt) {
      p.hp=K.maxHp;
      const at=t=>u>=t-1e-6&&u<t+dt-1e-6;
      for(const key of ['KeyW','KeyA','KeyD']) held.delete(key);
      for(const [a,b,d] of run) if (u>=a && u<b) held.add(d>0?'KeyD':'KeyA');
      for(const t of jump) {
        if (at(t)) press('KeyW');
        if (u>=t && u<t+.49) held.add('KeyW');
      }
      for(const t of dash) if (at(t)) press('Space');
      for(const [t,up] of shots) if (at(t)) { if(up) press('ArrowUp'); press('ArrowRight'); }
    }};
}
var SCENES={
  one:take(1,9.97,5180,5510,[[.13,.83,1],[2.98,3.76,-1],[4.42,5.27,1],[5.53,5.65,1],[7.43,7.74,-1],[7.94,8.13,1]],
    [6.08,7.95],[[6.43],[8.29]],[3.22]),
  two:take(2,11.76,5195,5435,[[.17,.47,-1],[.81,.94,1],[2.48,3.35,1],[4.17,4.41,1],[4.95,5.54,-1],[6.05,6.18,1],[7.77,7.89,1],[9.26,9.95,1]],
    [4.99,5.34,8.48],[[8.83],[10.23,1]]),
  three:take(3,13,5240,5440,[[.29,.94,1],[2.72,3.33,-1],[3.66,4.32,1],[5.57,6.08,-1],[6.79,7.21,1],[8.63,8.75,1],[10.34,10.72,-1],[11.68,12.24,1]],
    [8.76],[[9.12]],[5.78])
};

// Same distance and framing throughout the triptych.
SCENES.shape={
  jump:'boss2',seconds:6,
  start() {
    SCENES.one.start();
    p.x=5230; boss.x=5410;
    cam=5385-VIEW.w/2;
    LEVEL.frame=()=>5385;
    stepBoss=()=>{};
    boss.t=.45;
  },
  step(u) {
    boss.phase=u<1.6?1:u<3.6?2:3;
    boss.t=[.45,3.52,8.94][boss.phase-1];
    boss.bloom=+(boss.phase===3);
    boss.tide=+(boss.phase===2);
    boss.storm=boss.bloom;
    boss.x=[5410,5404,5404][boss.phase-1];
  }
};

