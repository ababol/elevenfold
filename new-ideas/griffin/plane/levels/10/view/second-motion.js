// The nose is the origin. +X points aft, +Z towards the audience.
// Mirror the whole rig about the strike so that the seal always faces out.
import * as T from 'three';
import {X, Y, smooth, lerp} from './kit.js';
const {sin, cos, exp, PI, max, min, atan2} = Math;
const wave = (a,b,c,x) => smooth(a,b,x) * smooth(c,b,x);
const feet = ['foreL1','foreR1','hindL1','hindR1'];
const blades = ['wingL1','wingR1','tail1'];
const spring = (x,hz,drag) => sin(hz*x)*exp(-drag*x);

export function planeMotion(dart, snag, behindRoad) {
  const j = dart.J, root = dart.root;
  const silk = Array.from({length:6}, (_,i) => j['silk'+i]);
  const v = new T.Vector3(), q = new T.Quaternion(), e = new T.Euler();
  const birdPose = {mode:'high', t:3, length:3, headY:3.75, phase:2, vx:0, vy:0};
  const upright = new T.Quaternion(), contactDepth = new T.Vector2();
  const deck = 2.5, centre = 4.1; // PLAYS.plane.back(), in metres
  let compression = 0, speed = 0;

  function restore(g) {
    for (const n of feet) g.J[n].scale.setScalar(1);
    for (const n of blades) g.J[n].scale.setScalar(1);
    g.root.scale.setScalar(1);
    g.rig.position.set(0,0,-.8);
    g.J.head.scale.setScalar(1);
    g.life.of = null;
    g.hurt.value = g.flash.w = 0;
  }

  function griffin(g,side,x,y,fold,ball,buck,time,dt) {
    const J = g.J;
    g.root.visible = true;
    restore(g);
    birdPose.face = -side;
    birdPose.side = side;
    if (dt > 0) g.motion.update(dt,birdPose);
    else g.motion.reset(birdPose);
    g.root.position.set(x,y,-.55*ball);
    g.rig.position.z += 1.77*ball;
    // Keep the head and all four paws attached while the thorax folds into the wad.
    J.body.scale.z *= 1-.22*ball;
    g.root.rotation.set(0,-side*1.36,0);
    const tuck = smooth(.08,.31,fold), clap = smooth(.27,.47,fold);
    const narrow = smooth(.44,.67,fold);
    g.root.scale.set(1-.55*narrow,1-.86*narrow,1+.12*narrow).multiplyScalar(1-smooth(.57,.68,fold));
    g.root.position.y += (2.65*narrow + .45*tuck+.55*smooth(.57,.68,fold));
    for (let i=0;i<4;i++) {
      const leg = J[feet[i]], fore = i<2;
      leg.rotation.x += (fore ? 1 : -1)*(tuck*1.35 - ball*((fore ? .91 : 2.27)+.48*sin(time*21+i*2)));
      leg.scale.setScalar(1-.76*tuck+.04*ball);
    }
    for (let i=0;i<2;i++) {
      const wing=J[blades[i]];
      wing.rotation.z += (1-2*i)*(.95*wave(.01,.24,.46,fold)-.43*clap);
      wing.scale.setScalar(1-.86*clap-.86*ball);
    }
    J.neck1.rotation.x += .27*clap+.1*ball;
    J.head.scale.setScalar(1+.32*ball);
    J.head.rotation.x -= .22*clap+.18*ball;
    J.jaw.rotation.x = buck*.44 + ball*.28;
    J.tail1.scale.setScalar(1-.76*clap-.76*ball);
    g.root.rotation.z = .17*ball*sin(time*19);
    g.root.rotateX(-.25*buck-.43*ball);
  }

  function leaf(bone,angle,width,skim) {
    bone.quaternion.setFromEuler(e.set(angle,0,0)).premultiply(q);
    bone.position.set(-4.1*width,0,0).applyQuaternion(q);
    bone.scale.set(width,width*(1-.5*skim),width);
  }

  function iris(mark, leaf, open) {
    mark.position.copy(leaf.position);
    mark.quaternion.copy(leaf.quaternion);
    mark.scale.copy(leaf.scale).multiplyScalar(open);
  }

  function animate(g,b,dt,now) {
    const m=b.mode, t=max(0,b.long-b.t), k=min(1,t/b.long);
    const hurt=m==='s-hurt'||m==='s-last', last=m==='s-last', rise=m==='s-rise';
    const stuck=m==='s-stuck', missed=rise && b.taken<2;
    const pass=m==='s-pass'||m==='s-passWarn', loop=m==='s-loop';
    const fromPass=loop && b.passed, low=loop && b.round>0 && !b.passed;
    const launch=-b.face;
    const approach=p.x > (ARENA+WORLD.max)/2 ? -1 : 1;
    const side=loop ? approach : m==='s-fold'||m==='idle' ? launch : b.from2;
    const fold=m==='s-fold'? k : missed ? 1-k : 0;
    const open=rise ? smooth(.04,.77,k) : 0;
    const buck=hurt ? wave(0,.15,.47,k) : 0;
    const unfold=last ? smooth(.8,1,k) : 0;
    const ball=hurt ? smooth(.1,.31,k)*(1-unfold) : rise && !missed ? 1-open : 0;
    const crush=hurt ? smooth(.13,.35,k) : 0;
    const fixed=stuck || hurt || missed;
    const a= X(b.aim || b.x), bx=X(b.x), px=X(p.x);
    // One-way foothold. Allow a jump up through the paper, then push
    // the cap into its socket precisely as the soles descend to the lip.
    const clearance=Y(p.y)-deck;
    const over=stuck && Math.abs(px-a-side*centre)<1.32;
    const touch=over && (p.on?.boss || (clearance>=0 && p.vy>=0) || compression>.05);
    const load=touch ? 1-smooth(0,.92,Math.abs(clearance)) : 0;
    for(let d=min(dt,.2); d>0; d-=1/120) {
      const h=min(d,1/120);
      speed+=h*(920*(load-compression)-42*speed);
      compression+=speed*h;
    }
    const weight=min(1,max(load,compression));

    // Centre of the body and its three flight angles.
    let x=bx, y=3.75, z=-.6, pitch=-.08, bank=.62, yaw=0;
    let platform=0, size=1, stamp=1, close=0, split=0, shake=0, skim=0;
    if (m==='s-fold'||m==='idle') {
      size=smooth(.32,.65,fold);
      close=1-smooth(.59,.77,fold);
      pitch=.14-.22*smooth(.65,.94,fold);
      bank=.48*smooth(.63,.9,fold); yaw=-.32*smooth(.54,.91,fold);
      stamp=smooth(.77,.85,fold);
      y=3.45+.3*stamp-.32*wave(.82,.87,.96,fold);
    } else if (loop) {
      // Bank across the moon, turn away through the arcade and come
      // back out on the side the rules will select at the end of the loop.
      const run=smooth(0,.45,k), back=smooth(.42,.91,k);
      const turn=smooth(.31,.53,k)-smooth(.75,1,k);
      const exit=smooth(.77,1,k), climb=smooth(0,.35,k);
      const target=low ? X(floor2(p.x+side*420))-side*7.1 : px+side*6.88;
      x=lerp(lerp(bx,px-side*(fromPass?12:9),run),target,back);
      y=lerp(fromPass?1.38:3.75,10,smooth(0,.41,k))-3*wave(.43,.64,.84,k)
        -(low?6.6:2.52)*exit;
      z=-.6-13.3*wave(.26,.55,.92,k);
      yaw=-PI*turn-.32*(1-turn)+exit*(low ? .32 : .17);
      bank=lerp(fromPass ? .09 : .48,.81,smooth(0,.22,k))-.77*turn;
      pitch=lerp(fromPass?0:-.08,-.43,climb)+.68*smooth(.28,.65,k)+(low ? .07 : .577)*exit;
      if (side!==launch) {
        // The player has crossed the middle since the last round.
        // Carry the launch heading through the bank instead of reversing.
        yaw=lerp(PI+.32,yaw+2*PI,smooth(0,.41,k));
      }
      if(low) {
        bank-=.41*exit;
        z-=3.4*exit;
        skim=exit;
      }
      if(fromPass) {
        yaw+=.32*(1-climb);
        skim=1-climb;
      }
    } else if (pass) {
      // The wings clamp tight before the low pass. Only the keel crosses
      // the player's lane. The broad wingtips stay behind her.
      const warn=m==='s-passWarn', wait=warn ? 1-smooth(.09,.73,k) : 0;
      const distance=smooth(7,21,(bx-px)*side);
      skim=1;
      y=1.38+2.02*wait;
      x=bx-side*distance*(warn?7.1-4.4*smooth(.48,.98,k):2.7);
      z-=3.4*distance;
      pitch=.32*wait; bank=.09+.31*wait;
    } else if (m==='s-aim'||m==='s-dive') {
      const aim=m==='s-aim', pull=aim?smooth(.5,.91,k):1, flight=aim?0:k*k;
      const d=(4.1+1.04*pull)*(1-flight);
      pitch=atan2(250,230);
      yaw=-.15*(1-flight);
      x=a+side*(d+4.1*cos(pitch)*cos(yaw)); y=d*250/230+4.1*sin(pitch);
      bank=.81-.17*pull; z=-.6;
    } else if(fixed) {
      // Continue down the dive line into the carpet. Keep the nose
      // pinned there as the weight of the tail takes up the slack.
      const drive=stuck ? smooth(0,.078,t) : missed ? smooth(.32,0,k) : 1;
      const sag=stuck ? smooth(.07,.31,t) : missed ? smooth(.34,0,k) : 1;
      platform=stuck ? smooth(.05,.33,t) : missed ? smooth(.29,0,k) : 1;
      split=hurt ? (b.taken===2?1:smooth(0,.07,t)) : b.taken ? smooth(0,.1,.35-b.flash) : 0;
      const recoil=stuck ? .09*spring(max(0,t-.16),24,6) : 0;
      const struggle=.022*sin(now*19)+.043*wave(.35,.68,1,sin(now*5.7));
      shake=recoil+sag*(struggle-.035*weight+.085*split*spring(.35-b.flash,40,9));
      pitch=atan2(250,230)-.117*sag+shake+.025*split-.13*buck;
      bank=.64+.49*sag;
      const insertion=.87*drive;
      x=a+side*(centre-insertion)*cos(pitch);
      y=(centre-insertion)*sin(pitch)+buck*2.35;
      z=-.6-1.42*sag;
      if (missed) {
        const tug=smooth(.02,.4,k);
        x=lerp(x,bx,tug); y=lerp(y,3.75,tug);
        pitch=lerp(pitch,-.08,tug); size=smooth(.32,.65,fold);
        stamp=smooth(.48,.75,fold);
      }
    } else size=0;

    // The crumple rebounds off the floor before it can unwind.
    const leap=hurt ? (last?4.6:2.55)*wave(.1,.43,.81,k)+.48*wave(.81,.89,1,k) : 0;
    const cx=lerp(a+side*4.1,bx,rise?smooth(.07,.76,k):unfold);
    const scale=1+(last ? .3 : 0)*ball;
    // During the buck the new creases close around the old spine.
    const tuckHeight=buck*(1-crush)*1.92;
    const cy=2.24*scale+leap+tuckHeight;
    if (fold<.68 && (rise||m==='s-fold'||m==='idle') || ball>.01 || last && k>.8) {
      griffin(g,side,ball?cx:bx,ball?leap:Y(b.y)*.14,fold,ball,buck,t,dt);
      if (rise) {
        // Shake the old creases out from the shoulders to the last quill.
        const fluff=wave(.39,.73,1,k);
        g.J.wingL1.rotation.z+=.62*fluff;
        g.J.wingR1.rotation.z-=.62*fluff;
        g.J.wingL3.rotation.y+=.36*fluff*sin(25*t);
        g.J.wingR3.rotation.y-=.36*fluff*sin(25*t-.6);
      }
      if (hurt) {
        g.root.scale.multiplyScalar((ball+unfold)*scale);
        g.root.position.y += (1-ball-unfold)*2.24+tuckHeight;
      }
    } else g.root.visible=false;

    // A small cut opens at the contact, with no travelling debris.
    const tear=stuck ? smooth(0,.085,t) : hurt ? smooth(.53,.19,k) : missed ? smooth(.39,.1,k) : 0;
    snag.visible=tear>0;
    if (snag.visible) {
      snag.position.set(a+.1*side,.045,-.54);
      snag.scale.set(side*tear,tear*(stuck ? 1+.43*spring(t,23,7) : 1),tear);
    }
    root.visible=size>0 || ball>0;
    if (!root.visible) return;
    // Bring the embedded point up to the carpet's depth without moving
    // it in the picture or covering Sella. Restore normal flight depth on release.
    const depth=dart.behind.value;
    behindRoad(contactDepth, -5.5, -.3, -1.6);
    depth.lerp(contactDepth,platform*(1-crush));
    root.scale.set(side,1,1);
    root.position.set(x,y,z);
    q.setFromEuler(e.set(bank,yaw,pitch,'YZX'));
    const width=size*(1-crush);
    const flare=(1-close)*(1-platform)*(.24-.19*skim);
    leaf(j.keel,0,width,skim);
    leaf(j.port,-close*1.36-.61*platform-flare+.01*sin(now*21)-.09*split-.48*buck,width,skim);
    leaf(j.starboard,close*1.36+.25*platform+flare+.025*sin(now*16)+.13*split+.42*buck,width,skim);
    const eyes=1-smooth(.09,.49,platform);
    iris(j.portEye,j.port,eyes);
    iris(j.starboardEye,j.starboard,eyes);
    iris(j.keelEye,j.keel,eyes);
    v.set(2.4,-.17,0).multiplyScalar(width).applyQuaternion(q);
    for(let i=0;i<silk.length;i++) {
      const link=silk[i];
      const angle=(.29-.17*skim)*sin(now*10-i*.94)+(.37+.17*sin(now*27-i*.6))*platform;
      link.position.copy(v);
      link.quaternion.setFromEuler(e.set(-bank*.7,0,angle)).premultiply(q);
      link.scale.setScalar(width);
      v.set(.78*width,0,0).applyQuaternion(link.quaternion).add(link.position);
    }
    // Unfold the landing from the keel. Only the lip stays horizontal.
    const sx=(a-x)*side+centre, sy=deck-y+buck*2.35;
    // Swing out from the embedded point, keeping the nose fixed as
    // the back expands. The hinge is the leading vertex in dart.py.
    const tuck=.43*(1-platform);
    const fan=width*smooth(0,.68,platform)*(.8+.2*platform);
    j.step.scale.setScalar(fan);
    j.step.rotation.z=tuck;
    v.set(-4.64,-3.2,-.44).multiply(j.step.scale).applyQuaternion(j.step.quaternion);
    j.step.position.set(sx-4.64*width,sy-3.2*width,.93-z-.44*width).sub(v);

    // Roll the very same seal face-up, then compress the dome on contact.
    v.set(0,.5+(1-stamp)*2.1,0).applyQuaternion(q);
    v.x=lerp(v.x,sx,platform);
    v.y=lerp(v.y,sy+.25-.218*weight,platform);
    v.z=lerp(v.z,-z,platform);
    const toss=hurt ? smooth(.01,.47,t) : 0;
    const press=1+.22*wave(.77,.85,.96,fold)+.04*sin(now*9)*platform*(1-weight);
    const radius=stamp*size*press*(hurt?smooth(.54,.32,t):1);
    const height=lerp(.57,1-.79*weight,platform);
    for(let i=0;i<2;i++) {
      const half=i?j.rightWax:j.leftWax, sign=i?1:-1;
      half.position.copy(v);
      half.position.x+=sign*(split*.18+toss*4.4);
      half.position.y+=split*.32*(1-weight)+toss*3.1;
      half.position.z+=toss*.85;
      half.rotation.set(bank-1.36,yaw,pitch,'ZXY');
      upright.setFromEuler(e.set(-PI/2+toss*2,0,-sign*(.39*split*(1-weight)+toss*4),'ZXY'));
      half.quaternion.slerp(upright,platform);
      half.scale.set(radius,radius,radius*height);
    }
    j.waxFace.position.copy(v);
    j.waxFace.quaternion.copy(j.leftWax.quaternion);
    j.waxFace.scale.copy(j.leftWax.scale).multiplyScalar(split>0?0:1);
    j.wad.position.set((cx-x)*side,cy-y,-z+.5);
    j.wad.rotation.set(.3*ball,.25*sin(now*14)*ball,hurt ? -PI*2*smooth(.14,.81,k):0);
    j.wad.scale.setScalar(ball*scale*1.1);
  }
  animate.restore=restore;
  return animate;
}
