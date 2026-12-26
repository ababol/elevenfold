// The same carp hangs from the line, turns in the glove and slides onto
// the skewer. Its local +y points from nose to tail, +x to the dorsal fin.
export function river(T, angler, stick, carp, things, rack, camp, group) {
  const V = () => new T.Vector3(), Q = () => new T.Quaternion(), smooth = T.MathUtils.smoothstep;
  const hand = V(), centre = V(), axis = V(), a = V(), b = V(), point = V(), mouth = V();
  const q = Q(), r = Q(), flat = Q(), hanging = Q(), m = new T.Matrix4(), Y = V().set(0,1,0);
  const size = 1.18, nose = .104*size, mount = .59, at = V(), grip = V().set(0,.054,0);
  const released=Q(), bed=Q(), landing=V();
  let on = 'line', ash = 0, sinking=false;
  carp.scale.setScalar(size);
  const orient = (out, dir) => {
    a.set(0,1,0).addScaledVector(dir,-dir.y).normalize();
    return out.setFromRotationMatrix(m.makeBasis(a,dir,b.crossVectors(a,dir)));
  };
  function pose(J,me,s,touch,dt,water,clock,ember) {
    const d = -s, lift = smooth(me.rod,1,2), gripRod = smooth(me.rod,0,1), caught = smooth(me.catch,0,1);
    const free = smooth(lift,0,.68), turn = smooth(lift,.28,1);
    const p = me.spit, reach = smooth(p,0,1)*(1-smooth(p,8,9)), take = smooth(p,1,2)*(1-smooth(p,7,8));
    const thread = smooth(p,2,3), roast = smooth(p,3.23,4), eat = smooth(p,4,5)*(1-smooth(p,5,6));
    const dip = smooth(p,5,6), draw = smooth(p,6,7);
    J.chest.localToWorld(hand.set(d*.269,.186+.07*(me.pitch-.4),.284));
    if (lift) hand.lerp(rack,1-lift); else hand.copy(rack);
    hand.y += .14*Math.sin(lift*Math.PI);
    if (gripRod) touch('rod',d,hand,gripRod);

    // Guide the last part of the pendulum swing to the free palm. Keep
    // the head and fan of the tail visible on either side of the glove.
    J.chest.localToWorld(centre.set(s*.25,.242,.323));
    if (me.off) centre.y += .30*(gripRod-lift+reach-take);
    // The line first travels up the outside of her cheek. Only cross
    // to the rod side once the float has cleared the crown.
    point.copy(centre);
    // Swing below her chin before lifting the catch into the open glove.
    // The line solver blends this guide into the pendulum by 'caught'.
    if (!me.off && caught) {
      const dip = smooth(caught,.2,.52)*(1-smooth(caught,.84,1));
      point.y-=.16*dip/caught;
      point.x+=s*.06*dip;
    }
    if (me.off && caught) {
      point.x+=s*.57*Math.sin(Math.PI*caught);
      point.z+=.24*Math.sin(Math.PI*caught);
    }
    angler.update(dt,hand,d*(Math.PI/2-.075-(.605+.72*caught)*turn),lift*me.pitch,water,clock,free,point,caught,.07+nose);
    hanging.setFromAxisAngle(Y,s>0 ? Math.PI : 0).multiply(q.set(0,0,1,0));
    if (!me.off && on==='bowl' && ash>=1.65) {
      on='line'; things.cook(0);
    }
    if (!me.off && on==='line') {
      if (carp.parent!==things.fish) {
        things.fish.add(carp); things.eaten(0);
        carp.position.set(0,-nose,0); carp.visible=true;
      }
      carp.quaternion.copy(hanging);
      things.tail.rotation.y = angler.prey.visible ? .37*Math.sin(clock*18)*(1-caught) : 0;
      if (caught) {
        point.copy(centre); point.y -= size*grip.y;
        touch('fish',s,point,smooth(caught,.23,1));
      }
    }

    if (on==='stick' && p>6) {
      // Detach at the last supported transform before drawing out the point.
      group.attach(carp); on='bowl'; ash=0;
      landing.copy(carp.position);
      released.copy(carp.quaternion);
      bed.copy(released).multiply(q.setFromAxisAngle(Y,s*1.38));
    }
    // One resting place, with a bare strip of grass between stick and rod.
    hand.set(rack.x+s*.817,.049,rack.z+.085);
    orient(flat,axis.set(s,0,.028).normalize());
    stick.position.copy(hand).addScaledVector(axis,.059); stick.quaternion.copy(flat);
    let slide = -.059;
    if (take) {
      // Hold close to the tip to thread, then feed the shaft through
      // the glove so the fish reaches the far side of the flame.
      J.chest.localToWorld(a.set(d*.238,.195,.305));
      J.chest.localToWorld(b.set(d*(.102*dip-.052),.255-.105*dip,.381-.059*dip));
      hand.lerp(a.lerp(b,roast),take);
      hand.y += (draw ? .255 : .17)*Math.sin(Math.PI*take);
      orient(q,axis.set(s,.105,-.18).normalize());
      axis.copy(camp.position); axis.y = .785-.409*dip; axis.z += .179-.082*dip; axis.x -= s*.065;
      q.slerp(orient(r,axis.sub(hand).normalize()),roast);
      // The roll shows both flanks as the colour and grill marks develop.
      const roll = Math.PI*Math.sin(Math.PI*me.toast)**2;
      q.multiply(r.setFromAxisAngle(Y,roll));
      // Leave a gap to the banjo neck in the narrower projection too.
      const along=s>0?.396:.445;
      slide += smooth(take,.44,1)*(along-(along-.005)*smooth(roast,0,.8));

      if (eat) {
        // Bring the back of the fish up to the lips. The chest is the
        // reference for all three bites, independent of eye or head motion.
        const bite = me.lift;
        J.chest.getWorldPosition(mouth);
        const out = .31-(me.bite===3?.045:.036)*bite;
        mouth.x += Math.sin(me.yaw)*out; mouth.z += Math.cos(me.yaw)*out;
        mouth.y += .201+(me.bite===1 ? .097 : me.bite===2 ? .136 : .13)*bite;
        axis.set(s,.31,-.34).normalize();
        q.slerp(orient(r,axis),eat);
        // Move along the exposed flank a little on each bite.
        hand.lerp(mouth.addScaledVector(axis,-.268+(.012+(me.bite-2)*.014+(me.bite===3?.024:0))*bite),eat);
        slide += (mount-.268-slide)*eat;
      }
      // Lift the point before swinging the twig across the stone ring.
      // Reverse this arc after withdrawing it from the fire.
      if (take<1) {
        const clear=Math.sin(Math.PI*take);
        hand.x+=s*.055*clear;
        hand.z+=.087*clear;
        hand.y+=.108*clear;
        q.slerp(orient(r,axis.set(s,.48,.05).normalize()),1-smooth(take,.36,.91));
      }
      stick.quaternion.slerp(q,take);
      axis.copy(Y).applyQuaternion(stick.quaternion);
      // Draw back with her wrist as the point comes out of the bones.
      hand.addScaledVector(axis,-.16*draw*take);
      slide += .19*draw*take;
      stick.position.copy(hand).addScaledVector(axis,-slide);
    }
    if (reach) touch('stick',d,stick.localToWorld(point.set(0,slide,0)),reach);

    if (me.off && p<3) {
      if (on==='line') { group.add(carp); on='hand'; }
      // Pause nose to point with daylight between them, then slide
      // along the wood. No part of the approach is a free flight.
      stick.localToWorld(point.set(0,mount+.36*(1-thread),0));
      // Keep the glove outside her cheek as she bends. Only bring the
      // nose in to meet the point once the twig has come across her lap.
      carp.position.copy(centre).lerp(a.set(rack.x+s*1.069,.355,rack.z-.114),reach);
      carp.position.lerp(b.set(rack.x+s*.908,.463,rack.z-.119),take).lerp(point,smooth(take,.83,1));
      carp.quaternion.copy(hanging).slerp(stick.quaternion,take);
      things.tail.rotation.y = .11*Math.sin(clock*12)*(1-caught)*(1-take);
    }
    if (on==='hand' && p>=3) {
      stick.add(carp); carp.position.set(0,mount,0); carp.quaternion.identity(); on='stick';
    }
    if (on==='hand' || on==='stick') {
      const hold = 1-smooth(p,3,3.25);
      if (hold) touch(on==='hand'?'fish':'meal',s,carp.localToWorld(point.copy(grip)),hold);
      things.cook(me.toast);
    }
    sinking=on==='bowl' && ash<1.65;
    if (sinking) {
      // Fall onto the coals, roll onto one side and settle below the
      // rim at full size. The twig continues out above the ribs.
      const old=ash;
      ash=Math.min(1.65,ash+dt);
      // The bed narrows below the rim. Slide towards its centre as
      // the ribs settle so the snout stays inside the sloping bowl.
      const sink=smooth(ash,.59,1.65);
      carp.position.copy(landing).lerp(camp.position,.84*smooth(ash,.12,1.42));
      carp.position.y=Math.max(.31,landing.y-4.9*ash*ash)-.098*sink;
      carp.quaternion.copy(released).slerp(bed,smooth(ash,.055,.32));
      things.char(smooth(ash,.19,1.16));
      if((old<.13 && ash>=.13) || (old<.34 && ash>=.34) || (old<.69 && ash>=.69)) ember();
    }
    carp.getWorldPosition(at);
  }
  return {pose, at, grip, mount, size, nose, get on(){return on;}, get sinking(){return sinking;}};
}
