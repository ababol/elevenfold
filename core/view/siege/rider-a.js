import {soft, mix} from './tools.js';
const {sin,cos,PI,max,min,abs,sqrt} = Math, TAU=2*PI;
export const hits = {jab:.22, stomp:.49};
export const clips = {
  stand: {time:6, loop:true},
  ride: {time:.46, loop:true, stride:4.37, speed:9.5, look:.128},
  charge: {time:.42, loop:true, stride:5.67, speed:13.5, look:.126},
  strike: {time:.55, next:'charge', look:.127, blend:.08},
  hurt: {time:.35, look:.128, blend:.05},
  fall: {time:1.2, look:1.2, blend:.08},
  guard: {time:2, loop:true, look:.81, blend:.08},
  trot: {time:.46, loop:true, stride:2.53, speed:5.5, look:.105},
  jab: {time:.62, next:'guard', look:hits.jab, blend:.08},
  stomp: {time:.95, next:'guard', look:.30, blend:.08},
  rear: {time:.96, next:'charge', look:.46, blend:.12}
};
const pulse=(t,a,b,c)=>soft((t-a)/(b-a))*(1-soft((t-b)/(c-b)));
const thrust=t=>pulse(t,0,.118,.41);
const shock=t=>pulse(t,.118,.162,.29)-.34*pulse(t,.19,.267,.39);
const flinch=t=>pulse(t,0,.12,.35);
const side=e=>e==='L'?1:-1;
function lace(g,offset,w){
  for(const e of 'LR'){
    const k=side(e);
    g['skirt'+e]=[offset*(.21+.103*sin(w-.9*k)),0,k*.065*offset];
    g['bib'+e]=[offset*(.054+.063*sin(w-1.6-.86*k)),0,k*.057*offset];
  }
}
function wait(g,t,H,hurt){
  const u=t%6, b=sin(TAU*u/3), k=hurt?flinch(t):0;
  const nod=hurt?0:pulse(u,1.12,1.7,2.38), paw=hurt?0:pulse(u,2.74,3.21,3.69);
  const swish=hurt?0:pulse(u,4.2,4.72,5.63);
  g['@body']=[0,-.013+.007*b-.047*k-.011*paw,-.112*k-.026*paw];
  g.body=[-.104*k-.024*paw,0,0];
  g.neck=[.019*b+.092*nod-.226*k,.085*k,0];
  g.neck2=[.04*nod-.09*k,0,0];
  g.head=[.009*b+.115*nod-.14*k,-.05-.063*nod,0];
  g.earR=[hurt?-.58*k:-.58*pulse(u,.25,.42,.78),0,.05];
  g.earL=[hurt?-.65*k: .113*pulse(u,.48,.65,.95),0,-.055];
  g.crest=[-.068*nod+.09*k,0,0];
  g.mane=[.024*sin(TAU*u/3-.72)-.112*nod,0,0];
  g.tail=[.045+.32*swish+.17*k,0,.42*swish+.064*b];
  g.tail2=[.04+.095*sin(TAU*u/3-1.1),0,.51*pulse(u,4.55,5.04,5.95)-.24*pulse(u,4.95,5.51,6)];
  lace(g,.036+.33*k,TAU*u/3);
  H.all(g,(end,e)=>{
    if(end==='F' && e==='R') return [.21*paw+.212*k,.104+.193*pulse(u,2.92,3.4,3.68)*(hurt?0:1),.93*paw+.78*k];
    return [0,side(e)*(end==='F'?-.103:.115),0];
  });
}
function collapse(g,t,H){
  const kneel=soft(t/.44), sink=soft((t-.21)/.47), roll=soft((t-.44)/.57);
  const fold=soft((t-.05)/.46);
  const flop=soft((t-.65)/.49), rock=pulse(t,.87,1,1.18);
  g.body=[.285*(kneel-sink),0,1.57*roll-.009*rock];
  g['@body']=[-.16*roll,0,.21*kneel+.16*sink];
  g.neck=[.75*kneel-.11*flop,-.105*roll,0];
  g.neck2=[.28*sink,-.068*roll,0];
  g.head=[-.45*sink-.31*flop,-.082*flop,0];
  g.earL=g.earR=[-.72*fold,0,0];
  g.tail=[.68*sink+.25*roll,0,.08*sink];
  g.tail2=[.32*flop,0,.06*flop];
  g.crest=[-.12*kneel+.12*flop,0,0];
  g.mane=[-.22*sink+.18*flop,0,0];
  for(const e of 'LR'){
    const d=side(e), r=soft((t-.72-.032*d)/.42);
    g['legF'+e]=[-1.04*kneel+r*(.03+.23*d),0,0];
    g['shinF'+e]=[2.34*kneel-r*(1.9+.38*d),0,0];
    g['footF'+e]=[.43*kneel-.25*r,0,0];
    g['legB'+e]=[-.72*fold+(.8+.34*d)*r,0,0];
    g['shinB'+e]=[.91*fold-.54*r,0,0];
    g['footB'+e]=[-1.54*fold+(.62+.31*d)*r,0,0];
  }
  // Support the roll on the toes and heels, then on the outside of the mantle.
  const [pitch,,bank]=g.body;
  let height=0;
  function support(x,y,z){
    height=max(height,(z+.02)*sin(pitch)-((y-1.08)*cos(bank)+x*sin(bank))*cos(pitch));
  }
  for(const end of 'FB') for(const e of 'LR'){
    const leg=end+e;
    let [x,y,z]=H.rest('leg'+leg), angle=0, prev=H.rest('leg'+leg);
    for(const [joint,next] of [['leg','shin'],['shin','foot'],['foot',null]]){
      const at=next?H.rest(next+leg):[x,0,prev[2]+(end==='F'?.03:.02)];
      angle+=g[joint+leg][0];
      const dy=at[1]-prev[1], dz=at[2]-prev[2];
      y+=dy*cos(angle)-dz*sin(angle);
      z+=dy*sin(angle)+dz*cos(angle);
      prev=at;
    }

    support(x-.079,y-.095*abs(sin(angle)),z);
    for(const r of [-.095,.095]) support(x-.079,y-r*sin(angle),z+r*cos(angle));
  }
  support(-.368,.65,-.56);
  support(-.368,1.1,-.46);
  support(-.33,.65,.36);
  support(-.17,.617,.66);
  g['@body'][1]=height-1.08;
}
// Interpolate the free hoof only. At each end its speed matches the planted foot.
function flight(t,keys,speed){
  function tangent(i,j){
    if(i===0||i===keys.length-1) return j===1?-speed:0;
    const a=keys[i-1], b=keys[i+1];
    return (b[j+1]-a[j+1])/(b[0]-a[0]);
  }
  for(let i=1;i<keys.length;i++){
    const [a,...p]=keys[i-1], [b,...q]=keys[i];
    if(t<=b){
      const u=(t-a)/(b-a);
      return p.map((v,j)=>mix(v,q[j],soft(u))+(b-a)*u*(1-u)*
        ((1-u)*tangent(i-1,j)-u*tangent(i,j)));
    }
  }
}
export function horse(g,clip,s,H){
  if(combat(clip)) return fightHorse(g,clip,s,H);
  if(clip==='stand'||clip==='hurt') return wait(g,s.t,H,clip==='hurt');
  if(clip==='fall') return collapse(g,s.t,H);
  const easy=clip==='ride', L=easy?clips.ride.stride:clips.charge.stride;
  const a=s.run/L, w=TAU*(a-.06), power=easy?.68:1;
  const jolt=clip==='strike'?shock(s.t):0, drive=clip==='strike'?thrust(s.t):0;
  const tilt=easy ? -.072*cos(w+.99) : -.132*cos(w)+.048*drive-.082*jolt;
  const z=.028*drive-.046*jolt;
  let bounce=easy?-.079-.043*cos(w-.58)+.078*pulse((a%1+1)%1,.607,.794,.998):-.052-.048*cos(2*w+.42)+.026*sin(w+.51);
  g.body=[tilt,0,0];
  g.neck=[(easy?.067:.381)-.092*sin(w-.52)-tilt*.85+.09*jolt,0,0];
  g.neck2=[(easy?.034:.128)-.049*sin(w-.94),0,0];
  g.head=[(easy?-.146:-.883)+.096*sin(w-.25)-.135*jolt,0,0];
  g.earL=[-.67*power+.09*cos(w),0,0];
  g.earR=[-.93*power+.068*cos(w-.52),0,0];
  g.crest=[.17*power+.08*sin(w-.77),0,0];
  g.mane=[.19*power+.143*sin(w-1.38),0,0];
  g.tail=[.94*power+.146*sin(w-.69),0,.087*cos(w)];
  g.tail2=[.157+.211*sin(w-1.56),0,.153*cos(w-.95)];
  lace(g,power,w);
  const contacts=easy?{BR:0,BL:.206,FR:.222,FL:.505}:{BR:-.027,BL:.141,FR:.469,FL:.612};
  const feet={};
  for(const key in contacts){
    const front=key[0]==='F', duty=easy?(front?.142:.185):(front?.096:.135);
    const o=H.step(a-contacts[key]+duty/2,duty,L), d=duty*L/2;
    const t=o.t, v=easy?.79:1;
    let foot=[0,o.z,0];
    if(!o.down){
      foot=flight(t,front?[
        [0,0,-d,0],[.15,.226*v,-.527*v,1.16],[.36,.405*v,-.247*v,1.58],
        [.55,.432*v,.097*v,1.19],[.71,.425*v,.588*v,.34],
        [.805,.347*v,.84*v,-.68],[1,0,d,0]
      ]:[
        [0,0,-d,0],[.141,.227*v,-.692*v,.89],[.279,.419*v,-.812*v,1.16],
        [.46,.387*v,-.198*v,1.14],[.69,.347*v,.341*v,.66],
        [.846,.228*v,.651*v,-.17],[1,0,d,0]
      ],L*(1-duty));
    }
    feet[key]=foot;
    // Keep the pivot inside the reach of the two links throughout contact.
    const [y,dz,p]=foot, [,ay,az]=H.rest('leg'+key), [,by,bz]=H.rest('foot'+key);
    const gap=front?.03:.02, span=front?.755:.806;
    const h=(ay-1.08)*cos(tilt)-(az+.02)*sin(tilt)+1.08;
    const f=(az+.02)*cos(tilt)+(ay-1.08)*sin(tilt)-.02+z;
    const dx=bz+dz+gap*(1-cos(p))+by*sin(p)-f;
    const lim=y+by*cos(p)+gap*sin(p)+sqrt(max(0,span*span-dx*dx))-h;
    const room=o.down?0:.32*soft(min(t,1-t)/.056);
    if(room<.32){
      const d=max(0,.034-abs(bounce-lim-room));
      bounce=min(bounce,lim+room)-d*d/.136;
    }
  }
  g['@body']=[0,bounce,z];
  H.all(g,(end,e)=>feet[end+e]);
}
export function ride(P,clip,s,R){
  if(combat(clip)) return fightRider(P,clip,s,R);
  const t=s.t, easy=clip==='ride', fast=clip==='charge'||clip==='strike', move=easy||fast;
  const w=s.run/(easy?clips.ride.stride:clips.charge.stride)*TAU-.377;
  const breath=TAU*(clip==='fall'?min(t,1.12):t)/3;
  const b=sin(breath), k=clip==='hurt'?flinch(t):0;
  const hit=clip==='strike'?thrust(t):0, jolt=clip==='strike'?shock(t):0;
  const down=clip==='fall'?soft((t-.07)/.63):0, slide=clip==='fall'?soft((t-.43)/.61):0;
  let lean=.025+.017*b-.35*k+.83*down;
  if(move) lean=(easy?.215:.67)+.079*cos(w-.81)+.27*hit-.26*jolt;
  for(const [e,d] of [['L',1],['R',-1]]){
    P['leg'+e].rotation.set(-.899-.084*down+(move?.052*sin(w-.37):0),d*.09,d*(.695-.35*slide));
    P['shin'+e].rotation.set(1.11+.18*slide,0,-d*.417);
  }
  P.chest.rotation.set(lean,.29*hit-.12*jolt,.087*slide);
  P.head.rotation.x=-lean*.71+(move?.074*cos(w-.36):.022*b)-.114*k+.32*down;
  P.armL.rotation.set(-.84-lean*.79,1.31-.23*hit,.033,'YXZ');
  P.foreL.rotation.set(-.09,0,0);
  P.coatL.rotation.x=move?(easy?.14:-.222)+.116*sin(w-1.19):-.023+.043*b-.35*down;
  P.tail.rotation.x=move?.136*sin(w-1.44)-.062:.044*sin(breath-.62)+.19*k-.37*down-.018*slide;
  let hand=R.at('seat',[-.318,1.548,.268]);
  let dir=[.132,.84,.771+.012*b-.48*k];
  let flag=-.36+.135*b;
  if(easy){
    hand=R.at('seat',[-.319,1.54,.319]);
    dir=[.129,.827,.852+.036*sin(w-.6)];
    flag=-.29+.17*sin(w-.55);
  }
  if(fast){
    hand=R.at('seat',[-.375,1.505+.026*sin(w-.2),.069+.306*hit-.061*jolt]);
    dir=[-.013,-.034+.012*sin(w-.16)-.03*hit+.055*jolt,1];
    flag=-1.85+.149*sin(2*w-.53);
  }
  if(clip==='fall'){
    const drop=soft(t/.61);
    dir=[-.25*slide,.929*(1-drop),.396+.604*drop];
    hand=R.at('seat',[-.395+.235*slide,1.56+.025*down,.209]);
    flag=-.4+.68*drop;
  }
  P.coatR.rotation.x=flag;
  R.reach('R',hand,[-.62,-.54,-.74]);
  R.point(dir);
}

// Mounted combat. All attacks start from the same collected stance.
const combat=c=>c==='guard'||c==='trot'||c==='jab'||c==='stomp'||c==='rear';
const windowed=(t,a,b,c,d)=>soft((t-a)/(b-a))*(1-soft((t-c)/(d-c)));
const blendVec=(a,b,k)=>a.map((v,i)=>mix(v,b[i],k));
function beats(c,s){
  const t=s.t, high=c==='rear', stomp=c==='stomp', jab=c==='jab', trot=c==='trot';
  const w=trot?TAU*s.run/clips.trot.stride:0;
  const u=c==='guard'?t%2:0;
  const b=sin(PI*u);
  const paw=pulse(u,.49,.79,1.04);
  const gather=jab?pulse(t,0,.128,hits.jab):high||stomp?pulse(t,0,.105,.23):0;
  const lunge=jab?windowed(t,.124,hits.jab,.276,.472):0;
  const check=jab?pulse(t,.251,.301,.441):0;
  const lift=high?windowed(t,.097,.42,.535,.807):stomp?windowed(t,.078,.297,.331,hits.stomp):0;
  const land=stomp?windowed(t,.334,hits.stomp,.574,.843):0;
  const impact=stomp?pulse(t,hits.stomp,.542,.64):high?pulse(t,.75,.812,.90):0;
  const launch=high?soft((t-.786)/(.96-.786)):0;
  return {t,high,stomp,jab,trot,w,u,b,paw,gather,lunge,check,lift,land,impact,launch};
}
function readyFoot(end,e){
  return [0,end==='F'?-.074*side(e):0,0];
}
function diagonal(H,end,e,w){
  const L=clips.trot.stride, duty=.219, front=end==='F';
  const o=H.step(w/TAU+((end+e==='FR'||end+e==='BL')?0:.5)+duty/2,duty,L);
  if(o.down) return [0,o.z,0];
  const d=L*duty/2;
  return flight(o.t,front?[
    [0,0,-d,0],[.18,.168,-.437,.82],[.43,.345,-.15,1.28],
    [.63,.37,.189,.85],[.82,.224,.5,-.28],[1,0,d,0]
  ]:[
    [0,0,-d,0],[.22,.14,-.452,.43],[.52,.263,.007,.59],
    [.79,.18,.435,-.13],[1,0,d,0]
  ],L*(1-duty));
}
// Both front feet clear the chest going up. Extend before the drop and
// leave the toes on the impact spot through compression.
function raisedFoot(d,e,g){
  const {t,high,lift}=d, k=side(e), start=readyFoot('F',e);
  if(high){
    // Tuck in body space so the pastern tracks the rotating breast.
    const a=g.body[0], [,y,z]=g['@body'];
    const tuck=windowed(t,.106+.011*k,.391+.021*k,.534+.018*k,.77);
    const reach=pulse(t,.51,.644+.022*k,.798);
    const h=mix(.034,.359-.065*k,tuck)-1.08;
    const f=mix(.596+start[1],.203+.133*k,tuck)+.205*reach;
    const height=max(0,1.08+y+h*cos(a)-f*sin(a))*windowed(t,.095,.16,.745,.785);
    const forward=z-.485+h*sin(a)+f*cos(a);
    return [height,mix(start[1],forward,soft(height/.215)),
            max(-4*height,min(4*height,(1.59-.19*k)*tuck-.32*reach+a*lift))];
  }
  // Retain downward velocity right up to the contact frame.
  const drop=max(0,min(1,(t-.341)/(hits.stomp-.341)));
  const up=soft((t-.082-.011*k)/(.187+.011*k))*(1-mix(soft(drop),drop*drop,.36));
  const reach=soft((t-.311)/(.477-.311));
  const take=soft((t-.564-.012*k)/.238);
  const clear=take===1?0:sin(PI*take);
  return [up*(.871+.085*k)+.223*clear,
          mix(start[1]+(-.04+.186*k)*lift,1.173+.022*k,reach*(1-take)),
          (.814-.208*k)*up+.188*clear-.72*pulse(t,.344,.435,hits.stomp)];
}
// Bring the trunk down before the two-link solver would pull a hoof
// off its mark. Leave a small bend even at the end of the dive.
function settle(g,feet,H){
  const a=g.body[0], c=cos(a), s=sin(a), move=g['@body'];
  for(const key in feet){
    const [y,z,p]=feet[key], gap=key[0]==='F'?.03:.02;
    const [,ay,az]=H.rest('leg'+key), [,fy,fz]=H.rest('foot'+key);
    const [,ky,kz]=H.rest('shin'+key);
    const span=.995*(Math.hypot(ky-ay,kz-az)+Math.hypot(fy-ky,fz-kz));
    const dy=(ay-1.08)*c-(az+.02)*s+1.08-y-fy*cos(p)-gap*sin(p);
    const dz=(az+.02)*c+(ay-1.08)*s-.02+move[2]-fz-z-gap*(1-cos(p))-fy*sin(p);
    const limit=sqrt(max(0,span*span-dz*dz))-dy;
    move[1]=min(move[1],limit);
  }
}
function fightHorse(g,c,s,H){
  const d=beats(c,s);
  const {t,high,stomp,jab,trot,w,u,b,paw,gather,lunge,check,lift,land,impact,launch}=d;
  if(launch===1) return horse(g,'charge',s,H);
  let tilt=-.057-.019*paw-.036*gather+.123*lunge-.035*check;
  let y=-.058+.007*b-.021*paw-.049*gather-.031*lunge-.018*check;
  let z=-.043-.035*paw-.114*gather+.196*lunge-.037*check;
  if(trot){
    tilt=.008-.024*sin(2*w);
    y=-.072-.032*cos(2*w);
    z=0;
  }
  tilt-=(high?.923:.641)*lift;
  tilt+=.163*land+.036*impact;
  y+=(high?.293:.208)*lift-.255*land-(stomp?.091:.054)*impact;
  z-=(high?.269:.133)*lift;
  z+=.633*land;
  if(stomp) z+=.018*impact;
  if(jab){
    tilt-=.049*gather;
    y-=.041*gather+.026*lunge;
    z+=.112*lunge-.065*gather;
  }
  g.body=[tilt,0,0];
  g['@body']=[0,y,z];
  const nod=trot?.079*sin(2*w-.33):.027*b+.05*paw;
  const toss=high?windowed(t,.165,.468,.57,.827):stomp?windowed(t,.139,.312,.35,.518):0;
  g.neck=[-.048+nod-.097*gather+.142*lunge+.087*check+.355*lift-.14*land+.123*impact,0,0];
  g.neck2=[.119+.032*b-.047*gather+.098*toss-.062*land,0,0];
  g.head=[.158-.55*nod-.135*lunge-.112*check+.124*toss-.22*land-.14*impact,.041*b,0];
  g.earR=[-.78+.11*b-.26*lunge-.26*lift,0,.11];
  g.earL=[-.56-.36*pulse(u,.14,.26,.44)-.28*lift,0,-.11];
  const lash=pulse(u,1.26,1.49,1.91);
  const wake=high?windowed(t,.105,.399,.61,.898):stomp?windowed(t,.083,.281,.36,.594):jab?pulse(t,.161,.308,.555):0;
  g.crest=[-.045*b+.155*toss+.096*check+.062*sin(2*w),0,0];
  g.mane=[-.057*b+.263*wake+.112*impact+.081*sin(2*w-.76)*(trot?1:0),0,0];
  g.tail=[.195+.372*lash+.11*gather+(high?1.655:1.174)*lift+.14*wake+.23*lunge+(trot?.44+.117*sin(2*w-.42):0),0,.41*lash+.07*b];
  const flick=high?pulse(t,.325,.515,.694):0;
  g.tail2=[.072+.365*wake+.235*flick+.27*pulse(u,1.41,1.68,1.98)+(trot?.129*sin(2*w-1.11):0),0,.54*pulse(u,1.42,1.72,1.99)];
  for(const e of 'LR'){
    const k=side(e);
    g['skirt'+e]=[.047+.072*lash+.578*lift+.146*wake+.13*land+(trot?.121+.068*sin(w-1.14*k):0),0,.037*k];
    g['bib'+e]=[.025-.121*lift+.045*toss-.262*land+(trot?.08*sin(w-1.23*k):0),0,.049*k];
  }
  const feet={};
  for(const end of 'FB') for(const e of 'LR'){
    let f=readyFoot(end,e);
    if(trot) f=diagonal(H,end,e,w);
    else if(end==='F'){
      if(high||stomp) f=raisedFoot(d,e,g);
      else if(e==='R') f=[.206*paw,f[1]+.117*pulse(u,.64,.887,1.04),.815*paw];
    }
    feet[end+e]=f;
  }
  if((stomp||jab)&&(gather||lunge||lift||land)) settle(g,feet,H);
  if(launch){
    // Sample the original gallop before IK so the hind pair can push off
    // and join any running phase without blending bent joints backwards.
    const target={}, stride={};
    horse(target,'charge',s,{...H,all(_,fn){
      for(const end of 'FB') for(const e of 'LR') stride[end+e]=fn(end,e);
    }});
    for(const n in g) g[n]=blendVec(g[n],target[n]||[0,0,0],launch);
    for(const n in feet){
      feet[n]=blendVec(feet[n],stride[n],launch);
      feet[n][0]+=.146*sin(PI*launch);
    }
  }
  H.all(g,(end,e)=>feet[end+e]);
}
// Turn the shield arm as one piece. Aim the wrist along the rein at
// the withers, then roll the board outwards around that same line.
function reinArm(P,lean,rise,launch){
  const arm=P.armL, fore=P.foreL;
  arm.rotation.set(-.84-lean*.79,1.31,.033,'YXZ');
  fore.rotation.set(-.09,0,0);
  const wrist=fore.position.clone().add(P.nock.position).normalize();
  const local=P.chest.quaternion.clone().invert();
  const to=wrist.clone().set(.224,1.432-1.411-rise,.222+.045);
  to.sub(P.chest.position).applyQuaternion(local).sub(arm.position).normalize();
  const swing=arm.quaternion.clone().setFromUnitVectors(wrist,to);
  const normal=wrist.clone().set(-.242,-.794,.555).applyQuaternion(swing);
  const outward=wrist.clone().set(1,0,.24).applyQuaternion(local);
  for(const v of [normal,outward]) v.addScaledVector(to,-v.dot(to)).normalize();
  const roll=arm.quaternion.clone().setFromUnitVectors(normal,outward);
  arm.quaternion.slerp(roll.multiply(swing),1-launch);
}
function fightRider(P,c,s,R){
  const {t,high,stomp,jab,trot,w,b,paw,gather,lunge,check,lift,land,impact,launch}=beats(c,s);
  if(launch===1) return ride(P,'charge',s,R);
  const stride=TAU*s.run/clips.charge.stride-.377;
  const brace=high?windowed(t,.097,.419,.542,.814):stomp?windowed(t,.083,.29,.344,.515):0;
  const rise=(high?.102:.07)*brace+.028*land;
  const lean=mix(.338+.027*b+.044*paw-(jab?.465:.278)*gather+.494*lunge-.203*check+
    (high?.261:.281)*brace+.183*land+.239*impact+.074*sin(2*w),.67+.079*cos(stride-.81),launch);
  P.hips.position.y+=rise;
  for(const e of 'LR'){
    const k=side(e);
    P['leg'+e].rotation.set(mix(-.899+.16*brace+.048*sin(2*w),-.899+.052*sin(stride-.37),launch),k*.09,k*.695);
    P['shin'+e].rotation.set(1.11-.264*brace,0,-k*.417);
  }
  P.chest.rotation.set(lean,.21*lunge-(jab?.46:.18)*gather-.093*check,0);
  P.head.rotation.x=mix(-.71*lean+.09+.042*b-.065*lunge+(high?.69:.551)*lift-.273*land-.118*impact+.04*sin(2*w),-.71*lean+.074*cos(stride-.36),launch);
  if(jab){
    P.head.rotation.x-=.207*lunge-.118*gather;
    P.head.rotation.y=.35*gather-.28*lunge;
  }
  reinArm(P,lean,rise,launch);
  const trail=high?windowed(t,.161,.46,.62,.874):stomp?windowed(t,.147,.357,.413,.629):jab?pulse(t,.147,.288,.533):0;
  P.coatL.rotation.x=mix(-.156+.049*b+.258*trail-.16*land+(trot?.142+.094*sin(2*w-1.2):0),-.222+.116*sin(stride-1.19),launch);
  P.tail.rotation.x=mix(.053*b+.181*trail-.184*impact+(trot?.116*sin(2*w-1.34):0),.136*sin(stride-1.44)-.062,launch);
  let hand=[-.385,1.544+.014*b,.128];
  let angle=-.2+.013*b, flag=-2.295+.084*b;
  if(trot){
    hand[1]+=.019*sin(2*w-.6);
    angle+=.025*sin(2*w-.67);
    flag=-1.98+.146*sin(2*w-1.1);
  }
  if(jab){
    hand=[-.385,1.544+.112*gather-.002*lunge+.027*check,.128-.447*gather+.34*lunge-.045*check];
    angle+=.146*gather-.009*lunge+.047*check;
    flag+=.47*trail-.284*check;
  }
  if(high||stomp){
    const raise=high?windowed(t,.071,.382,.561,.792):windowed(t,.063,.247,.441,.806);
    hand=blendVec(hand,high?[-.339,1.548,.451]:[-.357,1.526,.425],raise);
    angle+=(high?1.527:1.228)*raise;
    flag+=1.973*raise+.26*trail-.275*impact+(high?.24*pulse(t,.372,.526,.71):0);
  }
  hand=blendVec(hand,[-.375,1.505+.026*sin(stride-.2),.069],launch);
  P.coatR.rotation.x=mix(flag,-1.85+.149*sin(2*stride-.53),launch);
  R.reach('R',R.at('seat',hand),[-.62,-.54,-.74]);
  R.point(blendVec([0,sin(angle),cos(angle)],[-.013,-.034+.012*sin(stride-.16),1],launch));
}
