// Coordinates at the block are measured from her planted feet, +z forward.
const PI = Math.PI, mix = (a,b,t) => a + (b-a)*t;
export const TALL = .28, HEAD = .42, AWAY = .575, TURN = .85;
export function newWood(T, {block, axe, log, half}, top) {
  const V = () => new T.Vector3(), Q = () => new T.Quaternion(), root = new T.Group(), spot = V(), fire = V();
  const a = V(), b = V(), c = V(), origin = V(), q = Q(), r = Q(), m = new T.Matrix4(), e = new T.Euler();
  // Shorten just the unused tail below the wrapping. Keep the two
  // grip points and the full working length of the axe.
  const reshaped = new Set();
  axe.traverse(o => {
    const pos = o.geometry?.attributes.position;
    if (!pos || reshaped.has(pos)) return;
    reshaped.add(pos);
    for (let i=0;i<pos.count;i++) if (pos.getY(i)<0) pos.setY(i,pos.getY(i)*.68);
  });
  const pile = [log.clone(), log.clone()], halves = [half, half.clone()], Y = V().set(0,1,0);
  // Both pieces share the same bark and end grain. Leave the ink alone.
  const fuel = [];
  half.traverse(o => {
    if (o.isMesh && !o.userData.noInk) fuel.push({colour:o.material.color, fresh:o.material.color.clone()});
  });
  const char = new T.Color(.31,.094,.026);
  for (const g of halves) g.visible = false;
  root.add(block, axe, log, ...halves, ...pile);
  const smooth = T.MathUtils.smoothstep, peak = t => Math.sin(PI*t);
  let s, turn, state = 'stack', crack = 0, fall = 0, flight = 0;
  const place = (v, x, y, z, angle = turn) => v.set(x,y,z).applyAxisAngle(Y,angle).add(origin);
  const centre = (g, v, rot) => {
    g.quaternion.copy(rot);
    g.position.copy(v).addScaledVector(b.copy(Y).applyQuaternion(rot), -TALL/2);
  };
  const toss = halves.map(() => ({p:V(), q:Q(), hand:V()}));
  const edge = V(), stack = V();
  /* ---------- chips and sparks ---------- */
  const fly = (n, size, how) => { const g = new T.BufferGeometry(), at = new Float32Array(n * 3).fill(-9), col = new Float32Array(n * 3); g.setAttribute('position', new T.BufferAttribute(at, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); const o = new T.Points(g, new T.PointsMaterial({size, vertexColors: true, transparent: true, depthWrite: false, ...how})), bits = Array.from({length: n}, () => ({v: V(), left: 0})); o.frustumCulled = false; o.visible = false; root.add(o); let next = 0;
    return {o, burst(k, x, y, z, make) { for (; k--; next = (next + 1) % n) { const p = bits[next]; at.set([x, y, z], next * 3); make(p); col.set(p.c, next * 3); } o.visible = true; },
      step(dt, pull) { if (!o.visible) return; let some = false; bits.forEach((p, i) => { if (p.left <= 0) return; some = true; p.left -= dt; p.v.y += pull * dt; for (let k = 0; k < 3; k++) at[i * 3 + k] += p.v.getComponent(k) * dt; if (pull < 0 && at[i * 3 + 1] < 0.02) { at[i * 3 + 1] = 0.02; p.v.set(0, 0, 0); } if (p.left <= 0) at[i * 3 + 1] = -9; else if (pull > 0) for (let k = 0; k < 3; k++) col[i * 3 + k] = p.c[k] * Math.min(1, p.left * 1.6); }); g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; o.visible = some; }}; };
  const chips = fly(24, 0.028), sparks = fly(48, 0.026, {blending: T.AdditiveBlending}), rnd = (a, b) => mix(a, b, Math.random());
  const chip = n => chips.burst(n, spot.x, spot.y + top + TALL, spot.z, p => { p.left = rnd(0.7, 1.3); p.v.set(rnd(-0.7, 0.7), rnd(0.7, 1.6), rnd(-0.6, 0.8)); p.c = Math.random() < 0.6 ? [0.62, 0.4, 0.2] : [0.3, 0.17, 0.1]; }), spark = n => sparks.burst(n, fire.x, 0.42, fire.z + 0.05, p => { p.left = rnd(0.7, 1.7); p.v.set(rnd(-0.32, 0.32), rnd(0.7, 1.6), rnd(-0.15, 0.2)); p.c = [2.4, rnd(0.7, 1.3), 0.25]; });
  // Phase 1 closes on the stack, 2 brings the log to her waist and 3
  // lowers it onto the block. Turn the log about its centre between palms.
  function timber(p, touch, chest, yaw) {
    const lift = smooth(p,1,2), put = smooth(p,2,3);
    const angle=mix(mix(s*.31,yaw,lift),turn,put);
    chest.localToWorld(a.set(0,.034,.268));
    a.lerp(stack,1-lift).lerp(c.copy(spot).setY(top+TALL/2),put);
    a.y += .093*peak(put) + .089*peak(lift);
    q.setFromEuler(e.set(PI/2*(1-put),angle,0,'YXZ'));
    centre(log,a,q);
    const grip = p > 3 ? 0 : smooth(p,0,1);
    if (grip) for (const n of [-1,1]) touch('log', n, log.localToWorld(c.set(n*.076,.14,0)), grip);
  }
  // The bevel is 105 mm below the head. Solve the handle back from
  // the embedded edge, both at rest and at the bottom of the swing.
  function swing(p, blow, touch) {
    const pull = smooth(p,4.23,5), raise = smooth(p,5,6), low = raise ? blow : 0;
    const high = raise*(1-low), down = raise*low, clear = smooth(p,4,4.54)*(1-smooth(p,4.54,5));
    const tilt = mix(-.78, .12, pull) + 1.22*high - .66*down;
    const f = HEAD*Math.cos(.54) - .105*Math.sin(.54), drop = .105*Math.cos(tilt) - HEAD*Math.sin(tilt);
    // Angle the butt out past her shoulder. Withdraw the head before
    // bringing the haft into the space above the log.
    const side = -s*1.10*(1-smooth(p,4.14,4.84));
    const x = s*(.31*(1-smooth(p,4.36,5)) + .035*high);
    const z = mix(AWAY - .102, .319, pull) + .025*peak(pull) - .011*high + (AWAY-f-.319)*down + .033*peak(low) + .006*peak(down);
    const y = mix(top+.348, .852, pull) + .24*high + (top+TALL-.033+drop-.852)*down + .096*clear;
    // On the return keep the end of the handle beyond her fringe.
    place(axe.position,x,y,z+(state==='fall' && s<0 ? .055*clear : 0));
    axe.quaternion.setFromEuler(e.set(PI/2-tilt,turn+side,0,'YXZ'));
    axe.localToWorld(edge.set(0,HEAD,.105));
    const grip = p>=4 ? 1 : 0;
    if (grip) {
      touch('axe',1, axe.localToWorld(a.set(0,-.045,0)), grip);
      touch('axe',-1, axe.localToWorld(a.set(0,.085 + .046*high - .04*down - .029*peak(low) - .018*peak(pull),0)), grip);
    }
  }
  const takeAt = n => n===s ? 8.5 : 8;
  // Cup the raised end of the far piece, then slide to its centre.
  const halfGrip = (n,lift) => n===s
    ? b.set(mix(-.014,.035,lift),mix(.016,.14,lift),-s*.051*(1-lift))
    : b.set(.035,mix(.078,.14,lift),0);
  function split(i, p, yaw, chest, touch) {
    const g = halves[i], n = i ? -1 : 1, start = toss[i];
    if (state === 'fire') return;
    if (state === 'toss') {
      const t = Math.min(1, flight/.44);
      // Land flat on the split faces, one behind the other across the coals.
      q.setFromEuler(e.set(0,n*.23-s*.18,PI/2,'YXZ'));
      a.copy(fire).add(c.set(n*s*.048,.29-n*.004,n*.12));
      a.addScaledVector(b.copy(Y).applyQuaternion(q),-TALL/2);
      g.position.copy(start.p).lerp(a,t);
      g.position.y += .95*t*(1-t);
      g.quaternion.copy(start.q).slerp(q,t);
      return;
    }
    const t = Math.min(1,fall/.36), roll = smooth(fall,.36,.61);
    // Each cut wedges the top farther apart while the bases stay together.
    const opening=.011*crack, tilt=t*(PI/2+(n===s?.85:0)) + (1-t)*opening*6.05;
    const run = opening + .30*(1-(1-t)**1.5) + .025*roll;
    const y = mix(top+TALL/2,n===s?.152:.08,t*t) + .015*Math.sin(PI*t) + .025*peak(roll);
    place(a,n*run,y,AWAY-(n===s?-.135:.18)*t);
    // Let the outer end touch grass and the upper end lean on the stump.
    // This leaves a high grip outside the silhouette of the chopping face.
    if (n===s) a.lerp(c.copy(spot).add(b.set(s*(s<0?.275:.28),y,-.075)),smooth(t,.4,1));
    q.setFromEuler(e.set(0, turn + (i ? PI : 0) - (n===s ? s*.72*t : 0), -tilt, 'YXZ'));
    q.multiply(r.setFromAxisAngle(Y, n*(.32*roll+.15*peak(roll))));
    const lift = smooth(p,takeAt(n),9);
    if (lift) {
      const cast = smooth(p,9,10);
      chest.localToWorld(c.set(n*.111,-.024+.09*cast-.048*peak(cast),.265+.068*cast));
      a.lerp(c,lift); a.y += .201*peak(lift);
      // Bring the far piece around the haft on the way up.
      if (n===s) a.add(c.set(s*.218,.118,-.164).applyAxisAngle(Y,turn).multiplyScalar(peak(lift)));
      q.slerp(r.setFromEuler(e.set(1.30,yaw,n*.24,'YXZ')),lift);
    }
    centre(g,a,q);
    if (p>=takeAt(n)) touch(i ? 'halfR' : 'halfL',n,g.localToWorld(halfGrip(n,lift)),1);
  }
  return {
    root, block, stack, edge, axe, log, halves, top, spot, get falling(){return state==='fall' && fall<.7;}, get state(){return state;},
    lay(at, side, hearth) {
      s = side; turn = s*TURN; spot.copy(at); fire.copy(hearth);
      block.position.copy(at);
      origin.copy(at).sub(a.set(Math.sin(turn)*AWAY,0,Math.cos(turn)*AWAY));
      // Centre the pile behind the seated silhouette. Approach from
      // the side and take the log along the back of the bank.
      const angle=s*.31;
      stack.set(fire.x-s*(s<0?.91:.985),.217,1.62);
      pile.forEach((g,i) => centre(g,a.set(i?.08:-.08,-.138,0).applyAxisAngle(Y,angle).add(stack),
        q.setFromEuler(e.set(PI/2,angle,0,'YXZ'))));
      this.restock();
    },
    restock() { state = 'stack'; crack = fall = 0; log.visible = true; },
    hit(n,last) {
      state = last ? 'fall' : 'cut'; crack = n; log.visible = false;
      if (n===1) for (const {colour,fresh} of fuel) colour.copy(fresh);
      for (const g of halves) { g.visible = true; g.scale.setScalar(1); }
      chip(last ? 14 : 8);
    },
    // Three isolated embers on the turn. Reuse the wood fire's particles.
    ember() {
      sparks.burst(1,fire.x-s*.07,.51,fire.z+.03,p=>{
        p.left=.83;
        p.v.set(rnd(-.07,.07),.45,.02);
        p.c=[1.8,.82,.22];
      });
    },
    feed() {
      state = 'toss'; flight = 0;
      halves.forEach((g,i) => { toss[i].p.copy(g.position); toss[i].q.copy(g.quaternion); g.localToWorld(toss[i].hand.set(.035,.14,0)); });
    },
    follow(k,touch) {
      for (let i=0;i<2;i++) {
        const h = toss[i].hand;
        a.copy(h).lerp(fire,.16*peak(k)); a.y = h.y + .067*peak(k);
        touch(null,i ? -1 : 1,a,smooth(k,0,.92));
      }
    },
    pose(p, low, squat) {
      if (!p || p>=9) return;
      if (p <= 3) {
        const rise = smooth(p,1,2), set = smooth(p,2,3);
        squat(smooth(p,0,1)*(1-smooth(p,1.65,2)+smooth(p,2,2.42)), .342+.358*rise-.295*set, 1.16-.93*rise+.76*set, .042*(1-rise)+.089*set);
      } else if (p <= 6) {
        const take = smooth(p,3,4), pull = smooth(p,4.23,5), high = smooth(p,5,6)*(1-low);
        squat(1,.405+.06*take+.143*pull+.12*high, .99-.40*take-.21*pull-.43*high, .089+.024*take-.167*pull+.054*high+.009*peak(low),s*.163*(take-pull));
      } else {
        // Sit back before crossing the block. The pelvis takes most of
        // the fold so she can keep her chin above the reaching shoulder.
        const bend=smooth(p,7,8), far=smooth(p,8,8.5), up=smooth(p,8.5,9);
        const back=smooth(p,7,7.56);
        squat(1-smooth(p,8.87,9), .465-.166*bend-.043*far+.475*up,
          .59+.345*bend-.071*far-.804*up, .113-.224*smooth(p,7,7.68)+.012*far+.099*up,
          s*(.163-.285*back+.101*far+.021*up),1.28*bend+.13*far-1.41*up);
      }
    },
    update(dt,p,low,yaw,chest,touch,heat) {
      if (state === 'stack') timber(Math.min(p,3.6),touch,chest,yaw);
      swing(p>=7 ? (p===7 ? 4 : 0) : p,low,touch);
      if (state !== 'stack') {
        for (let i=0;i<2;i++) split(i,p,yaw,chest,touch);
        if (state === 'fall') fall += dt;
        if (state === 'toss' || (state === 'fire' && flight<1)) {
          if (state==='toss' && flight >= .44) { state = 'fire'; spark(35); }
          flight += dt;
          if (flight>.36) for (const {colour,fresh} of fuel)
            colour.lerpColors(fresh,char,smooth(flight,.36,1));
        }
      }
      if (state === 'fire' || state === 'stack') for (const g of halves) if (g.visible) {
        g.scale.setScalar(Math.min(g.scale.x,.35+.65*smooth(heat,.72,1.07)));
        if (heat <= .72) g.visible = false;
      }
      // Keep her hands in front between grips instead of blending
      // back through the neutral pose underneath the bent torso.
      if ((p>3 && p<4) || (p>7 && p<8.5)) for (const n of [-1,1]) {
        if(p>=takeAt(n)) continue;
        const k = p<4 ? smooth(p,3,4) : smooth(p,7,takeAt(n));
        axe.localToWorld(a.set(0,n>0 ? -.045 : .085,0));
        if (p<4) log.localToWorld(c.set(n*.076,.14,0)).lerp(a,k);
        else c.lerpVectors(a,halves[n>0 ? 0 : 1].localToWorld(halfGrip(n,0)),k);
        if (p>7 && n===s) {
          // Withdraw this glove before reaching past the parked axe.
          const release=peak(smooth(p,7,8));
          c.x-=.15*release*Math.sin(turn);
          c.z-=.15*release*Math.cos(turn);
          c.z-=.16*peak(smooth(p,7,8.35));
          c.y+=.105*peak(k);
          c.x+=n*.016*peak(k);
        }
        c.y += .083*peak(k);
        c.x += n*.065*peak(k)*Math.cos(turn); c.z -= n*.065*peak(k)*Math.sin(turn);
        touch(null,n,c,1);
      }
      chips.step(dt,-5); sparks.step(dt,.25);
    },
    end() { for (const o of [chips.o,sparks.o]) { o.geometry.dispose(); o.material.dispose(); } }
  };
}
