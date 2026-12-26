// Passage to the first storey. All distances in the port frame unless marked local.
const PI = Math.PI, mix = (a,b,u) => a+(b-a)*u;
const unit = x => Math.max(0, Math.min(1,x));
function ease(a,b,t) {
  const u = unit((t-a)/(b-a));
  return u*u*(3-2*u);
}
// Hermite tracks. Give each mark a velocity in metres per SECOND, also for
// unequal shot lengths. Waiting at either end implies zero velocity there.
function track(t, keys) {
  let i = 1;
  while (i < keys.length-1 && t > keys[i][0]) i++;
  const a = keys[i-1], b = keys[i], h = b[0]-a[0], u = unit((t-a[0])/h);
  return [1,2,3].map(j => mix(a[j],b[j],u*u*(3-2*u)) +
    h*u*(1-u)*((1-u)*(a[j+3]||0)-u*(b[j+3]||0)));
}
// The first stone riser is step zero. Time is measured in alternating
// footfalls, so left and right sample the same performance a beat apart.
const level = i => .32*Math.min(15,Math.max(0,i+1));
const climbAt=37.28, beat=3.5;
function strideAt(t) {
  const at=Math.min(t,43.25);
  const x=at+turns(-33.38,-32.94,-at)-turns(43,43.25,at);
  return beat*(x-climbAt)+.3*turns(-climbAt,-36.68,-x)-.34*turns(41.28,41.88,x);
}
// Each key holds phase, value and tangent per beat.
function curve(t,keys){
  for(let i=1;i<keys.length;i++){
    const [a,y,m=0]=keys[i-1],[b,z,n=0]=keys[i];
    if(t<=b){
      const u=unit((t-a)/(b-a));
      return mix(y,z,u*u*(3-2*u))+(b-a)*u*(1-u)*((1-u)*m-u*n);
    }
  }
  return keys[keys.length-1][1];
}
// Unbroken travel through the transition from long strides to treads.
function depth(p){
  return 59.62-.56*p+.202*turns(0,1,-p)-.104*turns(13.73,14.27,p);
}
const climbing = i => i>=-1 && i<14;
const tile = p => .01*ease(14.84,15,p);
function gait(p){
  const i=Math.floor(p), u=p-i;
  const climb=climbing(i);
  const run=ease(-2,.2,p)-ease(13.5,15.8,p);
  // Contact, absorb, drive, leave the stone, rise into the next landing.
  const up=curve(u,[[0,.68,.035],[.16,.697,.19],[.36,.74,.235],
    [.54,.772,.37],[.8,.951,.49],[1,1,.035]]);
  const flat=curve(u,[[0,.68,.035],[.16,.705,.19],[.52,.758],[.86,.712,-.265],[1,.68,.035]]);
  // Stand taller on level ground. Split the difference on both
  // changes of stride, where one foot is still walking and one climbs.
  const transition=ease(-1.6,-1,p)-ease(-.62,0,p)+ease(13.45,14,p)-ease(14.55,15,p);
  const hip=level(i)+tile(p)+(climb?up:flat)+.005*transition
    +.012*(1-ease(-2,-1,p)+ease(14,15,p));
  const a=PI*p, turn=-.108*Math.cos(a+.28);
  return {hip,run,turn,side:.036*Math.sin(a+.58),swing:Math.cos(a+.12)};
}
function footsteps(first,count){
  return Array.from({length:count},(_,i)=>{
    let a=33,b=43;
    for(let n=0;n<18;n++){
      const m=(a+b)*.5;
      if(strideAt(m)<first+i)a=m;
      else b=m;
    }
    return +b.toFixed(3);
  });
}

export const CUES = {
  coming: {glint:.35, horn:1.55, flyby:4.7, reverse:7.7, moor:10.45, gangwayDown:11, bell:12.6},
  going: {wood:[.24,.56,.86,1.14,1.44,1.84,2.88,3.2], ropes:3.18, gangwayUp:3.35,
    portEngine:3.6, starboardEngine:4.22, horn:4.6, lift:4.85, fullSpeed:10.65,
    cloud:11.5, breakThrough:13.6, prowWind:14.5, castle:18.1, lights:23.6, brake:28.2,
    mooring:31.3, land:32, gangway:32.05, landingBell:33.36,
    bridgeSteps:footsteps(-12,4), stone:footsteps(-8,28),
    door:37, doorStop:39.52, enter:41.4}
};

// Integral of smoothstep. The fans share an idle phase across the
// unbounded wait at the dock and accelerate without snapping to a new angle.
function turns(a,b,t) {
  const x = unit((t-a)/(b-a));
  return Math.max(0,t-b)+(b-a)*x*x*x*(1-.5*x);
}
export function coming(t,{dock,still,time=t,aspect=16/9}) {
  const e = (a,b) => ease(a,b,t);
  // Begin on the line of sight to the castle, in the pearl of the distance fog.
  const narrow = 1-ease(.55,1.58,aspect);
  const [x,y,z] = track(t,[
    [0,61,57,-405,28,8,66],[1,84-12*narrow,55,-263,-4,-12,146],
    [2.28,59-14*narrow,36,-130,-22,-9,48],
    [4,6,24,-76,-27,-4,29],[5.8,-18,15,-34,0,-4,17],
    [7.6,-7,9,-14,8,-3,5],[9.55,dock.x+.48,3.19,-8.84,0,-.8,.82],
    [11,dock.x,dock.y,dock.z]
  ]);
  const [yaw,pitch,bank] = track(t,[
    [0,1.15,-.12,0],[1.9,-.22,.04,.32,-.86,.09,0],[3.6,-1.16,.13,0],
    [5.15,-.65,.21,-.35,.72,0,0],[6.5,.84,.08,-.19,.84,-.12,.2],
    [8.4,1.67,-.075,.07],[10,1.54,.023,-.026],[11,dock.yaw,0,0]
  ]);
  const breath = still ? 0 : e(11,12.7)*Math.sin((t-11)*1.48);
  return {x,y:y+.032*breath,z,yaw,pitch:pitch+.001*breath,roll:still?0:bank,
    power:.16+.79*e(0,1.4)-.35*e(4.5,6.8)+.22*e(7,8.1)-.66*e(8.35,11),
    speed:1-e(3.2,10.6),rudder:.85*e(0,1)-1.8*e(2.6,4.7)+1.2*e(6.6,8.6)-.25*e(9,11),
    climb:.4*e(0,1)-.8*e(1,3)+.72*e(6,8)-.32*e(8,11),ropes:e(9.7,11),
    spin:still?0:.58*time+3.6*(t-turns(6,11,t)-8.5)};
}

function voyage(t,{dock,still,time=t}) {
  const e = (a,b) => ease(a,b,t);
  const [x,y,z] = track(t,[
    [4.25,dock.x,dock.y,dock.z],[6,5,8,-10,4,4.5,-2.5],
    [9,25,24,-30,6,7,-13],[12,34,54,-84,0,13,-21],
    [15,34,91,-149,0,7,-24],[19,30,105,-251,-1,3,-26],
    [23,31,119,-355,2,4,-26],[27,42,131,-454,2,1,-21],
    [30,45,132,-487]
  ]);
  const roll = -.14*e(4.8,7.1)+.19*e(7.5,11)-.09*e(11.5,14)+.04*e(14,17);
  const flight = {x,y,z,yaw:dock.yaw+PI/2*e(4.9,11)+.052*e(12,17)-.18*e(19,24)+.127*e(25,30),
    pitch:-.14*e(4,6)-.17*e(8,12)+.24*e(12.5,16)+.07*e(24,30),
    roll:still?0:roll,door:1-e(3.28,4.42),ropes:1-e(3.1,4.2),
    power:.16+.35*e(3.6,4.2)+.32*e(4.22,5)+.17*e(7,10)-.81*e(26,30),
    rudder:-.9*e(4,6)+.9*e(8,11),speed:e(4.3,12)*(1-e(26.5,30)),
    climb:e(4.1,5.9)-.8*e(12,15)-.2*e(25,30),spin:still?0:.58*time+3.6*(turns(3.6,6,t)-turns(26,30,t))};
  if(t<26.2)return flight;
  // Keep the incoming tangent through 27 s, turn across the wind,
  // then bleed off the last metre of sideways travel at the mooring.
  const [u,v,w]=track(t,[
    [23,31,119,-355,2,4,-26],[27,42,131,-454,2,1,-21],
    [28.85,52,124,-492,5,-6,-18],[30.45,48,114.2,-514.91,-4,-4,-8],
    [31.55,44.08,111.7,-520.12,0,.26,-1.2],[32,44.35,111.8,-520.43]
  ]);
  const brake=e(26.2,29.3), settle=e(29.3,32);
  return {...flight,x:u,y:v,z:w,
    yaw:mix(flight.yaw,1.5*PI, e(26.6,31.7))+.073*(e(28,30.7)-e(30.7,32)),
    pitch:flight.pitch+.15*brake-.215*e(29.1,31)+.065*e(31,32),
    roll:still?0:-.165*(e(26.8,29.3)-e(29.3,31.2))+.042*(e(30,31.22)-e(31.22,32)),
    rudder:-.8*(e(26.3,28)-e(29,31.9)),climb:flight.climb-.52*brake+1.32*e(29.1,31)-.8*e(31,32),
    power:flight.power+.38*(e(27.5,30.7)-e(30.7,32.6)),
    speed:flight.speed*(1-settle),ropes:e(31.25,32),door:e(32.05,33.58)};
}

function passenger(t,{from,dock,door,rail,still}) {
  const e = (a,b) => ease(a,b,t), turn = e(1.62,2.18)-e(2.52,3.16);
  const [dx,dy,dz] = door, [rx,ry,rz] = rail;
  if(t>=26.2) {
    const back=e(26.65,32.36), side=e(30.7,32.57);
    if(t<32.58)return {on:'ship',x:-1.93923*side,y:mix(ry,dy,e(27.3,29)),z:mix(rz,dz,back),
      yaw:PI*e(26.2,27.18)+PI*.5*e(31.3,32.57),mode:t<26.82?'prow':'walk',
      look:1,wonder:1-e(26.2,26.82),run:20*(9.25*back+1.93923*side),speed:44*(e(26.82,27.4)-e(31.5,32.4)),wind:still?0:.4};
    // Start just inside the hatch. Carry on past the apse under white.
    const phase=strideAt(t), d=depth(phase);
    const rise=turns(-1.3,-.5,phase)-turns(13.7,14.5,phase);
    return {on:'world',x:45,y:115.16+.32*rise,
      z:-592+mix(d,42.807692,e(43.12,43.4)),yaw:PI,
      mode:'ascend',phase,run:phase*11.2,speed:44*e(32.94,33.38)*(1-e(43,43.25)),wind:still?0:.18,still,
      glance:e(35,35.65)-e(35.84,36.64),
      gaze:.29*(e(33.7,34.42)-e(34.56,35.38))+.2*(e(36.8,38.7)-e(40.9,42.2))};
  }
  if (t<3.36) {
    const walk = u => 4.87*ease(0,2.02,u)+1.78*ease(2.67,3.36,u);
    const d = walk(t), speed = (walk(t+.001)-walk(t-.001))*10000;
    return {on:'world',x:mix(from,dock.x+dz,e(0,1)),y:6,z:-d,
      yaw:PI+(from<1.5?-.4:.4)*(1-e(.1,1))+turn*2.83,
      mode:'walk',run:20*d,speed,wind:.25};
  }
  const k = e(3.36,5), l = e(4.15,10.8), run = 1.65*k+(rz-dz)*l;
  return {on:'ship',x:mix(dx+1.25,rx,k),y:mix(dy,ry,e(7,10.8)),z:mix(dz,rz,l),
    yaw:PI/2*(1-e(3.88,5.15)),mode:t<10.8?'walk':'prow',run:(6.65+run)*20,
    speed:38*(1-e(9.3,10.8)),wind:still?0:1.4,look:e(15.7,18.75),wonder:e(17,21),still};
}

// Castle z at the front of the planted boot. The ankle is rigid,
// so the heel lifts around this point as the hip passes it.
const plant=i=>depth(i)-.358;
function soft(x,w){
  return x<=-w?0:x>=w?x:(x+w)**2/(4*w);
}
function stepLeg(J,p,g,sign){
  const left=sign>0, side=left?'L':'R';
  const i=Math.floor((p-(left?0:1))/2)*2+(left?0:1), u=p-i;
  // u runs from strike to strike of this foot. Hold the toe, trail
  // behind the driving hip, then clear each successive nosing in turn.
  const onSteps=climbing(i);
  let swing, lift;
  if(onSteps){
    swing=curve(u,[[.54,0],[.815,-.07],[1,-.027,.69],[1.37,.385,1.16],[1.8,.84,1.04],[2,1]]);
    lift=curve(u,[[.54,0],[.8,.184,.965],[1,.294,.31],[1.32,.37,.09],
      [1.62,.49,.67],[1.89,.663],[2,.64]]);
    if(i===13)lift-=.32*ease(1.32,1.95,u);
  }else{
    const v=unit((u-.83)/1.17);
    swing=ease(0,1,v);
    lift=.088*Math.sin(PI*v)**2+.036*Math.sin(PI*unit((u-1.6)/.4))**2;
    if(i===-2)lift+=.32*ease(1.36,1.82,u);
  }
  const z=mix(plant(i),plant(i+2),swing), h=level(i)+tile(p)+lift;
  // Cancel the pelvic shift and twist at each socket. Soften the
  // extremes of reach vertically, keeping both ground coordinates locked.
  const dx=-g.side+sign*.107*(1-Math.cos(g.turn));
  const dz=depth(p)-z+sign*.107*Math.sin(g.turn);
  const r=Math.hypot(g.hip-h-.005,dx,dz);
  const push=onSteps ? ease(.46,.59,u)*(1-ease(.72,.93,u)) : 0;
  const reach=.68+soft(r-.68,.025)-soft(r-.773-.002*push,.01);
  const dy=Math.sqrt(reach*reach-dz*dz);
  const thigh=.378, boot=Math.hypot(.37,.145);
  const knee=Math.acos(Math.min(1,Math.max(-1,(reach*reach-thigh*thigh-boot*boot)/(2*thigh*boot))));
  const angle=-Math.atan2(dz,dy)-Math.atan2(boot*Math.sin(knee),thigh+boot*Math.cos(knee));
  const leg=J['leg'+side];
  leg.rotation.y=-g.turn;
  leg.rotateZ(Math.asin(dx/dy));
  leg.rotateX(angle);
  J['shin'+side].rotation.x=knee+Math.atan2(.145,.37);
}
export const poses = {
  ascend(f,s){
    const p=s.phase, g=gait(p), k=g.run, accent=s.still ? 0 : 1;
    const a=g.swing*(.68+.32*accent), coat=.19*Math.cos(p*PI-.63);
    const tilt=.088+.15*k+.026*accent*Math.sin(p*2*PI+.17), twist=(.12+.065*k)*a;
    f.root.rotation.y=f.yaw=s.yaw;
    setPose(f,{hips:[0,g.turn,0],chest:[tilt,twist-g.turn,-.066*accent*Math.sin(p*PI)],
      head:[-tilt-s.gaze+.034*accent*Math.sin(2*PI*p-1.08),-twist*.71+.47*s.glance,.04*s.glance],
      armL:[-.12+(.24+.25*k)*a,0,.29],foreL:[-.69-.16*k-.14*a,0,0],
      armR:[-.015-(.4+.47*k)*a,0,-.18],foreR:[-.69-.46*k-.08*a,0,0],
      coatL:[.34+coat,0,.07],coatR:[.34-coat,0,-.07]});
    f.J.hips.position.y=g.hip-(s.y-115.16);
    f.J.hips.position.x=g.side;
    stepLeg(f.J,p,g,1);
    stepLeg(f.J,p,g,-1);
  },
  walk(f,s) {
    const stride=Math.sin(s.run*.23), bend=Math.cos(s.run*.23);
    const k=unit(s.speed/46), swing=stride*k;
    f.root.rotation.y=f.yaw=s.yaw;
    const goal={hips:[.025*k,.09*swing,0],chest:[.07*k,-.15*swing,0],head:[-.06*k,.06*swing,0],
      armL:[-.32+.2*swing,0,.24],foreL:[-.53,0,0],armR:[-.33*swing,0,-.18],foreR:[-.22-.32*k,0,0],
      legL:[-.44*swing,0,.05],legR:[.44*swing,0,-.05],
      shinL:[.04+.56*k*Math.max(0,bend),0,0],shinR:[.04+.56*k*Math.max(0,-bend),0,0],
      coatL:[.18+.13*swing,0,.04],coatR:[.18-.13*swing,0,-.04]};
    setPose(f,goal);
    f.J.hips.position.y-=.036*k*stride*stride;
  },
  prow(f,s) {
    const a = s.look, b = s.wonder;
    f.root.rotation.y = f.yaw = s.yaw;
    const goal = {chest:[.12-.13*b,-.16*(1-a),0],head:[-.1-.22*b,-.4*(1-a),.045],
      armL:[-.48,0,.27],foreL:[-.68,0,0],armR:[-.65,0,-.24-.5*a],foreR:[-.48,0,0],
      legL:[-.24,0,.09],shinL:[.33,0,0],legR:[.15,0,-.1],shinR:[.08,0,0],
      coatL:[.43,0,.15],coatR:[.49,0,-.11],tail:[-.38,0,0]};
    setPose(f,goal);
  }
};

function setPose({joints,J},goal) {
  for (const j of joints) {
    J[j.name].rotation.set(...(goal[j.name]||[0,0,0]));
    J[j.name].position.set(...j.at);
  }
  J.nock.position.y = -.2;
}

function shots(t,{aspect,from,still,rail},s) {
  const e = (a,b) => ease(a,b,t), {x,y,z} = s;
  const eye = (x,y,z,lx,ly,lz,fov,roll=0) => ({x,y,z,lx,ly,lz,fov,roll:still?0:roll});
  if (t<3.4) {
    // The rules freeze the scrolling strip while boarding. Its centre may
    // still lag Sella by many metres after a sprint up the stairs.
    const wide = Math.max(1,1.6/aspect), back = Math.max(1,wide/1.7);
    const scroll = typeof cam==='number' && typeof boss!=='undefined' ?
      Math.min((cam+320-boss.x)*.05,(WORLD.max-boss.x)*.05+9.6-41*wide*aspect*Math.tan(17*PI/180)) : from;
    const cx = .2*scroll;
    const k = e(0,still?2.95:2.48), q = e(0,3.7);
    return eye(mix(cx,3.35,q),mix(10.72,7.65,k),mix(41*back,still?4:1.05,k),
      mix(cx,1.5,k),mix(9.37,6.94,k),-4.9*k,mix(360/PI*Math.atan(Math.tan(17*PI/180)/back),31,q));
  }
  if (t<6.9) {
    const k = e(3,7.7);
    return eye(x-5-8*k,y+2+4*k,z+26+6*k,x+1,y+5,z,35+5*k,-.024*k);
  }
  if (t<10.35) {
    const k = e(6,11);
    return eye(x+24+11*k,y+19+7*k,z-12+9*k,x-4,y+1,z+3,41+6*k,.048*(1-k));
  }
  if (t<14.5) {
    const k = e(10,14.7);
    return eye(x+13+4*k,y+4+19*k,z+26+4*k,x,y+5.6,z-2,43+7*k,-.032*Math.sin(PI*k));
  }
  if (t<19.9) {
    const k = e(14.4,19.65), a = mix(still?0:.39,-1.24,k), r = 1.51-.25*k-.29*e(16.7,18.3);
    // Include the rise of the bow around the keel, not just its yaw.
    const forward = Math.cos(s.pitch)*rail[2]+Math.sin(s.pitch)*rail[1];
    const px=x+Math.sin(s.yaw)*forward, py=y+Math.cos(s.pitch)*rail[1]-Math.sin(s.pitch)*rail[2];
    const pz=z+Math.cos(s.yaw)*forward;
    const pan = .115+.17*k*k;
    return eye(px+r*Math.cos(a),py+1.74+.1*k,pz-r*Math.sin(a),
      px-r*pan*Math.sin(a),py+1.32+.56*k*k,pz-r*pan*Math.cos(a),44+14*k);
  }
  if (t<26.2) {
    const k = e(19,27);
    return eye(x+33-16*k,y+17+3*k,z+61-18*k,x+11,y+15-9*k,z-17,47-6*k);
  }
  // Cameras from here use castle coordinates.
  const local=(x,y,z,lx,ly,lz,fov)=>eye(45+x,134+y,z-592,45+lx,134+ly,lz-592,fov);
  if(t<32.58){
    const k=e(26.2,32.58);
    const [u,v,w]=track(t,[[26.2,76,29,170,-4,-7,-24],[29.1,56,6,104,-8,-6,-17],[33,29,-6,86,-4,-1,-1]]);
    // Bisect the two sight lines. The nearer subject travels much faster.
    const a=x-45,b=y-128,c=z+592;
    const r=Math.hypot(u-a,v-b,w-c), l=Math.hypot(u,v+11,w-52);
    const m=mix(.47,.36,k)*l/(mix(.47,.36,k)*l+mix(.53,.64,k)*r);
    return local(u,v,w,a*m,mix(-7-6*k,b,m)-2.36*k,mix(52,c,m),47-5*k);
  }
  if(t<35.78){
    const k=e(32.42,36.25);
    return local(5.2-1.4*k,-16.3-.76*k,62.47-.95*k,0,-17.85,68.87-4.52*k,41);
  }
  if(t<41.4){
    const k=e(35.78,41.4), d=depth(strideAt(t));
    const rise=turns(climbAt-.5,climbAt+.5,t)-turns(41.05,42.05,t);
    const floor=-18.84+mix(.32*beat*rise,4.8,e(40.9,41.4)), stop=e(39.8,41.4);
    const u=mix(still?-1.05:.48,-1.05,k), h=floor+mix(1.24,1.15,k)-.14*Math.sin(k*PI)**2;
    const z=mix(d+mix(3.49,6.45,k),57.5,stop);
    return local(u,h,z,mix(0,u,stop),h+.63+.52*Math.sin(k*PI)**2,z-6,60-14*k);
  }
  // title/title.js frame and last. Lead past her right shoulder, then
  // meet the axis of this narrower hall from the right. The host has no
  // view offset, so ease the small initial tilt to level during the move.
  const p=unit((t-41.4)/1.6), q=still?0:ease(0,1,p);
  const forward=still?0:ease(0,.967,p)**1.68, side=1-(1-q)**1.41;
  const d=mix(57.5,45.46,forward);
  const u=mix(mix(-1.05,1.63,side),.435*(d-44.86),ease(.64,.94,forward));
  const h=-14.04+mix(1.15,1.67,q)+.26*Math.sin(q*PI);
  const turn=Math.atan2(-u,d-44.86)*ease(0,1/1.31,p);
  const rest=still?0:e(43,44.55);
  return local(u*(1-rest),mix(h,-12.33,rest),mix(d,51.72,rest),
    (u+Math.sin(turn)*6)*(1-rest),mix(h+.63*(1-q),-11.11,rest),
    mix(d-Math.cos(turn)*6,45.72,rest),46+12*rest);
}

export function quay(J,{t}){
  // Keep the original distant castle intact up to the cut.
  if(t<26.2)J.porch.position.y-=2000;
  J.wingL.rotation.y=1.53*ease(37,39.45,t);
  J.wingR.rotation.y=-1.53*ease(37.09,39.57,t);
  for(const name of ['lineL','lineR'])J[name].scale.setScalar(.0001+.9999*ease(31.48,32,t));
}

export function going(t,o) {
  const ship = voyage(t,o), camera = shots(t,o,ship), e = (a,b) => ease(a,b,t);
  const k = e(3,13), p=unit((t-41.4)/1.6);
  const light=(o.still?ease(0,1,p):.036*ease(.75,.855,p)+.964*ease(.84,1,p))*(1-e(43,44.45));
  return {ship,sella:passenger(t,o),camera,above:t>=12.45,white:ease(.928,1,p)-.87*e(43,44.5),light,
    castle:{x:mix(94,45,k),y:mix(85,134,k),z:mix(-612,-592,k),yaw:.21*(1-k),
      scale:1,haze:.22+.56*e(9,13)-.75*e(17,23.5),first:e(23.6,25.9)},t,still:o.still};
}

// Where the garden drops away. A painted underlay at infinity, solid banks
// for parallax, then just one soft layer across the lens in the crossing.
const paint = `
float hash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float noise2d(vec2 p){
  vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),
             mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
}
float field(vec2 p){
  mat2 r=mat2(1.61,1.21,-1.21,1.61);
  return .55*noise2d(p)+.28*noise2d(r*p)+.17*noise2d(r*r*p);
}
const vec3 apricot=vec3(1.14,.49,.136), milk=vec3(1.54,1.04,.55),
  mauve=vec3(.31,.185,.266), rose=vec3(.83,.362,.246);
const vec3 sun=vec3(-.368,.116,-.922);
// Soft projected envelope, nacelles and tail. The banks and underlay use
// the same projection so the silhouette can run across a gap in the clouds.
float shadowAt(vec2 here,vec3 boat){
  vec2 p=here-boat.xz-vec2(12.,3.);
  float hull=length(p/vec2(4.1,10.));
  float fins=abs(p.x)*.18+abs(p.y-7.)*.48;
  float pods=length(vec2(abs(p.x)-3.4,abs(p.y)-2.4)/vec2(1.7,2.1));
  float blur=.26+smoothstep(85.,140.,boat.y)*.45;
  return 1.-.49*(1.-smoothstep(1.-blur,1.+blur,min(hull,min(pods,fins))));
}
`;
const horizon = `
varying vec3 ray;
uniform vec3 eye, boat;
void main(){
  vec3 d=normalize(ray);
  float h=max(.0,d.y),s=max(0.,dot(d,sun));
  float gold=pow(max(0.,s),11.);
  vec3 c=mix(apricot,vec3(.41,.084,.085),smoothstep(.0,.32,h));
  c=mix(c,vec3(.092,.13,.32),smoothstep(.24,.83,h));
  vec2 p=d.xz/(h+.16);
  float vapour=field(p*vec2(1.1,2.1)+field(p*3.)*.52);
  c=mix(c,mix(rose,milk,smoothstep(.57,.84,vapour)),
        smoothstep(.49,.74,vapour)*smoothstep(.02,.24,h)*.79);
  if(d.y<0.){
    float dist=max(1.,eye.y-74.)/max(.001,-d.y);
    vec2 hit=eye.xz+d.xz*dist;
    vec2 a=hit*vec2(.031,.056);
    float v=field(a+field(a*2.7)*.78);
    vec3 sea=mix(vec3(.64,.305,.278),rose,smoothstep(.28,.52,v));
    sea=mix(sea,milk,smoothstep(.49,.71,v));
    sea*=shadowAt(hit,boat);
    c=mix(c,sea,smoothstep(.015,.23,-d.y));
  }
  c+=vec3(1.,.72,.32)*(.43*gold+1.1*pow(max(0.,s),160.)+8.*smoothstep(.99918,.9995,s));
  gl_FragColor=vec4(c,1.);
}`;

function banks(T,group,uniforms,low=false) {
  const clouds = [];
  let seed=298;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  function bank(x,y,z,r,h) {
    clouds.push([x,y,z,r,h*.66,r*.87]);
    for(let i=0;i<12;i++) {
      const a=i*2.4, u=.57+.38*rand(), b=.29+.21*rand();
      clouds.push([x+r*u*Math.cos(a),y+h*(rand()*.47+.06),z+r*u*.8*Math.sin(a),r*b,Math.min(r*b*.85,h*b),r*b]);
    }
  }
  if(low) {
    for(let i=0;i<12;i++)bank(-195+i*37,7,-143+rand()*11,32,20+rand()*16);
    bank(-36,18,-122,30,31);
    bank(93,32,-130,36,42);
    bank(35,27,-139,32,28);
  } else {
    for(let i=0;i<42;i++){
      const x=34+(i%2?1:-1)*(104+rand()*181), z=-85-rand()*675;
      bank(x,72,z,24+rand()*35,19+rand()*58);
    }
    for(let i=0;i<24;i++) bank(34+rand()*94-47,70-7*(1-ease(0,3,i)),-128-i*21,16+rand()*18,8+rand()*11);
    bank(47,70,-149,21,10);
    bank(-44,71,-134,34,29); bank(91,74,-192,32,52);
    bank(-28,74,-278,31,28); bank(107,74,-363,32,72);
    bank(-47,73,-482,45,63); bank(138,76,-548,47,51);
  }
  
  const material=new T.ShaderMaterial({uniforms,vertexShader:`
    varying vec3 normalC, pos;
    void main(){
      vec4 p=instanceMatrix*vec4(position,1.);
      p.y+=max(0.,-normal.y-.35)*instanceMatrix[1].y*.55;
      p.xyz+=normal*(.38*sin(p.z*.73+p.x*.15)*sin(p.y*.77)+.71*sin(p.x*.43+p.y*.23)*cos(p.z*.32));
      pos=p.xyz;
      normalC=normal;
      gl_Position=projectionMatrix*modelViewMatrix*p;
    }`,fragmentShader:paint+`
    varying vec3 normalC,pos;
    uniform vec3 eye,boat;
    void main(){
      vec3 n=normalize(normalC), v=normalize(pos-eye);
      float distanceFog=smoothstep(24.,265.,length(pos-eye));
      float textureC=field((pos.xy+pos.z*vec2(.45,.7))*.145);
      float l=dot(n,vec3(-.5,.65,-.42))+.52*(textureC-.5);
      l+=.32*(noise2d((pos.xz+pos.y*.42)*.54)-.5);
      float edge=1.-abs(dot(n,v));
      float high=smoothstep(74.,124.,pos.y);
      vec3 c=mix(mauve,rose,smoothstep(-.51,.27,l+high*.36));
      c=mix(c,milk,smoothstep(.21,.76,l));
      c+=vec3(1.4,.84,.31)*smoothstep(.46,.93,edge)*smoothstep(-.55,.42,l);

      c*=.82+.18*smoothstep(58.,87.,pos.y);
      // A low luminous mist joins the lobes along the cloud floor.
      float base=1.-smoothstep(68.,84.,pos.y);
      c=mix(c,vec3(.87,.435,.301),base*.39);
      c+=vec3(.55,.28,.093)*smoothstep(.87,.99,dot(v,sun))*edge;
      c=mix(c,apricot,.68*distanceFog);
      c*=shadowAt(pos.xz,boat);
      gl_FragColor=vec4(c,1.);
    }`});
  // Smaller lobes and distant banks need fewer rings. Partition along
  // the route so Three can cull whole reaches once they are astern.
  const batches=new Map(), mat=new T.Matrix4();
  for(const cloud of clouds){
    const [x,,z,r]=cloud, detail=r>16 && Math.abs(x-34)<100;
    const key=Math.floor(-z/135)*2+Number(detail);
    if(!batches.has(key)) batches.set(key,[]);
    batches.get(key).push(cloud);
  }
  const geo=[new T.SphereGeometry(1,8,6),new T.SphereGeometry(1,14,10)];
  for(const [key,list] of batches){
    const m=new T.InstancedMesh(geo[key%2],material,list.length);
    list.forEach(([x,y,z,a,b,c],i)=>m.setMatrixAt(i,mat.makeScale(a,b,c).setPosition(x,y,z)));
    m.computeBoundingSphere();
    m.boundingSphere.radius+=2;
    group.add(m);
  }
}

// Short silk strokes and broad shreds of vapour share one instanced
// ribbon mesh. Fade before wrapping so scrubbing cannot leave a trail.
function wind(T,group,uniforms) {
  const geometry=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2,6,1));
  const seeds=[];
  for(let i=1;i<=116;i++) seeds.push(i*.618034%1,i*.41357%1,i*.75491%1,i*.32187%1);
  geometry.instanceCount=seeds.length/4;
  geometry.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(seeds),4));
  const m=new T.Mesh(geometry,new T.ShaderMaterial({uniforms,transparent:true,
    side:T.DoubleSide,forceSinglePass:true,depthWrite:false,
    vertexShader:`attribute vec4 seed;
      uniform float clock,gust;
      uniform vec3 boat;
      varying vec2 uvWind;
      varying float strength,soft;
      void main(){
        soft=step(.73,seed.w);
        float a=seed.x*6.283185,r=5.+seed.y*26.;
        float life=fract(seed.z+clock*(.29+seed.y*.12));
        float h=position.x*(2.+seed.z*5.+soft*6.);
        float dz=(life-.5)*109.+h;
        float slope=mix(.38,.095,smoothstep(12.,15.,clock));
        vec3 p=boat+vec3(r*cos(a),5.+r*sin(a)*.67-slope*dz,dz);
        p.y+=.21*sin(h*.29+6.*seed.w);
        vec4 v=modelViewMatrix*vec4(p,1.);
        v.y+=position.y*mix(.018+.039*seed.z,.72+seed.x*1.6,soft);
        uvWind=position.xy;
        strength=gust*smoothstep(.0,.24,life)*(1.-smoothstep(.76,1.,life))*smoothstep(1.,6.,-v.z);
        gl_Position=projectionMatrix*v;
      }`,fragmentShader:`varying vec2 uvWind;
      varying float strength,soft;
      void main(){
        float fade=1.-smoothstep(.0,1.,dot(uvWind,uvWind));
        gl_FragColor=vec4(2.7,2.32,1.66,fade*strength*mix(.36,.085,soft));
      }`}));
  m.frustumCulled=false;
  m.renderOrder=90;
  group.add(m);
  return m;
}

export function makeSky(T) {
  const group=new T.Group(), upper=new T.Group(), plane=new T.PlaneGeometry(2,2);
  group.add(upper);
  const sun=new T.DirectionalLight('#ffdf9e',2.8), fill=new T.HemisphereLight('#fff4f1','#ffc590',1.25);
  sun.position.set(-.7,.58,.54);
  sun.layers.enable(1);fill.layers.enable(1);
  upper.add(sun,sun.target,fill);
  const uniforms={eye:{value:new T.Vector3()},boat:{value:new T.Vector3()},clock:{value:0},gust:{value:0},mist:{value:0},openGate:{value:0}};
  const screen=`varying vec3 ray; varying vec2 st;
    void main(){
      st=position.xy;
      ray=transpose(mat3(viewMatrix))*vec3(st/vec2(projectionMatrix[0][0],projectionMatrix[1][1]),-1.);
      gl_Position=vec4(st,1.,1.);
    }`;
  function quad(parent,material,order) {
    const m=new T.Mesh(plane,new T.ShaderMaterial({uniforms,...material}));
    m.renderOrder=order;m.frustumCulled=false;parent.add(m);return m;
  }
  quad(upper,{depthWrite:false,vertexShader:screen,fragmentShader:paint+horizon},10);
  banks(T,upper,uniforms);
  const lower=new T.Group();
  banks(T,lower,uniforms,true);
  group.add(lower);
  const trails=wind(T,group,uniforms);
  const veil=quad(group,{transparent:true,depthWrite:false,depthTest:false,
    vertexShader:screen,fragmentShader:paint+`
    varying vec2 st;
    uniform float clock,mist;
    void main(){
      vec2 p=st*vec2(1.25,2.55)/(1.+.12*sin(clock*2.));
      float f=field(p+vec2(clock*.85,clock*1.6));
      float a=smoothstep(.03,.93,mist*1.97-1.29+f*1.12+(1.-st.y)*.14);
      a=max(a,smoothstep(.86,1.,mist));vec3 c=mix(vec3(.84,.41,.27),milk,smoothstep(.15,.83,f-.13*st.x));
      gl_FragColor=vec4(c,a);
    }`},1000);
  uniforms.light={value:0};
  uniforms.aspect={value:1};
  uniforms.door={value:new T.Vector3()};
  const spill=quad(upper,{transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending,
    vertexShader:screen,fragmentShader:`varying vec2 st;uniform float light,aspect;uniform vec3 door;
    void main(){
      vec2 d=(st-door.xy)*vec2(aspect,1.);
      float rad=.15+1.48*light;
      float warmth=exp(-dot(d,d)/(rad*rad));
      gl_FragColor=vec4(vec3(1.,.63+.13*light,.205+.25*light)*warmth*light*(1.+light*5.),1.);
    }`},950);
  // The door throws a widening fan down the stairs. One strip follows
  // the actual treads and risers so the light breaks at each nosing.
  const path=new T.BufferGeometry(), vertices=[], triangles=[];
  function edge(d,h,w) {
    const i=vertices.length/3;
    vertices.push(-w,h+.014,d,w,h+.014,d);
    if(i)triangles.push(i-2,i-1,i,i,i-1,i+1);
  }
  edge(44.6,4.81,3.8);
  edge(51,4.81,3.8);
  for(let i=14;i>=0;i--){
    const d=59.416-.56*i;
    edge(d,level(i),5.4);
    edge(d,level(i-1),5.4);
  }
  edge(65.37,0,5.4);
  edge(65.371,0,.69);
  edge(68.57,0,.69);
  path.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  path.setIndex(triangles);
  uniforms.walker={value:new T.Vector3()};
  uniforms.sole={value:new T.Vector4()};
  const carpet=new T.Mesh(path,new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`varying vec3 v;
      void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 v;
      uniform float openGate;
      uniform vec3 walker; uniform vec4 sole;
      void main(){
        float z=max(0.,v.z-50.7), x=abs(v.x)/(1.+z*.088);
        float beam=(1.-smoothstep(-.24,.32,x-2.36*openGate))
          *(1.-smoothstep(8.,13.,z))*smoothstep(.0,.25,openGate)*smoothstep(-2.,3.,openGate*31.-z);
        float band=1.-.29*exp(-190.*(x-1.42)*(x-1.42));
        vec3 p=v-walker;
        vec3 toe=v-sole.xyz;
        float contact=sole.w*exp(-45.*toe.x*toe.x-32.*toe.y*toe.y-38.*toe.z*toe.z);
        float soft=exp(-9.*p.x*p.x-5.*p.z*p.z-5.*p.y*p.y);
        float trail=exp(-15.*p.x*p.x)*smoothstep(-.2,.3,p.z)*(1.-smoothstep(.4,2.4,p.z));
        float shade=.44*contact+.24*soft+.15*beam*trail;
        float lit=beam*band*(.46-.026*z)*(.57+.43*abs(normalize(cross(dFdx(v),dFdy(v))+vec3(0.,1.e-10,0.)).y));
        gl_FragColor=vec4(mix(vec3(2.6,1.27,.41),vec3(.113,.038,.023),smoothstep(.0,.35,shade)),max(lit,shade));
      }`
  }));
  carpet.position.set(45,115.16,-592);
  carpet.renderOrder=85;
  upper.add(carpet);
  // The same gold flecks as in the autumn air, now rising in the light.
  const bits=new T.InstancedBufferGeometry();
  bits.setAttribute('position',plane.attributes.position);
  bits.setIndex(plane.index);
  const motes=[];
  for(let i=1;i<=88;i++)motes.push(i*.75488%1,i*.52119%1,i*.17835%1,i*.32187%1);
  bits.instanceCount=motes.length/4;
  bits.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(motes),4));
  const pollen=new T.Mesh(bits,new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`attribute vec4 seed;
      uniform float clock,openGate;
      varying vec2 uv0;varying float alpha;
      void main(){
        float time=clock-37., life=fract(seed.y+time*(.05+seed.w*.07));
        float z=46.+seed.z*11.;
        float x=(seed.x-.5)*5.5+.24*sin(seed.w*19.+time);
        float y=life*5.-.54*max(0.,z-51.);
        vec4 v=modelViewMatrix*vec4(x,y,z,1.);
        uv0=position.xy;
        v.xy+=uv0*(.032+seed.w*.054)*vec2(.73,1.);
        alpha=openGate*sin(3.141593*life)*smoothstep(.75,2.,-v.z);
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`varying vec2 uv0;varying float alpha;
      void main(){
        float r=dot(uv0,uv0);
        float a=.23*(1.-smoothstep(.0,1.,r))+(1.-smoothstep(.01,.12,r));
        gl_FragColor=vec4(3.5,1.98,.49,a*alpha);
      }`
  }));
  pollen.position.set(45,119.96,-592);
  pollen.frustumCulled=false;
  pollen.renderOrder=105;
  upper.add(pollen);
  const glow=quad(upper,{transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`varying vec2 p;
      void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;uniform float openGate;
      void main(){
        float light=1.-smoothstep(.0,1.,length(p));
        float door=1.-smoothstep(.5,.8,length(vec2(p.x,max(p.y,0.))));
        gl_FragColor=vec4(vec3(1.,.64,.23)*(light*light*.49+door*1.38),openGate);
      }`},100);
  glow.position.set(45,122.62,-547.3);glow.scale.set(3.6,3.8,1);
  return {group,update(now,dt,f,camera){
    group.visible=!!f;
    if(!f)return;
    const {t,camera:c,ship:s}=f;
    upper.visible=f.above;
    lower.visible=t>=10.35&&!f.above;
    uniforms.eye.value.set(c.x,c.y,c.z);
    uniforms.boat.value.set(s.x,s.y,s.z);
    uniforms.clock.value=f.still?0:t-turns(43,45,t);
    trails.visible=!f.still&&t>9&&t<26.2;
    uniforms.gust.value=ease(9,11.1,t)-.58*ease(14,15,t)-.42*ease(23,26.2,t);
    uniforms.mist.value=ease(10.92,12.41,t)-ease(12.51,13.89,t);
    veil.visible=t>=10.35&&t<14.48;
    carpet.visible=t>33.45;
    const phase=f.sella.phase||0, step=Math.floor(phase+.13), u=phase-step;
    uniforms.walker.value.set(0,f.sella.y-115.16,t>=43?0:f.sella.z+592-.16);
    uniforms.sole.value.set(step%2 ? .107 : -.107,level(step),t>=43?0:plant(step)+.06,
      ease(-.13,0,u)*(1-ease(0,.27,u-(climbing(step) ? .54 : .60))));
    pollen.visible=glow.visible=t>37;
    uniforms.openGate.value=ease(37,39.5,t);
    spill.visible=f.light>0;
    uniforms.light.value=f.light;
    uniforms.aspect.value=camera.aspect;
    if(spill.visible){
      const door=uniforms.door.value;
      if(f.still)door.set(0,0,0);
      else door.set(camera.position.x-c.x+45,121.55,-547.14).project(camera);
    }
  }};
}
