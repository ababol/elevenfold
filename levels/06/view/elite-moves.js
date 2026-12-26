// Level 6: how the elite moves, and what one sees of its big attack. By Astra. ATTACKS: rules/elite-attacks.js. Loaded by view/elite.js
import {RED, RED_L} from './elite.js';
const rule = ATTACKS['06'];
export const size = {hw: 16, h: 68, aim: 40}, stride = 1.8;
export const hits = {strike: .7, special: rule.go, drop: .9};
export const clips = {arrive: {time: 1.8}, idle: {time: 4, loop: true}, walk: {loop: true, stride, speed: 1.9, time: 1}, strike: {time: 1.2, blend: .1}, special: {time: rule.time, blend: .1}, hurt: {time: .35, blend: .05}, dazed: {time: 2.4, loop: true}, fall: {time: 1.5, blend: .08}};
const {sin,cos,PI,max,min} = Math, TAU=2*PI;
export function pose(J, clip, t, s, H) {
  const r=(a,b)=>H.ramp(t,a,b), pulse=(a,b,c,d)=>r(a,b)*(1-r(c,d));
  // Absolute pitches allow the wrist, eyes and wing tips to lead or trail the body.
  let y=0, z=0, x=0, lean=0, gaze=0, roll=0, wing=0, spread=0, tassel=0;
  let arm=0, fore=0, fan=.14, off=.49, fist=.88;
  let flare=0, stagger=0;
  let stance=.285, lift=0, rearLift=0, advance=0, pitch=0, rearPitch=0;
  if (clip==='idle') {
    const b=t%4;
    y=.032*sin(PI*min(1,b/2))**2;
    gaze=.115*sin(PI*H.clamp((b-2)/1.08))**2;
    fan-=.24*sin(PI*H.clamp((b-3.08)/.92))**2;
  }
  if (clip==='walk') {
    const p=s.run/stride, a=p*TAU;
    const L=H.step(p,.61,stride), R=H.step(p+.5,.61,stride);
    y=-.086-.063*cos(2*a-.68);
    x=.103*sin(a-.19);
    lean=.07+.037*cos(2*a-.9);
    gaze=.028*cos(2*a-1.6);
    wing=.077+.09*cos(2*a-1.87);
    tassel=.09*sin(2*a);
    arm=.35*cos(a-.1); fore=.17*cos(a-.63);
    fan+=.155*cos(a-1.1);
    off-=.49*cos(a-.1); fist-=.39*cos(a-.6);
    stance=(L.z-R.z)/2; advance=(L.z+R.z)/2;
    lift=.309*L.y; rearLift=.309*R.y;
    pitch=.43*L.y*cos(PI*L.t); rearPitch=.43*R.y*cos(PI*R.t);
  }
  if (clip==='arrive') {
    const start=1-r(.1,.56), show=pulse(.25,.68,1.08,1.75);
    y=-.425*start+.065*show-.09*pulse(.58,.7,.71,.98);
    lean=.54*start-.18*show; gaze=.51*start-.34*show;
    z=-.21*start; stance-=.34*(1-r(.09,.66)); advance=-.34*(1-r(.09,.66));
    lift=.395*pulse(.08,.38,.43,.66);
    flare=.193*show; arm=-1.33*show; fore=-.48*show;
    fan-=.82*pulse(.36,.78,1.05,1.68);
    off+=.73*show; fist+=1.38*show;
    wing=.32*start+1.12*pulse(.31,.67,1,1.74); spread=.68*show;
    tassel=.32*pulse(.46,.79,1.16,1.7);
  }
  if (clip==='strike') {
    const draw=r(.035,.48), chop=r(.53,.7), ease=1-r(.845,1.2);
    flare=.29*pulse(.2,.436,.563,.697);
    const load=draw*ease, impact=chop*ease, j=t>=.7 ? sin(41*(t-.7))*Math.exp(-12*(t-.7))*ease : 0;
    y=-.12*pulse(0,.14,.15,.39)+.052*load-.325*impact+.057*j;
    lean=-.215*load+.687*impact-.09*j;
    z=-.12*load+.3*impact;
    gaze=.13*load+.158*impact;
    arm=(-2.64*draw+2.55*r(.524,.694))*ease-.075*j;
    fore=(-1.61*r(.1,.47)+2.32*r(.554,.7))*ease;
    fan+=(-2.95*r(.125,.52)+3.19*r(.582,.7))*ease-.165*j;
    off+=(-1.26*draw+1.73*chop)*ease; fist+=(-1.15*draw+1.78*chop)*ease;
    wing=.23*load+.59*pulse(.6,.79,.818,1.2);
    spread=.32*load; tassel=-.23*load+.63*pulse(.61,.785,.8,1.2);
  }
  if (clip==='special') {
    const {go,turn,dive,back,time}=rule;
    const dip=pulse(.03,.25,.28,.59), coil=pulse(.21,.76,go-.15,go);
    const whip=pulse(go-.15,go,go+.08,go+.41);
    const wait=pulse(go-.08,go+.33,back-.32,back);
    const catchIt=pulse(back-.26,back,back+.02,back+.22);
    const recoil=pulse(back,back+.104,back+.11,time);
    const bow=pulse(back+.056,back+.214,back+.272,time);
    const close=pulse(.138,.214,.732,.817)+pulse(back,back+.064,back+.283,time-.028);
    // Gather the front knee, then trade feet on the throw.
    const knee=pulse(.24,.65,.81,go);
    const crane=pulse(go,go+.29,back-.17,back+.078);
    const slip=pulse(back,back+.118,back+.169,time);
    lift=.55*knee+.136*pulse(back+.12,back+.255,back+.264,time);
    rearLift=.49*crane+.119*pulse(back+.257,back+.355,back+.365,time);
    pitch=.53*knee; rearPitch=.79*crane;
    const front=.274*knee-.21*pulse(back,back+.118,back+.15,back+.26);
    const rear=-.71*crane-.254*pulse(back,back+.118,back+.26,time);
    advance=(front+rear)/2;
    stance+=(front-rear)/2;
    x=-.19*knee+.185*crane;
    y=-.153*dip-.15*coil-.081*whip+.057*wait-.16*recoil-.126*bow;
    z=-.23*knee+.19*whip+.245*crane-.264*slip;
    lean=.364*dip+.274*coil+.31*whip-.1*wait+.09*catchIt-.24*recoil+.71*bow;
    gaze=.47*dip+.134*coil-.188*whip-.224*wait+.39*pulse(turn,dive,back-.1,back+.04)-.19*recoil+.84*bow;
    roll=-.174*coil+.114*wait+.154*bow;
    const yaw=.37*coil-.07*whip;
    J.chest.rotation.y=yaw; J.head.rotation.y=-yaw;
    wing=.884*coil+1.18*pulse(go-.097,go+.083,go+.194,go+.575)+.21*wait+.51*recoil;
    spread=.53*coil+.71*whip+.32*wait+.23*bow;
    tassel=.39*coil-.72*pulse(go-.045,go+.139,go+.148,go+.473)-.41*bow;
    arm=-.32*dip+1.53*coil-.307*whip-1.42*wait-.86*catchIt+.39*recoil;
    fore=-.234*dip+.12*coil-.005*whip+.004*wait+.135*catchIt+.458*bow;
    flare=.54*pulse(.18,.522,go-.12,go)-.655*catchIt;
    J.foreL.rotation.y=PI*pulse(.254,.62,go-.135,go)-.646*catchIt;
    J.fan.rotation.y=.646*catchIt;
    fan+=-.33*dip-.39*coil-.14*whip-.14*catchIt+.35*bow;
    off+=-1.62*coil+.91*pulse(go-.08,go+.12,go+.22,go+.53)+.55*wait-1.35*catchIt;
    fist+=-1.16*coil+1.46*whip+1.37*wait-.77*catchIt;
    J.armR.rotation.z=.655*catchIt;
    J.foreR.rotation.order='ZXY';
    J.foreR.rotation.z=-.655*catchIt;
    J.foreR.rotation.y=.646*catchIt;
    J.hub.scale.y=1-.57*close;
    J.thread.rotation.x=-fan+.39*coil;
    J.fan.scale.z=1+.032*close;
    J.fan.scale.y=1+.1*pulse(.739,.817,.821,.891);
    const grip=whip+catchIt;
    J.stem.scale.z=1-.45*grip;
    // Bring the 125-degree horns in to the 96-degree flight spread at contact.
    const tuck=125*close+29*grip*(1-close);
    for(let i=0;i<8;i++) J['leaf'+i].rotation.x=(3.5-i)*PI/720*tuck;
    J.hub.position.z*=J.stem.scale.z;
    if(t>=go && t<back) J.fan.scale.setScalar(.001);
  }
  if (clip==='hurt') {
    const a=pulse(0,.083,.088,.35);
    y=-.116*a; z=-.18*a; lean=-.335*a; gaze=-.47*a; arm=-.36*a; fore=-.2*a;
    wing=.42*pulse(.052,.15,.16,.35); fan-=.43*pulse(.03,.136,.14,.35);
  }
  if (clip==='dazed') {
    const a=t/2.4*TAU;
    lean=.55+.108*sin(a); gaze=.66+.185*sin(a-.82);
    roll=.32*cos(a); x=.18*cos(a); y=-.208+.045*cos(a*2);
    wing=.23+.077*sin(a-1); spread=.62; stagger=.46+.25*sin(a+.24);
    arm=.35+.26*sin(a-.67); fore=.59+.137*sin(a-.97); fan=.266+.122*sin(a-1);
    off=.93; fist=2.14; tassel=-.49+.09*cos(a);
  }
  if (clip==='fall') {
    const reel=pulse(0,.222,.227,.612), sink=r(.24,.863), down=r(.44,.9);
    const bounce=pulse(.9,.973,.973,1.11);
    y=-.09*reel-.917*sink+.084*pulse(.58,.764,.8,.874)+.061*bounce;
    lean=-.318*reel+1.54*down-.132*bounce;
    z=-.13*reel+.168*sink;
    gaze=-.472*reel+.347*down-.13*bounce;
    wing=.68*reel+.862*down+.17*pulse(.87,1.05,1.05,1.31);
    spread=.89*sink;
    arm=-.62*reel+1.024*down;
    fore=-.417*reel-.549*down;
    fan-=.752*reel-.081*down;
    off-=1.55*down; fist-=.65*down;
    advance=-1.306*sink; stance-=.274*sink;
    pitch=rearPitch=1.427*sink;
    lift=rearLift=max(.075*sin(pitch),.388*sin(pitch)-.213*cos(pitch));
    tassel=-.37*down;
  }
  J.body.position.x+=x; J.body.position.y+=y; J.body.position.z+=z;
  J.chest.rotation.x=lean;
  J.head.rotation.x=gaze-lean; J.head.rotation.z=roll;
  J.armL.rotation.x=arm-lean; J.foreL.rotation.x=fore-arm;
  J.armL.rotation.z=flare;
  J.foreL.rotation.order='ZXY'; J.foreL.rotation.z=-flare;
  J.armR.rotation.x=off-lean; J.foreR.rotation.x=fist-off;
  // Keep the edge clear of the planks even as the knees fold.
  const h=H.now('fan')[1];
  J.fan.rotation.x=min(fan,Math.asin(H.clamp((h-.603)/.94,-1,1)))-fore;
  for (const i of [1,-1]) {
    const e=i===1?'L':'R';
    J['wing'+e].rotation.set(wing-lean+(i<0?stagger:0),-i*spread*.68,i*spread*.56);
    J['tuft'+e].rotation.x=tassel;
    H.limb('leg'+e,'shin'+e,[i*.32,0,0],[i*.32,i===1?lift:rearLift,advance+i*stance],
      {foot:'foot'+e,pitch:i===1?pitch:rearPitch});
  }
}

/* ---------- its big attack ---------- */
export const effect = (() => {
const {sin,cos,PI,max,min,abs}=Math, TAU=2*PI;
const nose=[.065,2.822,1.376], rim=[.84,1.65,.53], horn=[.84,2.65,1.53];

function effect(T,kit) {
  const {rule,ramp,mix,rand,paint,clamp}=kit;
  const {go,turn,dive,back,until}=rule;
  const high=rule.danger((go+turn)/2)[0], low=rule.danger(dive)[0];
  const R=high.r, span=96*PI/180;
  const root=new T.Group(), stage=new T.Group(), f=kit.copy();
  root.add(stage); stage.add(f.root);
  const folds=Array.from({length:8},(_,i)=>f.J['leaf'+i]);
  // Find the switches from the actual hit test. The low hit starts before
  // the pivot has finished descending, and ends before it reaches the hand.
  function edge(outside,inside) {
    for(let i=0;i<42;i++){
      const m=(outside+inside)*.5;
      if(rule.danger(m).length) inside=m; else outside=m;
    }
    return inside;
  }
  const live=edge(go,(go+turn)/2), land=edge(turn,dive), lift=edge(back,dive);
  // Project the visible arc, rather than a whole disc. An upright half moon
  // has only half the height of the same fan turned on its side.
  function extent(a) {
    return R*cos(max(0,Math.acos(clamp(cos(a),-1,1))-span));
  }
  function flight(t,s,now) {
    f.root.visible=t>=go && t<back;
    if(!f.root.visible) return;
    f.rest();
    const u=clamp((t-go)/(turn-go)), v=clamp((t-dive)/(back-dive));
    const hold=1-ramp(t,go,go+.076)+ramp(t,lift,back);
    const fold=ramp(t,turn,turn+.075)*(1-ramp(t,turn+.162,turn+.243));
    const tip=ramp(t,turn,turn+.208);
    // Brake high, turn the folded stick over its pin, then accelerate home.
    const a=-PI/2+TAU*2.25*u*(1.36-.36*u)+PI*tip+PI*ramp(t,turn+.235,dive)
             -TAU*3.25*v*(.23+.77*v);
    for(let i=0;i<8;i++) folds[i].rotation.x=(3.5-i)*span/4*fold;
    f.J.base.scale.z=1-.52*fold;
    const tail=PI/2-PI*tip+.129*sin(33*t)-.31*tip;
    f.J.thread.rotation.x=mix(tail,0,hold)-a;
    const up=extent(a), down=extent(a+PI), left=extent(a-PI/2), right=extent(a+PI/2);
    const highPose=ramp(t,go,live)*(1-ramp(t,turn,turn+.084));
    const lowPose=ramp(t,turn+.245,land)*(1-ramp(t,lift,back));
    const sy=mix(mix(1,(high.y1-high.y0)/(up+down),highPose),
                 (low.y1-low.y0)/(up+down),lowPose);
    const flare=ramp(t,turn+.151,turn+.245)*(1-ramp(t,turn+.25,land));
    const sc=mix(1+.22*flare,.66,hold);
    const ht=mix(path(pathY,t),(low.y0+low.y1)*.5,lowPose);
    const mid=path(pathZ,t);
    let z=mid-(left-right)*.5*(1-fold), y=ht-.5*sy*(up-down)*(1-fold)+s.ground(mid);
    let x=-.38;
    if(hold>0){
      const hand=now.at('fan'), pin=now.at('hub');
      // Both transforms are below the hidden (.001) grip.
      x=mix(x,hand[0]+(pin[0]-hand[0])*1000,hold);
      y=mix(y,hand[1]+(pin[1]-hand[1])*1000,hold);
      z=mix(z,hand[2]+(pin[2]-hand[2])*1000,hold);
    }
    stage.position.set(x,y,z);
    const bank=.39*highPose;
    stage.rotation.z=bank;
    stage.scale.set(sc,sc*sy/cos(bank),sc);
    f.root.rotation.x=a;
    f.flash.set(1,.06,.025,.135*flare);
  }
  const ivory='#fff4ce', mist='#95c1de';
  function ribbons(count, steps, palette, finish) {
    const stride=palette.length, rows=count*(steps+1);
    const v=new Float32Array(rows*stride*3), c=new Float32Array(v.length);
    const faces=[], g=new T.BufferGeometry();
    for(let i=0;i<rows;i++){
      for(let j=0;j<stride;j++) {
        const a=i*stride+j;
        new T.Color(palette[j]).toArray(c,3*a);
        if(i%(steps+1)!==steps && j%2===0) faces.push(a,a+1,a+stride,a+stride,a+1,a+stride+1);
      }
    }
    const position=new T.BufferAttribute(v,3);
    g.setAttribute('position',position);
    g.setAttribute('color',new T.BufferAttribute(c,3));
    g.setIndex(faces);
    const m=paint('#ffffff',finish);
    m.vertexColors=true;
    const mesh=new T.Mesh(g,m);
    mesh.frustumCulled=false;
    root.add(mesh);
    return {mesh,v,position,steps,count};
  }

  // Sample the rule once for the wake. Each stroke follows the path already
  // travelled, even when the film is scrubbed backwards.
  const n=1000, pathY=new Float32Array(n+2), pathZ=new Float32Array(n+2);
  for(let i=0;i<n+2;i++){
    const p=rule.fan(mix(go,back,i/n));
    pathY[i]=p.y; pathZ[i]=p.z;
  }
  function path(table,t) {
    const k=clamp((t-go)/(back-go))*n, i=k|0;
    return mix(table[i],table[i+1],k-i);
  }
  // Transparent edge on the painted road shadow. No shadow map.
  const shade=ribbons(1,24,['#140f29','#140f29','#140f29','#140f29'],{alpha:.4});
  const alpha=new Float32Array((shade.steps+1)*16);
  const c=new T.Color('#140f29');
  for(let i=0;i<=shade.steps;i++){
    for(let l=0;l<4;l++){
      const index=i*16+l*4;
      c.toArray(alpha,index);
      alpha[index+3]=l===1 || l===2 ? Math.sqrt(sin(PI*i/shade.steps)) : 0;
    }
  }
  shade.mesh.geometry.setAttribute('color',new T.BufferAttribute(alpha,4));
  const wake=ribbons(1,38,[RED,RED_L,ivory,'#ffdea6'],{alpha:.94});
  const water=ribbons(4,22,[mist,ivory],{alpha:.94});
  const glint=ribbons(1,36,[RED,RED_L],{alpha:.98});
  function air(t,s,now) {
    const z=path(pathZ,t);
    shade.mesh.visible=t>=go && t<back;
    if(shade.mesh.visible){
      const size=ramp(t,go,live)*(1-ramp(t,lift,back));
      shade.mesh.material.opacity=(.72-.118*path(pathY,t))*size;
      for(let j=0,k=0;j<=shade.steps;j++){
        const a=PI*j/shade.steps;
        const p=z+cos(a)*R*.89;
        for(let l=0;l<4;l++){
          shade.v[k++]=-.1+(l===0?-1:l===3?1:0)*.62*sin(a);
          shade.v[k++]=s.ground(p)+.011;
          shade.v[k++]=p;
        }
      }
      shade.position.needsUpdate=true;
    }
    wake.mesh.visible=t>go && t<turn;
    if(wake.mesh.visible){
      const age=t-go, fade=ramp(t,go,go+.078)*(1-ramp(t,turn-.127,turn));
      for(let j=0,k=0;j<=wake.steps;j++){
        const u=j/wake.steps, time=t-u*min(.222,age);
        const q=path(pathZ,time);
        const w=Math.sqrt(sin(PI*u))*fade*(1-.65*u);
        for(let l=0;l<4;l++){
          const side=l<2?-1:1;
          const yy=path(pathY,time)+.145*sin(PI*u)+side*(.178+.098*cos(6*u+10*t));
          wake.v[k++]=-.79;
          wake.v[k++]=s.ground(q)+yy+(l%2-.5)*w*(l<2 ? .089:.14);
          wake.v[k++]=q;
        }
      }
      wake.position.needsUpdate=true;
    }
    // A pair of forked brush tips lift off the boards on each side.
    water.mesh.visible=t>=land && t<back+.029;
    if(water.mesh.visible){
      const rise=ramp(t,land,dive)*(1-ramp(t,lift,back+.029));
      const speed=ramp(t,dive,back);
      for(let i=0,k=0;i<4;i++){
        const side=i<2?1:-1, fork=i%2;
        for(let j=0;j<=water.steps;j++){
          const u=j/water.steps, wing=sin(PI*u);
          const length=(side>0?1.26+speed:1.04-.19*speed);
          const p=z+side*(.14+u*length*(1-.28*fork)*rise);
          const y=s.ground(p)+.035+rise*(.058+u*u*(.328+.103*sin(t*34+i))+.11*wing)*(1-.57*fork);
          for(let l=0;l<2;l++){
            water.v[k++]=-.074-.19*fork;
            water.v[k++]=y+rise*wing*l*(fork ? .065:.125);
            water.v[k++]=p;
          }
        }
      }
      water.position.needsUpdate=true;
    }
    const launch=t<go, snap=launch?go-.19:turn+.236;
    glint.mesh.visible=abs(t-snap)<.078;
    if(glint.mesh.visible){
      const u=(t-snap)/.078, w=1-u*u;
      const hub=launch?now.at('hub'):null;
      const axis=launch?now.point('hub',rim):null, side=launch?now.point('hub',horn):null;
      const y=launch?hub[1]:stage.position.y;
      const mid=launch?hub[2]:stage.position.z;
      const r=launch ? .61:1.075;
      const angle=launch?0:f.root.rotation.x;
      for(let j=0,k=0;j<=glint.steps;j++){
        const v=j/glint.steps, a=angle+(v-.5)*3.66;
        for(let l=0;l<2;l++){
          const d=r+.09+.135*u+l*.119*w*sin(v*PI);
          if(launch){
            for(let h=0;h<3;h++) glint.v[k++]=hub[h]+d*((axis[h]-hub[h])*cos(a)+(side[h]-hub[h])*sin(a));
          }else{
            glint.v[k++]=-.235;
            glint.v[k++]=y+d*cos(a);
            glint.v[k++]=mid+d*sin(a);
          }
        }
      }
      glint.position.needsUpdate=true;
    }
  }
  function paper(outline,n) {
    const points=[.11,0,0], faces=[], shades=[1,1,1];
    for(let i=0;i<outline.length;i++) {
      const [z,y]=outline[i], shade=z<0 ? .65 : 1;
      points.push(0,y,z); shades.push(shade,shade,shade);
      faces.push(0,1+i,1+(i+1)%outline.length);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(points,3));
    g.setAttribute('color',new T.Float32BufferAttribute(shades,3));
    g.setIndex(faces);
    const mat=paint('#ffffff');
    mat.vertexColors=true;
    const m=kit.many(g,mat,n);
    root.add(m);
    return m;
  }
  const leaves=paper([[0,1.1],[.22,.37],[.83,.68],[.5,.05],[1,-.04],[.38,-.38],[.49,-.64],[.062,-.43],
                       [0,-.96],[-.062,-.43],[-.49,-.64],[-.38,-.38],[-1,-.04],[-.5,.05],[-.83,.68],[-.22,.37]],19);

  const drops=paper([[0,1.3],[.58,-.54],[0,-1],[-.58,-.54]],18);
  const at=[0,0,0], rot=[0,0,0], style={turn:rot,size:1,color:ivory};
  const colours=['#ff8923','#ffcc44','#f08424','#ffae28'];
  function scatter(t,s,now) {
    leaves.start(); drops.start();
    for(let i=0;i<36;i++){
      const leaf=i<18, highLeaf=i<6, k=rand(i,2), side=i%2?1:-1;
      const born=highLeaf?mix(live,turn-.06,i/6):mix(land,lift,rand(i,3));
      const life=highLeaf ? .37:leaf ? .31:.183;
      const u=(t-born)/life;
      if(u<=0 || u>=1) continue;
      const w=sin(PI*u);
      at[0]=-.22+side*(.16+.48*u);
      at[2]=path(pathZ,born)+side*(.22+u*(.33+k))-.16*u;
      at[1]=s.ground(at[2])+(highLeaf?path(pathY,born)+.38*w-1.11*u:.065+w*(.23+.46*k));
      rot[0]=leaf?i+6*u:side*(u*1.6+.29); rot[1]=.9*sin(i+5*u); rot[2]=.34*cos(4*u);
      style.color=leaf?colours[i%4]:i%3?ivory:mist;
      style.size=(leaf ? .092+.049*k:.058+.035*k)*Math.sqrt(w);
      (leaf?leaves:drops).put(at,style);
    }
    if(t>back-.128 && t<until+.298){
      const pin=now.point('head',nose), u=ramp(t,back-.128,back+.18);
      at[0]=pin[0]+.034;
      at[1]=pin[1]+.077+(1-u)*(.095+.5*sin(u*PI));
      at[2]=pin[2]+(1-u)*(.96+.29*sin(u*TAU));
      rot[0]=7.1*u;rot[1]=.32;rot[2]=.1;
      style.size=.153*ramp(t,back-.128,back-.045)*(1-ramp(t,until+.207,until+.298));
      style.color=colours[1];
      leaves.put(at,style);
    }
    leaves.end(); drops.end();
  }
  function draw(t,s,now) {
    flight(t,s,now);
    air(t,s,now);
    scatter(t,s,now);
  }
  return {root,draw};
}
return effect;
})();
