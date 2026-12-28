import {X, Y} from './kit.js';
import {griffin, poseGriffin} from './boss.js';
import {loom, knot, hatchling} from './third-model.js';
import {threadMotion} from './third-motion.js';

// The old skin has luminous eyes and a light inside the beak. Give just
// this instance an unlit mouth and ink eyes, sharing the rig and positions.
function paperSkin() {
  const shell = griffin('griffin-paper');
  const g = shell.mesh.geometry, k = g.attributes._kj.clone(), c = g.attributes.color.clone();
  for (let i=0; i<k.count; i++) if (k.getX(i) === 13) {
    k.setX(i,0);
    if (c.getX(i) > c.getZ(i)) c.setXYZ(i,1,.43,.033);
    else c.setXYZ(i,.046,.006,.038);
  }
  const geo = new g.constructor();
  for (const key in g.attributes) geo.setAttribute(key,g.attributes[key]);
  geo.setIndex(g.index).setAttribute('_kj',k).setAttribute('color',c);
  geo.computeBoundingSphere();
  shell.mesh.geometry = geo;
  for (const [ink] of shell.look.hulls) ink.geometry = geo;
  return shell;
}

export function makeThird({scene, shown}) {
  let bird, toy, chick, shell, move;
  const idle = {mode:'idle', phase:2, beak:56, guard:false, t:1, flash:0};
  return {
    async load() {
      bird = loom();
      toy = knot();
      chick = hatchling();
      shell = paperSkin();
      scene.add(bird.root, toy.root, chick.root, shell.root);
      bird.root.visible = toy.root.visible = chick.root.visible = shell.root.visible = false;
      move = threadMotion(scene,bird,toy,shell,chick);
    },
    lit(one) { one(shell,4,8); one(bird,3,7); one(toy,.7,2); one(chick,1,2.3); },
    update(dt,now) {
      if (!move) return false;
      const b = boss, active = inThird(), g = shown();
      if (g && THIRD.kind === 'thread' && b.mode === 'fallen' && gate && !gate.open) {
        const age = TUNE.boss.binding - b.crumble;
        if (age < .48) {
          move.hide();
          move.sleep(b, age);
          g.root.visible = g.glow.visible = false;
          return true;
        }
      }
      if (!active || !g || THIRD.kind !== 'thread' || !b.knot) {
        move.hide();
        if (!active || !g) return false;
        g.root.visible = g.glow.visible = false;
        if (THIRD.kind === 'thread') move.stand(b);
        else {
          // Keep the original placeholder for other trials.
          g.root.visible = true;
          g.root.position.set(X(b.x),Y(b.y),g.deep);
          g.root.scale.setScalar(1);
          idle.face = b.face;
          poseGriffin(g,idle,now,dt);
          const t = target3();
          g.glow.visible = !!t;
          if (t) g.glow.position.set(X(t.x),Y(t.y),1.2);
        }
        return true;
      }
      move.draw(g,b,dt,now);
      return true;
    }
  };
}
