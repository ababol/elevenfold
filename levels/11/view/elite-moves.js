// Level 11: how the elite moves, and what one sees of its big attack. By Astra. ATTACKS: rules/elite-attacks.js. Loaded by view/elite.js
const hunt = ATTACKS['11'];
export const size = {hw: 28, h: 68, aim: 37}, stride = 1.65;
export const hits = {strike: .7, special: hunt.go[0], drop: .9};
export const clips = {
  arrive: {time: 1.8}, idle: {time: 4, loop: true},
  walk: {loop: true, stride, speed: 1.9, time: stride/1.9},
  strike: {time: 1.2, blend: .08}, special: {time: hunt.time, blend: .08},
  hurt: {time: .35, blend: .04},
  dazed: {time: 2.4, loop: true}, fall: {time: 1.5, blend: .08}
};
const {sin,cos,PI,hypot} = Math, tau = 2*PI;
// All spear angles are measured forward from the vertical. Coordinates of
// the two fists are independent so the pole can swing outside the coat.
export function pose(J, clip, t, s, H) {
  const {step,ramp,mix,ring,now,rest,limb} = H;
  const r = (a,b) => ramp(t,a,b), pulse = (a,b,c,d) => r(a,b)*(1-r(c,d));
  let dy=0, dz=0, dx=0, lean=0, roll=0, chin=0, turn=0, gape=0, ear=0, hem=0, bell=0;
  let slide=0, fold=0, swell=0, tumble=0;
  let gx=.788, gy=1.46, gz=1.373, angle=.61, call=0;
  let px=-.72, py=1.39, pz=.92, wrist=0;
  let lz=.255, rz=-.255, ly=0, ry=0, lp=0, rp=0;
  let pitch=1.14;
  if(clip==='idle') {
    const breath=pulse(0,1.05,1.19,2.38);
    dy=.037*breath; chin=-.066*breath; bell=-.034*breath;
    ear=.45*pulse(2.42,2.53,2.54,2.78)-.105*pulse(2.72,2.83,2.84,2.99);
    angle+=.095*pulse(3,3.27,3.36,4);
  } else if(clip==='walk') {
    const a=s.run/stride, L=step(a,.6,stride), R=step(a+.5,.6,stride);
    const weight=sin(tau*(a-.04)), bob=cos(2*tau*(a-.305));
    dx=.094*weight; roll=.043*weight; dy=-.062+.057*bob;
    lz=L.z; rz=R.z; ly=.254*L.y; ry=.254*R.y;
    lp=L.y*(.72-1.026*L.t); rp=R.y*(.72-1.026*R.t);
    lean=.063+.043*sin(2*tau*a); chin=-.056-.035*sin(2*tau*(a-.065));
    hem=.06+.075*sin(tau*2*(a-.049)); bell=.055*sin(2*tau*a);
    gy+=dy+.034*weight; gz+=.039-.075*cos(tau*a); gx+=dx;
    angle+=.045*weight+.056; py+=dy; pz+=.18*cos(tau*a); px+=dx;
    ear=.12*sin(2*tau*(a-.1));
  } else if(clip==='arrive') {
    const low=1-r(.17,.69), rise=pulse(.25,.68,1.13,1.8), show=pulse(.36,.79,1.18,1.77);
    dy=-.226*low+.069*rise; lean=.64*low-.231*rise; chin=-.22*low-.239*show;
    gape=.51*pulse(.43,.64,1,1.4); ear=.48*low-.14*rise;
    bell=-.17*show+.145*ring(t-.76,17,5)*pulse(.76,.84,1.43,1.8); hem=.14*low-.09*show;
    angle+=.89*low-.067*show; gy+=1.06*show-.44*low; gz-=.69*low+.021*show; gx+=.28*low;
    pz-=.75*show; px-=.53*show; py+=.52*show-.39*low; wrist+=.86*show;
    lz-=.523*(1-r(0,.39)); ly=.243*pulse(0,.16,.17,.39);
    rz-=.16*(1-r(.39,.68)); ry=.152*pulse(.39,.52,.52,.68);
  } else if(clip==='strike') {
    const draw=pulse(.025,.484,.559,.7), drive=pulse(.526,.7,.814,1.2);
    const thrust=pulse(.566,.7,.796,1.2), recoil=pulse(.768,.801,1,1.2)*ring(t-.788,37,13);
    dy=-.171*draw-.236*drive+.027*recoil;
    dz=-.699*draw-.482*drive; lean=-.246*draw+.396*drive-.043*recoil;
    chin=.367*draw-.28*drive; gape=.28*drive; ear=.55*drive;
    hem=-.115*draw+.219*pulse(.584,.76,.841,1.2); bell=-.21*draw-.06*drive;
    gx+=.394*pulse(.038,.25,.88,1.2);
    slide=.478*pulse(.11,.49,.853,1.157)-.225*thrust;
    gy+=-.326*draw-.56*thrust+.026*recoil;
    gz-=2.548*draw+.898*thrust+.047*recoil;
    angle+=(PI/2-.61)*pulse(.02,.408,.907,1.2);
    pz-=.363*draw+1.12*drive; py+=.323*draw-.361*drive;
    px-=.311*drive; wrist=1.45*drive;
    // Plant the trailing boot, then stamp forward with the other one.
    rz-=.848*pulse(.014,.294,.917,1.193);
    ry=.156*pulse(.014,.144,.144,.294)+.167*pulse(.917,1.051,1.051,1.193);
    rp=.552*pulse(.511,.686,.856,1.162);
    lz+=.066*pulse(.535,.68,.85,.917)-.444*pulse(.294,.486,.536,.68);
    ly=.358*pulse(.294,.475,.58,.68)+.08*pulse(.85,.882,.882,.917);
  } else if(clip==='special') {
    const first=hunt.go[0], last=hunt.go[hunt.go.length-1], end=hunt.time;
    const fetch=pulse(0,.154,.181,.49), lift=pulse(.15,.644,last+.19,end-.22);
    call=pulse(.168,.61,last+.205,end-.105);
    const spent=pulse(last+.165,last+.374,end-.254,end);
    let note=0, follow=0;
    for(const g of hunt.go) {
      const finish=g===last;
      const snap=pulse(g-.051,g+.047,g+(finish?.16:.092),g+(finish?.298:.395));
      note+=snap*(finish?1.18:1);
      follow+=pulse(g+.017,g+.123,g+.149,g+.339);
      swell+=pulse(g-(g===first?.49:.424),g-.044,g,g+.175);
    }
    lean=.215*fetch-.055*lift-.139*note+.449*spent;
    chin=.191*fetch-.045*lift-.212*note+.384*spent;
    gape=.1*lift+.37*spent;
    pitch+=.19*lift-.46*note+.27*spent;
    dy=-.135*fetch+.053*swell+.042*note-.218*spent;
    dz=-.055*lift-.084*note;
    ear=.33*fetch-.198*note+.371*follow+.84*spent;
    hem=-.097*follow+.119*spent;
    bell=-.28*spent;
    // Swing the shaft down to clear the bell, then prop the body on it.
    angle+=.736*lift-.146*spent;
    gx+=.303*lift+.183*spent; gz-=1.061*lift-.132*spent;
    gy-=.295*lift+.05*fetch;
    slide=-.361*spent;
    gy=mix(gy,1.48*cos(angle)+.06*sin(angle),spent*(1-lift));
    gy=Math.max(gy,1.48*cos(angle)+.06*sin(angle));
  } else if(clip==='hurt') {
    const snap=pulse(0,.083,.093,.35);
    dy=-.091*snap; lean=-.264*snap; chin=-.207*snap; gape=.29*snap;
    gx+=.18*snap; gz-=.284*snap; angle+=.452*snap; gy+=.12*snap; py+=.367*snap;
    ear=.39*pulse(.054,.119,.119,.35);
  } else if(clip==='dazed') {
    const a=t/2.4*tau;
    dx=.09*sin(a); roll=.192*sin(a); dy=-.198+.047*sin(2*a);
    lean=.427+.10*cos(a); chin=.545+.167*sin(2*a-.533); turn=.288*sin(a-.433);
    gape=.438+.088*cos(2*a); ear=.89+.154*sin(a); bell=-.38+.14*sin(2*a);
    gx=1.176+dx; gy=1.03+.048*cos(2*a); gz=.202+.192*sin(a);
    angle=1.992+.114*sin(a); px=-1.05+dx; py=.75; pz=.589; wrist=1.04;
  } else if(clip==='fall') {
    const shock=pulse(0,.14,.171,.428), buckle=r(.136,.456);
    const crash=r(.45,.856), bounce=pulse(.856,.933,.933,1.066);
    fold=crash-.146*bounce; tumble=r(.91,1.268);
    // The boots roll onto their toes and the knees touch first.
    // From here the thigh swings about the grounded knee.
    const thigh=hypot(.45,.305), calf=hypot(.47,.305);
    const sweep=1.34*crash;
    dy=(.299+thigh*cos(sweep)-1.08)*buckle; dz=.125*crash;
    lp=rp=.332*buckle;
    const ankle=.16*cos(lp)+.455*sin(lp);
    const heel=dz-thigh*sin(sweep)-Math.sqrt(calf*calf-(ankle-.299)**2)-.16*sin(lp);
    lz=mix(.255,heel,buckle); rz=mix(-.255,heel,buckle);
    lean=-.32*shock+.217*buckle+1.329*crash-.092*bounce;
    chin=-.181*shock+.14*buckle-1.225*crash; gape=.35*shock;
    ear=.91*r(.48,.829); hem=1.505*crash-.126*bounce;
    bell=-.283*r(.753,1.153);
    gx+=.404*buckle; gy+=.37*shock-.632*buckle-.424*crash+.154*bounce;
    gz-=.326*shock+.733*buckle-.672*crash;
    angle+=.961*r(.173,.607)+.038*bounce;
    px-=.43*buckle; py-=.662*buckle+.349*crash; pz+=.303*crash;
    wrist+=1.22*crash;
  }
  J.body.position.add({x:dx,y:dy,z:dz});
  J.chest.rotation.set(lean,0,roll,'ZXY');
  // The upper belt rolls under the ribs as the outer skirt settles flat.
  J.chest.position.y+=.102*fold+(clip==='fall' ? .074*pulse(.856,.933,.933,1.066) : 0);
  J.waist.position.y-=.165*fold;
  J.chest.scale.x=1+.09*swell; J.chest.scale.z=1+.108*swell;
  J.waist.rotation.x=hem; J.waist.scale.z=1-.424*fold;
  J.skirt.rotation.x=-.398*fold; J.skirt.scale.z=1-.268*fold;
  J.head.rotation.set(chin,turn,0); J.jaw.rotation.x=gape;
  J.earL.rotation.x=J.earR.rotation.x=-ear;
  for(const [side,x,z,y,p] of [['L',.38,lz,ly,lp],['R',-.38,rz,ry,rp]]) {
    const heel=p<0?-.26:.455;
    const height=y+Math.sin(p)*heel;
    limb('leg'+side,'shin'+side,[x,0,0],[x,height,z],{foot:'foot'+side,pitch:p});
  }
  // The off paw takes the crook from its saddle, turns the bell forward
  // outside the shoulder, and seats the narrow end at the lips.
  const carry=lean+bell;
  const anchor=now('chest',[0,2.24,-.56]);
  const mouth=[0,2.035,-.55];
  const lip=now('head',[-.055,2.427,1.282]);
  J.horn.rotation.set(mix(carry,pitch-.078*swell,call),PI*call,roll);
  J.horn.position.set(0,0,0);
  const local=now('horn',mouth);
  const mid=sin(PI*call);
  const stow=[anchor[0],anchor[1]-.205*cos(carry)-.01*sin(carry),
              anchor[2]-.205*sin(carry)+.01*cos(carry)];
  const grip=stow.map((v,i)=>mix(v,lip[i],call)-local[i]);
  grip[0]-=1.075*mid;
  grip[1]+=.419*mid;
  if (tumble) {
    // Roll down the coat, over the boots, then rock to a stop on the curve.
    const rollOff=tumble, settle=r(1.268,1.496);
    grip[0]=1.06*r(.91,1.083);
    grip[1]=mix(grip[1],.581,rollOff)+.469*sin(PI*rollOff)+.09*sin(PI*settle);
    grip[2]=mix(grip[2],-1.525,rollOff)-.278*settle;
    J.horn.rotation.x=mix(carry,1.467*PI,rollOff)+.303*settle;
  }
  J.horn.position.set(...grip);
  if (clip==='special') {
    const hold=pulse(0,.158,hunt.time-.098,hunt.time);
    const hand=now('horn',[0,2.064,-.878]);
    px=mix(px,hand[0]-.227,hold); py=mix(py,hand[1]-.069,hold); pz=mix(pz,hand[2]-.099,hold);
    // The paw travels around the outside of the coat before closing
    // around the throat of the horn.
    px-=.571*pulse(0,.067,.095,.169)+.415*pulse(hunt.time-.112,hunt.time-.067,hunt.time-.046,hunt.time);
    wrist-=.57*hold;
  }
  // Cant the spear inwards so its ferrule passes outside the flaring hem.
  J.spear.position.set(gx,gy,gz);
  J.spear.rotation.set(angle-32*PI/180,-.333*(1-ramp(gx-dx,.929,1.14)),0,'YXZ');
  J.fist.position.y=slide*cos(32*PI/180);
  J.fist.position.z=slide*sin(32*PI/180);
  J.paw.position.set(px,py,pz); J.paw.rotation.x=wrist;
  // Rotate each rest bend plane before solving. Keep the spear elbow
  // outside and behind the wrist as the hand passes the ribs.
  J.socketL.rotation.set(.516-lean-.64*ramp(gz,.27,1.34),.250,.945);
  const reachBack=clip==='special' ? pulse(0,.059,.141,.233) : 0;
  J.socketR.rotation.set(-1.172-lean+1.9*reachBack,.0035,-.907);
  limb('armL','foreL',rest('fist'),now('fist'));
  limb('armR','foreR',rest('paw'),[px,py,pz]);
}

/* ---------- its big attack ---------- */
export const effect = (() => {
// The Wild Hunt. The front pair lands after the long flight, the hind
// pair after the short one. Solve each elbow/knee in its sagittal plane.
const {sin,cos,PI,atan2,acos,hypot,sqrt,max,min}=Math, tau=2*PI;
const bell=[0,3.272,-.777];
function leg(top,lower,foot,front,p,stride,bend,heave) {
  const z=front ? .238:-.35, mid=front ? .155:-.204, side=front?1:-1;
  const h=.676+heave-.039*(cos(bend)-1)-(z+.061)*sin(bend);
  const pivot=(z+.061)*cos(bend)-.039*sin(bend)-.061;
  // Linear stance. Extend the tangent through liftoff before folding.
  const f=p-Math.floor(p+.5), a=Math.abs(f);
  const fly=max(0,(a-.069)/.431);
  const extend=(front?-1:1)*sin(p*tau);
  const sweep=fly?(.069*stride+(.49+.135*extend)*sin(PI*fly))*cos(PI*.5*fly):stride*a;
  const reach=z-pivot-(f<0?-sweep:sweep);
  const drop=h-.081-(front ? .327:.306)*sin(PI*.72*fly);
  const A=hypot(.295,z-mid), B=hypot(.301,z-mid);
  const d=min(A+B-.0001,hypot(reach,drop));
  const line=atan2(-reach,drop);
  const u=line+side*acos((A*A+d*d-B*B)/(2*A*d))-atan2(z-mid,.295);
  const v=line-side*acos((B*B+d*d-A*A)/(2*B*d))-atan2(mid-z,.301);
  top.rotation.x=u-bend;
  lower.rotation.x=v-u;
  foot.rotation.x=-v+fly*(front ? .59:-.32)+.33*sin(tau*fly);
  // Hocks pass outside the wrists on the gathered flight.
  const tuck=max(0,-extend);
  top.rotation.z=(front?-.12:.169)*tuck*(top.position.x>0?1:-1);
}
function gallop(J,p,stride) {
  const b=p*tau, arch=sin(b), pitch=.171*cos(b);
  const lift=-.123+.113*arch*arch-.025*arch;
  J.base.position.y+=lift;
  const front=pitch+.227*arch+.188*max(0,-arch), back=pitch-.288*arch;
  J.ribs.rotation.x=front;
  J.loin.rotation.x=back;
  J.neck.rotation.x=-front*.63+.136*arch+.126*max(0,-arch);
  J.head.rotation.x=-front*.37-.104*arch-.061-.126*max(0,-arch);
  J.jaw.rotation.x=.214+.14*cos(b-.48);
  J.earL.rotation.x=.115*sin(b-.63)-.07;
  J.earR.rotation.x=.12*sin(b-.98)-.29;
  J.tail.rotation.x=.25*sin(b-.86)-back*.59;
  leg(J.armL,J.foreL,J.toeL,true,p-.045,stride,front,lift);
  leg(J.armR,J.foreR,J.toeR,true,p+.045,stride,front,lift);
  leg(J.thighL,J.shinL,J.pawL,false,p-.543,stride,back,lift);
  leg(J.thighR,J.shinR,J.pawR,false,p-.457,stride,back,lift);
}

// A split lip of light, thick on the leading side like the horn.
function echo(T,kit,root) {
  const g=new T.BufferGeometry(), v=[], ix=[], colors=[];
  const sun=new T.Color('#fff5ff'), shade=new T.Color('#ff719d');
  for(let i=0;i<=24;i++) {
    const f=i/24, a=f*5.42-2.27, w=.176*sin(PI*f)**.72;
    for(let k=0;k<3;k++){
      const radius=1-k*w;
      v.push(radius*cos(a)*.41,sin(a)*radius,cos(a)*radius*.48);
      (k===2?shade:sun).toArray(colors,colors.length);
      const j=i*3+k;
      if(i && k) ix.push(j-4,j-3,j,j-4,j,j-1);
    }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(v,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3)); g.setIndex(ix);
  const mat=kit.paint('#ffffff',{alpha:.98}); mat.vertexColors=true;
  const mesh=new T.Mesh(g,mat); root.add(mesh); mesh.visible=false;
  return mesh;
}
function effect(T,kit) {
  const {rule,ramp}=kit, root=new T.Group();
  const pack=rule.go.map(()=>kit.copy());
  for(const dog of pack) root.add(dog.root);
  const echoes=[echo(T,kit,root),echo(T,kit,root)];
  const starts=rule.go.map((g,i)=>rule.hound(i,g));
  const radii=rule.go.map((g,i)=>rule.danger(g+rule.last*.5).find(h=>h.n===i).r);
  // Find the contact time from the actual danger predicate, once.
  const ends=rule.go.map((g,i)=>rule.hound(i,g+rule.last-1e-8));
  const contact=rule.go.map((g,i)=>{
    let a=g,b=g+rule.last*.5;
    for(let k=0;k<30;k++){
      const m=(a+b)*.5;
      if(rule.danger(m).some(hit=>hit.n===i)) b=m; else a=m;
    }
    return b-g;
  });
  const stride=3.03, lengthScale=.909, size=1.35;
  const stroke=ribbons(T,kit,root,1,29);
  // Only dust for the first tenth of a call. At most two bodies overlap.
  const fire=[ribbons(T,kit,root,4,9),ribbons(T,kit,root,4,9)];
  const lines=[glint(T,kit,root),glint(T,kit,root)];
  const trail=embers(T,kit,root);
  const point=[0,0,0], feet=[new T.Vector3(),new T.Vector3(),new T.Vector3()];
  const options={size:[0,0,0],turn:[0,0,0],color:'#fff'};
  function spark(x,y,z,length,width,angle,color) {
    point[0]=x; point[1]=y; point[2]=z;
    options.size[1]=width; options.size[2]=length; options.size[0]=1;
    options.turn[0]=angle; options.color=color;
    trail.put(point,options);
  }
  return {root,draw(t,s,now) {
    trail.start(); stroke.visible=false;
    for(let j=0;j<echoes.length;j++) echoes[j].visible=false;
    for(let j=0;j<2;j++) fire[j].visible=lines[j].visible=false;
    for(let i=0;i<pack.length;i++) {
      const dog=pack[i], u=t-rule.go[i], z=rule.hound(i,t);
      const forming=u<0 && u>=-.4;
      const mouth=forming || (z!=null && u<.51) ? now.point('horn',bell):null;
      dog.root.visible=z!=null || (forming && u>-.296);
      if(forming){
        const age=u+.4, bloom=ramp(age,0,.137), fade=1-ramp(age,.205,.4);
        const attr=stroke.geometry.attributes.position;
        stroke.visible=true; stroke.material.opacity=.97*fade;
        for(let k=0;k<=29;k++){
          const f=k/29, a=PI+(f*5.57+age*5)*bloom;
          const radius=bloom*(.57+.245*f);
          const cy=mouth[1]+radius*sin(a)-age*1.05;
          const cz=mouth[2]+bloom*.57+radius*cos(a);
          const w=.155*sin(PI*f)**.68*fade*bloom;
          attr.setXYZ(2*k,-.50,cy-w*sin(a),cz-w*cos(a));
          attr.setXYZ(2*k+1,-.50,cy+w*sin(a),cz+w*cos(a));
        }
        attr.needsUpdate=true;
        for(let k=0;k<23;k++){
          const f=kit.rand(k,6), a=PI+(f*tau+age*7)*bloom;
          const r=bloom*(.37+.59*kit.rand(k,11));
          const l=(.056+.128*kit.rand(k,4))*bloom*fade;
          spark(-.06,mouth[1]+r*sin(a)-age*1.05,mouth[2]+bloom*.57+r*cos(a),
                l,l*.34,-a-PI/2,k%4?'#ff1238':'#ffe0f4');
        }
      }
      if(u>rule.last && u<rule.last+.308) {
        const d=(u-rule.last)/.308;
        const end=ends[i];
        for(let k=0;k<24;k++) {
          const a=kit.rand(k,3)*tau, l=kit.rand(k,8), f=1-(1-d)**2;
          const size=(1-d)*(.04+.108*l);
          spark(-.2,.12+Math.abs(.55+sin(a)*(.18+f*l)) +s.ground(end),
              end+f*1.1+cos(a)*(.39+f*l),size*2,size*.48,-a,k%3?'#ffedf8':'#ff527d');
        }
      }
      if(!dog.root.visible) continue;
      const J=dog.J, slot=i%2, road=forming?starts[i]:z;
      const grow=ramp(u,-.296,-.101), leap=ramp(u,-.17,0);
      const scale=size*(.002+.998*grow), dive=.63*sin(PI*leap);
      const phase=forming?-.256+.256*leap:u*rule.speed/stride;
      dog.rest();
      gallop(J,phase,stride/(size*lengthScale));
      dog.root.rotation.x=dive;
      dog.root.scale.set(scale,scale,scale*lengthScale);
      dog.root.position.set(-.31,s.ground(road),road);
      if(forming){
        // The muzzle leads. The shoulder fills out before the haunches,
        // and the forepaws reach for the ground at the end of the dive.
        const haunch=.003+.997*ramp(u,-.19,-.064), legs=.003+.997*ramp(u,-.215,-.064);
        J.loin.scale.setScalar(haunch);
        J.armL.scale.setScalar(legs); J.armR.scale.setScalar(legs);
        J.tail.scale.setScalar(haunch);
        const reach=mouth[2]+.38-scale*(.57*lengthScale+.59*sin(dive));
        dog.root.position.z+=(reach-road)*(1-leap);
        dog.root.position.y+=(mouth[1]-.14-.80*scale)*(1-leap)+.40*sin(PI*leap);
      }
      dog.flash.set(1,.69,.83,.004+.35*(1-grow)+.58*ramp(u,rule.last-.062,rule.last));
      dog.root.updateMatrixWorld(true);
      for(let k=0;k<3;k++){
        const joint=k===0?J.tail:k===1?J.pawL:J.pawR;
        const p=feet[k].set(0,k?0:.066,k?0:-.504);
        root.worldToLocal(p.applyMatrix4(joint.matrixWorld));
      }
      const mane=feet[1]; // Reuse only after paw dust has been drawn.
      if(u>=contact[i]) {
        const line=lines[slot];
        line.visible=true;
        line.position.set(-.28,s.ground(z)+.028,z);
        line.scale.z=radii[i];
        for(let k=0;k<16;k++) {
          const tail=k<8, f=(u*4+kit.rand(k,2))%1;
          const foot=feet[tail?0:k%2?1:2];
          const length=(tail ? .285:.148)*(1-f)*ramp(u,contact[i],contact[i]+.063);
          spark(-.27,foot.y+(.05+f*.42)*(kit.rand(k,5)-(tail ? .28:0)),foot.z-f*(tail?1.32:.81),
            length,length*.184,.19*kit.rand(k,6),k%3?'#ff2252':'#ffe2f6');
        }
      }
      mane.set(.052,.15,.123).applyMatrix4(J.neck.matrixWorld);
      root.worldToLocal(mane);
      stream(fire[slot],mane,feet[0],phase,scale,ramp(u,-.248,-.13),ramp(u,-.145,-.028));
      for(let j=0;j<echoes.length;j++) {
        const e=echoes[j], a=(u-j*.081)/(i===pack.length-1 ? .288:.414);
        if(a<0 || a>=1) continue;
        e.visible=true;
        e.position.set(mouth[0],mouth[1]+.66*a,mouth[2]+a*1.92);
        e.rotation.x=.73-.434*a;
        e.scale.setScalar((.13+1.29*sqrt(a))*(1-.277*j));
        e.material.opacity=.98*(1-ramp(a,.27,1));
      }
    }
    trail.end();
  }};
}

// Two tapered tongues on each of the mane and tail, or one curling
// brushstroke for the sound turning to dust. All buffers are reused.
function ribbons(T,kit,root,count,n) {
  const g=new T.BufferGeometry(), ix=[], colors=[];
  const ivory=new T.Color('#fff1fa'), rose=new T.Color('#ff618f');
  const red=new T.Color('#ff0027'), wine=new T.Color('#ac0023');
  for(let k=0;k<count;k++){
    const start=count===1?red:k<2?ivory:red;
    const end=count===1?rose:k<2?rose:wine;
    for(let j=0;j<=n;j++){
      const i=2*(k*(n+1)+j);
      start.clone().lerp(end,j/n).toArray(colors,i*3);
      (count===1?wine:end).toArray(colors,i*3+3);
      if(j) ix.push(i-2,i-1,i,i,i-1,i+1);
    }
  }
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(colors.length),3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3)); g.setIndex(ix);
  const m=kit.paint('#fff',{alpha:.94}); m.vertexColors=true;
  const mesh=new T.Mesh(g,m); mesh.frustumCulled=false;
  root.add(mesh); return mesh;
}
function stream(mesh,neck,tail,p,scale,grow,trail){
  const pos=mesh.geometry.attributes.position;
  mesh.visible=grow>0;
  for(let k=0;k<4;k++){
    const rear=k>=2, top=k%2===0, at=rear?tail:neck;
    const size=scale*(rear?trail:grow);
    for(let j=0;j<=9;j++){
      const f=j/9, wave=sin(p*tau-f*5.7+.62*k);
      const z=at.z+size*((rear ? .29:.014)-f*(top?1.19:.85));
      const y=at.y+size*((top ? .225:-.049)*f+.111*f*wave+.069*sin(f*PI));
      const width=size*(top ? .098:.067)*(1-f)*(.93+.28*sin(9*f-p*tau));
      const a=20*k+2*j;
      pos.setXYZ(a,at.x,y+width,z);
      pos.setXYZ(a+1,at.x,y-width,z);
    }
  }
  pos.needsUpdate=true;
}
function glint(T,kit,root){
  const g=new T.BufferGeometry();
  const v=[],colors=[],ix=[];
  const red=new T.Color('#ff0015'), pink=new T.Color('#ff7594');
  for(let j=0;j<5;j++){
    const w=sin(j*PI/4);
    for(let k=0;k<3;k++){
      const i=3*j+k;
      v.push((k-1)*.177*w,k===1 ? .021*w:0,j*.5-1);
      (k===1?pink:red).toArray(colors,i*3);
      if(j&&k) ix.push(i-4,i-3,i,i-4,i,i-1);
    }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(v,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3)); g.setIndex(ix);
  const m=kit.paint('#fff'); m.vertexColors=true;
  const mesh=new T.Mesh(g,m); root.add(mesh); return mesh;
}
function embers(T,kit,root){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute([0,0,-1,0,1,.29,0,0,1,0,-1,.29],3));
  g.setIndex([0,1,2,2,3,0]);
  const m=kit.many(g,kit.paint('#fff'),64);
  root.add(m); return m;
}
return effect;
})();
