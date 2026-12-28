import {X, Y, smooth, clamp01, lerp} from './kit.js';
const {sin, cos, PI, max, min, floor} = Math;
// Height of a closed volume, in metres (BOOKS.high / 20 in rules/tower.js).
const step = 1.6;
const pulse = (t,a,b,c) => smooth(a,b,t)*smooth(c,b,t);

export function towerMotion(g, library) {
  const J = g.J, L = library.J;
  const books = Array.from({length:18}, (_, i) => ({
    joint:L['book'+i], lid:L['lid'+i], base:L['base'+i], tab:L['tab'+i], i,
    row:0, gone:null
  }));
  const scraps = Array.from({length:32}, (_, i) => L['scrap'+i]);
  const wings = ['L','R'].map((side,i) => ({
    s:1-2*i, crest:J['crest'+side],
    a:J['wing'+side+1], b:J['wing'+side+2], c:J['wing'+side+3],
    quills:Array.from({length:12},(_,k)=>J[(k<7?'prim':'sec')+side+(k%7)]),
    fore:[1,2,3,4].map(n=>J['fore'+side+n]), hind:[1,2,3,4].map(n=>J['hind'+side+n])
  }));
<<<<<<< HEAD
  // Keep the last picture, including the two different root offsets.
  // Never feed an interpolated joint back into the next tower pose.
  const pose = [g.root,g.rig,...g.joints.map(j=>J[j.name])].map(j=>({
    j, p:j.position.clone(), q:j.quaternion.clone(), s:j.scale.clone()
  }));
  const depth=g.behind.value.clone();
  let hurtInk,flash,round,count,time,fresh,hole,blended;
  function save() {
    for(const a of pose) {
      a.p.copy(a.j.position); a.q.copy(a.j.quaternion); a.s.copy(a.j.scale);
    }
    depth.copy(g.behind.value);
    hurtInk=g.hurt.value;
    flash=g.flash.w;
  }
  function blend(k) {
    for(const a of pose) {
      a.j.position.lerp(a.p,k);
      a.j.quaternion.slerp(a.q,k);
      a.j.scale.lerp(a.s,k);
    }
    g.behind.value.lerp(depth,k);
    g.hurt.value=lerp(g.hurt.value,hurtInk,k);
    g.flash.w=lerp(g.flash.w,flash,k);
  }
=======
  let round, count, time, fresh, hole;
>>>>>>> origin/main
  function reset() {
    round = -1;
    hole = 0;
    fresh = true;
<<<<<<< HEAD
    blended = false;
=======
>>>>>>> origin/main
    g.motion.dispose();
    g.life.of = null;
    g.root.scale.setScalar(1);
    g.root.rotation.set(0,0,0);
    J.head.scale.setScalar(1);
    J.tail1.scale.setScalar(1);
  }
  // Coordinates relative to the centre of the pile. Open around the left binding.
  function put(o,x,y,z,scale,yaw,roll,open=0,pitch=0,sy=1) {
    o.joint.position.set(x,y,z);
    o.joint.scale.set(scale,scale*sy,scale);
    o.joint.rotation.set(pitch,yaw,roll,'ZXY');
    o.lid.rotation.z = open;
    o.base.rotation.z = -open;
    o.tab.rotation.x = .18*sin(time*9+o.i) - open;
    o.tab.rotation.z = .15*sin(time*7+o.i);
  }
  // Slots are numbered from the top, rows from the road. Keep the
  // binding's colour and its bookmark when a middle row is punched out.
  function stack(b,t,hop,after,lean) {
    if (b.round!==round || b.books>count) {
      count=b.books;
      round=b.round;
      for(let i=0;i<4;i++) {
        const o=books[i];
        o.row=count-1-i;
        o.gone=null;
      }
    }
    while(count>b.books) {
      const hit=b.gone2.at(b.books-count);
      if(!hit) { round=-1; return 0; }
      hole=min(count-1,max(0,floor(Y(hit.y)/step)));
      for(let i=0;i<b.goal;i++) {
        const o=books[i];
        if(o.gone) continue;
        if(o.row===hole) o.gone=hit;
        else if(o.row>hole) o.row--;
      }
      count--;
    }
    const lift=hop*2.3;
    const diff=Y(b.y)-b.books*step-lift;
    const squash=1-.075*pulse(.4-b.jolt,.08,.15,.29)*(b.books>0);
    for(let i=0;i<b.goal;i++) {
      const o=books[i], r=o.row, side=i%2?1:-1;
      const yaw=side*.29+.05*sin(time*4+i);
      const slot=(i+1)*b.long/(b.goal+.99);
      const arrive=b.mode==='s-stack'?t-slot:1;
      if(o.gone) {
        const h=o.gone,u=h.t+after;
        if(u>=1.6) continue;
        const shrink=smooth(1.6,.64,u);
        const z=smooth(0,.35,u);
        put(o,X(h.x-b.x)+side*.18*(1-z),max(.8,(r+.5)*step-12*u*u)*shrink,
          -1.1-.68*z,shrink,yaw+12*h.d*u*(1-.38*u),.1*sin(16*u)*shrink);
      } else if(arrive>-.33) {
        const slide=smooth(.08,-.32,arrive), h=smooth(-.04,.13,arrive);
        const layer=max(0,r);
        const dx=side*.18+lean*layer+slide*(i%2?8:-9);
        const liftRow=diff<0?diff:r>=hole?diff:0;
        const y=layer*step+.8+lift+liftRow;
        const gap=(layer-(b.books-1)*.5)*.37*hop;
        const sy=lerp(.19,squash,h);
        put(o,dx,lerp(.19+.42*sin(slide*PI),y*squash,h)+gap,-1.15,
          smooth(-.33,-.18,arrive),yaw+slide*side*.8,lean*.16+.17*side*sin(PI*slide),.103*hop,0,sy);
      }
    }
    return Y(b.y)*(squash-1)+hop*.185*(b.books-1);
  }
  function drops(b,after) {
    for(let i=0;i<b.drops.length;i++) {
      const d=b.drops[i], left=d.t-after;
      const t=d.long-left, x=X(d.x-b.x);
      const k=clamp01(1-left/1.26), hit=smooth(.19,0,left);
      const u=PI*.5*hit;
      const s=(.64-.277*hit)*smooth(-.71,-.39,left);
      const tilt=(.35*sin(t*8+i)+.29)*(1-hit);
      const y=15*(1-k*k)+(.8+2.21*sin(u))*s;
      put(books[4+i],x,y,-1.47,s,.31*(1-hit),u+tilt,u,.18*hit);
      const burst=clamp01((-left-.4)/.55);
      if(burst>0 && burst<1) {
        for(let j=0;j<8;j++) {
          const p=scraps[i*8+j], size=.83*sin(PI*burst);
          p.scale.setScalar(size);
          p.position.set(x+sin(j*3.9)*1.48,.24+sin(PI*burst)*(.6+j*.19),-.65+.4*cos(j*5));
          p.rotation.set(7*burst+j,3*burst,6*burst-j);
        }
      }
    }
  }
  // Solve the two long bones to a wrist above a fixed toe. The last
  // link folds back more tightly under the haunch than at the shoulder.
  function plant(chain, parent, y, z, height, reach, bend, front) {
    const a=chain[0], b=chain[1], c=chain[2], d=chain[3];
    y+=a.position.y*cos(parent)-a.position.z*sin(parent);
    z+=a.position.z*cos(parent)+a.position.y*sin(parent);
    const dy=y-height+d.position.y*cos(bend)-d.position.z*sin(bend);
    const dz=z-reach+d.position.z*cos(bend)+d.position.y*sin(bend);
    const l=b.position.length(), r=c.position.length(), len=Math.hypot(dy,dz);
    const elbow=Math.atan2(dz,dy)+(front?1:-1)*Math.acos(min(1,(l*l+len*len-r*r)/(2*l*len)));
    const shin=Math.atan2(dz-l*sin(elbow),dy-l*cos(elbow));
    const arm=elbow-Math.atan2(-b.position.z,-b.position.y);
    const fore=shin-Math.atan2(-c.position.z,-c.position.y);
    a.rotation.x=arm-parent;
    b.rotation.x=fore-arm;
    c.rotation.x=bend-fore;
    d.rotation.x=-bend;
  }
  function kick(chain,flip,arm,elbow,wrist,toe) {
    chain[0].rotation.x=lerp(chain[0].rotation.x,arm,flip);
    chain[1].rotation.x=lerp(chain[1].rotation.x,elbow,flip);
    chain[2].rotation.x=lerp(chain[2].rotation.x,wrist,flip);
    chain[3].rotation.x=lerp(chain[3].rotation.x,toe,flip);
  }
  // The pile spills towards the camera, keeping just the tail behind it.
  // Entries give lateral offset, height, depth, size and roll at rest.
  const heap=[
    [-2.7,.71,.18,.87,-.08],[.5,.87,.31,1.05,.08],[3.1,.62,.68,.76,-.07],
    [-1.76,2.1,.33,.92,.16],[1.55,2.17,.54,.88,-.11],
    [-.4,3.54,.48,1,-.18],[2.28,3.3,.73,.68,.41],
    [-1.23,4.87,.67,.85,.19],[.48,5.96,.79,.69,-.21]
  ];
<<<<<<< HEAD
  // t is the age of the shower. e counts from the first lamp cue
  // and is negative while the griffin is still underneath.
  function finale(t,face,e) {
    // One false start under the pile, then a deep breath.
    const heave=pulse(e,-.31,-.2,-.08)-.62*pulse(e,-.12,-.03,.07);
    const sy=1+.085*heave;
    for(let i=0;i<heap.length;i++) {
      const row=heap[i], k=e>=0?1:clamp01((t-.05-i*.063)/.44);
      const bounce=e>=0?0:pulse(t,.49+i*.063,.55+i*.063,.67+i*.063);
      const side=i%2?1:-1;
      const x=row[0]*face+side*(1-k)+face*.036*row[1]*heave;
      const y=row[1]*sy+17*(1-k*k)+.21*bounce;
      const roll=face*(row[4]+.055*heave)+side*(.8*(1-k)-.09*bounce);
      const o=books[9+i], yaw=side*.32+2.7*(1-k);
      if(e<=0) put(o,x,y,row[2],row[3],yaw,roll,0,0,sy);
      else if(i===8) cap(o,e,face,x,y,roll,sy);
      else scatter(i,e,face,x,y,roll,yaw,sy);
    }
  }
  // The bottom books skid. The higher ones cartwheel, clap closed
  // on landing and slide away as thin pages along the road.
  const flight=[
    // direction, delay, time aloft, lift, travel
    [-1,.07,.29,.28,7], [1,.09,.38,.36,5], [1,.04,.32,.29,8],
    [-1,.04,.48,1.45,7], [1,.02,.46,1.75,8],
    [-1,0,.55,1.08,11], [1,0,.6,3.05,11], [-1,0,.7,4.35,13]
  ];
  function scatter(i,e,face,x,y,roll,yaw,sy) {
    const f=flight[i], d=f[0]*face, age=e-f[1];
    const u=clamp01(age/f[2]), skid=max(0,age-f[2]);
    const page=smooth(.23,0,skid);
    if(!page) return;
    const air=4*u*(1-u), top=i>2;
    const s=heap[i][3]*(1-.39*u)*page;
    const tilt=roll*(1-u)-d*(top ? PI*u : .12*air);
    const high=y*(1-u*u)+f[3]*air+.82*s*page*u*u;
    const turn=yaw+d*(top ? 2.7 : 1.4)*u;
    put(books[9+i],x+d*(f[4]*u+skid*9),high,heap[i][2]+.48*air,s,turn,tilt,
      (top ? .29 : .035)*air,(top ? .18 : .05)*air,sy*page);
  }
  // The top volume is his hat until the first snap of the bill.
  function cap(o,e,face,x,y,roll,sy) {
    const seat=smooth(0,.17,e), u=clamp01((e-.39)/.42);
    const crown=o.joint.position.set(0,1.13,.02).applyMatrix4(J.head.matrixWorld).sub(library.root.position);
    const page=smooth(1,.81,e), s=lerp(.69,.5,seat)*page;
    // Let go of the moving crown so later bites cannot steer the book.
    const free=smooth(0,.37,u);
    const dx=lerp(x,lerp(crown.x,face*2.7,free),seat)+face*(7.2*u+8*max(0,e-.81));
    const dy=lerp(y,lerp(crown.y,4.15,free),seat)+.34*sin(PI*seat);
    put(o,dx,lerp(dy,.82*s*page,u*u)+10*u*(1-u),lerp(.79,crown.z,seat*(1-free)),
      s,-.32+u*4,lerp(roll,.19*face,seat)*(1-u)-face*2*PI*u,.22*sin(PI*u),0,sy*page);
  }
  function clearBooks() {
    for(const o of books) o.joint.scale.setScalar(.00001);
    for(const s of scraps) s.scale.setScalar(.00001);
  }
  function escape(b,t,now) {
    time=now;
    clearBooks();
    L.eye0.scale.setScalar(.00001);
    L.eye1.scale.setScalar(.00001);
    if(t<.27) blend(smooth(.27,0,t));
    const pop=pulse(t,.015,.17,.36), shake=sin(31*(t-.21))*pulse(t,.17,.35,.64);
    J.body.position.y+=.65*pop;
    J.neck1.rotation.x-=.33*pop;
    J.head.rotation.x+=.12*pop;
    J.head.rotation.y+=.39*shake;
    J.head.rotation.z+=.24*shake;
    for(const w of wings) {
      const beat=pulse(t,.08,.28,.59);
      w.a.rotation.z+=w.s*.68*beat;
      w.a.rotation.y-=w.s*.36*beat;
      w.crest.rotation.x+=.47*shake;
    }
    g.root.updateMatrixWorld(true);
    finale(0,b.face,t);
  }
=======
  function finale(t,face) {
    for(let i=0;i<heap.length;i++) {
      const row=heap[i], k=clamp01((t-.05-i*.063)/.44);
      const bounce=pulse(t,.49+i*.063,.55+i*.063,.67+i*.063);
      const side=i%2?1:-1;
      put(books[9+i],row[0]*face+side*(1-k),row[1]+17*(1-k*k)+.21*bounce,
        row[2],row[3],side*.32+2.7*(1-k),face*row[4]+side*(.8*(1-k)-.09*bounce));
    }
  }
>>>>>>> origin/main
  // Short damped springs allow a beat to be interrupted by a hit.
  const value=new Float64Array(5), speed=value.slice();
  function follow(i,goal,rate,dt) {
    if(fresh || dt>.18) { value[i]=goal; speed[i]=0; }
    else {
      const n=max(1,Math.ceil(dt*180)), h=dt/n;
      for(let j=0;j<n;j++) {
        speed[i]+=(rate*rate*(goal-value[i])-1.45*rate*speed[i])*h;
        value[i]+=h*speed[i];
      }
    }
    return value[i];
  }
<<<<<<< HEAD
  function update(b,dt,now,kIn) {
    if(blended) g.motion.dispose();
    blended=kIn<1;
=======
  function update(b,dt,now) {
>>>>>>> origin/main
    time=now;
    const m=b.mode,t=b.long-b.t,k=clamp01(t/b.long),face=b.face||-1;
    const hurt=m==='s-hurt'||m==='s-last', rise=m==='s-rise', fall=m==='s-topple';
    const sit=m==='idle'?0:m==='s-stack'?smooth(0,.5,t):rise?smooth(.7,.19,t):1;
    const whistle=m==='s-stack'?pulse(t,0,.22,.52):0;
    const warn=follow(1,m==='s-beatWarn'?sin(2*PI*k)**2:0,49,dt);
<<<<<<< HEAD
    // Right himself out of sight before pushing up through the books.
    const last=m==='s-last', right=last?smooth(.88,1.34,t):0;
    const flip=hurt?1-right:rise?smooth(.56,.08,t):fall?smooth(.19,.5,t):0;
=======
    const flip=hurt?1:rise?smooth(.56,.08,t):fall?smooth(.19,.5,t):0;
>>>>>>> origin/main
    const jolted=b.jolt>0&&!hurt&&!rise;
    const shock=follow(2,fall?1:jolted?pulse(.4-b.jolt,0,.1,.4):0,47,dt);
    const recoil=jolted?pulse(.4-b.jolt,.06,.15,.29)-.42*pulse(.4-b.jolt,.2,.29,.4):0;
    const hop=m==='s-hop'?sin(PI*k):0;
    const croak=m==='s-hopWarn'?smooth(.06,.9,k):m==='s-hop'?smooth(.21,0,k):0;
    const land=m==='s-beatWarn'&&b.long>1?pulse(t,0,.06,.23):0;
    const after=hurt?t:rise?1.2+t:0;
    const lean=follow(3,(b.beats ? .14 : .05)*sin(now*4.8)-.19*recoil+.1*warn,24,dt);
    library.root.position.set(X(b.x),0,0);
<<<<<<< HEAD
    clearBooks();
=======
    for(const o of books) o.joint.scale.setScalar(.00001);
    for(const s of scraps) s.scale.setScalar(.00001);
>>>>>>> origin/main
    let offset=0;
    if(m!=='idle') {
      if(!rise) offset=stack(b,t,hop,after,lean);
      drops(b,after);
    }
    const sway=lean*max(0,(b.books||0)-1);
    const slam=hurt?pulse(t,0,.055,.16):0;
    const roll=hurt?sin(24*t)*Math.exp(-5*t):0;
    const shake=rise?sin(t*32)*smooth(.46,.13,t):0;
    const bounce=hurt ? .47*pulse(t,.07,.19,.32):rise ? .56*pulse(t,.14,.36,.61):0;
    const hang=fall ? .55*pulse(k,0,.51,1):0;
    const yaw=follow(0,face*(1.16-.17*flip-.14*warn)+shake*.17,18,dt);
    g.root.position.set(X(b.x)+sway,Y(b.y)+offset+bounce+hang-.19*flip,-1.15);
<<<<<<< HEAD
    g.root.rotation.set(0,yaw,0);
=======
    g.root.rotation.y=yaw;
>>>>>>> origin/main
    g.rig.position.set(0,0,0);
    g.root.scale.set(1+.15*slam,1-.23*slam,1+.11*slam);
    const breath=.046*sin(now*5.2);
    // Tuck under the vault while the bindings open at the summit.
<<<<<<< HEAD
    const low=1.43*right+croak+.72*recoil+.8*land+.69*hop;
=======
    const low=croak+.72*recoil+.8*land+.69*hop;
>>>>>>> origin/main
    const angle=lerp(-.47*sit+.37*low-.11*warn+.055*sin(now*4.8),-2.56-.21*roll,flip);
    J.body.position.set(0,lerp(2.24-.66*sit-.4*low+breath,1.77,flip),-.55+.5*sit-.06*flip);
    J.body.rotation.x=angle;
    J.chest.rotation.x=-.07*sit-.08*whistle;
    const cy=J.body.position.y+J.chest.position.y*cos(angle)-J.chest.position.z*sin(angle);
    const cz=J.body.position.z+J.chest.position.z*cos(angle)+J.chest.position.y*sin(angle);
    const nod=follow(4,.16*sit+.06*sin(now*4.8-.9)-.37*shock-.41*whistle-.19*warn
      +(fall ? .51*pulse(t,.035,.16,.29):0)+.21*shake-.37*flip,32,dt);
    J.neck1.rotation.x=-angle*.38+.08*low;
    J.neck2.rotation.x=-angle*.35;
    J.head.rotation.set(-angle*.27+nod,-.18*yaw+.27*shake,.08*sin(now*4.8));
    J.jaw.rotation.x=0;
<<<<<<< HEAD
    const buried=last?smooth(.31,.81,t):0;
=======
    const buried=m==='s-last'?smooth(.31,.81,t):0;
>>>>>>> origin/main
    // The fork flicks twice above the last row of books.
    J.tail1.rotation.x=-angle+.38+.12*sin(now*5);
    J.tail2.rotation.x=.45+.21*sin(now*5-.8);
    J.tail3.rotation.x=-.67+.27*sin(now*5-1.6);
    J.tail4.rotation.x=-.7+.3*sin(now*5-2);
    J.tail1.rotation.y=flip*(.25+face*.16);
    J.tail1.rotation.x=lerp(J.tail1.rotation.x,-angle+.88,flip);
    J.tail2.rotation.x=lerp(J.tail2.rotation.x,-.54+.08*sin(t*16),flip);
    J.tail3.rotation.x=lerp(J.tail3.rotation.x,-1.16+.13*sin(t*18),flip);
    J.tail4.rotation.x=lerp(J.tail4.rotation.x,-.56+.31*sin(t*22),flip);
<<<<<<< HEAD
    J.tail1.scale.setScalar(1+1.35*buried*(1-right));
=======
    J.tail1.scale.setScalar(1+1.35*buried);
>>>>>>> origin/main
    for(const w of wings) {
      const s=w.s, near=s*yaw<0;
      const paw=sin(now*20+s*1.6);
      w.crest.rotation.x=.16+.72*shock+.17*warn+.1*sin(now*7);
      const a=w.fore,h=w.hind;
      plant(a,angle+J.chest.rotation.x,cy,cz,.274,1.63-.38*sit+s*.13,-.08,true);
      plant(h,angle,J.body.position.y,J.body.position.z,.306,-1.8+.78*sit+s*.11,-.5,false);
      const paddle=fall?smooth(0,.1,t)*(1-flip):0;
      kick(a,paddle,-.67+.56*paw,.43,-.65,.27*paw);
      kick(h,paddle,-.54-.4*paw,1.04,-.7,.28*paw);
      kick(a,flip,.59+s*face*.035+.13*paw,-.66,.35,.22);
      kick(h,flip,.34+s*face*.12-.13*paw,-1.23,.86,.51);
      const fan=min(1,warn+shock);
      const spread=1.09+.38*warn-.84*shock-.47*croak-.42*hop-.37*flip+.05*sin(now*5+s);
      w.a.rotation.set(-angle+.34-.56*flip,s*(.63-.77*fan+.14*(!near)),s*spread,'XZY');
      w.a.scale.setScalar(.79+.14*warn-.35*flip);
      w.b.rotation.y=-s*(.32+.17*warn);
      w.c.rotation.y=s*(.19+.23*shock);
      for(let j=0;j<12;j++) {
        w.quills[j].rotation.y=s*(.038*sin(now*9-j*.86)+fan*(j%7-3)*.035);
      }
    }
<<<<<<< HEAD
    if(blended) blend(1-kIn);
=======
>>>>>>> origin/main
    g.root.updateMatrixWorld(true);
    for(let i=0;i<2;i++) {
      const eye=L['eye'+i], s=1-2*i;
      eye.position.set(.834*s,.12,.622).applyMatrix4(J.head.matrixWorld).sub(library.root.position);
      J.head.getWorldQuaternion(eye.quaternion);
      eye.rotateY(-s*.45);
<<<<<<< HEAD
      eye.scale.set(1,.39+.85*max(shock,flip),.9+.3*shock).multiplyScalar((b.round?1:kIn)*(1-buried)*smooth(.42,-.22,s*yaw));
    }
    if(last) finale(t,face,-b.t);
=======
      eye.scale.set(1,.39+.85*max(shock,flip),.9+.3*shock).multiplyScalar(smooth(.42,-.22,s*yaw));
    }
    if(m==='s-last') finale(t,face);
>>>>>>> origin/main
    else if(hurt||rise) {
      const hat=books[8], off=rise?smooth(0,.52,t):0;
      const p=hat.joint.position.set(0,1.04,.07).applyMatrix4(J.head.matrixWorld).sub(library.root.position);
      const drop=17*(1-clamp01(after/.48)**2)+.39*pulse(after,.48,.56,.67);
      put(hat,p.x-face*off*4,p.y+drop+2*sin(PI*off)-off*2,p.z,.47*(1-off),.21,.18+off*6);
    }
    fresh=false;
  }
<<<<<<< HEAD
  return {reset,update,save,escape};
=======
  return {reset,update};
>>>>>>> origin/main
}
