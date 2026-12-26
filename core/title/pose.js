// The gloves are centred 206 mm below the elbow in bind space. The return
// joint undoes the artist's forearm basis before that distance is measured.
export function glove(J, side, out) {
  return side === 'R' ? J.tool.getWorldPosition(out) : J.foreL.children[0].localToWorld(out.set(0, -.206, 0));
}

// Sella has no ankle joints. Give the soles their own bones in the title's
// private copy of the cloth, so the knees can bend without rolling the boots.
export function boots(T, {root, J, look}) {
  const skins = new Map(), changed = new Map();
  for (const n of ['L','R']) {
    const foot = J['foot' + n] = new T.Bone();
    foot.name = 'foot'+n; foot.position.y = -.255;
    J['shin' + n].add(foot);
  }
  // Swing the rolled cuffs partway with the forearms. Take the swing
  // of the arm axis alone to keep wrist twist out of the cloth.
  const cuffs = ['L','R'].map(side => {
    const fore=J['fore'+side], cuff=new T.Bone();
    cuff.name='cuff'+side;
    fore.parent.add(cuff);
    return {side,fore,cuff,down:new T.Vector3(),offset:new T.Vector3()};
  });
  root.traverse(o => {
    if (!o.isSkinnedMesh || !['cloth','line'].includes(o.material.name)) return;
    const old = o.skeleton, count = old.bones.length;
    if (!skins.has(old)) {
      const inverse = n => new T.Matrix4().makeTranslation(n === 'L' ? -.107 : .107, -.115, 0);
      const elbows = cuffs.map(({side,fore,down,offset})=>{
        const inv=old.boneInverses[old.bones.indexOf(fore)];
        down.set(0,-1,0).transformDirection(inv);
        // The right elbow pivot is 15 mm off the sleeve centreline.
        offset.set(side==='L'?.184:-.184,side==='L'?.848:.888,0).applyMatrix4(inv);
        return inv;
      });
      skins.set(old,new T.Skeleton([...old.bones,J.footL,J.footR,...cuffs.map(c=>c.cuff)],
        [...old.boneInverses,inverse('L'),inverse('R'),...elbows]));
    }
    if (changed.has(o.geometry)) return;
    changed.set(o.geometry, skins.get(old));
    const {position, skinIndex, skinWeight} = o.geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      const b = old.bones[skinIndex.getX(i)];
      const y=position.getY(i);
      if (y<.15 && (b===J.shinL || b===J.shinR)) skinIndex.setX(i,count+(b===J.shinR ? 1 : 0));
      if ((b===J.armL || b===J.armR) && y<.953 && skinWeight.getX(i)===1) {
        const k=1-T.MathUtils.smoothstep(y,.848,.953);
        skinIndex.setY(i,count+(b===J.armL ? 2 : 3));
        skinWeight.setXY(i,1-k,k);
      }
    }
  });
  // The ink is a separate skinned mesh with an unnamed material. Assign
  // by geometry after collecting every surface, even if its ink came first.
  const bind = o => {
    const skin = changed.get(o.geometry);
    if (skin && o.isSkinnedMesh) o.skeleton = skin;
  };
  root.traverse(bind);
  for (const [ink, mesh] of look.hulls) {
    // Look can also refresh a detached outline's geometry on its next update.
    if (ink.isSkinnedMesh && changed.has(mesh.geometry)) {
      ink.geometry = mesh.geometry;
      bind(ink);
    }
  }
  const v=new T.Vector3(), q=new T.Quaternion();
  return {
    sleeves() {
      for (const {fore,cuff,down,offset} of cuffs) {
        v.copy(down).applyQuaternion(fore.quaternion);
        cuff.quaternion.identity().slerp(q.setFromUnitVectors(down,v),.86);
        cuff.position.copy(offset).applyQuaternion(fore.quaternion).sub(v.copy(offset).applyQuaternion(cuff.quaternion));
      }
    },
    dispose() { for (const skin of skins.values()) skin.dispose(); }
  };
}

export function workPose(T, J) {
  const v = new T.Vector3(), knee = v.clone(), down = v.clone(), q = new T.Quaternion(), vFoot = q.clone(), r = q.clone(), axis = v.clone().set(0,-1,0);
  // Solve to two fixed ankles in the figure's frame. Open the knees to
  // leave a space between them for her hands when she squats.
  return (weight, height, pitch, forward, shift = 0, pelvis = Math.max(0,pitch-.63)) => {
    if (!weight) return;
    J.hips.position.lerp(v.set(shift, height, forward), weight);
    J.hips.quaternion.slerp(q.setFromAxisAngle(v.set(1,0,0), pelvis), weight);
    J.chest.quaternion.slerp(q.setFromAxisAngle(v, pitch - pelvis), weight);
    for (const n of ['L','R']) {
      const sign = n === 'L' ? 1 : -1, leg = J['leg'+n], shin = J['shin'+n], foot = J['foot'+n];
      down.set(sign * .048 - shift, .115 - height, -forward);
      const d = down.length(), along = (.378 ** 2 - .255 ** 2 + d*d) / (2*d);
      down.normalize();
      knee.set(sign * (.36 + 1.45 * Math.max(0, .6 - height)), 0, 1);
      knee.addScaledVector(down, -knee.dot(down)).normalize().multiplyScalar(Math.sqrt(Math.max(0,.378 ** 2 - along ** 2))).addScaledVector(down, along);
      q.setFromUnitVectors(axis, v.copy(knee).normalize());
      r.setFromAxisAngle(v.set(1,0,0), -pelvis).multiply(q);
      leg.quaternion.slerp(r, weight);
      r.setFromUnitVectors(axis, down.multiplyScalar(d).sub(knee).normalize());
      if (foot) foot.quaternion.identity().slerp(vFoot.copy(r).invert(), weight);
      shin.quaternion.slerp(q.invert().multiply(r), weight);
      J['coat'+n].rotation.x -= weight * (pelvis + (.74-height)*1.6);
    }
  };
}
