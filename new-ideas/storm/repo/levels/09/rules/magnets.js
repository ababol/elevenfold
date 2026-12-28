// The gate gives a moving arrow a charge. Its path, lifetime, ordinary hit,
// pierce and recovery are still handled by stepArrows.
const MAG = {low: 0, high: 106, reach: 88, radius: 160, wind: .46, pull: .43, hold: 2};
let magnets = [];
const CLASH = MAG.wind + MAG.pull;
const storms = Array.from({length: 16}, () => ({age: 10}));
function resetMagnets() {
  magnets = LEVEL.magnets.map((g,id) => ({...g, id, shut:false, away:0, flash:0, call:0}));
  for (const e of storms) e.age = 10;
}
function stepMagnets(dt) {
  const wall = edge(1);
  for (const g of magnets) {
    if (g.boss) {
      // The airborne flower deliberately hovers over its active gate.
      const below = boss.phase === 3 && boss.magnet === g;
      g.shut = !!gate && Math.abs(g.x - gate.x) < 280 ||
        awake() && !below && Math.abs(g.x - boss.x) < 125;
    } else g.shut = g.x < wall || g.x > LINES[LAST] && awake();
    g.away = toward(g.away, g.shut ? 1 : 0, dt*3.6);
    g.flash = Math.max(0, g.flash-dt*1.8);
    g.call = Math.max(0, g.call-dt);
  }
  for (const e of storms) {
    if (e.age>4) continue;
    const before = e.age;
    e.age += dt;
    if (e.count>1 && e.age>=CLASH) {
      // The clamp turns as one rigid assembly, including its point of light.
      const t=e.age-CLASH;
      e.turn=.34*Math.sin(2.8*t)+.18*Math.sin(t*23)*Math.exp(-8*t);
      e.jolt=6*Math.sin(t*60)*Math.exp(-15*t);
      e.bob=13*Math.sin(t*23)*Math.exp(-9*t)+2.5*Math.sin(t*5);
    }
    if (e.count>1 && before < CLASH && e.age >= CLASH && near(e.x)) {
      sfx.jam();
      hit(.045, 3);
    }
  }
}
LEVEL.reset = resetMagnets;
LEVEL.step = dt => { p.was=p.x; stepMagnets(dt); };

// Keep the level's old entry point. A charge is only a tag.
function bend(a,g) {
  a.storm = true;
  if (g.flash < .65 && near(g.x)) sfx.magnet();
  g.flash = 1;
}
LEVEL.fly = (a,dt) => {
  if (a.ghost || !dt) return false;
  for (const g of magnets) {
    if (g.shut || Math.abs(a.x-g.x)>18 && (a.x-g.x)*(a.x+a.vx*dt-g.x)>0) continue;
    // A wall archer's release is above the tips.
    const height = GROUND_Y-a.y;
    if (height<MAG.low || height>(a.ally ? 175 : MAG.high) || a.pole===g.id) continue;
    a.pole = g.id;
    bend(a,g);
  }
  return false;
};
LEVEL.keeps = a => !!a.jam;
LEVEL.arrow = a => {
  if (!a.jam) return false;
  if (boss.phase===1) {
    a.x=a.pinX+Math.sign(a.pinX-boss.x)*boss.bloom*57;
    a.y=a.pinY-11*boss.bloom+Math.sin(a.age*56)*1.8;
  }
  return true;
};

const recruits = [];
const byBearing = (a,b) => a.bearing-b.bearing;
const easeIron = u => u*u*(3-2*u);
function discharge(a,cover=false) {
  a.storm=false;
  let e=storms[0];
  for (const q of storms) if (q.age>e.age) e=q;
  if (e.age<CLASH+MAG.hold+.6) return;
  e.turn=e.jolt=e.bob=0; e.broke=null; e.gold=0;
  e.age=0; e.x=a.x; e.y=a.y; e.cover=cover; e.count=0;
  if (near(a.x)) sfx.magnet();
  if (cover) return;

  // Preserve angular order so the silhouettes don't cross on the way in.
  recruits.length=0;
  let core=null;
  for (const m of mobs) {
    if (m.dead || m.elite || m.storm || m.mode==='flee' || Math.hypot(m.x-e.x,middle(m)-e.y)>MAG.radius) continue;
    if (!core || MOBS[m.kind].hw>MOBS[core.kind].hw) core=m;
    m.bearing=Math.atan2(middle(m)-e.y,m.x-e.x);
    recruits.push(m);
  }
  if (!core) return;
  recruits.sort(byBearing);
  const n=recruits.length-1, r=MOBS[core.kind].hw;
  e.count=n+1;
  e.orbit=Math.max(r+8,n*5.8);
  e.radius=n ? e.orbit+17 : r;
  e.cx=clamp(e.x,edge(1)+e.radius+14,WORLD.max-e.radius);
  // A trio has both small bodies above the large one. Rest its belly near the road.
  e.cy=GROUND_Y-(n===2 ? r+8 : e.radius+5);
  // The target area stays generous. Inside it, seat the small bodies
  // against the metal, allowing for the low back of an anvil.
  const saw=core.kind==='saw', anvil=core.kind==='anvil';
  const rx=saw ? 26 : anvil ? 22 : r*.91;
  const ry=saw ? 19 : anvil ? 14 : MOBS[core.kind].h*.41;
  e.width=rx; e.height=ry;
  let i=0;
  for (const m of recruits) {
    m.storm=storms.indexOf(e)+1;
    m.center=m===core;
    m.angle=m.center ? 0 : -Math.PI+(i++ + .5)*Math.PI*2/n;
    if (!m.center && n===1) m.angle=-Math.PI/2;
    if (!m.center && n===2) m.angle=i===1 ? -2.22 : -.92;
    // The feet point along the normal of the hull. The belly meets the hull.
    m.seatX=m.center ? 0 : rx*Math.cos(m.angle);
    m.seatY=m.center ? 0 : ry*Math.sin(m.angle)-(saw ? 3 : 1);
    m.normal=m.center ? 0 : Math.atan2(rx*Math.sin(m.angle),ry*Math.cos(m.angle));
    m.pullX=m.x; m.pullY=middle(m); m.pullLane=m.lane||0;
    m.sideOfBall=Math.sign(m.x-e.cx) || m.face;
    m.face=-m.sideOfBall;
    m.rollIron=0; m.bursting=false; m.clashed=false;
    m.rim=m.goal=null;
    m.hang=m.ground=false; m.awake=true;
    m.mode='stun'; m.t=CLASH+MAG.hold;
    m.vx=m.vy=0;
  }
}

// Keep the ordinary kill, loot and ownership rules. Only a broken body sheds glass.
function ironDamage(m,n,a) {
  const start=bits.length, first=coins.length;
  damage(m,n,a.x-a.vx,!a.ally,a.by);
  bits.length=start;
  if (m.dead) shatter(m.x,middle(m),2);
  if (!m.bursting) return;
  // Fan the actual dropped coins out from the broken clamp. Do not
  // change the number awarded or the share kept by the archers.
  const e=storms[m.storm-1];
  for (let i=first;i<coins.length;i++) {
    const coin=coins[i], j=e.gold++;
    coin.x=e.cx+6*Math.cos(j*2.4); coin.y=e.cy-5;
    coin.vx=(j%2 ? -1 : 1)*(32+(j*39)%130);
    coin.vy=-195-(j*41)%108;
  }
}
function scatter(m,e,a) {
  m.bursting=!!a;
  m.finisher=a;
  m.release=e.age;
  m.offX=m.x; m.offY=m.y; m.offRoll=m.rollIron;
  m.out=m.center ? -.25 : Math.cos(m.angle);
  if (a) {
    // Send the bottom row skimming across the deck, the crown high.
    const bearing=m.angle+e.turn;
    m.out=m.center ? -.34 : Math.cos(bearing);
    m.rise=m.center ? -108 : Math.sin(bearing)*90-58;
    if (!m.center && Math.abs(m.out)<.35) m.out+=m.out<0 ? -.38 : .38;
  }
  m.toX=clamp(m.x+m.out*(a ? 127 : 60),edge(1)+MOBS[m.kind].hw+14,WORLD.max-24);
}
function gatherIron(m,dt) {
  const e=storms[m.storm-1], t=e.age, h=MOBS[m.kind].h/2;
  const since=t-CLASH;
  if (!m.bursting && since>=MAG.hold && m.release==null) scatter(m,e,null);
  if (m.release!=null) {
    const u=clamp((t-m.release)/(m.bursting ? .26 : .56),0,1);
    const y=GROUND_Y-(MOBS[m.kind].flies ? 82 : 0);
    const travel=m.bursting ? u*(1.55-.55*u) : u;
    m.x=m.offX+(m.toX-m.offX)*travel;
    m.y=m.bursting ? m.offY+m.rise*travel+31*u*u :
      m.offY+(y-m.offY)*u*u-32*Math.sin(Math.PI*u);
    if (m.bursting && m.y>GROUND_Y) m.y=GROUND_Y-(m.y-GROUND_Y)*.73;
    m.rollIron=m.bursting ? m.offRoll-Math.sign(m.out)*travel*5 :
      m.offRoll*(1-u)+Math.sign(m.out)*Math.PI*2*u;
    m.lane=(m.center ? -.24 : .96)*(1-u);
    if (u>=1) {
      if (m.bursting) ironDamage(m,m.hp,m.finisher);
      m.storm=0; m.release=m.finisher=null;
      m.mode='rest'; m.t=.5; m.ground=!MOBS[m.kind].flies;
    }
    return true;
  }
  const lift=easeIron(clamp(t/.31,0,1));
  const u=clamp((t-MAG.wind)/MAG.pull,0,1), k=u*u;
  const squash=1-.18*Math.exp(-12*Math.max(0,since));
  const dx=m.seatX*squash, dy=m.seatY*squash;
  const c=Math.cos(e.turn), s=Math.sin(e.turn);
  const hangX=m.pullX+m.sideOfBall*(m.center ? 8 : 31)*lift;
  const hangY=m.pullY-(MOBS[m.kind].flies ? 16 : 43)*lift;
  m.x=hangX+(e.cx+e.jolt+dx*c-dy*s-hangX)*k;
  m.y=h+hangY+(e.cy-e.bob+dx*s+dy*c-hangY)*k-26*Math.sin(Math.PI*u);
  m.lane=m.pullLane*(1-k)+(m.center ? -.24 : .96)*k;
  // Positive roll puts the feet on the right. Outer feet kick away from the core.
  const roll=(m.center ? 0 : Math.PI/2-m.normal)-e.turn;
  const tilt=m.sideOfBall*.47*lift;
  m.rollIron=tilt+(roll-tilt+Math.PI*2*Math.round((tilt-roll)/(Math.PI*2))+m.sideOfBall*Math.PI*2)*easeIron(u);
  if (since>=0 && !m.clashed) {
    m.clashed=true;
    if (e.count>1 && m.hp>1) m.hp=Math.max(1,m.hp-1);
  }
  return true;
}

function finishArrow(a,m) {
  a.storm=false;
  if (!a.ally && K.blast) blast(a,m);
  if (!a.ally && a.pierce-- >0) return true;
  if (!a.ally && K.back) comeBack(a); else a.gone=true;
  return true;
}
function ironHit(a,r) {
  if (!a.storm) return false;
  for (const m of mobs) {
    if (a.struck?.has(m) || !touches(m,a.x,a.y,r)) continue;
    if (m.elite || m.mode==='flee') { discharge(a); return false; }
    a.struck?.add(m);
    ironDamage(m,a.ally ? a.dmg : K.dmg*(a.fell||a.power||1),a);
    // Pick the centre from those still alive after the arrow itself has hit.
    if (!m.storm) discharge(a);
    return finishArrow(a,m);
  }
  return false;
}
function hitBall(a) {
  for (const m of mobs) {
    if (!m.storm || m.release!=null || a.struck?.has(m)) continue;
    const e=storms[m.storm-1];
    if (e.age<CLASH || Math.hypot(a.x-e.cx,a.y-e.cy)>e.radius+4 && !touches(m,a.x,a.y,4)) continue;
    const amount=a.ally ? a.dmg : K.dmg*(a.fell||a.power||1);
    for (const other of mobs) {
      if (other.storm!==m.storm || other.release!=null || a.struck?.has(other)) continue;
      a.struck?.add(other);
      if (amount>=other.hp) scatter(other,e,a);
      else ironDamage(other,amount,a);
    }
    if (!mobs.some(o=>o.storm===m.storm && o.release==null)) e.broke=e.age;
    if (near(e.cx)) { sfx.jam(); hit(.05,4); }
    return finishArrow(a,m);
  }
  return false;
}
LEVEL.lands = a => {
  if (hitBall(a) || ironHit(a,3)) return true;
  if (!a.storm) return false;
  const x = a.x, y = a.y;
  if (inside(x, y) ||
      rifts.some(r => r.open && Math.hypot(x - r.x, y - floorAt(r.x) + 44) < 34) ||
      beasts.some(b => !b.dead && !b.away && !a.struck.has(b) && Math.abs(x - b.x) < BEASTS[b.kind].hw + 4 &&
        y > b.y - BEASTS[b.kind].top && y < b.y + 6)) discharge(a);
  return false;
};
LEVEL.shot = (s,dt) => {
  if (!s.ally || s.pierce || s.hunts) return false;
  LEVEL.fly(s,dt);
  s.vy+=(s.g||0)*dt; s.x+=s.vx*dt; s.y+=s.vy*dt;
  if (s.g) s.a=Math.atan2(s.vy,s.vx);
  if (!hitBall(s) && !ironHit(s,s.g ? 6 : 4) && s.storm && inside(s.x,s.y)) discharge(s);
  return true;
};
