// Level 2: how the elite moves, and what one sees of its big attack. By Astra. ATTACKS: rules/elite-attacks.js. Loaded by view/elite.js
import {RED, RED_L} from './elite.js';
const harvest = ATTACKS['02'];
const {go, back, time} = harvest;
// Match the rotating model's swept radius and half-metre grip offset.
const flyingScale = harvest.danger(go)[0].r / 1.66;
export const size = {hw: 12, h: 67, aim: 40}, stride = 2.12;
export const hits = {strike: .7, special: go, drop: .9};
export const clips = {
  arrive: {time: 1.8}, idle: {time: 4, loop: true},
  walk: {loop: true, stride, speed: 1.9, time: stride/1.9},
  strike: {time: 1.2, blend: .1}, special: {time, blend: .1},
  hurt: {time: .35, blend: .05}, dazed: {time: 2.4, loop: true}, fall: {time: 1.5, blend: .08}
};
const {sin,cos,PI}=Math;
// Hip displacement, spine, hat pitch, upper sleeve, forearm, blade,
// far sleeve and forearm. All angles here are in the side view, in world space.
const rest = [0,0,0,0,.1,-1.42,0,-.24,-.76];
const bow = [-.52,-.14,.66,.55,-.19,-1.79,.32,.6,.18];
const crown = [.052,0,-.16,-.19,-1.29,-2.14,-.33,1.52,1.24];
const draw = [.033,-.074,-.23,.11,-3.05,-3.62,-2.56,-1.38,-1.76];
const mow = [-.4,-.062,.61,.41,1.13,-1.04,1.048,1.28,.88];
// The weight sinks into the rear shoe before the low horizontal cast.
const reap = [-.306,-.09,.24,.14,1.43,-.04,-2.76,-1.13,-1.68];
const flat = Math.atan2(.848,.53)-PI;
const cast = [
  .55-1.48-.65*cos(.68)+.55*cos(.18)+.58*cos(.67),
  harvest.blade(go)-.5*flyingScale-.65*sin(.68)+.55*sin(.18)-.58*sin(.67),
  .68,.39,.18,-.67,flat,1.58,1.26
];
const salute = [.04,0,-.116,-.12,-1.53,-1.83,flat,1.11,.69];
const brim = [.012,0,-.06,.02,-1.42,-2.86,flat,.37,.09];

export function pose(J, clip, t, s, H) {
  const {step,limb,ramp,mix} = H;
  let [y,z,lean,nod,a,b,w,c,d]=rest;
  let elbow=0, sway=0, hem=0, stream=0, turn=.34, roll=0;
  let l=.37,r=-.37,ly=0,ry=0,lp=0,rp=0;
  const pulse=(p,q,u,v)=>ramp(t,p,q)*(1-ramp(t,u,v));
  const keys=(...frames)=>{
    for(let i=1;i<frames.length;i++){
      const [end,to]=frames[i], [start,from]=frames[i-1];
      if(t<=end || i===frames.length-1){
        const f=ramp(t,start,end);
        [y,z,lean,nod,a,b,w,c,d]=from.map((x,k)=>mix(x,to[k],f));
        return;
      }
    }
  };
  if(clip==='idle'){
    y=.028*pulse(0,.82,.82,1.74);
    nod=.12*pulse(1.78,2.13,2.27,2.63);
    turn+=.24*pulse(1.84,2.18,2.29,2.68);
    stream=.21*pulse(2.7,3.15,3.2,4);
  }
  if(clip==='arrive'){
    keys([0,bow],[.28,[-.6,-.12,.81,.65,-.04,-1.81,.44,.89,.36]],
      [.78,crown],[1.17,crown],[1.8,rest]);
    const enter=1-ramp(t,0,.44);
    l-=.52*enter; ly=.265*sin(PI*enter);
    hem=.49*(1-ramp(t,.36,.95))-.113*pulse(.88,1.15,1.2,1.76);
    stream=.24*pulse(.42,.87,.87,1.55);
    nod+=.28*pulse(.89,1.14,1.4,1.8);
  }
  if(clip==='walk'){
    const p=s.run/stride, phase=p*2*PI;
    const L=step(p,.56,stride),R=step(p+.5,.56,stride);
    l=L.z;r=R.z;
    ly=L.y*.31; ry=R.y*.39;
    lp=L.y*(.15+.45*cos(PI*L.t)); rp=R.y*(.21+.53*cos(PI*R.t));
    y=-.058-.078*cos(2*phase-.6);
    sway=.085*sin(phase-.17);
    lean=.06+.056*sin(2*phase);
    nod=.023-.071*cos(2*phase-.85);
    a+=.29*cos(phase-.35); b+=.1*sin(phase);
    w=.103*cos(phase-1.11);
    c-=.57*cos(phase-.36); d-=.51*cos(phase-.65);
    hem=.195+.112*cos(2*phase-1.63);
    stream=.146+.086*sin(2*phase-.6);
  }
  if(clip==='strike'){
    keys([0,rest],[.115,[-.14,0,.24,.17,.19,-1.24,.23,.28,-.35]],
      [.475,draw],[.55,draw],[.7,mow],[.772,mow],[1.2,rest]);
    elbow=.57*pulse(.18,.348,.581,.67);
    const j=t<.7?0:sin(39*(t-.7))*Math.exp(-15*(t-.7))*(1-ramp(t,.95,1.2));
    w-=.091*j; nod+=.15*j;
    hem=-.15*pulse(.18,.48,.54,.75)+.54*pulse(.56,.785,.79,1.2);
    stream=.38*pulse(.55,.74,.77,1.13);
  }
  let twist=0, sweep=0, bank=0;
  J.hand.scale.setScalar(.001);
  if(clip==='special'){
    const peak=(go+back)*.5;
    const flying=t>=go && t<back;
    keys([0,rest],[go*.21,[-.06,.06,.113,.11,-.68,-1.63,.18,-.07,-.38]],
      [go*.77,reap],[go*.855,reap],[go,cast],[go+.082,cast],
      [go+.49,salute],[peak-.41,salute],[peak-.15,brim],
      [peak+.04,[0,.04,.074,.37,-1.05,-2.85,flat,.27,.12]],
      [peak+.18,brim],[back-.44,salute],[back-.235,[-.06,.039,.08,.23,-1.41,-1.6,flat,.81,.38]],
      [back,cast],[back+.135,reap],[back+.22,[-.393,-.124,.31,.52,1.18,-.49,-2.69,-.87,-1.03]],
      [time,rest]);
    const wind=pulse(go*.18,go*.74,go*.856,go)+pulse(back,back+.128,back+.166,time);
    twist=.82*wind;
    turn-=twist+.16*pulse(go+.08,go+.52,back-.28,back);
    hem=-.19*wind+.52*pulse(go*.866,go+.093,go+.136,go+.6)
        +.56*pulse(back-.22,back+.052,back+.071,back+.26);
    stream=.43*pulse(go*.87,go+.093,go+.15,go+.61)
          -.19*pulse(peak-.16,peak+.102,peak+.11,peak+.39)
          +.35*pulse(back-.06,back+.082,back+.121,time);
    roll=.14*pulse(peak-.28,peak-.015,peak+.1,peak+.39)-.23*pulse(back+.092,back+.215,back+.26,time);
    // Lay the blade flat, then sweep around the outside of the forward knee.
    elbow=-.43*pulse(peak-.365,peak-.149,peak+.185,peak+.38);
    bank=-PI*.5*pulse(go*.8,go*.923,back+.065,back+.144);
    sweep=-PI*pulse(go*.887,go,back,back+.114);
    const fold=pulse(go*.931,go,back,back+.069);
    J.scythe.scale.setScalar(flying?.001:mix(1,flyingScale,fold));
    if(flying) J.hand.scale.setScalar(1);
  }
  if(clip==='hurt'){
    const u=pulse(0,.085,.085,.35);
    y=-.128*u; z=-.094*u; lean=-.38*u; nod=-.54*pulse(.03,.119,.119,.34);
    a-=.57*u; b-=.33*u; w-=.19*u; c-=.61*u; d-=.48*u;
    hem=-.15*u;
  }
  if(clip==='dazed'){
    const h=2*PI*t/2.4;
    y=-.32+.063*cos(2*h); z=-.078+.068*sin(h); lean=.45+.138*sin(h);
    nod=.68+.166*cos(2*h-.7); turn=.84+.25*sin(h); roll=.27*cos(h);
    a=.81+.18*sin(h); b=-.23+.14*sin(h-.56); w=-1.86+.15*cos(h);
    c=-.57+.26*cos(h); d=-.29+.12*cos(h-.6);
    hem=.27-.107*sin(h);
  }
  if(clip==='fall'){
    elbow=.28*pulse(.233,.33,.41,.485);
    const prone=[-1.01,-.21,1.45,.907,.89,1.81,-2.24,-1.57,-1.46];
    keys([0,rest],[.184,[-.117,-.14,-.28,-.49,-.5,-1.85,-.16,-.78,-1.13]],
      [.55,[-.81,-.22,.37,.31,1.45,-1.08,-1.81,-.93,-1.39]],
      [.655,[-.74,-.22,.52,.52,1.97,-.08,-1.97,-1.09,-1.43]],
      [.9,prone],[1.35,prone]);
    // The shoes skid out as the knees give way.
    const down=ramp(t,.195,.44);
    const skid=z-Math.sqrt(1.403**2-(1.25+y)**2);
    l=mix(l,skid,down); r=mix(r,skid+.003,ramp(t,.18,.47));
    hem=.845*ramp(t,.15,.57)-.137*ramp(t,.9,1.26);
    nod-=.168*pulse(.9,.985,.99,1.21);
    stream=-.46*ramp(t,.69,.95)+.19*ramp(t,.96,1.27);
  }
  J.hip.position.x+=sway; J.hip.position.y+=y; J.hip.position.z+=z;
  J.chest.rotation.x=lean;
  J.head.rotation.set(nod-lean,turn,roll);
  J.tails.rotation.x=hem;
  J.ribbon.rotation.x=stream;
  // Lift the elbow out past the brim. Counter-rotate at the cuff
  // so the blade keeps its broad side towards the player.
  J.armL.rotation.set(a-lean,0,elbow);
  J.foreL.rotation.set(b-a,0,-elbow,'ZXY');
  J.scythe.rotation.x=w-b;
  J.armR.rotation.x=c-lean; J.foreR.rotation.x=d-c;
  if(clip==='special'){
    J.chest.rotation.y=twist;
    J.armL.rotation.set(a-lean,-twist,elbow,'YXZ');
    J.armR.rotation.set(c-lean,-twist,0,'YXZ');
    J.scythe.rotation.set(-b,sweep,bank,'XYZ');
    J.scythe.rotateX(w);
  }
  for(const [k,x,f,h,pitch] of [['L',.19,l,ly,lp],['R',-.19,r,ry,rp]]){
    const lift=Math.max(0,.356*sin(pitch),-.224*sin(pitch));
    limb('leg'+k,'shin'+k,[x,0,0],[x,h+lift,f],{foot:'foot'+k,pitch});
  }
}

/* ---------- its big attack ---------- */
export const effect = (() => {
// Harvest. The rule owns the road space and both halves of the flight.

function effect(T, kit) {
  const {rule, ramp, mix, rand} = kit;
  const {go, back} = rule, duration=back-go;
  const {sin,cos,PI}=Math, tau=2*PI;
  const root=new T.Group(), wheel=new T.Group(), weapon=kit.copy();
  root.add(wheel);
  wheel.add(weapon.root);

  // The cut sweeps back from the hook of the real scythe. A separate
  // bevel of moonlight runs along its outside edge.
  function sickle(start, span, radius, width, height, bevel, color, alpha){
    const verts=[], faces=[], steps=36;
    for(let i=0;i<=steps;i++){
      const u=i/steps, a=start+span*u;
      const thick=width*Math.pow(sin(PI*u),.75)*(1.36-.89*u);
      const outer=radius-(bevel?0:.24*thick);
      const inner=radius-(bevel ? .26 : 1)*thick;
      verts.push(outer*sin(a),height,outer*cos(a),inner*sin(a),height,inner*cos(a));
      const k=2*i;
      if(i)faces.push(k-2,k-1,k,k,k-1,k+1);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
    geo.setIndex(faces);
    const mesh=new T.Mesh(geo,kit.paint(color,{alpha}));
    wheel.add(mesh);
    return mesh;
  }
  sickle(.03,4.46,1,.57,.035,false,RED,.97);
  sickle(.03,4.46,1,.57,.035,true,RED_L,1);
  sickle(4.91,1.26,.94,.13,-.054,false,RED,.88);
  sickle(4.91,1.26,.94,.13,-.054,true,RED_L,1);

  const radius=rule.danger(go)[0].r;
  wheel.scale.setScalar(radius);
  // Measured sweep of the unscaled blade, including its farthest horn.
  weapon.root.scale.setScalar(1/1.66);
  // A pair of straw-coloured sweeps left in the slipstream. Sample the
  // actual trajectory, so they shorten and fold at the turnaround.
  function wake(color, seconds, width, rise){
    const steps=16, xy=new Float32Array(6*(steps+1)), faces=[];
    for(let i=0;i<steps;i++){
      const n=i*2;
      faces.push(n,n+1,n+2,n+2,n+1,n+3);
    }
    const geo=new T.BufferGeometry(), attr=new T.BufferAttribute(xy,3);
    geo.setAttribute('position',attr);
    geo.setIndex(faces);
    const mesh=new T.Mesh(geo,kit.paint(color,{alpha:.81}));
    mesh.frustumCulled=false;
    root.add(mesh);
    return function update(t,s){
      mesh.visible=t>=go && t<back+seconds;
      if(!mesh.visible)return;
      const start=Math.max(go,t-seconds), end=Math.min(t,back);
      for(let i=0;i<=steps;i++){
        const u=(t-mix(end,start,i/steps))/seconds;
        const z=rule.blade(t-u*seconds), k=i*6;
        const y=s.ground(z)+.55+rise*(.42+.58*u*u);
        const h=width*(1-u)*(.5+sin(PI*u));
        xy[k]=xy[k+3]=-.53;
        xy[k+1]=y+h; xy[k+4]=y-h;
        xy[k+2]=xy[k+5]=z;
      }
      attr.needsUpdate=true;
    };
  }
  const upper=wake('#ffeab4',.206,.069,.51);
  const lower=wake('#ffbb48',.173,.052,-.38);

  // The cut ears have a bent stem, two ranks of grain and one long awn.
  function corn(ear,count){
    const v=[],colors=[];
    function shard(y,z,Y,Z,w,bright,shade){
      const dy=Y-y,dz=Z-z,l=Math.hypot(dy,dz);
      const a=y+.42*dy, b=z+.42*dz;
      v.push(0,y,z, .023,a-w*dz/l,b+w*dy/l, 0,Y,Z,
             0,y,z, 0,Y,Z, -.023,a+w*dz/l,b-w*dy/l);
      const c=new T.Color(bright), d=new T.Color(shade);
      for(const x of [c,c,c,d,d,d])colors.push(x.r,x.g,x.b);
    }
    if(ear){
      shard(-.32,-.05,.34,0,.026,'#ffcb59','#a05a20');
      for(let i=0;i<3;i++){
        const y=-.06+i*.088;
        for(const k of [1,-1])
          shard(y,0,y+.152,k*(.117-i*.015),.05,'#ffe197','#df8829');
      }
      shard(.17,0,.424,.011,.043,'#fff0ae','#ed9c23');
    }else{
      shard(-.19,-.04,.21,.076,.035,'#ffe7a4','#efaa36');
    }
    const geo=new T.BufferGeometry(), mat=kit.paint('#ffffff');
    mat.vertexColors=true;
    geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    const batch=kit.many(geo,mat,count);
    root.add(batch);
    return batch;
  }
  const ears=corn(true,12), straw=corn(false,32);
  const at=[0,0,0], style={turn:[0,0,0],size:1};
  const cuts=[];
  for(let i=0;i<52;i++){
    const when=mix(go,back,(i+.2+rand(i)*.56)/52);
    const dir=when<(go+back)*.5?1:-1;
    const ear=i%3===0;
    for(let j=0;j<2;j++){
      const id=i*2+j;
      cuts.push({when,z:rule.blade(when),x:-1+rand(id,2)*1.12,
        life:Math.min(rule.until+.283-when,.37+rand(id,4)*.26),
        high:.36+rand(id,5)*(ear&&j===0?1.12:.59), spin:dir*(4+rand(id,6)*4),
        drift:-dir*(.18+rand(id,7)*.98), lean:dir*(rand(id,8)-.5)*2,
        size:.8+rand(id,9)*.55,batch:ear&&j===0?ears:straw});
    }
  }
  function chaff(t,s){
    ears.start(); straw.start();
    for(let i=0;i<cuts.length;i++){
      const cut=cuts[i], u=(t-cut.when)/cut.life;
      if(u<=0 || u>=1)continue;
      at[0]=cut.x; at[2]=cut.z+cut.drift*u;
      at[1]=s.ground(at[2])+.5*(1-u)+4*cut.high*u*(1-u);
      style.size=cut.size*ramp(u,0,.105)*(1-ramp(u,.61,1));
      style.turn[0]=cut.lean+cut.spin*u;
      style.turn[1]=.56*sin(i+6*u);
      cut.batch.put(at,style);
    }
    ears.end(); straw.end();
  }
  function draw(t,s,now){
    upper(t,s); lower(t,s); chaff(t,s);
    wheel.visible=weapon.root.visible=t>=go && t<back;
    if(!wheel.visible) return;
    const z=rule.blade(t);
    const spread=ramp(t,go,go+.102)*(1-ramp(t,back-.102,back));
    wheel.position.set(mix(.73,-.32,spread),s.ground(z)+.55,z);
    wheel.rotation.set(0,-tau*7*(t-go)/duration,-.415*spread,'ZYX');

  }
  return {root,draw};
}
return effect;
})();
