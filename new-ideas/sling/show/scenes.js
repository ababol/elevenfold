// Inputs are edge triggered, including when a frame is longer than usual.
var cueTime;
function cues(u, events) {
  for (const [t, action] of events) if (cueTime < t && u >= t) {
    if (typeof action === 'function') action();
    else if (action[0] === '-') held.delete(action.slice(1));
    else if (action[0] === '+') held.add(action.slice(1));
    else press(action);
  }
  cueTime = u;
  p.hp = K.maxHp;
}
function stageSella(x) {
  held.clear(); cueTime = -1; mobs = [];
  p.x = x; p.y = GROUND_Y; p.face = 1; p.vx = p.vy = 0;
}
function iron(kind, x, t=0) {
  spawnMob(kind, x, {awake:true, wave:clock.part==='night', sly:true, t, wait:t, sway:0});
}
var SCENES = {
  road: {
    seconds:9.6, jump:'ring',
    start() {
      stageSella(1625); units=[];
      iron('rat',2115); iron('cog',2160);
      iron('bat',2890);
      for (const x of [2950,3090,3190]) {
        iron('anvil',x);
        mobs.at(-1).hp=4;
      }
    },
    step(u) { cues(u, [
      [0,'+KeyD'],[.46,'-KeyD'],[1,'ArrowRight'],
      [2.28,'+KeyD'],[2.48,'KeyW'],[2.48,'+KeyW'],[2.68,'-KeyW'],[4.25,'-KeyD'],
      [4.58,'ArrowRight'],[5.95,'+KeyA'],[6.08,'-KeyA'],
      [6.48,'+KeyD'],[6.61,'-KeyD'],[6.93,'ArrowRight'],[7.16,'ArrowRight'],[8.26,'+KeyD'],[9.22,'-KeyD']
    ]); }
  },
  town: {
    seconds:8, jump:'night4',
    start() {
      stageSella(1675);
      cam=1721-VIEW.w/2;
      clock.part='night'; clock.t=1; clock.light=2; clock.queue=[];
      units=units.filter(u=>u.kind==='kip').slice(0,3); stand=null;
      for (const u of units) {
        u.x=u.post; u.lift=deckOf(u.tower); u.y=GROUND_Y-u.lift; u.wait=0;
      }
      iron('anvil',1926); iron('cog',1998); iron('rat',2034);
      iron('bat',2180); iron('saw',2500);
    },
    step(u) { cues(u, [
      [0,'+KeyD'],[.16,'-KeyD'],[1.6,'ArrowRight'],[2.70,'+KeyA'],[2.98,'-KeyA'],
      [3.9,'+KeyD'],[4.18,'-KeyD'],
      [4.25,()=>{ iron('saw',2030); iron('rat',2090); }],
      [4.58,'ArrowRight'],[5.66,'+KeyA'],[5.86,'-KeyA'],
      [5.92,()=>iron('bat',2118)],[6.23,'+KeyD'],[6.49,'-KeyD'],
      [7.06,'ArrowRight'],[7.22,'ArrowRight']
    ]); }
  },
  boss: {
    seconds:9.8,jump:'boss1',
    hold() { cam=5285-VIEW.w/2; p.x=5200; boss.t=1.6; },
    start() {
      devBoss(1); stageSella(5200); units=[];
      cam=5285-VIEW.w/2; boss.x=5410;boss.mode='come';boss.turn=3;boss.t=1.6;
    },
    step(u) { cues(u, [
      [0,'+KeyD'],[.36,'-KeyD'],[1.03,'+KeyA'],[1.07,'KeyW'],[1.07,'+KeyW'],
      [1.32,'-KeyW'],[1.47,'-KeyA'],[2.6,'+KeyD'],[2.83,'-KeyD'],
      [4.18,'ArrowRight'],[5.6,'+KeyA'],[5.84,'-KeyA'],[6.39,'ArrowRight'],
      [7.6,'+KeyD'],[7.86,'-KeyD'],[8.09,'ArrowRight']
    ]); }
  }
};
