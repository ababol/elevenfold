// The Ivory Hand, part 1: Fist. Also how it sleeps (roam), wakes (roar) and ends (fallen).
import {X, smooth, lerp} from './kit.js';
import {curl, spread} from './ivory.js';
// PLACEHOLDER, to be replaced by the real movement: it only puts the hand where the rules say (rules/hand.js).
export function pose(f,b,now,dt) {
  const fist=b.mode==='slam' || b.mode==='stuck' ? 1 : b.mode==='raise' ? smooth(.1,.8,b.t) : 0, P=f.P;
  f.root.position.set(X(b.x),Math.max(-4,b.hover/20),-1.9);
  f.root.scale.setScalar(lerp(1,1.6,b.big));
  f.root.rotation.set(-.2,-.1,0,'YXZ');
  for(let i=0;i<5;i++) {
    const thumb=i===4;
    if (b.fingers[i].mode!=='on') f.digits[i][0].scale.setScalar(.001);
    curl(f,i,lerp(spread[i],thumb?.14:0,fist),lerp(.2,thumb?1.1:1.39,fist),lerp(.2,thumb?1.38:1.61,fist),lerp(.2,thumb?.51:1.12,fist),thumb?1.62*fist:0);
  }
  P.silver=b.tide; P.vein=b.storm; P.open=b.bloom;
}
