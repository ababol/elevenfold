// The crane. Positions and phase times are shared by aiming, collision and the picture.
// Every crane has three eyes: a high one on its bell and one at the height of her bow on each side, so a straight shot is always enough (Arnaud, 2026-12-28).
const MAG = {eye: 148, high: 182, radius: 21, low: 22, lowRadius: 17, side: 88, sideBoss: 100, span: 114, wind: .28, snap: .7, hold: 2, rest: 2.45};
const craneY = g => GROUND_Y - (g.boss ? MAG.high : MAG.eye);
const sideOf = g => g.boss ? MAG.sideBoss : MAG.side;
const eyesOf = g => [[g.x, craneY(g), MAG.radius], [g.x - sideOf(g), GROUND_Y - MAG.low, MAG.lowRadius], [g.x + sideOf(g), GROUND_Y - MAG.low, MAG.lowRadius]];
let magnets = [];
function resetMagnets() {
  magnets = LEVEL.magnets.map((g,id) => ({...g, id, shut:false, away:0, call:0, flash:0,
    part:'ready', t:0, cool:0, cover:false, clanks:0, kick:0}));
}
const underCrane = (m,g) => !m.dead && !m.elite && !m.hoist && m.mode !== 'flee' &&
  m.y >= craneY(g) + 15 && Math.abs(m.x-g.x) <= MAG.span;
// While the hand throws its fingers its cranes wait, their eyes dark: an early arrow must not use one up on a monster.
const readyCrane = g => !g.shut && g.part === 'ready' && g.away < .04 && !(g.boss && boss.mode === 'throw');

// Catch the load at switch-on, including charging saws. Number the places left to right
// so the monsters keep their order and do not cross through each other.
function energise(g, rung) { // rung: the hand's free finger was hit, and the crane takes it even out of its rest
  if (!rung && !readyCrane(g)) return false;
  const cover = rung || LEVEL.pull(g), load = mobs.filter(m => underCrane(m,g)).sort((a,b) => a.x-b.x);
  if (!cover && !load.length) return false;
  for (const m of mobs) if (m.hoist?.id === g.id) Object.assign(m.hoist,{x:m.x,y:m.y}); // what already hangs there goes on from where it is
  g.cover = cover;
  g.t = 0;
  g.part = 'lift';
  secureLoad(g,load);
  if (cover) LEVEL.inWrist(g);
  if (near(g.x)) { sfx.magnet(); burst(g.x,craneY(g),['#82ffef','#fff'],10,105); }
  return true;
}
// Height of each iron back in the hanging pose, in px.
const IRON_BACK = {rat:17, cog:13, anvil:27, saw:57, bat:15};
const clankAt = (g,i) => MAG.snap - .12*(g.clanks-1-i);
function secureLoad(g,load) {
  g.clanks = g.cover ? 2 : Math.min(3,load.length);
  load.forEach((m,i) => {
    const row = Math.floor(i/3), col = i%3, count = Math.min(3,load.length-row*3);
    // Give an adjacent saw's open jaws a little extra clearance.
    const inset = count===3 && col===1 && load[i+1].kind==='saw' ? -4 : 0;
    const dx = (col-(count-1)*.5)*(count===2 ? 43 : 39) + inset;
    const dy = IRON_BACK[m.kind]*(m.tough ? 1.1 : 1);
    m.hoist = {id:g.id, x:m.x, y:m.y, dx, dy:Math.min(96, row*40+dy),
      at:clankAt(g,Math.min(col,g.clanks-1)), phase:i*2.4, k:0};
    m.rim = m.goal = null;
    m.awake = true;
    m.hang = false;
    m.lane = m.vx = m.vy = 0;
    m.mode = 'stun'; m.t = 1;
  });
}

function liftedMob(m,dt) {
  const h = m.hoist, g = magnets[h.id];
  m.ground = false;
  m.mode = 'stun'; m.t = 1;
  if (g && g.part === 'lift') {
    const u = clamp((g.t-MAG.wind)/(h.at-MAG.wind),0,1);
    h.k = u*u*(3-2*u);
    m.lane = -1.25*h.k;
    // Accelerate into the plate, then share its exact motion on each impact.
    const goal = GROUND_Y - 20*craneHeight(g) + 20.8 + h.dy;
    m.x = h.x + (g.x+h.dx-h.x)*h.k;
    m.y = h.y + (goal-h.y)*u*u;
    m.vx = m.vy = 0;
  } else {
    h.k = Math.max(0,h.k-dt*3); m.lane = -1.25*h.k;
    m.vy += 1360*dt;
    m.y += m.vy*dt;
    m.x += h.dx*.65*dt;
    if (m.y >= GROUND_Y) {
      m.y = GROUND_Y; m.ground = true; m.hoist = null; m.vy = 0; m.t = 1.65;
      damage(m,3,g?.x ?? m.x,near(m.x));
      if (near(m.x)) { burst(m.x,m.y-3,['#ffce77','#fff'],8,118); sfx.block(); }
    }
  }
  return true;
}

function craneEase(a,b,t) {
  const x = clamp((t-a)/(b-a),0,1);
  return x*x*(3-2*x);
}
// The bell and its load share one cable length (in metres).
function craneHeight(g) {
  const h = (g.boss ? MAG.high : MAG.eye)/20, t = g.t;
  if (g.part !== 'lift') return h + (g.cover && g.part==='rest' ? 1.84*(1-craneEase(.15,.65,t)) : 0);
  const nod = craneEase(0,.27,t)-craneEase(.31,.6,t);
  const haul = g.cover ? 1.84*craneEase(.35,.8,t) : .24*(craneEase(.33,.56,t)-craneEase(.6,.91,t));
  return h - 1.08*nod + haul + g.kick;
}
function restCrane(g) { g.part = 'rest'; g.t = 0; g.kick = 0; }
function stepMagnets(dt) {
  if (!dt) return;
  const wall = edge(1);
  for (const g of magnets) {
    g.shut = g.boss ? !!gate && Math.abs(g.x-gate.x)<280 : g.x<wall || g.x>LINES[LAST] && awake();
    g.away = toward(g.away,g.shut ? 1 : 0,dt*1.6);
    g.call = Math.max(0,g.call-dt); g.cool -= dt;
    g.flash = Math.max(0,g.flash-3*dt);
    const was = g.t;
    g.t += dt;
    if (g.part === 'lift') {
      if (was < MAG.wind && g.t >= MAG.wind) {
        // Include enemies that ran under the descending bell during the wind-up.
        secureLoad(g,mobs.filter(m => m.hoist?.id === g.id || underCrane(m,g)).sort((a,b) => a.x-b.x));
      }
      g.kick = 0;
      for (let i=0;i<g.clanks;i++) {
        const at = clankAt(g,i), age = g.t-at;
        if (age<0 || age>.34) continue;
        g.kick += .25*Math.exp(-age*17)*Math.sin(age*48);
        if (was<at && near(g.x)) {
          sfx.jam();
          if (i===g.clanks-1) hit(.043,3);
        }
      }
      if (g.shut || (g.cover ? g.t >= MAG.wind && boss.jam !== g : g.t >= MAG.snap+MAG.hold)) restCrane(g);
    } else if (g.part === 'rest') {
      if (g.t >= MAG.rest) { g.part = 'ready'; g.t = 0; g.cover = false; }
    } else if (!g.boss && readyCrane(g) && g.cool<=0 && clock.part==='night' && g.x>wall && g.x-wall<250) {
      const u = units.find(u => !TROOPS[u.kind].melee && !TROOPS[u.kind].siege && u.lift>20 && Math.abs(u.x-wall)<145);
      if (u && mobs.filter(m => underCrane(m,g)).length >= 2) {
        bend(u,g);
        g.cool = 1;
      }
    }
  }
}

// Only the wall archer's dedicated shot follows this short arc.
function bend(u,g) {
  const x = u.x+8, y = u.y-24, time = Math.hypot(g.x-x,craneY(g)-y)/620;
  const vx = (g.x-x)/time, vy = (craneY(g)-y)/time-250*time;
  arrows.push({x,y,vx,vy,a:Math.atan2(vy,vx),age:0,mode:'orbit',ally:true,crane:g.id,time,struck:new Set()});
  u.mode = 'loosed'; u.t = .2; u.lob = {vx,vy}; u.face = 1;
  u.wait = TROOPS[u.kind].wait;
  if (near(x)) sfx.troop();
}
LEVEL.keeps = a => a.mode==='orbit';
LEVEL.arrow = (a,dt) => {
  if (!LEVEL.keeps(a)) return false;
  a.x += a.vx*dt; a.y += (a.vy+250*dt)*dt; a.vy += 500*dt;
  a.a = Math.atan2(a.vy,a.vx);
  if (a.age>=a.time) { energise(magnets[a.crane]); a.gone = true; }
  return true;
};
// Sweep the actual segment through the eyes. A miss or an empty field changes nothing.
LEVEL.fly = (a,dt) => {
  if (a.ghost || a.free || !dt) return false;
  if (LEVEL.spare(a,dt)) { a.gone = true; p.arrows++; return true; }
  for (const g of magnets) {
    if (!readyCrane(g)) continue;
    const seen = eyesOf(g).some(([x,y,r]) => {
      const dx = x-a.x, dy = y-a.y, t = clamp((dx*a.vx+dy*a.vy)/(a.vx*a.vx+a.vy*a.vy || 1),0,dt);
      return Math.hypot(dx-a.vx*t,dy-a.vy*t) <= r;
    });
    if (!seen || !energise(g)) continue;
    a.gone = true; p.arrows++;
    return true;
  }
  return false;
};
LEVEL.reset = resetMagnets;
LEVEL.step = dt => { p.was = p.x; stepMagnets(dt); };
