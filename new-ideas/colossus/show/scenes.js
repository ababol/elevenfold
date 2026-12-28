// Inputs in seconds. KeyW is held through the ascent. Each shot starts at
// the bow, and only the game's collision check can score a hit.
function take(part, seconds, x, lead, moves, keys) {
  let index;
  return {
    seconds, jump:'boss2', near:.57,
    start() {
      setLodePart(part,x);
      p.x = x-lead;
      p.face = 1;
      cam = (p.x+boss.x)/2 - VIEW.w/2;
      p.hp = K.maxHp;
      units = []; mobs = []; arrows = [];
      boss.hits = part===3 ? 1 : 0;
      index = 0;
    },
    hold() { boss.paused = true; },
    step(u) {
      p.hp = K.maxHp;
      boss.paused = false;
      for (const [k, intervals] of Object.entries(moves)) {
        if (intervals.some(([a,b])=>u>=a && u<b)) held.add(k);
        else held.delete(k);
      }
      while (index<keys.length && u>=keys[index][0]) {
        const [, ...chord] = keys[index++];
        chord.forEach(k=>press(k));
      }
    }
  };
}
var SCENES = {
  one: take(1,9.2,5480,313,{
    KeyD:[[.3,.8],[5.3,5.75],[6.68,7.36]], KeyA:[[3.48,3.87],[8.31,8.65]],
    KeyW:[[5.78,6.1]]
  },[[3.5,'Space'],[5.78,'KeyW'],[5.98,'ArrowRight'],[7.68,'ArrowUp','ArrowRight']]),
  two: take(2,11.8,5390,116,{
    KeyA:[[1.02,1.68],[4.15,4.68]], KeyD:[[6.16,7.11]],
    KeyW:[[6.21,6.7],[9.06,9.52]]
  },[[6.21,'KeyW'],[6.38,'Space'],[9.06,'KeyW'],[9.48,'ArrowRight'],[10.55,'ArrowUp','ArrowRight']]),
  three: take(3,14,5370,105,{
    KeyD:[[.65,1.03],[2.15,3.04],[7.72,7.85],[10.5,10.82]],KeyA:[[3.56,4.59],[5.65,6.71]],
    KeyW:[[8.92,9.42]]
  },[[6.05,'Space'],[8.92,'KeyW'],[9.31,'ArrowRight']])
};

// Three held poses at a common distance for the contact sheet.
SCENES.shape = {
  seconds: 6, jump: 'boss2',
  start() {
    units = []; mobs = []; p.x = 5240;
    setLodePart(1,5400);
    cam = 5328-VIEW.w/2;
  },
  hold() { boss.paused = true; },
  step(u) {
    boss.paused = true;
    boss.phase = u<2 ? 1 : u<4 ? 2 : 3;
    boss.u = [5.82,4.67,8.85][boss.phase-1];
    boss.open = +(boss.phase!==2);
    boss.tide = +(boss.phase===2);
    boss.storm = +(boss.phase===3);
  }
};
